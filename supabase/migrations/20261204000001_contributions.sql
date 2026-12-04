-- solien.me contributions: photos, stories, corrections, translations and
-- family-tree requests sent by family members, held for an admin to review.
--
-- Security model: the table and the bucket are SERVICE-ROLE ONLY. RLS is on with
-- no policies, and the anon/authenticated roles have no grants, so nothing can be
-- read or written with a browser key. The Next.js server is the only writer/reader.
-- Idempotent: safe to run twice.

create extension if not exists pgcrypto;

create table if not exists public.submissions (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  type            text not null check (type in ('photo', 'story', 'tree', 'correction', 'translation')),
  locale          text not null check (locale in ('en', 'tpi', 'ho', 'id')),
  section         text check (section is null or section ~ '^[a-z0-9-]{1,40}$'),
  status          text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'added')),

  -- the contributor
  name            text not null check (char_length(name) between 1 and 120),
  relationship    text check (char_length(relationship) <= 300),
  email           text check (char_length(email) <= 254),
  phone           text check (char_length(phone) <= 40),

  -- what they sent
  title           text check (char_length(title) <= 200),
  body            text check (char_length(body) <= 10000),
  suggested_text  text check (char_length(suggested_text) <= 10000),
  person          jsonb,                       -- tree requests: name, living, show level, dates, parents, spouse, notes
  photos          jsonb not null default '[]', -- [{path, bytes, width, height}]
  rights_confirmed boolean not null default false,

  -- abuse control (sha-256 of salted IP, never the raw address)
  ip_hash         text,
  user_agent      text check (char_length(user_agent) <= 400),

  -- review
  reviewed_by     text,
  reviewed_at     timestamptz,
  review_note     text check (char_length(review_note) <= 2000),
  notified_at     timestamptz,                 -- set by the doja1 poller after it pushes the alert

  constraint contact_given check (coalesce(email, '') <> '' or coalesce(phone, '') <> '')
);

create index if not exists submissions_status_created on public.submissions (status, created_at desc);
create index if not exists submissions_unnotified on public.submissions (created_at) where notified_at is null;
create index if not exists submissions_ip_recent on public.submissions (ip_hash, created_at desc);

alter table public.submissions enable row level security;
revoke all on table public.submissions from anon, authenticated;
grant all on table public.submissions to service_role;

-- Private photo bucket. JPEG only (the browser re-encodes every photo to JPEG,
-- the server checks the bytes and strips EXIF/XMP), 2 MB cap per file.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('contributions', 'contributions', false, 2097152, array['image/jpeg'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
-- No storage.objects policies for this bucket: only the service role can touch it.
