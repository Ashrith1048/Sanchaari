import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Art } from '@/components/Art';
import { BrandMark } from '@/components/Brand';
import { SignUpWall } from '@/components/SignUpWall';
import { Masonry, shortDates } from '@/components/TripCard';
import { Avatar, Button, Chip, FadeIn, H3, Logo, ND, Press, Row, Verified, type IconName } from '@/components/ui';
import { REVIEWS, TRAVELLERS, VIBES, rupees, travellerById } from '@/data/sample';
import { useStore } from '@/lib/store';
import Svg, { Path } from 'react-native-svg';

import { BRAND, C, F, R, S, SH, SKY, SKY_STOPS, artFor } from '@/theme';

const FEATURES: [IconName, string, string][] = [
  ['check-circle', 'Hosts are checked', 'ID, selfie and references, reviewed by a person within 24 hours.'],
  ['percent', 'Know why you match', 'A compatibility score with the top three reasons, never a black box.'],
  ['lock', 'Private by default', 'Your photos and prompts unlock only when you accept a request.'],
  ['users', 'See who’s going', 'Ages, group mix and member profiles before you commit.'],
  ['smartphone', 'Pay the host by UPI', 'No middleman fees. Refund rules are on every trip.'],
  ['shield', 'Women-only trips', 'Groups hosted by women, for women, marked on every tile.'],
];

const STEPS = [
  ['Browse by mood', 'Misty hills, coast, heritage or a ride. Every trip leaves from Bengaluru.'],
  ['Meet the group', 'See your match with each traveller and send a Sanchari request.'],
  ['Go together', 'Pay the host directly, pack, and earn a place badge when you’re back.'],
];

const COLLAGE = [
  [{ d: 'Coorg', h: 210, v: 'scene' }, { d: 'Hampi', h: 150, v: 'type' }, { d: 'Kodaikanal', h: 190, v: 'scene' }],
  [{ d: 'Gokarna', h: 160, v: 'type' }, { d: 'Wayanad', h: 230, v: 'scene' }, { d: 'Munnar', h: 170, v: 'scene' }],
  [{ d: 'Pondicherry', h: 220, v: 'scene' }, { d: 'Chikmagalur', h: 170, v: 'type' }, { d: 'Goa', h: 180, v: 'scene' }],
  [{ d: 'Ooty', h: 190, v: 'scene' }, { d: 'Kodaikanal', h: 160, v: 'type' }, { d: 'Hampi', h: 210, v: 'scene' }],
  [{ d: 'Munnar', h: 150, v: 'type' }, { d: 'Gokarna', h: 220, v: 'scene' }, { d: 'Coorg', h: 170, v: 'type' }],
] as const;

const VIBE_MATCH: Record<string, string[]> = {
  'Misty hills': ['Coorg', 'Chikmagalur', 'Kodaikanal'], Coast: ['Gokarna', 'Pondicherry'], Heritage: ['Hampi', 'Pondicherry'],
  Rides: ['Chikmagalur', 'Coorg', 'Hampi'], Waterfalls: ['Wayanad', 'Coorg'], Slow: ['Wayanad', 'Kodaikanal', 'Coorg'], 'Women-only': ['Wayanad', 'Kodaikanal'],
};

/** Collage column that drifts slowly up and down. */
function DriftColumn({ items, delay, w }: { items: readonly { d: string; h: number; v: string }[]; delay: number; w: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: 9000, delay, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
      Animated.timing(v, { toValue: 0, duration: 9000, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
    ]));
    a.start();
    return () => a.stop();
  }, [v, delay]);
  return (
    <Animated.View style={{ width: w, gap: 10, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -36] }) }] }}>
      {items.map((it) => <Art key={it.d} dest={it.d} seed={it.d + 'hero'} variant={it.v as 'scene' | 'type'} style={[{ height: it.h, borderRadius: 16 }, SH.sm]} />)}
    </Animated.View>
  );
}

