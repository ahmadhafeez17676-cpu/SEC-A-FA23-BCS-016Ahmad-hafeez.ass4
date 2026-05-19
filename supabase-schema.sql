-- ElectiShield - Supabase Database Schema

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Cleanup existing tables to avoid 42P07 errors on re-runs
drop table if exists public.audit_logs cascade;
drop table if exists public.votes cascade;
drop table if exists public.voter_registrations cascade;
drop table if exists public.candidates cascade;
drop table if exists public.elections cascade;
drop table if exists public.profiles cascade;

-- Cleanup existing functions/triggers
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user() cascade;
drop function if exists public.register_voter(uuid, uuid, text) cascade;
drop function if exists public.cast_anonymous_vote(uuid, uuid, text) cascade;

-- =========================================================================
-- 1. TABLES
-- =========================================================================

-- Profiles Table (Holds role and creator approval status)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null unique,
  full_name text,
  role text not null check (role in ('admin', 'creator', 'voter')) default 'voter',
  status text not null check (status in ('pending', 'approved', 'rejected')) default 'approved',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Elections Table (Meta info about elections)
create table public.elections (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text,
  creator_id uuid references public.profiles(id) on delete cascade not null,
  start_time timestamp with time zone not null,
  end_time timestamp with time zone not null,
  max_voters integer not null check (max_voters > 0),
  is_locked boolean default false not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Candidates Table (Candidates participating in elections)
create table public.candidates (
  id uuid default gen_random_uuid() primary key,
  election_id uuid references public.elections(id) on delete cascade not null,
  name text not null,
  party_affiliation text,
  bio text,
  photo_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Voter Registrations Table (Holds link between user and election, plus secret voter key)
create table public.voter_registrations (
  id uuid default gen_random_uuid() primary key,
  election_id uuid references public.elections(id) on delete cascade not null,
  voter_id uuid references public.profiles(id) on delete cascade not null,
  secret_voter_id text not null,
  has_voted boolean default false not null,
  registered_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (election_id, voter_id),
  unique (election_id, secret_voter_id)
);

-- Votes Table (ANONYMOUS: No link to the voter's real profile or identity)
create table public.votes (
  id uuid default gen_random_uuid() primary key,
  election_id uuid references public.elections(id) on delete cascade not null,
  candidate_id uuid references public.candidates(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Audit Logs Table (Tracks administrative and system-wide events)
create table public.audit_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  details text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- =========================================================================
-- 2. ROW LEVEL SECURITY (RLS) POLICIES
-- =========================================================================

alter table public.profiles enable row level security;
alter table public.elections enable row level security;
alter table public.candidates enable row level security;
alter table public.voter_registrations enable row level security;
alter table public.votes enable row level security;
alter table public.audit_logs enable row level security;

-- Profiles Policies
create policy "Public profiles are viewable by everyone" on public.profiles
  for select using (true);

create policy "Users can update their own profiles" on public.profiles
  for update using (auth.uid() = id);

create policy "Admins have full access to profiles" on public.profiles
  for all using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- Elections Policies
create policy "Elections are viewable by everyone" on public.elections
  for select using (true);

create policy "Approved creators can create elections" on public.elections
  for insert with check (
    auth.uid() = creator_id and
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'creator' and status = 'approved'
    )
  );

create policy "Creators can update their own elections" on public.elections
  for update using (
    auth.uid() = creator_id or
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

create policy "Creators can delete their own elections" on public.elections
  for delete using (
    auth.uid() = creator_id or
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- Candidates Policies
create policy "Candidates are viewable by everyone" on public.candidates
  for select using (true);

create policy "Creators can manage candidates for their elections" on public.candidates
  for all using (
    exists (
      select 1 from public.elections
      where elections.id = candidates.election_id and elections.creator_id = auth.uid()
    ) or
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- Voter Registrations Policies
create policy "Users can view their own registrations" on public.voter_registrations
  for select using (
    auth.uid() = voter_id or
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

create policy "Authenticated users can register to participate" on public.voter_registrations
  for insert with check (
    auth.uid() = voter_id
  );

-- Votes Policies
create policy "Votes are viewable by everyone" on public.votes
  for select using (true);

-- No direct inserts via basic SQL allowed to ensure RLS bypass protection and strict state updates.
-- All voting MUST go through the custom RPC function `cast_anonymous_vote` below.

-- Audit Logs Policies
create policy "Audit logs are viewable by admins and election creators" on public.audit_logs
  for select using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('admin', 'creator')
    )
  );

create policy "System can insert audit logs" on public.audit_logs
  for insert with check (true);


-- =========================================================================
-- 3. PL/PGSQL SECURE STORED PROCEDURES & TRIGGERS
-- =========================================================================

-- Trigger to automatically create a public profile when a user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role, status)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', 'Anonymous User'),
    coalesce(new.raw_user_meta_data->>'role', 'voter'),
    case 
      when coalesce(new.raw_user_meta_data->>'role', 'voter') = 'creator' then 'pending'
      else 'approved'
    end
  );
  return new;
end;
$$ language plpgsql security definer;

-- Bind User Creation trigger
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- RPC Stored Procedure to atomically register a voter with auto-locking
create or replace function public.register_voter(
  p_election_id uuid,
  p_voter_id uuid,
  p_secret_voter_id text
)
returns json
language plpgsql
security definer
as $$
declare
  v_registered_count integer;
  v_max_voters integer;
  v_is_locked boolean;
  v_already_registered boolean;
begin
  -- Check if election is locked
  select max_voters, is_locked into v_max_voters, v_is_locked
  from public.elections where id = p_election_id;
  
  if v_is_locked then
    return json_build_object('success', false, 'message', 'Election registration is locked or full');
  end if;
  
  -- Check if already registered
  select exists(
    select 1 from public.voter_registrations
    where election_id = p_election_id and voter_id = p_voter_id
  ) into v_already_registered;
  
  if v_already_registered then
    return json_build_object('success', false, 'message', 'You are already registered for this election');
  end if;
  
  -- Get current registration count
  select count(*) into v_registered_count
  from public.voter_registrations
  where election_id = p_election_id;
  
  if v_registered_count >= v_max_voters then
    update public.elections set is_locked = true where id = p_election_id;
    return json_build_object('success', false, 'message', 'Election has reached maximum voter limit');
  end if;
  
  -- Insert registration
  insert into public.voter_registrations (election_id, voter_id, secret_voter_id)
  values (p_election_id, p_voter_id, p_secret_voter_id);
  
  -- Re-query to set auto-lock if limit hit
  if (v_registered_count + 1) >= v_max_voters then
    update public.elections set is_locked = true where id = p_election_id;
  end if;
  
  -- Insert audit log
  insert into public.audit_logs (user_id, action, details)
  values (p_voter_id, 'Voter Registered', 'User successfully registered for election ' || p_election_id::text);
  
  return json_build_object('success', true, 'secret_voter_id', p_secret_voter_id);
end;
$$;


-- RPC Stored Procedure to atomically cast an ANONYMOUS vote
create or replace function public.cast_anonymous_vote(
  p_election_id uuid,
  p_candidate_id uuid,
  p_secret_voter_id text
)
returns json
language plpgsql
security definer
as $$
declare
  v_registration_id uuid;
  v_has_voted boolean;
  v_is_locked boolean;
  v_start_time timestamp with time zone;
  v_end_time timestamp with time zone;
begin
  -- Fetch election times and lock status
  select start_time, end_time, is_locked into v_start_time, v_end_time, v_is_locked
  from public.elections where id = p_election_id;
  
  if v_is_locked then
    return json_build_object('success', false, 'message', 'This election is locked by the system or creator');
  end if;
  
  if now() < v_start_time then
    return json_build_object('success', false, 'message', 'This election has not started yet');
  end if;
  
  if now() > v_end_time then
    return json_build_object('success', false, 'message', 'This election has ended');
  end if;
  
  -- Verify the secret voter ID exists for this election and has not voted
  select id, has_voted into v_registration_id, v_has_voted
  from public.voter_registrations
  where election_id = p_election_id and secret_voter_id = p_secret_voter_id;
  
  if v_registration_id is null then
    return json_build_object('success', false, 'message', 'Invalid Secret Voter ID');
  end if;
  
  if v_has_voted then
    return json_build_object('success', false, 'message', 'This Secret Voter ID has already cast a ballot');
  end if;
  
  -- Mark the registration as voted (Atomic transaction step 1)
  update public.voter_registrations
  set has_voted = true
  where id = v_registration_id;
  
  -- Insert the anonymous vote (Atomic transaction step 2)
  insert into public.votes (election_id, candidate_id)
  values (p_election_id, p_candidate_id);
  
  -- Log the audit action
  insert into public.audit_logs (action, details)
  values ('Anonymous Vote Cast', 'An anonymous ballot was cast and registered for election ' || p_election_id::text);
  
  return json_build_object('success', true, 'message', 'Ballot cast successfully! Thank you for participating.');
end;
$$;

-- =========================================================================
-- 4. DUMMY DATA FOR INITIAL DEPLOYMENT (OPTIONAL SEED)
-- =========================================================================

-- Note: In order to test without creating Auth.users manually, you can insert profiles directly.
-- Standard profiles will be auto-generated as soon as real users sign up via Supabase auth.
