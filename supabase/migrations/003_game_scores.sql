-- Footer runner game: monthly top-scorer leaderboard.
-- Run in the Supabase SQL Editor. The API uses the service-role key, so RLS
-- stays on with no public policies.

create table if not exists game_scores (
  id          bigint generated always as identity primary key,
  name        text not null check (char_length(name) between 1 and 20),
  score       integer not null check (score between 0 and 99999),
  created_at  timestamptz default now()
);

create index if not exists game_scores_created_score_idx on game_scores (created_at, score desc);

alter table game_scores enable row level security;
