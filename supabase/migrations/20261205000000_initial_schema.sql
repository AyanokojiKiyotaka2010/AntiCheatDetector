create table public.games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  subject text not null,
  subject_color text not null check (subject_color in ('white', 'black')),
  white text not null,
  black text not null,
  result text not null,
  event text,
  game_date text,
  time_control text,
  eco text,
  ply_count integer not null,
  has_clocks boolean not null default false,
  dataset text not null,
  pgn text not null,
  engine_depth integer not null,
  analysis jsonb not null default '{}'::jsonb,
  analyzed_at timestamptz not null default now(),
  white_rating integer,
  black_rating integer,
  created_at timestamptz not null default now()
);

create index games_user_created_at_idx on public.games (user_id, created_at desc);

create table public.sync_targets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  source text not null check (source in ('chesscom', 'lichess')),
  username text not null,
  format text not null check (format in ('all', 'bullet', 'blitz', 'rapid', 'classical')),
  last_synced_at timestamptz,
  last_count integer,
  created_at timestamptz not null default now(),
  unique (user_id, source, username)
);

create table public.hypotheses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  code text not null,
  category text not null,
  statement text not null,
  metric text not null,
  prediction text not null,
  falsifier text not null,
  status text not null check (status in ('testing', 'draft', 'rejected')),
  created_at timestamptz not null default now(),
  unique (user_id, code)
);

alter table public.games enable row level security;
alter table public.sync_targets enable row level security;
alter table public.hypotheses enable row level security;

create policy "Users manage their own games"
  on public.games for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage their own sync targets"
  on public.sync_targets for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage their own hypotheses"
  on public.hypotheses for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete on public.games, public.sync_targets, public.hypotheses to authenticated;

create or replace function public.healthcheck()
returns boolean
language sql
immutable
security invoker
as $$
  select true;
$$;

grant execute on function public.healthcheck() to anon, authenticated;
