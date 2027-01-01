-- Friend leagues: nudge a friend who hasn't done today's Deep Dive (js/nudge.js).
-- Applied 26 Dec 2026 as migrations league_nudges and league_to_nudge_per_league.
--   · Only between members of the same league, only once you've dived today and
--     they haven't, and once per friend per day. The browser proves who it is with
--     the same per-browser secret that joined the league.
--   · A friend with notifications on gets one, sent by the daily-reminders Edge
--     Function: three a day at most, and only between 8am and 10pm their time.
--   · Everyone nudged also sees it on their Deep Dive start screen that day.
-- Rows are kept for a week. The table has no policies: only these functions use it.
create table if not exists public.league_nudges (
  day integer not null,
  from_device text not null,
  to_device text not null,
  code text not null references public.leagues(code) on delete cascade,
  depth integer not null,
  pushed boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (day, from_device, to_device)
);
create index if not exists league_nudges_to on public.league_nudges (to_device, day);
create index if not exists league_nudges_code on public.league_nudges (code);
create index if not exists dive_scores_created_idx on public.dive_scores (created_at);
alter table public.league_nudges enable row level security;
revoke all on public.league_nudges from anon, authenticated;

create or replace function private.puzzle_day() returns integer language sql stable set search_path to '' as
$$ select (now() at time zone 'utc')::date - date '2026-01-01' + 1 $$;

-- A device's deepest daily dive today, or null if it hasn't dived.
create or replace function private.dived_today(p_device text) returns integer language sql stable set search_path to '' as
$$ select max(depth) from public.dive_scores where device_id = p_device and mode = 'daily' and created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc' $$;

-- The leagues this browser is really in.
create or replace function private.my_codes(p_device text, p_secret text) returns setof text language sql stable set search_path to 'public', 'extensions' as
$$ select code from league_members where device_id = p_device and secret_hash = encode(digest(coalesce(p_secret, ''), 'sha256'), 'hex') $$;

create or replace function private.can_push_nudge(p_device text) returns boolean language sql stable set search_path to '' as
$$ select exists (select 1 from public.push_subs s where s.device_id = p_device and s.fails < 5 and extract(hour from now() at time zone s.tz) between 8 and 21)
     and (select count(*) from public.league_nudges n where n.to_device = p_device and n.day = private.puzzle_day() and n.pushed) < 3 $$;

-- Who's left to nudge: nobody until you've dived yourself. Someone in two of your
-- leagues has a row for each.
create or replace function public.league_to_nudge(p_device text, p_secret text)
returns table (code text, device_id text, name text, push boolean, nudged boolean, depth integer)
language sql stable security definer set search_path to 'public' as $$
  with me as (select private.dived_today(p_device) as depth)
  select m.code, m.device_id, m.name, private.can_push_nudge(m.device_id),
    exists (select 1 from league_nudges n where n.day = private.puzzle_day() and n.from_device = p_device and n.to_device = m.device_id), me.depth
  from me, league_members m
  where me.depth is not null and m.code in (select private.my_codes(p_device, p_secret))
    and m.device_id <> p_device and private.dived_today(m.device_id) is null
  order by m.joined_at
  limit 120
$$;

-- 'push' (a notification is on its way), 'note' (they'll see it on their next
-- visit), 'already' (you've nudged them today) or 'dived' (no need).
create or replace function public.league_nudge(p_device text, p_secret text, p_to text)
returns text language plpgsql security definer set search_path to 'public' as $$
declare v_code text; v_name text; v_depth integer; v_push boolean; v_day integer := private.puzzle_day();
begin
  select m.code, m.name into v_code, v_name from league_members m
    where m.device_id = p_device and p_to <> p_device and m.code in (select private.my_codes(p_device, p_secret))
      and exists (select 1 from league_members f where f.code = m.code and f.device_id = p_to)
    order by m.joined_at limit 1;
  if v_code is null then raise exception 'You can only nudge people in your league.'; end if;
  v_depth := private.dived_today(p_device);
  if v_depth is null then raise exception 'Do today''s dive first, then nudge.'; end if;
  if private.dived_today(p_to) is not null then return 'dived'; end if;
  delete from league_nudges where day < v_day - 7;
  v_push := private.can_push_nudge(p_to);
  insert into league_nudges (day, from_device, to_device, code, depth, pushed) values (v_day, p_device, p_to, v_code, v_depth, v_push) on conflict do nothing;
  if not found then return 'already'; end if;
  if not v_push then return 'note'; end if;
  perform private.send_daily_reminders(jsonb_build_object('nudge', jsonb_build_object('device', p_to, 'name', v_name, 'depth', v_depth, 'day', v_day)));
  return 'push';
end $$;

-- Today's nudges to this browser, deepest first.
create or replace function public.league_my_nudges(p_device text, p_secret text)
returns table (name text, depth integer) language sql stable security definer set search_path to 'public' as $$
  select f.name, n.depth from league_nudges n join league_members f on f.code = n.code and f.device_id = n.from_device
  where n.to_device = p_device and n.day = private.puzzle_day() and n.code in (select private.my_codes(p_device, p_secret))
  order by n.depth desc limit 20
$$;

revoke all on function private.puzzle_day(), private.dived_today(text), private.my_codes(text, text), private.can_push_nudge(text) from public, anon, authenticated;
revoke all on function public.league_to_nudge(text, text), public.league_nudge(text, text, text), public.league_my_nudges(text, text) from public;
grant execute on function public.league_to_nudge(text, text), public.league_nudge(text, text, text), public.league_my_nudges(text, text) to anon, authenticated;
