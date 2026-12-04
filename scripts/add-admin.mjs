#!/usr/bin/env node
// Add (or reset) a family admin for solien.me /admin.
//
//   node scripts/add-admin.mjs someone@example.com [--reset-mfa] [--no-vercel] [--yes] [--first-admin]
//   node scripts/add-admin.mjs --status        list admins and whether their code app is set up
//
// 1. Creates the Supabase Auth user with a strong random password (or sets a new
//    one if the account exists) and prints the password ONCE.
// 2. Adds the email to ADMIN_EMAILS on Vercel (production + preview) unless
//    --no-vercel. It reads the live list first and refuses to write if it can't
//    (so it can never drop an existing admin); --first-admin allows an empty list.
//    Redeploy afterwards (`vercel deploy --prod`) for it to apply.
// 3. --reset-mfa removes the account's authenticator app (lost phone), so the
//    next sign-in sets up a new one. It also sets a new password.
//
// On first sign-in the admin scans a QR code into an authenticator app. Until they
// do, anyone with the password could set up THEIR app: hand the password over only
// when the admin is ready to sign in, and check --status afterwards.
// Compromised account: remove the email from ADMIN_EMAILS on Vercel and redeploy
// (that ends access at once, even for sessions already past the second step).
//
// Needs SUPABASE_URL and SUPABASE_SECRET_KEY (read from .env.local if present).

import { readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createInterface } from "node:readline/promises";

const args = process.argv.slice(2);
const statusOnly = args.includes("--status");
const email = (args.find((a) => !a.startsWith("--")) || "").trim().toLowerCase();
if (!statusOnly && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("usage: node scripts/add-admin.mjs someone@example.com [--reset-mfa] [--no-vercel] [--yes] [--first-admin]\n       node scripts/add-admin.mjs --status");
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

if (statusOnly) {
  const { users } = await api("GET", "/auth/v1/admin/users?per_page=200");
  if (!users.length) console.log("No admin accounts.");
  for (const u of users) {
    const verified = (u.factors || []).filter((f) => f.status === "verified").length;
    console.log(`${u.email}  code app: ${verified ? "set up" : "NOT set up yet"}  last sign-in: ${u.last_sign_in_at || "never"}`);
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

if (!args.includes("--no-vercel")) {
  // Read the live list from Vercel first and NEVER write a list that drops anyone.
  const tmp = join(tmpdir(), `solien-env-${process.pid}-${Date.now()}.tmp`); // outside the repo
  let live = null;
  try {
    execFileSync("vercel", ["env", "pull", "--environment=production", "--yes", JSON.stringify(tmp)], { stdio: ["ignore", "pipe", "pipe"], shell: true });
    const m = readFileSync(tmp, "utf8").match(/^ADMIN_EMAILS=(?:"([^"\n]*)"|([^\n]*))$/m);
    if (m) live = (m[1] ?? m[2] ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  } catch (e) {
    console.error(`Couldn't read ADMIN_EMAILS from Vercel (${String(e.message).split("\n")[0]}).`);
  } finally {
    rmSync(tmp, { force: true }); // the pulled file holds every production secret
  }
  const first = args.includes("--first-admin");
  const before = (live || []).filter((e) => e !== "saul-test@solien.me");
  if (live === null || (before.length === 0 && !first)) {
    console.error("Refusing to update Vercel: the current admin list couldn't be read or is empty.\n" +
      "If this really is the first admin, re-run with --first-admin. The Supabase account above was still created/updated.");
    process.exitCode = 1;
    return;
  }
  const next = [...new Set([...before, email])];
  console.log(`ADMIN_EMAILS on Vercel\n  now:  ${live.join(",") || "(empty)"}\n  next: ${next.join(",")}`);
  if (!args.includes("--yes")) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const ok = (await rl.question("Write this to production and preview? [y/N] ")).trim().toLowerCase() === "y";
    rl.close();
    if (!ok) { console.log("Vercel not changed."); return; }
  }
  for (const target of ["production", "preview"]) {
    execFileSync("vercel", ["env", "add", "ADMIN_EMAILS", target, "--yes", "--force"], { input: next.join(","), stdio: ["pipe", "ignore", "inherit"], shell: true });
  }
  console.log("Written. Redeploy for it to apply: vercel deploy --prod");
}

console.log(`\nOne-time password for ${email} (give it to them privately; it is not stored anywhere):\n\n    ${password}\n`);
console.log("They sign in at https://solien.me/admin, then scan a QR code with an authenticator app.");
}
