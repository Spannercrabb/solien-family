"use server";

import { redirect } from "next/navigation";
import { adminSession, authClient } from "@/lib/admin-auth";

export type EnrollState = { factorId?: string; qr?: string; secret?: string; error?: string };

/** Start setting up an authenticator app: returns a QR code to scan. */
export async function startEnroll(): Promise<EnrollState> {
  const s = await adminSession();
  if (s.state === "signed-out") redirect("/admin/login");
  if (s.state === "ok") redirect("/admin");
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

/** Check a 6-digit code (finishes set-up, or completes sign-in). */
export async function verifyCode(_prev: { error?: string } | undefined, form: FormData) {
  const s = await adminSession();
  if (s.state === "signed-out") redirect("/admin/login");
  if (s.state === "ok") redirect("/admin");
  const factorId = String(form.get("factorId") || "");
  const code = String(form.get("code") || "").replace(/\s+/g, "");
  if (!/^\d{6}$/.test(code)) return { error: "Enter the 6-digit code from your authenticator app." };
  const supabase = await authClient();
  const factors = await supabase.auth.mfa.listFactors();
  const own = factors.data?.all.some((f) => f.id === factorId && f.factor_type === "totp");
  if (!own) return { error: "That set-up has expired. Reload the page and start again." };
  const res = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  if (res.error) return { error: "That code didn't work. Codes change every 30 seconds: try the current one." };
  redirect("/admin");
}
