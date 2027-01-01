-- Free score saving: what follows a player from device to device once they sign in
-- (js/playersync.js). One small record per account: streaks, bests, pals, today's
-- results, name, leagues and class, and the player id the boards know them by.
-- Wheels, quiz sets and branding are the premium copy, kept in user_state.
-- Applied 26 Dec 2026 as migration player_state.
--
-- `rev` goes up by one with every save. A save says which rev it was built on; if
-- another device got in first nothing is written and the newer record comes back
-- to be merged, so neither device's play is lost. No policies: only player_sync()
-- touches it, and only for the signed-in user's own row.
create table if not exists public.player_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  rev integer not null default 1,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  constraint player_state_size check (octet_length(data::text) <= 100000)
);
alter table public.player_state enable row level security;
revoke all on public.player_state from anon, authenticated;

-- player_sync(): read. player_sync(data, rev): save on top of rev (0 = no record yet).
-- Returns { ok, rev, data }; data only when reading, or when the save was refused.
create or replace function public.player_sync(p_data jsonb default null, p_rev integer default 0)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid(); v_rev integer; v_data jsonb;
begin
  if v_uid is null then raise exception 'Sign in first.' using errcode = '28000'; end if;
  if p_data is not null then
    if jsonb_typeof(p_data) <> 'object' then raise exception 'Bad data.'; end if;
    if coalesce(p_rev, 0) = 0 then
      insert into player_state (user_id, data) values (v_uid, p_data) on conflict do nothing returning rev into v_rev;
    else
      update player_state set data = p_data, rev = rev + 1, updated_at = now() where user_id = v_uid and rev = p_rev returning rev into v_rev;
    end if;
    if v_rev is not null then return jsonb_build_object('ok', true, 'rev', v_rev); end if;
  end if;
  select s.rev, s.data into v_rev, v_data from player_state s where s.user_id = v_uid;
  return jsonb_build_object('ok', p_data is null, 'rev', coalesce(v_rev, 0), 'data', v_data);
end $$;

revoke all on function public.player_sync(jsonb, integer) from public, anon;
grant execute on function public.player_sync(jsonb, integer) to authenticated;

-- Deep Dive bests, streaks and badges were already saved for free accounts, in
-- dive_stats. Carry them over; that table is no longer written to.
insert into public.player_state (user_id, data)
select user_id, jsonb_build_object('v', 1, 'games', jsonb_build_object('deepdive', jsonb_build_object(
  'best', best, 'streak', streak, 'lastDaily', last_daily, 'dives', dives, 'bestChain', best_chain, 'achievements', achievements)))
from public.dive_stats on conflict do nothing;
