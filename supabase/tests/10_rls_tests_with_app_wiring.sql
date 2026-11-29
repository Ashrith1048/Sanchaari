-- Sanchari schema v2: privacy and rule checks.
-- Run on a fresh database: 00_supabase_stub.sql, then the migration, then this file.
\set ON_ERROR_STOP 1
create schema test;
create table test.results (n serial, label text, passed boolean);
grant usage on schema test to anon, authenticated;
grant all on test.results to anon, authenticated;
grant usage on sequence test.results_n_seq to anon, authenticated;
create function test.ok(cond boolean, label text) returns void language sql as
  $$ insert into test.results(label, passed) values (label, coalesce(cond, false)) $$;
create function test.fails(stmt text, label text) returns void language plpgsql as $$
begin
  begin execute stmt; insert into test.results(label, passed) values (label, false);
  exception when others then insert into test.results(label, passed) values (label || '  [' || sqlerrm || ']', true); end;
end $$;
create function test.as_user(u uuid) returns void language sql as
  $$ select set_config('request.jwt.claims', json_build_object('sub', u)::text, false) $$;
grant execute on all functions in schema test to anon, authenticated;

-- People: H host, A Asha, B Bala, C Chitra (unverified phone), F founder, K under-18, D1..D16 extras
\set H '''11111111-0000-0000-0000-000000000001'''
\set A '''aaaaaaaa-0000-0000-0000-000000000001'''
\set B '''bbbbbbbb-0000-0000-0000-000000000001'''
\set C '''cccccccc-0000-0000-0000-000000000001'''
\set F '''ffffffff-0000-0000-0000-000000000001'''
\set K '''99999999-0000-0000-0000-000000000001'''
insert into auth.users (id, phone_confirmed_at) values
  (:H, now()), (:A, now()), (:B, now()), (:C, null), (:F, now()), (:K, now());
insert into auth.users (id, phone_confirmed_at)
  select ('dddddddd-0000-0000-0000-' || lpad(g::text, 12, '0'))::uuid, now() from generate_series(1, 16) g;
insert into public.staff values (:F, 'founder', now());

set role authenticated;

-- ---------------- onboarding ----------------
select test.as_user(:A);
insert into profiles (id, first_name, avatar_path, phone_verified, is_host) values (:A, 'Asha', 'aaaaaaaa-0000-0000-0000-000000000001/me.jpg', false, true);
select test.ok((select phone_verified and not is_host from profiles where id = :A), 'Phone verified comes from the OTP login; nobody can make themselves a host');
insert into profile_details (user_id, bio, home_city, pace, travel_styles, interests, languages, places_visited, budget_min_inr, budget_max_inr)
  values (:A, 'Weekend trekker', 'Bengaluru', 'balanced', '{trek,nature}', '{trekking,coffee,photography}', '{Kannada,English}', '{Coorg,Gokarna}', 3000, 8000);
insert into profile_prompts values (:A, 1, 'My perfect trip day starts with...', 'Sunrise at a peak');
insert into profile_private (user_id, birth_date, gender) values (:A, '2000-06-01', 'woman');
insert into emergency_contacts (user_id, name, phone, relation) values (:A, 'Amma', '9800000001', 'mother');
select test.fails($$update profiles set is_host = true where id = auth.uid()$$, 'A cannot make herself a host');
select test.fails($$update profiles set account_status = 'suspended' where id = auth.uid()$$, 'A cannot suspend herself');

select test.as_user(:B);
insert into profiles (id, first_name, avatar_path) values (:B, 'Bala', 'bbbbbbbb-0000-0000-0000-000000000001/me.jpg');
insert into profile_details (user_id, bio, pace, travel_styles, interests, languages, places_visited, budget_min_inr, budget_max_inr)
  values (:B, 'Biker', 'balanced', '{trek,bike_ride}', '{trekking,biking}', '{Kannada,Tamil}', '{Coorg}', 5000, 10000);
