#!/usr/bin/env node
// Add, reset or remove a family admin for solien.me /admin.
//
//   node scripts/add-admin.mjs someone@example.com [--reset-mfa]   add (or reset password)
//   node scripts/add-admin.mjs someone@example.com --remove        remove: access ends on their next click
//   node scripts/add-admin.mjs --status                            list admins + code-app status
//
// Adding creates the Supabase Auth user with a strong random password (or sets a
// new one if the account exists), puts the email in the public.admins allowlist,
// and prints the password ONCE. No redeploy needed. --reset-mfa removes the
// account's authenticator app (lost phone) and sets a new password.
//
// On first sign-in the admin scans a QR code into an authenticator app. Until they
// do, anyone with the password could set up THEIR app: hand the password over only
// when the admin is ready to sign in, and check --status afterwards.
// Compromised account: --remove (instant, even for sessions already signed in).
//
// Needs SUPABASE_URL and SUPABASE_SECRET_KEY (read from .env.local if present).

import { readFileSync, existsSync } from "node:fs";
import { randomBytes } from "node:crypto";

const args = process.argv.slice(2);
const statusOnly = args.includes("--status");
const email = (args.find((a) => !a.startsWith("--")) || "").trim().toLowerCase();
if (!statusOnly && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("usage: node scripts/add-admin.mjs someone@example.com [--reset-mfa | --remove]\n       node scripts/add-admin.mjs --status");
  process.exit(2);
}
const env = { ...process.env };
if (existsSync(".env.local")) {
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !env[m[1]]) env[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
  }
}
const url = env.SUPABASE_URL, key = env.SUPABASE_SECRET_KEY;
if (!url || !key) { console.error("SUPABASE_URL / SUPABASE_SECRET_KEY not set"); process.exit(2); }
const h = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
const api = async (method, path, body, extra = {}) => {
  const r = await fetch(url + path, { method, headers: { ...h, ...extra }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : null;
};

if (statusOnly) {
  const { users } = await api("GET", "/auth/v1/admin/users?per_page=200");
  const allow = new Set(((await api("GET", "/rest/v1/admins?select=email")) || []).map((r) => r.email));
  if (!users.length && !allow.size) console.log("No admin accounts.");
  for (const u of users) {
    const verified = (u.factors || []).filter((f) => f.status === "verified").length;
    console.log(`${u.email}  allowed: ${allow.has((u.email || "").toLowerCase()) ? "yes" : "NO"}  code app: ${verified ? "set up" : "NOT set up yet"}  last sign-in: ${u.last_sign_in_at || "never"}`);
    allow.delete((u.email || "").toLowerCase());
  }
  for (const e of allow) console.log(`${e}  allowed: yes  (no account yet)`);
} else if (args.includes("--remove")) {
  const gone = await api("DELETE", `/rest/v1/admins?email=eq.${encodeURIComponent(email)}`, undefined, { Prefer: "return=representation" });
  if (!gone || gone.length === 0) {
    console.error(`${email} was NOT on the admin allowlist: nothing removed. Check the spelling with --status.`);
    process.exitCode = 1;
  } else {
    console.log(`${email} removed from the admin allowlist: access ends on their next request.`);
    console.log("Their sign-in account still exists (harmless without the allowlist); delete it in Supabase if wanted.");
  }
} else {
  await addAdmin();
}

async function addAdmin() {
const password = randomBytes(18).toString("base64url"); // 24 chars, ~144 bits
let user = null;
for (let page = 1; !user; page++) {
  const { users } = await api("GET", `/auth/v1/admin/users?page=${page}&per_page=200`);
  user = users.find((u) => (u.email || "").toLowerCase() === email) || null;
  if (users.length < 200) break;
}
if (user) {
  await api("PUT", `/auth/v1/admin/users/${user.id}`, { password, email_confirm: true });
  console.log(`Existing account ${email}: password reset.`);
} else {
  user = await api("POST", "/auth/v1/admin/users", { email, password, email_confirm: true });
  console.log(`Created admin account ${email}.`);
}
if (args.includes("--reset-mfa")) {
  const res = await api("GET", `/auth/v1/admin/users/${user.id}/factors`);
  const factors = Array.isArray(res) ? res : res?.factors ?? [];
  for (const f of factors) await api("DELETE", `/auth/v1/admin/users/${user.id}/factors/${f.id}`);
  console.log(`Removed ${factors.length} authenticator app(s); the next sign-in sets up a new one.`);
}

await api("POST", "/rest/v1/admins?on_conflict=email", { email }, { Prefer: "resolution=ignore-duplicates,return=minimal" });
console.log(`${email} is on the admin allowlist (no redeploy needed).`);

console.log(`\nOne-time password for ${email} (give it to them privately; it is not stored anywhere):\n\n    ${password}\n`);
console.log("They sign in at https://solien.me/admin, then scan a QR code with an authenticator app.");
}
