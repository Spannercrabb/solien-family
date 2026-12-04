import "server-only";
import { checkBotId } from "botid/server";
import { verifyTurnstile } from "./turnstile";

// One place that decides "is this a person?" for the form and the admin sign-in.
//  1. Vercel BotID (always on when running on Vercel; free Basic level).
//  2. Cloudflare Turnstile, only if TURNSTILE_SECRET_KEY is configured: an optional
//     second layer that switches itself on when the keys are added.
export async function passesBotCheck(form: FormData, ip: string | null, action: "contribute" | "admin_login"): Promise<boolean> {
  if (process.env.VERCEL === "1") {
    const verdict = await checkBotId();
    if (verdict.isBot && !verdict.bypassed) return false;
  }
  if (process.env.TURNSTILE_SECRET_KEY) {
    return verifyTurnstile(String(form.get("cf-turnstile-response") || ""), ip, action);
  }
  return true;
}
