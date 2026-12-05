# solien.me: languages + family contributions (Dec 2026)

Dom's ask (4 Dec 2026): make the family history readable in Tok Pisin and Hiri
Motu (plus Bahasa Indonesia, agreed), and let family members send photos,
stories, corrections and family-tree additions.

## Decisions (Dom, 4 Dec)
- Translations: machine-drafted, published labelled as drafts, with a
  "suggest a better wording" link on every section. Speakers fix them over time.
- Languages: English (root), Tok Pisin `/tpi`, Hiri Motu `/ho`, Bahasa Indonesia `/id` (hidden from the language bar and noindex since 5 Dec 2026; `listed` flag in `src/lib/locales.ts`).
  Motu (true village Motu) only if a family speaker wants to write it; Dutch/German no.
- Approvers: Dom + a family admin (emails to come). Nothing publishes itself.
- Living people: show only what they agree to (name only / + birth year / + date and place).
  Existing tree entries for people born after ~1925: pending Dom's decision.
- Contributor contact: email and/or phone/WhatsApp, at least one.
- Database: separate project, not inside a business's database (Saul's advice; Dom asked).

## Pre-build checklist (CLAUDE.md rule 7)
1. **Requirements.** Public: read-only pages + an anonymous submission form (no accounts).
   Admin: 2+ named reviewers, email + password + authenticator-app code (Supabase Auth,
   sign-ups off, TOTP required, allowlist in the service-role table `public.admins`,
   managed with `scripts/add-admin.mjs`). Bot check: Vercel BotID (Turnstile optional).
   No billing. Runtime: static pages + serverless route handlers.
2. **Four axes.** Cost: A$0 target (Vercel team project, no extra cost; Supabase free).
   Performance: readers on paid mobile data in PNG, so reading pages are plain static HTML
   (121 KB, 31 KB gzipped, no framework JS) and photos are shrunk on the phone before upload.
   Reliability: the form must never fail silently (see 4). Scalability: irrelevant
   (a 1,400-member Facebook group). Punted: offline/PWA, auto-publishing approved items.
3. **Client → server → DB.** Browser → `POST /api/contribute` (multipart, BotID checked
   server-side, rate-limited per hashed IP, every field validated, photos re-checked as JPEG
   and EXIF/XMP stripped server-side) → Supabase with the secret key, server only.
   Table `submissions` and bucket `contributions` are service-role only: RLS on, zero
   policies, anon/authenticated revoked. Admin pages check the session server-side,
   then read with the secret key; photos shown through 10-minute signed URLs.
   No key of any kind is sent to the browser (only Turnstile's public site key, if enabled).
4. **Durable work.** One request per submission (photos ≤ ~1 MB each after shrinking,
   ≤ 4 MB total, under Vercel's 4.5 MB body limit), so nothing half-finished to reconcile.
   Notification + liveness: a doja1 cron every 5 min reads pending submissions not yet
   notified → HA push to Dom → marks them notified. The same poll keeps the free Supabase
   project from pausing and alerts once if the query fails (fail loud).
5. **Observability.** Route handlers log structured errors (Vercel logs); the doja1 poller is
   the end-to-end check. Sentry: optional `SENTRY_DSN`, not wired until Dom wants it.
6. **Boundaries.** One small app; nothing to extract.
7. **Repo.** Single repo (`Spannercrabb/solien-family`).
8. **Everything as code.** `supabase/migrations/*.sql` (idempotent), env documented in
   `.env.example`, poller in clawd `tools/solien-queue`.
9. **Stack.** Next.js 16 App Router on Vercel, Supabase (Sydney, own free org), Vercel BotID.

## Cut-over (only on Dom's go)
1. Vercel project + env, preview reviewed by Dom.
2. DNS for solien.me from GitHub Pages to Vercel (Hostinger DNS).
3. GitHub Pages switched off; `CNAME`/`.nojekyll` removed.
Rollback: point DNS back at GitHub Pages (the `main` branch still has the old site
until the merge; `legacy/index.html` keeps it after).
