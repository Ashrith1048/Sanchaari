import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, Eyebrow, H2, H3, Muted, Row, Screen } from '@/components/ui';
import { LEVELS, LOCATION_BADGES } from '@/data/sample';
import { useStore } from '@/lib/store';
import { C, F, R, S } from '@/theme';

// Spec section 8. Badges are earned after a trip: location check, or a photo at the spot reviewed by the team.
export default function Badges() {
  const { profile, saveProfile } = useStore();
  if (!profile) return null;
  const tripsDone = 0, reviews = 0;
  const levelIdx = LEVELS.reduce((acc, l, i) => (tripsDone >= l.trips && reviews >= l.reviews ? i : acc), 0);
  const next = LEVELS[levelIdx + 1];
  const earned = new Set(profile.pastPlaces); // preview: places you've been count as earned
  const shown = profile.shownBadges;

  const toggleShown = (id: string) => {
    if (!earned.has(id)) return;
    const nextShown = shown.includes(id) ? shown.filter((x) => x !== id) : shown.length >= 3 ? shown : [...shown, id];
    saveProfile({ ...profile, shownBadges: nextShown });
  };

  return (
    <Screen style={{ paddingTop: S.lg }}>
      <View style={{ gap: 4 }}><Eyebrow>Your travel passport</Eyebrow><H2>Badges and levels</H2></View>

      <LinearGradient colors={['#2A1F06', '#141A19']} style={styles.level}>
        <Eyebrow style={{ color: C.gold }}>Current level</Eyebrow>
        <Text style={styles.levelName}>{LEVELS[levelIdx].name}</Text>
        {next ? (
          <>
            <View style={styles.track}><View style={[styles.fill, { width: `${Math.min(100, (tripsDone / next.trips) * 100)}%` }]} /></View>
            <Muted>{next.trips - tripsDone} completed trips and {next.reviews - reviews} good reviews to reach {next.name}. Unlocks: {next.perk.toLowerCase()}.</Muted>
          </>
        ) : null}
        <Row style={{ marginTop: S.sm, gap: S.sm }}>
          {LEVELS.map((l, i) => <View key={l.name} style={[styles.step, i <= levelIdx && { backgroundColor: C.gold }]}><Text style={[styles.stepText, i <= levelIdx && { color: C.goldInk }]}>{l.name}</Text></View>)}
        </Row>
      </LinearGradient>

      <Row style={{ justifyContent: 'space-between' }}>
        <H3>Place badges</H3>
        <Muted>Showing {shown.length} of 3 on profile</Muted>
      </Row>
      <View style={styles.grid}>
        {LOCATION_BADGES.map((b) => {
          const has = earned.has(b.id);
          const on = shown.includes(b.id);
          return (
            <Pressable key={b.id} onPress={() => toggleShown(b.id)} style={styles.cell} accessibilityRole="button" accessibilityState={{ selected: on, disabled: !has }}>
              <LinearGradient colors={has ? [b.colors[0], '#0A0E0D'] : [C.surface2, C.surface2]} style={[styles.medal, on && { borderColor: C.gold, borderWidth: 3 }]}>
                <Feather name={has ? 'map-pin' : 'lock'} size={22} color={has ? b.colors[1] : C.faint} />
              </LinearGradient>
              <Text style={[styles.badgeName, !has && { color: C.faint }]}>{b.id}</Text>
              <Muted style={{ fontSize: 11, textAlign: 'center' }} numberOfLines={2}>{has ? b.landmark : 'Complete a trip here'}</Muted>
            </Pressable>
          );
        })}
      </View>
      <Card>
        <H3>How badges are earned</H3>
        <Muted>When a trip ends, Sanchari checks your location (with your permission). If that fails, upload a photo taken at the spot and our team reviews it. Tap an earned badge to show it on your profile (up to 3).</Muted>
        <Muted style={{ fontSize: 12 }}>Preview: places you picked in your profile count as earned so you can try this screen.</Muted>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  level: { borderRadius: R.xl, padding: S.xl, gap: S.sm, borderWidth: 1, borderColor: 'rgba(242,179,61,0.35)' },
  levelName: { fontFamily: F.display, color: C.ink, fontSize: 44, letterSpacing: -1 },
  track: { height: 8, backgroundColor: C.surface3, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: C.gold },
  step: { flex: 1, paddingVertical: 6, borderRadius: R.pill, backgroundColor: C.surface3, alignItems: 'center' },
  stepText: { fontFamily: F.bodySemi, fontSize: 11, color: C.muted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: S.md, justifyContent: 'space-between' },
  cell: { width: '30%', alignItems: 'center', gap: 6 },
  medal: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line },
  badgeName: { fontFamily: F.bodyBold, color: C.ink, fontSize: 13 },
});