insert into profile_private (user_id, birth_date, gender) values (:B, '1994-01-01', 'man');
insert into emergency_contacts (user_id, name, phone) values (:B, 'Brother', '9800000002');

select test.as_user(:H);
insert into profiles (id, first_name, avatar_path) values (:H, 'Hari', '11111111-0000-0000-0000-000000000001/me.jpg');
insert into profile_details (user_id, bio, travel_styles) values (:H, 'Trek leader', '{trek}');
insert into profile_private (user_id, birth_date, gender) values (:H, '1990-01-01', 'man');

select test.as_user(:C);
insert into profiles (id, first_name) values (:C, 'Chitra');
insert into profile_private (user_id, birth_date) values (:C, '1999-01-01');
select test.as_user(:F);
insert into profiles (id, first_name) values (:F, 'Founder');
select test.as_user(:K);
insert into profiles (id, first_name) values (:K, 'Kid');
select test.fails($$insert into profile_private (user_id, birth_date) values (auth.uid(), current_date - interval '16 years')$$, 'Under-18 sign-up is rejected');

reset role;
insert into profiles (id, first_name)
  select ('dddddddd-0000-0000-0000-' || lpad(g::text, 12, '0'))::uuid, 'Extra ' || g from generate_series(1, 16) g;
set role authenticated;

-- ---------------- private-by-default profiles ----------------
select test.as_user(:B);
select test.ok((select count(*) from profiles where id = :A) = 1, 'Stranger B sees A''s card (photo, first name, badges)');
select test.ok((select count(*) from profile_details where user_id = :A) = 0, 'Stranger B cannot see A''s locked details');
select test.ok((select count(*) from profile_prompts where user_id = :A) = 0, 'Stranger B cannot see A''s prompts');
select test.ok((select count(*) from profile_private) = 1 and (select count(*) from emergency_contacts) = 1, 'B sees only his own private data and emergency contacts');
select test.ok((select score from compatibility(:A)) between 60 and 100, 'B gets a compatibility % with A without seeing her details');
select test.ok((select 'Same budget' = any(reasons) and cardinality(reasons) = 3 from compatibility(:A)), 'Compatibility shows the top 3 reasons');
select test.ok(member_age(:A) is null, 'Stranger B cannot get A''s age');
select test.as_user(:A);
update profiles set is_public = true where id = auth.uid();
select test.as_user(:B);
select test.ok((select count(*) from profile_details where user_id = :A) = 1, 'After A switches to public, B sees her details');
select test.as_user(:A);
update profiles set is_public = false where id = auth.uid();