const STARS = [[8, 12, 2], [18, 30, 1.5], [27, 9, 1.5], [41, 20, 2], [55, 8, 1.5], [63, 26, 1.5], [72, 13, 2], [84, 22, 1.5], [92, 9, 2], [12, 44, 1.5], [88, 40, 1.5]] as const;

/** Full-bleed sunrise hero: sky gradient, twinkling stars, a rising sun, the big logo, and ridges that melt into the page. */
function DawnHero({ wide, mid, width, pad, onBrowse }: { wide: boolean; mid: boolean; width: number; pad: number; onBrowse: () => void }) {
  const rise = useRef(new Animated.Value(0)).current;
  const twinkle = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(rise, { toValue: 1, duration: 2200, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start();
    const t = Animated.loop(Animated.sequence([
      Animated.timing(twinkle, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
      Animated.timing(twinkle, { toValue: 0, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
    ]));
    t.start();
    return () => t.stop();
  }, [rise, twinkle]);
  const markSize = wide ? 112 : mid ? 92 : 76;
  const wordSize = wide ? 120 : mid ? 84 : 58;
  const headSize = wide ? 46 : mid ? 36 : 28;
  const sun = wide ? 200 : 120;
  const ridgeH = wide ? 240 : 160;
  return (
    <View style={{ width: '100%', overflow: 'hidden' }}>
      <LinearGradient colors={[...SKY]} locations={[...SKY_STOPS]} style={StyleSheet.absoluteFill} />
      {STARS.map(([x, y, r], i) => (
        <Animated.View key={i} pointerEvents="none" style={{ position: 'absolute', left: `${x}%`, top: `${y}%`, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: BRAND.cream,
          opacity: twinkle.interpolate({ inputRange: [0, 1], outputRange: i % 2 ? [0.25, 0.8] : [0.8, 0.25] }) }} />
      ))}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: width / 2 - sun / 2 + (wide ? 300 : 90), bottom: ridgeH * 0.62, width: sun, height: sun,
        transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [sun * 0.7, 0] }) }] }}>
        <View style={{ position: 'absolute', left: -sun * 0.35, top: -sun * 0.35, width: sun * 1.7, height: sun * 1.7, borderRadius: sun, backgroundColor: BRAND.sun, opacity: 0.16 }} />
        <View style={{ width: sun, height: sun, borderRadius: sun / 2, backgroundColor: BRAND.sun, opacity: 0.95 }} />
      </Animated.View>

      <View style={{ width: '100%', maxWidth: 1120, alignSelf: 'center', paddingHorizontal: pad, paddingTop: wide ? 72 : 40, alignItems: 'center', gap: wide ? 22 : 16 }}>
        <FadeIn>
          <View style={{ alignItems: 'center', gap: 12 }}>
            <View style={{ borderRadius: markSize * 0.28, boxShadow: '0 18px 50px rgba(10,8,30,0.45)' }}><BrandMark size={markSize} /></View>
            <Text style={[styles.heroWord, { fontSize: wordSize, lineHeight: wordSize * 1.04, letterSpacing: -wordSize * 0.045 }]} accessibilityRole="header">Sanchari</Text>
          </View>
        </FadeIn>
        <FadeIn delay={120}>
          <View style={styles.kickerDark}><View style={[styles.kickerDot, { backgroundColor: BRAND.marigold }]} /><Text style={styles.kickerDarkText}>Weekend group trips from Bengaluru</Text></View>
        </FadeIn>
        <FadeIn delay={200}>
          <Text style={[styles.heroHead, { fontSize: headSize, lineHeight: headSize * 1.08, letterSpacing: -headSize * 0.035, maxWidth: 820 }]}>Travel with people who travel like you.</Text>
        </FadeIn>
        <FadeIn delay={260}>
          <Text style={styles.heroLede}>Small trips run by verified hosts. See who’s going, and why you’d get along, before you say yes.</Text>
        </FadeIn>
        <FadeIn delay={320}>
          <Row style={{ gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Button title="Browse trips" size="lg" kind="light" onPress={onBrowse} iconRight="arrow-down" style={{ backgroundColor: BRAND.marigold }} />
            <Button title="Sign up free" size="lg" kind="light" onPress={() => router.push('/sign-in')} />
          </Row>
        </FadeIn>
      </View>

      <View style={{ marginTop: wide ? 8 : 4 }}>
      <Svg width={width} height={ridgeH} viewBox="0 0 64 24" preserveAspectRatio="none">
        <Path d="M0 12 C10 7 18 9 26 5 C34 1 44 5 52 2.5 C57 1 61 2 64 3 V24 H0 Z" fill={BRAND.ridge} />
        <Path d="M0 16 C10 11 20 15 30 11 C40 7 50 11 64 8 V24 H0 Z" fill={BRAND.ghat} />
        <Path d="M0 21 C12 18 24 21 36 18.5 C46 16.5 56 19 64 17.5 V24 H0 Z" fill={C.bg} />
      </Svg>
      </View>
    </View>
  );
}

