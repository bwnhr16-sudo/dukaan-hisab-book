const $=id=>document.getElementById(id);
let KEY="dukaanHisabV1",activeAccount=null,activeRole="customer",selectedPerson=null,ledgerDirection=null;
const ACCOUNT_KEY="dukaanHisabAccountsV1";
let accounts=[];try{accounts=JSON.parse(localStorage.getItem(ACCOUNT_KEY)||"[]")}catch(e){accounts=[]}
let data={entries:[],people:[],modules:[]};
function loadAccount(account){activeAccount=account;KEY="dukaanHisab_shop_"+account.id;try{data=JSON.parse(localStorage.getItem(KEY)||'{"entries":[],"people":[],"modules":[]}')}catch(e){data={entries:[],people:[],modules:[]}}data.entries=Array.isArray(data.entries)?data.entries:[];data.people=Array.isArray(data.people)?data.people:[];data.modules=Array.isArray(data.modules)?data.modules:[];data.settings=data.settings||{};data.settings.shopName=account.shop;data.settings.owner=account.owner;$("appShell").hidden=false;$("authScreen").hidden=true;$("brandShopName").textContent=account.shop;$("shopName").value=account.shop;$("ownerName").value=account.owner;$("accountPhone").value=account.phone;$("userCircle").textContent=(account.owner||account.shop||"D").trim().charAt(0).toUpperCase();setLanguage(account.language||"hi");render();}
function saveAccounts(){localStorage.setItem(ACCOUNT_KEY,JSON.stringify(accounts.map(({password,...a})=>a)))}
function showAuth(tab="login"){$("authScreen").hidden=false;$("appShell").hidden=true;["loginForm","registerForm","otpLoginForm","forgotForm"].forEach(id=>$(id).hidden=true);$(tab+"Form").hidden=false;$ ("loginTab").classList.toggle("active",tab==="login");$("registerTab").classList.toggle("active",tab==="register")}
async function api(path,body){
 let r;
 try{r=await fetch('/api'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})}
 catch(e){throw new Error('सर्वर से कनेक्शन नहीं हो पाया। वेबसाइट को Node.js सर्वर पर चलाएँ; केवल HTML फाइल खोलने से लॉगिन नहीं होगा।')}
 const j=await r.json().catch(()=>({}));
 if(!r.ok||j.ok===false)throw new Error(j.error||'सर्वर अनुरोध असफल रहा।');
 return j
}
function acceptAccount(account){if(!account||!account.id)throw new Error('सर्वर से अकाउंट जानकारी नहीं मिली।');accounts=accounts.filter(a=>a.id!==account.id);accounts.push(account);saveAccounts();loadAccount(account)}
function cleanPhone(v){return String(v||'').replace(/\D/g,'').replace(/^91(?=\d{10}$)/,'')}
$("loginTab").onclick=()=>showAuth("login");$("registerTab").onclick=()=>showAuth("register");
$("registerForm").onsubmit=async e=>{e.preventDefault();try{const account=await api('/register',{shop:$('regShop').value.trim(),owner:$('regOwner').value.trim(),phone:cleanPhone($('regPhone').value),password:$('regPassword').value,language:$('regLanguage').value});acceptAccount(account.account);alert('दुकान का अकाउंट बन गया।')}catch(err){alert(err.message)}};
$("loginForm").onsubmit=async e=>{e.preventDefault();try{const r=await api('/login/password',{phone:cleanPhone($('loginId').value),password:$('loginPassword').value});acceptAccount(r.account)}catch(err){alert(err.message)}};
$("showOtpLogin").onclick=()=>showAuth('otpLogin');$("showForgot").onclick=()=>showAuth('forgot');document.querySelectorAll('.backLogin').forEach(b=>b.onclick=()=>showAuth('login'));
$("sendLoginOtp").onclick=async()=>{try{const phone=cleanPhone($('otpLoginPhone').value);await api('/otp/send',{phone,purpose:'login'});alert('OTP भेज दिया गया है।')}catch(err){alert(err.message)}};
$("otpLoginForm").onsubmit=async e=>{e.preventDefault();try{const r=await api('/otp/verify-login',{phone:cleanPhone($('otpLoginPhone').value),otp:$('loginOtp').value.trim()});acceptAccount(r.account)}catch(err){alert(err.message)}};
$("sendResetOtp").onclick=async()=>{try{await api('/otp/send',{phone:cleanPhone($('forgotPhone').value),purpose:'reset'});alert('रीसेट OTP भेज दिया गया है।')}catch(err){alert(err.message)}};
$("forgotForm").onsubmit=async e=>{e.preventDefault();try{await api('/password/reset',{phone:cleanPhone($('forgotPhone').value),otp:$('resetOtp').value.trim(),newPassword:$('newPassword').value});alert('पासवर्ड सफलतापूर्वक बदल दिया गया। अब लॉगिन करें।');showAuth('login')}catch(err){alert(err.message)}};
$("logoutBtn").onclick=()=>{if(activeAccount){activeAccount=null;showAuth("login");$("loginPassword").value=""}};
const today=new Date().toISOString().slice(0,10);
$("date").value=today;$("ledgerDate").value=today;$("month").value=today.slice(0,7);
const money=n=>"₹"+Number(n||0).toLocaleString("en-IN",{maximumFractionDigits:2});
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function save(){try{localStorage.setItem(KEY,JSON.stringify(data));render()}catch(e){alert("फोन/कंप्यूटर की स्टोरेज भर गई है। कृपया पुरानी बड़ी फोटो हटाएँ या बैकअप लेकर जगह खाली करें।")}}
function show(page){document.querySelectorAll(".page").forEach(x=>x.classList.toggle("active",x.id===page));document.querySelectorAll(".side-nav button").forEach(x=>x.classList.toggle("active",x.dataset.page===page))}
document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.page)));
function isCustomer(p){return p.role==="customer"}
function roleName(r){const hi={customer:"ग्राहक",retailer:"रिटेलर",wholesaler:"होलसेलर",supplier:"सप्लायर"},en={customer:"Customer",retailer:"Retailer",wholesaler:"Wholesaler",supplier:"Supplier"},pa={customer:"ਗਾਹਕ",retailer:"ਰਿਟੇਲਰ",wholesaler:"ਥੋਕ ਵਿਕਰੇਤਾ",supplier:"ਸਪਲਾਇਰ"};return ({"hi":hi,"en":en,"pa":pa}[$("languageSelect")?.value||"hi"]||hi)[r]||hi[r]}
function balance(p){return data.entries.filter(x=>x.person===p.name).reduce((s,x)=>s+(isCustomer(p)?(x.type==="sale"?Number(x.amount):x.type==="received"?-Number(x.amount):0):(x.type==="purchase"?Number(x.amount):x.type==="paid"?-Number(x.amount):0)),0)}
function due(role){return data.people.filter(p=>role==="supplier"?!isCustomer(p):p.role===role).reduce((s,p)=>s+balance(p),0)}
function compressImage(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=reject;reader.onload=()=>{const img=new Image();img.onerror=reject;img.onload=()=>{const max=1200,scale=Math.min(1,max/Math.max(img.width,img.height)),canvas=document.createElement("canvas");canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL("image/jpeg",.72))};img.src=reader.result};reader.readAsDataURL(file)})}
async function getPhoto(input){const f=input.files&&input.files[0];if(!f)return "";if(!f.type.startsWith("image/"))throw Error("कृपया फोटो फ़ाइल चुनें।");return await compressImage(f)}
$("personForm").onsubmit=e=>{e.preventDefault();let name=$("newPerson").value.trim(),role=$("personRole").value;if(!name)return;if(data.people.some(p=>p.name.toLowerCase()===name.toLowerCase()&&p.role===role)){alert("यह नाम पहले से मौजूद है।");return}data.people.push({id:Date.now(),name,role});e.target.reset();save();alert("नाम जोड़ दिया गया।")};
$("peopleList").onclick=e=>{let b=e.target.closest("button[data-action]");if(!b)return;let p=data.people.find(x=>x.id===Number(b.dataset.id));if(!p)return;if(b.dataset.action==="open"){selectedPerson=p.id;ledgerDirection=null;$("ledgerFormWrap").hidden=true;renderLedger();$("ledgerPanel").scrollIntoView({behavior:"smooth",block:"start"})}if(b.dataset.action==="edit"){let n=prompt("नया नाम लिखें:",p.name);if(n&&n.trim()){let old=p.name;p.name=n.trim();data.entries.forEach(x=>{if(x.person===old)x.person=p.name});save();if(selectedPerson===p.id)renderLedger()}}if(b.dataset.action==="delete"&&confirm("क्या इस नाम को हटाना है? पुराने लेन-देन रिकॉर्ड में रहेंगे।")){data.people=data.people.filter(x=>x.id!==p.id);if(selectedPerson===p.id){selectedPerson=null;$("ledgerPanel").hidden=true}save()}};
function setLedgerDirection(direction){const p=data.people.find(x=>x.id===selectedPerson);if(!p)return;ledgerDirection=direction;const opts=isCustomer(p)?{give:["sale","सामान दिया / उधार बढ़ा"],get:["received","पैसा मिला / उधार घटा"]}:{give:["paid","व्यापारी को पैसा दिया / बकाया घटा"],get:["purchase","व्यापारी से सामान लिया / बकाया बढ़ा"]};const chosen=opts[direction];$("ledgerType").innerHTML=`<option value="${chosen[0]}">${chosen[1]}</option>`;$("ledgerFormTitle").textContent=chosen[1];$("ledgerFormWrap").hidden=false;$("ledgerDate").value=today;$("ledgerAmount").focus()}
$("giveBtn").onclick=()=>setLedgerDirection("give");$("getBtn").onclick=()=>setLedgerDirection("get");
$("cancelLedger").onclick=()=>{$("ledgerFormWrap").hidden=true;$("ledgerForm").reset();$("ledgerDate").value=today};
$("closeLedger").onclick=()=>{$("ledgerPanel").hidden=true;selectedPerson=null;ledgerDirection=null};
function renderLedger(){const p=data.people.find(x=>x.id===selectedPerson);if(!p){$("ledgerPanel").hidden=true;return}$("ledgerPanel").hidden=false;$("ledgerTitle").textContent=p.name;$("ledgerBalance").textContent=(isCustomer(p)?(balance(p)>=0?"आपको लेना है: ":"अग्रिम जमा: "):(balance(p)>=0?"आपको देना है: ":"अग्रिम भुगतान: "))+money(Math.abs(balance(p)));$("giveBtn").textContent=isCustomer(p)?"− सामान दिया / उधार बढ़ा":"− पैसा दिया / बकाया घटा";$("getBtn").textContent=isCustomer(p)?"＋ पैसा मिला / बकाया घटा":"＋ सामान खरीदा / बकाया बढ़ा";
let running=0,rows=data.entries.filter(x=>x.person===p.name).sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id);const signed=x=>isCustomer(p)?(x.type==="sale"?Number(x.amount):x.type==="received"?-Number(x.amount):0):(x.type==="purchase"?Number(x.amount):x.type==="paid"?-Number(x.amount):0);
let withBalance=rows.map(x=>{running+=signed(x);return {...x,running}});$("ledgerEntries").innerHTML=withBalance.reverse().map(x=>{const positive=signed(x)>=0;return `<div class="ledger-row"><div class="ledger-row-main"><b>${({sale:"सामान दिया",received:"पैसा प्राप्त हुआ",purchase:"सामान खरीदा",paid:"भुगतान किया",expense:"खर्च"})[x.type]||"लेन-देन"}</b><small>${esc(x.date)}${x.billNo?" · बिल नं. "+esc(x.billNo):""}${x.notes?" · "+esc(x.notes):""}</small>${x.photo?`<button type="button" class="photo-open" data-photo="${encodeURIComponent(x.photo)}">📷 बिल / रसीद देखें</button>`:""}</div><div class="ledger-row-amount"><strong class="${positive?"red":"green"}">${positive?"+":"−"}${money(x.amount)}</strong><small>बैलेंस: ${money(Math.abs(x.running))}</small></div></div>`}).join("")||'<div class="empty">अभी कोई लेन-देन नहीं है। ऊपर दिए बटन से पहली एंट्री जोड़ें।</div>'}
$("ledgerForm").onsubmit=async e=>{e.preventDefault();const p=data.people.find(x=>x.id===selectedPerson);if(!p)return;const amount=Number($("ledgerAmount").value);if(!(amount>0)){alert("कृपया सही रकम लिखें।");return}let photo="";try{photo=await getPhoto($("ledgerPhoto"))}catch(err){alert("फोटो पढ़ी नहीं जा सकी। दूसरी फोटो चुनें।");return}data.entries.push({id:Date.now(),type:$("ledgerType").value,person:p.name,amount,date:$("ledgerDate").value||today,notes:$("ledgerNote").value.trim(),billNo:$("ledgerBillNo").value.trim(),photo});$("ledgerForm").reset();$("ledgerDate").value=today;$("ledgerFormWrap").hidden=true;save();renderLedger();alert("लेन-देन और बिल की फोटो सेव हो गई।")};
$("entryForm").onsubmit=async e=>{e.preventDefault();let photo="";try{photo=await getPhoto($("photo"))}catch(err){alert("फोटो पढ़ी नहीं जा सकी।");return}let p=data.people.find(x=>x.id===Number($("entryPerson").value));data.entries.push({id:Date.now(),type:$("type").value,person:p?p.name:"",amount:Number($("amount").value),date:$("date").value||today,billNo:$("billNo").value.trim(),notes:$("notes").value.trim(),photo});e.target.reset();$("date").value=today;save();show("dashboard");alert("एंट्री सेव हो गई।")};
function item(x){return `<div class="item"><div><b>${({sale:"बिक्री",purchase:"खरीद",received:"पैसा प्राप्त",paid:"भुगतान",expense:"खर्च"})[x.type]} ${x.person?"— "+esc(x.person):""}</b><small>${esc(x.date)}${x.billNo?" · बिल "+esc(x.billNo):""}${x.notes?" · "+esc(x.notes):""}${x.photo?' · <button type="button" class="photo-open" data-photo="'+encodeURIComponent(x.photo)+'">📷 फोटो देखें</button>':""}</small></div><span class="amount">${money(x.amount)}</span></div>`}
function render(){let all=[...data.entries].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id),t=all.filter(x=>x.date===today),sum=(a,k)=>a.filter(x=>x.type===k).reduce((s,x)=>s+Number(x.amount),0);$("todaySales").textContent=money(sum(t,"sale"));$("todayPurchases").textContent=money(sum(t,"purchase"));$("todayReceived").textContent=money(sum(t,"received"));$("todayPaid").textContent=money(sum(t,"paid"));$("customerDue").textContent=money(due("customer"));$("supplierDue").textContent=money(due("supplier"));$("recent").innerHTML=all.slice(0,8).map(item).join("")||'<div class="empty">अभी कोई एंट्री नहीं है।</div>';for(const r of ["customer","retailer","wholesaler","supplier"])$("count-"+r).textContent=data.people.filter(p=>p.role===r).length;document.querySelectorAll(".person-tab").forEach(b=>{b.classList.toggle("active",b.dataset.role===activeRole);b.innerHTML=roleName(b.dataset.role)+` <b id="count-${b.dataset.role}">${data.people.filter(p=>p.role===b.dataset.role).length}</b>`});$("peopleList").innerHTML=data.people.filter(p=>p.role===activeRole).map(p=>`<div class="item"><div><b>${esc(p.name)}</b><small>${roleName(p.role)} · ${money(Math.abs(balance(p)))} ${isCustomer(p)?(balance(p)>=0?"लेना है":"अग्रिम"):(balance(p)>=0?"देना है":"अग्रिम")}</small></div><div class="actions"><button class="open" data-action="open" data-id="${p.id}">खाता खोलें</button><button class="edit" data-action="edit" data-id="${p.id}">नाम बदलें</button><button class="del" data-action="delete" data-id="${p.id}">हटाएँ</button></div></div>`).join("")||`<div class="empty">इस ${roleName(activeRole)} की लिस्ट खाली है।</div>`;$("entryPerson").innerHTML='<option value="">नाम चुनें (वैकल्पिक)</option>'+data.people.map(p=>`<option value="${p.id}">${esc(p.name)} (${isCustomer(p)?"ग्राहक":roleName(p.role)})</option>`).join("");let m=$("month").value,me=all.filter(x=>x.date.startsWith(m)),sales=sum(me,"sale"),purchases=sum(me,"purchase"),expenses=sum(me,"expense");$("rSales").textContent=money(sales);$("rPurchases").textContent=money(purchases);$("rExpenses").textContent=money(expenses);$("rGross").textContent=money(sales-purchases-expenses);$("monthList").innerHTML=me.map(item).join("")||'<div class="empty">इस महीने की कोई एंट्री नहीं।</div>';if(selectedPerson!==null)renderLedger();const lang=localStorage.getItem("dukaanLanguage")||"hi";applyLanguage(lang)}
$("month").onchange=render;
$("backupBtn").onclick=()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="dukaan-hisab-backup-"+today+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
$("todayLabel").textContent=new Date().toLocaleDateString("hi-IN",{day:"numeric",month:"short",weekday:"short"});