-- ---------------- Sanchari requests ----------------
select test.as_user(:C);
-- Testing phase (20261129010000): email sign-in, so a verified phone is not required to send a request.
insert into sanchari_requests (from_user, to_user) values (auth.uid(), 'aaaaaaaa-0000-0000-0000-000000000001');
select test.ok((select count(*) from sanchari_requests where from_user = auth.uid() and status = 'pending') = 1, 'Testing phase: C (email sign-in, no phone) can send a request');
select withdraw_request((select id from sanchari_requests where from_user = auth.uid()));
select test.as_user(:B);
insert into sanchari_requests (from_user, to_user) values (:B, :A);
select test.fails($$insert into sanchari_requests (from_user, to_user) values (auth.uid(), 'aaaaaaaa-0000-0000-0000-000000000001')$$, 'No duplicate pending request');
select test.fails($$insert into sanchari_requests (from_user, to_user) values ('aaaaaaaa-0000-0000-0000-000000000001', auth.uid())$$, 'B cannot send a request in A''s name');
select test.as_user(:C);
select test.ok((select count(*) from sanchari_requests) = 0, 'C cannot see other people''s requests');
select test.as_user(:A);
select test.ok((select count(*) from sanchari_requests where to_user = auth.uid()) = 1, 'A sees B''s incoming request');
select respond_to_request((select id from sanchari_requests where to_user = auth.uid()), false);
select test.as_user(:B);
select test.ok((select count(*) from sanchari_requests where to_user = :A) = 0, 'A declined: B''s request just disappears for him (no "declined" shown)');
insert into sanchari_requests (from_user, to_user) values (:B, :A);
select test.as_user(:A);
select respond_to_request((select id from sanchari_requests where to_user = auth.uid() and status = 'pending'), true);
select test.as_user(:B);
select test.ok((select count(*) from connections) = 1, 'A accepted: they are Sanchaaris');
select test.ok((select count(*) from profile_details where user_id = :A) = 1, 'B now sees A''s locked details');
select test.ok(member_age(:A) = extract(year from age(current_date, '2000-06-01'::date))::int, 'B now sees A''s age (never the birth date)');
select test.fails($$insert into sanchari_requests (from_user, to_user) values (auth.uid(), 'aaaaaaaa-0000-0000-0000-000000000001')$$, 'Cannot request someone who is already your Sanchaari');
-- daily limit: B has sent 2 today; 13 more are fine, the 16th of the day fails
reset role;
select set_config('test.extras', (select string_agg(id::text, ',') from profiles where first_name like 'Extra %'), false);
set role authenticated;
select test.as_user(:B);
do $$ declare i int; begin
  for i in 1..13 loop
    insert into sanchari_requests (from_user, to_user) values (auth.uid(), split_part(current_setting('test.extras'), ',', i)::uuid);
  end loop; end $$;
select test.fails($$insert into sanchari_requests (from_user, to_user) values (auth.uid(), split_part(current_setting('test.extras'), ',', 14)::uuid)$$, '16th request of the day is refused (15 per day)');
-- request back = instant connection
select test.as_user(:H);
insert into sanchari_requests (from_user, to_user) values (:H, :A);
select test.as_user(:A);
insert into sanchari_requests (from_user, to_user) values (:A, :H);
select test.ok((select count(*) from connections where :H in (user_a, user_b)) = 1, 'If both send requests, they connect straight away');
-- silent removal
delete from connections where :H in (user_a, user_b);
select test.as_user(:H);
select test.ok((select count(*) from connections) = 0, 'A removed H silently; H just loses the connection');
select test.ok((select count(*) from profile_details where user_id = :A) = 0, 'H loses access to A''s locked details');

-- ---------------- host applications ----------------
select test.as_user(:A);
select test.fails($$insert into trips (host_id, title, destination, start_date, end_date, price_per_person_inr, category, group_size, refund_policy) values (auth.uid(), 'My trip', 'Coorg', current_date, current_date + 1, 1000, 'trek', 4, 'Full refund if cancelled')$$, 'A is not an approved host, so she cannot post trips');
insert into host_applications (user_id, host_kind, full_name, city, trips_led) values (:A, 'individual', 'Asha R', 'Bengaluru', 0);
select test.fails($$update host_applications set status = 'approved' where user_id = auth.uid()$$, 'A cannot approve her own application');
select test.as_user(:B);
select test.ok((select count(*) from host_applications) = 0, 'Other members cannot see host applications');
select test.as_user(:F);
select decide_host_application((select id from host_applications where user_id = :A), false, 'R4');
select test.as_user(:A);
select test.ok((select status || ' ' || rejection_code from host_applications) = 'rejected R4', 'A sees she was rejected with reason R4');
select test.fails($$insert into host_applications (user_id, host_kind, full_name, city) values (auth.uid(), 'individual', 'Asha R', 'Bengaluru')$$, 'R4: A cannot reapply until she has done 2 trips');
select test.as_user(:H);
insert into host_applications (user_id, host_kind, full_name, city, trips_led, referee_details, id_document_path, selfie_path)
  values (:H, 'organiser', 'Hari K', 'Bengaluru', 20, '[{"name":"Ravi","contact":"98..."}]', '11111111-0000-0000-0000-000000000001/id.jpg', '11111111-0000-0000-0000-000000000001/selfie.jpg');
