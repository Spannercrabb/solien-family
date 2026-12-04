#!/usr/bin/env node
// Add (or reset) a family admin for solien.me /admin.
//
//   node scripts/add-admin.mjs someone@example.com [--reset-mfa] [--no-vercel]
//
// 1. Creates the Supabase Auth user with a strong random password (or sets a new
//    one if the account exists) and prints the password ONCE.
// 2. Adds the email to ADMIN_EMAILS on Vercel (production + preview) unless
//    --no-vercel. Redeploy afterwards (`vercel deploy --prod`) for it to apply.
// 3. --reset-mfa removes the account's authenticator app (lost phone), so the
//    next sign-in sets up a new one.
// On first sign-in the admin scans a QR code into an authenticator app.
//
// Needs SUPABASE_URL and SUPABASE_SECRET_KEY (read from .env.local if present).

import { readFileSync, existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const email = (args.find((a) => !a.startsWith("--")) || "").trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("usage: node scripts/add-admin.mjs someone@example.com [--reset-mfa] [--no-vercel]");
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
const api = async (method, path, body) => {
  const r = await fetch(url + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : null;
};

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

if (!args.includes("--no-vercel")) {
  const current = (env.ADMIN_EMAILS_CURRENT || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  // Read the live value from Vercel (production) so we never drop an existing admin.
  let live = current;
  try {
    const out = execFileSync("vercel", ["env", "pull", "--environment=production", "--yes", ".vercel/.env.production.tmp"], { stdio: ["ignore", "pipe", "pipe"], shell: true });
    void out;
    const pulled = readFileSync(".vercel/.env.production.tmp", "utf8").match(/^ADMIN_EMAILS="?([^"\n]*)"?/m);
    if (pulled) live = pulled[1].split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  } catch { /* fall back to ADMIN_EMAILS_CURRENT */ }
  const next = [...new Set([...live.filter((e) => e !== "saul-test@solien.me"), email])].join(",");
  for (const target of ["production", "preview"]) {
    execFileSync("vercel", ["env", "add", "ADMIN_EMAILS", target, "--yes", "--force"], { input: next, stdio: ["pipe", "ignore", "inherit"], shell: true });
  }
  try { execFileSync("node", ["-e", "require('fs').rmSync('.vercel/.env.production.tmp',{force:true})"]); } catch {}
  console.log(`ADMIN_EMAILS on Vercel is now: ${next}\nRedeploy for it to apply: vercel deploy --prod`);
}

console.log(`\nOne-time password for ${email} (give it to them privately; it is not stored anywhere):\n\n    ${password}\n`);
console.log("They sign in at https://solien.me/admin, then scan a QR code with an authenticator app.");
