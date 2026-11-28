-- =============================================================================
-- Sanchari database schema v2  (DRAFT, not yet applied to any Supabase project)
-- Follows "Sanchari product spec v1" (29 Nov 2026). Replaces the v1 draft.
-- =============================================================================
-- Parts:
--   A. Tables       B. Helper functions     C. Triggers (automatic rules)
--   D. Privacy rules (RLS policies)         E. Actions the app calls (RPC)
--   F. Permissions  G. Live updates         H. File storage
--
-- Every table has Row Level Security on. Signed-out visitors can only see
-- open trips, host cards and the badge catalogue (for the landing page).
-- Plain-English explanation: sanchari_database_schema.md next to this file.
-- Requires Postgres 15+ (Supabase projects are 15 or 17).
-- =============================================================================

begin;

create schema if not exists private;   -- helpers; NOT exposed through the Supabase API
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, anon;

-- =============================================================================
-- A. TABLES
-- =============================================================================

-- A1. Sanchari staff: founder, SOS backup person, moderators. Added by hand.
create table public.staff (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  role      text not null check (role in ('founder', 'backup', 'moderator')),
  added_at  timestamptz not null default now()
);

-- A2. Profile card: the only part of a profile a stranger can see
create table public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  first_name      text not null check (char_length(first_name) between 1 and 40),
  avatar_path     text,                      -- avatars/<user id>/...
  is_public       boolean not null default false,  -- private by default, like Instagram
  -- set only by Sanchari:
  phone_verified  boolean not null default false,
  id_verified     boolean not null default false,
  is_host         boolean not null default false,  -- approved to post trips
  host_kind       text check (host_kind in ('individual', 'organiser')),
  account_status  text not null default 'active'
                  check (account_status in ('active', 'deactivated', 'suspended')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- A3. Locked profile details: seen only by yourself, your Sanchaaris,
--     co-travellers on the same trip, and everyone if you switch to public
create table public.profile_details (
  user_id         uuid primary key references public.profiles (id) on delete cascade,
  bio             text check (char_length(bio) <= 500),
  home_city       text check (char_length(home_city) <= 60),   -- city only
  occupation      text check (char_length(occupation) <= 80),
  pace            text check (pace in ('relaxed', 'balanced', 'packed')),
  travel_styles   text[] not null default '{}',
  interests       text[] not null default '{}',
  languages       text[] not null default '{}',
  places_visited  text[] not null default '{}',
  budget_min_inr  integer check (budget_min_inr >= 0),
  budget_max_inr  integer check (budget_max_inr >= 0),
  updated_at      timestamptz not null default now(),
  check (budget_min_inr is null or budget_max_inr is null or budget_min_inr <= budget_max_inr)
);

-- A4. Exactly 3 Hinge-style travel prompts (positions 1, 2, 3)
create table public.profile_prompts (
  user_id   uuid not null references public.profiles (id) on delete cascade,
  position  smallint not null check (position between 1 and 3),
  prompt    text not null check (char_length(prompt) between 3 and 120),
  answer    text not null check (char_length(answer) between 1 and 300),
  primary key (user_id, position)
);

-- A5. Owner-only private data. Nobody else ever reads this table directly.
create table public.profile_private (
  user_id     uuid primary key references public.profiles (id) on delete cascade,
  birth_date  date not null,
  -- Optional. Used ONLY to show a trip's men-to-women split as totals.
  -- Whether to ask for it at all is still an open founder decision.
  gender      text check (gender in ('woman', 'man', 'non_binary', 'prefer_not_to_say')),
  updated_at  timestamptz not null default now()
);

-- A6. Emergency contacts (up to 3)
create table public.emergency_contacts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  phone       text not null check (char_length(phone) between 6 and 20),
  relation    text check (char_length(relation) <= 40),
  created_at  timestamptz not null default now()
);
create index emergency_contacts_user_idx on public.emergency_contacts (user_id);

-- A7. Push notification tokens (owner only)
create table public.push_tokens (
  token       text primary key,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  platform    text not null check (platform in ('web', 'android', 'ios')),
  created_at  timestamptz not null default now()
);

-- A8. Blocks (stronger than "remove": stops all contact and new requests)
create table public.blocks (
  blocker_id  uuid not null references public.profiles (id) on delete cascade,
  blocked_id  uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index blocks_blocked_idx on public.blocks (blocked_id);

-- A9. Sanchari requests (Instagram-style follow requests). Kept as a history,
--     so the 15-per-day limit can be counted.
create table public.sanchari_requests (
  id            uuid primary key default gen_random_uuid(),
  from_user     uuid not null references public.profiles (id) on delete cascade,
  to_user       uuid not null references public.profiles (id) on delete cascade,
  status        text not null default 'pending'
                check (status in ('pending', 'accepted', 'declined', 'withdrawn')),
  created_at    timestamptz not null default now(),
  responded_at  timestamptz,
  check (from_user <> to_user)
);
create unique index sanchari_requests_one_pending
  on public.sanchari_requests (from_user, to_user) where status = 'pending';
create index sanchari_requests_to_idx on public.sanchari_requests (to_user, status);
create index sanchari_requests_daily_idx on public.sanchari_requests (from_user, created_at);

-- A10. Connections: two people who are each other's Sanchaaris
create table public.connections (
  user_a      uuid not null references public.profiles (id) on delete cascade,
  user_b      uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_a, user_b),
  check (user_a < user_b)
);
create index connections_b_idx on public.connections (user_b);

-- A11. Host / organiser applications (section 5 SOP)
create table public.host_applications (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.profiles (id) on delete cascade,
  host_kind         text not null check (host_kind in ('individual', 'organiser')),
  full_name         text not null check (char_length(full_name) between 2 and 100),
  city              text not null check (char_length(city) <= 60),
  trip_kinds        text[] not null default '{}',
  trips_led         integer not null default 0 check (trips_led >= 0),
  experience        text check (char_length(experience) <= 2000),
  referee_details   jsonb not null default '[]',  -- [{ "name": "...", "contact": "phone or link" }]
  id_document_path  text,   -- host-verification/<user id>/...  delete after decision
  selfie_path       text,
  status            text not null default 'submitted'
                    check (status in ('submitted', 'approved', 'rejected')),
  rejection_code    text check (rejection_code in ('R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7')),
  decided_by        uuid references auth.users (id) on delete set null,
  decided_at        timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check ((status = 'rejected') = (rejection_code is not null))
);
create unique index host_applications_one_open
  on public.host_applications (user_id) where status = 'submitted';

-- A12. Trips (posted only by approved hosts)
create table public.trips (
  id                      uuid primary key default gen_random_uuid(),
  host_id                 uuid not null references public.profiles (id) on delete cascade,
  title                   text not null check (char_length(title) between 3 and 80),
  destination             text not null check (char_length(destination) between 2 and 80),
  stops                   text[] not null default '{}',
  start_date              date not null,
  end_date                date not null,
  duration_days           integer generated always as (end_date - start_date + 1) stored,
  price_per_person_inr    integer not null check (price_per_person_inr >= 0),
  inclusions              text[] not null default '{}',
  exclusions              text[] not null default '{}',
  meeting_point           text check (char_length(meeting_point) <= 200),
  category                text not null check (category in
                            ('weekend_getaway', 'adventure', 'trek', 'bike_ride', 'nature',
                             'culture', 'relaxation', 'road_trip', 'other')),
  pace                    text check (pace in ('relaxed', 'balanced', 'packed')),
  group_size              smallint not null check (group_size between 1 and 60),  -- traveller spots, host not counted
  min_age                 smallint not null default 18 check (min_age >= 18),
  max_age                 smallint check (max_age <= 99),
  target_women_percent    smallint check (target_women_percent between 0 and 100), -- e.g. 50 for 50:50
  refund_policy           text not null check (char_length(refund_policy) between 10 and 2000),
  photo_paths             text[] not null default '{}',  -- trip-media/<trip id>/...
  status                  text not null default 'draft'
                            check (status in ('draft', 'open', 'full', 'cancelled', 'completed')),
  cancellation_note       text check (char_length(cancellation_note) <= 1000),
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  check (end_date >= start_date),
  check (max_age is null or max_age >= min_age)
);
create index trips_discover_idx on public.trips (status, start_date);
create index trips_destination_idx on public.trips (lower(destination));
create index trips_host_idx on public.trips (host_id);

-- A13. Day-wise itinerary (edited by the host, shown on the trip page and in the group)
create table public.trip_itinerary_days (
  trip_id     uuid not null references public.trips (id) on delete cascade,
  day_number  smallint not null check (day_number between 1 and 60),
  title       text not null check (char_length(title) <= 120),
  details     text check (char_length(details) <= 3000),
  primary key (trip_id, day_number)
);