select test.as_user(:F);
select decide_host_application((select id from host_applications where user_id = :H), false, 'R1');
select test.as_user(:H);
insert into host_applications (user_id, host_kind, full_name, city, trips_led) values (:H, 'organiser', 'Hari K', 'Bengaluru', 20);
select test.ok(true, 'R1: H can reapply straight away with a clearer ID');
select test.as_user(:B);
select test.fails($$select decide_host_application((select id from host_applications limit 1), true)$$, 'Non-staff cannot approve hosts');
select test.as_user(:F);
select decide_host_application((select id from host_applications where user_id = :H and status = 'submitted'), true);
select test.ok((select is_host and host_kind = 'organiser' from profiles where id = :H), 'Founder approved H as an organiser');

-- ---------------- trips ----------------
select test.as_user(:H);
insert into trips (id, host_id, title, destination, start_date, end_date, price_per_person_inr, inclusions, meeting_point, category, group_size, min_age, max_age, target_women_percent, refund_policy, status)
  values ('22222222-0000-0000-0000-000000000001', :H, 'Kudremukh trek', 'Kudremukh', current_date - 1, current_date, 4500, '{stay,food,guide}', 'Majestic bus stand, 10 PM', 'trek', 1, 18, 30, 50, 'Full refund up to 3 days before', 'open'),
         ('22222222-0000-0000-0000-000000000002', :H, 'Gokarna beach walk', 'Gokarna', current_date + 30, current_date + 32, 6000, '{stay}', 'Hubli station', 'relaxation', 6, 18, null, null, 'Full refund up to 7 days before', 'open'),
         ('22222222-0000-0000-0000-000000000003', :H, 'Secret draft', 'Ooty', current_date + 60, current_date + 61, 3000, '{}', null, 'nature', 4, 18, null, null, 'No refunds after booking', 'draft');
insert into trip_itinerary_days values ('22222222-0000-0000-0000-000000000001', 1, 'Base camp', 'Reach Mullodi'), ('22222222-0000-0000-0000-000000000001', 2, 'Summit', 'Peak and back');
select test.ok((select duration_days from trips where destination = 'Gokarna') = 3, 'Trip length is calculated');

reset role; set role anon; select set_config('request.jwt.claims', '', false);
select test.ok((select count(*) from trips) = 2, 'Signed-out visitors browse open trips (not drafts)');
select test.ok((select count(*) from trip_itinerary_days) = 2, 'Visitors see the day-wise itinerary');
select test.ok((select count(*) from profiles) = 1, 'Visitors see the host''s card only, no member cards');
select test.ok((select spots_left from trip_stats('22222222-0000-0000-0000-000000000001')) = 1, 'Visitors see spots left');
select test.fails($$select * from profile_details$$, 'Visitors cannot read profile details');
select test.fails($$select * from messages$$, 'Visitors cannot read messages');
reset role; set role authenticated;

-- ---------------- joining a trip ----------------
select test.as_user(:C);
select test.fails($$select request_to_join_trip('22222222-0000-0000-0000-000000000001')$$, 'C cannot ask to join: profile incomplete, phone not verified');
select test.as_user(:B);
select test.fails($$select request_to_join_trip('22222222-0000-0000-0000-000000000001')$$, 'B (32) cannot join a trip for ages 18 to 30');
select test.fails($$select request_to_join_trip('22222222-0000-0000-0000-000000000003')$$, 'Nobody can join a draft trip');
select test.as_user(:A);
select request_to_join_trip('22222222-0000-0000-0000-000000000001', 'Done Kumara Parvatha before');
select test.as_user(:B);
select test.ok((select count(*) from trip_members) = 0, 'B cannot see pending join requests of others');
select test.fails($$select decide_join_request('22222222-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', true)$$, 'Only the host can approve join requests');
select test.as_user(:H);
select test.ok((select count(*) from trip_members where status = 'requested') = 1, 'Host sees the join request');
select decide_join_request('22222222-0000-0000-0000-000000000001', :A, true);
select test.ok((select status from trips where destination = 'Kudremukh') = 'full', 'Trip turns full when the last spot is taken');
select confirm_member_payment('22222222-0000-0000-0000-000000000001', :A, true);
select test.ok((select women from trip_stats('22222222-0000-0000-0000-000000000001')) = 1, 'Trip shows the women/men split as totals only');
select test.as_user(:B);
select test.ok((select count(*) from trip_members where status = 'approved') = 1, 'B sees who''s going (approved members)');
select test.ok((select count(*) from profile_private) = 1, 'Gender stays private: B still sees only his own private row');

