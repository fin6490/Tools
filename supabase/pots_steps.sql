-- Lobster Pots' step log: how far each visit to the game gets, so we can see where
-- people leave. One anonymous row per step, sent by js/potsteps.js. Insert-only for
-- the public key: nobody can read it back through the site.
--
--   open    the page opened             menu    the game has loaded (n = seconds it took)
--   nogame  it didn't start (n: 1000 + seconds if the browser can't run it, 2000 + if it wouldn't load)            skipper a newcomer is choosing their skipper
--   start   set sail (n = 0), or carried on (n = day)
--   day     a day began (n = 2 to 10)   finish  the end (n = place, 1 to 5)
--   village went ashore (n = 1 straight from a Daily Catch, 0 from the menu)
--   shop, buy, fish, stall, bang, swap, home  the first of each in a visit
--   leave   the page closed (n = seconds since it opened)
create table if not exists public.pots_steps (
  day integer not null check (day between 1 and 100000),
  visit text not null check (visit ~ '^[a-z0-9]{6,12}$'),
  device_id text not null check (length(device_id) between 8 and 64),
  step text not null check (step in ('open', 'menu', 'nogame', 'skipper', 'start', 'day', 'finish', 'village', 'shop', 'buy', 'fish', 'stall', 'bang', 'swap', 'home', 'leave')),
  n integer not null default 0 check (n between 0 and 100000),
  newcomer boolean not null default false,       -- hadn't finished a Daily Catch before this visit
  created_at timestamptz not null default now()
);
create index if not exists pots_steps_day_idx on public.pots_steps (day);
alter table public.pots_steps enable row level security;
revoke all on public.pots_steps from anon, authenticated;
grant insert on public.pots_steps to anon, authenticated;
drop policy if exists pots_steps_insert on public.pots_steps;
create policy pots_steps_insert on public.pots_steps for insert to anon, authenticated
  with check (created_at > now() - interval '1 minute' and created_at < now() + interval '1 minute'
    and day between extract(epoch from now())::bigint / 86400 - 20454 and extract(epoch from now())::bigint / 86400 - 20452);
