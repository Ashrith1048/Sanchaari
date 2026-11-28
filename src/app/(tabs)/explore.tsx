import Feather from '@expo/vector-icons/Feather';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';

import { TripArt } from '@/components/Bits';
import { Masonry, TripRow } from '@/components/TripCard';
import { Button, Chip, Empty, FadeIn, LoadError, Press, Row, Screen, Skeleton } from '@/components/ui';
import { VIBES, type Trip } from '@/data/sample';
import { useStore } from '@/lib/store';
import { C, F, R, SH, artFor } from '@/theme';

const VIBE_DOT: Record<string, string> = {
  'Misty hills': artFor('Kodaikanal').mid, Coast: artFor('Gokarna').mid, Heritage: artFor('Hampi').mid, Rides: artFor('Chikmagalur').mid,
  Waterfalls: artFor('Wayanad').mid, Slow: artFor('Coorg').mid, 'Women-only': '#8A4F5B',
};

const matchVibe = (t: Trip, v: string) => v === 'Women-only' ? t.ratio.targetLabel === 'Women-only group' : (t.vibes ?? []).includes(v);

export default function Explore() {
  const { profile, saved, trips: all, tripsState, tripsError, refreshTrips, showingSamples, mode, uid } = useStore();
  const params = useLocalSearchParams<{ f?: string }>();
  const [f, setF] = useState(params.f === 'Saved' ? 'Saved' : 'All');
  useEffect(() => { if (params.f === 'Saved') setF('Saved'); }, [params.f]);
  const [q, setQ] = useState('');
  const [pulling, setPulling] = useState(false);
  const { width } = useWindowDimensions();
  const cols = width >= 1000 ? 4 : width >= 700 ? 3 : 2;
  const loading = tripsState === 'loading';
  // Your own trips waiting for review are listed separately so they never look published.
  const mine = all.filter((t) => t.status === 'draft' && (t.hostId === uid || t.hostId === 'me' || mode === 'demo'));
  const TRIPS = all.filter((t) => t.status !== 'draft');
  const refresh = async () => { setPulling(true); await refreshTrips(); setPulling(false); };

  const firstWeekend = TRIPS.map((t) => t.startDate).sort()[0];
  const list = TRIPS.filter((t) =>
    f === 'All' ? true : f === 'This weekend' ? t.startDate === firstWeekend : f === 'Saved' ? saved.includes(t.id) : f === 'Under ₹5k' ? t.pricePerPerson < 5000 : matchVibe(t, f),
  ).filter((t) => !q.trim() || `${t.dest} ${t.title} ${(t.vibes ?? []).join(' ')} ${t.style}`.toLowerCase().includes(q.trim().toLowerCase()));

  const collections = [
    { key: 'Saved', title: 'Saved', sub: saved.length ? `${saved.length} trip${saved.length > 1 ? 's' : ''}` : 'Tap the bookmark', trips: TRIPS.filter((t) => saved.includes(t.id)) },
    { key: 'Women-only', title: 'Women-only', sub: `${TRIPS.filter((t) => matchVibe(t, 'Women-only')).length} trips`, trips: TRIPS.filter((t) => matchVibe(t, 'Women-only')) },
    { key: 'Rides', title: 'Rides', sub: `${TRIPS.filter((t) => matchVibe(t, 'Rides')).length} trips`, trips: TRIPS.filter((t) => matchVibe(t, 'Rides')) },
    { key: 'Under ₹5k', title: 'Under ₹5k', sub: `${TRIPS.filter((t) => t.pricePerPerson < 5000).length} trips`, trips: TRIPS.filter((t) => t.pricePerPerson < 5000) },
  ];

  return (
    <Screen tabs maxWidth={cols > 2 ? 1100 : undefined} style={{ paddingTop: 12, gap: 20 }} refreshControl={<RefreshControl refreshing={pulling} onRefresh={refresh} />}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <View style={{ gap: 4, flex: 1 }}>
          <Text style={styles.hi}>Hi {profile?.firstName || 'there'} · weekends from Bengaluru</Text>
          <Text style={styles.title}>Find your weekend.</Text>
        </View>
      </Row>
      <Press onPress={() => router.push('/post-trip')} accessibilityRole="button" accessibilityLabel="Post a trip" style={[styles.post, SH.sm]} testID="post-trip">
        <View style={styles.postIcon}><Feather name="plus" size={18} color={C.white} /></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.colTitle}>Post a trip</Text>
          <Text style={styles.colSub}>Plan a weekend and find people to go with</Text>
        </View>
        <Feather name="arrow-right" size={18} color={C.ink} />
      </Press>

      {mine.length ? (
        <View style={[styles.mine, SH.sm]}>
          <Row style={{ justifyContent: 'space-between' }}><Text style={styles.colTitle}>Your trips · pending review</Text><Feather name="clock" size={15} color={C.ink} /></Row>
          <Text style={styles.colSub}>Only you can see these until the Sanchari team publishes them.{mode === 'demo' ? ' Preview mode: saved on this device only.' : ''}</Text>
          {mine.map((t) => <TripRow key={t.id} trip={t} />)}
        </View>
      ) : null}

      <View style={[styles.search, SH.sm]}>
        <Feather name="search" size={18} color={C.ink} />
        <TextInput value={q} onChangeText={setQ} placeholder="Search places, moods, rides" placeholderTextColor={C.muted} style={styles.searchInput} accessibilityLabel="Search trips" />
        {q ? <Press onPress={() => setQ('')} accessibilityRole="button" accessibilityLabel="Clear search" style={styles.clear}><Feather name="x" size={18} color={C.ink} /></Press> : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -20 }}>
        <View style={{ width: 12 }} />
        {['All', 'This weekend', ...VIBES].map((x) => <Chip key={x} small label={x} dot={VIBE_DOT[x]} on={f === x} onPress={() => setF(x)} />)}
        <View style={{ width: 12 }} />
      </ScrollView>

      {/* Collections */}
      <View style={{ gap: 12 }}>
        <Row style={{ justifyContent: 'space-between' }}><Text style={styles.h2}>Collections</Text>{f !== 'All' ? <Text style={styles.link} onPress={() => setF('All')}>Show all</Text> : null}</Row>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }} style={{ marginHorizontal: -20 }}>
          {collections.map((c) => {
            const arts = c.trips.length ? [0, 1, 2, 3].map((k) => c.trips[k % c.trips.length]) : [];
            return (
              <Press key={c.key} onPress={() => setF(c.key)} accessibilityRole="button" accessibilityLabel={`Collection ${c.title}`} style={{ width: 132, gap: 8 }}>
                <View style={[styles.mosaic, f === c.key && { borderColor: C.ink, boxShadow: '0 0 0 1.5px #111110' }]}>
                  {[0, 1, 2, 3].map((i) => arts[i]
                    ? <TripArt key={i} trip={arts[i]} variant="scene" style={styles.mosaicCell} />
                    : <View key={i} style={[styles.mosaicCell, { backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' }]}>{i === 0 && !arts.length ? <Feather name="bookmark" size={16} color={C.muted} /> : null}</View>)}
                </View>
                <View>
                  <Text style={styles.colTitle} numberOfLines={1}>{c.title}</Text>
                  <Text style={styles.colSub}>{c.sub}</Text>
                </View>
              </Press>
            );
          })}
        </ScrollView>
      </View>

      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 4 }}>
        <Text style={styles.h2}>{f === 'All' ? 'Leaving soon' : f}</Text>
        <Text style={styles.count}>{list.length} trip{list.length === 1 ? '' : 's'}</Text>
      </Row>
      {showingSamples && !loading ? (
        <View style={styles.sampleNote}>
          <Feather name="info" size={14} color={C.inkSoft} />
          <Text style={styles.sampleText}>{mode === 'demo' ? 'Preview mode: these are sample trips.' : 'No trips are open yet, so you’re seeing sample trips. They’re marked “Sample trip”.'} Post the first real one!</Text>
        </View>
      ) : null}
      {tripsState === 'error' ? <LoadError text={tripsError} onRetry={refresh} busy={pulling} /> : null}

      {loading ? (
        <View style={{ flexDirection: 'row', gap: 14 }}>
          {[0, 1].map((c) => (
            <View key={c} style={{ flex: 1, gap: 12 }}>
              {[c ? 230 : 180, c ? 170 : 240].map((h, i) => <View key={i} style={{ gap: 8 }}><Skeleton h={h} r={18} /><Skeleton h={12} w="80%" /><Skeleton h={10} w="50%" /></View>)}
            </View>
          ))}
        </View>
      ) : list.length ? (
        <Masonry trips={list} columns={cols} />
      ) : (
        <FadeIn>
          <Empty icon={f === 'Saved' ? 'bookmark' : 'compass'} title={f === 'Saved' ? 'Nothing saved yet' : 'No trips match yet'}
            text={f === 'Saved' ? 'Tap the bookmark on any trip to keep it here.' : 'New trips go up every week. Try another mood, or post one yourself.'} action="Show all trips" onAction={() => { setF('All'); setQ(''); }} />
          <Button title="Post a trip" kind="ghost" icon="plus" onPress={() => router.push('/post-trip')} style={{ marginTop: 8 }} />
        </FadeIn>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hi: { fontFamily: F.bodySemi, fontSize: 13, color: C.muted },
  title: { fontFamily: F.display, fontSize: 36, lineHeight: 38, letterSpacing: -1.7, color: C.ink },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.white, borderRadius: R.pill, paddingHorizontal: 18, height: 52, borderWidth: 1, borderColor: C.line },
  searchInput: { flex: 1, fontFamily: F.bodyMed, fontSize: 15.5, color: C.ink, height: 50, outlineStyle: 'none' } as object,
  h2: { fontFamily: F.display, fontSize: 21, letterSpacing: -0.8, color: C.ink },
  link: { fontFamily: F.bodySemi, fontSize: 13.5, color: C.ink, textDecorationLine: 'underline' },
  count: { fontFamily: F.bodySemi, fontSize: 13, color: C.muted },
  mosaic: { width: 132, height: 132, borderRadius: 18, overflow: 'hidden', flexDirection: 'row', flexWrap: 'wrap', gap: 2, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  mosaicCell: { width: 64, height: 64 },
  post: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.white, borderRadius: R.lg, padding: 14, borderWidth: 1, borderColor: C.line, minHeight: 64 },
  postIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  mine: { backgroundColor: C.white, borderRadius: R.lg, padding: 16, gap: 6, borderWidth: 1, borderColor: C.line },
  clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -10 },
  sampleNote: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: C.surface2, borderRadius: R.sm, padding: 12, marginTop: -8 },
  sampleText: { fontFamily: F.bodyMed, fontSize: 13, lineHeight: 18, color: C.inkSoft, flex: 1 },
  colTitle: { fontFamily: F.bodyBold, fontSize: 14, color: C.ink },
  colSub: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
});