-- co-travellers see each other's details
select test.as_user(:H);
select test.ok((select count(*) from profile_details where user_id = :A) = 1, 'Host and member on the same trip see each other''s details');

-- ---------------- group chat and planning tools ----------------
select test.as_user(:A);
insert into messages (trip_id, sender_id, body) values ('22222222-0000-0000-0000-000000000001', :A, 'Hi all!');
insert into polls (id, trip_id, created_by, question) values ('33333333-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000001', :A, 'Start time?');
insert into poll_options (id, poll_id, label) values ('44444444-0000-0000-0000-000000000001', '33333333-0000-0000-0000-000000000001', '5 AM'), ('44444444-0000-0000-0000-000000000002', '33333333-0000-0000-0000-000000000001', '6 AM');
insert into poll_votes (poll_id, option_id, user_id) values ('33333333-0000-0000-0000-000000000001', '44444444-0000-0000-0000-000000000001', :A);
select test.fails($$insert into poll_votes (poll_id, option_id, user_id) values ('33333333-0000-0000-0000-000000000001', '44444444-0000-0000-0000-000000000002', auth.uid())$$, 'One vote per person in a single-choice poll');
insert into expenses (id, trip_id, paid_by, amount_inr, description, created_by) values ('55555555-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000001', :H, 1200, 'Jeep', :A);
insert into expense_shares values ('55555555-0000-0000-0000-000000000001', :A, 600), ('55555555-0000-0000-0000-000000000001', :H, 600);
select test.fails($$insert into expense_shares values ('55555555-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', 100)$$, 'Cannot split an expense with someone outside the trip');
insert into checklist_items (trip_id, label, created_by) values ('22222222-0000-0000-0000-000000000001', 'Torch', :A);
insert into pinned_docs (trip_id, title, link_url, pinned_by) values ('22222222-0000-0000-0000-000000000001', 'Forest permit', 'https://example.org/permit', :A);
select test.as_user(:H);
insert into messages (trip_id, sender_id, body) values ('22222222-0000-0000-0000-000000000001', :H, 'Welcome Asha');
update checklist_items set is_done = true;
select test.ok((select count(*) from messages) = 2 and (select count(*) from polls) = 1 and (select count(*) from expense_shares) = 2 and (select bool_and(is_done) from checklist_items), 'Host sees the group chat, poll, expense split and checklist');
select test.as_user(:B);
select test.ok((select count(*) from messages) + (select count(*) from polls) + (select count(*) from poll_votes) + (select count(*) from expenses) + (select count(*) from checklist_items) + (select count(*) from pinned_docs) = 0, 'Outsider B sees none of the group''s chat or planning tools');
select test.fails($$insert into messages (trip_id, sender_id, body) values ('22222222-0000-0000-0000-000000000001', auth.uid(), 'let me in')$$, 'Outsider B cannot post in the group chat');

