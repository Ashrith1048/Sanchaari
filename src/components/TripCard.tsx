import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Art, seedOf, type ArtVariant } from '@/components/Art';
import { Avatar, FadeIn, Press, Row, Star } from '@/components/ui';
import { rupees, travellerById, type Trip } from '@/data/sample';
import { useStore } from '@/lib/store';
import { C, F, R, S, SH } from '@/theme';

export const shortDates = (a: string, b: string) => {
  const d1 = new Date(a + 'T00:00:00'), d2 = new Date(b + 'T00:00:00');
  const m = (d: Date) => d.toLocaleDateString('en-IN', { month: 'short' });
  return m(d1) === m(d2) ? `${d1.getDate()}–${d2.getDate()} ${m(d2)}` : `${d1.getDate()} ${m(d1)} – ${d2.getDate()} ${m(d2)}`;
};
export const nights = (t: Trip) => Math.round((+new Date(t.endDate) - +new Date(t.startDate)) / 86400000);
export const isWomenOnly = (t: Trip) => t.ratio.targetLabel === 'Women-only group';

// Kept for older imports: a destination art block.
export function DestinationArt({ dest, height = 190, children, radius = R.lg }: { dest: string; height?: number; children?: React.ReactNode; radius?: number }) {
  return <Art dest={dest} style={{ height, borderRadius: radius }}>{children}</Art>;
}

export function SaveButton({ tripId, size = 34, onLight }: { tripId: string; size?: number; onLight?: boolean }) {
  const { saved, toggleSave, signedIn } = useStore();
  const on = saved.includes(tripId);
  return (
    <Press accessibilityRole="button" accessibilityLabel={on ? 'Remove from saved' : 'Save trip'} scaleTo={0.85}
      onPress={() => (signedIn ? toggleSave(tripId) : router.push('/sign-in'))}
      style={[styles.save, { width: size, height: size, borderRadius: size / 2, backgroundColor: on ? C.ink : onLight ? C.white : 'rgba(255,255,255,0.92)' }]}>
      <Feather name="bookmark" size={size * 0.44} color={on ? C.white : C.ink} />
    </Press>
  );
}

const HEIGHTS = [176, 228, 268, 204];
export const tileHeight = (t: Trip) => HEIGHTS[Math.floor(seedOf(t.id) * HEIGHTS.length)];
export const tileVariant = (t: Trip, i: number): ArtVariant => (i % 5 === 3 ? 'type' : 'scene');

/** Masonry tile: generated art with a quiet caption underneath. */
export function TripTile({ trip, index = 0, height, variant }: { trip: Trip; index?: number; height?: number; variant?: ArtVariant }) {
  const host = travellerById(trip.hostId);
  const h = height ?? tileHeight(trip);
  const low = trip.spotsLeft <= 2;
  return (
    <FadeIn delay={Math.min(index, 8) * 60}>
      <Press accessibilityRole="link" accessibilityLabel={`${trip.dest}: ${trip.title}`} onPress={() => router.push(`/trip/${trip.id}`)} scaleTo={0.975} style={{ gap: 10 }}>
        <Art dest={trip.dest} seed={trip.id} variant={variant ?? tileVariant(trip, index)} style={[styles.art, { height: h }]}>
          <View style={styles.artTop}>
            <View style={[styles.tag, low && { backgroundColor: C.accent }]}>
              <Text style={[styles.tagText, low && { color: C.white }]}>{trip.spotsLeft === 1 ? '1 spot left' : `${trip.spotsLeft} spots left`}</Text>
            </View>
            <SaveButton tripId={trip.id} size={32} />
          </View>
          {isWomenOnly(trip) ? <View style={styles.womenTag}><Feather name="shield" size={11} color={C.ink} /><Text style={styles.tagText}>Women-only</Text></View> : null}
        </Art>
        <View style={{ gap: 3, paddingHorizontal: 2 }}>
          <Text style={styles.title} numberOfLines={2}>{trip.title}</Text>
          <Text style={styles.meta} numberOfLines={1}>{trip.dest} · {shortDates(trip.startDate, trip.endDate)}</Text>
          <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
            <Text style={styles.price}>{rupees(trip.pricePerPerson)}</Text>
            <Row style={{ gap: 5 }}>
              <Avatar name={host.firstName} size={20} ring={false} />
              <Star size={11} />
              <Text style={styles.rating}>{trip.hostRating.toFixed(1)}</Text>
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
    <Pressable onPress={() => router.push(`/trip/${trip.id}`)} style={styles.row} accessibilityRole="link">
      <Art dest={trip.dest} seed={trip.id} style={{ width: 72, height: 72, borderRadius: 14 }} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.title} numberOfLines={1}>{trip.dest}</Text>
        <Text style={styles.meta} numberOfLines={1}>{shortDates(trip.startDate, trip.endDate)} · {rupees(trip.pricePerPerson)}</Text>
        <Text style={styles.meta} numberOfLines={1}>{trip.spotsLeft} of {trip.groupSize} spots left</Text>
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
  womenTag: { position: 'absolute', left: 10, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: R.pill, paddingVertical: 5, paddingHorizontal: 9 },
  tagText: { fontFamily: F.bodyBold, fontSize: 11, color: C.ink },
  save: { alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: F.bodySemi, fontSize: 14.5, lineHeight: 19, color: C.ink, letterSpacing: -0.2 },
  meta: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  price: { fontFamily: F.bodyBold, fontSize: 14, color: C.ink },
  rating: { fontFamily: F.bodySemi, fontSize: 12, color: C.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: 10 },
});
