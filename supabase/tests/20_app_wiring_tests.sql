-- Tests for 20261129010000_sanchari_app_wiring.sql. Run after 10_rls_tests_with_app_wiring.sql
-- (reuses its people: H approved organiser, A Asha, B Bala, F founder/staff).
\set ON_ERROR_STOP 1
\set H '''11111111-0000-0000-0000-000000000001'''
\set A '''aaaaaaaa-0000-0000-0000-000000000001'''
\set B '''bbbbbbbb-0000-0000-0000-000000000001'''
\set F '''ffffffff-0000-0000-0000-000000000001'''
\set N '''eeeeeeee-0000-0000-0000-000000000001'''
insert into auth.users (id, phone_confirmed_at) values (:N, null);
set role authenticated;

-- New email-only member N fills onboarding exactly like the app does
select test.as_user(:N);
insert into profiles (id, first_name, is_public) values (:N, 'Neha', false);
insert into profile_details (user_id, bio, home_city, occupation, pace, travel_styles, interests, languages, places_visited, budget_min_inr, budget_max_inr, featured_places)
  values (:N, 'Chai over coffee, early riser', 'Bengaluru', 'Designer', 'relaxed', '{Nature,Treks}', '{Waterfalls}', '{English,Kannada}', '{Coorg}', 4000, 7000, '{Coorg}');
insert into profile_prompts values (:N, 1, 'I always pack...', 'A rain jacket'), (:N, 2, 'Travel buddy green flag', 'Shares snacks'), (:N, 3, 'My go-to road trip song', 'Kuhad');
insert into profile_private (user_id, birth_date) values (:N, current_date - interval '26 years');
select test.fails($$update profile_details set featured_places = '{a,b,c,d}' where user_id = auth.uid()$$, 'At most 3 featured place stamps');

-- Post a trip as a non-host: stays pending review
select test.ok(submit_trip('{"title":"Coorg homestay weekend","destination":"Coorg","start_date":"2030-01-05","end_date":"2030-01-06","price_per_person_inr":5200,"group_size":6,"meeting_point":"Mysore Road metro","category":"nature","refund_policy":"Full refund 7+ days before","description":"Slow weekend","inclusions":["Homestay","Meals"],"itinerary":[{"title":"Sat","details":"Abbey Falls"},{"title":"Sun","details":"Raja Seat"}]}'::jsonb) is not null, 'A non-host can submit a trip');
select test.ok((select status from trips where host_id = auth.uid()) = 'draft', 'Trip from a non-host is saved as draft (Pending review)');
select test.ok((select count(*) from trip_itinerary_days d join trips t on t.id = d.trip_id where t.host_id = auth.uid()) = 2, 'Itinerary days saved with the trip');
select test.ok((select description from trips where host_id = auth.uid()) = 'Slow weekend', 'Trip description saved');
select test.fails($$update trips set status = 'open' where host_id = auth.uid()$$, 'Non-host cannot publish her own trip');
select test.fails($$update trips set status = 'completed' where host_id = auth.uid()$$, 'Non-host cannot mark her trip completed');
select test.fails($$insert into trips (host_id, title, destination, start_date, end_date, price_per_person_inr, category, group_size, refund_policy, status) values (auth.uid(), 'Sneaky', 'Goa', '2030-02-01', '2030-02-02', 100, 'other', 2, 'No refunds at all', 'open')$$, 'Non-host cannot insert an open trip directly');
select test.fails($$select submit_trip('{"title":"Old","destination":"Goa","start_date":"2020-01-01","end_date":"2020-01-02","price_per_person_inr":1,"group_size":2,"refund_policy":"Full refund always"}'::jsonb)$$, 'Trips cannot start in the past');
select test.fails($$select submit_trip('{"title":"Bad","destination":"Goa","start_date":"2030-01-05","end_date":"2030-01-01","price_per_person_inr":1,"group_size":2,"refund_policy":"Full refund always"}'::jsonb)$$, 'End date must be after start date');
select test.fails($$select submit_trip('{"title":"Bad","destination":"Goa","start_date":"2030-01-05","end_date":"2030-01-06","price_per_person_inr":-5,"group_size":2,"refund_policy":"Full refund always"}'::jsonb)$$, 'Price cannot be negative');
update trips set photo_paths = array[id::text || '/cover.jpg'] where host_id = auth.uid();
select test.ok((select cardinality(photo_paths) from trips where host_id = auth.uid()) = 1, 'Owner can set the cover photo path');
insert into storage.objects (bucket_id, name) select 'trip-media', id::text || '/cover.jpg' from trips where host_id = auth.uid();
select test.ok(true, 'Owner of a pending trip can upload its cover photo');
insert into storage.objects (bucket_id, name) values ('avatars', 'eeeeeeee-0000-0000-0000-000000000001/avatar.jpg');
select test.ok(true, 'Member uploads her avatar into her own folder');
select test.fails($$insert into storage.objects (bucket_id, name) values ('avatars', 'aaaaaaaa-0000-0000-0000-000000000001/x.jpg')$$, 'Cannot upload into someone else''s avatar folder');
update profiles set avatar_path = 'eeeeeeee-0000-0000-0000-000000000001/avatar.jpg' where id = auth.uid();

