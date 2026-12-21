-- Mos Espa Grand Arena: database schema (Track A: Row Level Security)
-- Run once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
--
-- Who can see what:
--   tracks, races, racers, race_entries  -> public to read
--   bets                                 -> private: only the owner can read or change their own bets
--   race_board(race_id)                  -> public TOTALS per racer, never who bet or how much each

-- ---------------------------------------------------------------- types
create type race_status  as enum ('upcoming', 'finished');
create type bet_position as enum ('first', 'second', 'third', 'last');

-- ---------------------------------------------------------------- tables
create table tracks (
  id          bigint generated always as identity primary key,
  name        text not null unique,
  planet      text not null,
  length_km   numeric(6, 1) not null,
  laps        int not null check (laps > 0),
  hazards     text not null,
  description text not null
);

create table races (
  id        bigint generated always as identity primary key,
  name      text not null,
  track_id  bigint not null references tracks (id),
  starts_at timestamptz not null,
  status    race_status not null default 'upcoming'
);

-- Legendary pilots are seeded with user_id = null, so nobody owns (or can edit) them.
-- Pilots that players register get user_id = the logged-in user.
create table racers (
  id         bigint generated always as identity primary key,
  user_id    uuid references auth.users (id) on delete cascade default auth.uid(),
  pilot_name text not null check (char_length(pilot_name) between 1 and 60),
  species    text not null check (char_length(species) between 1 and 40),
  pod_name   text not null check (char_length(pod_name) between 1 and 60),
  engine     text not null check (char_length(engine) between 1 and 60),
  races_run  int not null default 0 check (races_run >= 0),
  wins       int not null default 0 check (wins between 0 and races_run),
  created_at timestamptz not null default now()
);

-- Which pilots fly in which race (the lineup).
create table race_entries (
  race_id    bigint not null references races (id) on delete cascade,
  racer_id   bigint not null references racers (id) on delete cascade,
  entered_at timestamptz not null default now(),
  primary key (race_id, racer_id)
);

-- One bet = one racer + one finishing position + one stake.
-- The (race_id, racer_id) foreign key means you can only bet on a pilot who is in that race.
-- ON DELETE RESTRICT: a pilot with bets riding on them cannot withdraw and wipe out other people's bets.
create table bets (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  race_id    bigint not null,
  racer_id   bigint not null,
  position   bet_position not null,
  amount     bigint not null check (amount between 1 and 100000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
    foreign key (race_id, racer_id) references race_entries (race_id, racer_id) on delete restrict,
  constraint bets_race_id_fkey  foreign key (race_id)  references races (id),
  constraint bets_racer_id_fkey foreign key (racer_id) references racers (id)
);

create index bets_user_idx on bets (user_id);
create index bets_race_idx on bets (race_id);

create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger bets_set_updated_at
before update on bets
for each row execute function set_updated_at();

-- ---------------------------------------------------------------- helpers for policies
-- Betting and entering are only allowed while a race is upcoming.
create or replace function race_is_open(p_race_id bigint)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from races where id = p_race_id and status = 'upcoming');
$$;

-- ---------------------------------------------------------------- Row Level Security
alter table tracks       enable row level security;
alter table races        enable row level security;
alter table racers       enable row level security;
alter table race_entries enable row level security;
alter table bets         enable row level security;

-- tracks + races: anyone may read; nobody may write through the API (seeded by the admin in SQL).
create policy "tracks are public" on tracks for select to anon, authenticated using (true);
create policy "races are public"  on races  for select to anon, authenticated using (true);

-- racers: public to read, owner-only to change.
create policy "racers are public" on racers
  for select to anon, authenticated using (true);
create policy "register your own pilot" on racers
  for insert to authenticated with check (user_id = auth.uid());
create policy "edit your own pilot" on racers
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "retire your own pilot" on racers
  for delete to authenticated using (user_id = auth.uid());

