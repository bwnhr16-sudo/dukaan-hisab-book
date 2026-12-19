DUKAAN HISAB BOOK — MSG91 OTP + LOGIN UPDATE
========================================

WHAT IS INCLUDED
- Password login backed by the server (passwords are stored as scrypt hashes).
- Login with OTP using MSG91 Send OTP + Verify OTP APIs.
- Forgot Password using a verified MSG91 OTP.
- English/Hindi language selector. The interface translation dictionary covers the authentication screens, navigation, common forms, reports and generated record labels. Customer-entered names, notes, bill numbers and other user-entered data are intentionally not translated.
- Updated Dukaan Hisab Book logo and shop ledger UI are included. Ledger/business data continues to be stored in the current browser on this version.

IMPORTANT: THIS IS A SERVER-REQUIRED PACKAGE
A plain HTML file cannot send real OTPs. Do not open index.html directly with file://. Deploy/run this folder on a Node.js server and access it over HTTPS in production.

REQUIREMENTS
- Node.js 18.17 or newer
- A MSG91 account with an approved OTP template configured for India/DLT as required
- MSG91 Auth Key and OTP Template ID

SETUP (WINDOWS)
1. Extract this ZIP on the computer/server that will host the app.
2. Install Node.js 18.17+.
3. Open Command Prompt in this folder and run: npm install
4. Copy .env.example to a new file named .env.
5. Edit .env and set:
   MSG91_AUTH_KEY=your_real_auth_key
   MSG91_TEMPLATE_ID=your_otp_template_id
   Keep these secrets only in .env on the server. Never put them in index.html or app.js.
6. Run: npm start
7. Open http://localhost:3000 to test. For customers, configure a domain and HTTPS reverse proxy/hosting before public use.

MSG91 TEMPLATE
- Create/configure an OTP template in the MSG91 dashboard.
- The template must contain MSG91's required ##OTP## variable.
- Complete the required Indian DLT/entity/template approvals and ensure the template is enabled for the intended traffic.
- This package requests a 6-digit OTP with a 5-minute expiry. MSG91 generates, sends and verifies the OTP.

SECURITY NOTES
- Auth Key stays on the server and is never sent to the browser.
- Passwords are hashed with Node.js scrypt; they are not stored in plaintext.
- API requests have basic rate limiting and OTP resend cooldown.
- Use HTTPS in production. Configure backups and restrict access to the server's data folder.
- The included JSON file database is suitable only for a small starter deployment. For a public multi-shop production service, use a managed database, durable backups, monitoring, stronger per-phone/IP abuse controls and a proper session/auth token strategy.

EXISTING OFFLINE DATA
The earlier ZIP stored accounts/passwords in each browser's localStorage and did not have a central server account database. Those offline accounts cannot automatically be verified by this new server. Existing ledger data remains in that browser, but a shop owner may need to create a new server account and restore/migrate a backup. Make a backup before replacing the old files.

API ROUTES
POST /api/register
POST /api/login/password
POST /api/otp/send        { phone, purpose: "login" | "reset" }
POST /api/otp/verify-login
POST /api/password/reset
GET  /health

MSG91 DOCUMENTATION
Send OTP: https://docs.msg91.com/en/otp/sendotp
Verify OTP: https://docs.msg91.com/otp/verify-otp
India/DLT setup: https://msg91.com/help/sendotp/step-by-step-process-to-configure-otp

PASSWORD LOGIN TROUBLESHOOTING
- Open the app through the Node.js server URL, not by opening index.html directly.
- The new server has its own account database at data/accounts.json. Accounts created in the older browser-only/offline version are not automatically present in this server database.
- If an old offline account is used, create a new server account with the same mobile number (if it is not already registered) or migrate accounts using a secure, planned migration process. Do not put passwords or MSG91 keys into browser files.
- If the server account exists but the password is wrong, use Forgot Password after MSG91 is configured.