-- A14. Trip members ("send interest" → host approves → in the group)
create table public.trip_members (
  trip_id                  uuid not null references public.trips (id) on delete cascade,
  user_id                  uuid not null references public.profiles (id) on delete cascade,
  status                   text not null default 'requested'
                           check (status in ('requested', 'approved', 'declined', 'left', 'removed')),
  note                     text check (char_length(note) <= 300),
  payment_confirmed_by_host boolean not null default false,  -- UPI paid directly to the host
  requested_at             timestamptz not null default now(),
  decided_at               timestamptz,
  primary key (trip_id, user_id)
);
create index trip_members_user_idx on public.trip_members (user_id, status);

-- A15. One-to-one chats between Sanchaaris
create table public.direct_chats (
  id          uuid primary key default gen_random_uuid(),
  user_a      uuid not null references public.profiles (id) on delete cascade,
  user_b      uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  check (user_a < user_b),
  unique (user_a, user_b)
);

-- A16. Messages: either in a trip group chat or in a direct chat
create table public.messages (
  id                bigint generated always as identity primary key,
  trip_id           uuid references public.trips (id) on delete cascade,
  direct_chat_id    uuid references public.direct_chats (id) on delete cascade,
  sender_id         uuid not null references public.profiles (id) on delete cascade,
  body              text check (char_length(body) between 1 and 2000),
  media_path        text,    -- chat-media/trips/<trip id>/... or chat-media/dm/<chat id>/...
  media_kind        text check (media_kind in ('image', 'video')),
  media_seconds     smallint check (media_seconds between 1 and 120),  -- videos up to 2 minutes
  created_at        timestamptz not null default now(),
  check (num_nonnulls(trip_id, direct_chat_id) = 1),
  check (body is not null or media_path is not null),
  check ((media_path is null) = (media_kind is null))
);
create index messages_trip_idx on public.messages (trip_id, created_at) where trip_id is not null;
create index messages_direct_idx on public.messages (direct_chat_id, created_at) where direct_chat_id is not null;

