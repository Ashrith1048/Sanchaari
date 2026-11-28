import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar, Button, Chip, FadeIn, Meter, Ring, Row, Screen, Skeleton, Verified } from '@/components/ui';
import { TRAVELLERS, type Traveller } from '@/data/sample';
import { friendly } from '@/lib/db';
import { useStore } from '@/lib/store';
import { C, F, R, SH } from '@/theme';

const SORTS = ['Best match', 'Riders', 'Most trips', 'Speaks my language'] as const;

export default function People() {
  const store = useStore();
  const { profile, requests, blocked, sentToday, dailyLimit, members, mode, uid, profileLoading } = store;
  const [sort, setSort] = useState<(typeof SORTS)[number]>('Best match');
  const [busy, setBusy] = useState('');
  if (!profile) return <Screen tabs style={{ paddingTop: 12, gap: 14 }}>{profileLoading ? [0, 1, 2].map((i) => <Skeleton key={i} h={92} />) : null}</Screen>;
  // Real members when there are any; otherwise the sample travellers, clearly labelled.
  const real = members.filter((m) => m.id !== uid);
  const samples = mode === 'demo' || real.length === 0;
  const source: Traveller[] = samples ? TRAVELLERS : real;
  let list = source.filter((t) => !blocked.includes(t.id)).map((t) => ({ t, c: store.matchFor(t) }));
  if (sort === 'Riders') list = list.filter((x) => x.t.bike);
  if (sort === 'Speaks my language') list = list.filter((x) => x.t.languages.some((l) => l !== 'English' && profile.languages.includes(l)));
  list.sort((a, b) => (sort === 'Most trips' ? b.t.tripsDone - a.t.tripsDone : b.c.pct - a.c.pct));
  const left = dailyLimit - sentToday;

  const send = async (id: string, name: string) => {
    if (busy) return;
    setBusy(id);
    try {
      const r = await store.sendRequest(id);
      if (r.ok) store.notify(`Request sent to ${name}.`);
      else store.notify(`You’ve used all ${dailyLimit} requests for today. More tomorrow.`, 'info');
    } catch (e) { store.notify(friendly(e), 'error'); } finally { setBusy(''); }
  };

  return (
    <Screen tabs style={{ paddingTop: 12, gap: 20 }}>
      <View style={{ gap: 4 }}>
        <Text style={styles.hi}>Sorted by how well you’d travel together</Text>
        <Text style={styles.title}>Travellers.</Text>
      </View>

      <View style={[styles.quota, SH.sm]}>
        <View style={{ flex: 1, gap: 8 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={styles.quotaTitle}>{left} of {dailyLimit} requests left today</Text>
            <Feather name="send" size={15} color={C.ink} />
          </Row>
          <Meter value={left / dailyLimit} color={C.accent} />
          <Text style={styles.quotaSub}>A Sanchari request is like a follow. Nothing unlocks until they accept.</Text>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }} style={{ marginHorizontal: -20 }}>
        {SORTS.map((s) => <Chip key={s} small label={s} on={sort === s} onPress={() => setSort(s)} />)}
      </ScrollView>

      {samples ? (
        <View style={styles.sampleNote}>
          <Feather name="info" size={14} color={C.inkSoft} />
          <Text style={styles.sampleText}>{mode === 'demo' ? 'Preview mode: these are sample travellers.' : 'You’re one of the first members, so these are sample travellers for now. Real members show up here as they join.'}</Text>
        </View>
      ) : null}

      <View style={[styles.list, SH.sm]}>
        {list.map(({ t, c }, i) => {
          const state = requests[t.id] ?? 'none';
          const shared = t.interests.filter((x) => profile.interests.includes(x) || profile.styles.includes(x)).slice(0, 3);
          return (
            <FadeIn key={t.id} delay={i * 50}>
              <Pressable onPress={() => router.push(`/person/${t.id}`)} style={[styles.item, i > 0 && styles.rowLine]} accessibilityRole="link" accessibilityLabel={`${t.firstName}, ${c.pct}% match`}>
                <View style={styles.row}>
                  <Ring value={c.pct / 100} size={58} stroke={2.5} color={C.accent} track={C.line}>
                    <Avatar name={t.firstName} size={48} ring={false} uri={t.avatarUrl} />
                  </Ring>
                  <View style={{ flex: 1, gap: 1 }}>
                    <Row style={{ gap: 5 }}>
                      <Text style={styles.name}>{t.firstName}, {t.age}</Text>
                      {t.verified.id ? <Verified size={14} /> : null}
                      {samples ? <View style={styles.sampleTag}><Text style={styles.sampleTagText}>Sample</Text></View> : null}
                    </Row>
                    <Text style={styles.handle} numberOfLines={1}>@{t.handle}</Text>
                    <Text style={styles.handle} numberOfLines={1}>{[t.level, `${t.tripsDone} trips`, t.bike ? 'Rider' : ''].filter(Boolean).join(' · ')}</Text>
                  </View>
                  {state === 'connected' ? <View style={styles.statePill}><Feather name="check" size={13} color={C.accentInk} /><Text style={[styles.stateText, { color: C.accentInk }]}>Sanchaari</Text></View>
                    : state === 'sent' ? <View style={[styles.statePill, { backgroundColor: C.surface2 }]}><Text style={styles.stateText}>Requested</Text></View>
                      : <Button title="Request" size="sm" kind="outline" icon="user-plus" onPress={() => send(t.id, t.firstName)} loading={busy === t.id} disabled={!!busy && busy !== t.id} accessibilityLabel={`Send a request to ${t.firstName}`} style={{ minHeight: 44, paddingHorizontal: 13 }} testID={`request-${t.id}`} />}
                </View>
                <View style={styles.why}>
                  <Text style={styles.match}><Text style={{ fontFamily: F.bodyBold }}>{c.pct}% match</Text> · {c.top3.slice(0, 2).join(' · ')}</Text>
                  {shared.length ? <Row style={{ gap: 5, flexWrap: 'wrap' }}>{shared.map((s) => <View key={s} style={styles.shared}><Text style={styles.sharedText}>{s}</Text></View>)}</Row> : null}
                </View>
              </Pressable>
            </FadeIn>
          );
        })}
        {!list.length ? (
          <View style={{ padding: 20, gap: 10, alignItems: 'center' }}>
            <Text style={[styles.handle, { textAlign: 'center' }]}>No travellers in this view yet.</Text>
            {sort !== 'Best match' ? <Button title="Show everyone" kind="ghost" size="sm" onPress={() => setSort('Best match')} /> : null}
          </View>
        ) : null}
      </View>
      <Text style={[styles.handle, { textAlign: 'center' }]}>Match = travel style & pace, budget, interests, languages and past places.</Text>

    </Screen>
  );
}

