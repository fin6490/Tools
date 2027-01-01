-- Deep Dive's answer checker keeps one verdict per (prompt, answer) here.
-- Only the dive-grade function reads or writes it (service role).
-- `said_as` is what the player meant: "issocles" -> "isosceles", so a
-- misspelling is scored and counted as the answer it is.
create table if not exists public.dive_grades (
  pk text not null,
  ans text not null,
  tier smallint not null,
  created_at timestamptz not null default now(),
  primary key (pk, ans)
);
alter table public.dive_grades enable row level security;
alter table public.dive_grades add column if not exists said_as text;
-- True when the judge searched the web before deciding (counted for its daily limit).
alter table public.dive_grades add column if not exists looked boolean not null default false;