-- A17. Group planning tools
create table public.polls (
  id              uuid primary key default gen_random_uuid(),
  trip_id         uuid not null references public.trips (id) on delete cascade,
  created_by      uuid not null references public.profiles (id) on delete cascade,
  question        text not null check (char_length(question) between 3 and 200),
  allow_multiple  boolean not null default false,
  closes_at       timestamptz,
  created_at      timestamptz not null default now()
);
create table public.poll_options (
  id       uuid primary key default gen_random_uuid(),
  poll_id  uuid not null references public.polls (id) on delete cascade,
  label    text not null check (char_length(label) between 1 and 120)
);
create table public.poll_votes (
  poll_id    uuid not null references public.polls (id) on delete cascade,
  option_id  uuid not null references public.poll_options (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  voted_at   timestamptz not null default now(),
  primary key (option_id, user_id)
);

create table public.expenses (
  id           uuid primary key default gen_random_uuid(),
  trip_id      uuid not null references public.trips (id) on delete cascade,
  paid_by      uuid not null references public.profiles (id) on delete cascade,
  amount_inr   numeric(10, 2) not null check (amount_inr > 0),
  description  text not null check (char_length(description) between 1 and 200),
  created_by   uuid not null references public.profiles (id) on delete cascade,
  created_at   timestamptz not null default now()
);
create table public.expense_shares (
  expense_id  uuid not null references public.expenses (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  share_inr   numeric(10, 2) not null check (share_inr >= 0),
  primary key (expense_id, user_id)
);

create table public.checklist_items (
  id           uuid primary key default gen_random_uuid(),
  trip_id      uuid not null references public.trips (id) on delete cascade,
  label        text not null check (char_length(label) between 1 and 120),
  assigned_to  uuid references public.profiles (id) on delete set null,
  is_done      boolean not null default false,
  created_by   uuid not null references public.profiles (id) on delete cascade,
  created_at   timestamptz not null default now()
);

create table public.pinned_docs (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references public.trips (id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 120),
  file_path   text,   -- chat-media/trips/<trip id>/...
  link_url    text check (link_url ~ '^https://'),
  pinned_by   uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  check (file_path is not null or link_url is not null)
);

-- A18. Posts with photos and videos (feed, profile gallery, trip gallery)
create table public.posts (
  id          uuid primary key default gen_random_uuid(),
  author_id   uuid not null references public.profiles (id) on delete cascade,
  trip_id     uuid references public.trips (id) on delete set null,  -- shows in that trip's gallery
  caption     text check (char_length(caption) <= 2200),
  created_at  timestamptz not null default now()
);
create index posts_author_idx on public.posts (author_id, created_at desc);
create index posts_trip_idx on public.posts (trip_id) where trip_id is not null;

create table public.post_media (
  id        uuid primary key default gen_random_uuid(),
  post_id   uuid not null references public.posts (id) on delete cascade,
  path      text not null,   -- post-media/<user id>/<post id>/...
  kind      text not null check (kind in ('image', 'video')),
  seconds   smallint check (seconds between 1 and 120),   -- videos up to 2 minutes
  position  smallint not null default 1 check (position between 1 and 10),
  check (kind = 'image' or seconds is not null)
);

-- A19. Reviews between co-travellers after a completed trip (used for levels)
create table public.reviews (
  id           uuid primary key default gen_random_uuid(),
  trip_id      uuid not null references public.trips (id) on delete cascade,
  reviewer_id  uuid not null references public.profiles (id) on delete cascade,
  reviewee_id  uuid not null references public.profiles (id) on delete cascade,
  rating       smallint not null check (rating between 1 and 5),
  comment      text check (char_length(comment) <= 1000),
  created_at   timestamptz not null default now(),
  check (reviewer_id <> reviewee_id),
  unique (trip_id, reviewer_id, reviewee_id)
);
create index reviews_reviewee_idx on public.reviews (reviewee_id);

-- A20. Badges
create table public.badges (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,          -- e.g. 'chikmagalur', 'verified-rider'
  name        text not null,
  kind        text not null check (kind in ('location', 'rider', 'host', 'special')),
  place_name  text,
  landmark    text,                          -- e.g. 'Mullayanagiri peak'
  image_path  text,
  latitude    double precision,
  longitude   double precision,
  radius_km   double precision check (radius_km > 0),
  is_active   boolean not null default true,
  check (kind <> 'location' or (latitude is not null and longitude is not null and radius_km is not null))
);

create table public.user_badges (
  user_id      uuid not null references public.profiles (id) on delete cascade,
  badge_id     uuid not null references public.badges (id) on delete cascade,
  trip_id      uuid references public.trips (id) on delete set null,
  method       text not null check (method in ('gps', 'photo', 'staff')),
  is_featured  boolean not null default false,   -- up to 3 shown on the profile
  earned_at    timestamptz not null default now(),
  primary key (user_id, badge_id)
);

-- Photo proof when the GPS check fails; the founder reviews it
create table public.badge_claims (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  badge_id     uuid not null references public.badges (id) on delete cascade,
  trip_id      uuid not null references public.trips (id) on delete cascade,
  photo_path   text not null,     -- post-media/<user id>/claims/...
  status       text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by  uuid references auth.users (id) on delete set null,
  reviewed_at  timestamptz,
  created_at   timestamptz not null default now()
);
create unique index badge_claims_one_pending
  on public.badge_claims (user_id, badge_id) where status = 'pending';

-- A21. Bike showcase
create table public.rider_cards (
  user_id          uuid primary key references public.profiles (id) on delete cascade,
  bike_name        text not null check (char_length(bike_name) between 1 and 60),
  bike_model       text check (char_length(bike_model) <= 80),
  riding_style     text check (char_length(riding_style) <= 120),
  mods             text check (char_length(mods) <= 1000),
  photo_paths      text[] not null default '{}',   -- profile-media/<user id>/rider/...
  total_km         integer not null default 0 check (total_km >= 0),
  papers_verified  boolean not null default false,  -- set only by Sanchari
  papers_path      text,   -- host-verification/<user id>/rider/...  delete after check
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create table public.rider_card_likes (
  rider_id    uuid not null references public.rider_cards (user_id) on delete cascade,
  liker_id    uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (rider_id, liker_id),
  check (rider_id <> liker_id)
);

-- A22. SOS ("Alert my people")
create table public.sos_alerts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles (id) on delete cascade,
  trip_id          uuid references public.trips (id) on delete set null,
  latitude         double precision,
  longitude        double precision,
  status           text not null default 'active'
                   check (status in ('active', 'acknowledged', 'resolved', 'cancelled')),
  created_at       timestamptz not null default now(),
  acknowledged_by  uuid references auth.users (id) on delete set null,
  acknowledged_at  timestamptz,
  escalated_at     timestamptz,   -- backup person alerted after 10 minutes
  closed_at        timestamptz
);
create index sos_alerts_open_idx on public.sos_alerts (status, created_at);

create table public.sos_alert_log (
  id          bigint generated always as identity primary key,
  alert_id    uuid not null references public.sos_alerts (id) on delete cascade,
  actor_id    uuid references auth.users (id) on delete set null,
  action      text not null check (action in
                ('raised', 'cancelled', 'acknowledged', 'escalated', 'called_traveller',
                 'called_contact', 'note', 'resolved')),
  note        text check (char_length(note) <= 2000),
  created_at  timestamptz not null default now()
);

-- A23. Reports and moderation
create table public.reports (
  id                uuid primary key default gen_random_uuid(),
  reporter_id       uuid references public.profiles (id) on delete set null,
  reported_user_id  uuid references public.profiles (id) on delete set null,
  trip_id           uuid references public.trips (id) on delete set null,
  message_id        bigint references public.messages (id) on delete set null,
  post_id           uuid references public.posts (id) on delete set null,
  reason            text not null check (reason in
                      ('harassment', 'safety_concern', 'fake_profile', 'spam_or_scam',
                       'inappropriate_content', 'no_refund', 'underage', 'other')),
  details           text check (char_length(details) <= 2000),
  status            text not null default 'open'
                      check (status in ('open', 'in_review', 'actioned', 'dismissed')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (reporter_id is distinct from reported_user_id),
  check (num_nonnulls(reported_user_id, trip_id, message_id, post_id) >= 1)
);
create index reports_status_idx on public.reports (status, created_at);
create index reports_user_idx on public.reports (reported_user_id);

create table public.report_actions (
  id            uuid primary key default gen_random_uuid(),
  report_id     uuid not null references public.reports (id) on delete cascade,
  moderator_id  uuid references auth.users (id) on delete set null,
  action        text not null check (action in
                  ('note', 'warned_user', 'removed_content', 'suspended_user',
                   'restored_user', 'removed_host_rights', 'dismissed')),
  notes         text check (char_length(notes) <= 2000),
  created_at    timestamptz not null default now()
);

-- Turn on RLS for every table above.
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- =============================================================================
-- B. HELPER FUNCTIONS (private schema; used inside the privacy rules)
-- They run with owner rights so the rules can check things a user may not
-- read directly (for example, who blocked whom).
-- =============================================================================

create or replace function private.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = auth.uid());
$$;

create or replace function private.is_blocked_between(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocks
                 where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a));
$$;

create or replace function private.is_active_user(uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = uid and account_status = 'active');
$$;

-- Can the signed-in user see this person's card at all?
create or replace function private.can_see_user(target uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and (
    target = auth.uid()
    or (private.is_active_user(target) and not private.is_blocked_between(auth.uid(), target)));
$$;

create or replace function private.is_connected(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.connections
                 where user_a = least(a, b) and user_b = greatest(a, b));
$$;

-- Host or approved member of a trip
create or replace function private.is_trip_member(p_trip uuid, uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.trips where id = p_trip and host_id = uid)
      or exists (select 1 from public.trip_members
                 where trip_id = p_trip and user_id = uid and status = 'approved');
$$;

-- Two people travelling together on the same (not cancelled) trip
create or replace function private.share_a_trip(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.trips t
    where t.status <> 'cancelled'
      and private.is_trip_member(t.id, a) and private.is_trip_member(t.id, b));
$$;

-- Can the signed-in user see this person's locked details (bio, gallery, ...)?
create or replace function private.can_view_details(target uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select target = auth.uid()
      or private.is_staff()
      or (private.can_see_user(target) and (
            exists (select 1 from public.profiles where id = target and is_public)
            or private.is_connected(auth.uid(), target)
            or private.share_a_trip(auth.uid(), target)));
$$;

create or replace function private.age_of(uid uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select extract(year from age(current_date, birth_date))::integer
  from public.profile_private where user_id = uid;
$$;

-- Ready to ask to join a trip: photo, bio, travel style tags, verified phone (spec Q8)
create or replace function private.profile_complete(uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p join public.profile_details d on d.user_id = p.id
    where p.id = uid and p.phone_verified and p.avatar_path is not null
      and coalesce(char_length(d.bio), 0) > 0 and cardinality(d.travel_styles) > 0);
$$;

create or replace function private.trips_completed(uid uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.trips t
  where t.status = 'completed'
    and (t.host_id = uid or exists (select 1 from public.trip_members m
                                    where m.trip_id = t.id and m.user_id = uid and m.status = 'approved'));
$$;

create or replace function private.positive_reviews(uid uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.reviews where reviewee_id = uid and rating >= 4;
$$;

create or replace function private.can_view_post(p_post uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.posts p
    where p.id = p_post and (
      p.author_id = auth.uid()
      or private.is_staff()
      or (private.can_see_user(p.author_id) and (
            exists (select 1 from public.profiles where id = p.author_id and is_public)
            or private.is_connected(auth.uid(), p.author_id)
            or (p.trip_id is not null and private.is_trip_member(p.trip_id, auth.uid()))))));
$$;

create or replace function private.in_direct_chat(p_chat uuid, uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.direct_chats where id = p_chat and uid in (user_a, user_b));
$$;

-- Can this person apply (or reapply) to host? Follows the R1-R7 reapply rules.
create or replace function private.can_apply_host(uid uuid)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare last_code text;
begin
  if exists (select 1 from public.profiles where id = uid and (is_host or account_status <> 'active')) then
    return false;
  end if;
  select rejection_code into last_code from public.host_applications
   where user_id = uid order by created_at desc limit 1;
  if last_code = 'R7' then return false; end if;                       -- founder decides
  if last_code = 'R3' and coalesce(private.age_of(uid), 0) < 18 then return false; end if;
  if last_code = 'R4' and private.trips_completed(uid) < 2 then return false; end if;
  if last_code = 'R6' and exists (select 1 from public.reports
       where reported_user_id = uid and status in ('open', 'in_review')) then return false; end if;
  return true;
end $$;

-- Has this person ever asked to join this trip (any status)?
create or replace function private.has_join_row(p_trip uuid, uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.trip_members where trip_id = p_trip and user_id = uid);
$$;

-- Has someone in this conversation reported a message in it?
create or replace function private.conversation_reported(p_trip uuid, p_chat uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.reports r join public.messages m on m.id = r.message_id
                 where (p_trip is not null and m.trip_id = p_trip)
                    or (p_chat is not null and m.direct_chat_id = p_chat));
$$;

create or replace function private.phone_confirmed(uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users where id = uid and phone_confirmed_at is not null);
$$;

-- Safe "nth folder of a storage path as a uuid"
create or replace function private.path_uuid(object_name text, n integer)
returns uuid language plpgsql immutable set search_path = '' as $$
begin
  return split_part(object_name, '/', n)::uuid;
exception when others then
  return null;
end $$;

-- =============================================================================
-- C. TRIGGERS (rules the database enforces by itself)
-- =============================================================================

create or replace function private.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

create trigger profiles_touch before update on public.profiles for each row execute function private.touch_updated_at();
create trigger profile_details_touch before update on public.profile_details for each row execute function private.touch_updated_at();
create trigger profile_private_touch before update on public.profile_private for each row execute function private.touch_updated_at();
create trigger host_applications_touch before update on public.host_applications for each row execute function private.touch_updated_at();
create trigger trips_touch before update on public.trips for each row execute function private.touch_updated_at();
create trigger rider_cards_touch before update on public.rider_cards for each row execute function private.touch_updated_at();
create trigger reports_touch before update on public.reports for each row execute function private.touch_updated_at();

-- C1. Users can't verify themselves, make themselves hosts, or lift a suspension.
create or replace function private.protect_profile()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if tg_op = 'INSERT' then
    new.phone_verified := private.phone_confirmed(new.id);
    new.id_verified := false; new.is_host := false; new.host_kind := null;
    new.account_status := 'active';
  elsif new.phone_verified is distinct from old.phone_verified
     or new.id_verified is distinct from old.id_verified
     or new.is_host is distinct from old.is_host
     or new.host_kind is distinct from old.host_kind then
    raise exception 'verification and host status can only be changed by Sanchari';
  elsif new.account_status is distinct from old.account_status
    and not (old.account_status in ('active', 'deactivated') and new.account_status in ('active', 'deactivated')) then
    raise exception 'account suspension can only be changed by Sanchari';
  end if;
  return new;
end $$;
create trigger profiles_protect before insert or update on public.profiles
  for each row execute function private.protect_profile();

-- C2. Keep phone_verified in step with Supabase Auth's phone OTP confirmation.
create or replace function private.sync_phone_verified()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set phone_verified = (new.phone_confirmed_at is not null) where id = new.id;
  return new;
end $$;
create trigger auth_users_phone_verified after update of phone_confirmed_at on auth.users
  for each row execute function private.sync_phone_verified();

-- C3. Minimum age 18 (founder still to confirm 18 or 21).
create or replace function private.check_min_age()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.birth_date > (current_date - interval '18 years') then
    raise exception 'Sanchari members must be 18 or older';
  end if;
  return new;
end $$;
create trigger profile_private_min_age before insert or update of birth_date on public.profile_private
  for each row execute function private.check_min_age();

-- C4. At most 3 emergency contacts.
create or replace function private.limit_emergency_contacts()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.emergency_contacts where user_id = new.user_id) >= 3 then
    raise exception 'you can save up to 3 emergency contacts';
  end if;
  return new;
end $$;
create trigger emergency_contacts_limit before insert on public.emergency_contacts
  for each row execute function private.limit_emergency_contacts();

-- C5. Sanchari requests: 15 per day (India time), no duplicates, not to existing Sanchaaris.
create or replace function private.check_request()
returns trigger language plpgsql security definer set search_path = '' as $$
declare sent_today integer;
begin
  new.status := 'pending'; new.responded_at := null;
  select count(*) into sent_today from public.sanchari_requests
   where from_user = new.from_user
     and created_at >= (date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata');
  if sent_today >= 15 then
    raise exception 'daily request limit reached: you can send more requests tomorrow';
  end if;
  if private.is_connected(new.from_user, new.to_user) then
    raise exception 'you are already Sanchaaris';
  end if;
  -- If they already asked you, sending one back simply connects you both.
  if exists (select 1 from public.sanchari_requests
             where from_user = new.to_user and to_user = new.from_user and status = 'pending') then
    update public.sanchari_requests set status = 'accepted', responded_at = now()
     where from_user = new.to_user and to_user = new.from_user and status = 'pending';
    insert into public.connections (user_a, user_b)
    values (least(new.from_user, new.to_user), greatest(new.from_user, new.to_user))
    on conflict do nothing;
    new.status := 'accepted';
    new.responded_at := now();
  end if;
  return new;
end $$;
create trigger sanchari_requests_check before insert on public.sanchari_requests
  for each row execute function private.check_request();

-- C6. Blocking removes the connection and cancels pending requests both ways.
create or replace function private.after_block()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.connections
   where user_a = least(new.blocker_id, new.blocked_id) and user_b = greatest(new.blocker_id, new.blocked_id);
  update public.sanchari_requests set status = 'withdrawn', responded_at = now()
   where status = 'pending'
     and ((from_user = new.blocker_id and to_user = new.blocked_id)
       or (from_user = new.blocked_id and to_user = new.blocker_id));
  return new;
end $$;
create trigger blocks_after_insert after insert on public.blocks
  for each row execute function private.after_block();

-- C7. Host applications: applicants can't decide their own application.
create or replace function private.protect_host_application()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if tg_op = 'INSERT' then
    new.status := 'submitted'; new.rejection_code := null; new.decided_by := null; new.decided_at := null;
  elsif new.status is distinct from old.status or new.rejection_code is distinct from old.rejection_code
     or new.decided_by is distinct from old.decided_by or new.decided_at is distinct from old.decided_at
     or new.user_id is distinct from old.user_id then
    raise exception 'only Sanchari can decide an application';
  end if;
  return new;
end $$;
create trigger host_applications_protect before insert or update on public.host_applications
  for each row execute function private.protect_host_application();

-- C8. A host who cancels 2 trips in a row loses posting rights (spec section 5).
create or replace function private.after_trip_cancel()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    if (select count(*) filter (where status = 'cancelled') = 2
        from (select status from public.trips
              where host_id = new.host_id and status in ('cancelled', 'completed')
              order by start_date desc, updated_at desc limit 2) last_two) then
      update public.profiles set is_host = false where id = new.host_id;
    end if;
  end if;
  return new;
end $$;
create trigger trips_after_cancel after update of status on public.trips
  for each row execute function private.after_trip_cancel();

-- C9. Two confirmed safety reports also remove hosting rights.
create or replace function private.after_report_actioned()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'actioned' and old.status <> 'actioned' and new.reported_user_id is not null
     and (select count(*) from public.reports
          where reported_user_id = new.reported_user_id and status = 'actioned'
            and reason in ('harassment', 'safety_concern')) >= 2 then
    update public.profiles set is_host = false where id = new.reported_user_id;
  end if;
  return new;
end $$;
create trigger reports_after_actioned after update of status on public.reports
  for each row execute function private.after_report_actioned();

-- C10. Badges: users may only change which (up to 3) are featured.
create or replace function private.protect_user_badge()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') and (
       new.user_id is distinct from old.user_id or new.badge_id is distinct from old.badge_id
       or new.method is distinct from old.method or new.trip_id is distinct from old.trip_id
       or new.earned_at is distinct from old.earned_at) then
    raise exception 'badges are awarded by Sanchari';
  end if;
  if new.is_featured and (select count(*) from public.user_badges
                          where user_id = new.user_id and is_featured
                            and badge_id <> new.badge_id) >= 3 then
    raise exception 'you can show up to 3 badges on your profile';
  end if;
  return new;
end $$;
create trigger user_badges_protect before update on public.user_badges
  for each row execute function private.protect_user_badge();

-- C11. Rider cards: "papers verified" is set only by Sanchari.
create or replace function private.protect_rider_card()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then new.papers_verified := false;
    elsif new.papers_verified is distinct from old.papers_verified then
      raise exception 'rider verification is done by Sanchari';
    end if;
  end if;
  return new;
end $$;
create trigger rider_cards_protect before insert or update on public.rider_cards
  for each row execute function private.protect_rider_card();

-- C12. Single-choice polls allow one vote per person.
create or replace function private.check_poll_vote()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.poll_options where id = new.option_id and poll_id = new.poll_id) then
    raise exception 'that option is not part of this poll';
  end if;
  if exists (select 1 from public.polls where id = new.poll_id and closes_at is not null and closes_at < now()) then
    raise exception 'this poll is closed';
  end if;
  if not (select allow_multiple from public.polls where id = new.poll_id)
     and exists (select 1 from public.poll_votes where poll_id = new.poll_id and user_id = new.user_id) then
    raise exception 'you have already voted in this poll';
  end if;
  return new;
end $$;
create trigger poll_votes_check before insert on public.poll_votes
  for each row execute function private.check_poll_vote();

-- =============================================================================
-- D. PRIVACY RULES (who can see and change what)
-- =============================================================================

-- STAFF: nobody reads the staff list through the app.

-- PROFILES (the card)
create policy "Cards of visible members" on public.profiles for select to authenticated
  using (private.can_see_user(id) or private.is_staff());
create policy "Visitors see host cards" on public.profiles for select to anon
  using (is_host and account_status = 'active');
create policy "Create your own profile" on public.profiles for insert to authenticated
  with check (id = auth.uid());
create policy "Edit your own profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- PROFILE DETAILS and PROMPTS (locked)
create policy "Locked details" on public.profile_details for select to authenticated
  using (private.can_view_details(user_id));
create policy "Add your details" on public.profile_details for insert to authenticated
  with check (user_id = auth.uid());
create policy "Edit your details" on public.profile_details for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Locked prompts" on public.profile_prompts for select to authenticated
  using (private.can_view_details(user_id));
create policy "Add your prompts" on public.profile_prompts for insert to authenticated
  with check (user_id = auth.uid());
create policy "Edit your prompts" on public.profile_prompts for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Delete your prompts" on public.profile_prompts for delete to authenticated
  using (user_id = auth.uid());

-- PROFILE PRIVATE, PUSH TOKENS: owner only
create policy "Owner only" on public.profile_private for select to authenticated using (user_id = auth.uid());
create policy "Owner adds" on public.profile_private for insert to authenticated with check (user_id = auth.uid());
create policy "Owner edits" on public.profile_private for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Owner only" on public.push_tokens for select to authenticated using (user_id = auth.uid());
create policy "Owner adds" on public.push_tokens for insert to authenticated with check (user_id = auth.uid());
create policy "Owner removes" on public.push_tokens for delete to authenticated using (user_id = auth.uid());

-- EMERGENCY CONTACTS: owner; staff only while that person has an open SOS
create policy "Owner, or staff during an SOS" on public.emergency_contacts for select to authenticated
  using (user_id = auth.uid()
         or (private.is_staff() and exists (select 1 from public.sos_alerts a
                                            where a.user_id = emergency_contacts.user_id
                                              and a.status in ('active', 'acknowledged'))));
create policy "Owner adds" on public.emergency_contacts for insert to authenticated with check (user_id = auth.uid());
create policy "Owner edits" on public.emergency_contacts for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Owner removes" on public.emergency_contacts for delete to authenticated using (user_id = auth.uid());

-- BLOCKS: you see only your own blocks; the other person is never told
create policy "Your blocks" on public.blocks for select to authenticated using (blocker_id = auth.uid());
create policy "Block someone" on public.blocks for insert to authenticated with check (blocker_id = auth.uid());
create policy "Unblock" on public.blocks for delete to authenticated using (blocker_id = auth.uid());

-- SANCHARI REQUESTS
-- Sender sees pending/accepted only (a decline looks like nothing happened).
-- Receiver sees pending requests from people they can see.
create policy "Your requests" on public.sanchari_requests for select to authenticated
  using ((from_user = auth.uid() and status in ('pending', 'accepted'))
         or (to_user = auth.uid() and status = 'pending' and private.can_see_user(from_user)));
create policy "Send a request" on public.sanchari_requests for insert to authenticated
  with check (from_user = auth.uid() and status in ('pending', 'accepted')  -- trigger sets it
              and private.is_active_user(auth.uid())
              and exists (select 1 from public.profiles where id = auth.uid() and phone_verified)
              and private.can_see_user(to_user));

-- CONNECTIONS: only the two people; either can remove silently
create policy "Your Sanchaaris" on public.connections for select to authenticated
  using (auth.uid() in (user_a, user_b));
create policy "Remove a Sanchaari" on public.connections for delete to authenticated
  using (auth.uid() in (user_a, user_b));

-- HOST APPLICATIONS: applicant and staff only (ID, selfie and referees are sensitive)
create policy "Your applications, staff see all" on public.host_applications for select to authenticated
  using (user_id = auth.uid() or private.is_staff());
create policy "Apply to host" on public.host_applications for insert to authenticated
  with check (user_id = auth.uid() and private.can_apply_host(auth.uid()));
create policy "Edit while under review" on public.host_applications for update to authenticated
  using (user_id = auth.uid() and status = 'submitted') with check (user_id = auth.uid());

-- TRIPS
create policy "Trips you can see" on public.trips for select to authenticated
  using (host_id = auth.uid()
         or private.is_staff()
         or private.is_trip_member(id, auth.uid())
         or private.has_join_row(id, auth.uid())
         or (status in ('open', 'full', 'completed') and private.can_see_user(host_id)));
create policy "Visitors browse open trips" on public.trips for select to anon
  using (status in ('open', 'full'));
create policy "Approved hosts post trips" on public.trips for insert to authenticated
  with check (host_id = auth.uid() and private.is_active_user(auth.uid())
              and exists (select 1 from public.profiles where id = auth.uid() and is_host));
create policy "Hosts edit their trips" on public.trips for update to authenticated
  using (host_id = auth.uid()) with check (host_id = auth.uid());
create policy "Hosts delete draft trips" on public.trips for delete to authenticated
  using (host_id = auth.uid() and status = 'draft');

-- ITINERARY: whoever can see the trip; host edits
create policy "Itinerary of visible trips" on public.trip_itinerary_days for select to authenticated, anon
  using (exists (select 1 from public.trips t where t.id = trip_id));
create policy "Host adds itinerary" on public.trip_itinerary_days for insert to authenticated
  with check (exists (select 1 from public.trips t where t.id = trip_id and t.host_id = auth.uid()));
create policy "Host edits itinerary" on public.trip_itinerary_days for update to authenticated
  using (exists (select 1 from public.trips t where t.id = trip_id and t.host_id = auth.uid()));
create policy "Host removes itinerary" on public.trip_itinerary_days for delete to authenticated
  using (exists (select 1 from public.trips t where t.id = trip_id and t.host_id = auth.uid()));

-- TRIP MEMBERS: written only through the join/approve/leave actions in part E.
-- You see your own requests; the host sees all; signed-in members can see
-- who's going (approved members only).
create policy "Who's going" on public.trip_members for select to authenticated
  using (user_id = auth.uid()
         or private.is_staff()
         or exists (select 1 from public.trips t where t.id = trip_id and t.host_id = auth.uid())
         or (status = 'approved' and private.can_see_user(user_id)
             and exists (select 1 from public.trips t where t.id = trip_id)));

-- DIRECT CHATS: the two people
create policy "Your direct chats" on public.direct_chats for select to authenticated
  using (auth.uid() in (user_a, user_b));

-- MESSAGES
create policy "Read your chats; staff read reported chats" on public.messages for select to authenticated
  using ((trip_id is not null and private.is_trip_member(trip_id, auth.uid()))
         or (direct_chat_id is not null and private.in_direct_chat(direct_chat_id, auth.uid()))
         or (private.is_staff() and private.conversation_reported(trip_id, direct_chat_id)));
create policy "Send in your chats" on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and private.is_active_user(auth.uid()) and (
    (trip_id is not null and private.is_trip_member(trip_id, auth.uid())
       and exists (select 1 from public.trips t where t.id = trip_id and t.status <> 'cancelled'))
    or (direct_chat_id is not null and exists (
          select 1 from public.direct_chats c
          where c.id = direct_chat_id and auth.uid() in (c.user_a, c.user_b)
            and private.is_connected(c.user_a, c.user_b)
            and not private.is_blocked_between(c.user_a, c.user_b)))));

-- PLANNING TOOLS: trip host and approved members only
create policy "Members see polls" on public.polls for select to authenticated
  using (private.is_trip_member(trip_id, auth.uid()));
create policy "Members create polls" on public.polls for insert to authenticated
  with check (created_by = auth.uid() and private.is_trip_member(trip_id, auth.uid()));
create policy "Creator deletes poll" on public.polls for delete to authenticated
  using (created_by = auth.uid());

create policy "Members see options" on public.poll_options for select to authenticated
  using (exists (select 1 from public.polls p where p.id = poll_id));
create policy "Poll creator adds options" on public.poll_options for insert to authenticated
  with check (exists (select 1 from public.polls p where p.id = poll_id and p.created_by = auth.uid()));

create policy "Members see votes" on public.poll_votes for select to authenticated
  using (exists (select 1 from public.polls p where p.id = poll_id));
create policy "Members vote" on public.poll_votes for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.polls p where p.id = poll_id));
create policy "Take back your vote" on public.poll_votes for delete to authenticated
  using (user_id = auth.uid());

create policy "Members see expenses" on public.expenses for select to authenticated
  using (private.is_trip_member(trip_id, auth.uid()));
create policy "Members add expenses" on public.expenses for insert to authenticated
  with check (created_by = auth.uid() and private.is_trip_member(trip_id, auth.uid())
              and private.is_trip_member(trip_id, paid_by));
create policy "Creator deletes expense" on public.expenses for delete to authenticated
  using (created_by = auth.uid());

create policy "Members see shares" on public.expense_shares for select to authenticated
  using (exists (select 1 from public.expenses e where e.id = expense_id));
create policy "Expense creator splits it" on public.expense_shares for insert to authenticated
  with check (exists (select 1 from public.expenses e
                      where e.id = expense_id and e.created_by = auth.uid()
                        and private.is_trip_member(e.trip_id, user_id)));
create policy "Expense creator edits split" on public.expense_shares for delete to authenticated
  using (exists (select 1 from public.expenses e where e.id = expense_id and e.created_by = auth.uid()));

create policy "Members see checklist" on public.checklist_items for select to authenticated
  using (private.is_trip_member(trip_id, auth.uid()));
create policy "Members add items" on public.checklist_items for insert to authenticated
  with check (created_by = auth.uid() and private.is_trip_member(trip_id, auth.uid()));
create policy "Members tick items" on public.checklist_items for update to authenticated
  using (private.is_trip_member(trip_id, auth.uid()))
  with check (private.is_trip_member(trip_id, auth.uid()));
create policy "Creator or host removes items" on public.checklist_items for delete to authenticated
  using (created_by = auth.uid()
         or exists (select 1 from public.trips t where t.id = trip_id and t.host_id = auth.uid()));

create policy "Members see pinned docs" on public.pinned_docs for select to authenticated
  using (private.is_trip_member(trip_id, auth.uid()));
create policy "Members pin docs" on public.pinned_docs for insert to authenticated
  with check (pinned_by = auth.uid() and private.is_trip_member(trip_id, auth.uid()));
create policy "Pinner or host unpins" on public.pinned_docs for delete to authenticated
  using (pinned_by = auth.uid()
         or exists (select 1 from public.trips t where t.id = trip_id and t.host_id = auth.uid()));

-- POSTS: your Sanchaaris (or everyone if your profile is public); co-travellers
-- see posts tagged to their trip.
create policy "Posts you may see" on public.posts for select to authenticated
  using (private.can_view_post(id));
create policy "Post as yourself" on public.posts for insert to authenticated
  with check (author_id = auth.uid() and private.is_active_user(auth.uid())
              and (trip_id is null or private.is_trip_member(trip_id, auth.uid())));
create policy "Edit your posts" on public.posts for update to authenticated
  using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy "Delete your posts" on public.posts for delete to authenticated
  using (author_id = auth.uid());

create policy "Media of posts you may see" on public.post_media for select to authenticated
  using (private.can_view_post(post_id));
create policy "Add media to your posts" on public.post_media for insert to authenticated
  with check (exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid()));