export default function Landing() {
  const { signedIn, profile, tripViews, ready, profileLoading, trips: allTrips, showingSamples } = useStore();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<{ scrollTo: (o: { y: number; animated: boolean }) => void } | null>(null);
  const tripsY = useRef(0);
  const safetyY = useRef(0);
  const [vibe, setVibe] = useState('Misty hills');
  if (ready && signedIn && !profileLoading) return <Redirect href={profile ? '/explore' : '/onboarding'} />;
  const TRIPS = allTrips.filter((t) => t.status !== 'draft');

  const wide = width >= 900;
  const mid = width >= 640;
  const pad = wide ? 40 : 20;
  const colW = Math.min(1120, width) - pad * 2;
  const heroSize = wide ? 88 : mid ? 64 : 50;
  const goTrips = () => scrollRef.current?.scrollTo({ y: tripsY.current - 10, animated: true });
  const goSafety = () => scrollRef.current?.scrollTo({ y: safetyY.current - 10, animated: true });
  const FOOT: [string, () => void][] = [
    ['About and contact', () => router.push('/help')], ['Safety', () => router.push('/guidelines')], ['Host a trip', () => router.push('/post-trip')],
    ['Community guidelines', () => router.push('/guidelines')], ['Privacy', () => router.push('/privacy')], ['Terms', () => router.push('/terms')],
  ];
  const vibeDests = VIBE_MATCH[vibe] ?? [];
  const vibeTrips = TRIPS.filter((t) => (t.vibes ?? []).includes(vibe) || vibeDests.includes(t.dest)).slice(0, 3);
  const hosts = ['karthik', 'rohan', 'sana', 'arjun', 'meera'].map(travellerById);
  const quotes = [REVIEWS[0], REVIEWS[10], REVIEWS[2], REVIEWS[8]];
  const section = { width: '100%' as const, maxWidth: 1120, alignSelf: 'center' as const, paddingHorizontal: pad };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView ref={scrollRef as never} showsVerticalScrollIndicator={false} stickyHeaderIndices={[0]}>
        {/* Header */}
        <SafeAreaView edges={['top']} style={styles.headerWrap}>
          <View style={[section, styles.header]}>
            <Logo size={30} dark={false} />
            <Row style={{ gap: wide ? 28 : 12 }}>
              {wide ? ([['Trips', goTrips], ['Safety', goSafety], ['Host a trip', () => router.push('/post-trip')]] as [string, () => void][]).map(([l, fn]) => (
                <Pressable key={l} onPress={fn} accessibilityRole="link" style={styles.navBox}><Text style={styles.nav}>{l}</Text></Pressable>
              )) : null}
              <Pressable onPress={() => router.push('/sign-in')} accessibilityRole="link" style={styles.navBox} testID="login"><Text style={styles.nav}>Log in</Text></Pressable>
              <Button title="Sign up" size="sm" kind="light" onPress={() => router.push('/sign-in')} style={{ minHeight: 44, backgroundColor: BRAND.marigold }} testID="signup" />
            </Row>
          </View>
        </SafeAreaView>

        {/* Hero: sunrise over the Ghats, in the colours of the logo */}
        <DawnHero wide={wide} mid={mid} width={width} pad={pad} onBrowse={goTrips} />

        {/* Collage */}
        <View style={{ height: wide ? 520 : 430, overflow: 'hidden', marginTop: 8 }}>
          <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'center', paddingTop: 8 }}>
            {(wide ? COLLAGE : COLLAGE.slice(0, 3)).map((col, i) => (
              <View key={i} style={{ marginTop: [0, 44, 18, 60, 8][i] }}>
                <DriftColumn items={col} delay={i * 1400} w={wide ? 200 : Math.floor((width - 20 - 20) / 3)} />
              </View>
            ))}
          </View>
          <LinearGradient colors={['rgba(247,245,243,0)', C.bg]} style={styles.fade} pointerEvents="none" />
        </View>

        {/* Proof strip */}
        <View style={[section, { marginTop: 8 }]}>
          <View style={[styles.proof, wide && { flexWrap: 'nowrap' }]}>
            {[['24h', 'host review by a person'], ['15', 'requests a day, no spam'], ['0', 'swiping. This isn’t dating'], ['112', 'one tap away on every trip']].map(([n, l]) => (
              <View key={n} style={[styles.proofItem, { width: wide ? '25%' : '50%' }]}>
                <Text style={styles.proofNum}>{n}</Text>
                <Text style={styles.proofLabel}>{l}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Search demo */}
        <View style={[section, styles.block]}>
          <Text style={styles.h2}>Search by mood.</Text>
          <Text style={styles.sub}>Pick a feeling, not a filter. Trips are tagged by the people who host them.</Text>
          <View style={[styles.searchCard, SH.md]}>
            <View style={styles.search}>
              <Feather name="search" size={18} color={C.ink} />
              <Text style={styles.searchText} numberOfLines={1}>{vibe.toLowerCase()} this month</Text>
              <View style={styles.caret} />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
              {VIBES.map((v) => <Chip key={v} small label={v} dot={artFor(VIBE_MATCH[v]?.[0] ?? 'Coorg').mid} on={vibe === v} onPress={() => setVibe(v)} />)}
            </ScrollView>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {vibeTrips.map((t, i) => (
                <FadeIn key={vibe + t.id} delay={i * 70} style={{ flex: 1 }}>
                  <Press onPress={() => router.push(`/trip/${t.id}`)} accessibilityRole="link" style={{ gap: 6 }}>
                    <Art dest={t.dest} seed={t.id} style={{ height: 120, borderRadius: 12 }} />
                    <Text style={styles.miniTitle} numberOfLines={1}>{t.dest}</Text>
                    <Text style={styles.miniMeta} numberOfLines={1}>{shortDates(t.startDate, t.endDate)}</Text>
                    <Text style={[styles.miniTitle, { fontSize: 12.5, marginTop: -4 }]}>{rupees(t.pricePerPerson)}</Text>
                  </Press>
                </FadeIn>
              ))}
              {vibeTrips.length < 3 ? Array.from({ length: 3 - vibeTrips.length }).map((_, i) => <View key={i} style={{ flex: 1 }} />) : null}
            </View>
          </View>
        </View>

        {/* Features */}
        <View style={[section, styles.block]}>
          <Text style={styles.h2}>Built for trust.</Text>
          <View style={[styles.features, !mid && styles.featList]}>
            {FEATURES.map(([ic, t, d]) => (
              mid ? (
                <View key={t} style={[styles.feature, { width: wide ? '31.5%' : '48%' }]}>
                  <View style={styles.featIcon}><Feather name={ic} size={18} color={C.ink} /></View>
                  <H3>{t}</H3>
                  <Text style={styles.featText}>{d}</Text>
                </View>
              ) : (
                <View key={t} style={styles.featRow}>
                  <View style={styles.featIcon}><Feather name={ic} size={17} color={C.ink} /></View>
                  <View style={{ flex: 1, gap: 3 }}><H3>{t}</H3><Text style={styles.featText}>{d}</Text></View>
                </View>
              )
            ))}
          </View>
        </View>

        {/* How it works */}
        <View style={[section, styles.block]}>
          <Text style={styles.h2}>Three steps to Saturday.</Text>
          <View style={{ gap: 0, flexDirection: wide ? 'row' : 'column' }}>
            {STEPS.map(([t, d], i) => (
              <View key={t} style={[styles.step, wide && { flex: 1, borderTopWidth: 1, borderBottomWidth: 0, paddingRight: 24 }]}>
                <Text style={styles.stepNum}>0{i + 1}</Text>
                <View style={{ flex: 1, gap: 4 }}>
                  <H3>{t}</H3>
                  <Text style={styles.featText}>{d}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Trips */}
        <View style={[section, styles.block]} onLayout={(e) => { tripsY.current = e.nativeEvent.layout.y; }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.h2}>Leaving soon.</Text>
              <Text style={styles.sub}>{TRIPS.length} trip{TRIPS.length === 1 ? '' : 's'} leaving from Bengaluru.</Text>
            </View>
          </Row>
          <Masonry trips={TRIPS} columns={wide ? 4 : mid ? 3 : 2} />
          <Text style={[styles.sub, { textAlign: 'center', fontSize: 13 }]}>{showingSamples ? 'Trips marked “Sample trip” show how Sanchari works. ' : ''}Prices are per person, paid to the host by UPI.</Text>
        </View>

        {/* Hosts */}
        <View style={[section, styles.block]}>
          <Text style={styles.h2}>Hosts worth travelling with.</Text>
          <Text style={styles.sub}>Every host is approved by the Sanchari team before they can post a trip.</Text>
          <View style={[styles.list, SH.sm]}>
            {hosts.map((h, i) => {
              const runs = TRIPS.filter((t) => t.hostId === h.id);
              const rating = runs[0]?.hostRating ?? 4.8;
              return (
                <View key={h.id} style={[styles.person, i > 0 && styles.personLine]}>
                  <Avatar name={h.firstName} size={46} />
                  <View style={{ flex: 1, gap: 1 }}>
                    <Row style={{ gap: 5 }}><Text style={styles.personName}>{h.firstName}</Text>{h.verified.id ? <Verified size={14} /> : null}</Row>
                    <Text style={styles.personHandle} numberOfLines={1}>@{h.handle}</Text>
                    <Text style={styles.personHandle} numberOfLines={1}>★ {rating.toFixed(1)} · {h.level}</Text>
                  </View>
                  <Button title="Send request" kind="outline" size="sm" onPress={() => router.push('/sign-in')} style={{ minHeight: 44, paddingHorizontal: 12 }} />
                </View>
              );
            })}
          </View>
        </View>

        {/* Reviews */}
        <View style={[styles.block]}>
          <View style={section}><Text style={styles.h2}>Said after the trip.</Text></View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: Math.max(pad, (width - 1120) / 2 + pad) }}>
            {quotes.map((q) => {
              const by = travellerById(q.by), host = travellerById(q.hostId);
              return (
                <View key={q.text} style={[styles.quote, SH.sm]}>
                  <Text style={styles.quoteMark}>“</Text>
                  <Text style={styles.quoteText}>{q.text}</Text>
                  <Row style={{ gap: 10, marginTop: 'auto' }}>
                    <Avatar name={by.firstName} size={32} />
                    <View><Text style={styles.personName}>{by.firstName}</Text><Text style={styles.personHandle}>with {host.firstName} · {q.trip}</Text></View>
                  </Row>
                </View>
              );
            })}
          </ScrollView>
        </View>

        {/* Safety */}
        <View style={[section, styles.block]} onLayout={(e) => { safetyY.current = e.nativeEvent.layout.y; }}>
          <View style={[styles.safety, wide && { flexDirection: 'row', alignItems: 'center' }]}>
            <View style={styles.sosArt}>
              {[120, 90, 60].map((s, i) => <View key={s} style={[styles.sosRing, { width: s, height: s, borderRadius: s / 2, opacity: 0.18 + i * 0.22 }]} />)}
              <View style={styles.sosCore}><Text style={styles.sosText}>SOS</Text></View>
            </View>
            <View style={{ flex: 1, gap: 12 }}>
              <Text style={[styles.h2, { color: C.white }]}>Safety is built in.</Text>
              {['Every new host’s first trip is checked by a person before it goes public', 'Profiles are private until you accept a request', 'Report or block anyone, any time. Reports go to a person on the team', 'In an emergency, call 112. A one-tap trip SOS is being built next'].map((x) => (
                <Row key={x} style={{ alignItems: 'flex-start', gap: 10 }}><Feather name="check" size={16} color="#9FD8C2" style={{ marginTop: 2 }} /><Text style={styles.safetyText}>{x}</Text></Row>
              ))}
            </View>
          </View>
        </View>

        {/* Final CTA */}
        <View style={[section, styles.block, { alignItems: wide ? 'center' : 'flex-start', paddingVertical: 40 }]}>
          <Text style={[styles.hero, { fontSize: wide ? 64 : 40, lineHeight: wide ? 64 : 41, letterSpacing: -2, textAlign: wide ? 'center' : 'left' }]}>Your next weekend has a seat for you.</Text>
          <Row style={{ gap: 10, flexWrap: 'wrap' }}>
            <Button title="Sign up free" size="lg" onPress={() => router.push('/sign-in')} />
            <Button title="Browse trips" size="lg" kind="outline" onPress={goTrips} />
          </Row>
        </View>

        {/* Footer: big brand band */}
        <LinearGradient colors={[BRAND.night, '#2A2050']} style={styles.footer}>
          <View style={[section, { gap: 22 }]}>
            <Row style={{ gap: wide ? 22 : 14, alignItems: 'center' }}>
              <BrandMark size={wide ? 96 : 64} />
              <Text style={[styles.footWord, { fontSize: wide ? 96 : 54, letterSpacing: wide ? -4 : -2.2 }]}>Sanchari</Text>
            </Row>
            <Text style={styles.footTag}>Find your people before you pack your bags.</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 22, rowGap: 10 }}>
              {FOOT.map(([l, fn]) => <Pressable key={l} onPress={fn} accessibilityRole="link" style={styles.footBox}><Text style={styles.footLink}>{l}</Text></Pressable>)}
            </View>
            <Text style={styles.footSmall}>Made in Bengaluru for weekend travellers. 18+ only. © 2026 Sanchari.</Text>
          </View>
        </LinearGradient>
      </ScrollView>
      <SignUpWall visible={!signedIn && tripViews.length >= 3} />
    </View>
  );
}

