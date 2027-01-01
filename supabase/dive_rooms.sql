-- Live rooms: Deep Dive for 2 to 8 players, each on their own phone (js/diveroom.js).
-- Applied to the project as migrations dive_rooms, dive_rooms_tidy and dive_rooms_day.
--
-- The three tables have RLS on and no policies, so the public key can't touch
-- them. Everything goes through dive_room(), which acts for whoever holds a
-- player's token, and hides the answers until a question is over. The phones ask
-- for the state every second or two, and there's no timer on the server: whoever
-- asks first once a question is due to end moves the room on.
-- The host is the earliest player still there, so a game outlives the one who made it.
create table if not exists public.dive_rooms (
  code text primary key check (code ~ '^[A-Z]{4}$'),
  phase text not null default 'lobby' check (phase in ('lobby', 'ask', 'show', 'over')),
  qs jsonb not null default '[]'::jsonb,   -- the questions' texts
  qi int not null default 0,
  game int not null default 0,             -- counts up with each "play again"
  ends_at timestamptz,
  v int not null default 1,                -- changes with every change, so an idle poll is tiny
  day int,                                 -- the puzzle day, when this game is that day's dive
  created_at timestamptz not null default now()
);
alter table public.dive_rooms add column if not exists day int;
create index if not exists dive_rooms_created_idx on public.dive_rooms (created_at);
create table if not exists public.dive_room_players (
  code text not null references public.dive_rooms (code) on delete cascade,
  n int not null,
  token text not null,
  name text not null,
  pal text not null,
  gone int not null default 0,             -- 0 here, 1 left, 2 removed by the host
  seen timestamptz not null default now(),
  primary key (code, n),
  unique (code, token)
);
create table if not exists public.dive_room_answers (
  code text not null references public.dive_rooms (code) on delete cascade,
  qi int not null,
  n int not null,
  raw text not null default '',
  tier int not null default -1,
  k text not null default '',              -- answers with the same key are the same answer
  st text not null default 'no',           -- ok, no, pass, wait (being checked), unsure
  ov boolean not null default false,       -- allowed by the host
  primary key (code, qi, n)
);
alter table public.dive_rooms enable row level security;
alter table public.dive_room_players enable row level security;
alter table public.dive_room_answers enable row level security;
revoke all on public.dive_rooms, public.dive_room_players, public.dive_room_answers from anon, authenticated;