-- race_entries: public lineup; you can only enter or withdraw YOUR pilot, and only while the race is open.
create policy "lineups are public" on race_entries
  for select to anon, authenticated using (true);
create policy "enter your own pilot" on race_entries
  for insert to authenticated with check (
    race_is_open(race_id)
    and exists (select 1 from racers r where r.id = racer_id and r.user_id = auth.uid())
  );
create policy "withdraw your own pilot" on race_entries
  for delete to authenticated using (
    race_is_open(race_id)
    and exists (select 1 from racers r where r.id = racer_id and r.user_id = auth.uid())
  );
-- An entry has nothing to edit (withdraw and re-enter instead), so updates are refused for everyone.
create policy "entries cannot be edited" on race_entries
  for update to authenticated using (false);

-- bets: private. Every action is owner-only, and changes only while the race is open.
create policy "see only your own bets" on bets
  for select to authenticated using (user_id = auth.uid());
create policy "place your own bets" on bets
  for insert to authenticated with check (user_id = auth.uid() and race_is_open(race_id));
create policy "change your own bets" on bets
  for update to authenticated
  using (user_id = auth.uid() and race_is_open(race_id))
  with check (user_id = auth.uid() and race_is_open(race_id));
create policy "cancel your own bets" on bets
  for delete to authenticated using (user_id = auth.uid() and race_is_open(race_id));

-- ---------------------------------------------------------------- privileges
-- Newer Supabase projects do not grant table access to the API roles automatically (Project 4 lesson).
-- Column lists matter: a player can never set wins/races_run on their pilot, or move a bet to another user.
grant usage on schema public to anon, authenticated, service_role;


-- Supabase's default privileges give anon/authenticated ALL privileges on every new table,
-- which would make the column lists below meaningless. Start from nothing, then grant only what is needed.
revoke all on tracks, races, racers, race_entries, bets from anon, authenticated;

grant select on tracks, races, racers, race_entries to anon, authenticated;
grant select on bets to authenticated;

grant insert (user_id, pilot_name, species, pod_name, engine) on racers to authenticated;
grant update (pilot_name, species, pod_name, engine)          on racers to authenticated;
grant delete                                                   on racers to authenticated;

grant insert (race_id, racer_id) on race_entries to authenticated;
grant delete                     on race_entries to authenticated;

grant insert (user_id, race_id, racer_id, position, amount) on bets to authenticated;
grant update (racer_id, position, amount)                  on bets to authenticated;
grant delete                                                on bets to authenticated;

grant all on tracks, races, racers, race_entries, bets to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- ---------------------------------------------------------------- the public betting board
-- Runs with the owner's rights (security definer) so it can add up EVERYONE's bets,
-- but it only ever returns sums and the single largest stake. Never who, never how many.
create or replace function race_board(p_race_id bigint)
returns table (
  racer_id      bigint,
  total_credits bigint,
  highest_bet   bigint,
  on_first      bigint,
  on_second     bigint,
  on_third      bigint,
  on_last       bigint
)
language sql stable security definer set search_path = public as $$
  select
    e.racer_id,
    coalesce(sum(b.amount), 0)::bigint,
    coalesce(max(b.amount), 0)::bigint,
    coalesce(sum(b.amount) filter (where b.position = 'first'), 0)::bigint,
    coalesce(sum(b.amount) filter (where b.position = 'second'), 0)::bigint,
    coalesce(sum(b.amount) filter (where b.position = 'third'), 0)::bigint,
    coalesce(sum(b.amount) filter (where b.position = 'last'), 0)::bigint
  from race_entries e
  left join bets b on b.race_id = e.race_id and b.racer_id = e.racer_id
  where e.race_id = p_race_id
  group by e.racer_id;
$$;

revoke all on function race_board(bigint)   from public;
revoke all on function race_is_open(bigint) from public;
grant execute on function race_board(bigint)   to anon, authenticated, service_role;
grant execute on function race_is_open(bigint) to anon, authenticated, service_role;
