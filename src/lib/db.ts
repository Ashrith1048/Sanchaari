// Supabase data access. Table, column, RPC and bucket names follow
// supabase/migrations/20261129000000_sanchari_schema_v2.sql and 20261129010000_sanchari_app_wiring.sql.
// Only the publishable (anon) key is used; Row Level Security decides what each person can read and write.
import type { Traveller, Trip } from '@/data/sample';
import type { PickedImage } from '@/lib/media';
import { supabase } from '@/lib/supabase';

import type { MyProfile } from '@/lib/store';

export const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

const sb = () => {
  if (!supabase) throw new Error('Not connected to the Sanchari server.');
  return supabase;
};

/** Turn Postgres / network errors into sentences people can act on. */
export function friendly(e: unknown): string {
  const raw = (e as { message?: string })?.message ?? String(e ?? '');
  const m = raw.toLowerCase();
  if (/failed to fetch|network|load failed|timeout/.test(m)) return 'No connection. Check your internet and try again.';
  if (/relation .* does not exist|could not find the table|schema cache/.test(m)) return 'The Sanchari server is being set up. Try again in a little while.';
  if (/jwt|not authenticated|sign in first/.test(m)) return 'Your session expired. Sign in again.';
  if (/row-level security|permission denied/.test(m)) return 'You can’t do that here.';
  if (/duplicate key/.test(m)) return 'Already done.';
  if (/payload too large|exceeded the maximum allowed size/.test(m)) return 'That photo is too large. Pick one under 5 MB.';
  if (/mime type|invalid_mime/.test(m)) return 'Pick a JPG, PNG or WebP photo.';
  return raw.replace(/^error:\s*/i, '').replace(/^./, (c) => c.toUpperCase()) || 'Something went wrong. Try again.';
}

const check = <T,>(r: { data: T; error: unknown }) => { if (r.error) throw r.error; return r.data; };

// ---------- Profile --------------------------------------------------------------------------------

const PACE_DB: Record<MyProfile['pace'], string> = { Relaxed: 'relaxed', Balanced: 'balanced', Packed: 'packed' };
const PACE_UI: Record<string, MyProfile['pace']> = { relaxed: 'Relaxed', balanced: 'Balanced', packed: 'Packed' };

const ageFromBirth = (d: string) => {
  const b = new Date(d + 'T00:00:00'), n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
  return a;
};
/** Sanchari asks for age, the database stores a birth date: use the date that makes you exactly that age today. */
const birthFromAge = (age: number) => {
  const d = new Date(); d.setFullYear(d.getFullYear() - age); d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
};

export async function signedAvatar(path?: string | null): Promise<string | undefined> {
  if (!path) return undefined;
  const r = await sb().storage.from('avatars').createSignedUrl(path, 60 * 60 * 24 * 7);
  return r.data?.signedUrl ?? undefined;
}

export type LoadedProfile = { profile: MyProfile | null; isHost: boolean; wasDeactivated: boolean };

