-- =============================================================================
-- Sanchari: app wiring additions on top of schema v2 (20261129000000)
-- Additive only: new columns, one new table, new functions, one new trigger and
-- one extra (permissive) policy. Nothing from v2 is dropped or replaced.
--
--   1. trips.description              free-text "about this trip"
--   2. profile_details.featured_places  up to 3 place stamps shown on the profile
--   3. saved_trips                     the "Saved" collection (owner only)
--   4. Trip review flow                anyone signed in can SUBMIT a trip; trips from
--                                      people who are not approved hosts stay 'draft'
--                                      ("Pending review") until Sanchari staff approve.
--   5. Testing-phase rules for email sign-in (no phone OTP yet): sending a
--      Sanchari request and asking to join a trip do not require a verified
--      phone. Drop the policy / stop calling the function when phone OTP ships.
-- =============================================================================

begin;

-- 1. Trip description --------------------------------------------------------
alter table public.trips add column if not exists description text
  check (description is null or char_length(description) <= 2000);

-- 2. Featured place stamps ----------------------------------------------------
alter table public.profile_details add column if not exists featured_places text[] not null default '{}'
  check (cardinality(featured_places) <= 3);

-- 3. Saved trips --------------------------------------------------------------
create table if not exists public.saved_trips (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  trip_id     uuid not null references public.trips (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, trip_id)
);
alter table public.saved_trips enable row level security;
create policy "Your saved trips" on public.saved_trips for select to authenticated using (user_id = auth.uid());
create policy "Save a trip" on public.saved_trips for insert to authenticated with check (user_id = auth.uid());
create policy "Unsave a trip" on public.saved_trips for delete to authenticated using (user_id = auth.uid());
grant select, insert, delete on public.saved_trips to authenticated;

-- 4. Trip review flow ---------------------------------------------------------
-- 4a. Only approved hosts (or Sanchari staff) can publish a trip or mark it full/completed.
create or replace function private.protect_trip_publish()
returns trigger language plpgsql set search_path = '' as $$
begin
  -- Not security definer on purpose: current_user is the caller's role.
  if current_user not in ('authenticated', 'anon') then return new; end if;   -- dashboard, service, RPCs
  if new.status not in ('draft', 'cancelled')
     and (tg_op = 'INSERT' or new.status is distinct from old.status)
     and not private.is_staff()
     and not exists (select 1 from public.profiles where id = new.host_id and is_host) then
    raise exception 'your trip is pending review: Sanchari will publish it after checking it';
  end if;
  return new;
end $$;
create trigger trips_protect_publish before insert or update of status on public.trips
  for each row execute function private.protect_trip_publish();

