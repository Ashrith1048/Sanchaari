import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Art } from '@/components/Art';
import { TripRow } from '@/components/TripCard';
import { Avatar, Button, FadeIn, H3, IconButton, Meter, Muted, Pill, Row, Screen, type IconName } from '@/components/ui';
import { handleOf, tripById } from '@/data/sample';
import { profileComplete, useStore } from '@/lib/store';
import { supabaseConfigured } from '@/lib/supabase';
import { C, F, R, SH } from '@/theme';

export default function Me() {
  const store = useStore();
  const p = store.profile;
  if (!p) return null;
  const email = store.session?.user.email ?? store.demoUser;
  const connections = Object.values(store.requests).filter((v) => v === 'connected').length;
  const savedTrips = store.saved.map((id) => tripById(id)).filter(Boolean);
  const checks: [string, boolean][] = [
    ['Name, age and area', !!p.firstName && !!p.age && !!p.city],
    ['A line about you', p.bio.trim().length >= 10],
    ['At least 2 travel styles', p.styles.length >= 2],
    ['3 prompts answered', p.prompts.length === 3 && p.prompts.every((x) => x.a.trim())],
    ['Languages and places', p.languages.length > 0 && p.pastPlaces.length > 0],
    ['Profile photo (next build)', false],
  ];
  const pct = Math.round((checks.filter((c) => c[1]).length / checks.length) * 100);

  return (
    <Screen tabs style={{ paddingTop: 12, gap: 20 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={styles.title}>Profile.</Text>
        <IconButton name="edit-2" label="Edit profile" onPress={() => router.push('/onboarding')} />
      </Row>

      <FadeIn>
        <View style={[styles.card, SH.md, { padding: 0, overflow: 'hidden' }]}>
          <Art dest={p.pastPlaces[0] ?? 'Bengaluru'} seed={p.firstName + 'me'} style={{ height: 120 }} />
          <View style={{ padding: 18, paddingTop: 0, gap: 6 }}>
            <View style={styles.avatarWrap}><Avatar name={p.firstName} size={84} /></View>
            <Text style={styles.name}>{p.firstName}{p.age ? `, ${p.age}` : ''}</Text>
            <Text style={styles.handle}>{handleOf(p.firstName)}</Text>
            <Muted>{[p.occupation, p.city].filter(Boolean).join(' · ')}</Muted>
            <Row style={{ flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              <Pill tone="accent" icon="mail" label="Email verified" />
              <Pill tone="ink" label="Explorer" />
              <Pill tone="line" icon={p.isPublic ? 'globe' : 'lock'} label={p.isPublic ? 'Public profile' : 'Private profile'} />
            </Row>
          </View>
          <View style={styles.stats}>
            {[['0', 'Trips'], [String(connections), 'Sanchaaris'], [String(p.shownBadges.length), 'Badges shown'], [String(store.saved.length), 'Saved']].map(([n, l], i) => (
              <View key={l} style={[styles.stat, i < 3 && { borderRightWidth: 1, borderRightColor: C.line }]}>
                <Text style={styles.statNum}>{n}</Text><Text style={styles.statLabel}>{l}</Text>
              </View>
            ))}
          </View>
        </View>
      </FadeIn>

      {/* Completion */}
      <View style={[styles.card, SH.sm]}>
        <Row style={{ justifyContent: 'space-between' }}>
          <H3>Profile {pct}% complete</H3>
          <Text style={[styles.statLabel, { color: C.accent, fontFamily: F.bodyBold }]}>{checks.filter((c) => c[1]).length}/{checks.length}</Text>
        </Row>
        <Meter value={pct / 100} color={C.accent} />
        <View style={{ gap: 9 }}>
          {checks.map(([l, ok]) => (
            <Row key={l} style={{ gap: 10 }}>
              <View style={[styles.check, ok && { backgroundColor: C.accent, borderColor: C.accent }]}>{ok ? <Feather name="check" size={11} color={C.white} /> : null}</View>
              <Text style={[styles.checkText, !ok && { color: C.muted }]}>{l}</Text>
            </Row>
          ))}
        </View>
        {!profileComplete(p) ? (
          <>
            <Muted style={{ fontSize: 13 }}>Finish your profile to join trips: a bio, at least 2 travel styles and 3 prompts.</Muted>
            <Button title="Complete profile" onPress={() => router.push('/onboarding')} />
          </>
        ) : null}
      </View>

      {p.prompts.length ? (
        <View style={{ gap: 10 }}>
          {p.prompts.map((x) => (
            <View key={x.q} style={[styles.card, SH.sm, { gap: 6 }]}>
              <Text style={styles.kicker}>{x.q}</Text>
              <Text style={styles.promptA}>{x.a || '—'}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={[styles.card, SH.sm]}>
        <H3>Travel style</H3>
        <Row style={{ flexWrap: 'wrap', gap: 6 }}>{p.styles.map((s) => <Pill key={s} tone="line" label={s} />)}<Pill tone="ink" label={`${p.pace} pace`} /></Row>
        <Muted>Budget ₹{p.budget[0].toLocaleString('en-IN')}–{p.budget[1].toLocaleString('en-IN')} · Speaks {p.languages.join(', ')}</Muted>
      </View>

      {p.bike?.name ? (
        <View style={[styles.card, SH.sm]}>
          <Text style={styles.kicker}>Rider card</Text>
          <H3>“{p.bike.name}” · {p.bike.model}</H3>
          <Muted>{p.bike.style}{p.bike.mods ? ` · ${p.bike.mods}` : ''}</Muted>
        </View>
      ) : null}

      {/* Saved collection */}
      <View style={[styles.card, SH.sm, { gap: 4 }]}>
        <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}><H3>Saved trips</H3><Feather name="bookmark" size={16} color={C.ink} /></Row>
        {savedTrips.length ? savedTrips.map((t) => <TripRow key={t!.id} trip={t!} />) : <Muted>Trips you bookmark show up here as a collection.</Muted>}
      </View>

      {/* Safety */}
      <View style={styles.safety}>
        <Row style={{ gap: 14 }}>
          <View style={styles.sos}><Text style={styles.sosText}>SOS</Text></View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.safetyTitle}>Safety</Text>
            <Text style={styles.safetyText}>Emergency contacts and the trip SOS button arrive in the next build. In an emergency, call 112.</Text>
          </View>
        </Row>
        <Button title="Call 112" kind="light" icon="phone" onPress={() => Linking.openURL('tel:112').catch(() => {})} />
      </View>

      {/* Settings */}
      <View style={[styles.card, SH.sm, { paddingVertical: 4, gap: 0 }]}>
        {([
          ['edit-2', 'Edit profile', () => router.push('/onboarding')],
          [p.isPublic ? 'globe' : 'lock', `Privacy · ${p.isPublic ? 'Public' : 'Private'}`, () => router.push('/onboarding')],
          ['book-open', 'Community guidelines', () => {}],
          ['help-circle', 'Help · 9 AM to 6 PM', () => {}],
        ] as [IconName, string, () => void][]).map(([ic, l, fn], i) => (
          <Pressable key={l} onPress={fn} style={[styles.setting, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.lineStrong }]} accessibilityRole="button">
            <Feather name={ic} size={17} color={C.ink} />
            <Text style={styles.settingText}>{l}</Text>
            <Feather name="chevron-right" size={17} color={C.muted} />
          </Pressable>
        ))}
      </View>

      <Muted style={{ textAlign: 'center', fontSize: 13 }}>Signed in as {email}{supabaseConfigured ? '' : ' (preview mode)'}</Muted>
      <Button title="Sign out" kind="danger" onPress={async () => { await store.signOut(); router.replace('/'); }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: F.display, fontSize: 36, lineHeight: 38, letterSpacing: -1.7, color: C.ink },
  card: { backgroundColor: C.white, borderRadius: R.lg, padding: 18, gap: 12, borderWidth: 1, borderColor: C.line },
  avatarWrap: { marginTop: -44, alignSelf: 'flex-start', borderRadius: 50, backgroundColor: C.white, padding: 4, marginBottom: 4 },
  name: { fontFamily: F.display, fontSize: 28, letterSpacing: -1.2, color: C.ink, lineHeight: 30 },
  handle: { fontFamily: F.bodySemi, fontSize: 14, color: C.ink },
  stats: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.line },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 14, gap: 2 },
  statNum: { fontFamily: F.display, fontSize: 20, color: C.ink, letterSpacing: -0.6 },
  statLabel: { fontFamily: F.body, fontSize: 11.5, color: C.muted },
  check: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: C.lineStrong, alignItems: 'center', justifyContent: 'center' },
  checkText: { fontFamily: F.bodyMed, fontSize: 14, color: C.ink },
  kicker: { fontFamily: F.bodySemi, fontSize: 13, color: C.muted },
  promptA: { fontFamily: F.bodyBold, fontSize: 18, lineHeight: 25, color: C.ink, letterSpacing: -0.3 },
  safety: { backgroundColor: C.ink, borderRadius: R.lg, padding: 18, gap: 16 },
  sos: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#E5483B', alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: 'rgba(229,72,59,0.35)' },
  sosText: { fontFamily: F.display, color: C.white, fontSize: 13 },
  safetyTitle: { fontFamily: F.bodyBold, fontSize: 16, color: C.white },
  safetyText: { fontFamily: F.body, fontSize: 13.5, lineHeight: 19, color: '#D9D5CF' },
  setting: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 15 },
  settingText: { flex: 1, fontFamily: F.bodySemi, fontSize: 15, color: C.ink },
});
