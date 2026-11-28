import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar, Muted, Pill, Row } from '@/components/ui';
import { fmtDates, rupees, travellerById, type Trip } from '@/data/sample';
import { C, DEST_GRADIENT, F, R, S } from '@/theme';

export function DestinationArt({ dest, height = 190, children, radius = R.lg }: { dest: string; height?: number; children?: React.ReactNode; radius?: number }) {
  const g = DEST_GRADIENT[dest] ?? ['#1A2220', '#2A3532', '#0A0E0D'];
  return (
    <LinearGradient colors={g} start={{ x: 0, y: 0 }} end={{ x: 0.6, y: 1 }} style={{ height, borderRadius: radius, overflow: 'hidden', padding: S.lg, justifyContent: 'space-between' }}>
      {/* Ridge lines: a stand-in for trip photography */}
      <View style={[styles.ridge, { bottom: -height * 0.35, left: -40, width: height * 1.6, height: height * 0.9, backgroundColor: 'rgba(0,0,0,0.22)' }]} />
      <View style={[styles.ridge, { bottom: -height * 0.45, right: -60, width: height * 1.8, height: height * 0.9, backgroundColor: 'rgba(0,0,0,0.32)' }]} />
      <LinearGradient colors={['transparent', 'rgba(0,0,0,0.55)']} style={StyleSheet.absoluteFill} />
      {children}
    </LinearGradient>
  );
}

export function TripCard({ trip, compact }: { trip: Trip; compact?: boolean }) {
  const host = travellerById(trip.hostId);
  return (
    <Pressable accessibilityRole="link" onPress={() => router.push(`/trip/${trip.id}`)} style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.99 }] }]}>
      <DestinationArt dest={trip.dest} height={compact ? 150 : 190} radius={0}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={styles.glass}><Text style={styles.glassText}>{trip.style}</Text></View>
          <View style={styles.glass}><Text style={styles.glassText}>{trip.spotsLeft} spots left</Text></View>
        </Row>
        <View>
          <Text style={styles.dest}>{trip.dest}</Text>
          <Text style={styles.meta}>{fmtDates(trip.startDate, trip.endDate)} · {trip.km} km from Bengaluru</Text>
        </View>
      </DestinationArt>
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>{trip.title}</Text>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row>
            <Avatar name={host.firstName} color={host.color} size={30} />
            <View>
              <Text style={styles.host}>{host.firstName} · {trip.hostRating.toFixed(1)} ★</Text>
              <Muted style={{ fontSize: 12 }}>{trip.hostType}</Muted>
            </View>
          </Row>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.price}>{rupees(trip.pricePerPerson)}</Text>
            <Muted style={{ fontSize: 12 }}>per person</Muted>
          </View>
        </Row>
        <Row style={{ flexWrap: 'wrap' }}>
          <Pill tone="green" label={trip.hostType === 'Verified organiser' ? 'Verified organiser' : 'Approved host'} />
          <Pill label={`${trip.memberIds.length} going`} />
          {trip.ratio.targetLabel === 'Women-only group' ? <Pill tone="gold" label="Women-only" /> : null}
        </Row>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  ridge: { position: 'absolute', borderTopLeftRadius: 999, borderTopRightRadius: 999, transform: [{ rotate: '-8deg' }] },
  glass: { backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: R.pill, paddingVertical: 5, paddingHorizontal: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' },
  glassText: { color: '#fff', fontFamily: F.bodySemi, fontSize: 12 },
  dest: { color: '#fff', fontFamily: F.display, fontSize: 38, letterSpacing: -1, lineHeight: 40 },
  meta: { color: 'rgba(255,255,255,0.86)', fontFamily: F.bodyMed, fontSize: 13, marginTop: 2 },
  body: { padding: S.lg, gap: S.md },
  title: { color: C.ink, fontFamily: F.bodyBold, fontSize: 16.5, lineHeight: 22 },
  host: { color: C.ink, fontFamily: F.bodySemi, fontSize: 13.5 },
  price: { color: C.gold, fontFamily: F.display, fontSize: 20 },
});