const styles = StyleSheet.create({
  headerWrap: { backgroundColor: 'rgba(28,26,58,0.97)' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 },
  nav: { fontFamily: F.bodySemi, fontSize: 14.5, color: BRAND.cream },
  kicker: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', borderWidth: 1, borderColor: C.line, backgroundColor: C.white, borderRadius: R.pill, paddingVertical: 6, paddingHorizontal: 12 },
  kickerDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.accent },
  kickerText: { fontFamily: F.bodySemi, fontSize: 12.5, color: C.ink },
  hero: { fontFamily: F.display, color: C.ink },
  lede: { fontFamily: F.body, fontSize: 17, lineHeight: 26, color: C.inkSoft, maxWidth: 520 },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 140 },
  proof: { flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line, paddingVertical: 8 },
  proofItem: { paddingVertical: 16, paddingRight: 12, gap: 2 },
  proofNum: { fontFamily: F.display, fontSize: 36, letterSpacing: -1.6, color: C.ink, lineHeight: 40 },
  proofLabel: { fontFamily: F.body, fontSize: 13, color: C.muted, lineHeight: 18 },
  block: { marginTop: 64, gap: 16 },
  h2: { fontFamily: F.display, fontSize: 32, lineHeight: 34, letterSpacing: -1.4, color: C.ink },
  sub: { fontFamily: F.body, fontSize: 15, lineHeight: 22, color: C.muted, marginTop: 2 },
  searchCard: { backgroundColor: C.white, borderRadius: 24, padding: 14, gap: 14, borderWidth: 1, borderColor: C.line },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.bg, borderRadius: R.pill, paddingHorizontal: 16, height: 50 },
  searchText: { fontFamily: F.bodyMed, fontSize: 15.5, color: C.ink, flexShrink: 1 },
  caret: { width: 2, height: 20, backgroundColor: C.ink, marginLeft: -6 },
  miniTitle: { fontFamily: F.bodySemi, fontSize: 13.5, color: C.ink },
  miniMeta: { fontFamily: F.body, fontSize: 11.5, color: C.muted, marginTop: -4 },
  features: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  feature: { backgroundColor: C.white, borderRadius: R.lg, padding: 20, gap: 8, borderWidth: 1, borderColor: C.line },
  featList: { backgroundColor: C.white, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16, rowGap: 0 },
  featRow: { width: '100%', flexDirection: 'row', gap: 14, paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.lineStrong },
  featIcon: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  featText: { fontFamily: F.body, fontSize: 14, lineHeight: 20, color: C.muted },
  step: { flexDirection: 'row', gap: 18, paddingVertical: 20, borderBottomWidth: 1, borderColor: C.line },
  stepNum: { fontFamily: F.display, fontSize: 15, color: C.accent, width: 26, marginTop: 1 },
  list: { backgroundColor: C.white, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  personLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.lineStrong },
  personName: { fontFamily: F.bodyBold, fontSize: 15, color: C.ink },
  personHandle: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  quote: { width: 290, minHeight: 210, backgroundColor: C.white, borderRadius: R.lg, padding: 20, gap: 8, borderWidth: 1, borderColor: C.line },
  quoteMark: { fontFamily: F.display, fontSize: 40, lineHeight: 40, color: C.ink, height: 26 },
  quoteText: { fontFamily: F.bodyMed, fontSize: 16, lineHeight: 23, color: C.ink, letterSpacing: -0.2 },
  safety: { backgroundColor: BRAND.night, borderRadius: R.xl, padding: 24, gap: 24 },
  sosArt: { width: 130, height: 130, alignItems: 'center', justifyContent: 'center' },
  sosRing: { position: 'absolute', backgroundColor: '#E5483B' },
  sosCore: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#E5483B', alignItems: 'center', justifyContent: 'center' },
  sosText: { fontFamily: F.display, color: C.white, fontSize: 13, letterSpacing: 0.5 },
  safetyText: { fontFamily: F.body, fontSize: 15, lineHeight: 22, color: '#E7E4DF', flex: 1 },
  navBox: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  footBox: { minHeight: 44, justifyContent: 'center' },
  footer: { marginTop: 24, paddingTop: 48, paddingBottom: 56 },
  footWord: { fontFamily: F.display, color: BRAND.cream },
  footTag: { fontFamily: F.bodyMed, fontSize: 18, lineHeight: 26, color: BRAND.sun },
  footLink: { fontFamily: F.bodySemi, fontSize: 14, color: BRAND.cream },
  footSmall: { fontFamily: F.body, fontSize: 12.5, color: 'rgba(255,244,222,0.7)' },
  heroWord: { fontFamily: F.display, color: BRAND.cream, textAlign: 'center' },
  heroHead: { fontFamily: F.display, color: '#FFFFFF', textAlign: 'center' },
  heroLede: { fontFamily: F.body, fontSize: 17, lineHeight: 26, color: 'rgba(255,244,222,0.9)', textAlign: 'center', maxWidth: 540 },
  kickerDark: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: 'rgba(255,244,222,0.3)', backgroundColor: 'rgba(255,244,222,0.08)', borderRadius: R.pill, paddingVertical: 6, paddingHorizontal: 12 },
  kickerDarkText: { fontFamily: F.bodySemi, fontSize: 12.5, color: BRAND.cream },
});
