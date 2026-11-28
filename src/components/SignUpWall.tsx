import { router, useIsFocused } from 'expo-router';
import React from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TripCard } from '@/components/TripCard';
import { Body, Button, Display, Eyebrow, MAX_W } from '@/components/ui';
import { TRIPS } from '@/data/sample';
import { C, S } from '@/theme';

// Spec Q55 + Q63: after 3 trips, a full-screen sign-up that cannot be closed, with the top 3 trips as a teaser behind it.
export function SignUpWall({ visible }: { visible: boolean }) {
  const focused = useIsFocused();
  const top3 = [...TRIPS].sort((a, b) => b.hostRating - a.hostRating).slice(0, 3);
  return (
    <Modal visible={visible && focused} animationType="fade" transparent onRequestClose={() => {}}>
      <View style={styles.root}>
        <ScrollView pointerEvents="none" style={StyleSheet.absoluteFill} contentContainerStyle={{ padding: S.lg, gap: S.lg, maxWidth: MAX_W, alignSelf: 'center', width: '100%' }}>
          {top3.map((t) => <TripCard key={t.id} trip={t} compact />)}
        </ScrollView>
        <View style={styles.scrim} />
        <SafeAreaView style={styles.panelWrap} edges={['bottom']}>
          <View style={styles.panel}>
            <Eyebrow style={{ color: C.gold }}>You've seen 3 trips</Eyebrow>
            <Display style={{ fontSize: 34, lineHeight: 36 }}>Join to see who's going.</Display>
            <Body style={{ color: C.muted }}>Free, takes a minute. See full itineraries, the people on each trip, and send your first Sanchari request.</Body>
            <Button title="Sign up free" onPress={() => router.push('/sign-in')} />
            <Button title="I already have an account" kind="ghost" onPress={() => router.push('/sign-in')} />
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  scrim: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.overlay },
  panelWrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  panel: { margin: S.lg, padding: S.xl, gap: S.md, borderRadius: 28, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, maxWidth: MAX_W, width: '92%', alignSelf: 'center' },
});
