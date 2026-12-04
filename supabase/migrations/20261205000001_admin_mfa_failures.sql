-- Failed admin second-step (TOTP) attempts, for a per-account lockout on top of
-- Supabase's per-IP limits (every sign-in reaches Supabase from Vercel's addresses).
-- Service-role only, like everything else here. Idempotent.

create table if not exists public.admin_mfa_failures (
  id         bigint generated always as identity primary key,
  user_id    uuid not null,
  at         timestamptz not null default now(),
  alerted_at timestamptz                         -- set by the doja1 poller after it pushes Dom an alert
);

create index if not exists admin_mfa_failures_user_at on public.admin_mfa_failures (user_id, at desc);

alter table public.admin_mfa_failures enable row level security;
revoke all on table public.admin_mfa_failures from anon, authenticated;
grant all on table public.admin_mfa_failures to service_role;