-- 4b. Submit a trip (with its itinerary) in one call.
create or replace function public.submit_trip(p jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  new_id uuid;
  host boolean;
  d jsonb;
  n integer := 0;
begin
  if uid is null then raise exception 'sign in first'; end if;
  if not private.is_active_user(uid) then raise exception 'finish your profile first'; end if;
  select is_host into host from public.profiles where id = uid;
  if (p->>'start_date')::date < current_date then raise exception 'the start date is in the past'; end if;
  insert into public.trips (host_id, title, destination, start_date, end_date, price_per_person_inr,
                            inclusions, exclusions, meeting_point, category, pace, group_size,
                            min_age, max_age, refund_policy, description, status)
  values (uid,
          btrim(p->>'title'), btrim(p->>'destination'),
          (p->>'start_date')::date, (p->>'end_date')::date,
          (p->>'price_per_person_inr')::integer,
          coalesce(array(select jsonb_array_elements_text(p->'inclusions')), '{}'),
          coalesce(array(select jsonb_array_elements_text(p->'exclusions')), '{}'),
          nullif(btrim(p->>'meeting_point'), ''),
          coalesce(p->>'category', 'weekend_getaway'),
          nullif(p->>'pace', ''),
          (p->>'group_size')::smallint,
          coalesce((p->>'min_age')::smallint, 18),
          nullif(p->>'max_age', '')::smallint,
          btrim(p->>'refund_policy'),
          nullif(btrim(p->>'description'), ''),
          case when host then 'open' else 'draft' end)
  returning id into new_id;
  for d in select * from jsonb_array_elements(coalesce(p->'itinerary', '[]'::jsonb)) loop
    n := n + 1;
    exit when n > 60;
    insert into public.trip_itinerary_days (trip_id, day_number, title, details)
    values (new_id, n, left(coalesce(nullif(btrim(d->>'title'), ''), 'Day ' || n), 120), left(d->>'details', 3000));
  end loop;
  return new_id;
end $$;

-- 4c. Staff publish (or send back) a submitted trip.
create or replace function public.staff_review_trip(p_trip_id uuid, p_publish boolean, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_staff() then raise exception 'staff only'; end if;
  update public.trips
     set status = case when p_publish then 'open' else 'draft' end,
         cancellation_note = case when p_publish then cancellation_note else p_note end
   where id = p_trip_id and status = 'draft';
  if not found then raise exception 'no trip waiting for review'; end if;
end $$;

-- 5. Testing phase: email sign-in ----------------------------------------------
-- 5a. Requests without a verified phone. Policies are OR-ed with v2's
--     "Send a request"; drop this one when phone OTP is live.
create policy "Send a request (testing phase, email sign-in)" on public.sanchari_requests
  for insert to authenticated
  with check (from_user = auth.uid() and status in ('pending', 'accepted')
              and private.is_active_user(auth.uid())
              and private.can_see_user(to_user)
              and not private.is_blocked_between(auth.uid(), to_user));

-- 5b. Ask to join a trip: photo, bio, travel styles and age (no phone yet).
create or replace function public.ask_to_join_trip(p_trip_id uuid, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare t public.trips; my_age integer; current_status text;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  select * into t from public.trips where id = p_trip_id;
  if not found or t.status <> 'open' or not private.can_see_user(t.host_id) then
    raise exception 'this trip is not open for requests';
  end if;
  if t.host_id = auth.uid() then raise exception 'you are hosting this trip'; end if;
  if not private.is_active_user(auth.uid()) or not exists (
       select 1 from public.profiles p join public.profile_details d on d.user_id = p.id
       where p.id = auth.uid() and p.avatar_path is not null
         and coalesce(char_length(d.bio), 0) > 0 and cardinality(d.travel_styles) > 0) then
    raise exception 'add a photo, a bio and your travel styles first';
  end if;
  my_age := private.age_of(auth.uid());
  if my_age is null or my_age < t.min_age or (t.max_age is not null and my_age > t.max_age) then
    raise exception 'this trip is for ages % to %', t.min_age, coalesce(t.max_age::text, 'any');
  end if;
  select status into current_status from public.trip_members where trip_id = p_trip_id and user_id = auth.uid();
  if current_status in ('requested', 'approved') then return; end if;
  if current_status = 'removed' then raise exception 'the host removed you from this trip'; end if;
  insert into public.trip_members (trip_id, user_id, status, note)
  values (p_trip_id, auth.uid(), 'requested', p_note)
  on conflict (trip_id, user_id) do update
    set status = 'requested', note = excluded.note, requested_at = now(), decided_at = null;
end $$;

revoke all on function public.submit_trip(jsonb) from public, anon;
revoke all on function public.staff_review_trip(uuid, boolean, text) from public, anon;
revoke all on function public.ask_to_join_trip(uuid, text) from public, anon;
revoke all on function private.protect_trip_publish() from public, anon;
grant execute on function public.submit_trip(jsonb) to authenticated;
grant execute on function public.staff_review_trip(uuid, boolean, text) to authenticated;
grant execute on function public.ask_to_join_trip(uuid, text) to authenticated;

commit;