document.querySelectorAll(".person-tab").forEach(b=>b.addEventListener("click",()=>{activeRole=b.dataset.role;render()}));
const translations={
en:{"दुकान हिसाब बुक":"Dukaan Hisab Book","दुकान हिसाब":"Dukaan Hisab","डैशबोर्ड":"Dashboard","ग्राहक":"Customers","नई एंट्री":"New Entry","रिपोर्ट्स":"Reports","आज का हिसाब":"Today's Summary","ग्राहक और व्यापारी":"Customers & Business Partners","नाम लिखें":"Enter Name","प्रकार":"Category","＋ नाम जोड़ें":"＋ Add Name","खाता खोलें":"Open Ledger","नाम बदलें":"Edit Name","हटाएँ":"Delete","लेन-देन की हिस्ट्री":"Transaction History","रकम (₹)":"Amount (₹)","तारीख":"Date","बिल नंबर (वैकल्पिक)":"Bill Number (optional)","अतिरिक्त जानकारी":"Additional Details","रिटेलर":"Retailer","होलसेलर":"Wholesaler","सप्लायर":"Supplier","खर्च (Expenses)":"Expenses","दुकान का खर्च":"Shop Expense","भाषा चुनें":"Choose Language","सेटिंग्स":"Settings","बिक्री":"Sales","खरीद":"Purchase","डिलीवरी चालान":"Delivery Challan","प्रदर्शन":"Performance","सामान":"Items","महीने की रिपोर्ट":"Monthly Report","खर्च":"Expenses","कैश बुक":"Cash Book","कर्मचारी":"Staff","सेटिंग्स":"Settings","बिक्री":"Sales","खरीद":"Purchase","डिलीवरी चालान":"Delivery Challan","प्रदर्शन":"Performance","कोटेशन / अनुमान":"Quotation / Estimate","आइटम / सामान":"Items","आइटम रिपोर्ट":"Item Report","बैकअप डाउनलोड":"Download Backup","आपको कुल लेना है":"Total Receivable","आपको कुल देना है":"Total Payable","आज की बिक्री":"Today's Sales","आज की खरीद":"Today's Purchases","आज मिला पैसा":"Money Received Today","आज दिया पैसा":"Money Paid Today","नई एंट्री":"New Entry","सभी देखें →":"View All →","एंट्री सेव करें":"Save Entry","लेन-देन सेव करें":"Save Transaction","बंद करें ✕":"Close ✕","महीना चुनें":"Select Month"},
pa:{"दुकान हिसाब बुक":"ਦੁਕਾਨ ਹਿਸਾਬ ਬੁੱਕ","दुकान हिसाब":"ਦੁਕਾਨ ਹਿਸਾਬ","डैशबोर्ड":"ਡੈਸ਼ਬੋਰਡ","ग्राहक":"ਗਾਹਕ","नई एंट्री":"ਨਵੀਂ ਐਂਟਰੀ","रिपोर्ट्स":"ਰਿਪੋਰਟਾਂ","आज का हिसाब":"ਅੱਜ ਦਾ ਹਿਸਾਬ","ग्राहक और व्यापारी":"ਗਾਹਕ ਅਤੇ ਵਪਾਰੀ","नाम लिखें":"ਨਾਮ ਲਿਖੋ","प्रकार":"ਕਿਸਮ","＋ नाम जोड़ें":"＋ ਨਾਮ ਜੋੜੋ","खाता खोलें":"ਖਾਤਾ ਖੋਲ੍ਹੋ","नाम बदलें":"ਨਾਮ ਬਦਲੋ","हटाएँ":"ਮਿਟਾਓ","लेन-देन की हिस्ट्री":"ਲੈਣ-ਦੇਣ ਦਾ ਰਿਕਾਰਡ","रकम (₹)":"ਰਕਮ (₹)","तारीख":"ਤਾਰੀਖ","बिल नंबर (वैकल्पिक)":"ਬਿੱਲ ਨੰਬਰ (ਵਿਕਲਪਿਕ)","अतिरिक्त जानकारी":"ਵਾਧੂ ਜਾਣਕਾਰੀ","रिटेलर":"ਰਿਟੇਲਰ","होलसेलर":"ਥੋਕ ਵਿਕਰੇਤਾ","सप्लायर":"ਸਪਲਾਇਰ","खर्च (Expenses)":"ਖਰਚੇ","सेटिंग्स":"ਸੈਟਿੰਗਾਂ","बिक्री":"ਵਿਕਰੀ","खरीद":"ਖਰੀਦ","सामान":"ਸਾਮਾਨ","खर्च":"ਖਰਚੇ","कैश बुक":"ਨਕਦ ਬਹੀ","कर्मचारी":"ਕਰਮਚਾਰੀ","सेटिंग्स":"ਸੈਟਿੰਗਾਂ","बिक्री":"ਵਿਕਰੀ","खरीद":"ਖਰੀਦ","डिलीवरी चालान":"ਡਿਲੀਵਰੀ ਚਲਾਨ","प्रदर्शन":"ਕਾਰਗੁਜ਼ਾਰੀ","कोटेशन / अनुमान":"ਕੋਟੇਸ਼ਨ / ਅੰਦਾਜ਼ਾ","आइटम / सामान":"ਸਾਮਾਨ","आइटम रिपोर्ट":"ਸਾਮਾਨ ਰਿਪੋਰਟ","बैकअप डाउनलोड":"ਬੈਕਅੱਪ ਡਾਊਨਲੋਡ","आपको कुल लेना है":"ਕੁੱਲ ਲੈਣਾ ਹੈ","आपको कुल देना है":"ਕੁੱਲ ਦੇਣਾ ਹੈ","आज की बिक्री":"ਅੱਜ ਦੀ ਵਿਕਰੀ","आज की खरीद":"ਅੱਜ ਦੀ ਖਰੀਦ","आज मिला पैसा":"ਅੱਜ ਪ੍ਰਾਪਤ ਪੈਸੇ","आज दिया पैसा":"ਅੱਜ ਦਿੱਤੇ ਪੈਸੇ","नई एंट्री":"ਨਵੀਂ ਐਂਟਰੀ","एंट्री सेव करें":"ਐਂਟਰੀ ਸੰਭਾਲੋ","लेन-देन सेव करें":"ਲੈਣ-ਦੇਣ ਸੰਭਾਲੋ","बंद करें ✕":"ਬੰਦ ਕਰੋ ✕","महीना चुनें":"ਮਹੀਨਾ ਚੁਣੋ"}
};

