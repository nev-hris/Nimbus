-- =====================================================
--  NIMBUS — online leaderboard
--  Paste all of this into Supabase → SQL Editor → Run.
--  It's safe to run again: nothing is created twice.
-- =====================================================


-- ---------- 1. The table: one row per submitted run ----------
create table if not exists public.scores (
  id         bigint generated always as identity primary key, -- a number the database picks
  name       text        not null,
  score      integer     not null,                             -- height reached, in metres
  created_at timestamptz not null default now(),               -- when the score was sent

  -- Basic checks: the database refuses any row that breaks one of these,
  -- even if someone skips the game and talks to the database directly.
  constraint name_length  check (char_length(name) between 1 and 12),   -- same limit as the game
  constraint name_trimmed check (name = btrim(name)),                   -- no spaces at the start or end
  constraint name_no_control_chars check (name !~ '[[:cntrl:]]'),       -- no line breaks, tabs, ...
  constraint score_range  check (score between 1 and 100000)            -- 0 m runs aren't sent; 100 km is plenty
);

-- Makes "the 10 highest scores" quick to find, even with lots of rows
create index if not exists scores_top_idx on public.scores (score desc, created_at);


-- ---------- 2. Row Level Security (RLS) ----------
-- With RLS on, every row is locked by default. Each policy below opens
-- one specific door. There are no UPDATE or DELETE policies, so those
-- doors stay locked: nobody using the publishable key can change or
-- remove a score.
alter table public.scores enable row level security;

drop policy if exists "Anyone can read scores" on public.scores;
create policy "Anyone can read scores"
  on public.scores
  for select
  to anon, authenticated
  using (true);                -- every row is visible

drop policy if exists "Anyone can add a score" on public.scores;
create policy "Anyone can add a score"
  on public.scores
  for insert
  to anon, authenticated
  with check (true);           -- any new row is allowed (the checks above still apply)


-- ---------- 3. Grants: which actions the browser may try at all ----------
-- "anon" is the role used by requests made with the publishable key.
-- Start from nothing, then allow exactly two things:
--   read the scores, and add a row by filling in ONLY name and score
--   (id and created_at are always filled in by the database itself).
revoke all on public.scores from anon, authenticated;
grant select on public.scores to anon, authenticated;
grant insert (name, score) on public.scores to anon, authenticated;
