alter table public.games
  add column if not exists source text not null default 'manual'
    check (source in ('chesscom', 'lichess', 'manual', 'sample')),
  add column if not exists source_url text,
  add column if not exists external_id text,
  add column if not exists imported_at timestamptz not null default now(),
  add column if not exists analysis_version integer;

update public.games
set source = 'sample'
where dataset = 'sample' and source = 'manual';

update public.games
set analysis_version = (analysis ->> 'version')::integer
where analysis_version is null
  and analysis ->> 'version' ~ '^[0-9]+$';

create table public.game_details (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  game_id uuid not null unique references public.games (id) on delete cascade,
  subject text not null,
  game_date text,
  dataset text not null,
  engine_depth integer,
  moves jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index game_details_user_game_idx on public.game_details (user_id, game_id);

alter table public.game_details enable row level security;

create policy "Users manage their own game details"
  on public.game_details for all to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1
      from public.games
      where games.id = game_details.game_id
        and games.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.games
      where games.id = game_details.game_id
        and games.user_id = auth.uid()
    )
  );

grant select, insert, update, delete on public.game_details to authenticated;

insert into public.game_details (user_id, game_id, subject, game_date, dataset, engine_depth, moves)
select
  user_id,
  id,
  subject,
  game_date,
  dataset,
  engine_depth,
  analysis -> 'moves'
from public.games
where case
  when jsonb_typeof(analysis -> 'moves') = 'array'
    then jsonb_array_length(analysis -> 'moves') > 0
  else false
end
on conflict (game_id) do nothing;

update public.games
set analysis = analysis - 'moves'
where jsonb_typeof(analysis -> 'moves') = 'array';
