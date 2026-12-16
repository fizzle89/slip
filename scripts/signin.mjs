// Signs in to OpenUI Cloud (Thesys) in a local headless Chromium, captures the
// OIDC code on a loopback callback, mints a Gateway key and writes it to .env
// without printing it. MODE=inspect only reports the sign-in form.
import http from "node:http";
import fs from "node:fs";
import crypto from "node:crypto";
import { chromium } from "playwright";

const CLIENT_ID = "create-c1-app";
const ISSUER = "https://api.app.thesys.dev/oidc";
const PORT = 53682;
const MODE = process.env.MODE || "inspect";
const EMAIL = process.env.SIGNIN_EMAIL || "fuseini.metadata@gmail.com";

const b64url = (b) => b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const verifier = b64url(crypto.randomBytes(48));
const challenge = b64url(crypto.createHash("sha256").update(verifier).digest());
const state = b64url(crypto.randomBytes(16));
const REDIRECT = `http://localhost:${PORT}/cb`;
const authUrl = `${ISSUER}/auth?` + new URLSearchParams({
  client_id: CLIENT_ID, redirect_uri: REDIRECT, response_type: "code",
  scope: "openid profile email", code_challenge: challenge,
  code_challenge_method: "S256", state,
}).toString();

let resolveCode;
const codePromise = new Promise((r) => (resolveCode = r));
const server = http.createServer((req, res) => {
  const u = new URL(req.url, REDIRECT);
  res.writeHead(200, { "Content-Type": "text/html" });
  res.end("<p>Signed in. You can close this tab.</p>");
  if (u.searchParams.get("code")) resolveCode({ code: u.searchParams.get("code") });
  else resolveCode({ error: u.searchParams.get("error") + " " + (u.searchParams.get("error_description") || "") });
});
await new Promise((r) => server.listen(PORT, r));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
const log = (...a) => console.log(...a);
await page.goto(authUrl, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(3500);
log("URL:", page.url());
const dump = async (tag) => {
  const info = await page.evaluate(() => ({
    text: document.body.innerText.slice(0, 900),
    inputs: [...document.querySelectorAll("input,button,a")].slice(0, 30).map((el) => ({
      tag: el.tagName, type: el.type || null, name: el.name || null, id: el.id || null,
      text: (el.innerText || el.placeholder || "").slice(0, 60),
    })),
  }));
  log("== " + tag + "\n" + JSON.stringify(info, null, 1));
};
await dump("landing");
await page.screenshot({ path: "/tmp/signin-1.png", fullPage: true });
if (MODE === "inspect") { await browser.close(); server.close(); process.exit(0); }

// Tick the terms box, then take the email path.
await page.locator('input[type="checkbox"]').first().check({ force: true });
await page.getByRole("button", { name: /Continue with email/i }).click();
await page.waitForTimeout(2500);
await dump("after-email-click");
await page.screenshot({ path: "/tmp/signin-2.png", fullPage: true });
if (MODE === "inspect-email") { await browser.close(); server.close(); process.exit(0); }

await page.locator('input[type="text"]').first().fill(EMAIL);
await page.getByRole("button", { name: /Get OTP/i }).click();
await page.waitForTimeout(3000);
await dump("otp-requested");
fs.writeFileSync("/tmp/signin-stage.txt", "waiting-for-otp");

// The code arrives by email; a separate step writes it here.
let otp = "";
for (let i = 0; i < 120; i++) {
  if (fs.existsSync("/tmp/otp.txt")) {
    otp = fs.readFileSync("/tmp/otp.txt", "utf8").trim();
    if (/^\d{4,8}$/.test(otp)) break;
  }
  await page.waitForTimeout(1000);
}
if (!otp) { console.log("NO_OTP"); await browser.close(); server.close(); process.exit(2); }
console.log("otp received, length", otp.length);
const codeInput = page.locator('input[type="text"], input[type="tel"], input[inputmode="numeric"]').last();
await codeInput.fill(otp);
await page.waitForTimeout(500);
const submit = page.getByRole("button", { name: /Verify|Continue|Sign in|Submit/i }).last();
if (await submit.count()) await submit.click().catch(() => {});
await page.waitForTimeout(4000);
console.log("URL after otp:", page.url());
await dump("after-otp");
await page.screenshot({ path: "/tmp/signin-3.png", fullPage: true });
fs.writeFileSync("/tmp/signin-stage.txt", "after-otp");

// Approve the consent screen if one is shown.
const allow = page.getByRole("button", { name: /Allow|Approve|Authorize|Continue|Yes/i }).first();
if (await allow.count()) { await allow.click().catch(() => {}); await page.waitForTimeout(3000); }
await dump("after-consent");
await page.screenshot({ path: "/tmp/signin-4.png", fullPage: true });

const result = await Promise.race([codePromise, new Promise((r) => setTimeout(() => r({ error: "timeout" }), 25000))]);
if (!result.code) { console.log("NO_CODE:", result.error); await browser.close(); server.close(); process.exit(3); }
console.log("got authorization code, length", result.code.length);
server.close();
await browser.close();

// Exchange and mint. The key is written to .env and never printed.
const tokenRes = await fetch(`${ISSUER}/token`, {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({
    grant_type: "authorization_code", code: result.code,
    redirect_uri: REDIRECT, client_id: CLIENT_ID, code_verifier: verifier,
  }),
});
if (!tokenRes.ok) { console.log("TOKEN_FAILED", tokenRes.status, (await tokenRes.text()).slice(0, 200)); process.exit(4); }
const tokens = await tokenRes.json();
const me = await fetch(`${ISSUER}/me`, { headers: { Authorization: `Bearer ${tokens.access_token}` } });
const profile = await me.json();
const orgId = profile?.org_claims?.[0]?.orgId;
console.log("signed in as org:", orgId ? "yes" : "none");
if (!orgId) process.exit(5);
const res = await fetch("https://api.app.thesys.dev/application/application.createApiKeyWithOidc", {
  method: "POST",
  headers: { Authorization: `Bearer ${tokens.access_token}`, "Content-Type": "application/json", Accept: "application/json" },
  body: JSON.stringify({ name: "slip-buildathon", orgId, usageType: "C1" }),
});
const text = await res.text();
if (!res.ok) { console.log("MINT_FAILED", res.status, text.slice(0, 300)); process.exit(6); }
let key;
try { const parsed = JSON.parse(text); key = parsed.apiKey ?? parsed.key ?? parsed.data?.apiKey ?? parsed.data?.key; } catch {}
if (!key) { console.log("NO_KEY_FIELD", Object.keys(JSON.parse(text))); process.exit(7); }
const envPath = "/tmp/btc/slip/.env";
const lines = fs.readFileSync(envPath, "utf8").split("\n");
const out = lines.map((l) => (l.startsWith("THESYS_API_KEY=") ? `THESYS_API_KEY=${key}` : l));
if (!out.some((l) => l.startsWith("THESYS_API_KEY="))) out.push(`THESYS_API_KEY=${key}`);
fs.writeFileSync(envPath, out.join("\n"));
console.log("KEY_WRITTEN length=" + key.length + " prefix=" + key.slice(0, 5));
process.exit(0);
