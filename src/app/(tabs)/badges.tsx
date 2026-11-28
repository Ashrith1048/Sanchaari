import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Stamp, StampLabel } from '@/components/Stamp';
import { Button, FadeIn, H2, Meter, Muted, Ring, Row, Screen, Sheet } from '@/components/ui';
import { friendly } from '@/lib/db';
import { LEVELS, LOCATION_BADGES } from '@/data/sample';
import { useStore } from '@/lib/store';
import { C, F, R, SH } from '@/theme';

const XP_STEPS = [0, 300, 800, 1600];
const MILESTONES = [
  { id: 'First trip', sub: 'Finish your first trip', icon: 'flag', how: 'Join a trip, go on it, and it counts when the host marks the trip finished.' },
  { id: '1,000 km', sub: 'Travel 1,000 km with Sanchari', icon: 'navigation', how: 'Each finished trip adds its distance from Bengaluru. Reach 1,000 km in total to unlock this.' },
  { id: '5,000 km', sub: 'Travel 5,000 km', icon: 'navigation', how: 'Keep going: 5,000 km of finished Sanchari trips in total.' },
  { id: 'Verified Rider', sub: 'Add a bike and ride a trip', icon: 'zap', how: 'Add your bike in your profile (Me → Edit profile), then finish a riding trip. The team checks your licence before the badge shows.' },
] as const;

