-- Deep Dive AI "dive briefing" cache.
-- The dive-report Edge Function writes one short AI-written briefing per daily
-- seed here and serves it to everyone that day, so it costs about one model call
-- per day. Only the function (service role, which bypasses RLS) touches this
-- table; clients call the function, never the table. RLS is on with no anon
-- policy, so the rows aren't publicly readable.
create table if not exists public.dive_briefings (
  seed       bigint primary key,
  text       text not null,
  created_at timestamptz not null default now()
);

alter table public.dive_briefings enable row level security;
