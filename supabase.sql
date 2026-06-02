create table if not exists donations (
  user_id bigint primary key,
  username text,
  total_donated bigint not null default 0,
  source_game text,
  updated_at timestamptz default now()
);
