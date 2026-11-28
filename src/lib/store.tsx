import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { supabase } from '@/lib/supabase';

// Milestone 1: sign-in is real (Supabase email code). Profile, requests and badges are kept on the device
// until the v2 database schema is applied; then these functions switch to Supabase tables.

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
};

export const EMPTY_PROFILE: MyProfile = {
  firstName: '', age: '', city: 'Bengaluru', occupation: '', bio: '', styles: [], pace: 'Balanced', budget: [4000, 7000],
  languages: ['English'], interests: [], pastPlaces: [], prompts: [], isPublic: false, shownBadges: [],
};

export type RequestState = 'none' | 'sent' | 'connected';
const DAILY_LIMIT = 15; // spec Q30

type Store = {
  ready: boolean;
  session: Session | null;
  demoUser: string | null; // used only when Supabase is not configured (local preview)
  signedIn: boolean;
  profile: MyProfile | null;
  saveProfile: (p: MyProfile) => Promise<void>;
  tripViews: string[];
  viewTrip: (id: string) => void;
  requests: Record<string, RequestState>;
  incoming: string[];
  sentToday: number;
  dailyLimit: number;
  sendRequest: (id: string) => { ok: boolean; reason?: string };
  acceptIncoming: (id: string) => void;
  declineIncoming: (id: string) => void;
  removeConnection: (id: string) => void;
  blocked: string[];
  block: (id: string) => void;
  interests: string[];
  sendTripInterest: (tripId: string) => void;
  saved: string[]; // saved trips, shown as the "Saved" collection
  toggleSave: (tripId: string) => void;
  signOut: () => Promise<void>;
  setDemoUser: (email: string) => void;
};

const Ctx = createContext<Store | null>(null);
const KEY = 'sanchari.v1';
const today = () => new Date().toISOString().slice(0, 10);

type Persisted = {
  profile: MyProfile | null; tripViews: string[]; requests: Record<string, RequestState>; incoming: string[];
  sent: { day: string; count: number }; blocked: string[]; interests: string[]; demoUser: string | null; saved: string[];
};

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [p, setP] = useState<Persisted>({
    profile: null, tripViews: [], requests: {}, incoming: ['kavya', 'divya'], sent: { day: today(), count: 0 }, blocked: [], interests: [], demoUser: null, saved: [],
  });

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) setP((cur) => ({ ...cur, ...JSON.parse(raw) }));
      } catch {}
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        setSession(data.session);
        supabase.auth.onAuthStateChange((_e, s) => setSession(s));
      }
      setReady(true);
    })();
  }, []);

  const update = useCallback((fn: (cur: Persisted) => Persisted) => {
    setP((cur) => {
      const next = fn(cur);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const sentToday = p.sent.day === today() ? p.sent.count : 0;

  const value = useMemo<Store>(() => ({
    ready, session, demoUser: p.demoUser,
    signedIn: !!session || !!p.demoUser,
    profile: p.profile,
    saveProfile: async (profile) => update((c) => ({ ...c, profile })),
    tripViews: p.tripViews,
    viewTrip: (id) => update((c) => (c.tripViews.includes(id) ? c : { ...c, tripViews: [...c.tripViews, id] })),
    requests: p.requests,
    incoming: p.incoming.filter((x) => !p.blocked.includes(x)),
    sentToday, dailyLimit: DAILY_LIMIT,
    sendRequest: (id) => {
      if (sentToday >= DAILY_LIMIT) return { ok: false, reason: 'limit' };
      update((c) => ({ ...c, requests: { ...c.requests, [id]: 'sent' }, sent: { day: today(), count: (c.sent.day === today() ? c.sent.count : 0) + 1 } }));
      return { ok: true };
    },
    acceptIncoming: (id) => update((c) => ({ ...c, incoming: c.incoming.filter((x) => x !== id), requests: { ...c.requests, [id]: 'connected' } })),
    declineIncoming: (id) => update((c) => ({ ...c, incoming: c.incoming.filter((x) => x !== id) })),
    removeConnection: (id) => update((c) => ({ ...c, requests: { ...c.requests, [id]: 'none' } })),
    blocked: p.blocked,
    block: (id) => update((c) => ({ ...c, blocked: [...new Set([...c.blocked, id])], requests: { ...c.requests, [id]: 'none' }, incoming: c.incoming.filter((x) => x !== id) })),
    interests: p.interests,
    sendTripInterest: (tripId) => update((c) => (c.interests.includes(tripId) ? c : { ...c, interests: [...c.interests, tripId] })),
    saved: p.saved ?? [],
    toggleSave: (tripId) => update((c) => { const cur = c.saved ?? []; return { ...c, saved: cur.includes(tripId) ? cur.filter((x) => x !== tripId) : [...cur, tripId] }; }),
    signOut: async () => { await supabase?.auth.signOut(); update((c) => ({ ...c, demoUser: null })); },
    setDemoUser: (email) => update((c) => ({ ...c, demoUser: email })),
  }), [ready, session, p, sentToday, update]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore must be used inside StoreProvider');
  return v;
}

export function profileComplete(p: MyProfile | null) {
  // Spec Q8: photo, bio, travel style tags and a verified contact before sending trip interest.
  // Photo upload arrives with the storage bucket in the next milestone.
  return !!p && !!p.firstName && p.bio.trim().length >= 10 && p.styles.length >= 2 && p.prompts.length === 3;
}
