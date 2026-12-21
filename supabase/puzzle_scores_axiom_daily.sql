-- Applied 21 Dec 2026 (migration puzzle_scores_allow_axiom_daily): the insert
-- rule for puzzle_scores, now accepting Axiom Daily (the maths daily quiz).
drop policy if exists "puzzle_scores insert" on public.puzzle_scores;
create policy "puzzle_scores insert" on public.puzzle_scores
  for insert to anon, authenticated
  with check (
    char_length(name) >= 1 and char_length(name) <= 24
    and game = any (array['connections','pips','chess-puzzle','lexicon','angle','maths-grid','shoal','percentile','axiom-daily'])
    and score >= 0 and score <= 100000
    and secs >= 0 and secs <= 86400
    and moves >= 0 and moves <= 100000
    and day >= 0 and day <= 1000000
    and mode = any (array['daily','practice'])
    and char_length(coalesce(device_id, '')) <= 64
    and (picks is null or (char_length(picks) <= 60 and picks ~ '^[0-9,]*$'))
  );
