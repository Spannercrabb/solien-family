import "server-only";
import { env } from "./server-env";

const TEST_SECRET = "1x0000000000000000000000000000000AA";

// Cloudflare Turnstile, checked on the server for every submission.
// https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
export async function verifyTurnstile(token: string, ip: string | null, action = "contribute"): Promise<boolean> {
  if (!token || token.length > 2048) return false;
  const secret = env.turnstileSecret;
  if (!secret) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean; action?: string };
    if (data.success !== true) return false;
    // One site key serves the form and the admin sign-in: the token must carry the
    // action it was issued for. (Cloudflare's always-pass test secret, used only in
    // development and previews, returns a fixed action, so it is exempt.)
    if (secret === TEST_SECRET) return true;
    return data.action === action;
  } catch {
    return false;
  }
}