-- ---------------- leaving a trip ----------------
select test.as_user(:A);
select request_to_join_trip('22222222-0000-0000-0000-000000000002');
select test.as_user(:H);
select decide_join_request('22222222-0000-0000-0000-000000000002', :A, true);
select test.as_user(:A);
insert into messages (trip_id, sender_id, body) values ('22222222-0000-0000-0000-000000000002', :A, 'Gokarna!');
select leave_trip('22222222-0000-0000-0000-000000000002');
select test.ok((select count(*) from messages where trip_id = '22222222-0000-0000-0000-000000000002') = 0, 'After leaving a trip, A no longer reads its group chat');

-- ---------------- direct chat ----------------
select test.as_user(:B);
select set_config('test.dm', open_direct_chat(:A)::text, false);
insert into messages (direct_chat_id, sender_id, body) values (current_setting('test.dm')::uuid, :B, 'Hey Asha, bike trip?');
select test.fails($$select open_direct_chat('11111111-0000-0000-0000-000000000001')$$, 'B cannot message H: they are not Sanchaaris');
select test.as_user(:A);
insert into messages (direct_chat_id, sender_id, body) values (current_setting('test.dm')::uuid, :A, 'Sure');
select test.as_user(:C);
select test.ok((select count(*) from messages) = 0, 'C cannot read A and B''s messages');
select test.fails(format($$insert into messages (direct_chat_id, sender_id, body) values (%L, auth.uid(), 'hi')$$, current_setting('test.dm')), 'C cannot post into A and B''s chat even knowing its id');
select test.as_user(:F);
select test.ok((select count(*) from messages where direct_chat_id is not null) = 0, 'Staff cannot read a private chat that nobody reported');

-- ---------------- posts ----------------
select test.as_user(:B);
insert into posts (id, author_id, caption) values ('66666666-0000-0000-0000-000000000001', :B, 'New bike!');
insert into post_media (post_id, path, kind, seconds) values ('66666666-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001/66666666-0000-0000-0000-000000000001/ride.mp4', 'video', 110);
select test.fails($$insert into post_media (post_id, path, kind, seconds) values ('66666666-0000-0000-0000-000000000001', 'x/y.mp4', 'video', 180)$$, 'Videos longer than 2 minutes are refused');
select test.as_user(:A);
select test.ok((select count(*) from posts) = 1 and (select count(*) from post_media) = 1, 'A (B''s Sanchaari) sees B''s post and video');
insert into posts (author_id, trip_id, caption) values (:A, '22222222-0000-0000-0000-000000000001', 'Summit day');
select test.as_user(:C);
select test.ok((select count(*) from posts) = 0, 'Stranger C sees no posts');
select test.as_user(:H);
select test.ok((select count(*) from posts) = 1, 'Host H sees only A''s post tagged to his trip (trip gallery), not B''s');

-- ---------------- reviews, levels, badges ----------------
select test.as_user(:A);
select test.fails($$insert into reviews (trip_id, reviewer_id, reviewee_id, rating) values ('22222222-0000-0000-0000-000000000001', auth.uid(), '11111111-0000-0000-0000-000000000001', 5)$$, 'No reviews before the trip is completed');
select test.as_user(:H);
update trips set status = 'completed' where id = '22222222-0000-0000-0000-000000000001';
select test.as_user(:A);
insert into reviews (trip_id, reviewer_id, reviewee_id, rating, comment) values ('22222222-0000-0000-0000-000000000001', :A, :H, 5, 'Great leader');
select test.as_user(:B);
select test.fails($$insert into reviews (trip_id, reviewer_id, reviewee_id, rating) values ('22222222-0000-0000-0000-000000000001', auth.uid(), '11111111-0000-0000-0000-000000000001', 1)$$, 'B cannot review a trip he wasn''t on');
select test.ok((select trips_completed from member_stats(:A)) = 1 and (select level from member_stats(:A)) = 'Explorer', 'Trips completed and level are worked out automatically');

reset role;
insert into badges (id, slug, name, kind, place_name, landmark, latitude, longitude, radius_km) values
  ('77777777-0000-0000-0000-000000000001', 'kudremukh', 'Kudremukh', 'location', 'Kudremukh', 'Kudremukh peak', 13.2167, 75.2500, 15);
