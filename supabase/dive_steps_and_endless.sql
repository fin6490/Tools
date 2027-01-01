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

-- 24 Dec 2026 (migration dive_steps_next_outcome): 'next' rows count taps after a
-- dive and on challenge links. step: 1 = went on to Shoal, 2 = went on to the
-- Angle, 3 = opened a challenge link, 4 = took the challenge, 5 = sent one.
-- 6 = went on to Percentile, 7 = Connections, 8 = one of the more dailies.
-- From 1 Jan 2027, the reminder (js/remind.js): 14 = asked for notifications, 15 = they're
-- on, 16 = refused or failed, 17 = took the calendar reminder instead.
-- For part of 24 Dec 2026 the Angle/Shoal card was a half-and-half test
-- (ascii(right(device_id, 1)) % 2 = 1 saw the Angle). Since then everyone gets the
-- first unplayed of Deep Dive, Angle, Percentile, Shoal, Connections.
-- 26 Dec 2026 (migration dive_steps_show_try_hint): 'show' = a new diver saw the
-- second prompt, 'try' = an answer was turned down, 'hint' = a new diver tapped
-- one of the ideas under the first prompt.
alter table public.dive_steps drop constraint if exists dive_steps_outcome_check;
alter table public.dive_steps add constraint dive_steps_outcome_check
  check (outcome = any (array['start'::text, 'hit'::text, 'miss'::text, 'pass'::text, 'time'::text, 'resume'::text, 'finish'::text, 'next'::text, 'show'::text, 'try'::text, 'hint'::text]));

-- 27 Dec 2026 (migration dive_steps_allow_shoal): the daily Shoal logs its steps
-- too, as mode 'shoal' ('try' = an answer that was turned down).
-- And Angle, as mode 'angle': 'start', a 'hit' as each round ends, 'finish' after the fourth.
alter table public.dive_steps drop constraint if exists dive_steps_mode_check;
alter table public.dive_steps add constraint dive_steps_mode_check
  check (mode in ('daily', 'random', 'party', 'endless', 'room', 'shoal', 'angle'));