create policy "Remove media from your posts" on public.post_media for delete to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid()));

-- REVIEWS: only between people who travelled on the same completed trip
create policy "Reviews of visible members" on public.reviews for select to authenticated
  using (private.can_see_user(reviewee_id) and private.can_see_user(reviewer_id));
create policy "Review a co-traveller" on public.reviews for insert to authenticated
  with check (reviewer_id = auth.uid()
              and exists (select 1 from public.trips t where t.id = trip_id and t.status = 'completed')
              and private.is_trip_member(trip_id, auth.uid())
              and private.is_trip_member(trip_id, reviewee_id));

-- BADGES
create policy "Badge catalogue" on public.badges for select to authenticated, anon using (is_active);
create policy "Staff manage badges" on public.badges for all to authenticated
  using (private.is_staff()) with check (private.is_staff());

create policy "Badges of visible members" on public.user_badges for select to authenticated
  using (private.can_see_user(user_id));
create policy "Choose featured badges" on public.user_badges for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Your claims, staff see all" on public.badge_claims for select to authenticated
  using (user_id = auth.uid() or private.is_staff());
create policy "Claim with a photo" on public.badge_claims for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending'
              and private.is_trip_member(trip_id, auth.uid()));

-- RIDER CARDS: locked like profile details
create policy "Rider cards" on public.rider_cards for select to authenticated
  using (private.can_view_details(user_id));