Object.assign(translations.en,{
"डैशबोर्ड":"Dashboard",
"ग्राहक / रिटेलर / होलसेलर / सप्लायर":"Customers / Retailers / Wholesalers / Suppliers",
"नई एंट्री":"New Entry",
"Expenses / खर्च":"Expenses",
"Cash Book":"Cash Book",
"Staff / कर्मचारी":"Staff",
"Reports / रिपोर्ट":"Reports",
"Settings / सेटिंग्स":"Settings",
"Sales / बिक्री":"Sales",
"Purchase / खरीद":"Purchase",
"Delivery Challan":"Delivery Challan",
"Performance":"Performance",
"Quotation / Estimate":"Quotation / Estimate",
"Items / सामान":"Items",
"Item Report":"Item Report",
"बैकअप डाउनलोड":"Download Backup",
"आपका हिसाब, एक ही जगह।":"All your accounts in one place.",
"दुकान हिसाब":"Shop Accounts",
"आज":"Today",
"लॉगआउट":"Log Out",
"आज का हिसाब":"Today's Accounts",
"आपकी दुकान की पूरी स्थिति एक नज़र में।":"Your complete shop overview at a glance.",
"आज का सारांश":"Today's Summary",
"आज की एंट्री":"Today's Entries",
"इस महीने की एंट्री":"Entries This Month",
"अभी कोई एंट्री नहीं है।":"No entries yet.",
"अभी कोई लेन-देन नहीं है। ऊपर दिए बटन से पहली एंट्री जोड़ें।":"No transactions yet. Use the buttons above to add the first entry.",
"कृपया सही रकम लिखें।":"Please enter a valid amount.",
"एंट्री सेव हो गई।":"Entry saved.",
"सेटिंग सेव हो गई।":"Settings saved."
});
Object.assign(translations.en,{
"आपकी दुकान का हिसाब":"Your shop's daily accounts","MAIN MENU":"MAIN MENU","डैशबोर्ड":"Dashboard","ग्राहक / रिटेलर / होलसेलर / सप्लायर":"Customers / Retailers / Wholesalers / Suppliers","ग्राहक / व्यापारी":"Customer / Business Partner","ग्राहक / व्यापारी का नाम":"Customer / Business Partner Name","बिक्री / ग्राहक को सामान दिया":"Sale / Goods given to customer","खरीद / व्यापारी से सामान लिया":"Purchase / Goods received from supplier","ग्राहक से पैसा प्राप्त हुआ":"Payment received from customer","व्यापारी को भुगतान किया":"Payment made to supplier","दुकान का खर्च":"Shop Expense","नाम चुनें (वैकल्पिक)":"Select Name (optional)","जैसे 1500":"e.g. 1500","बिल / रसीद की फोटो (वैकल्पिक)":"Bill / Receipt Photo (optional)","सामान या भुगतान का विवरण":"Goods or payment details","आपकी दुकान की पूरी स्थिति एक नज़र में।":"Your shop's complete overview at a glance.","ग्राहकों से बाकी रकम":"Amount due from customers","व्यापारियों को बाकी रकम":"Amount due to suppliers","जल्दी काम करें":"Quick Actions","नई एंट्री जोड़ें":"Add New Entry","ग्राहक / व्यापारी जोड़ें":"Add Customer / Partner","महीने की रिपोर्ट":"Monthly Report","हाल की एंट्री":"Recent Entries","डेटा इसी ब्राउज़र में सेव होता है। समय-समय पर बैकअप डाउनलोड करें।":"Data is saved in this browser. Download backups regularly.","एंट्री का प्रकार":"Entry Type","रकम (₹)":"Amount (₹)","बिल नंबर (वैकल्पिक)":"Bill Number (optional)","अतिरिक्त जानकारी":"Additional Details","एंट्री सेव करें":"Save Entry","नाम लिखें":"Enter Name","प्रकार":"Type","＋ नाम जोड़ें":"＋ Add Name","खाता खोलें":"Open Ledger","नाम बदलें":"Edit Name","हटाएँ":"Delete","खाते का हिसाब":"Account Ledger","बंद करें ✕":"Close ✕","लेन-देन जोड़ें":"Add Transaction","रकम लिखें":"Enter Amount","तारीख":"Date","विवरण (वैकल्पिक)":"Details (optional)","लेन-देन सेव करें":"Save Transaction","रद्द करें":"Cancel","लेन-देन की हिस्ट्री":"Transaction History","महीना चुनें":"Select Month","कुल बिक्री":"Total Sales","कुल खरीद":"Total Purchases","कुल खर्च":"Total Expenses","सरल अनुमानित अंतर":"Estimated Net Result","इस महीने की एंट्री":"Entries This Month","भाषा चुनें":"Choose Language","दुकान का नाम":"Shop Name","सेटिंग सेव करें":"Save Settings","बैकअप डाउनलोड":"Download Backup","आज का सारांश":"Today's Summary","आज की बिक्री":"Today's Sales","आज की खरीद":"Today's Purchases","आज मिला पैसा":"Money Received Today","आज दिया पैसा":"Money Paid Today","ग्राहक और व्यापारी":"Customers & Business Partners","खर्च (Expenses)":"Expenses","कैश बुक":"Cash Book","कर्मचारी":"Staff","रिपोर्ट्स":"Reports","सेटिंग्स":"Settings","डिलीवरी चालान":"Delivery Challan","प्रदर्शन":"Performance","कोटेशन / अनुमान":"Quotation / Estimate","आइटम / सामान":"Items","आइटम रिपोर्ट":"Item Report","रिटेलर":"Retailer","होलसेलर":"Wholesaler","सप्लायर":"Supplier","ग्राहक":"Customer","आपको कुल लेना है":"Total Receivable","आपको कुल देना है":"Total Payable","अभी कोई एंट्री नहीं है।":"No entries yet.","इस महीने की कोई एंट्री नहीं।":"No entries for this month.","अभी कोई लेन-देन नहीं है। ऊपर दिए बटन से पहली एंट्री जोड़ें।":"No transactions yet. Use the buttons above to add the first entry.","नाम जोड़ दिया गया।":"Name added.","एंट्री सेव हो गई।":"Entry saved.","लेन-देन और बिल की फोटो सेव हो गई।":"Transaction and bill photo saved.","भाषा":"Language","बैकअप डाउनलोड करें":"Download Backup","आज":"Today","सभी देखें →":"View All →","खर्च":"Expenses","बिक्री":"Sales","खरीद":"Purchase","सामान":"Items","महीना":"Month"
});
Object.assign(translations.pa,{"आपकी दुकान का हिसाब":"ਤੁਹਾਡੀ ਦੁਕਾਨ ਦਾ ਰੋਜ਼ਾਨਾ ਹਿਸਾਬ","ग्राहक / रिटेलर / होलसेलर / सप्लायर":"ਗਾਹਕ / ਰਿਟੇਲਰ / ਥੋਕ ਵਿਕਰੇਤਾ / ਸਪਲਾਇਰ","दुकान का नाम":"ਦੁਕਾਨ ਦਾ ਨਾਮ","मालिक का नाम":"ਮਾਲਕ ਦਾ ਨਾਮ","लॉगिन करें":"ਲਾਗ ਇਨ ਕਰੋ","लॉगआउट":"ਲਾਗ ਆਉਟ","दुकान का अकाउंट बनाएँ":"ਦੁਕਾਨ ਦਾ ਖਾਤਾ ਬਣਾਓ"});

