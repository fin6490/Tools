-- Deep Dive per-player stats, synced to a (free or premium) SpinDecks account so
-- streaks and achievements follow you across devices. This is deliberately open
-- to any signed-in user — it's the gateway that gives a reason to make a free
-- account. Each user can only read/write their own row (RLS on auth.uid()).
-- Applied to the SpinDecks Supabase project (ref alysrhsucjhsrfhdkyco) via MCP.

create table if not exists public.dive_stats (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  best         integer not null default 0,
  streak       integer not null default 0,
  last_daily   integer not null default 0,   -- dateSeed (YYYYMMDD) of last daily dive
  dives        integer not null default 0,
  best_chain   integer not null default 0,
  achievements jsonb   not null default '[]'::jsonb,
  updated_at   timestamptz not null default now()
);

alter table public.dive_stats enable row level security;

create policy "own dive stats select" on public.dive_stats for select using (auth.uid() = user_id);
create policy "own dive stats insert" on public.dive_stats for insert with check (auth.uid() = user_id);
create policy "own dive stats update" on public.dive_stats for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update on public.dive_stats to authenticated;
