// Mints an OpenUI Cloud (Thesys) Gateway key without ever printing it.
//   node scripts/mint-key.mjs url     -> writes the auth URL to /tmp/pkce.json and prints it
//   node scripts/mint-key.mjs finish <code> -> exchanges the code, mints the key, writes .env
import fs from "node:fs";
import crypto from "node:crypto";

const CLIENT_ID = "create-c1-app";
const ISSUER = "https://api.app.thesys.dev/oidc";
const REDIRECT = "http://localhost:53682/cb";
const STATE = "/tmp/pkce.json";

const b64url = (buf) => buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

if (process.argv[2] === "url") {
  const verifier = b64url(crypto.randomBytes(48));
  const challenge = b64url(crypto.createHash("sha256").update(verifier).digest());
  const state = b64url(crypto.randomBytes(16));
  const url = `${ISSUER}/auth?` + new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT,
    response_type: "code",
    scope: "openid profile email org_claims offline_access",
    code_challenge: challenge,
    code_challenge_method: "S256",
    state,
  }).toString();
  fs.writeFileSync(STATE, JSON.stringify({ verifier, state, redirect: REDIRECT }));
  console.log(url);
} else if (process.argv[2] === "finish") {
  const { verifier } = JSON.parse(fs.readFileSync(STATE, "utf8"));
  const code = process.argv[3];
  if (!code) throw new Error("no code");
  const tokenRes = await fetch(`${ISSUER}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: REDIRECT,
      client_id: CLIENT_ID,
      code_verifier: verifier,
    }),
  });
  if (!tokenRes.ok) throw new Error("token exchange failed: " + tokenRes.status + " " + (await tokenRes.text()).slice(0, 300));
  const tokens = await tokenRes.json();
  const accessToken = tokens.access_token;
  const me = await fetch(`${ISSUER}/me`, { headers: { Authorization: `Bearer ${accessToken}` } });
  const profile = await me.json();
  const orgId = profile?.org_claims?.[0]?.orgId;
  if (!orgId) throw new Error("no org on this account");
  const res = await fetch("https://api.app.thesys.dev/application/application.createApiKeyWithOidc", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ name: "slip-buildathon", orgId, usageType: "C1" }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error("mint failed: " + res.status + " " + text.slice(0, 300));
  let key;
  try {
    const parsed = JSON.parse(text);
    key = parsed.apiKey ?? parsed.key ?? parsed.data?.apiKey ?? parsed.data?.key;
  } catch { key = undefined; }
  if (!key) throw new Error("mint response had no key field");
  // Write it straight into .env; never log it.
  const envPath = "/tmp/btc/slip/.env";
  const lines = fs.readFileSync(envPath, "utf8").split("\n");
  const out = lines.map((l) => (l.startsWith("THESYS_API_KEY=") ? `THESYS_API_KEY=${key}` : l));
  if (!out.some((l) => l.startsWith("THESYS_API_KEY="))) out.push(`THESYS_API_KEY=${key}`);
  fs.writeFileSync(envPath, out.join("\n"));
  console.log(`key written to .env (length ${key.length}, prefix ${key.slice(0, 6)})`);
} else {
  console.log("usage: url | finish <code>");
}