Object.assign(translations.en,{
"पासवर्ड से लॉगिन करें":"Login with Password","OTP से लॉगिन करें":"Login with OTP","पासवर्ड भूल गए?":"Forgot Password?","OTP Login":"OTP Login","OTP भेजें":"Send OTP","OTP सत्यापित करके लॉगिन करें":"Verify OTP & Login","पासवर्ड रीसेट":"Reset Password","रजिस्टर्ड मोबाइल नंबर":"Registered Mobile Number","रीसेट OTP भेजें":"Send Reset OTP","नया पासवर्ड":"New Password","OTP सत्यापित करें और पासवर्ड बदलें":"Verify OTP & Change Password","वापस लॉगिन पर जाएँ":"Back to Login","10 अंकों का मोबाइल नंबर":"10-digit mobile number","OTP दर्ज करें":"Enter OTP","कम से कम 8 अक्षर":"At least 8 characters","लॉगिन":"Login","नई दुकान रजिस्टर करें":"Register New Shop","दुकान का अकाउंट बनाएँ":"Create Shop Account"
});
Object.assign(translations.en,{
"आज का सारांश":"Today's Summary","जल्दी काम करें":"Quick Actions","हाल की एंट्री":"Recent Entries","ग्राहकों से बाकी रकम":"Customer Balance Due","व्यापारियों को बाकी रकम":"Supplier Balance Due","ग्राहकों को सामान":"Goods sold to customers","व्यापारियों से सामान":"Goods purchased from suppliers","कुल प्राप्त भुगतान":"Total payments received","कुल किया भुगतान":"Total payments made","बिक्री, खरीद, भुगतान या दुकान का खर्च दर्ज करें।":"Record sales, purchases, payments or shop expenses.","ग्राहक / व्यापारी का नाम":"Customer / Supplier Name","रकम (₹)":"Amount (₹)","तारीख":"Date","बिल नंबर लिखें":"Enter bill number","बिल / रसीद की फोटो (वैकल्पिक)":"Bill / Receipt Photo (optional)","अतिरिक्त जानकारी":"Additional Information","सामान या भुगतान का विवरण":"Goods or payment details","ग्राहक और व्यापारी":"Customers & Suppliers","हर व्यक्ति का अलग खाता और बकाया देखें।":"View each person's ledger and outstanding balance.","नाम जोड़ें":"Add Name","ग्राहक":"Customer","रिटेलर":"Retailer","होलसेलर":"Wholesaler","सप्लायर":"Supplier","इस अवधि में आइटम रिकॉर्ड नहीं है।":"No item records for this period.","अभी कोई रिकॉर्ड नहीं है।":"No records yet.","रिकॉर्ड सेव हो गया।":"Record saved.","खर्च जोड़ें":"Add Expense","नकद एंट्री":"Cash Entry","कर्मचारी रिकॉर्ड":"Staff Record","बिक्री जोड़ें":"Add Sale","खरीद जोड़ें":"Add Purchase","डिलीवरी चालान जोड़ें":"Add Delivery Challan","कोटेशन / अनुमान जोड़ें":"Add Quotation / Estimate","सामान जोड़ें":"Add Item","अवधि चुनें":"Select Period","शुरुआत":"From","अंत":"To","रिपोर्ट दिखाएँ":"Show Report","रिपोर्ट":"Report","नकद प्रकार":"Cash Type","पैसा आया":"Money In","पैसा गया":"Money Out","नाम / पार्टी":"Name / Party","आइटम / सामान":"Item / Goods","सामान का नाम":"Item Name","बिल / चालान नंबर":"Bill / Challan Number","विवरण":"Description","सेव करें":"Save","रिकॉर्ड":"Records","DATE · DETAILS · AMOUNT":"DATE · DETAILS · AMOUNT","एंट्री":"Entry","फोटो देखें":"View Photo","यह फोटो उपलब्ध नहीं है। कृपया एंट्री में फोटो फिर से जोड़ें।":"Photo unavailable. Please attach it to the entry again.","लेना है":"Receivable","देना है":"Payable","अग्रिम":"Advance","अग्रिम जमा":"Advance Deposit","अग्रिम भुगतान":"Advance Payment","सामान दिया / उधार बढ़ा":"Goods given / Increase credit","पैसा दिया / बकाया घटा":"Payment made / Reduce due","पैसा मिला / बकाया घटा":"Payment received / Reduce due","सामान खरीदा / बकाया बढ़ा":"Goods purchased / Increase due","आपको लेना है: ":"Receivable: ","आपको देना है: ":"Payable: ","अग्रिम जमा: ":"Advance deposit: ","अग्रिम भुगतान: ":"Advance payment: ","आज":"Today","महीना":"Month","बैकअप डाउनलोड करें":"Download Backup","सेटिंग सेव करें":"Save Settings","भाषा चुनें":"Choose Language","दुकान का नाम":"Shop Name","मालिक का नाम":"Owner Name","लॉगिन मोबाइल":"Login Mobile"
});
Object.assign(translations.en,{
"भाषा / Language":"Language",
"अपनी दुकान का अलग अकाउंट बनाएँ या लॉगिन करें":"Create a separate account for your shop or log in",
"मोबाइल नंबर":"Mobile Number",
"पासवर्ड":"Password",
"पासवर्ड बनाएँ":"Create Password",
"पासवर्ड से लॉगिन करें":"Login with Password",
"OTP से लॉगिन करें":"Login with OTP",
"पासवर्ड भूल गए?":"Forgot Password?",
"OTP भेजें":"Send OTP",
"OTP सत्यापित करके लॉगिन करें":"Verify OTP & Login",
"पासवर्ड रीसेट":"Reset Password",
"रजिस्टर्ड मोबाइल नंबर":"Registered Mobile Number",
"रीसेट OTP भेजें":"Send Reset OTP",
"नया पासवर्ड":"New Password",
"OTP सत्यापित करें और पासवर्ड बदलें":"Verify OTP & Change Password",
"वापस लॉगिन पर जाएँ":"Back to Login",
"10 अंकों का मोबाइल नंबर":"10-digit mobile number",
"OTP दर्ज करें":"Enter OTP",
"कम से कम 8 अक्षर":"At least 8 characters",
"लॉगिन":"Login",
"नई दुकान रजिस्टर करें":"Register New Shop",
"दुकान का अकाउंट बनाएँ":"Create Shop Account",
"लॉगिन और OTP के लिए सर्वर कनेक्शन आवश्यक है। दुकान का हिसाब फिलहाल इसी ब्राउज़र में सेव रहता है।":"A server connection is required for login and OTP. Shop records are currently saved in this browser.",
"इस मोबाइल नंबर से सर्वर अकाउंट नहीं मिला। पुराना ऑफलाइन अकाउंट सर्वर पर अपने आप उपलब्ध नहीं होता; नई सर्वर-आधारित दुकान रजिस्टर करें।":"No server account was found for this mobile number. An old offline account is not automatically available on the server; register a new server-based shop account.",
"मोबाइल नंबर या पासवर्ड सही नहीं है।":"Mobile number or password is incorrect.",
"सर्वर से कनेक्शन नहीं हो पाया। वेबसाइट को Node.js सर्वर पर चलाएँ; केवल HTML फाइल खोलने से लॉगिन नहीं होगा।":"Could not connect to the server. Run the website on a Node.js server; opening the HTML file alone will not enable login.",
"कृपया सही मोबाइल नंबर और पासवर्ड भरें।":"Please enter a valid mobile number and password.",
"आपकी दुकान का हिसाब":"Your shop's daily accounts",
"आज का सारांश":"Today's Summary",
"जल्दी काम करें":"Quick Actions",
"हाल की एंट्री":"Recent Entries",
"एंट्री का प्रकार":"Entry Type",
"बिक्री / ग्राहक को सामान दिया":"Sale / Goods given to customer",
"खरीद / व्यापारी से सामान लिया":"Purchase / Goods received from supplier",
"ग्राहक से पैसा प्राप्त हुआ":"Payment received from customer",
"व्यापारी को भुगतान किया":"Payment made to supplier",
"दुकान का खर्च":"Shop Expense",
"नाम चुनें (वैकल्पिक)":"Select Name (optional)",
"सामान या भुगतान का विवरण":"Goods or payment details",
"हर व्यक्ति का अलग खाता और बकाया देखें।":"View each person's ledger and outstanding balance.",
"ग्राहक":"Customer",
"रिटेलर":"Retailer",
"होलसेलर":"Wholesaler",
"सप्लायर":"Supplier",
"खर्च जोड़ें":"Add Expense",
"नकद एंट्री":"Cash Entry",
"कर्मचारी रिकॉर्ड":"Staff Record",
"बिक्री जोड़ें":"Add Sale",
"खरीद जोड़ें":"Add Purchase",
"डिलीवरी चालान जोड़ें":"Add Delivery Challan",
"कोटेशन / अनुमान जोड़ें":"Add Quotation / Estimate",
"सामान जोड़ें":"Add Item",
"अवधि चुनें":"Select Period",
"शुरुआत":"From",
"अंत":"To",
"रिपोर्ट दिखाएँ":"Show Report",
"इस अवधि में आइटम रिकॉर्ड नहीं है।":"No item records for this period.",
"अभी कोई रिकॉर्ड नहीं है।":"No records yet.",
"रिकॉर्ड सेव हो गया।":"Record saved.",
"पैसा आया":"Money In",
"पैसा गया":"Money Out",
"नाम / पार्टी":"Name / Party",
"आइटम / सामान":"Item / Goods",
"सामान का नाम":"Item Name",
"बिल / चालान नंबर":"Bill / Challan Number",
"विवरण":"Description",
"सेव करें":"Save",
"रद्द करें":"Cancel",
"खाता खोलें":"Open Ledger",
"नाम बदलें":"Edit Name",
"हटाएँ":"Delete",
"लेना है":"Receivable",
"देना है":"Payable",
"अग्रिम जमा":"Advance Deposit",
"अग्रिम भुगतान":"Advance Payment",
"बैकअप डाउनलोड करें":"Download Backup",
"लॉगआउट":"Log Out"
});