const styles = StyleSheet.create({
  hi: { fontFamily: F.bodySemi, fontSize: 13, color: C.muted },
  title: { fontFamily: F.display, fontSize: 36, lineHeight: 38, letterSpacing: -1.7, color: C.ink },
  quota: { backgroundColor: C.white, borderRadius: R.lg, padding: 16, borderWidth: 1, borderColor: C.line, flexDirection: 'row' },
  quotaTitle: { fontFamily: F.bodyBold, fontSize: 14.5, color: C.ink },
  quotaSub: { fontFamily: F.body, fontSize: 12.5, color: C.muted, lineHeight: 18 },
  list: { backgroundColor: C.white, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14 },
  item: { paddingVertical: 16, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  why: { gap: 8, paddingLeft: 70 },
  rowLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.lineStrong },
  name: { fontFamily: F.bodyBold, fontSize: 15.5, color: C.ink, letterSpacing: -0.2 },
  handle: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  match: { fontFamily: F.body, fontSize: 13, lineHeight: 18, color: C.accentInk },
  shared: { borderRadius: R.pill, borderWidth: 1, borderColor: C.line, paddingVertical: 2, paddingHorizontal: 8 },
  sharedText: { fontFamily: F.bodyMed, fontSize: 11, color: C.inkSoft },
  statePill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.accentSoft, borderRadius: R.pill, paddingVertical: 8, paddingHorizontal: 11 },
  stateText: { fontFamily: F.bodyBold, fontSize: 12, color: C.inkSoft },
  sampleNote: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: C.surface2, borderRadius: R.sm, padding: 12 },
  sampleText: { fontFamily: F.bodyMed, fontSize: 13, lineHeight: 18, color: C.inkSoft, flex: 1 },
  sampleTag: { borderRadius: R.pill, backgroundColor: C.surface2, paddingHorizontal: 7, paddingVertical: 1 },
  sampleTagText: { fontFamily: F.bodyBold, fontSize: 10.5, color: C.muted },
});
