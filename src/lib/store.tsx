import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { TRAVELLERS, TRIPS, isSampleTraveller, travellerById, type Traveller, type Trip } from '@/data/sample';
import { compatibility } from '@/lib/compat';
import * as db from '@/lib/db';
import type { PickedImage } from '@/lib/media';
import { supabase } from '@/lib/supabase';

// Two modes:
//  - live: signed in through Supabase. Profile, photos, trips, saves, requests, joins, blocks and reports go to the database.
//  - demo: Supabase isn't configured (local preview). Everything is kept on this device so every button still works.
// Sample travellers and sample trips are never in the database; actions on them are kept on this device in both modes.

export type MyProfile = {
  firstName: string;
  age: string;
  city: string;
  occupation: string;
  bio: string;
  styles: string[];
  pace: 'Relaxed' | 'Balanced' | 'Packed';
  budget: [number, number];
  languages: string[];
  interests: string[];
  pastPlaces: string[];
  prompts: { q: string; a: string }[];
  isPublic: boolean;
  bike?: { name: string; model: string; style: string; mods: string };
  shownBadges: string[];
  avatarPath?: string; // storage path in the avatars bucket (live)
  avatarUrl?: string; // signed URL (live) or data URL (demo)
};

export const EMPTY_PROFILE: MyProfile = {
  firstName: '', age: '', city: 'Bengaluru', occupation: '', bio: '', styles: [], pace: 'Balanced', budget: [4000, 7000],
  languages: ['English'], interests: [], pastPlaces: [], prompts: [], isPublic: false, shownBadges: [],
};

export type RequestState = 'none' | 'sent' | 'connected';
export type JoinState = db.JoinState;
export type Toast = { id: number; text: string; tone: 'ok' | 'error' | 'info' };
const DAILY_LIMIT = 15; // spec Q30

type Result = { ok: boolean; reason?: string };

type Store = {
  ready: boolean;
  mode: 'live' | 'demo';
  session: Session | null;
  uid: string | null;
  demoUser: string | null;
  signedIn: boolean;
  online: boolean;
  profile: MyProfile | null;
  profileLoading: boolean;
  isHost: boolean;
  saveProfile: (p: MyProfile) => Promise<void>;
  uploadAvatar: (img: PickedImage) => Promise<{ path?: string; url: string }>;
  // trips
  trips: Trip[]; // what Explore shows: real trips, or sample trips when there are none
  realTrips: Trip[];
  showingSamples: boolean;
  tripsState: 'loading' | 'ready' | 'error';
  tripsError: string;
  refreshTrips: () => Promise<void>;
  findTrip: (id: string) => Trip | undefined;
  fetchTrip: (id: string) => Promise<Trip | null>;
  postTrip: (t: db.NewTrip, cover: PickedImage | null) => Promise<{ id: string; pending: boolean; coverError?: string }>;
  deleteMyTrip: (id: string) => Promise<void>;
  setTripCover: (id: string, img: PickedImage) => Promise<string | undefined>;
  tripViews: string[];
  viewTrip: (id: string) => void;
  // saved
  saved: string[];
  toggleSave: (tripId: string) => Promise<void>;
  // joining
  joinState: Record<string, JoinState>;
  interests: string[];
  sendTripInterest: (tripId: string, note?: string) => Promise<void>;
  leaveTrip: (tripId: string) => Promise<void>;
  // people
  members: Traveller[];
  personById: (id: string) => Traveller;
  loadPerson: (id: string) => Promise<Traveller | null>;
  matchFor: (t: Traveller) => db.Match;
  requests: Record<string, RequestState>;
  incoming: string[];
  sentToday: number;
  dailyLimit: number;
  sendRequest: (id: string) => Promise<Result>;
  acceptIncoming: (id: string) => Promise<void>;
  declineIncoming: (id: string) => Promise<void>;
  withdrawRequest: (id: string) => Promise<void>;
  removeConnection: (id: string) => Promise<void>;
  blocked: string[];
  block: (id: string) => Promise<void>;
  unblock: (id: string) => Promise<void>;
  report: (target: { userId?: string; tripId?: string }, reason: string, details: string) => Promise<void>;
  refreshSocial: () => Promise<void>;
  // account
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  setDemoUser: (email: string) => void;
  // feedback
  toasts: Toast[];
  notify: (text: string, tone?: Toast['tone']) => void;
};

const Ctx = createContext<Store | null>(null);
const KEY = 'sanchari.v1';
const today = () => new Date().toISOString().slice(0, 10);

