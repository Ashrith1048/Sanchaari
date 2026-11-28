import { router, useIsFocused } from 'expo-router';
import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Masonry } from '@/components/TripCard';
import { AvatarStack, Button, FadeIn, Logo, MAX_W } from '@/components/ui';
import { TRIPS, travellerById } from '@/data/sample';
import { C, F, R, SH } from '@/theme';

// Spec Q55 + Q63: after 3 trips, a full-screen sign-up that cannot be closed, with top trips as a teaser behind it.
export function SignUpWall({ visible }: { visible: boolean }) {
  const focused = useIsFocused();
  const top = [...TRIPS].sort((a, b) => b.hostRating - a.hostRating).slice(0, 6);
  const faces = [...new Set(top.flatMap((t) => t.memberIds))].map((id) => travellerById(id).firstName);
  return (
    <Modal visible={visible && focused} animationType="fade" transparent onRequestClose={() => {}}>
      <View style={styles.root}>
        <ScrollView pointerEvents="none" style={StyleSheet.absoluteFill} contentContainerStyle={styles.behind}>
          <Masonry trips={top} />
        </ScrollView>
        <View style={styles.scrim} />
        <SafeAreaView style={styles.panelWrap} edges={['bottom']}>
          <FadeIn y={40} style={[styles.panel, SH.lg]}>
            <Logo size={24} />
            <Text style={styles.title}>Sign up to see who’s going.</Text>
            <Text style={styles.text}>You’ve looked at 3 trips. Join free to see full itineraries, the people on each trip and your match with them.</Text>
            <View style={styles.proof}>
              <AvatarStack names={faces} size={28} max={5} />
              <Text style={styles.proofText}>{faces.length} travellers on these trips</Text>
            </View>
            <Button title="Sign up free" size="lg" onPress={() => router.push('/sign-in')} />
            <Button title="I already have an account" kind="outline" size="lg" onPress={() => router.push('/sign-in')} />
          </FadeIn>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  behind: { padding: 20, paddingTop: 60, maxWidth: MAX_W, alignSelf: 'center', width: '100%' },
  scrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(247,245,243,0.55)' },
  panelWrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  panel: { margin: 12, padding: 24, gap: 14, borderRadius: R.xl, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, maxWidth: MAX_W - 24, width: '94%', alignSelf: 'center' },
  title: { fontFamily: F.display, fontSize: 34, lineHeight: 35, letterSpacing: -1.5, color: C.ink, marginTop: 4 },
  text: { fontFamily: F.body, fontSize: 15, lineHeight: 22, color: C.muted },
  proof: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  proofText: { fontFamily: F.bodySemi, fontSize: 13, color: C.ink },
});
