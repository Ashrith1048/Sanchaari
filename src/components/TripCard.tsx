import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Art, seedOf, type ArtVariant } from '@/components/Art';
import { TripArt } from '@/components/Bits';
import { Avatar, FadeIn, Press, Row, Star } from '@/components/ui';
import { rupees, type Trip } from '@/data/sample';
import { friendly } from '@/lib/db';
import { useStore } from '@/lib/store';
import { C, F, R, S, SH } from '@/theme';

export const shortDates = (a: string, b: string) => {
  const d1 = new Date(a + 'T00:00:00'), d2 = new Date(b + 'T00:00:00');
  const m = (d: Date) => d.toLocaleDateString('en-IN', { month: 'short' });
  return m(d1) === m(d2) ? `${d1.getDate()}–${d2.getDate()} ${m(d2)}` : `${d1.getDate()} ${m(d1)} – ${d2.getDate()} ${m(d2)}`;
};
export const nights = (t: Trip) => Math.max(0, Math.round((+new Date(t.endDate) - +new Date(t.startDate)) / 86400000));
export const isWomenOnly = (t: Trip) => t.ratio.targetLabel === 'Women-only group';

// Kept for older imports: a destination art block.
export function DestinationArt({ dest, height = 190, children, radius = R.lg }: { dest: string; height?: number; children?: React.ReactNode; radius?: number }) {
  return <Art dest={dest} style={{ height, borderRadius: radius }}>{children}</Art>;
}

export function SaveButton({ tripId, size = 36, onLight }: { tripId: string; size?: number; onLight?: boolean }) {
  const { saved, toggleSave, signedIn, notify } = useStore();
  const on = saved.includes(tripId);
  const press = async () => {
    if (!signedIn) return router.push('/sign-in');
    try { await toggleSave(tripId); notify(on ? 'Removed from Saved.' : 'Saved. Find it under Saved on the Trips tab.'); }
    catch (e) { notify(friendly(e), 'error'); }
  };
  return (
    <Press accessibilityRole="button" accessibilityLabel={on ? 'Remove from saved' : 'Save trip'} accessibilityState={{ selected: on }} scaleTo={0.85}
      onPress={press} hitSlop={size < 44 ? (44 - size) / 2 : undefined}
      style={[styles.save, { width: size, height: size, borderRadius: size / 2, backgroundColor: on ? C.ink : onLight ? C.white : 'rgba(255,255,255,0.92)' }]}>
      <Feather name="bookmark" size={size * 0.44} color={on ? C.white : C.ink} />
    </Press>
  );
}

/** Host name and photo for any trip (sample traveller or real member). */
export function useHost(trip: Trip) {
  const { personById } = useStore();
  if (trip.source === 'db') return { name: trip.hostName ?? 'Host', avatarUrl: trip.hostAvatarUrl };
  const h = personById(trip.hostId);
  return { name: h.firstName, avatarUrl: h.avatarUrl };
}

/** Small label for sample and pending trips. */
export function TripBadge({ trip }: { trip: Trip }) {
  if (trip.source === 'sample') return <View style={[styles.tag, { backgroundColor: 'rgba(17,17,16,0.78)' }]}><Text style={[styles.tagText, { color: C.white }]}>Sample trip</Text></View>;
  if (trip.status === 'draft') return <View style={[styles.tag, { backgroundColor: C.ink }]}><Text style={[styles.tagText, { color: C.white }]}>Pending review</Text></View>;
  if (trip.status === 'full') return <View style={styles.tag}><Text style={styles.tagText}>Full</Text></View>;
  return null;
}

const HEIGHTS = [176, 228, 268, 204];
export const tileHeight = (t: Trip) => HEIGHTS[Math.floor(seedOf(t.id) * HEIGHTS.length)];
export const tileVariant = (t: Trip, i: number): ArtVariant => (i % 5 === 3 ? 'type' : 'scene');

