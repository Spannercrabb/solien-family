import "server-only";
import { createClient } from "@supabase/supabase-js";

// Server-only configuration. Nothing in this file may be imported by a client
// component ("server-only" makes that a build error).

function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}`);
  return v;
}

export const env = {
  get supabaseUrl() { return need("SUPABASE_URL"); },
  get supabaseSecretKey() { return need("SUPABASE_SECRET_KEY"); },
  get supabasePublishableKey() { return need("SUPABASE_PUBLISHABLE_KEY"); },
  /** Optional: Turnstile is an extra layer on top of Vercel BotID. */
  get turnstileSecret() { return process.env.TURNSTILE_SECRET_KEY || ""; },
  get ipHashSalt() { return need("IP_HASH_SALT"); },
  /** Lower-case emails allowed into /admin, comma-separated. */
  get adminEmails() {
    return (process.env.ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  },
};

export const BUCKET = "contributions";

/** Service-role client: bypasses RLS. Server only, never per-user. */
export function adminDb() {
  return createClient(env.supabaseUrl, env.supabaseSecretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