type Persisted = {
  profile: MyProfile | null; tripViews: string[]; requests: Record<string, RequestState>; incoming: string[];
  sent: { day: string; count: number }; blocked: string[]; interests: string[]; demoUser: string | null; saved: string[];
  localTrips: Trip[]; reports: { at: string; target: string; reason: string }[];
};

const INITIAL: Persisted = {
  profile: null, tripViews: [], requests: {}, incoming: ['kavya', 'divya'], sent: { day: today(), count: 0 }, blocked: [], interests: [],
  demoUser: null, saved: [], localTrips: [], reports: [],
};

const blobToDataUrl = (b: Blob) => new Promise<string>((resolve, reject) => {
  const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = () => reject(new Error('Could not read the photo.')); r.readAsDataURL(b);
});

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [p, setP] = useState<Persisted>(INITIAL);
  const [online, setOnline] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);
  // live state
  const [liveProfile, setLiveProfile] = useState<MyProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(!!supabase);
  const [isHost, setIsHost] = useState(false);
  const [realTrips, setRealTrips] = useState<Trip[]>([]);
  const [extraTrips, setExtraTrips] = useState<Record<string, Trip>>({});
  const [tripsState, setTripsState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [tripsError, setTripsError] = useState('');
  const [liveSaved, setLiveSaved] = useState<string[]>([]);
  const [liveJoins, setLiveJoins] = useState<Record<string, JoinState>>({});
  const [members, setMembers] = useState<Traveller[]>([]);
  const [extraPeople, setExtraPeople] = useState<Record<string, Traveller>>({});
  const [matches, setMatches] = useState<Record<string, db.Match>>({});
  const [social, setSocial] = useState<db.Social>({ incoming: [], sent: [], connected: [], blocked: [], sentToday: 0 });
  const toastId = useRef(0);

  const uid = session?.user.id ?? null;
  const live = !!supabase && !!uid;

  const notify = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === 'error' ? 5200 : 3200);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) setP((cur) => ({ ...cur, ...JSON.parse(raw) }));
      } catch {}
      if (supabase) {
        try {
          const { data } = await supabase.auth.getSession();
          setSession(data.session);
        } catch {}
        supabase.auth.onAuthStateChange((_e, s) => setSession(s));
      }
      setReady(true);
    })();
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const on = () => setOnline(true), off = () => setOnline(false);
      setOnline(window.navigator.onLine !== false);
      window.addEventListener('online', on); window.addEventListener('offline', off);
      return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
    }
  }, []);

  const update = useCallback((fn: (cur: Persisted) => Persisted) => {
    setP((cur) => {
      const next = fn(cur);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  // ---------- loading live data ----------
  const refreshTrips = useCallback(async () => {
    if (!supabase) { setTripsState('ready'); return; }
    setTripsState((s) => (s === 'ready' ? 'ready' : 'loading'));
    try {
      setRealTrips(await db.listTrips());
      setTripsError('');
      setTripsState('ready');
    } catch (e) {
      setTripsError(db.friendly(e));
      setTripsState('error');
    }
  }, []);

  const refreshSocial = useCallback(async () => {
    if (!supabase || !uid) return;
    try {
      const [s, ms, joins, saved] = await Promise.all([db.loadSocial(uid), db.listMembers(uid), db.myJoinStates(uid), db.listSaved(uid)]);
      setSocial(s); setMembers(ms); setLiveJoins(joins); setLiveSaved(saved);
      const ids = [...new Set([...ms.map((m) => m.id), ...s.incoming.map((x) => x.from), ...s.sent.map((x) => x.to), ...s.connected])];
      const missing = ids.filter((id) => !ms.some((m) => m.id === id));
      if (missing.length) {
        const extra = (await Promise.all(missing.map((id) => db.getMember(id).catch(() => null)))).filter(Boolean) as Traveller[];
        setExtraPeople((cur) => ({ ...cur, ...Object.fromEntries(extra.map((t) => [t.id, t])) }));
      }
      setMatches(await db.matchWith(ids));
    } catch (e) {
      // Shown inline on the lists that depend on it; a toast here would fire on every screen.
      setTripsError((cur) => cur || db.friendly(e));
    }
  }, [uid]);

  useEffect(() => { if (ready) refreshTrips(); }, [ready, uid, refreshTrips]);
  useEffect(() => { if (ready && !supabase) setProfileLoading(false); }, [ready]);

  useEffect(() => {
    if (!ready || !supabase) return;
    if (!uid) { setLiveProfile(null); setIsHost(false); setProfileLoading(false); return; }
    let cancelled = false;
    setProfileLoading(true);
    (async () => {
      try {
        const r = await db.loadMyProfile(uid);
        if (cancelled) return;
        setLiveProfile(r.profile); setIsHost(r.isHost);
        if (r.wasDeactivated) notify('Welcome back. Your account is active again.');
      } catch (e) {
        if (!cancelled) {
          // Fall back to anything saved on this device so the person isn't stuck; saving retries the server.
          setLiveProfile((cur) => cur ?? p.profile);
          notify(db.friendly(e), 'error');
        }
      } finally { if (!cancelled) setProfileLoading(false); }
      refreshSocial();
    })();
    return () => { cancelled = true; };
  }, [ready, uid]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- derived ----------
  const sentToday = live ? social.sentToday : p.sent.day === today() ? p.sent.count : 0;
  const profile = live ? liveProfile : p.profile;
  const sampleOpen = realTrips.filter((t) => t.status === 'open' || t.status === 'full').length === 0;
  const myLocal = live ? [] : p.localTrips;
  const trips = useMemo(() => [...myLocal, ...realTrips, ...(sampleOpen ? TRIPS : [])], [myLocal, realTrips, sampleOpen]);

  const requests = useMemo(() => {
    const r: Record<string, RequestState> = {};
    Object.entries(p.requests).forEach(([k, v]) => { if (isSampleTraveller(k) || !live) r[k] = v; });
    if (live) {
      social.sent.forEach((s) => { r[s.to] = 'sent'; });
      social.connected.forEach((c) => { r[c] = 'connected'; });
    }
    return r;
  }, [p.requests, social, live]);

  const blockedAll = useMemo(() => [...new Set([...p.blocked, ...(live ? social.blocked : [])])], [p.blocked, social.blocked, live]);
  const incoming = useMemo(() => {
    const sample = live ? [] : p.incoming;
    return [...sample, ...(live ? social.incoming.map((x) => x.from) : [])].filter((x) => !blockedAll.includes(x));
  }, [p.incoming, social.incoming, live, blockedAll]);

  const saved = useMemo(() => [...p.saved.filter((id) => !live || !db.isUuid(id)), ...(live ? liveSaved : [])], [p.saved, liveSaved, live]);
  const joinState = useMemo(() => {
    const local: Record<string, JoinState> = Object.fromEntries(p.interests.map((id) => [id, 'requested' as JoinState]));
    return live ? { ...Object.fromEntries(Object.entries(local).filter(([k]) => !db.isUuid(k))), ...liveJoins } : local;
  }, [p.interests, liveJoins, live]);

  const findTrip = useCallback((id: string) => trips.find((t) => t.id === id) ?? realTrips.find((t) => t.id === id) ?? extraTrips[id] ?? TRIPS.find((t) => t.id === id) ?? p.localTrips.find((t) => t.id === id),
    [trips, realTrips, extraTrips, p.localTrips]);

  const personById = useCallback((id: string) => members.find((m) => m.id === id) ?? extraPeople[id] ?? travellerById(id), [members, extraPeople]);

  const need = () => { if (!uid) throw new Error('Sign in first.'); return uid; };

  const value = useMemo<Store>(() => ({
    ready, mode: supabase ? 'live' : 'demo', session, uid, demoUser: p.demoUser,
    signedIn: !!session || (!supabase && !!p.demoUser),
    online, profile, profileLoading, isHost,
    toasts, notify,

    saveProfile: async (next) => {
      if (live) {
        await db.saveMyProfile(uid!, next, liveProfile?.age);
        setLiveProfile(next);
      }
      update((c) => ({ ...c, profile: next }));
    },
    uploadAvatar: async (img) => {
      if (live) {
        const r = await db.uploadAvatar(uid!, img);
        const url = r.url ?? img.uri;
        setLiveProfile((cur) => (cur ? { ...cur, avatarPath: r.path, avatarUrl: url } : cur));
        return { path: r.path, url };
      }
      const url = await blobToDataUrl(img.blob);
      update((c) => ({ ...c, profile: c.profile ? { ...c.profile, avatarUrl: url } : c.profile }));
      return { url };
    },

    trips, realTrips, showingSamples: sampleOpen, tripsState, tripsError, refreshTrips,
    findTrip,
    fetchTrip: async (id) => {
      const have = findTrip(id);
      if (have) return have;
      if (!supabase || !db.isUuid(id)) return null;
      const t = await db.getTrip(id);
      if (t) setExtraTrips((cur) => ({ ...cur, [id]: t }));
      return t;
    },
    postTrip: async (t, cover) => {
      if (live) {
        const r = await db.submitTrip(t, cover);
        await refreshTrips();
        const fresh = await db.getTrip(r.id).catch(() => null);
        if (fresh) setExtraTrips((cur) => ({ ...cur, [r.id]: fresh }));
        return { id: r.id, pending: fresh ? fresh.status === 'draft' : !isHost, coverError: r.coverError };
      }
      const id = 'local-' + Date.now().toString(36);
      const coverUrl = cover ? await blobToDataUrl(cover.blob) : undefined;
      const trip: Trip = {
        id, source: 'db', status: 'draft', dest: t.destination, title: t.title, startDate: t.startDate, endDate: t.endDate, pricePerPerson: t.price,
        includes: t.inclusions, excludes: t.exclusions, itinerary: t.itinerary.map((d) => ({ day: d.title, plan: d.details })), meetingPoint: t.meetingPoint,
        hostId: 'me', hostName: p.profile?.firstName || 'You', hostAvatarUrl: p.profile?.avatarUrl, hostType: 'Traveller host', hostRating: 0, hostReviews: 0, hostTripsRun: 0,
        groupSize: t.groupSize, spotsLeft: t.groupSize, ageRange: [t.minAge, t.maxAge ?? 60], ratio: { men: 0, women: 0, targetLabel: 'Open to all' }, memberIds: [],
        refundRules: t.refundPolicy.split(/\n+/).filter(Boolean), km: 0, drive: '', style: db.categoryLabel(t.category), category: t.category, summary: t.description || undefined, coverUrl,
      };
      update((c) => ({ ...c, localTrips: [trip, ...c.localTrips] }));
      return { id, pending: true };
    },
    deleteMyTrip: async (id) => {
      if (live && db.isUuid(id)) { await db.deleteDraftTrip(id); await refreshTrips(); return; }
      update((c) => ({ ...c, localTrips: c.localTrips.filter((t) => t.id !== id) }));
    },
    setTripCover: async (id, img) => {
      if (live && db.isUuid(id)) {
        const url = await db.setTripCover(id, img);
        await refreshTrips();
        const fresh = await db.getTrip(id).catch(() => null);
        if (fresh) setExtraTrips((cur) => ({ ...cur, [id]: fresh }));
        return url;
      }
      const url = await blobToDataUrl(img.blob);
      update((c) => ({ ...c, localTrips: c.localTrips.map((t) => (t.id === id ? { ...t, coverUrl: url } : t)) }));
      return url;
    },
    tripViews: p.tripViews,
    viewTrip: (id) => update((c) => (c.tripViews.includes(id) ? c : { ...c, tripViews: [...c.tripViews, id] })),

    saved,
    toggleSave: async (tripId) => {
      const on = !saved.includes(tripId);
      if (live && db.isUuid(tripId)) {
        setLiveSaved((cur) => (on ? [...cur, tripId] : cur.filter((x) => x !== tripId)));
        try { await db.setSaved(uid!, tripId, on); }
        catch (e) { setLiveSaved((cur) => (on ? cur.filter((x) => x !== tripId) : [...cur, tripId])); throw e; }
        return;
      }
      update((c) => ({ ...c, saved: on ? [...c.saved, tripId] : c.saved.filter((x) => x !== tripId) }));
    },

    joinState,
    interests: Object.entries(joinState).filter(([, s]) => s === 'requested' || s === 'approved').map(([k]) => k),
    sendTripInterest: async (tripId, note) => {
      if (live && db.isUuid(tripId)) {
        await db.askToJoin(tripId, note);
        setLiveJoins((cur) => ({ ...cur, [tripId]: 'requested' }));
        return;
      }
      update((c) => (c.interests.includes(tripId) ? c : { ...c, interests: [...c.interests, tripId] }));
    },
    leaveTrip: async (tripId) => {
      if (live && db.isUuid(tripId)) { await db.leaveTrip(tripId); setLiveJoins((cur) => ({ ...cur, [tripId]: 'left' })); return; }
      update((c) => ({ ...c, interests: c.interests.filter((x) => x !== tripId) }));
    },

    members, personById,
    loadPerson: async (id) => {
      const have = members.find((m) => m.id === id) ?? extraPeople[id];
      if (have) return have;
      if (isSampleTraveller(id)) return travellerById(id);
      if (!live || !db.isUuid(id)) return null;
      const t = await db.getMember(id);
      if (t) {
        setExtraPeople((cur) => ({ ...cur, [id]: t }));
        db.matchWith([id]).then((m) => setMatches((cur) => ({ ...cur, ...m }))).catch(() => {});
      }
      return t;
    },
    matchFor: (t) => matches[t.id] ?? (profile ? compatibility(profile, t) : { pct: 10, top3: [] }),
    requests, incoming, sentToday, dailyLimit: DAILY_LIMIT,
    sendRequest: async (id) => {
      if (sentToday >= DAILY_LIMIT) return { ok: false, reason: 'limit' };
      if (live && db.isUuid(id)) {
        await db.sendRequest(need(), id);
        await refreshSocial();
        return { ok: true };
      }
      update((c) => ({ ...c, requests: { ...c.requests, [id]: 'sent' }, sent: { day: today(), count: (c.sent.day === today() ? c.sent.count : 0) + 1 } }));
      return { ok: true };
    },
    acceptIncoming: async (id) => {
      const req = social.incoming.find((x) => x.from === id);
      if (live && req) { await db.respond(req.id, true); await refreshSocial(); return; }
      update((c) => ({ ...c, incoming: c.incoming.filter((x) => x !== id), requests: { ...c.requests, [id]: 'connected' } }));
    },
    declineIncoming: async (id) => {
      const req = social.incoming.find((x) => x.from === id);
      if (live && req) { await db.respond(req.id, false); await refreshSocial(); return; }
      update((c) => ({ ...c, incoming: c.incoming.filter((x) => x !== id) }));
    },
    withdrawRequest: async (id) => {
      const req = social.sent.find((x) => x.to === id);
      if (live && req) { await db.withdraw(req.id); await refreshSocial(); return; }
      update((c) => ({ ...c, requests: { ...c.requests, [id]: 'none' } }));
    },
    removeConnection: async (id) => {
      if (live && db.isUuid(id)) { await db.removeConnection(need(), id); await refreshSocial(); return; }
      update((c) => ({ ...c, requests: { ...c.requests, [id]: 'none' } }));
    },
    blocked: blockedAll,
    block: async (id) => {
      if (live && db.isUuid(id)) { await db.block(need(), id); await refreshSocial(); return; }
      update((c) => ({ ...c, blocked: [...new Set([...c.blocked, id])], requests: { ...c.requests, [id]: 'none' }, incoming: c.incoming.filter((x) => x !== id) }));
    },
    unblock: async (id) => {
      if (live && db.isUuid(id)) { await db.unblock(need(), id); await refreshSocial(); return; }
      update((c) => ({ ...c, blocked: c.blocked.filter((x) => x !== id) }));
    },
    report: async (target, reason, details) => {
      const realTarget = (target.userId && db.isUuid(target.userId)) || (target.tripId && db.isUuid(target.tripId));
      if (live && realTarget) {
        await db.report(need(), { userId: target.userId && db.isUuid(target.userId) ? target.userId : undefined, tripId: target.tripId && db.isUuid(target.tripId) ? target.tripId : undefined }, reason, details);
        return;
      }
      update((c) => ({ ...c, reports: [...c.reports, { at: new Date().toISOString(), target: target.userId ?? target.tripId ?? '', reason }] }));
    },
    refreshSocial,

    signOut: async () => {
      try { await supabase?.auth.signOut(); } catch {}
      setLiveProfile(null); setSocial({ incoming: [], sent: [], connected: [], blocked: [], sentToday: 0 }); setLiveSaved([]); setLiveJoins({}); setMembers([]);
      update((c) => ({ ...c, demoUser: null }));
    },
    deleteAccount: async () => {
      if (live) await db.deactivateAccount(uid!);
      try { await supabase?.auth.signOut(); } catch {}
      setLiveProfile(null);
      // Clear everything kept on this device too.
      update(() => ({ ...INITIAL, incoming: [] }));
    },
    setDemoUser: (email) => update((c) => ({ ...c, demoUser: email })),
  }), [ready, session, uid, p, online, profile, profileLoading, isHost, toasts, notify, live, liveProfile, trips, realTrips, sampleOpen, tripsState, tripsError, refreshTrips,
    findTrip, saved, joinState, members, personById, extraPeople, matches, requests, incoming, sentToday, social, blockedAll, refreshSocial, update]); // eslint-disable-line react-hooks/exhaustive-deps

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore must be used inside StoreProvider');
  return v;
}

/** Spec Q8: photo, bio, travel style tags (and later a verified phone) before asking to join a trip. */
export function profileMissing(p: MyProfile | null): string[] {
  if (!p) return ['your profile'];
  const m: string[] = [];
  if (!p.avatarUrl) m.push('a profile photo');
  if (p.bio.trim().length < 10) m.push('a line about you');
  if (p.styles.length < 2) m.push('2 travel styles');
  if (p.prompts.length < 3 || p.prompts.some((x) => !x.a.trim())) m.push('3 prompts');
  return m;
}
export const profileComplete = (p: MyProfile | null) => profileMissing(p).length === 0;

export { TRAVELLERS };
