-- Things only the site owner's account may load. No policies on purpose:
-- the owner-notes Edge Function (service role) is the only way to read them.
create table if not exists public.owner_notes (
  key text primary key,
  body jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.owner_notes enable row level security;
revoke all on public.owner_notes from anon, authenticated;
