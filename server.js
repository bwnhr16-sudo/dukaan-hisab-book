'use strict';
require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '32kb' }));
app.use('/api/', rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false }));
const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'accounts.json');
fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify({ accounts: [] }, null, 2), { mode: 0o600 });
const pending = new Map();
const sendTimes = new Map();

function readDb() { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
function writeDb(db) { const tmp = DB_FILE + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(db, null, 2), { mode: 0o600 }); fs.renameSync(tmp, DB_FILE); }
function normalizePhone(v) { let p = String(v || '').replace(/\D/g, ''); if (p.startsWith('91') && p.length === 12) p = p.slice(2); return /^[6-9]\d{9}$/.test(p) ? p : null; }
function publicAccount(a) { return { id: a.id, shop: a.shop, owner: a.owner, phone: a.phone, language: a.language || 'hi' }; }
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) { const hash = crypto.scryptSync(password, salt, 64).toString('hex'); return { salt, hash }; }
function verifyPassword(password, a) { const got = crypto.scryptSync(password, a.salt, 64); const expected = Buffer.from(a.passwordHash, 'hex'); return expected.length === got.length && crypto.timingSafeEqual(got, expected); }
function validPassword(p) { return typeof p === 'string' && p.length >= 8 && p.length <= 128; }
function requireMsg91(res) { if (!process.env.MSG91_AUTH_KEY || !process.env.MSG91_TEMPLATE_ID) { res.status(503).json({ ok: false, error: 'सर्वर पर MSG91_AUTH_KEY और MSG91_TEMPLATE_ID सेट करना बाकी है।' }); return false; } return true; }
async function msg91Send(phone) {
  const url = new URL('https://control.msg91.com/api/v5/otp');
  url.searchParams.set('template_id', process.env.MSG91_TEMPLATE_ID);
  url.searchParams.set('mobile', '91' + phone);
  url.searchParams.set('otp_length', '6'); url.searchParams.set('otp_expiry', '5');
  const r = await fetch(url, { method: 'POST', headers: { authkey: process.env.MSG91_AUTH_KEY, 'content-type': 'application/json' }, body: JSON.stringify({}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.type !== 'success') throw new Error(j.message || j.error || 'MSG91 OTP भेज नहीं पाया।');
  return j;
}
async function msg91Verify(phone, otp) {
  const url = new URL('https://control.msg91.com/api/v5/otp/verify');
  url.searchParams.set('mobile', '91' + phone); url.searchParams.set('otp', otp);
  const r = await fetch(url, { headers: { authkey: process.env.MSG91_AUTH_KEY } });
  const j = await r.json().catch(() => ({}));
  return r.ok && j.type === 'success';
}
function findAccount(phone) { return readDb().accounts.find(a => a.phone === phone); }

app.post('/api/register', (req, res) => {
  const { shop, owner, password, language } = req.body || {}; const phone = normalizePhone(req.body?.phone);
  if (!phone || !String(shop || '').trim() || !String(owner || '').trim() || !validPassword(password)) return res.status(400).json({ ok: false, error: 'दुकान, मालिक, सही मोबाइल नंबर और कम से कम 8 अक्षर का पासवर्ड भरें।' });
  const db = readDb(); if (db.accounts.some(a => a.phone === phone)) return res.status(409).json({ ok: false, error: 'इस मोबाइल नंबर से अकाउंट पहले से मौजूद है। लॉगिन या पासवर्ड रीसेट करें।' });
  const pw = hashPassword(password); const account = { id: crypto.randomUUID(), shop: String(shop).trim().slice(0,100), owner: String(owner).trim().slice(0,100), phone, language: ['hi','en','pa'].includes(language) ? language : 'hi', salt: pw.salt, passwordHash: pw.hash, createdAt: new Date().toISOString() };
  db.accounts.push(account); writeDb(db); res.status(201).json({ ok: true, account: publicAccount(account) });
});
app.post('/api/login/password', (req, res) => {
  const phone = normalizePhone(req.body?.phone); const password = req.body?.password; const a = phone && findAccount(phone);
  if (!phone || typeof password !== 'string') return res.status(400).json({ ok: false, error: 'कृपया सही मोबाइल नंबर और पासवर्ड भरें।' });
  if (!a) return res.status(404).json({ ok: false, error: 'इस मोबाइल नंबर से सर्वर अकाउंट नहीं मिला। पुराना ऑफलाइन अकाउंट सर्वर पर अपने आप उपलब्ध नहीं होता; नई सर्वर-आधारित दुकान रजिस्टर करें।' });
  if (!verifyPassword(password, a)) return res.status(401).json({ ok: false, error: 'मोबाइल नंबर या पासवर्ड सही नहीं है।' });
  res.json({ ok: true, account: publicAccount(a) });
});
app.post('/api/otp/send', async (req, res) => {
  const phone = normalizePhone(req.body?.phone), purpose = req.body?.purpose;
  if (!phone || !['login','reset'].includes(purpose)) return res.status(400).json({ ok: false, error: 'सही मोबाइल नंबर और OTP का उद्देश्य चुनें।' });
  const account = findAccount(phone); if (!account) return res.status(404).json({ ok: false, error: 'इस मोबाइल नंबर से कोई दुकान अकाउंट नहीं मिला।' });
  const last = sendTimes.get(phone) || 0; if (Date.now() - last < 60_000) return res.status(429).json({ ok: false, error: 'कृपया नया OTP माँगने से पहले 1 मिनट रुकें।' });
  if (!requireMsg91(res)) return;
  try { const result = await msg91Send(phone); pending.set(phone, { purpose, sentAt: Date.now(), requestId: result.request_id || null }); sendTimes.set(phone, Date.now()); res.json({ ok: true, message: 'OTP भेज दिया गया है।' }); }
  catch (e) { console.error('MSG91 send failed:', e.message); res.status(502).json({ ok: false, error: 'OTP भेजने में समस्या आई। MSG91 सेटिंग और टेम्पलेट जाँचें।' }); }
});
app.post('/api/otp/verify-login', async (req, res) => {
  const phone = normalizePhone(req.body?.phone), otp = String(req.body?.otp || '').trim(), state = phone && pending.get(phone);
  if (!phone || !/^\d{4,9}$/.test(otp) || !state || state.purpose !== 'login' || Date.now() - state.sentAt > 5 * 60_000) return res.status(400).json({ ok: false, error: 'OTP अमान्य या समाप्त हो गया है। नया OTP लें।' });
  if (!requireMsg91(res)) return;
  try { if (!(await msg91Verify(phone, otp))) return res.status(401).json({ ok: false, error: 'OTP गलत है या समाप्त हो गया है।' }); pending.delete(phone); const a = findAccount(phone); if (!a) return res.status(404).json({ ok: false, error: 'अकाउंट नहीं मिला।' }); res.json({ ok: true, account: publicAccount(a) }); }
  catch (e) { console.error('MSG91 verify failed:', e.message); res.status(502).json({ ok: false, error: 'OTP सत्यापित नहीं हो पाया।' }); }
});
app.post('/api/password/reset', async (req, res) => {
  const phone = normalizePhone(req.body?.phone), otp = String(req.body?.otp || '').trim(), password = req.body?.newPassword, state = phone && pending.get(phone);
  if (!phone || !/^\d{4,9}$/.test(otp) || !validPassword(password) || !state || state.purpose !== 'reset' || Date.now() - state.sentAt > 5 * 60_000) return res.status(400).json({ ok: false, error: 'OTP अमान्य/समाप्त है या नया पासवर्ड कम से कम 8 अक्षर का नहीं है।' });
  if (!requireMsg91(res)) return;
  try { if (!(await msg91Verify(phone, otp))) return res.status(401).json({ ok: false, error: 'OTP गलत है या समाप्त हो गया है।' }); const db = readDb(), a = db.accounts.find(x => x.phone === phone); if (!a) return res.status(404).json({ ok: false, error: 'अकाउंट नहीं मिला।' }); const pw = hashPassword(password); a.salt = pw.salt; a.passwordHash = pw.hash; writeDb(db); pending.delete(phone); res.json({ ok: true }); }
  catch (e) { console.error('Password reset failed:', e.message); res.status(502).json({ ok: false, error: 'पासवर्ड रीसेट नहीं हो पाया।' }); }
});
app.use(express.static(__dirname));
app.get('/health', (_req, res) => res.json({ ok: true }));
app.listen(PORT, () => console.log(`Dukaan Hisab Book server listening on ${PORT}`));
