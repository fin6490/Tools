-- puzzle_scores: the shared daily leaderboard for the SpinDecks daily puzzles
-- (Maths Connections, Maths Pips, Daily Chess Puzzle, Lexicon, Daily Angle).
-- Public read; anonymous insert of sane, clamped rows only. `day` is the puzzle
-- number (days since 2026-01-01, UTC). Practice runs are stored as mode
-- 'practice' and never shown on the daily boards. The combined "Daily
-- Champion" board (js/dailies.js) reads this table plus dive_scores (Deep Dive
-- daily) and daily_scores (Lobster Pots Daily Catch).
drop policy if exists "puzzle_scores insert" on public.puzzle_scores;
create policy "puzzle_scores insert" on public.puzzle_scores
  for insert to anon, authenticated
  with check (
    char_length(name) >= 1 and char_length(name) <= 24
    and game = any (array['connections','pips','chess-puzzle','lexicon','angle'])
    and score >= 0 and score <= 100000
    and secs >= 0 and secs <= 86400
    and moves >= 0 and moves <= 100000
    and day >= 0 and day <= 1000000
    and mode = any (array['daily','practice'])
    and char_length(coalesce(device_id, '')) <= 64
  );
create index if not exists puzzle_scores_game_day_idx on public.puzzle_scores (game, day, mode);
