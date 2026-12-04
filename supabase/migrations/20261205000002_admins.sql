-- The admin allowlist lives here (not in a Vercel env var, which this team keeps
-- write-only, so tools could never read it back safely). Checked on every admin
-- request: deleting a row ends that person's access on their next click.
-- Service-role only. Idempotent.

create table if not exists public.admins (
  email      text primary key check (email = lower(email) and char_length(email) <= 254),
  added_at   timestamptz not null default now(),
  note       text check (char_length(note) <= 200)
);

alter table public.admins enable row level security;
revoke all on table public.admins from anon, authenticated;
grant all on table public.admins to service_role;
