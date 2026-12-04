import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { createServerClient } from "@supabase/ssr";
import { adminDb, env } from "./server-env";

// Admin sign-in: Supabase Auth email + password (public sign-ups are off in the
// project), then a 6-digit code from an authenticator app (TOTP). Being signed in
// is not enough on its own: the email must be in the admins table AND the session must
// have passed the second step (assurance level aal2). Every admin page and every
// admin action calls requireAdmin().

export async function authClient() {
  const store = await cookies();
  return createServerClient(env.supabaseUrl, env.supabasePublishableKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, { ...options, sameSite: "lax", secure: true, httpOnly: true, path: "/" }));
        } catch {
          // Called from a Server Component, where cookies are read-only; proxy.ts refreshes them.
        }
      },
    },
  });
}

export type AdminSession =
  | { state: "signed-out" }
  | { state: "needs-code"; email: string } // password OK, second step not done yet
  | { state: "ok"; email: string };

export async function adminSession(): Promise<AdminSession> {
  // The session check reads the clock (token expiry): per request, never prerendered.
  await io();
  const supabase = await authClient();
  const { data, error } = await supabase.auth.getUser(); // validated by Supabase, not just the cookie
  if (error || !data.user?.email) return { state: "signed-out" };
  const email = data.user.email.toLowerCase();
  if (!(await isAllowlisted(email))) return { state: "signed-out" };
  const aal = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal.error || aal.data.currentLevel !== "aal2") return { state: "needs-code", email };
  return { state: "ok", email };
}

/** The admin allowlist (public.admins, service-role only). Fails closed on error. */
export async function isAllowlisted(email: string): Promise<boolean> {
  const { data, error } = await adminDb().from("admins").select("email").eq("email", email.toLowerCase()).maybeSingle();
  return !error && !!data;
}

export async function currentAdmin(): Promise<string | null> {
  const s = await adminSession();
  return s.state === "ok" ? s.email : null;
}

export async function requireAdmin(): Promise<string> {
  const s = await adminSession();
  if (s.state === "signed-out") redirect("/admin/login");
  if (s.state === "needs-code") redirect("/admin/mfa");
  return s.email;
}
