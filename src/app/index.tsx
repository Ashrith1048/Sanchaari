import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router } from 'expo-router';
import React, { useRef } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SignUpWall } from '@/components/SignUpWall';
import { TripCard } from '@/components/TripCard';
import { Body, Button, Eyebrow, H2, Muted, Row } from '@/components/ui';
import { TRIPS } from '@/data/sample';
import { useStore } from '@/lib/store';
import { C, F, R, S } from '@/theme';

// Landing page (spec section 9): visitors browse sample weekend trips before signing up.
export default function Landing() {
  const { signedIn, profile, tripViews, ready } = useStore();
  const { width, height } = useWindowDimensions();
  const scrollRef = useRef<{ scrollTo: (o: { y: number; animated: boolean }) => void } | null>(null);
  const tripsY = useRef(0);
  if (ready && signedIn) return <Redirect href={profile ? '/explore' : '/onboarding'} />;
  const wide = width >= 900;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView ref={scrollRef as never} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <LinearGradient colors={['#0E3B2E', '#14503C', '#0A0E0D']} locations={[0, 0.45, 1]} style={[styles.hero, { minHeight: Math.min(height * 0.82, 760) }]}>
          <View style={[styles.sun, { left: width * 0.62 }]} />
          <View style={[styles.ridge, { width: width * 1.4, left: -width * 0.2, bottom: 40, backgroundColor: '#1D6A50' }]} />
          <View style={[styles.ridge, { width: width * 1.3, left: -width * 0.05, bottom: -20, backgroundColor: '#123F31', transform: [{ rotate: '4deg' }] }]} />
          <LinearGradient colors={['transparent', C.bg]} style={[StyleSheet.absoluteFill, { top: '55%' }]} />
          <SafeAreaView edges={['top']} style={styles.heroInner}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={styles.brand}>Sanchari<Text style={{ color: C.gold }}>.</Text></Text>
              <Button title="Sign in" kind="ghost" onPress={() => router.push('/sign-in')} style={{ minHeight: 40, paddingHorizontal: 16 }} />
            </Row>
            <View style={{ gap: S.lg, maxWidth: 720, marginTop: wide ? 120 : 80 }}>
              <Eyebrow style={{ color: C.gold }}>Weekend trips from Bengaluru</Eyebrow>
              <Text style={[styles.heroTitle, { fontSize: wide ? 76 : 46, lineHeight: wide ? 76 : 48 }]}>Find your people before you pack your bags.</Text>
              <Body style={{ color: 'rgba(244,246,243,0.82)', fontSize: 17, lineHeight: 25, maxWidth: 520 }}>
                Join trips posted by verified hosts, see who's going, and travel with people who match your pace, budget and vibe.
              </Body>
              <Row style={{ flexWrap: 'wrap', gap: S.md }}>
                <Button title="Browse this month's trips" onPress={() => scrollRef.current?.scrollTo({ y: tripsY.current, animated: true })} />
                <Button title="Become a host" kind="ghost" onPress={() => router.push('/sign-in')} />
              </Row>
            </View>
          </SafeAreaView>
        </LinearGradient>

        {/* Trust strip */}
        <View style={styles.section}>
          <View style={[styles.trust, wide && { flexDirection: 'row' }]}>
            {[
              ['Every host is checked', 'ID, selfie and references, reviewed by our team within 24 hours.'],
              ['See who’s going', 'Compatibility %, travel style and badges before you join.'],
              ['Safety is free', 'Emergency contacts and an alert button on every trip.'],
            ].map(([t, d]) => (
              <View key={t} style={styles.trustItem}>
                <Text style={styles.trustTitle}>{t}</Text>
                <Muted>{d}</Muted>
              </View>
            ))}
          </View>
        </View>

        {/* Sample trips */}
        <View style={styles.section} onLayout={(e) => { tripsY.current = e.nativeEvent.layout.y; }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <View style={{ gap: 4 }}>
              <Eyebrow>December weekends</Eyebrow>
              <H2>Trips leaving soon</H2>
            </View>
            <Muted>{TRIPS.length} trips</Muted>
          </Row>
          <View style={[styles.grid, wide && { flexDirection: 'row', flexWrap: 'wrap' }]}>
            {TRIPS.map((t) => (
              <View key={t.id} style={wide ? { width: '48.5%' } : undefined}><TripCard trip={t} /></View>
            ))}
          </View>
          <Muted style={{ textAlign: 'center' }}>Sample trips for the preview. Prices are per person, paid directly to the host.</Muted>
        </View>
      </ScrollView>
      <SignUpWall visible={!signedIn && tripViews.length >= 3} />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { overflow: 'hidden', justifyContent: 'flex-start' },
  heroInner: { width: '100%', maxWidth: 1120, alignSelf: 'center', paddingHorizontal: S.xl, paddingTop: S.lg, paddingBottom: 120 },
  brand: { fontFamily: F.display, color: C.ink, fontSize: 28, letterSpacing: -0.8 },
  heroTitle: { fontFamily: F.display, color: C.ink, letterSpacing: -2 },
  sun: { position: 'absolute', top: 90, width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(242,179,61,0.85)', shadowColor: C.gold, shadowOpacity: 0.8, shadowRadius: 80 },
  ridge: { position: 'absolute', height: 320, borderTopLeftRadius: 2000, borderTopRightRadius: 2000, transform: [{ rotate: '-5deg' }] },
  section: { width: '100%', maxWidth: 1120, alignSelf: 'center', paddingHorizontal: S.lg, paddingVertical: S.xl, gap: S.lg },
  grid: { gap: S.lg, justifyContent: 'space-between' },
  trust: { gap: S.md },
  trustItem: { flex: 1, backgroundColor: C.surface, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: S.lg, gap: 6 },
  trustTitle: { fontFamily: F.bodyBold, color: C.ink, fontSize: 16 },
});

