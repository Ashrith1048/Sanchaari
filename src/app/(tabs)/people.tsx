import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar, Eyebrow, H2, H3, Muted, Pill, Row, Screen } from '@/components/ui';
import { TRAVELLERS } from '@/data/sample';
import { compatibility } from '@/lib/compat';
import { useStore } from '@/lib/store';
import { C, F, R, S } from '@/theme';

export default function People() {
  const { profile, requests, blocked, sentToday, dailyLimit } = useStore();
  if (!profile) return null;
  const list = TRAVELLERS.filter((t) => !blocked.includes(t.id))
    .map((t) => ({ t, c: compatibility(profile, t) }))
    .sort((a, b) => b.c.pct - a.c.pct);
  return (
    <Screen style={{ paddingTop: S.lg }}>
      <View style={{ gap: 4 }}>
        <Eyebrow>Sorted by how well you'd travel together</Eyebrow>
        <H2>Travellers</H2>
        <Muted>{dailyLimit - sentToday} of {dailyLimit} Sanchari requests left today</Muted>
      </View>
      {list.map(({ t, c }) => (
        <Pressable key={t.id} onPress={() => router.push(`/person/${t.id}`)} style={styles.card} accessibilityRole="link">
          <Row style={{ gap: S.md, alignItems: 'flex-start' }}>
            <Avatar name={t.firstName} color={t.color} size={56} ring={t.level === 'Nomad' ? C.gold : undefined} />
            <View style={{ flex: 1, gap: 4 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <H3>{t.firstName}, {t.age}</H3>
                <Text style={styles.pct}>{c.pct}%</Text>
              </Row>
              <Muted numberOfLines={1}>{t.occupation} · {t.tripsDone} trips · {t.level}</Muted>
              <Row style={{ flexWrap: 'wrap', marginTop: 4 }}>
                {t.verified.id ? <Pill tone="green" label="ID verified" /> : <Pill label="Phone verified" />}
                {t.bike ? <Pill tone="gold" label="Rider" /> : null}
                {requests[t.id] === 'connected' ? <Pill tone="green" label="Sanchaari" /> : requests[t.id] === 'sent' ? <Pill label="Requested" /> : null}
              </Row>
            </View>
          </Row>
          <View style={styles.why}>
            {c.top3.map((r) => <Text key={r} style={styles.reason}>✓ {r}</Text>)}
          </View>
        </Pressable>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: S.lg, gap: S.md },
  pct: { fontFamily: F.display, color: C.gold, fontSize: 24 },
  why: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, borderTopWidth: 1, borderTopColor: C.line, paddingTop: S.md },
  reason: { fontFamily: F.bodyMed, color: C.green, fontSize: 12.5, backgroundColor: C.greenSoft, paddingVertical: 4, paddingHorizontal: 9, borderRadius: R.pill, overflow: 'hidden' },
});