function applyLanguage(lang){
 const dict=translations[lang]||{};
 document.documentElement.lang=lang;
 const keys=Object.keys(dict).filter(k=>k&&/[\\u0900-\\u097F]/.test(k)).sort((a,b)=>b.length-a.length);
 const translate=value=>{let out=value;for(const key of keys){if(out.includes(key))out=out.split(key).join(dict[key])}return out};
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 let node;while(node=walker.nextNode()){
   const raw=node.nodeValue,trimmed=raw.trim();if(!trimmed)continue;
   if(!node.__dukaanOriginal)node.__dukaanOriginal=raw;
   const original=node.__dukaanOriginal;
   const leading=original.match(/^\\s*/)?.[0]||"", trailing=original.match(/\\s*$/)?.[0]||"";
   const core=original.slice(leading.length, original.length-trailing.length);
   node.nodeValue=leading+translate(core)+trailing;
 }
 document.querySelectorAll("input[placeholder],textarea[placeholder]").forEach(el=>{if(!el.dataset.originalPlaceholder)el.dataset.originalPlaceholder=el.placeholder;el.placeholder=translate(el.dataset.originalPlaceholder)});
 document.querySelectorAll("input[aria-label],button[aria-label]").forEach(el=>{if(!el.dataset.originalAria)el.dataset.originalAria=el.getAttribute("aria-label");el.setAttribute("aria-label",translate(el.dataset.originalAria))});
 if($("languageSelect"))$("languageSelect").value=lang;
 if($("authLanguageSelect"))$("authLanguageSelect").value=lang;
 if($("settingsLanguage"))$("settingsLanguage").value=lang;
 if($("todayLabel"))$("todayLabel").textContent=new Date().toLocaleDateString(lang==="en"?"en-IN":(lang==="pa"?"pa-IN":"hi-IN"),{day:"numeric",month:"short",weekday:"short"});
}
function setLanguage(lang){localStorage.setItem("dukaanLanguage",lang);if(activeAccount){activeAccount.language=lang;accounts=accounts.map(a=>a.id===activeAccount.id?activeAccount:a);saveAccounts()}render();applyLanguage(lang);}
$("languageSelect").onchange=e=>setLanguage(e.target.value);
if($("authLanguageSelect"))$("authLanguageSelect").onchange=e=>setLanguage(e.target.value);
$("settingsLanguage").onchange=e=>setLanguage(e.target.value);
$("saveSettings").onclick=()=>{data.settings={...(data.settings||{}),shopName:$("shopName").value};if(activeAccount){activeAccount.shop=data.settings.shopName;accounts=accounts.map(a=>a.id===activeAccount.id?activeAccount:a);saveAccounts();$("brandShopName").textContent=activeAccount.shop}save();alert("सेटिंग सेव हो गई।")};
$("shopName").value=(data.settings||{}).shopName||"";

