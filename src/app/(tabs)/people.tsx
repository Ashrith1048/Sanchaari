import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar, Button, Chip, FadeIn, Meter, Ring, Row, Screen, Verified } from '@/components/ui';
import { TRAVELLERS } from '@/data/sample';
import { compatibility } from '@/lib/compat';
import { useStore } from '@/lib/store';
import { C, F, R, SH } from '@/theme';

const SORTS = ['Best match', 'Riders', 'Most trips', 'Speaks my language'] as const;

export default function People() {
  const store = useStore();
  const { profile, requests, blocked, sentToday, dailyLimit } = store;
  const [sort, setSort] = useState<(typeof SORTS)[number]>('Best match');
  const [toast, setToast] = useState('');
  if (!profile) return null;
  let list = TRAVELLERS.filter((t) => !blocked.includes(t.id)).map((t) => ({ t, c: compatibility(profile, t) }));
  if (sort === 'Riders') list = list.filter((x) => x.t.bike);
  if (sort === 'Speaks my language') list = list.filter((x) => x.t.languages.some((l) => l !== 'English' && profile.languages.includes(l)));
  list.sort((a, b) => (sort === 'Most trips' ? b.t.tripsDone - a.t.tripsDone : b.c.pct - a.c.pct));
  const left = dailyLimit - sentToday;

  const send = (id: string, name: string) => {
    const r = store.sendRequest(id);
    setToast(r.ok ? `Request sent to ${name}.` : `You’ve used all ${dailyLimit} requests for today.`);
    setTimeout(() => setToast(''), 2600);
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

      <View style={[styles.list, SH.sm]}>
        {list.map(({ t, c }, i) => {
          const state = requests[t.id] ?? 'none';
          const shared = t.interests.filter((x) => profile.interests.includes(x) || profile.styles.includes(x)).slice(0, 3);
          return (
            <FadeIn key={t.id} delay={i * 50}>
              <Pressable onPress={() => router.push(`/person/${t.id}`)} style={[styles.item, i > 0 && styles.rowLine]} accessibilityRole="link" accessibilityLabel={`${t.firstName}, ${c.pct}% match`}>
                <View style={styles.row}>
                  <Ring value={c.pct / 100} size={58} stroke={2.5} color={C.accent} track={C.line}>
                    <Avatar name={t.firstName} size={48} ring={false} />
                  </Ring>
                  <View style={{ flex: 1, gap: 1 }}>
                    <Row style={{ gap: 5 }}>
                      <Text style={styles.name}>{t.firstName}, {t.age}</Text>
                      {t.verified.id ? <Verified size={14} /> : null}
                    </Row>
                    <Text style={styles.handle} numberOfLines={1}>@{t.handle}</Text>
                    <Text style={styles.handle} numberOfLines={1}>{t.level} · {t.tripsDone} trips{t.bike ? ' · Rider' : ''}</Text>
                  </View>
                  {state === 'connected' ? <View style={styles.statePill}><Feather name="check" size={13} color={C.accentInk} /><Text style={[styles.stateText, { color: C.accentInk }]}>Sanchaari</Text></View>
                    : state === 'sent' ? <View style={[styles.statePill, { backgroundColor: C.surface2 }]}><Text style={styles.stateText}>Requested</Text></View>
                      : <Button title="Request" size="sm" kind="outline" icon="user-plus" onPress={() => send(t.id, t.firstName)} style={{ minHeight: 36, paddingHorizontal: 13 }} />}
                </View>
                <View style={styles.why}>
                  <Text style={styles.match}><Text style={{ fontFamily: F.bodyBold }}>{c.pct}% match</Text> · {c.top3.slice(0, 2).join(' · ')}</Text>
                  {shared.length ? <Row style={{ gap: 5, flexWrap: 'wrap' }}>{shared.map((s) => <View key={s} style={styles.shared}><Text style={styles.sharedText}>{s}</Text></View>)}</Row> : null}
                </View>
              </Pressable>
            </FadeIn>
          );
        })}
        {!list.length ? <Text style={[styles.handle, { padding: 20, textAlign: 'center' }]}>No travellers in this view yet.</Text> : null}
      </View>
      <Text style={[styles.handle, { textAlign: 'center' }]}>Match = travel style & pace, budget, interests, languages and past places.</Text>

      {toast ? <FadeIn style={styles.toast}><Feather name="check-circle" size={16} color={C.white} /><Text style={styles.toastText}>{toast}</Text></FadeIn> : null}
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
  toast: { position: 'absolute', left: 20, right: 20, bottom: 104, flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: C.ink, borderRadius: R.pill, paddingVertical: 12, paddingHorizontal: 18 },
  toastText: { fontFamily: F.bodySemi, fontSize: 14, color: C.white },
});