create or replace function public.dive_room(p_do text, p_code text, p_token text, p jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  c_ask constant interval := interval '32 seconds';  -- thinking time (the phones show 30)
  r public.dive_rooms;
  me public.dive_room_players;
  t timestamptz := clock_timestamp();
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_name text; v_base text; v_pal text;
  v_host int; v_here int; v_todo int; v_wait int; v_i int := 0; v_n int; v_due boolean;
begin
  p := coalesce(p, '{}'::jsonb);
  if p_token is null or char_length(p_token) not between 16 and 64 then return jsonb_build_object('err', 'bad'); end if;
  if p_do not in ('create', 'join', 'poll', 'start', 'answer', 'next', 'allow', 'remove', 'leave') then return jsonb_build_object('err', 'bad'); end if;

  if p_do = 'create' then
    if (select count(*) from public.dive_rooms where created_at > t - interval '10 minutes') >= 300 then return jsonb_build_object('err', 'busy'); end if;
    loop
      -- No vowels and none of the letters that spell trouble without them.
      select string_agg(substr('BDGHJLMNPRTVWXZ', 1 + floor(random() * 15)::int, 1), '') into v_code from generate_series(1, 4);
      insert into public.dive_rooms (code) values (v_code) on conflict do nothing;
      exit when found;
      v_i := v_i + 1;
      if v_i > 40 then return jsonb_build_object('err', 'busy'); end if;
    end loop;
  end if;

  if p_do = 'poll' then select * into r from public.dive_rooms where code = v_code;
  else select * into r from public.dive_rooms where code = v_code for update; end if;
  if r.code is null then return jsonb_build_object('err', 'none'); end if;
  select * into me from public.dive_room_players where code = v_code and token = p_token;

  if p_do in ('create', 'join') then
    v_name := btrim(left(btrim(regexp_replace(coalesce(p ->> 'name', ''), '[[:cntrl:][:space:]]+', ' ', 'g')), 16));
    if v_name = '' then return jsonb_build_object('err', 'name'); end if;
    v_pal := case when coalesce(p ->> 'pal', '') ~ '^[a-z][a-z0-9-]{1,23}$' then p ->> 'pal' else 'penguin' end;
    if me.gone = 2 then return jsonb_build_object('err', 'gone'); end if;
    if me.n is null or me.gone = 1 then
      if (select count(*) from public.dive_room_players where code = v_code and gone = 0) >= 8 then return jsonb_build_object('err', 'full'); end if;
    end if;
    v_base := v_name; v_i := 1;
    while exists (select 1 from public.dive_room_players where code = v_code and gone = 0 and token <> p_token and lower(name) = lower(v_name)) loop
      v_i := v_i + 1; v_name := btrim(left(v_base, 14)) || ' ' || v_i;
    end loop;
    if me.n is null then
      select coalesce(max(n), -1) + 1 into v_n from public.dive_room_players where code = v_code;
      if v_n >= 40 then return jsonb_build_object('err', 'full'); end if;
      insert into public.dive_room_players (code, n, token, name, pal) values (v_code, v_n, p_token, v_name, v_pal) returning * into me;
    else
      update public.dive_room_players set name = v_name, pal = v_pal, gone = 0, seen = t where code = v_code and n = me.n returning * into me;
    end if;
    r.v := r.v + 1;
  elsif me.n is null or me.gone > 0 then
    return jsonb_build_object('err', 'gone');
  elsif me.seen < t - interval '4 seconds' then
    update public.dive_room_players set seen = t where code = v_code and n = me.n;
  end if;

  select n into v_host from public.dive_room_players where code = v_code and gone = 0
    order by (seen > t - interval '25 seconds' or n = me.n) desc, n limit 1;

  if p_do = 'start' and v_host = me.n and r.phase in ('lobby', 'over') then
    if jsonb_typeof(p -> 'qs') is distinct from 'array' or jsonb_array_length(p -> 'qs') not between 3 and 10
      or exists (select 1 from jsonb_array_elements(p -> 'qs') q where jsonb_typeof(q) <> 'string' or char_length(q #>> '{}') not between 4 and 160)
      then return jsonb_build_object('err', 'bad'); end if;
    -- Anyone who drifted off after the last game doesn't hold up the next one.
    update public.dive_room_players set gone = 1 where code = v_code and gone = 0 and n <> me.n and seen < t - interval '3 minutes';
    if (select count(*) from public.dive_room_players where code = v_code and gone = 0) < 2 then return jsonb_build_object('err', 'few'); end if;
    delete from public.dive_room_answers where code = v_code;
    r.day := case when (p ->> 'day') ~ '^\d{1,5}$' then (p ->> 'day')::int end;
    r.qs := p -> 'qs'; r.qi := 0; r.game := r.game + 1; r.phase := 'ask'; r.ends_at := t + c_ask; r.v := r.v + 1;

  elsif p_do = 'answer' and r.phase in ('ask', 'show') and (p ->> 'game') = r.game::text and (p ->> 'qi') ~ '^\d{1,2}$' and (p ->> 'qi')::int <= r.qi then
    -- One answer each. A second send only settles one that was being checked.
    v_n := case when coalesce(p ->> 'tier', '') ~ '^-?\d$' then greatest(-1, least(5, (p ->> 'tier')::int)) else -1 end;
    v_name := case when p ->> 'st' in ('ok', 'no', 'pass', 'wait', 'unsure') then p ->> 'st' else 'no' end;
    if (p ->> 'qi')::int = r.qi and r.phase = 'ask' then
      insert into public.dive_room_answers as a (code, qi, n, raw, tier, k, st)
        values (v_code, r.qi, me.n, left(coalesce(p ->> 'raw', ''), 60), v_n, left(coalesce(p ->> 'k', ''), 60), v_name)
        on conflict (code, qi, n) do update set tier = excluded.tier, k = excluded.k, st = excluded.st where a.st = 'wait' and a.raw = excluded.raw;
      if found then r.v := r.v + 1; end if;
    elsif v_name <> 'wait' then
      update public.dive_room_answers set tier = v_n, st = v_name where code = v_code and qi = (p ->> 'qi')::int and n = me.n and st = 'wait';
      if found then r.v := r.v + 1; end if;
    end if;

  elsif p_do = 'allow' and v_host = me.n and r.phase = 'show' and (p ->> 'n') ~ '^\d{1,2}$' then
    update public.dive_room_answers set ov = coalesce((p ->> 'on') = 'true', false) where code = v_code and qi = r.qi and n = (p ->> 'n')::int and tier < 0 and raw <> '';
    if found then r.v := r.v + 1; r.ends_at := greatest(r.ends_at, t + interval '10 seconds'); end if;

  elsif p_do = 'remove' and v_host = me.n and (p ->> 'n') ~ '^\d{1,2}$' and (p ->> 'n')::int <> me.n then
    update public.dive_room_players set gone = 2 where code = v_code and n = (p ->> 'n')::int and gone = 0;
    if found then r.v := r.v + 1; end if;

  elsif p_do = 'leave' then
    update public.dive_room_players set gone = 1 where code = v_code and n = me.n;
    if not exists (select 1 from public.dive_room_players where code = v_code and gone = 0) then
      delete from public.dive_rooms where code = v_code;
      return jsonb_build_object('left', true);
    end if;
    r.v := r.v + 1;
  end if;

  -- Move the room on: a question ends when everyone who's there has answered (and
  -- any checks are back), or time's up; the answers stay up until the host moves on.
  if r.phase in ('ask', 'show') then
    for v_i in 1..2 loop
      if r.phase = 'ask' then
        select count(*) filter (where pl.seen > t - interval '14 seconds' or pl.n = me.n), count(*) filter (where a.n is null and (pl.seen > t - interval '14 seconds' or pl.n = me.n)), count(*) filter (where a.st = 'wait')
          into v_here, v_todo, v_wait
          from public.dive_room_players pl left join public.dive_room_answers a on a.code = pl.code and a.qi = r.qi and a.n = pl.n
          where pl.code = v_code and pl.gone = 0;
        v_due := (v_wait = 0 and (v_todo = 0 or t > r.ends_at + interval '2 seconds')) or t > r.ends_at + interval '9 seconds';
      else
        v_due := t > r.ends_at or (p_do = 'next' and v_host = me.n and (p ->> 'qi') = r.qi::text and (p ->> 'game') = r.game::text);
      end if;
      exit when not v_due;
      -- A poll reads without a lock, so take it now and look again.
      if p_do = 'poll' and v_i = 1 then select * into r from public.dive_rooms where code = v_code for update; if r.code is null then return jsonb_build_object('err', 'none'); end if; continue; end if;
      if r.phase = 'ask' then r.phase := 'show'; r.ends_at := t + interval '25 seconds' + v_here * interval '1200 milliseconds';
      elsif r.phase = 'show' and r.qi + 1 < jsonb_array_length(r.qs) then r.phase := 'ask'; r.qi := r.qi + 1; r.ends_at := t + c_ask;
      elsif r.phase = 'show' then r.phase := 'over'; end if;
      r.v := r.v + 1;
      exit;
    end loop;
  end if;
  update public.dive_rooms set phase = r.phase, day = r.day, qs = r.qs, qi = r.qi, game = r.game, ends_at = r.ends_at, v = r.v where code = v_code and v < r.v;
  if p_do = 'leave' then return jsonb_build_object('left', true); end if;

  v_i := greatest(0, (extract(epoch from (r.ends_at - t)) * 1000)::int);
  if p_do = 'poll' and (p ->> 'v') = r.v::text then return jsonb_build_object('v', r.v, 'same', true, 'host', v_host, 'left', v_i); end if;
  return jsonb_build_object(
    'code', v_code, 'v', r.v, 'me', me.n, 'host', v_host, 'game', r.game, 'phase', r.phase, 'day', r.day, 'qi', r.qi, 'nq', jsonb_array_length(r.qs), 'left', v_i,
    'qs', case when r.phase = 'lobby' then '[]'::jsonb else (select coalesce(jsonb_agg(q.x order by q.o), '[]'::jsonb) from jsonb_array_elements(r.qs) with ordinality q (x, o) where q.o <= r.qi + 1) end,
    'players', (select jsonb_agg(jsonb_build_object('n', pl.n, 'name', pl.name, 'pal', pl.pal, 'gone', pl.gone) order by pl.n) from public.dive_room_players pl
      where pl.code = v_code and (pl.gone = 0 or (pl.gone = 1 and exists (select 1 from public.dive_room_answers a where a.code = v_code and a.n = pl.n and a.raw <> '')))),
    'inn', (select coalesce(jsonb_agg(a.n), '[]'::jsonb) from public.dive_room_answers a where a.code = v_code and a.qi = r.qi),
    'mine', (select jsonb_build_object('raw', a.raw, 'tier', a.tier, 'st', a.st) from public.dive_room_answers a where a.code = v_code and a.qi = r.qi and a.n = me.n),
    'hist', (select coalesce(jsonb_agg(jsonb_build_array(a.qi, a.n, a.raw, a.tier, a.k, a.st, a.ov) order by a.qi, a.n), '[]'::jsonb) from public.dive_room_answers a
      where a.code = v_code and (a.qi < r.qi or r.phase in ('show', 'over'))));
end $$;
revoke all on function public.dive_room(text, text, text, jsonb) from public;
grant execute on function public.dive_room(text, text, text, jsonb) to anon, authenticated;

-- Rooms, names and answers are deleted within a day (hourly, anything over 12 hours old).
select cron.schedule('dive-rooms-tidy', '17 * * * *', $$delete from public.dive_rooms where created_at < now() - interval '12 hours'$$);

-- The step log's note of each game: mode 'room', step = number of players.
alter table public.dive_steps drop constraint if exists dive_steps_mode_check;
alter table public.dive_steps add constraint dive_steps_mode_check
  check (mode = any (array['daily'::text, 'random'::text, 'party'::text, 'endless'::text, 'room'::text]));
