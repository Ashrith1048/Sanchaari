import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { Art } from '@/components/Art';
import { AvatarPicker } from '@/components/Bits';
import { TripRow } from '@/components/TripCard';
import { Avatar, Body, Button, FadeIn, H2, H3, IconButton, Meter, Muted, Notice, Pill, Row, Screen, Sheet, type IconName } from '@/components/ui';
import { handleOf, type Trip } from '@/data/sample';
import { friendly } from '@/lib/db';
import { profileComplete, useStore } from '@/lib/store';
import { supabaseConfigured } from '@/lib/supabase';
import { C, F, R, SH } from '@/theme';

export default function Me() {
  const store = useStore();
  const p = store.profile;
  const [sheet, setSheet] = useState<'' | 'sos' | 'delete' | 'blocked'>('');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  if (!p) return null;
  const email = store.session?.user.email ?? store.demoUser;
  const connections = Object.values(store.requests).filter((v) => v === 'connected').length;
  const savedTrips = store.saved.map((id) => store.findTrip(id)).filter((t): t is Trip => !!t);
  const myTrips = [...new Map([...store.trips, ...store.realTrips].filter((t) => t.hostId === 'me' || (!!store.uid && t.hostId === store.uid)).map((t) => [t.id, t])).values()];
  const checks: [string, boolean][] = [
    ['Profile photo', !!p.avatarUrl],
    ['Name, age and area', !!p.firstName && !!p.age && !!p.city],
    ['A line about you', p.bio.trim().length >= 10],
    ['At least 2 travel styles', p.styles.length >= 2],
    ['3 prompts answered', p.prompts.length === 3 && p.prompts.every((x) => x.a.trim())],
    ['Languages and places', p.languages.length > 0 && p.pastPlaces.length > 0],
  ];
  const pct = Math.round((checks.filter((c) => c[1]).length / checks.length) * 100);

  const run = async (key: string, fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(key); setErr('');
    try { await fn(); } catch (e) { setErr(friendly(e)); store.notify(friendly(e), 'error'); } finally { setBusy(''); }
  };
  const togglePrivacy = () => run('privacy', async () => {
    await store.saveProfile({ ...p, isPublic: !p.isPublic });
    store.notify(!p.isPublic ? 'Your profile is now public: anyone signed in can see your prompts and style.' : 'Your profile is now private: only your Sanchaaris see the details.');
  });
  const signOut = () => run('signout', async () => { await store.signOut(); router.replace('/'); });
  const deleteAccount = () => run('delete', async () => { await store.deleteAccount(); setSheet(''); router.replace('/'); });

  const settings: [IconName, string, () => void, string?][] = [
    ['edit-2', 'Edit profile', () => router.push('/onboarding'), 'edit-profile'],
    ['plus-circle', 'Post a trip', () => router.push('/post-trip'), 'me-post-trip'],
    ['slash', `Blocked people · ${store.blocked.length}`, () => setSheet('blocked'), 'blocked-people'],
    ['book-open', 'Community guidelines', () => router.push('/guidelines'), 'guidelines'],
    ['shield', 'Privacy policy', () => router.push('/privacy'), 'privacy'],
    ['file-text', 'Terms of use', () => router.push('/terms'), 'terms'],
    ['help-circle', 'Help and contact', () => router.push('/help'), 'help'],
  ];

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
            <View style={styles.avatarWrap}><AvatarPicker name={p.firstName} size={88} /></View>
            <Text style={styles.name}>{p.firstName}{p.age ? `, ${p.age}` : ''}</Text>
            <Text style={styles.handle}>{handleOf(p.firstName)}</Text>
            <Muted>{[p.occupation, p.city].filter(Boolean).join(' · ')}</Muted>
            <Row style={{ flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              <Pill tone="accent" icon="mail" label="Email verified" />
              <Pill tone="ink" label={store.isHost ? 'Approved host' : 'Explorer'} />
              <Pill tone="line" icon={p.isPublic ? 'globe' : 'lock'} label={p.isPublic ? 'Public profile' : 'Private profile'} />
            </Row>
          </View>
          <View style={styles.stats}>
            {([[String(myTrips.length), 'Trips posted', () => router.push('/explore')], [String(connections), 'Sanchaaris', () => router.push('/requests')], [String(p.shownBadges.length), 'Badges shown', () => router.push('/badges')], [String(store.saved.length), 'Saved', () => router.push({ pathname: '/explore', params: { f: 'Saved' } })]] as [string, string, () => void][]).map(([n, l, fn], i) => (
              <Pressable key={l} onPress={fn} accessibilityRole="button" accessibilityLabel={`${n} ${l}`} style={[styles.stat, i < 3 && { borderRightWidth: 1, borderRightColor: C.line }]}>
                <Text style={styles.statNum}>{n}</Text><Text style={styles.statLabel}>{l}</Text>
              </Pressable>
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
            <Muted style={{ fontSize: 13 }}>Finish your profile to join trips: a photo, a bio, at least 2 travel styles and 3 prompts. Tap your photo above to add one.</Muted>
            <Button title="Complete profile" onPress={() => router.push('/onboarding')} testID="complete-profile" />
          </>
        ) : null}
      </View>

      {/* Privacy, saved straight away */}
      <View style={[styles.card, SH.sm]}>
        <Row style={{ gap: 12 }}>
          <Feather name={p.isPublic ? 'globe' : 'lock'} size={18} color={C.ink} />
          <View style={{ flex: 1 }}>
            <Text style={styles.settingText}>Public profile</Text>
            <Muted style={{ fontSize: 13 }}>{p.isPublic ? 'Signed-in members can see your prompts, style and places.' : 'Only your Sanchaaris see your prompts, style and places.'}</Muted>
          </View>
          <Switch value={p.isPublic} onValueChange={togglePrivacy} disabled={busy === 'privacy'} accessibilityLabel="Public profile" trackColor={{ true: C.accent, false: C.surface3 }} thumbColor={C.white} testID="privacy-switch" />
        </Row>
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

      {/* Trips you posted */}
      <View style={[styles.card, SH.sm, { gap: 4 }]}>
        <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}><H3>Your trips</H3><Feather name="map" size={16} color={C.ink} /></Row>
        {myTrips.length ? myTrips.map((t) => <TripRow key={t.id} trip={t} />) : <Muted>Trips you post show up here. New hosts’ trips are checked by the team before they go public.</Muted>}
        <Button title="Post a trip" kind="outline" icon="plus" onPress={() => router.push('/post-trip')} style={{ marginTop: 8 }} />
      </View>

      {/* Saved collection */}
      <View style={[styles.card, SH.sm, { gap: 4 }]}>
        <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}><H3>Saved trips</H3><Feather name="bookmark" size={16} color={C.ink} /></Row>
        {savedTrips.length ? savedTrips.map((t) => <TripRow key={t.id} trip={t} />) : <Muted>Tap the bookmark on any trip to keep it here.</Muted>}
      </View>

      {/* Safety */}
      <View style={styles.safety}>
        <Row style={{ gap: 14 }}>
          <Pressable onPress={() => setSheet('sos')} accessibilityRole="button" accessibilityLabel="SOS: what it does" style={styles.sos} testID="sos"><Text style={styles.sosText}>SOS</Text></Pressable>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.safetyTitle}>Safety</Text>
            <Text style={styles.safetyText}>In an emergency, call 112. Tap SOS to see what the trip SOS will do.</Text>
          </View>
        </Row>
        <Button title="Call 112" kind="light" icon="phone" onPress={() => Linking.openURL('tel:112').catch(() => store.notify('Dial 112 from your phone.', 'info'))} />
      </View>

      {/* Settings */}
      <View style={[styles.card, SH.sm, { paddingVertical: 4, gap: 0 }]}>
        {settings.map(([ic, l, fn, id], i) => (
          <Pressable key={l} onPress={fn} style={[styles.setting, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.lineStrong }]} accessibilityRole="button" testID={id}>
            <Feather name={ic} size={17} color={C.ink} />
            <Text style={styles.settingText}>{l}</Text>
            <Feather name="chevron-right" size={17} color={C.muted} />
          </Pressable>
        ))}
      </View>

      <Muted style={{ textAlign: 'center', fontSize: 13 }}>Signed in as {email}{supabaseConfigured ? '' : ' (preview mode)'}</Muted>
      <Notice tone="error" text={sheet ? '' : err} />
      <Button title="Sign out" kind="danger" onPress={signOut} loading={busy === 'signout'} testID="sign-out" />
      <Button title="Delete my account" kind="ghost" onPress={() => setSheet('delete')} testID="delete-account" />

      <Sheet visible={sheet === 'sos'} onClose={() => setSheet('')}>
        <H2>Trip SOS</H2>
        <Body style={{ color: C.inkSoft }}>During a trip, SOS will share your live location with your emergency contacts and the Sanchari team by SMS. That isn’t switched on yet, so it can’t send anything today.</Body>
        <Body style={{ color: C.inkSoft }}>If you’re in danger now, call 112 (India’s emergency number). It works without a SIM balance.</Body>
        <Button title="Call 112" kind="danger" icon="phone" onPress={() => Linking.openURL('tel:112').catch(() => store.notify('Dial 112 from your phone.', 'info'))} />
        <Button title="Safety guidelines" kind="outline" onPress={() => { setSheet(''); router.push('/guidelines'); }} />
      </Sheet>

      <Sheet visible={sheet === 'blocked'} onClose={() => setSheet('')}>
        <H2>Blocked people</H2>
        {store.blocked.length ? store.blocked.map((id) => {
          const t = store.personById(id);
          return (
            <Row key={id} style={{ gap: 12 }}>
              <Avatar name={t.firstName} size={40} uri={t.avatarUrl} ring={false} />
              <Text style={[styles.settingText, { flex: 1 }]}>{t.firstName}</Text>
              <Button title="Unblock" kind="outline" size="sm" loading={busy === 'u' + id} onPress={() => run('u' + id, async () => { await store.unblock(id); store.notify(`${t.firstName} is unblocked.`); })} style={{ minHeight: 44 }} />
            </Row>
          );
        }) : <Muted>You haven’t blocked anyone. You can block from any profile.</Muted>}
        <Button title="Done" kind="outline" onPress={() => setSheet('')} />
      </Sheet>

      <Sheet visible={sheet === 'delete'} onClose={() => setSheet('')}>
        <H2>Delete your account?</H2>
        <Body style={{ color: C.inkSoft }}>Your profile is hidden straight away: nobody can find you, see your trips or send you requests, and you’re signed out on this device.</Body>
        <Body style={{ color: C.inkSoft }}>If you sign in again with the same email, your account comes back. To have your data erased for good, write to us from Help and we’ll remove it.</Body>
        <Notice tone="error" text={err} />
        <Button title="Delete my account" kind="danger" onPress={deleteAccount} loading={busy === 'delete'} testID="confirm-delete" />
        <Button title="Keep my account" kind="outline" onPress={() => setSheet('')} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: F.display, fontSize: 36, lineHeight: 38, letterSpacing: -1.7, color: C.ink },
  card: { backgroundColor: C.white, borderRadius: R.lg, padding: 18, gap: 12, borderWidth: 1, borderColor: C.line },
  avatarWrap: { marginTop: -46, alignSelf: 'flex-start', borderRadius: 50, backgroundColor: C.white, padding: 4, marginBottom: 4 },
  name: { fontFamily: F.display, fontSize: 28, letterSpacing: -1.2, color: C.ink, lineHeight: 30 },
  handle: { fontFamily: F.bodySemi, fontSize: 14, color: C.ink },
  stats: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.line },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 14, gap: 2, minHeight: 56 },
  statNum: { fontFamily: F.display, fontSize: 20, color: C.ink, letterSpacing: -0.6 },
  statLabel: { fontFamily: F.body, fontSize: 11.5, color: C.muted, textAlign: 'center' },
  check: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: C.lineStrong, alignItems: 'center', justifyContent: 'center' },
  checkText: { fontFamily: F.bodyMed, fontSize: 14, color: C.ink },
  kicker: { fontFamily: F.bodySemi, fontSize: 13, color: C.muted },
  promptA: { fontFamily: F.bodyBold, fontSize: 18, lineHeight: 25, color: C.ink, letterSpacing: -0.3 },
  safety: { backgroundColor: C.ink, borderRadius: R.lg, padding: 18, gap: 16 },
  sos: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#E5483B', alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: 'rgba(229,72,59,0.35)' },
  sosText: { fontFamily: F.display, color: C.white, fontSize: 13 },
  safetyTitle: { fontFamily: F.bodyBold, fontSize: 16, color: C.white },
  safetyText: { fontFamily: F.body, fontSize: 13.5, lineHeight: 19, color: '#D9D5CF' },
  setting: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 15, minHeight: 50 },
  settingText: { fontFamily: F.bodySemi, fontSize: 15, color: C.ink, flex: 1 },
});