export async function loadMyProfile(uid: string): Promise<LoadedProfile> {
  const c = sb();
  const card = check(await c.from('profiles').select('id, first_name, avatar_path, is_public, is_host, account_status').eq('id', uid).maybeSingle());
  if (!card) return { profile: null, isHost: false, wasDeactivated: false };
  let wasDeactivated = false;
  if (card.account_status === 'deactivated') {
    // Signing in again restores a deactivated ("deleted") account, as the delete sheet explains.
    check(await c.from('profiles').update({ account_status: 'active' }).eq('id', uid));
    wasDeactivated = true;
  }
  const [details, prompts, priv, rider] = await Promise.all([
    c.from('profile_details').select('*').eq('user_id', uid).maybeSingle(),
    c.from('profile_prompts').select('position, prompt, answer').eq('user_id', uid).order('position'),
    c.from('profile_private').select('birth_date').eq('user_id', uid).maybeSingle(),
    c.from('rider_cards').select('bike_name, bike_model, riding_style, mods').eq('user_id', uid).maybeSingle(),
  ]);
  const d = details.data;
  const profile: MyProfile = {
    firstName: card.first_name,
    age: priv.data?.birth_date ? String(ageFromBirth(priv.data.birth_date)) : '',
    city: d?.home_city ?? '',
    occupation: d?.occupation ?? '',
    bio: d?.bio ?? '',
    styles: d?.travel_styles ?? [],
    pace: PACE_UI[d?.pace ?? 'balanced'] ?? 'Balanced',
    budget: [d?.budget_min_inr ?? 4000, d?.budget_max_inr ?? 7000],
    languages: d?.languages ?? ['English'],
    interests: d?.interests ?? [],
    pastPlaces: d?.places_visited ?? [],
    prompts: (prompts.data ?? []).map((p) => ({ q: p.prompt, a: p.answer })),
    isPublic: card.is_public,
    bike: rider.data ? { name: rider.data.bike_name, model: rider.data.bike_model ?? '', style: rider.data.riding_style ?? '', mods: rider.data.mods ?? '' } : undefined,
    shownBadges: d?.featured_places ?? [],
    avatarPath: card.avatar_path ?? undefined,
    avatarUrl: await signedAvatar(card.avatar_path),
  };
  return { profile, isHost: card.is_host, wasDeactivated };
}

export async function saveMyProfile(uid: string, p: MyProfile, prevAge?: string) {
  const c = sb();
  check(await c.from('profiles').upsert({ id: uid, first_name: p.firstName.trim().slice(0, 40), is_public: p.isPublic, avatar_path: p.avatarPath ?? null }));
  check(await c.from('profile_details').upsert({
    user_id: uid, bio: p.bio.trim().slice(0, 500) || null, home_city: p.city.trim().slice(0, 60) || null, occupation: p.occupation.trim().slice(0, 80) || null,
    pace: PACE_DB[p.pace], travel_styles: p.styles, interests: p.interests, languages: p.languages, places_visited: p.pastPlaces,
    budget_min_inr: p.budget[0], budget_max_inr: p.budget[1], featured_places: p.shownBadges.slice(0, 3),
  }));
  if (p.age && p.age !== prevAge) check(await c.from('profile_private').upsert({ user_id: uid, birth_date: birthFromAge(Number(p.age)) }));
  check(await c.from('profile_prompts').delete().eq('user_id', uid));
  const prompts = p.prompts.filter((x) => x.a.trim()).slice(0, 3).map((x, i) => ({ user_id: uid, position: i + 1, prompt: x.q.slice(0, 120), answer: x.a.trim().slice(0, 300) }));
  if (prompts.length) check(await c.from('profile_prompts').insert(prompts));
  if (p.bike?.name?.trim()) {
    check(await c.from('rider_cards').upsert({ user_id: uid, bike_name: p.bike.name.trim().slice(0, 60), bike_model: p.bike.model.trim().slice(0, 80) || null, riding_style: p.bike.style.trim().slice(0, 120) || null, mods: p.bike.mods.trim().slice(0, 1000) || null }));
  } else {
    check(await c.from('rider_cards').delete().eq('user_id', uid));
  }
}