insert into badges (slug, name, kind) values ('verified-rider', 'Verified Rider', 'rider'),
  ('b1', 'B1', 'special'), ('b2', 'B2', 'special'), ('b3', 'B3', 'special');
insert into user_badges (user_id, badge_id, method) select :A::uuid, id, 'staff' from badges where slug in ('b1', 'b2', 'b3');
set role authenticated;
select test.as_user(:A);
select test.ok(not claim_location_badge('22222222-0000-0000-0000-000000000001', '77777777-0000-0000-0000-000000000001', 12.97, 77.59), 'GPS check from Bengaluru does not earn the Kudremukh badge');
select test.ok(claim_location_badge('22222222-0000-0000-0000-000000000001', '77777777-0000-0000-0000-000000000001', 13.22, 75.26), 'GPS check at Kudremukh earns the badge');
select test.fails($$insert into user_badges (user_id, badge_id, method) select auth.uid(), id, 'staff' from badges where slug = 'verified-rider'$$, 'A cannot give herself a badge');
update user_badges set is_featured = true where badge_id in (select id from badges where slug in ('b1', 'b2', 'b3'));
select test.fails($$update user_badges set is_featured = true where badge_id = '77777777-0000-0000-0000-000000000001'$$, 'At most 3 featured badges');
select test.as_user(:C);
select test.fails($$select claim_location_badge('22222222-0000-0000-0000-000000000001', '77777777-0000-0000-0000-000000000001', 13.22, 75.26)$$, 'C cannot claim a badge for a trip she wasn''t on');

-- ---------------- bike showcase ----------------
select test.as_user(:B);
insert into rider_cards (user_id, bike_name, bike_model, papers_verified) values (:B, 'Kaali', 'Royal Enfield Himalayan', true);
select test.ok((select not papers_verified from rider_cards), 'B cannot mark his own bike papers verified');
select test.as_user(:A);
insert into rider_card_likes values (:B, :A, now());
select test.as_user(:C);
select test.ok((select count(*) from rider_cards) = 0, 'Stranger C cannot see B''s locked rider card');
select test.as_user(:F);
select verify_rider(:B, true);
select test.ok((select count(*) from user_badges ub join badges b on b.id = ub.badge_id where ub.user_id = :B and b.slug = 'verified-rider') = 1, 'Staff verifies papers and the Verified Rider badge is awarded');

-- ---------------- SOS ----------------
select test.as_user(:H);
update trips set status = 'open', end_date = current_date + 5 where id = '22222222-0000-0000-0000-000000000001';
select test.as_user(:A);
select set_config('test.sos', raise_sos(13.22, 75.26, '22222222-0000-0000-0000-000000000001')::text, false);
select test.as_user(:H);
select test.ok((select count(*) from sos_alerts) = 1, 'Trip group (host) sees A''s SOS alert and location');
select test.ok((select count(*) from emergency_contacts) = 0, 'Trip group cannot see A''s emergency contacts');
select test.as_user(:B);
select test.ok((select count(*) from sos_alerts) = 0, 'Someone outside the trip does not see the SOS');
select test.as_user(:F);
select test.ok((select count(*) from emergency_contacts) = 1, 'During the SOS the founder sees A''s emergency contacts only (not B''s)');
select staff_update_sos(current_setting('test.sos')::uuid, 'acknowledged', 'Called Asha');
select test.as_user(:A);
select cancel_sos(current_setting('test.sos')::uuid);
select test.as_user(:F);
select test.ok((select count(*) from emergency_contacts) = 0, 'After the SOS ends, the founder no longer sees A''s contacts');
select test.ok((select count(*) from sos_alert_log) = 3, 'Every SOS step is logged');

-- ---------------- reports ----------------
select test.as_user(:A);
insert into reports (reporter_id, reported_user_id, message_id, reason, details)
  values (:A, :B, (select id from messages where direct_chat_id is not null and sender_id = :B), 'harassment', 'test');
