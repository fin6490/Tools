-- dive_packs — cache of AI-generated Deep Dive theme packs. Each row is a theme
-- and its 7 "name one of these" prompts, where every prompt carries six rarity
-- tiers of accepted answers (tier 0 = obvious → tier 5 = obscure). Written ONLY by
-- the dive-pack Edge Function (service role); no RLS policies, so clients can't
-- read or write it directly. Bounds cost to ~one model call per distinct theme.
create table if not exists dive_packs (
  key text primary key,
  theme text not null,
  prompts jsonb not null,
  created_at timestamptz not null default now()
);
alter table dive_packs enable row level security;
-- (Intentionally no policies — service-role only.)
comment on table dive_packs is 'Cached AI-generated Deep Dive theme packs (name-one-of rarity prompts), keyed by normalized theme. Written only by the dive-pack Edge Function.';