export async function uploadAvatar(uid: string, img: PickedImage): Promise<{ path: string; url?: string }> {
  const c = sb();
  const ext = img.type === 'image/png' ? 'png' : img.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${uid}/avatar-${Date.now()}.${ext}`;
  check(await c.storage.from('avatars').upload(path, img.blob, { contentType: img.type, upsert: false }));
  // The card row may not exist yet during onboarding; it is saved with the rest of the profile.
  await c.from('profiles').update({ avatar_path: path }).eq('id', uid);
  return { path, url: await signedAvatar(path) };
}

export async function deactivateAccount(uid: string) {
  check(await sb().from('profiles').update({ account_status: 'deactivated' }).eq('id', uid));
}

// ---------- Trips --------------------------------------------------------------------------------

export const CATEGORIES = [
  ['weekend_getaway', 'Weekend getaway'], ['nature', 'Nature'], ['trek', 'Trek'], ['bike_ride', 'Bike ride'], ['culture', 'Culture'],
  ['relaxation', 'Relaxation'], ['road_trip', 'Road trip'], ['adventure', 'Adventure'], ['other', 'Other'],
] as const;
export const categoryLabel = (c?: string) => CATEGORIES.find((x) => x[0] === c)?.[1] ?? 'Trip';

type TripRow = {
  id: string; host_id: string; title: string; destination: string; start_date: string; end_date: string; price_per_person_inr: number;
  inclusions: string[]; exclusions: string[]; meeting_point: string | null; category: string; group_size: number; min_age: number; max_age: number | null;
  target_women_percent: number | null; refund_policy: string; photo_paths: string[]; status: Trip['status']; description?: string | null;
  trip_itinerary_days?: { day_number: number; title: string; details: string | null }[];
  host?: { id: string; first_name: string; avatar_path: string | null; is_host: boolean; host_kind: string | null } | null;
};

const TRIP_SELECT = '*, trip_itinerary_days(day_number, title, details), host:profiles!trips_host_id_fkey(id, first_name, avatar_path, is_host, host_kind)';

const coverUrl = (path?: string) => (path ? sb().storage.from('trip-media').getPublicUrl(path).data.publicUrl : undefined);

function toTrip(r: TripRow, spotsTaken = 0, hostAvatarUrl?: string): Trip {
  const days = [...(r.trip_itinerary_days ?? [])].sort((a, b) => a.day_number - b.day_number);
  const vibe: Record<string, string> = { nature: 'Slow', trek: 'Misty hills', bike_ride: 'Rides', culture: 'Heritage', relaxation: 'Slow' };
  return {
    id: r.id, source: 'db', status: r.status, category: r.category,
    dest: r.destination, title: r.title, startDate: r.start_date, endDate: r.end_date, pricePerPerson: r.price_per_person_inr,
    includes: r.inclusions ?? [], excludes: r.exclusions ?? [],
    itinerary: days.map((d) => ({ day: d.title, plan: d.details ?? '' })),
    meetingPoint: r.meeting_point ?? 'Shared in the trip group once you’re accepted',
    hostId: r.host_id, hostName: r.host?.first_name ?? 'Host', hostAvatarUrl,
    hostType: r.host?.host_kind === 'organiser' ? 'Verified organiser' : 'Traveller host',
    hostRating: 0, hostReviews: 0, hostTripsRun: 0,
    groupSize: r.group_size, spotsLeft: Math.max(0, r.group_size - spotsTaken),
    ageRange: [r.min_age, r.max_age ?? 60],
    ratio: { men: 0, women: 0, targetLabel: r.target_women_percent === 100 ? 'Women-only group' : r.target_women_percent ? `Host aims for ${100 - r.target_women_percent}:${r.target_women_percent}` : 'Open to all' },
    memberIds: [], refundRules: r.refund_policy.split(/\n+/).map((x) => x.trim()).filter(Boolean),
    km: 0, drive: '', style: categoryLabel(r.category), vibes: vibe[r.category] ? [vibe[r.category]] : [],
    summary: r.description ?? undefined, coverUrl: coverUrl(r.photo_paths?.[0]),
  };
}

async function hydrate(rows: TripRow[]) {
  const c = sb();
  const ids = rows.map((r) => r.id);
  const [members, avatars] = await Promise.all([
    ids.length ? c.from('trip_members').select('trip_id').in('trip_id', ids).eq('status', 'approved') : Promise.resolve({ data: [] as { trip_id: string }[] }),
    Promise.all(rows.map((r) => (r.host?.avatar_path ? signedAvatar(r.host.avatar_path) : Promise.resolve(undefined)))),
  ]);
  const taken: Record<string, number> = {};
  (members.data ?? []).forEach((m) => { taken[m.trip_id] = (taken[m.trip_id] ?? 0) + 1; });
  return rows.map((r, i) => toTrip(r, taken[r.id] ?? 0, avatars[i]));
}

/** Open and full trips that haven't ended, plus your own pending ones (RLS hides other people's drafts). */
export async function listTrips(): Promise<Trip[]> {
  const today = new Date().toISOString().slice(0, 10);
  const rows = check(await sb().from('trips').select(TRIP_SELECT).in('status', ['open', 'full', 'draft']).gte('end_date', today).order('start_date').limit(100)) as TripRow[];
  return hydrate(rows);
}

export async function getTrip(id: string): Promise<Trip | null> {
  const row = check(await sb().from('trips').select(TRIP_SELECT).eq('id', id).maybeSingle()) as TripRow | null;
  return row ? (await hydrate([row]))[0] : null;
}

export type NewTrip = {
  title: string; destination: string; startDate: string; endDate: string; price: number; groupSize: number; meetingPoint: string;
  category: string; inclusions: string[]; exclusions: string[]; refundPolicy: string; description: string; minAge: number; maxAge?: number;
  itinerary: { title: string; details: string }[];
};

export async function submitTrip(t: NewTrip, cover: PickedImage | null): Promise<{ id: string; coverError?: string }> {
  const c = sb();
  const id = check(await c.rpc('submit_trip', { p: {
    title: t.title, destination: t.destination, start_date: t.startDate, end_date: t.endDate, price_per_person_inr: t.price, group_size: t.groupSize,
    meeting_point: t.meetingPoint, category: t.category, inclusions: t.inclusions, exclusions: t.exclusions, refund_policy: t.refundPolicy,
    description: t.description, min_age: t.minAge, max_age: t.maxAge ?? '', itinerary: t.itinerary,
  } })) as string;
  if (!cover) return { id };
  try {
    const path = `${id}/cover-${Date.now()}.jpg`;
    check(await c.storage.from('trip-media').upload(path, cover.blob, { contentType: cover.type, upsert: false }));
    check(await c.from('trips').update({ photo_paths: [path] }).eq('id', id));
    return { id };
  } catch (e) {
    return { id, coverError: friendly(e) };
  }
}

export async function setTripCover(tripId: string, cover: PickedImage) {
  const c = sb();
  const path = `${tripId}/cover-${Date.now()}.jpg`;
  check(await c.storage.from('trip-media').upload(path, cover.blob, { contentType: cover.type, upsert: false }));
  check(await c.from('trips').update({ photo_paths: [path] }).eq('id', tripId));
  return coverUrl(path);
}

export async function deleteDraftTrip(tripId: string) { check(await sb().from('trips').delete().eq('id', tripId)); }

// ---------- Joining trips -----------------------------------------------------------------------------

export type JoinState = 'requested' | 'approved' | 'declined' | 'left' | 'removed';
export async function myJoinStates(uid: string): Promise<Record<string, JoinState>> {
  const rows = check(await sb().from('trip_members').select('trip_id, status').eq('user_id', uid)) ?? [];
  return Object.fromEntries(rows.map((r: { trip_id: string; status: JoinState }) => [r.trip_id, r.status]));
}
export async function askToJoin(tripId: string, note?: string) { check(await sb().rpc('ask_to_join_trip', { p_trip_id: tripId, p_note: note || null })); }
export async function leaveTrip(tripId: string) { check(await sb().rpc('leave_trip', { p_trip_id: tripId })); }

export type JoinRequest = { userId: string; name: string; status: JoinState; note: string | null; avatarUrl?: string };
export async function tripMembers(tripId: string): Promise<JoinRequest[]> {
  const rows = check(await sb().from('trip_members').select('user_id, status, note, profile:profiles!trip_members_user_id_fkey(first_name, avatar_path)').eq('trip_id', tripId).order('requested_at')) as unknown as
    { user_id: string; status: JoinState; note: string | null; profile: { first_name: string; avatar_path: string | null } | null }[];
  return Promise.all(rows.map(async (r) => ({ userId: r.user_id, status: r.status, note: r.note, name: r.profile?.first_name ?? 'Member', avatarUrl: await signedAvatar(r.profile?.avatar_path) })));
}
export async function decideJoin(tripId: string, userId: string, approve: boolean) { check(await sb().rpc('decide_join_request', { p_trip_id: tripId, p_user_id: userId, p_approve: approve })); }

// ---------- Saved trips ---------------------------------------------------------------------------

export async function listSaved(uid: string): Promise<string[]> {
  return (check(await sb().from('saved_trips').select('trip_id').eq('user_id', uid)) ?? []).map((r: { trip_id: string }) => r.trip_id);
}
export async function setSaved(uid: string, tripId: string, on: boolean) {
  if (on) check(await sb().from('saved_trips').upsert({ user_id: uid, trip_id: tripId }));
  else check(await sb().from('saved_trips').delete().eq('user_id', uid).eq('trip_id', tripId));
}

// ---------- People, requests, connections --------------------------------------------------------

type CardRow = { id: string; first_name: string; avatar_path: string | null; is_public: boolean; is_host: boolean; id_verified: boolean; phone_verified: boolean };
type DetailRow = { user_id: string; bio: string | null; home_city: string | null; occupation: string | null; pace: string | null; travel_styles: string[]; interests: string[]; languages: string[]; places_visited: string[]; budget_min_inr: number | null; budget_max_inr: number | null; featured_places: string[] };

export type Match = { pct: number; top3: string[] };

async function cardsToTravellers(cards: CardRow[]): Promise<Traveller[]> {
  if (!cards.length) return [];
  const c = sb();
  const ids = cards.map((x) => x.id);
  const [details, prompts] = await Promise.all([
    c.from('profile_details').select('*').in('user_id', ids),
    c.from('profile_prompts').select('user_id, prompt, answer, position').in('user_id', ids).order('position'),
  ]);
  const dmap = Object.fromEntries((details.data ?? []).map((d: DetailRow) => [d.user_id, d]));
  const urls = await Promise.all(cards.map((x) => signedAvatar(x.avatar_path)));
  return cards.map((x, i) => {
    const d: DetailRow | undefined = dmap[x.id];
    return {
      id: x.id, real: true, firstName: x.first_name, age: 0, city: d?.home_city ?? '', occupation: d?.occupation ?? '', color: '#999',
      verified: { phone: x.phone_verified, id: x.id_verified, rider: false }, level: 'Explorer', tripsDone: 0,
      styles: d?.travel_styles ?? [], pace: PACE_UI[d?.pace ?? ''] ?? 'Balanced', budget: [d?.budget_min_inr ?? 0, d?.budget_max_inr ?? 0],
      languages: d?.languages ?? [], interests: d?.interests ?? [], pastPlaces: d?.places_visited ?? [],
      prompts: (prompts.data ?? []).filter((p: { user_id: string }) => p.user_id === x.id).map((p: { prompt: string; answer: string }) => ({ q: p.prompt, a: p.answer })),
      photoCount: 0, badges: d?.featured_places ?? [], isPublic: x.is_public || !!d, avatarUrl: urls[i],
      handle: x.first_name.toLowerCase().replace(/[^a-z]/g, '') + '.' + x.id.slice(0, 4),
    } as Traveller;
  });
}

const CARD = 'id, first_name, avatar_path, is_public, is_host, id_verified, phone_verified';

export async function listMembers(uid: string): Promise<Traveller[]> {
  const cards = check(await sb().from('profiles').select(CARD).neq('id', uid).eq('account_status', 'active').order('created_at', { ascending: false }).limit(60)) as CardRow[];
  return cardsToTravellers(cards);
}
export async function getMember(id: string): Promise<Traveller | null> {
  const card = check(await sb().from('profiles').select(CARD).eq('id', id).maybeSingle()) as CardRow | null;
  if (!card) return null;
  const [t] = await cardsToTravellers([card]);
  const age = await sb().rpc('member_age', { p_user_id: id });
  if (typeof age.data === 'number') t.age = age.data;
  return t;
}
export async function matchWith(ids: string[]): Promise<Record<string, Match>> {
  const out: Record<string, Match> = {};
  await Promise.all(ids.map(async (id) => {
    const r = await sb().rpc('compatibility', { p_other: id });
    const row = Array.isArray(r.data) ? r.data[0] : r.data;
    if (row) out[id] = { pct: Math.max(10, Math.min(99, row.score ?? 0)), top3: row.reasons ?? [] };
  }));
  return out;
}

export type Social = { incoming: { id: string; from: string }[]; sent: { id: string; to: string }[]; connected: string[]; blocked: string[]; sentToday: number };
export async function loadSocial(uid: string): Promise<Social> {
  const c = sb();
  const [reqs, conns, blocks] = await Promise.all([
    c.from('sanchari_requests').select('id, from_user, to_user, status, created_at').in('status', ['pending', 'accepted']),
    c.from('connections').select('user_a, user_b'),
    c.from('blocks').select('blocked_id').eq('blocker_id', uid),
  ]);
  if (reqs.error) throw reqs.error;
  const startIST = new Date(); startIST.setUTCHours(-5, -30, 0, 0); // midnight India time
  const rows = (reqs.data ?? []) as { id: string; from_user: string; to_user: string; status: string; created_at: string }[];
  return {
    incoming: rows.filter((r) => r.to_user === uid && r.status === 'pending').map((r) => ({ id: r.id, from: r.from_user })),
    sent: rows.filter((r) => r.from_user === uid && r.status === 'pending').map((r) => ({ id: r.id, to: r.to_user })),
    connected: (conns.data ?? []).map((r: { user_a: string; user_b: string }) => (r.user_a === uid ? r.user_b : r.user_a)),
    blocked: (blocks.data ?? []).map((r: { blocked_id: string }) => r.blocked_id),
    sentToday: rows.filter((r) => r.from_user === uid && new Date(r.created_at) >= startIST).length,
  };
}
export async function sendRequest(uid: string, to: string) { check(await sb().from('sanchari_requests').insert({ from_user: uid, to_user: to })); }
export async function respond(requestId: string, accept: boolean) { check(await sb().rpc('respond_to_request', { p_request_id: requestId, p_accept: accept })); }
export async function withdraw(requestId: string) { check(await sb().rpc('withdraw_request', { p_request_id: requestId })); }
export async function removeConnection(uid: string, other: string) {
  const [a, b] = uid < other ? [uid, other] : [other, uid];
  check(await sb().from('connections').delete().eq('user_a', a).eq('user_b', b));
}
export async function block(uid: string, other: string) { check(await sb().from('blocks').upsert({ blocker_id: uid, blocked_id: other })); }
export async function unblock(uid: string, other: string) { check(await sb().from('blocks').delete().eq('blocker_id', uid).eq('blocked_id', other)); }

export const REPORT_REASONS = [
  ['harassment', 'Harassment or bullying'], ['safety_concern', 'Safety concern'], ['fake_profile', 'Fake profile'], ['spam_or_scam', 'Spam or scam'],
  ['inappropriate_content', 'Inappropriate content'], ['no_refund', 'Host didn’t refund'], ['underage', 'Under 18'], ['other', 'Something else'],
] as const;
export async function report(uid: string, target: { userId?: string; tripId?: string }, reason: string, details: string) {
  check(await sb().from('reports').insert({ reporter_id: uid, reported_user_id: target.userId ?? null, trip_id: target.tripId ?? null, reason, details: details.trim().slice(0, 2000) || null }));
}
