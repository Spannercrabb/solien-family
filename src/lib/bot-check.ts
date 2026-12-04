import "server-only";
import { checkBotId } from "botid/server";
import { verifyTurnstile } from "./turnstile";

// One place that decides "is this a person?" for the form and the admin sign-in.
//  1. Vercel BotID (always on when running on Vercel; free Basic level).
//  2. Cloudflare Turnstile, only if TURNSTILE_SECRET_KEY is configured and the
//     calling form shows the widget: an optional second layer.
// Off Vercel in production with no Turnstile, it fails CLOSED unless BOT_CHECK=off
// is set on purpose (local `next start` testing).
export async function passesBotCheck(
  form: FormData,
  ip: string | null,
  action: "contribute" | "admin_login",
  { turnstile = true }: { turnstile?: boolean } = {},
): Promise<boolean> {
  const onVercel = process.env.VERCEL === "1";
  const useTurnstile = turnstile && !!process.env.TURNSTILE_SECRET_KEY;
  if (onVercel) {
    const verdict = await checkBotId();
    if (verdict.isBot && !verdict.bypassed) return false;
  } else if (!useTurnstile && process.env.NODE_ENV === "production" && process.env.BOT_CHECK !== "off") {
    return false;
  }
  if (useTurnstile) {
    return verifyTurnstile(String(form.get("cf-turnstile-response") || ""), ip, action);
  }
  return true;
}