select test.fails($$insert into reports (reporter_id, reported_user_id, reason, status) values (auth.uid(), 'bbbbbbbb-0000-0000-0000-000000000001', 'other', 'dismissed')$$, 'A reporter cannot pre-set the report''s status');
select test.as_user(:C);
select test.fails($$insert into reports (reporter_id, message_id, reason) values (auth.uid(), (select min(id) from messages), 'other')$$, 'C cannot report a message she cannot see');
select test.as_user(:B);
select test.ok((select count(*) from reports) = 0, 'The reported person (B) cannot see the report');
select test.as_user(:F);
select test.ok((select count(*) from messages where direct_chat_id is not null) = 2, 'After the report, staff can read that chat');
update reports set status = 'in_review';
select test.as_user(:A);
select test.ok((select status from reports) = 'in_review', 'Reporter sees the report status');

-- ---------------- blocking ----------------
select test.as_user(:A);
insert into blocks values (:A, :B, now());
select test.as_user(:B);
select test.ok((select count(*) from connections) = 0, 'Blocking removes the connection');
select test.ok((select count(*) from profiles where id = :A) = 0, 'Blocked B can no longer see A''s card');
select test.ok((select count(*) from blocks) = 0, 'B is never told he was blocked');
select test.fails($$insert into sanchari_requests (from_user, to_user) values (auth.uid(), 'aaaaaaaa-0000-0000-0000-000000000001')$$, 'Blocked B cannot send A a new request');
select test.fails(format($$insert into messages (direct_chat_id, sender_id, body) values (%L, auth.uid(), 'why?')$$, current_setting('test.dm')), 'Blocked B cannot message A');
select test.ok((select score from compatibility(:A)) is null, 'Blocked B gets no compatibility with A');

-- ---------------- host loses rights after 2 cancellations in a row ----------------
select test.as_user(:H);
update trips set status = 'cancelled', cancellation_note = 'Rain' where id = '22222222-0000-0000-0000-000000000002';
select test.ok((select is_host from profiles where id = auth.uid()), 'One cancellation: still a host');
update trips set status = 'cancelled', start_date = current_date + 70, end_date = current_date + 71 where id = '22222222-0000-0000-0000-000000000003';
select test.ok((select not is_host from profiles where id = auth.uid()), 'Two cancellations in a row: hosting rights removed');

-- ---------------- storage ----------------
select test.as_user(:A);
insert into storage.objects (bucket_id, name) values ('avatars', 'aaaaaaaa-0000-0000-0000-000000000001/me.jpg'),
  ('host-verification', 'aaaaaaaa-0000-0000-0000-000000000001/id.jpg'),
  ('chat-media', 'trips/22222222-0000-0000-0000-000000000001/plan.pdf');
select test.fails($$insert into storage.objects (bucket_id, name) values ('avatars', 'bbbbbbbb-0000-0000-0000-000000000001/fake.jpg')$$, 'A cannot upload into B''s folder');
select test.fails($$insert into storage.objects (bucket_id, name) values ('chat-media', 'trips/22222222-0000-0000-0000-000000000002/x.jpg')$$, 'A cannot upload into a trip chat she left');
select test.as_user(:C);
select test.ok((select count(*) from storage.objects where bucket_id = 'avatars') = 1, 'C sees A''s card photo');
select test.ok((select count(*) from storage.objects where bucket_id in ('host-verification', 'chat-media')) = 0, 'C cannot see A''s ID document or trip chat files');
select test.as_user(:F);
select test.ok((select count(*) from storage.objects where bucket_id = 'host-verification') = 1, 'Staff can see ID documents for review');

-- ---------------- suspension ----------------
select moderate_set_account_status(:C, 'suspended');
select test.as_user(:A);
select test.ok((select count(*) from profiles where id = :C) = 0, 'Suspended members disappear');

reset role;
