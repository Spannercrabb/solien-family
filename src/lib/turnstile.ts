import "server-only";
import { env } from "./server-env";

// Cloudflare Turnstile, checked on the server for every submission.
// https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
export async function verifyTurnstile(token: string, ip: string | null, action = "contribute"): Promise<boolean> {
  if (!token || token.length > 2048) return false;
  const body = new URLSearchParams({ secret: env.turnstileSecret, response: token });
  if (ip) body.set("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean; action?: string };
    return data.success === true && (!data.action || data.action === action);
  } catch {
    return false;
  }
}
