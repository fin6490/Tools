-- Daily reminders (applied to the project as migrations daily_reminders_push and
-- daily_reminders_cron). Browser push subscriptions + private settings + the
-- hourly pg_cron job that calls the daily-reminders Edge Function.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.app_kv (
  k text primary key,
  v text not null,
  created_at timestamptz not null default now()
);
revoke all on private.app_kv from public, anon, authenticated;
-- The key pg_cron sends to the reminder function (generated in the database).
insert into private.app_kv (k, v) values ('reminder_cron_key', encode(extensions.gen_random_bytes(24), 'hex')) on conflict (k) do nothing;
-- vapid_jwk / vapid_public are written by the Edge Function on first use (push_config_init).

create table if not exists public.push_subs (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  local_hour smallint not null check (local_hour between 0 and 23),
  tz text not null default 'Europe/London',
  device_id text,
  last_sent_day int,
  fails smallint not null default 0
);
alter table public.push_subs enable row level security;   -- no policies: RPCs and the service role only
revoke all on public.push_subs from anon, authenticated;
create index if not exists push_subs_device on public.push_subs (device_id);

create or replace function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text, p_hour int, p_tz text, p_device text)
returns boolean language plpgsql security definer set search_path = public as $$
declare tzv text := p_tz; dev text := left(nullif(p_device, ''), 64);
begin
  if p_endpoint is null or length(p_endpoint) > 1000
     or p_endpoint !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com|web\.push\.apple\.com|[a-z0-9.-]+\.push\.apple\.com)/' then
    return false;
  end if;
  if p_p256dh is null or p_p256dh !~ '^[A-Za-z0-9_-]{80,100}$' or p_auth is null or p_auth !~ '^[A-Za-z0-9_-]{16,32}$' then return false; end if;
  if p_hour is null or p_hour < 0 or p_hour > 23 then return false; end if;
  if tzv is null or length(tzv) > 64 or not exists (select 1 from pg_timezone_names where name = tzv) then tzv := 'Europe/London'; end if;
  if (select count(*) from push_subs) >= 50000 and not exists (select 1 from push_subs where endpoint = p_endpoint) then return false; end if;
  -- a signed-in player's phone and laptop share one player id: keep the newest few
  if dev is not null then delete from push_subs where id in (select id from push_subs where device_id = dev and endpoint <> p_endpoint order by id desc offset 3); end if;
  insert into push_subs (endpoint, p256dh, auth, local_hour, tz, device_id)
  values (p_endpoint, p_p256dh, p_auth, p_hour, tzv, dev)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, local_hour = excluded.local_hour,
    tz = excluded.tz, device_id = excluded.device_id, fails = 0;
  return true;
end $$;

create or replace function public.push_unsubscribe(p_endpoint text)
returns boolean language sql security definer set search_path = public as $$
  with d as (delete from push_subs where endpoint = p_endpoint returning 1) select exists (select 1 from d);
$$;
revoke all on function public.push_subscribe(text, text, text, int, text, text) from public;
revoke all on function public.push_unsubscribe(text) from public;
grant execute on function public.push_subscribe(text, text, text, int, text, text) to anon, authenticated;
grant execute on function public.push_unsubscribe(text) to anon, authenticated;

create or replace function public.push_config_get()
returns jsonb language sql security definer set search_path = private as $$
  select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) from private.app_kv where k in ('vapid_jwk', 'vapid_public', 'reminder_cron_key');
$$;
create or replace function public.push_config_init(p_jwk text, p_pub text)
returns boolean language plpgsql security definer set search_path = private as $$
begin
  insert into private.app_kv (k, v) values ('vapid_jwk', p_jwk) on conflict (k) do nothing;
  insert into private.app_kv (k, v) values ('vapid_public', p_pub) on conflict (k) do nothing;
  return true;
end $$;
revoke all on function public.push_config_get() from public, anon, authenticated;
revoke all on function public.push_config_init(text, text) from public, anon, authenticated;
grant execute on function public.push_config_get() to service_role;
grant execute on function public.push_config_init(text, text) to service_role;

-- Hourly job
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;
create or replace function private.send_daily_reminders(p_body jsonb default '{}'::jsonb)
returns bigint language sql security definer set search_path = private, extensions as $$
  select net.http_post(
    url := 'https://alysrhsucjhsrfhdkyco.supabase.co/functions/v1/daily-reminders',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-key', (select v from private.app_kv where k = 'reminder_cron_key')),
    body := p_body,
    timeout_milliseconds := 60000
  );
$$;
revoke all on function private.send_daily_reminders(jsonb) from public, anon, authenticated;
select cron.schedule('daily-reminders', '2 * * * *', $$select private.send_daily_reminders()$$);