-- Others cannot see the draft
select test.as_user(:B);
select test.ok((select count(*) from trips where destination = 'Coorg' and title = 'Coorg homestay weekend') = 0, 'Other members cannot see a pending trip');
reset role; set role anon; select set_config('request.jwt.claims', '', false);
select test.ok((select count(*) from trips where title = 'Coorg homestay weekend') = 0, 'Visitors cannot see a pending trip');
reset role; set role authenticated;

-- Staff publish
select test.as_user(:B);
select test.fails($$select staff_review_trip((select id from trips limit 1), true)$$, 'Non-staff cannot publish trips');
select test.as_user(:F);
select staff_review_trip((select id from trips where title = 'Coorg homestay weekend'), true);
select test.as_user(:B);
select test.ok((select count(*) from trips where title = 'Coorg homestay weekend' and status = 'open') = 1, 'After staff review the trip is open for everyone');

-- Approved host posts straight to open (H lost hosting rights in the v2 suite; the founder restores them)
reset role; update profiles set is_host = true, host_kind = 'organiser' where id = :H; set role authenticated;
select test.as_user(:H);
select submit_trip('{"title":"Kalsubai wiring test trek","destination":"Chikmagalur","start_date":"2030-03-01","end_date":"2030-03-02","price_per_person_inr":4000,"group_size":8,"category":"trek","refund_policy":"Full refund 5+ days before"}'::jsonb);
select test.ok((select status from trips where title = 'Kalsubai wiring test trek') = 'open', 'An approved host''s trip goes live straight away');

-- Saved trips
select test.as_user(:B);
insert into saved_trips (user_id, trip_id) select auth.uid(), id from trips where title = 'Coorg homestay weekend';
select test.ok((select count(*) from saved_trips) = 1, 'B saves a trip');
select test.fails($$insert into saved_trips (user_id, trip_id) select 'aaaaaaaa-0000-0000-0000-000000000001', id from trips limit 1$$, 'Cannot save trips for someone else');
select test.as_user(:A);
select test.ok((select count(*) from saved_trips) = 0, 'Saved trips are private');
select test.as_user(:B);
delete from saved_trips where user_id = auth.uid();
select test.ok((select count(*) from saved_trips) = 0, 'B unsaves the trip');

-- Ask to join (testing phase: no phone needed, photo + bio + styles + age needed)
select test.as_user(:B);
select ask_to_join_trip((select id from trips where title = 'Coorg homestay weekend'), 'Hi!');
select test.ok((select status from trip_members where user_id = auth.uid() and trip_id = (select id from trips where title = 'Coorg homestay weekend')) = 'requested', 'B asks to join N''s trip');
select test.as_user(:N);
select test.ok((select count(*) from trip_members where status = 'requested') = 1, 'Trip owner sees the join request');
select decide_join_request((select id from trips where host_id = auth.uid()), :B, true);
select test.ok((select status from trip_members where user_id = :B and trip_id = (select id from trips where host_id = auth.uid())) = 'approved', 'Owner approves B');
select test.fails($$select ask_to_join_trip((select id from trips where host_id = auth.uid()))$$, 'You cannot join your own trip');

-- Requests without phone (testing phase) and blocks
select test.as_user(:N);
insert into sanchari_requests (from_user, to_user) values (:N, :A);
select test.ok((select count(*) from sanchari_requests where from_user = auth.uid()) = 1, 'Email-only member N sends a Sanchari request');
select test.fails($$insert into sanchari_requests (from_user, to_user) values ('aaaaaaaa-0000-0000-0000-000000000001', auth.uid())$$, 'Still cannot send a request in someone else''s name');
insert into blocks (blocker_id, blocked_id) values (:N, :A);
select test.ok((select count(*) from sanchari_requests where from_user = auth.uid() and status = 'pending') = 0, 'Blocking withdraws the pending request');
select test.fails($$insert into sanchari_requests (from_user, to_user) values (auth.uid(), 'aaaaaaaa-0000-0000-0000-000000000001')$$, 'Cannot request someone you blocked');

-- Reports and deactivation
insert into reports (reporter_id, reported_user_id, reason, details) values (:N, :A, 'spam_or_scam', 'test');
select test.ok((select count(*) from reports where reporter_id = auth.uid()) = 1, 'Member files a report');
update profiles set account_status = 'deactivated' where id = auth.uid();
select test.ok((select account_status from profiles where id = auth.uid()) = 'deactivated', 'Member can deactivate (delete) her account');
update profiles set account_status = 'active' where id = auth.uid();
select test.ok((select account_status from profiles where id = auth.uid()) = 'active', 'Member can reactivate by signing in again');

reset role;
select n, case when passed then 'PASS' else 'FAIL' end as result, label from test.results order by n;
select count(*) filter (where passed) as passed, count(*) filter (where not passed) as failed from test.results;