/** Masonry tile: generated art with a quiet caption underneath. */
export function TripTile({ trip, index = 0, height, variant }: { trip: Trip; index?: number; height?: number; variant?: ArtVariant }) {
  const host = useHost(trip);
  const h = height ?? tileHeight(trip);
  const low = trip.spotsLeft <= 2;
  return (
    <FadeIn delay={Math.min(index, 8) * 60}>
      <Press accessibilityRole="link" accessibilityLabel={`${trip.dest}: ${trip.title}${trip.source === 'sample' ? ' (sample trip)' : ''}`} onPress={() => router.push(`/trip/${trip.id}`)} scaleTo={0.975} style={{ gap: 10 }}>
        <TripArt trip={trip} variant={variant ?? tileVariant(trip, index)} style={[styles.art, { height: h }]}>
          <View style={styles.artTop}>
            <View style={[styles.tag, low && { backgroundColor: C.accent }]}>
              <Text style={[styles.tagText, low && { color: C.white }]}>{trip.spotsLeft === 0 ? 'Full' : trip.spotsLeft === 1 ? '1 spot left' : `${trip.spotsLeft} spots left`}</Text>
            </View>
            <SaveButton tripId={trip.id} size={32} />
          </View>
          <View style={styles.badgeRow}>
            <TripBadge trip={trip} />
            {isWomenOnly(trip) ? <View style={styles.womenTag}><Feather name="shield" size={11} color={C.ink} /><Text style={styles.tagText}>Women-only</Text></View> : null}
          </View>
        </TripArt>
        <View style={{ gap: 3, paddingHorizontal: 2 }}>
          <Text style={styles.title} numberOfLines={2}>{trip.title}</Text>
          <Text style={styles.meta} numberOfLines={1}>{trip.dest} · {shortDates(trip.startDate, trip.endDate)}</Text>
          <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
            <Text style={styles.price}>{rupees(trip.pricePerPerson)}</Text>
            <Row style={{ gap: 5 }}>
              <Avatar name={host.name} uri={host.avatarUrl} size={20} ring={false} />
              {trip.hostRating ? <><Star size={11} /><Text style={styles.rating}>{trip.hostRating.toFixed(1)}</Text></> : <Text style={styles.rating} numberOfLines={1}>{host.name}</Text>}
            </Row>
          </Row>
        </View>
      </Press>
    </FadeIn>
  );
}

/** Two-column masonry (shortest column first). */
export function Masonry({ trips, gap = 14, columns = 2 }: { trips: Trip[]; gap?: number; columns?: number }) {
  const cols: { t: Trip; i: number }[][] = Array.from({ length: columns }, () => []);
  const hs = Array(columns).fill(0);
  trips.forEach((t, i) => {
    const c = hs.indexOf(Math.min(...hs));
    cols[c].push({ t, i });
    hs[c] += tileHeight(t) + 96;
  });
  return (
    <View style={{ flexDirection: 'row', gap }}>
      {cols.map((col, ci) => (
        <View key={ci} style={{ flex: 1, gap: gap + 8 }}>
          {col.map(({ t, i }) => <TripTile key={t.id} trip={t} index={i} />)}
        </View>
      ))}
    </View>
  );
}

/** Horizontal row card (requests context, wall teaser, lists). */
export function TripRow({ trip }: { trip: Trip }) {
  return (
    <Pressable onPress={() => router.push(`/trip/${trip.id}`)} style={styles.row} accessibilityRole="link" accessibilityLabel={`Open trip to ${trip.dest}`}>
      <TripArt trip={trip} style={{ width: 72, height: 72, borderRadius: 14 }} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.title} numberOfLines={1}>{trip.dest}</Text>
        <Text style={styles.meta} numberOfLines={1}>{shortDates(trip.startDate, trip.endDate)} · {rupees(trip.pricePerPerson)}</Text>
        <Text style={styles.meta} numberOfLines={1}>{trip.status === 'draft' ? 'Pending review' : `${trip.spotsLeft} of ${trip.groupSize} spots left`}{trip.source === 'sample' ? ' · Sample' : ''}</Text>
      </View>
      <Feather name="arrow-up-right" size={18} color={C.ink} />
    </Pressable>
  );
}

// Legacy name.
export const TripCard = ({ trip }: { trip: Trip; compact?: boolean }) => <TripTile trip={trip} />;

const styles = StyleSheet.create({
  art: { borderRadius: 18, ...SH.sm },
  artTop: { position: 'absolute', top: 10, left: 10, right: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  tag: { backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: R.pill, paddingVertical: 5, paddingHorizontal: 9 },
  badgeRow: { position: 'absolute', left: 10, bottom: 10, right: 10, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  womenTag: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: R.pill, paddingVertical: 5, paddingHorizontal: 9 },
  tagText: { fontFamily: F.bodyBold, fontSize: 11, color: C.ink },
  save: { alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: F.bodySemi, fontSize: 14.5, lineHeight: 19, color: C.ink, letterSpacing: -0.2 },
  meta: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  price: { fontFamily: F.bodyBold, fontSize: 14, color: C.ink },
  rating: { fontFamily: F.bodySemi, fontSize: 12, color: C.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: 10 },
});
