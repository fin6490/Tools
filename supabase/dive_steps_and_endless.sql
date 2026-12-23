-- Deep Dive's step log and the modes added on 23 Dec 2026 (applied to the project
-- as migrations dive_steps_party_mode and endless_dive_mode).
--
-- dive_steps: one anonymous row per prompt outcome, so we can see where divers
-- stop. Insert-only for the public key. Modes: daily, random, party (Pass the
-- phone; step = number of players) and endless (step capped at 20).
alter table public.dive_steps drop constraint if exists dive_steps_mode_check;
alter table public.dive_steps add constraint dive_steps_mode_check
  check (mode = any (array['daily'::text, 'random'::text, 'party'::text, 'endless'::text]));

-- Answers given in an Endless dive count towards the crowd's rarity too.
alter table public.dive_answers drop constraint if exists dive_answers_mode_check;
alter table public.dive_answers add constraint dive_answers_mode_check
  check (mode = any (array['daily'::text, 'random'::text, 'endless'::text]));

-- Endless dives have their own board (mode 'endless') and a deeper cap.
alter policy "post a dive score" on public.dive_scores with check (
  char_length(name) >= 1 and char_length(name) <= 24 and depth >= 0
  and ((depth <= 15000 and mode = any (array['daily'::text, 'random'::text, 'alevel-daily'::text, 'alevel-random'::text, 'gcse-random'::text, 'ks3-random'::text, 'newyear-random'::text]))
    or (mode = 'endless' and depth <= 99999)));
