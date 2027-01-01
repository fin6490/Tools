-- Applied 2 Jan 2027: allow Davy's Locker scores on the shared puzzle board.
-- Same insert rules as before, with 'locker' added to the list of games.
alter policy "puzzle_scores insert" on public.puzzle_scores
  with check (
    (char_length(name) >= 1) and (char_length(name) <= 24)
    and (game = any (array['connections','pips','chess-puzzle','lexicon','angle','maths-grid','shoal','percentile','axiom-daily','emoji-algebra','locker']::text[]))
    and (score >= 0) and (score <= 100000)
    and (secs >= 0) and (secs <= 86400)
    and (moves >= 0) and (moves <= 100000)
    and (day >= 0) and (day <= 1000000)
    and (mode = any (array['daily','practice']::text[]))
    and (char_length(coalesce(device_id, '')) <= 64)
    and ((picks is null) or ((char_length(picks) <= 60) and (picks ~ '^[0-9,]*$')))
  );
