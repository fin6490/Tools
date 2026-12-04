-- cb_sets — cache of AI-generated Maths Codebreaker question sets, keyed by
-- "difficulty:normalized-topic". Written ONLY by the codebreaker-gen Edge Function
-- (service role). No RLS policies, so the anon key can't read or write it directly;
-- clients always go through the function, which bounds cost to ~one model call per
-- distinct topic no matter how many classes reuse it.
create table if not exists cb_sets (
  key text primary key,
  topic text not null,
  difficulty text not null,
  questions jsonb not null,
  hits int not null default 0,
  created_at timestamptz not null default now()
);
alter table cb_sets enable row level security;
-- (Intentionally no policies — service-role only.)
comment on table cb_sets is 'Cached AI-generated codebreaker question sets, keyed by difficulty:normalizedTopic. Written only by the codebreaker-gen Edge Function.';