// In-app bill/receipt viewer: works with compressed photos saved in the local app data.
document.addEventListener("click",e=>{const b=e.target.closest(".photo-open");if(!b)return;try{const src=decodeURIComponent(b.dataset.photo);let box=document.getElementById("photoViewer");if(!box){box=document.createElement("div");box.id="photoViewer";box.className="photo-viewer";box.innerHTML='<div class="photo-viewer-inner"><button type="button" id="closePhoto">✕ बंद करें</button><img id="photoViewerImg" alt="Bill or receipt"></div>';document.body.appendChild(box);box.addEventListener("click",ev=>{if(ev.target===box||ev.target.id==="closePhoto")box.hidden=true})}box.querySelector("img").src=src;box.hidden=false}catch(err){alert("यह फोटो उपलब्ध नहीं है। कृपया एंट्री में फोटो फिर से जोड़ें।")}});
const moduleConfig={
expenses:{title:"खर्च जोड़ें",kind:"expense",fields:["person","amount","date","notes","photo"]},
cashbook:{title:"नकद एंट्री",kind:"cash",fields:["direction","amount","date","notes"]},
staff:{title:"कर्मचारी रिकॉर्ड",kind:"staff",fields:["person","amount","date","notes"]},
sales:{title:"बिक्री जोड़ें",kind:"sale",fields:["person","item","amount","date","billNo","notes","photo"]},
purchase:{title:"खरीद जोड़ें",kind:"purchase",fields:["person","item","amount","date","billNo","notes","photo"]},
delivery:{title:"डिलीवरी चालान जोड़ें",kind:"delivery",fields:["person","item","amount","date","billNo","notes"]},
quotation:{title:"कोटेशन / अनुमान जोड़ें",kind:"quotation",fields:["person","item","amount","date","billNo","notes"]},
items:{title:"सामान जोड़ें",kind:"item",fields:["item","amount","notes"]},
performance:{title:"अवधि चुनें",kind:"filter",fields:[]},
itemreports:{title:"आइटम रिपोर्ट",kind:"filter",fields:[]}
};
function moduleForm(id,c){
 const fields=c.fields.map(f=>{
  if(f==="direction")return '<label>नकद प्रकार<select name="direction"><option value="in">पैसा आया</option><option value="out">पैसा गया</option></select></label>';
  if(f==="date")return '<label>तारीख<input name="date" type="date" required value="'+today+'"></label>';
  if(f==="photo")return '<label>बिल / रसीद फोटो<input name="photo" type="file" accept="image/*"></label>';
  if(f==="amount")return '<label>रकम / कीमत (₹)<input name="amount" type="number" min="0" step="0.01" required></label>';
  if(f==="person")return '<label>नाम / पार्टी<input name="person" placeholder="नाम लिखें"></label>';
  if(f==="item")return '<label>आइटम / सामान<input name="item" placeholder="सामान का नाम"></label>';
  if(f==="billNo")return '<label>बिल / चालान नंबर<input name="billNo"></label>';
  if(f==="notes")return '<label>विवरण<textarea name="notes" rows="2"></textarea></label>';
 }).join("");
 return '<form class="panel module-form" data-module="'+id+'"><h3>'+c.title+'</h3>'+fields+'<button class="primary">सेव करें</button></form><div class="section-heading"><h3>रिकॉर्ड</h3><span class="muted">DATE · DETAILS · AMOUNT</span></div><div id="records-'+id+'" class="list"></div>';
}
function moduleRecords(id){
 const arr=(data.modules||[]).filter(x=>x.module===id).sort((a,b)=>(b.date||"").localeCompare(a.date||"")||b.id-a.id);
 const target=$("records-"+id);if(target)target.innerHTML=arr.map(x=>'<div class="item"><div><b>'+esc(x.person||x.item||x.title||"एंट्री")+'</b><small>'+esc(x.date||"")+' · '+esc(x.notes||x.billNo||"")+(x.photo?' · <button class="photo-open" data-photo="'+encodeURIComponent(x.photo)+'">📷 फोटो देखें</button>':"")+'</small></div><span class="amount">'+(x.amount?money(x.amount):"")+'</span></div>').join("")||'<div class="empty">अभी कोई रिकॉर्ड नहीं है।</div>';
}
Object.entries(moduleConfig).forEach(([id,c])=>{const host=$("module-"+id);if(host)host.innerHTML=moduleForm(id,c);});
document.addEventListener("submit",async e=>{
 const form=e.target.closest(".module-form");if(!form)return;e.preventDefault();const id=form.dataset.module,c=moduleConfig[id],fd=new FormData(form),obj={id:Date.now(),module:id,type:c.kind,date:fd.get("date")||today,person:String(fd.get("person")||""),item:String(fd.get("item")||""),amount:Number(fd.get("amount")||0),billNo:String(fd.get("billNo")||""),notes:String(fd.get("notes")||"")};
 if(id==="cashbook")obj.type=fd.get("direction")==="in"?"cashin":"cashout";
 if(id==="staff")obj.type="staff";
 try{const file=fd.get("photo");if(file&&file.size)obj.photo=await compressImage(file);data.modules=data.modules||[];data.modules.push(obj);save();form.reset();const dateField=form.querySelector('[name="date"]');if(dateField)dateField.value=today;moduleRecords(id);alert("रिकॉर्ड सेव हो गया।")}catch(err){alert("फोटो/रिकॉर्ड सेव नहीं हो सका। बैकअप लेकर कुछ स्टोरेज खाली करें।")}
});
function setupPeriodReports(){
 const host=$("module-performance");if(host)host.innerHTML='<div class="panel"><label>शुरुआत<input id="perfFrom" type="date" value="'+today.slice(0,8)+'01"></label><label>अंत<input id="perfTo" type="date" value="'+today+'"></label><button class="primary" id="runPerformance">रिपोर्ट दिखाएँ</button></div><div id="performanceResult" class="stats-grid"></div>';
 const itemHost=$("module-itemreports");if(itemHost)itemHost.innerHTML='<div class="panel"><label>शुरुआत<input id="itemFrom" type="date" value="'+today.slice(0,8)+'01"></label><label>अंत<input id="itemTo" type="date" value="'+today+'"></label><button class="primary" id="runItemReport">रिपोर्ट दिखाएँ</button></div><div id="itemReportResult" class="list"></div>';
}
setupPeriodReports();
document.addEventListener("click",e=>{
 if(e.target.id==="runPerformance"){const a=$("perfFrom").value,b=$("perfTo").value,rows=data.entries.filter(x=>x.date>=a&&x.date<=b),mods=(data.modules||[]).filter(x=>x.date>=a&&x.date<=b),sum=(arr,type)=>arr.filter(x=>x.type===type).reduce((s,x)=>s+Number(x.amount||0),0),sales=sum(rows,"sale")+sum(mods,"sale"),purchases=sum(rows,"purchase")+sum(mods,"purchase"),expenses=sum(rows,"expense")+sum(mods,"expenses");$("performanceResult").innerHTML=[["बिक्री",sales],["खरीद",purchases],["खर्च",expenses],["अनुमानित अंतर",sales-purchases-expenses]].map(x=>'<article><span>'+x[0]+'</span><strong>'+money(x[1])+'</strong></article>').join("")}
 if(e.target.id==="runItemReport"){const a=$("itemFrom").value,b=$("itemTo").value,rows=(data.modules||[]).filter(x=>x.date>=a&&x.date<=b&&x.item);$("itemReportResult").innerHTML=rows.map(x=>'<div class="item"><b>'+esc(x.item)+'</b><small>'+esc(x.date)+' · '+esc(x.module)+'</small><span>'+money(x.amount)+'</span></div>').join("")||'<div class="empty">इस अवधि में आइटम रिकॉर्ड नहीं है।</div>'}
});
["expenses","cashbook","staff","sales","purchase","delivery","quotation","items"].forEach(moduleRecords);
$("settingsBackup").onclick=()=>$("backupBtn").click();

const currentLang=localStorage.getItem("dukaanLanguage")||"hi";applyLanguage(currentLang);
if(accounts.length){showAuth("login")}else{showAuth("register")}
