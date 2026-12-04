import { initBotId } from "botid/client/core";

// Vercel BotID: invisible bot check (no puzzle, no third-party account). The
// client attaches challenge headers to these requests; the server checks them
// with checkBotId() in src/lib/bot-check.ts. The static reading pages load no
// React, so this only runs on the form and admin pages.
// BotID's client script is served by Vercel's edge only; on a local `next start`
// it 404s and breaks the protected requests, so it is skipped on localhost.
const local = ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
if (!local) initBotId({
  protect: [
    { path: "/api/contribute", method: "POST" },
    { path: "/admin/login", method: "POST" }, // the sign-in server action posts to its page
    { path: "/admin/mfa", method: "POST" }, // second-step set-up and code check
  ],
});
