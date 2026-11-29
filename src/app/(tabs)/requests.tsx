import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TripRow } from '@/components/TripCard';
import { Avatar, Button, Empty, FadeIn, Row, Screen, Segmented, Verified } from '@/components/ui';
import { isSampleTraveller, type Trip } from '@/data/sample';
import { friendly } from '@/lib/db';
import { useStore } from '@/lib/store';
import { C, F, R, SH } from '@/theme';

const TABS = ['Received', 'Your circle', 'Sent'] as const;

export default function Requests() {
  const store = useStore();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Received');
  const [busy, setBusy] = useState('');
  if (!store.profile) return null;
  const connected = Object.entries(store.requests).filter(([, v]) => v === 'connected').map(([k]) => k);
  const sent = Object.entries(store.requests).filter(([, v]) => v === 'sent').map(([k]) => k);
  const tripAsks = Object.entries(store.joinState).filter(([, s]) => s === 'requested' || s === 'approved' || s === 'declined')
    .map(([id, s]) => ({ trip: store.findTrip(id), s })).filter((x): x is { trip: Trip; s: typeof x.s } => !!x.trip);

  const act = async (key: string, fn: () => Promise<void>, done: string) => {
    if (busy) return;
    setBusy(key);
    try { await fn(); store.notify(done); } catch (e) { store.notify(friendly(e), 'error'); } finally { setBusy(''); }
  };

  const Person = ({ id, i, children, note }: { id: string; i: number; children?: React.ReactNode; note?: string }) => {
    const t = store.personById(id);
    const c = store.matchFor(t);
    return (
      <FadeIn delay={i * 60}>
        <View style={[styles.item, SH.sm]}>
          <Pressable onPress={() => router.push(`/person/${id}`)} style={styles.row} accessibilityRole="link" accessibilityLabel={`Open ${t.firstName}`}>
            <Avatar name={t.firstName} size={52} active={tab === 'Your circle'} uri={t.avatarUrl} />
            <View style={{ flex: 1, gap: 2 }}>
              <Row style={{ gap: 5 }}><Text style={styles.name}>{t.firstName}{t.age ? `, ${t.age}` : ''}</Text>{t.verified.id ? <Verified size={14} /> : null}</Row>
              <Text style={styles.handle} numberOfLines={1}>{[t.handle ? '@' + t.handle : '', t.level, isSampleTraveller(id) ? 'Sample' : ''].filter(Boolean).join(' · ')}</Text>
              <Text style={styles.match} numberOfLines={1}><Text style={{ fontFamily: F.bodyBold }}>{c.pct}% match</Text>{c.top3[0] ? ` · ${c.top3[0]}` : ''}</Text>
            </View>
            {note ? <Text style={styles.note}>{note}</Text> : <Feather name="chevron-right" size={18} color={C.muted} />}
          </Pressable>
          {children}
        </View>
      </FadeIn>
    );
  };

  return (
    <Screen tabs style={{ paddingTop: 12, gap: 20 }}>
      <View style={{ gap: 4 }}>
        <Text style={styles.hi}>Your travel circle</Text>
        <Text style={styles.title}>Requests.</Text>
      </View>
      <Segmented options={TABS} value={tab} onChange={setTab} counts={{ Received: store.incoming.length, 'Your circle': connected.length, Sent: sent.length + tripAsks.length }} />

      {tab === 'Received' && (
        <View style={{ gap: 12 }}>
          <Text style={styles.section}>Waiting for you · {store.incoming.length}</Text>
          {store.incoming.length ? store.incoming.map((id, i) => (
            <Person key={id} id={id} i={i}>
              <Row style={{ gap: 10 }}>
                <Button title="Decline" kind="outline" onPress={() => act('d' + id, () => store.declineIncoming(id), 'Declined. They aren’t told.')} loading={busy === 'd' + id} disabled={!!busy} style={{ flex: 1, minHeight: 44 }} size="sm" testID={`decline-${id}`} />
                <Button title="Accept" onPress={() => act('a' + id, () => store.acceptIncoming(id), `You’re now Sanchaaris with ${store.personById(id).firstName}.`)} loading={busy === 'a' + id} disabled={!!busy} style={{ flex: 1, minHeight: 44 }} size="sm" icon="check" testID={`accept-${id}`} />
              </Row>
            </Person>
          )) : <Empty icon="inbox" title="You’re all caught up" text="Requests stay here until you accept or decline them. Declining is silent." />}
        </View>
      )}

      {tab === 'Your circle' && (
        <View style={{ gap: 12 }}>
          <Text style={styles.section}>Your Sanchaaris · {connected.length}</Text>
          {connected.length ? connected.map((id, i) => <Person key={id} id={id} i={i} note="Connected" />)
            : <Empty icon="users" title="No Sanchaaris yet" text="Accepted requests show up here. You’ll see each other’s photos, prompts and trips." action="Find travellers" onAction={() => router.push('/people')} />}
        </View>
      )}

      {tab === 'Sent' && (
        <View style={{ gap: 12 }}>
          <Text style={styles.section}>People · {sent.length}</Text>
          {sent.length ? sent.map((id, i) => (
            <Person key={id} id={id} i={i} note="Pending">
              <Button title="Withdraw request" kind="outline" size="sm" onPress={() => act('w' + id, () => store.withdrawRequest(id), 'Request withdrawn.')} loading={busy === 'w' + id} disabled={!!busy} style={{ minHeight: 44 }} testID={`withdraw-${id}`} />
            </Person>
          ))
            : <Empty icon="send" title="No requests sent" text={`Send requests from the Travellers tab. You have ${store.dailyLimit - store.sentToday} left today.`} action="Find travellers" onAction={() => router.push('/people')} />}
          {tripAsks.length ? (
            <>
              <Text style={[styles.section, { marginTop: 8 }]}>Trips you asked to join · {tripAsks.length}</Text>
              <View style={[styles.item, SH.sm, { paddingVertical: 4 }]}>
                {tripAsks.map(({ trip, s }) => (
                  <View key={trip.id}>
                    <TripRow trip={trip} />
                    <Text style={[styles.note, { alignSelf: 'flex-start', marginBottom: 8 }, s === 'approved' && { backgroundColor: C.accentSoft, color: C.accentInk }]}>
                      {s === 'approved' ? 'You’re in' : s === 'declined' ? 'Host said no this time' : 'Waiting for the host'}
                    </Text>
                  </View>
                ))}
              </View>
            </>
          ) : null}
        </View>
      )}

      <View style={styles.info}>
        <Feather name="lock" size={15} color={C.inkSoft} />
        <Text style={styles.infoText}>Requests never expire. Removing someone is silent, and you can block from any profile.</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hi: { fontFamily: F.bodySemi, fontSize: 13, color: C.muted },
  title: { fontFamily: F.display, fontSize: 36, lineHeight: 38, letterSpacing: -1.7, color: C.ink },
  section: { fontFamily: F.bodySemi, fontSize: 13, color: C.muted },
  item: { backgroundColor: C.white, borderRadius: R.lg, padding: 14, gap: 12, borderWidth: 1, borderColor: C.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontFamily: F.bodyBold, fontSize: 15.5, color: C.ink },
  handle: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  match: { fontFamily: F.body, fontSize: 12.5, color: C.accentInk },
  note: { fontFamily: F.bodySemi, fontSize: 12, color: C.inkSoft, backgroundColor: C.surface2, paddingVertical: 5, paddingHorizontal: 10, borderRadius: R.pill, overflow: 'hidden' },
  info: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', paddingTop: 8 },
  infoText: { fontFamily: F.body, fontSize: 13, color: C.muted, flex: 1, lineHeight: 19 },
});