create policy "Create your rider card" on public.rider_cards for insert to authenticated
  with check (user_id = auth.uid());
create policy "Edit your rider card" on public.rider_cards for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Delete your rider card" on public.rider_cards for delete to authenticated
  using (user_id = auth.uid());

create policy "Likes on visible cards" on public.rider_card_likes for select to authenticated
  using (private.can_view_details(rider_id));
create policy "Like a card" on public.rider_card_likes for insert to authenticated
  with check (liker_id = auth.uid() and private.can_view_details(rider_id));
create policy "Unlike" on public.rider_card_likes for delete to authenticated
  using (liker_id = auth.uid());

-- SOS: you, Sanchari staff, and your trip group (for that trip's alert)
create policy "Who sees an SOS" on public.sos_alerts for select to authenticated
  using (user_id = auth.uid() or private.is_staff()
         or (trip_id is not null and status in ('active', 'acknowledged')
             and private.is_trip_member(trip_id, auth.uid())));
create policy "Staff see the SOS log" on public.sos_alert_log for select to authenticated
  using (private.is_staff());
create policy "Staff write the SOS log" on public.sos_alert_log for insert to authenticated
  with check (private.is_staff() and actor_id = auth.uid());

-- REPORTS
create policy "Your reports, staff see all" on public.reports for select to authenticated
  using (reporter_id = auth.uid() or private.is_staff());
create policy "Report as yourself" on public.reports for insert to authenticated
  with check (reporter_id = auth.uid() and status = 'open'
              and (message_id is null or exists (select 1 from public.messages m where m.id = message_id))
              and (post_id is null or private.can_view_post(post_id)));
create policy "Staff update reports" on public.reports for update to authenticated
  using (private.is_staff()) with check (private.is_staff());

create policy "Staff read actions" on public.report_actions for select to authenticated
  using (private.is_staff());
create policy "Staff log actions" on public.report_actions for insert to authenticated
  with check (private.is_staff() and moderator_id = auth.uid());

-- =============================================================================
-- E. ACTIONS THE APP CALLS (Supabase RPC)
-- =============================================================================

-- Public numbers for a trip card: spots taken, and the men/women split as totals.
create or replace function public.trip_stats(p_trip_id uuid)
returns table (spots_taken integer, spots_left integer, women integer, men integer, others integer)
language sql stable security definer set search_path = '' as $$
  select count(m.user_id)::integer,
         greatest(t.group_size - count(m.user_id), 0)::integer,
         count(*) filter (where pp.gender = 'woman')::integer,
         count(*) filter (where pp.gender = 'man')::integer,
         count(*) filter (where m.user_id is not null and coalesce(pp.gender, 'x') not in ('woman', 'man'))::integer
  from public.trips t
  left join public.trip_members m on m.trip_id = t.id and m.status = 'approved'
  left join public.profile_private pp on pp.user_id = m.user_id
  where t.id = p_trip_id
    and (t.status in ('open', 'full', 'completed') or t.host_id = auth.uid()
         or private.is_trip_member(t.id, auth.uid()))
  group by t.group_size;
$$;

-- Numbers a stranger may see on a card: trips completed, level, age (if a trip needs it).
create or replace function public.member_stats(p_user_id uuid)
returns table (trips_completed integer, positive_reviews integer, level text)
language sql stable security definer set search_path = '' as $$
  select tc, pr,
         case when tc >= 10 and pr >= 25 then 'Legend'
              when tc >= 5 and pr >= 10 then 'Nomad'
              when tc >= 2 and pr >= 3 then 'Wanderer'
              else 'Explorer' end
  from (select private.trips_completed(p_user_id) tc, private.positive_reviews(p_user_id) pr) s
  where private.can_see_user(p_user_id);
$$;

-- Compatibility % with the top 3 reasons (spec section 3). Works on locked
-- details server-side, so a stranger only gets the score and short reasons.
create or replace function public.compatibility(p_other uuid)
returns table (score integer, reasons text[])
language plpgsql stable security definer set search_path = '' as $$
declare
  me public.profile_details; them public.profile_details;
  pts numeric := 0; r text[] := '{}'; w numeric[] := '{}';
  shared text[]; p numeric;
begin
  if p_other = auth.uid() or not private.can_see_user(p_other) then return; end if;
  select * into me from public.profile_details where user_id = auth.uid();
  select * into them from public.profile_details where user_id = p_other;
  if me is null or them is null then return; end if;

  -- travel style and pace: 30
  shared := array(select unnest(me.travel_styles) intersect select unnest(them.travel_styles));
  p := 20.0 * cardinality(shared) / greatest(least(cardinality(me.travel_styles), cardinality(them.travel_styles)), 1)
       + case when me.pace = them.pace then 10 else 0 end;
  pts := pts + p;
  if p > 0 then r := r || case when me.pace = them.pace then 'Same travel pace' else 'Similar travel style' end; w := w || p; end if;

  -- budget: 25
  if me.budget_min_inr is not null and them.budget_min_inr is not null
     and me.budget_min_inr <= coalesce(them.budget_max_inr, them.budget_min_inr)
     and them.budget_min_inr <= coalesce(me.budget_max_inr, me.budget_min_inr) then
    pts := pts + 25; r := r || 'Same budget'::text; w := w || 25::numeric;
  end if;

  -- interests: 20
  shared := array(select unnest(me.interests) intersect select unnest(them.interests));
  if cardinality(shared) > 0 then
    p := 20.0 * least(cardinality(shared), 3) / 3;
    pts := pts + p; r := r || ('Both love ' || shared[1]); w := w || p;
  end if;

  -- languages: 15
  shared := array(select unnest(me.languages) intersect select unnest(them.languages));
  if cardinality(shared) > 0 then
    pts := pts + 15; r := r || ('Both speak ' || shared[1]); w := w || 15::numeric;
  end if;

  -- past destinations: 10
  shared := array(select unnest(me.places_visited) intersect select unnest(them.places_visited));
  if cardinality(shared) > 0 then
    p := 10.0 * least(cardinality(shared), 2) / 2;
    pts := pts + p; r := r || ('Both have been to ' || shared[1]); w := w || p;
  end if;

  score := round(pts)::integer;
  reasons := array(select x.reason from unnest(r, w) as x(reason, weight) order by x.weight desc limit 3);
  return next;
end $$;

-- Age shown on a trip's member list or a profile (never the birth date).
create or replace function public.member_age(p_user_id uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select private.age_of(p_user_id) where private.can_view_details(p_user_id);
$$;

-- --- Sanchari requests ---------------------------------------------------------
create or replace function public.respond_to_request(p_request_id uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare req public.sanchari_requests;
begin
  select * into req from public.sanchari_requests
   where id = p_request_id and to_user = auth.uid() and status = 'pending';
  if not found then raise exception 'request not found'; end if;
  update public.sanchari_requests
     set status = case when p_accept then 'accepted' else 'declined' end, responded_at = now()
   where id = p_request_id;
  if p_accept and not private.is_blocked_between(req.from_user, req.to_user) then
    insert into public.connections (user_a, user_b)
    values (least(req.from_user, req.to_user), greatest(req.from_user, req.to_user))
    on conflict do nothing;
  end if;
end $$;

create or replace function public.withdraw_request(p_request_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.sanchari_requests set status = 'withdrawn', responded_at = now()
   where id = p_request_id and from_user = auth.uid() and status = 'pending';
$$;

-- Open (or reuse) the 1:1 chat with one of your Sanchaaris.
create or replace function public.open_direct_chat(p_other uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare chat_id uuid;
begin
  if not private.is_connected(auth.uid(), p_other) or private.is_blocked_between(auth.uid(), p_other) then
    raise exception 'you can only message your Sanchaaris';
  end if;
  insert into public.direct_chats (user_a, user_b)
  values (least(auth.uid(), p_other), greatest(auth.uid(), p_other))
  on conflict (user_a, user_b) do update set user_a = excluded.user_a
  returning id into chat_id;
  return chat_id;
end $$;

-- --- Joining trips -----------------------------------------------------------
create or replace function public.request_to_join_trip(p_trip_id uuid, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare t public.trips; my_age integer; current_status text;
begin
  select * into t from public.trips where id = p_trip_id;
  if not found or t.status <> 'open' or not private.can_see_user(t.host_id) then
    raise exception 'this trip is not open';
  end if;
  if t.host_id = auth.uid() then raise exception 'you are hosting this trip'; end if;
  if not private.is_active_user(auth.uid()) or not private.profile_complete(auth.uid()) then
    raise exception 'add a photo, bio, travel style and verified phone number first';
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

-- Host approves or declines a join request.
create or replace function public.decide_join_request(p_trip_id uuid, p_user_id uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare t public.trips; taken integer;
begin
  select * into t from public.trips where id = p_trip_id and host_id = auth.uid() for update;
  if not found then raise exception 'not your trip'; end if;
  if not exists (select 1 from public.trip_members
                 where trip_id = p_trip_id and user_id = p_user_id and status = 'requested') then
    raise exception 'no pending request from this person';
  end if;
  if p_approve then
    select count(*) into taken from public.trip_members where trip_id = p_trip_id and status = 'approved';
    if taken >= t.group_size then raise exception 'the trip is full'; end if;
  end if;
  update public.trip_members
     set status = case when p_approve then 'approved' else 'declined' end, decided_at = now()
   where trip_id = p_trip_id and user_id = p_user_id;
  if p_approve and taken + 1 >= t.group_size then
    update public.trips set status = 'full' where id = p_trip_id and status = 'open';
  end if;
end $$;

-- Host removes someone, or marks their UPI payment as received.
create or replace function public.remove_trip_member(p_trip_id uuid, p_user_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.trips where id = p_trip_id and host_id = auth.uid()) then
    raise exception 'not your trip';
  end if;
  update public.trip_members set status = 'removed', decided_at = now()
   where trip_id = p_trip_id and user_id = p_user_id and status in ('requested', 'approved');
  update public.trips set status = 'open' where id = p_trip_id and status = 'full';
end $$;

create or replace function public.confirm_member_payment(p_trip_id uuid, p_user_id uuid, p_paid boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.trips where id = p_trip_id and host_id = auth.uid()) then
    raise exception 'not your trip';
  end if;
  update public.trip_members set payment_confirmed_by_host = p_paid
   where trip_id = p_trip_id and user_id = p_user_id and status = 'approved';
end $$;

create or replace function public.leave_trip(p_trip_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.trip_members set status = 'left', decided_at = now()
   where trip_id = p_trip_id and user_id = auth.uid() and status in ('requested', 'approved');
  update public.trips set status = 'open' where id = p_trip_id and status = 'full';
end $$;

-- --- Badges ------------------------------------------------------------------
-- GPS check at the end of a trip. The location is checked and then thrown away.
create or replace function public.claim_location_badge(p_trip_id uuid, p_badge_id uuid,
                                                       p_latitude double precision, p_longitude double precision)
returns boolean language plpgsql security definer set search_path = '' as $$
declare b public.badges; t public.trips; km double precision;
begin
  select * into t from public.trips where id = p_trip_id;
  if not found or t.status = 'cancelled' or not private.is_trip_member(p_trip_id, auth.uid())
     or current_date not between t.start_date and t.end_date + 2 then
    raise exception 'you can claim this badge only during or just after the trip';
  end if;
  select * into b from public.badges where id = p_badge_id and kind = 'location' and is_active;
  if not found then raise exception 'badge not found'; end if;
  km := 6371 * 2 * asin(sqrt(power(sin(radians(p_latitude - b.latitude) / 2), 2)
        + cos(radians(b.latitude)) * cos(radians(p_latitude)) * power(sin(radians(p_longitude - b.longitude) / 2), 2)));
  if km > b.radius_km then return false; end if;   -- app then offers the photo fallback
  insert into public.user_badges (user_id, badge_id, trip_id, method)
  values (auth.uid(), p_badge_id, p_trip_id, 'gps') on conflict do nothing;
  return true;
end $$;

-- --- SOS ---------------------------------------------------------------------
create or replace function public.raise_sos(p_latitude double precision, p_longitude double precision,
                                            p_trip_id uuid default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare alert_id uuid;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  if p_trip_id is not null and not private.is_trip_member(p_trip_id, auth.uid()) then p_trip_id := null; end if;
  insert into public.sos_alerts (user_id, trip_id, latitude, longitude)
  values (auth.uid(), p_trip_id, p_latitude, p_longitude) returning id into alert_id;
  insert into public.sos_alert_log (alert_id, actor_id, action) values (alert_id, auth.uid(), 'raised');
  -- An Edge Function listening on sos_alerts sends the SMS, calls and push alerts.
  return alert_id;
end $$;

create or replace function public.update_sos_location(p_alert_id uuid, p_latitude double precision, p_longitude double precision)
returns void language sql security definer set search_path = '' as $$
  update public.sos_alerts set latitude = p_latitude, longitude = p_longitude
   where id = p_alert_id and user_id = auth.uid() and status in ('active', 'acknowledged');
$$;

create or replace function public.cancel_sos(p_alert_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.sos_alerts set status = 'cancelled', closed_at = now()
   where id = p_alert_id and user_id = auth.uid() and status in ('active', 'acknowledged');
  if found then
    insert into public.sos_alert_log (alert_id, actor_id, action) values (p_alert_id, auth.uid(), 'cancelled');
  end if;
end $$;

create or replace function public.staff_update_sos(p_alert_id uuid, p_status text, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_staff() then raise exception 'staff only'; end if;
  if p_status not in ('acknowledged', 'resolved') then raise exception 'status must be acknowledged or resolved'; end if;
  update public.sos_alerts
     set status = p_status,
         acknowledged_by = coalesce(acknowledged_by, auth.uid()),
         acknowledged_at = coalesce(acknowledged_at, now()),
         closed_at = case when p_status = 'resolved' then now() end
   where id = p_alert_id;
  insert into public.sos_alert_log (alert_id, actor_id, action, note) values (p_alert_id, auth.uid(), p_status, p_note);
end $$;

-- Run every minute by a scheduled job: alerts nobody acknowledged within 10
-- minutes are marked escalated so the backup person is alerted.
create or replace function private.escalate_unacknowledged_sos()
returns setof uuid language plpgsql security definer set search_path = '' as $$
begin
  return query
  with stale as (
    update public.sos_alerts set escalated_at = now()
     where status = 'active' and escalated_at is null and created_at < now() - interval '10 minutes'
    returning id)
  insert into public.sos_alert_log (alert_id, action) select id, 'escalated' from stale returning alert_id;
end $$;

-- --- Staff actions -----------------------------------------------------------
create or replace function public.decide_host_application(p_application_id uuid, p_approve boolean,
                                                           p_rejection_code text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare app public.host_applications;
begin
  if not private.is_staff() then raise exception 'staff only'; end if;
  select * into app from public.host_applications where id = p_application_id and status = 'submitted';
  if not found then raise exception 'no open application'; end if;
  if not p_approve and p_rejection_code not in ('R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7') then
    raise exception 'pick a rejection reason R1 to R7';
  end if;
  update public.host_applications
     set status = case when p_approve then 'approved' else 'rejected' end,
         rejection_code = case when p_approve then null else p_rejection_code end,
         decided_by = auth.uid(), decided_at = now()
   where id = p_application_id;
  if p_approve then
    update public.profiles set is_host = true, host_kind = app.host_kind, id_verified = true
     where id = app.user_id;
  end if;
  -- After deciding, delete the ID and selfie files through the Storage API.
end $$;

create or replace function public.review_badge_claim(p_claim_id uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare c public.badge_claims;
begin
  if not private.is_staff() then raise exception 'staff only'; end if;
  update public.badge_claims
     set status = case when p_approve then 'approved' else 'rejected' end,
         reviewed_by = auth.uid(), reviewed_at = now()
   where id = p_claim_id and status = 'pending' returning * into c;
  if not found then raise exception 'no pending claim'; end if;
  if p_approve then
    insert into public.user_badges (user_id, badge_id, trip_id, method)
    values (c.user_id, c.badge_id, c.trip_id, 'photo') on conflict do nothing;
  end if;
end $$;

create or replace function public.verify_rider(p_user_id uuid, p_verified boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_staff() then raise exception 'staff only'; end if;
  update public.rider_cards set papers_verified = p_verified where user_id = p_user_id;
  if p_verified then
    insert into public.user_badges (user_id, badge_id, method)
    select p_user_id, id, 'staff' from public.badges where slug = 'verified-rider'
    on conflict do nothing;
  end if;
end $$;

create or replace function public.moderate_set_account_status(p_user_id uuid, p_status text,
                                                              p_report_id uuid default null, p_notes text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_staff() then raise exception 'staff only'; end if;
  if p_status not in ('active', 'suspended') then raise exception 'status must be active or suspended'; end if;
  update public.profiles set account_status = p_status where id = p_user_id;
  if p_report_id is not null then
    insert into public.report_actions (report_id, moderator_id, action, notes)
    values (p_report_id, auth.uid(),
            case when p_status = 'suspended' then 'suspended_user' else 'restored_user' end, p_notes);
  end if;
end $$;

-- =============================================================================
-- F. PERMISSIONS
-- =============================================================================
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon;
revoke all on all functions in schema private from public, anon;

grant select, insert, update on public.profiles, public.profile_details, public.profile_private,
  public.host_applications, public.trips, public.reports to authenticated;
grant select, insert, update, delete on public.profile_prompts, public.emergency_contacts,
  public.checklist_items, public.posts, public.rider_cards, public.trip_itinerary_days,
  public.badges to authenticated;
grant select, insert, delete on public.push_tokens, public.blocks, public.polls, public.poll_votes,
  public.expenses, public.expense_shares, public.pinned_docs, public.post_media,
  public.rider_card_likes to authenticated;
grant delete on public.trips to authenticated;
grant select, insert on public.sanchari_requests, public.messages, public.poll_options, public.reviews,
  public.badge_claims, public.sos_alert_log, public.report_actions to authenticated;
grant select, delete on public.connections to authenticated;
grant select, update on public.user_badges to authenticated;
grant select on public.trip_members, public.direct_chats, public.sos_alerts to authenticated;

-- Signed-out visitors: landing page only
grant select on public.trips, public.trip_itinerary_days, public.badges, public.profiles to anon;
grant execute on function public.trip_stats(uuid) to anon;

grant execute on all functions in schema public to authenticated;
grant execute on all functions in schema private to authenticated;
grant execute on function private.path_uuid(text, integer) to anon;
revoke execute on function private.escalate_unacknowledged_sos() from authenticated;

-- =============================================================================
-- G. LIVE UPDATES (Supabase Realtime; privacy rules still apply)
-- =============================================================================
alter publication supabase_realtime add table public.messages, public.sanchari_requests,
  public.trip_members, public.sos_alerts, public.poll_votes, public.checklist_items;

-- =============================================================================
-- H. FILE STORAGE
--   avatars/<user id>/...                 card photo: visible members (+ visitors for hosts)
--   profile-media/<user id>/...           rider photos etc.: same as locked details
--   post-media/<user id>/<post id>/...    post photos/videos: same as the post
--   post-media/<user id>/claims/...       badge proof photos: owner + staff
--   chat-media/trips/<trip id>/...        group chat files, pinned docs: trip members
--   chat-media/dm/<chat id>/...           1:1 chat files: the two people
--   trip-media/<trip id>/...              trip page photos: public (landing page)
--   host-verification/<user id>/...       ID, selfie, bike papers: owner + staff
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars', 'avatars', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('profile-media', 'profile-media', false, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('post-media', 'post-media', false, 104857600, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime']),
  ('chat-media', 'chat-media', false, 104857600, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'application/pdf']),
  ('trip-media', 'trip-media', true, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('host-verification', 'host-verification', false, 10485760, array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do nothing;

-- Owner-folder buckets: you upload, replace and delete only inside your own folder.
create policy "Upload to your folder" on storage.objects for insert to authenticated
  with check (bucket_id in ('avatars', 'profile-media', 'post-media', 'host-verification')
              and private.path_uuid(name, 1) = auth.uid());
create policy "Replace in your folder" on storage.objects for update to authenticated
  using (bucket_id in ('avatars', 'profile-media', 'post-media', 'host-verification')
         and private.path_uuid(name, 1) = auth.uid());
create policy "Delete in your folder" on storage.objects for delete to authenticated
  using (bucket_id in ('avatars', 'profile-media', 'post-media', 'host-verification')
         and (private.path_uuid(name, 1) = auth.uid()
              or (bucket_id = 'host-verification' and private.is_staff())));

create policy "View avatars" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (private.can_see_user(private.path_uuid(name, 1)) or private.is_staff()));
create policy "Visitors view host avatars" on storage.objects for select to anon
  using (bucket_id = 'avatars' and exists (select 1 from public.profiles p
         where p.id = private.path_uuid(name, 1) and p.is_host and p.account_status = 'active'));
create policy "View locked profile media" on storage.objects for select to authenticated
  using (bucket_id = 'profile-media' and private.can_view_details(private.path_uuid(name, 1)));
create policy "View post media" on storage.objects for select to authenticated
  using (bucket_id = 'post-media' and (
           private.path_uuid(name, 1) = auth.uid()
           or private.is_staff()
           or private.can_view_post(private.path_uuid(name, 2))));
create policy "View verification files" on storage.objects for select to authenticated
  using (bucket_id = 'host-verification' and (private.path_uuid(name, 1) = auth.uid() or private.is_staff()));

-- Chat files: members of that trip, or the two people in that direct chat.
create policy "Chat files: upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'chat-media' and (
    (split_part(name, '/', 1) = 'trips' and private.is_trip_member(private.path_uuid(name, 2), auth.uid()))
    or (split_part(name, '/', 1) = 'dm' and private.in_direct_chat(private.path_uuid(name, 2), auth.uid()))));
create policy "Chat files: view" on storage.objects for select to authenticated
  using (bucket_id = 'chat-media' and (
    (split_part(name, '/', 1) = 'trips' and private.is_trip_member(private.path_uuid(name, 2), auth.uid()))
    or (split_part(name, '/', 1) = 'dm' and private.in_direct_chat(private.path_uuid(name, 2), auth.uid()))
    or private.is_staff()));

-- Trip photos: anyone can view (public bucket); only that trip's host uploads.
create policy "Trip photos: host uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'trip-media' and exists (select 1 from public.trips t
              where t.id = private.path_uuid(name, 1) and t.host_id = auth.uid()));
create policy "Trip photos: host deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'trip-media' and exists (select 1 from public.trips t
         where t.id = private.path_uuid(name, 1) and t.host_id = auth.uid()));

commit;
