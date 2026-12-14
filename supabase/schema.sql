-- Wanderly Supabase PostgreSQL Schema + Row Level Security + Realtime
-- Run this once in Supabase Dashboard -> SQL Editor -> New Query

-- 1. Profiles (linked 1:1 to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Workspace Settings (1:1 per user)
create table if not exists public.workspace_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  home_currency text not null default 'INR',
  default_budget_currency text not null default 'INR',
  temperature_unit text not null default 'C' check (temperature_unit in ('C', 'F')),
  theme text not null default 'dark' check (theme in ('dark', 'light', 'system')),
  default_preferences jsonb not null default '{
    "travelStyle": "Balanced",
    "interests": ["History", "Food", "Nature"],
    "activityLevel": "Moderate",
    "groupType": "Couple",
    "preferredActivities": "Both"
  }'::jsonb,
  notifications jsonb not null default '{
    "weatherAlerts": true,
    "budgetThreshold": true,
    "itineraryReminders": true
  }'::jsonb,
  updated_at timestamptz not null default now()
);

-- 3. Trips
create table if not exists public.trips (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  destination text not null,
  country text not null,
  timezone text not null,
  lat double precision not null,
  lon double precision not null,
  cover_image text not null,
  start_date date not null,
  end_date date not null,
  total_budget numeric(12,2) not null default 0,
  currency text not null default 'INR',
  preferences jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_trips_user_created on public.trips(user_id, created_at desc);

-- 4. Trip Days
create table if not exists public.trip_days (
  id uuid primary key default gen_random_uuid(),
  trip_id text not null references public.trips(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  day_number integer not null,
  date date not null,
  label text not null,
  weather jsonb not null,
  unique (trip_id, day_number)
);
create index if not exists idx_trip_days_trip on public.trip_days(trip_id, day_number);

-- 5. Activities (ordered by position per day)
create table if not exists public.activities (
  id text primary key,
  trip_id text not null,
  day_number integer not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  position integer not null default 0,
  time_slot text not null,
  title text not null,
  description text not null default '',
  category text not null,
  setting text not null check (setting in ('Indoor', 'Outdoor')),
  duration_hours numeric(5,2) not null default 2,
  estimated_cost numeric(12,2) not null default 0,
  completed boolean not null default false,
  notes text,
  location_name text,
  image_url text,
  replaced_from_title text,
  foreign key (trip_id, day_number) references public.trip_days(trip_id, day_number) on delete cascade
);
create index if not exists idx_activities_day_pos on public.activities(trip_id, day_number, position);

-- 6. Weather Alternative Suggestions
create table if not exists public.alternative_suggestions (
  id text primary key,
  trip_id text not null references public.trips(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  for_activity_id text not null,
  for_activity_title text not null,
  day_number integer not null,
  title text not null,
  description text not null,
  reason text not null,
  category text not null,
  setting text not null check (setting in ('Indoor', 'Outdoor')),
  duration_hours numeric(5,2) not null default 2,
  estimated_cost numeric(12,2) not null default 0,
  cost_difference numeric(12,2) not null default 0,
  image_url text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected'))
);
create index if not exists idx_suggestions_trip_status on public.alternative_suggestions(trip_id, status);

-- 7. Expenses
create table if not exists public.expenses (
  id text primary key,
  trip_id text not null references public.trips(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  description text not null,
  original_amount numeric(12,2) not null,
  original_currency text not null,
  converted_amount numeric(12,2) not null,
  base_currency text not null,
  exchange_rate numeric(14,6) not null,
  conversion_date date not null,
  category text not null,
  date date not null,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists idx_expenses_user_trip on public.expenses(user_id, trip_id, date desc);

-- 8. Saved Places
create table if not exists public.saved_places (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  destination text not null,
  country text not null,
  category text not null,
  setting text not null check (setting in ('Indoor', 'Outdoor')),
  estimated_cost numeric(12,2) not null default 0,
  currency text not null default 'INR',
  duration_hours numeric(5,2) not null default 2,
  description text not null default '',
  image_url text,
  saved_at timestamptz not null default now()
);
create index if not exists idx_saved_places_user on public.saved_places(user_id, saved_at desc);

-- Auto-create profile + default settings on first Google signup (no fake trips!)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do nothing;

  insert into public.workspace_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.workspace_settings enable row level security;
alter table public.trips enable row level security;
alter table public.trip_days enable row level security;
alter table public.activities enable row level security;
alter table public.alternative_suggestions enable row level security;
alter table public.expenses enable row level security;
alter table public.saved_places enable row level security;

-- RLS Policies
drop policy if exists "profiles_own_select" on public.profiles;
create policy "profiles_own_select" on public.profiles for select using (auth.uid() = id);
drop policy if exists "profiles_own_insert" on public.profiles;
create policy "profiles_own_insert" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "profiles_own_update" on public.profiles;
create policy "profiles_own_update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "settings_own_all" on public.workspace_settings;
create policy "settings_own_all" on public.workspace_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "trips_own_all" on public.trips;
create policy "trips_own_all" on public.trips
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "trip_days_own_all" on public.trip_days;
create policy "trip_days_own_all" on public.trip_days
  for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.trips t where t.id = trip_id and t.user_id = auth.uid())
  );

drop policy if exists "activities_own_all" on public.activities;
create policy "activities_own_all" on public.activities
  for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.trips t where t.id = trip_id and t.user_id = auth.uid())
  );

drop policy if exists "suggestions_own_all" on public.alternative_suggestions;
create policy "suggestions_own_all" on public.alternative_suggestions
  for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.trips t where t.id = trip_id and t.user_id = auth.uid())
  );

drop policy if exists "expenses_own_all" on public.expenses;
create policy "expenses_own_all" on public.expenses
  for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.trips t where t.id = trip_id and t.user_id = auth.uid())
  );

drop policy if exists "saved_places_own_all" on public.saved_places;
create policy "saved_places_own_all" on public.saved_places
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Enable Supabase Realtime for live multi-tab / multi-device sync
do $$
begin
  alter publication supabase_realtime add table public.trips;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.activities;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.expenses;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.saved_places;
exception when duplicate_object then null;
end $$;
