-- How much each AI feature has used today, and the daily limit on it: so a busy
-- school day can't run up a bill. The edge functions call ai_take() before they ask
-- the model and ai_spent() after; each function sets its own limit. To see it:
--   select * from ai_use order by day desc, what;
-- (Haiku 5.5: $0.10 a million tokens in, $0.50 out. A web search is about 1 cent.)
create table if not exists public.ai_use (
  day date not null default ((now() at time zone 'utc')::date),
  what text not null,
  n integer not null default 0,
  tokens_in bigint not null default 0,
  tokens_out bigint not null default 0,
  primary key (day, what)
);
alter table public.ai_use enable row level security;
revoke all on table public.ai_use from anon, authenticated;

-- Takes one of today's goes at `p_what`: true if there was one left under `p_cap`.
create or replace function public.ai_take(p_what text, p_cap integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare k integer;
begin
  insert into public.ai_use as u (day, what, n) values ((now() at time zone 'utc')::date, left(p_what, 40), 1)
  on conflict (day, what) do update set n = u.n + 1 where u.n < p_cap
  returning u.n into k;
  return k is not null;
end $$;

-- Adds what a call really used, so the cost of a day can be worked out.
create or replace function public.ai_spent(p_what text, p_in integer, p_out integer) returns void
language sql security definer set search_path = '' as $$
  update public.ai_use set tokens_in = tokens_in + greatest(0, coalesce(p_in, 0)), tokens_out = tokens_out + greatest(0, coalesce(p_out, 0))
  where day = (now() at time zone 'utc')::date and what = left(p_what, 40);
$$;
revoke all on function public.ai_take(text, integer) from public, anon, authenticated;
revoke all on function public.ai_spent(text, integer, integer) from public, anon, authenticated;
grant execute on function public.ai_take(text, integer) to service_role;
grant execute on function public.ai_spent(text, integer, integer) to service_role;
