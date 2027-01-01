-- Rivalries: send a friend your Deep Dive and the two of you have a running
-- head-to-head from then on (js/rivals.js). Applied 29 Dec 2026 as migration rivals.
--   · A challenge link carries the sender's tag: ten random characters made in their
--     browser, never their device id. The browser proves who it is with the same
--     per-browser secret that joins a league.
--   · A friend who opens the link becomes a rival once they've done a daily dive.
--   · From that day on, each day you both dive the deeper one takes a point. The
--     points are counted from dive_scores each time, so there's nothing to go stale.
-- The tables have no policies: only these functions use them.
create table if not exists public.rival_players (
  device_id text primary key check (char_length(device_id) between 8 and 64),
  tag text not null unique check (tag ~ '^[a-z0-9]{10}$'),
  secret_hash text not null,
  name text not null check (char_length(name) between 1 and 24),
  created_at timestamptz not null default now()
);
create table if not exists public.rivals (
  a text not null references public.rival_players(device_id) on delete cascade,
  b text not null references public.rival_players(device_id) on delete cascade,
  since integer not null,
  created_at timestamptz not null default now(),
  primary key (a, b),
  check (a < b)
);
create index if not exists rivals_b on public.rivals (b);
create index if not exists dive_scores_device_daily on public.dive_scores (device_id, created_at) where mode = 'daily';
alter table public.rival_players enable row level security;
alter table public.rivals enable row level security;
revoke all on public.rival_players, public.rivals from anon, authenticated;

-- Every rival of one player, with the points so far and today's two depths.
create or replace function private.rival_table(p_device text)
returns table (tag text, name text, won integer, lost integer, mine integer, theirs integer, seen integer, since integer)
language sql stable set search_path to '' as $$
  with pairs as (
    select case when r.a = p_device then r.b else r.a end as other, r.since from public.rivals r where p_device in (r.a, r.b)
  ), days as (
    select s.device_id, (s.created_at at time zone 'utc')::date - date '2026-01-01' + 1 as day, max(s.depth) as depth
    from public.dive_scores s
    where s.mode = 'daily' and (s.device_id = p_device or s.device_id in (select other from pairs))
      and s.created_at >= ((date '2026-01-01' + (select min(p.since) from pairs p) - 1)::timestamp at time zone 'utc')
    group by 1, 2
  )
  select pl.tag, pl.name,
    (count(*) filter (where m.depth > t.depth))::integer, (count(*) filter (where m.depth < t.depth))::integer,
    max(m.depth) filter (where m.day = private.puzzle_day()),
    (select d.depth from days d where d.device_id = p.other and d.day = private.puzzle_day()),
    (select max(d.day) from days d where d.device_id = p.other), p.since
  from pairs p
  join public.rival_players pl on pl.device_id = p.other
  left join days m on m.device_id = p_device and m.day >= p.since
  left join days t on t.device_id = p.other and t.day = m.day
  group by p.other, pl.tag, pl.name, p.since
$$;

-- Says who you are, takes up any challenges you've dived for, and returns your rivals.
create or replace function public.rival_sync(p_device text, p_secret text, p_tag text, p_name text, p_meet text[] default '{}')
returns table (tag text, name text, won integer, lost integer, mine integer, theirs integer, seen integer, since integer)
language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare v_hash text; v_old text; v_name text := left(btrim(coalesce(p_name, '')), 24); v_them text;
begin
  if p_device is null or char_length(p_device) not between 8 and 64 then raise exception 'Bad device.'; end if;
  if p_secret is null or char_length(p_secret) not between 16 and 128 then raise exception 'Bad key.'; end if;
  if p_tag is null or p_tag !~ '^[a-z0-9]{10}$' then raise exception 'Bad tag.'; end if;
  if v_name = '' then v_name := 'A diver'; end if;
  v_hash := encode(digest(p_secret, 'sha256'), 'hex');
  select p.secret_hash into v_old from rival_players p where p.device_id = p_device;
  if v_old is null then
    insert into rival_players (device_id, tag, secret_hash, name) values (p_device, p_tag, v_hash, v_name) on conflict (device_id) do nothing;
  elsif v_old <> v_hash then raise exception 'Bad key.';
  else update rival_players p set name = v_name, tag = p_tag where p.device_id = p_device and (p.name, p.tag) is distinct from (v_name, p_tag);
  end if;
  if cardinality(p_meet) between 1 and 8 and private.dived_today(p_device) is not null then
    for v_them in select p.device_id from rival_players p where p.tag = any (p_meet) and p.device_id <> p_device loop
      -- Thirty each, so a link posted to a crowd can't fill anyone's screen.
      if (select count(*) from rivals r where p_device in (r.a, r.b)) < 30 and (select count(*) from rivals r where v_them in (r.a, r.b)) < 30 then
        insert into rivals (a, b, since) values (least(p_device, v_them), greatest(p_device, v_them), private.puzzle_day()) on conflict do nothing;
      end if;
    end loop;
  end if;
  return query select * from private.rival_table(p_device);
end $$;

-- Stop a rivalry, for both of you.
create or replace function public.rival_drop(p_device text, p_secret text, p_tag text)
returns boolean language plpgsql security definer set search_path to 'public', 'extensions' as $$
begin
  delete from rivals r using rival_players me, rival_players them
    where me.device_id = p_device and me.secret_hash = encode(digest(coalesce(p_secret, ''), 'sha256'), 'hex') and them.tag = p_tag
      and r.a = least(me.device_id, them.device_id) and r.b = greatest(me.device_id, them.device_id);
  return found;
end $$;

revoke all on function private.rival_table(text) from public, anon, authenticated;
revoke all on function public.rival_sync(text, text, text, text, text[]), public.rival_drop(text, text, text) from public, anon, authenticated;
grant execute on function public.rival_sync(text, text, text, text, text[]), public.rival_drop(text, text, text) to anon, authenticated;