// Spec section 8. Badges are earned after a trip: location check, or a photo at the spot reviewed by the team.
export default function Badges() {
  const { profile, saveProfile, notify } = useStore();
  const [busy, setBusy] = useState('');
  const [info, setInfo] = useState<{ title: string; text: string } | null>(null);
  if (!profile) return null;
  const tripsDone = 0, reviews = 0;
  const levelIdx = LEVELS.reduce((acc, l, i) => (tripsDone >= l.trips && reviews >= l.reviews ? i : acc), 0);
  const next = LEVELS[levelIdx + 1];
  const earned = new Set(profile.pastPlaces); // preview: places you've been count as earned
  const shown = profile.shownBadges;
  const earnedCount = LOCATION_BADGES.filter((b) => earned.has(b.id)).length;
  const xp = 60 + earnedCount * 40 + profile.prompts.length * 10 + (profile.bio ? 20 : 0);
  const nextXp = XP_STEPS[levelIdx + 1] ?? XP_STEPS[levelIdx];
  const toggleShown = async (id: string, landmark?: string) => {
    if (busy) return;
    if (!earned.has(id)) {
      setInfo({ title: `${id} stamp`, text: `Finish a Sanchari trip to ${id}${landmark ? ` (${landmark})` : ''} to earn this stamp. When the trip ends, we check your location with your permission, or you upload a photo from the spot for the team to review.` });
      return;
    }
    const on = shown.includes(id);
    if (!on && shown.length >= 3) { notify('You can show 3 stamps. Tap one that’s on to remove it first.', 'info'); return; }
    const nextShown = on ? shown.filter((x) => x !== id) : [...shown, id];
    setBusy(id);
    try {
      await saveProfile({ ...profile, shownBadges: nextShown });
      notify(on ? `${id} removed from your profile.` : `${id} now shows on your profile.`);
    } catch (e) { notify(friendly(e), 'error'); } finally { setBusy(''); }
  };

  return (
    <Screen tabs style={{ paddingTop: 12, gap: 22 }}>
      <View style={{ gap: 4 }}>
        <Text style={styles.hi}>Your travel passport</Text>
        <Text style={styles.title}>Badges.</Text>
      </View>

      {/* Level card */}
      <FadeIn>
        <View style={[styles.level, SH.md]}>
          <Row style={{ gap: 18 }}>
            <Ring value={xp / nextXp} size={112} stroke={8} color={C.accent} track={C.surface2}>
              <Text style={styles.xp}>{xp}</Text>
              <Text style={styles.xpLabel}>of {nextXp} XP</Text>
            </Ring>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.kicker}>Current level</Text>
              <Text style={styles.levelName}>{LEVELS[levelIdx].name}</Text>
              {next ? <Text style={styles.small}>{nextXp - xp} XP, {next.trips - tripsDone} trips and {next.reviews - reviews} reviews to {next.name}</Text> : null}
            </View>
          </Row>
          {/* Level path */}
          <View style={styles.path}>
            <View style={styles.pathLine} />
            <Meter value={(levelIdx + xp / nextXp) / (LEVELS.length - 1)} color={C.ink} track="transparent" h={2} style={styles.pathFill} />
            {LEVELS.map((l, i) => (
              <View key={l.name} style={styles.pathStop}>
                <View style={[styles.pathNode, i <= levelIdx && styles.pathNodeOn]}>{i <= levelIdx ? <Feather name="check" size={10} color={C.white} /> : null}</View>
                <Text style={[styles.pathText, i <= levelIdx && { color: C.ink }]}>{l.name}</Text>
              </View>
            ))}
          </View>
          {next ? <View style={styles.perk}><Feather name="gift" size={14} color={C.inkSoft} /><Text style={styles.perkText}>{next.name} unlocks: {next.perk.toLowerCase()}</Text></View> : null}
        </View>
      </FadeIn>

      {/* Place stamps */}
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <View><Text style={styles.h2}>Place stamps</Text><Text style={styles.small}>{earnedCount} of {LOCATION_BADGES.length} collected</Text></View>
        <View style={styles.shownPill}><Text style={styles.shownText}>Showing {shown.length} of 3 on profile</Text></View>
      </Row>
      <View style={styles.grid}>
        {LOCATION_BADGES.map((b, i) => {
          const has = earned.has(b.id);
          const on = shown.includes(b.id);
          return (
            <FadeIn key={b.id} delay={i * 40} style={styles.cell}>
              <Pressable onPress={() => toggleShown(b.id, b.landmark)} style={{ alignItems: 'center', gap: 8 }} accessibilityRole="button" accessibilityLabel={has ? `${b.id} stamp, ${on ? 'shown on profile' : 'not shown'}` : `${b.id} stamp, not earned yet`} accessibilityState={{ selected: on }} testID={`stamp-${b.id}`}>
                <View>
                  {busy === b.id ? <View style={styles.busy}><ActivityIndicator color={C.ink} /></View> : null}
                  <Stamp id={b.id} earned={has} on={on} size={92} rotate={has ? [-6, 4, -2, 5, -4, 2][i % 6] : 0} sub={b.landmark} />
                  {on ? <View style={styles.onBadge}><Feather name="check" size={11} color={C.white} /></View> : null}
                </View>
                <StampLabel title={b.id} sub={has ? b.landmark : 'Complete a trip here'} dim={!has} />
              </Pressable>
            </FadeIn>
          );
        })}
      </View>

      {/* Milestones */}
      <Text style={styles.h2}>Milestones</Text>
      <View style={[styles.list, SH.sm]}>
        {MILESTONES.map((m, i) => (
          <Pressable key={m.id} onPress={() => setInfo({ title: m.id, text: m.how })} accessibilityRole="button" accessibilityLabel={`${m.id}, locked. How to earn it`} style={[styles.ms, i > 0 && styles.msLine]} testID={`milestone-${i}`}>
            <View style={styles.msIcon}><Feather name={m.icon} size={16} color={C.muted} /></View>
            <View style={{ flex: 1 }}><Text style={styles.msTitle}>{m.id}</Text><Text style={styles.small}>{m.sub}</Text></View>
            <Feather name="lock" size={14} color={C.faint} />
          </Pressable>
        ))}
      </View>

      <View style={styles.how}>
        <Text style={styles.msTitle}>How badges are earned</Text>
        <Text style={styles.small}>When a trip ends, Sanchari checks your location (with your permission). If that fails, upload a photo taken at the spot and our team reviews it. Tap an earned stamp to show it on your profile, up to 3.</Text>
        <Text style={[styles.small, { fontSize: 12 }]}>For now, places you picked in your profile count as earned, until trip check-ins go live.</Text>
      </View>

      <Sheet visible={!!info} onClose={() => setInfo(null)}>
        <H2>{info?.title}</H2>
        <Muted>{info?.text}</Muted>
        <Button title="Find a trip" icon="compass" onPress={() => { setInfo(null); router.push('/explore'); }} />
        <Button title="Close" kind="outline" onPress={() => setInfo(null)} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hi: { fontFamily: F.bodySemi, fontSize: 13, color: C.muted },
  title: { fontFamily: F.display, fontSize: 36, lineHeight: 38, letterSpacing: -1.7, color: C.ink },
  level: { backgroundColor: C.white, borderRadius: R.xl, padding: 20, gap: 22, borderWidth: 1, borderColor: C.line },
  xp: { fontFamily: F.display, fontSize: 28, letterSpacing: -1.2, color: C.ink, lineHeight: 30 },
  xpLabel: { fontFamily: F.bodySemi, fontSize: 11, color: C.muted },
  kicker: { fontFamily: F.bodySemi, fontSize: 13, color: C.muted },
  levelName: { fontFamily: F.display, fontSize: 32, letterSpacing: -1.4, color: C.ink, lineHeight: 34 },
  small: { fontFamily: F.body, fontSize: 13, color: C.muted, lineHeight: 19 },
  path: { flexDirection: 'row', justifyContent: 'space-between', position: 'relative' },
  pathLine: { position: 'absolute', top: 9, left: 24, right: 24, height: 2, backgroundColor: C.surface3 },
  pathFill: { position: 'absolute', top: 9, left: 24, right: 24 },
  pathStop: { alignItems: 'center', gap: 6, width: 64 },
  pathNode: { width: 20, height: 20, borderRadius: 10, backgroundColor: C.white, borderWidth: 2, borderColor: C.surface3, alignItems: 'center', justifyContent: 'center' },
  pathNodeOn: { backgroundColor: C.ink, borderColor: C.ink },
  pathText: { fontFamily: F.bodySemi, fontSize: 11.5, color: C.muted },
  perk: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: C.surface2, borderRadius: R.sm, padding: 12 },
  perkText: { fontFamily: F.bodyMed, fontSize: 13, color: C.inkSoft, flex: 1 },
  h2: { fontFamily: F.display, fontSize: 21, letterSpacing: -0.8, color: C.ink },
  shownPill: { borderWidth: 1, borderColor: C.line, borderRadius: R.pill, paddingVertical: 5, paddingHorizontal: 10, backgroundColor: C.white },
  shownText: { fontFamily: F.bodySemi, fontSize: 11.5, color: C.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 22 },
  cell: { width: '33.33%', alignItems: 'center', paddingHorizontal: 4 },
  onBadge: { position: 'absolute', right: 0, top: 2, width: 22, height: 22, borderRadius: 11, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.bg },
  list: { backgroundColor: C.white, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14 },
  ms: { gap: 12, paddingVertical: 13 },
  msLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.lineStrong },
  msIcon: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: C.lineStrong, alignItems: 'center', justifyContent: 'center' },
  msTitle: { fontFamily: F.bodyBold, fontSize: 14.5, color: C.ink },
  busy: { position: 'absolute', zIndex: 2, top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  how: { gap: 6, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 18 },
});
