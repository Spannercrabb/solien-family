"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { adminSession, authClient } from "@/lib/admin-auth";
import { adminDb } from "@/lib/server-env";
import { passesBotCheck } from "@/lib/bot-check";

export type EnrollState = { factorId?: string; qr?: string; secret?: string; error?: string };

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
}

/** Start setting up an authenticator app: returns a QR code to scan. */
export async function startEnroll(): Promise<EnrollState> {
  const s = await adminSession();
  if (s.state === "signed-out") redirect("/admin/login");
  if (s.state === "ok") redirect("/admin");
  if (!(await passesBotCheck(new FormData(), await clientIp(), "admin_login", { turnstile: false }))) {
    return { error: "The request looked automated, so it was blocked. Reload the page and try again." };
  }
  const supabase = await authClient();
  const factors = await supabase.auth.mfa.listFactors();
  if (factors.error) return { error: "Couldn't start the set-up. Reload and try again." };
  if (factors.data.totp.length > 0) return { error: "An authenticator app is already set up for this account. Enter its code instead." };
  // Clear half-finished attempts (a QR shown but never confirmed).
  for (const f of factors.data.all.filter((f) => f.factor_type === "totp" && f.status !== "verified")) {
    await supabase.auth.mfa.unenroll({ factorId: f.id });
  }
  const res = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `solien-admin-${Date.now()}`, issuer: "Solien Besena admin" });
  if (res.error) return { error: "Couldn't start the set-up. Reload and try again." };
  return {
    factorId: res.data.id,
    qr: `data:image/svg+xml;utf-8,${encodeURIComponent(res.data.totp.qr_code)}`,
    secret: res.data.totp.secret,
  };
}

/** Check a 6-digit code (finishes set-up, or completes sign-in).
 *  Per-account lockout: 5 wrong codes in 15 minutes signs the session out and
 *  refuses further codes for 15 minutes; the doja1 poller pushes Dom an alert. */
export async function verifyCode(_prev: { error?: string } | undefined, form: FormData) {
  const s = await adminSession();
  if (s.state === "signed-out") redirect("/admin/login");
  if (s.state === "ok") redirect("/admin");
  if (!(await passesBotCheck(form, await clientIp(), "admin_login", { turnstile: false }))) {
    return { error: "The request looked automated, so it was blocked. Reload the page and try again." };
  }
  const supabase = await authClient();
  const { data: u } = await supabase.auth.getUser();
  const userId = u.user?.id;
  if (!userId) redirect("/admin/login");

  const factorId = String(form.get("factorId") || "");
  const code = String(form.get("code") || "").replace(/\s+/g, "");
  if (!/^\d{6}$/.test(code)) return { error: "Enter the 6-digit code from your authenticator app." };
  const factors = await supabase.auth.mfa.listFactors();
  const own = factors.data?.all.some((f) => f.id === factorId && f.factor_type === "totp");
  if (!own) return { error: "That set-up has expired. Reload the page and start again." };

  // Record the attempt BEFORE checking the code, so simultaneous requests can't all
  // slip in under the limit; a correct code deletes its own record afterwards.
  // Any database error refuses the attempt (fail closed).
  const db = adminDb();
  const attempt = await db.from("admin_mfa_failures").insert({ user_id: userId }).select("id").single();
  if (attempt.error || !attempt.data) return { error: "Couldn't check the code right now. Try again in a minute." };
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const recent = await db.from("admin_mfa_failures").select("id", { count: "exact", head: true }).eq("user_id", userId).gte("at", since);
  if (recent.error) return { error: "Couldn't check the code right now. Try again in a minute." };
  const used = recent.count ?? MAX_FAILURES + 1; // includes this attempt
  if (used > MAX_FAILURES) {
    await supabase.auth.signOut();
    redirect("/admin/login?locked=1");
  }

  const res = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  if (res.error) {
    const left = MAX_FAILURES - used;
    if (left <= 0) {
      await supabase.auth.signOut();
      redirect("/admin/login?locked=1");
    }
    return { error: `That code didn't work (${left} ${left === 1 ? "try" : "tries"} left). Codes change every 30 seconds: use the current one.` };
  }
  await db.from("admin_mfa_failures").delete().eq("id", attempt.data.id); // a correct code isn't a failure
  redirect("/admin");
}
