import Feather from '@expo/vector-icons/Feather';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Avatar, Body, Button, Card, Eyebrow, H2, H3, Muted, Pill, Row, Screen } from '@/components/ui';
import { LOCATION_BADGES, TRAVELLERS } from '@/data/sample';
import { compatibility } from '@/lib/compat';
import { useStore } from '@/lib/store';
import { C, F, R, S } from '@/theme';

export default function Person() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = TRAVELLERS.find((x) => x.id === String(id));
  const store = useStore();
  const [msg, setMsg] = useState('');
  const [confirmBlock, setConfirmBlock] = useState(false);
  if (!t || !store.profile) return <Screen><H2>Traveller not found</H2></Screen>;
  const c = compatibility(store.profile, t);
  const state = store.requests[t.id] ?? 'none';
  const unlocked = state === 'connected' || t.isPublic;

  const send = () => {
    const r = store.sendRequest(t.id);
    setMsg(r.ok ? `Request sent. ${t.firstName} sees your photo, first name, badges and your ${c.pct}% match.` : `You've used all ${store.dailyLimit} requests for today. You can send more tomorrow.`);
  };

  return (
    <Screen>
      <Button title="← Back" kind="ghost" onPress={() => (router.canGoBack() ? router.back() : router.replace('/people'))} style={{ alignSelf: 'flex-start', minHeight: 40, paddingHorizontal: 14, marginTop: S.sm }} />
      <View style={{ alignItems: 'center', gap: S.sm }}>
        <Avatar name={t.firstName} color={t.color} size={108} ring={C.gold} />
        <H2>{t.firstName}, {t.age}</H2>
        <Muted>{t.occupation} · {t.city}</Muted>
        <Row style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
          {t.verified.phone ? <Pill tone="green" label="Phone verified" /> : null}
          {t.verified.id ? <Pill tone="green" label="ID verified" /> : null}
          {t.verified.rider ? <Pill tone="gold" label="Verified Rider" /> : null}
          <Pill label={`${t.level} · ${t.tripsDone} trips`} />
        </Row>
      </View>

      <Card style={styles.match}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View><Eyebrow>Travel match</Eyebrow><Text style={styles.pct}>{c.pct}%</Text></View>
          <View style={{ flex: 1, alignItems: 'flex-end', gap: 6 }}>{c.top3.map((r) => <Text key={r} style={styles.reason}>✓ {r}</Text>)}</View>
        </Row>
      </Card>

      <Row style={{ gap: S.sm }}>
        {t.badges.map((b) => {
          const meta = LOCATION_BADGES.find((x) => x.id === b);
          return (
            <View key={b} style={[styles.badge, { borderColor: meta ? meta.colors[1] : C.gold }]}>
              <Feather name={meta ? 'map-pin' : 'award'} size={16} color={meta ? meta.colors[1] : C.gold} />
              <Text style={styles.badgeText} numberOfLines={1}>{b}</Text>
            </View>
          );
        })}
      </Row>

      {state === 'none' && <Button title="Send Sanchari request" onPress={send} />}
      {state === 'sent' && <Button title="Request sent" kind="ghost" disabled />}
      {state === 'connected' && <Button title="Remove Sanchaari" kind="ghost" onPress={() => { store.removeConnection(t.id); setMsg(`Removed. ${t.firstName} isn't notified.`); }} />}
      {msg ? <Muted style={{ textAlign: 'center' }}>{msg}</Muted> : null}

      {unlocked ? (
        <>
          <Card>{t.prompts.map((p) => <View key={p.q} style={{ gap: 4 }}><Muted>{p.q}</Muted><Body style={{ fontFamily: F.displaySemi, fontSize: 19, lineHeight: 25 }}>{p.a}</Body></View>)}</Card>
          <Card>
            <H3>Travel style</H3>
            <Row style={{ flexWrap: 'wrap' }}>{t.styles.map((s) => <Pill key={s} label={s} />)}<Pill tone="gold" label={`${t.pace} pace`} /></Row>
            <Muted>Budget ₹{t.budget[0].toLocaleString('en-IN')}–{t.budget[1].toLocaleString('en-IN')} · Speaks {t.languages.join(', ')}</Muted>
            <Muted>Been to {t.pastPlaces.join(', ')}</Muted>
          </Card>
          {t.bike ? (
            <Card style={{ borderColor: C.gold }}>
              <Row style={{ justifyContent: 'space-between' }}><Eyebrow style={{ color: C.gold }}>Rider card</Eyebrow><Muted>♥ {t.bike.likes}</Muted></Row>
              <H3>“{t.bike.name}” · {t.bike.model}</H3>
              <Muted>{t.bike.style} · {t.bike.mods.join(', ')}</Muted>
            </Card>
          ) : null}
          <Card><H3>Gallery</H3><Muted>{t.photoCount} photos and videos (photo upload arrives in the next build)</Muted></Card>
        </>
      ) : (
        <Card style={{ alignItems: 'center', paddingVertical: S.xxl }}>
          <Feather name="lock" size={30} color={C.muted} />
          <H3>{t.firstName}'s profile is private</H3>
          <Muted style={{ textAlign: 'center' }}>Prompts, gallery and trips unlock when {t.firstName} accepts your Sanchari request.</Muted>
        </Card>
      )}

      {confirmBlock ? (
        <Card style={{ borderColor: C.danger }}>
          <Body>Block {t.firstName}? They won't be able to find you or send you requests.</Body>
          <Row style={{ gap: S.md }}>
            <Button title="Cancel" kind="ghost" onPress={() => setConfirmBlock(false)} style={{ flex: 1 }} />
            <Button title="Block" kind="danger" onPress={() => { store.block(t.id); router.replace('/people'); }} style={{ flex: 1 }} />
          </Row>
        </Card>
      ) : (
        <Row style={{ justifyContent: 'center', gap: S.xl }}>
          <Text style={styles.link} onPress={() => setConfirmBlock(true)}>Block</Text>
          <Text style={styles.link} onPress={() => setMsg('Report sent to the Sanchari team. Thanks for flagging it.')}>Report</Text>
        </Row>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  match: { backgroundColor: C.surface2 },
  pct: { fontFamily: F.display, color: C.gold, fontSize: 48, lineHeight: 52 },
  reason: { fontFamily: F.bodyMed, color: C.green, fontSize: 13 },
  badge: { flex: 1, borderWidth: 1, borderRadius: R.md, paddingVertical: 10, paddingHorizontal: 8, alignItems: 'center', gap: 4, backgroundColor: C.surface },
  badgeText: { color: C.ink, fontFamily: F.bodySemi, fontSize: 12 },
  link: { color: C.danger, fontFamily: F.bodySemi, fontSize: 14, padding: 8 },
});
