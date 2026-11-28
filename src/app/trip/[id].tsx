import Feather from '@expo/vector-icons/Feather';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { Art } from '@/components/Art';
import { SignUpWall } from '@/components/SignUpWall';
import { SaveButton, isWomenOnly, nights, shortDates } from '@/components/TripCard';
import { Accordion, Avatar, Body, Button, FadeIn, H2, H3, IconButton, MAX_W, Meter, Muted, Pill, Row, Screen, Sheet, Star, Stars, Verified } from '@/components/ui';
import { fmtDates, reviewsFor, rupees, travellerById, tripById } from '@/data/sample';
import { profileComplete, useStore } from '@/lib/store';
import { C, F, R, S, SH, artFor } from '@/theme';

const INCL_ICON = (x: string): React.ComponentProps<typeof Feather>['name'] =>
  /night|stay|hut|homestay|bungalow|camp|cottage|guesthouse/i.test(x) ? 'home'
    : /meal|breakfast|dinner|food/i.test(x) ? 'coffee'
      : /guide|walk|trek|lead|session|bouldering/i.test(x) ? 'flag'
        : /jeep|boat|cycle|vehicle|rental|cab/i.test(x) ? 'truck' : 'check';

function splitStop(s: string) {
  const m = s.match(/^(\d{1,2}(?::\d{2})?\s?(?:AM|PM))\s+(.*)$/i);
  return m ? { time: m[1], what: m[2] } : { time: '', what: s };
}

/** A stylised street map for the meeting point. Drawn, not a real map. */
function MeetMap({ dest }: { dest: string }) {
  const p = artFor(dest);
  return (
    <View style={styles.map}>
      <Svg width="100%" height="100%" viewBox="0 0 340 150" preserveAspectRatio="xMidYMid slice">
        <Rect width={340} height={150} fill="#ECE8E1" />
        <Rect x={20} y={12} width={90} height={50} rx={6} fill="#E2DDD4" />
        <Rect x={210} y={84} width={110} height={56} rx={6} fill="#E2DDD4" />
        <Path d="M0,110 C80,100 120,60 200,64 S300,30 340,26" stroke="#FFFFFF" strokeWidth={14} fill="none" />
        <Line x1={150} y1={0} x2={170} y2={150} stroke="#FFFFFF" strokeWidth={9} />
        <Line x1={0} y1={40} x2={340} y2={70} stroke="#FFFFFF" strokeWidth={6} />
        <Line x1={260} y1={0} x2={240} y2={150} stroke="#FFFFFF" strokeWidth={6} />
        <Rect x={40} y={92} width={60} height={40} rx={8} fill={p.far} opacity={0.6} />
        <Path d="M30,118 C90,108 120,72 165,66" stroke={C.ink} strokeWidth={3} strokeDasharray="2 6" strokeLinecap="round" fill="none" />
        <Circle cx={165} cy={66} r={20} fill={C.accent} opacity={0.18} />
        <Circle cx={165} cy={66} r={8} fill={C.accent} stroke="#fff" strokeWidth={3} />
        <Circle cx={30} cy={118} r={5} fill={C.ink} />
      </Svg>
    </View>
  );
}

export default function TripPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const trip = tripById(String(id));
  const store = useStore();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [peek, setPeek] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (trip && !store.signedIn) store.viewTrip(trip.id); }, [trip?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!trip) return <Screen><H2>Trip not found</H2><Button title="Back to trips" onPress={() => router.replace('/')} /></Screen>;

  const host = travellerById(trip.hostId);
  const total = trip.ratio.men + trip.ratio.women || 1;
  const sentInterest = store.interests.includes(trip.id);
  const wallOn = !store.signedIn && store.tripViews.length > 3;
  const reviews = reviewsFor(host.id);
  const heroH = Math.min(420, Math.max(320, width * 0.9));
  const back = () => (router.canGoBack() ? router.back() : router.replace(store.signedIn ? '/explore' : '/'));
  const onInterest = () => {
    if (!store.signedIn) return router.push('/sign-in');
    if (!profileComplete(store.profile)) return router.push('/onboarding');
    store.sendTripInterest(trip.id);
    setNotice(`Request sent. ${host.firstName} will review your profile and reply here. Payment is by UPI to ${host.firstName} once you are accepted.`);
  };
  const barOpacity = y.interpolate({ inputRange: [heroH - 140, heroH - 80], outputRange: [0, 1], extrapolate: 'clamp' });
  const heroScale = y.interpolate({ inputRange: [-200, 0], outputRange: [1.4, 1], extrapolate: 'clamp' });

  const facts: [React.ComponentProps<typeof Feather>['name'], string, string][] = [
    ['calendar', shortDates(trip.startDate, trip.endDate), `${nights(trip)} night${nights(trip) > 1 ? 's' : ''}`],
    ['users', `${trip.groupSize} people`, `${trip.spotsLeft} spots left`],
    ['user-check', `Ages ${trip.ageRange[0]}–${trip.ageRange[1]}`, trip.ratio.targetLabel],
    ['navigation', `${trip.km} km`, `${trip.drive} from Bengaluru`],
  ];

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: false })}
        contentContainerStyle={{ paddingBottom: 130 + insets.bottom }}>
        {/* Hero art */}
        <Animated.View style={{ height: heroH, transform: [{ scale: heroScale }] }}>
          <Art dest={trip.dest} seed={trip.id} style={{ flex: 1 }} label={`Illustration of ${trip.dest}`} />
        </Animated.View>

        <View style={[styles.sheet, { maxWidth: MAX_W }]}>
          <FadeIn style={{ gap: 12 }}>
            <Row style={{ flexWrap: 'wrap', gap: 6 }}>
              <Pill tone="accent" icon="check" label={trip.hostType === 'Verified organiser' ? 'Verified organiser' : 'Approved host'} />
              {isWomenOnly(trip) ? <Pill tone="ink" icon="shield" label="Women-only" /> : null}
              {(trip.vibes ?? [trip.style]).slice(0, 2).map((v) => <Pill key={v} tone="line" label={v} />)}
            </Row>
            <Text style={styles.title}>{trip.title}</Text>
            <Muted>{trip.dest} · {artFor(trip.dest).region} · {fmtDates(trip.startDate, trip.endDate)}</Muted>
          </FadeIn>

          {/* Facts */}
          <View style={styles.facts}>
            {facts.map(([ic, a, b]) => (
              <View key={a} style={styles.fact}>
                <Feather name={ic} size={17} color={C.ink} />
                <Text style={styles.factA}>{a}</Text>
                <Text style={styles.factB} numberOfLines={1}>{b}</Text>
              </View>
            ))}
          </View>

          <View style={{ gap: 8 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={styles.small}>{trip.groupSize - trip.spotsLeft} joined</Text>
              <Text style={[styles.small, { color: C.accent }]}>{trip.spotsLeft} of {trip.groupSize} spots left</Text>
            </Row>
            <Meter value={(trip.groupSize - trip.spotsLeft) / trip.groupSize} color={C.accent} />
          </View>

          {trip.summary ? <Body style={{ fontSize: 16.5, lineHeight: 25 }}>{trip.summary}</Body> : null}

          {/* Host */}
          <View style={[styles.card, SH.sm]}>
            <Row style={{ gap: 14 }}>
              <Avatar name={host.firstName} size={58} />
              <View style={{ flex: 1, gap: 2 }}>
                <Row style={{ gap: 6 }}><H3>Hosted by {host.firstName}</H3>{host.verified.id ? <Verified /> : null}</Row>
                <Muted>{trip.hostType} · {trip.hostTripsRun} trips run · {host.level}</Muted>
              </View>
            </Row>
            <View style={styles.hostStats}>
              <View style={styles.hostStat}><Text style={styles.statNum}>{trip.hostRating.toFixed(1)}</Text><Stars value={trip.hostRating} size={10} /></View>
              <View style={styles.hostStat}><Text style={styles.statNum}>{trip.hostReviews}</Text><Text style={styles.statLabel}>reviews</Text></View>
              <View style={[styles.hostStat, { borderRightWidth: 0 }]}><Text style={styles.statNum}>{host.tripsDone}</Text><Text style={styles.statLabel}>trips taken</Text></View>
            </View>
            <Row style={{ gap: 8 }}>
              <Feather name="shield" size={14} color={C.accent} />
              <Text style={[styles.small, { color: C.accentInk, flex: 1 }]}>ID, selfie and references checked by the Sanchari team.</Text>
            </Row>
          </View>

          {/* Who's going */}
          <View style={{ gap: 14 }}>
            <H2>Who’s going</H2>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
              {trip.memberIds.map((m) => {
                const t = travellerById(m);
                return (
                  <Pressable key={m} onPress={() => setPeek(m)} style={{ alignItems: 'center', gap: 6, width: 62 }} accessibilityRole="button" accessibilityLabel={`View ${t.firstName}`}>
                    <Avatar name={t.firstName} size={56} active={m === trip.hostId} />
                    <Text style={styles.small} numberOfLines={1}>{m === trip.hostId ? 'Host' : t.firstName}</Text>
                  </Pressable>
                );
              })}
              {Array.from({ length: Math.min(trip.spotsLeft, 3) }).map((_, i) => (
                <View key={i} style={{ alignItems: 'center', gap: 6, width: 62 }}>
                  <View style={styles.openSpot}><Feather name="plus" size={18} color={C.muted} /></View>
                  <Text style={[styles.small, { color: C.muted }]}>Open</Text>
                </View>
              ))}
            </ScrollView>
            <View style={{ gap: 8 }}>
              <View style={styles.ratio}>
                <View style={{ flex: trip.ratio.men || 0.001, backgroundColor: C.ink }} />
                <View style={{ width: 3 }} />
                <View style={{ flex: trip.ratio.women || 0.001, backgroundColor: C.lineStrong }} />
              </View>
              <Row style={{ justifyContent: 'space-between' }}>
                <Row style={{ gap: 12 }}>
                  <Row style={{ gap: 5 }}><View style={[styles.key, { backgroundColor: C.ink }]} /><Text style={styles.small}>{Math.round((trip.ratio.men / total) * 100)}% men</Text></Row>
                  <Row style={{ gap: 5 }}><View style={[styles.key, { backgroundColor: C.lineStrong }]} /><Text style={styles.small}>{Math.round((trip.ratio.women / total) * 100)}% women</Text></Row>
                </Row>
                <Text style={[styles.small, { color: C.muted }]}>{trip.ratio.targetLabel}</Text>
              </Row>
            </View>
            <Muted style={{ fontSize: 13 }}>Tap anyone for a short, view-only profile. Requests open once you’ve joined the trip.</Muted>
          </View>

          {/* Itinerary */}
          <View style={{ gap: 6 }}>
            <H2>Day by day</H2>
            {trip.itinerary.map((d, di) => (
              <View key={d.day} style={{ marginTop: 10 }}>
                <Row style={{ gap: 10, marginBottom: 6 }}>
                  <View style={styles.dayBadge}><Text style={styles.dayBadgeText}>Day {di + 1}</Text></View>
                  <Text style={styles.dayTitle}>{d.day}</Text>
                </Row>
                {d.plan.split(' · ').map((stop, si, arr) => {
                  const { time, what } = splitStop(stop);
                  return (
                    <View key={stop} style={styles.stop}>
                      <View style={styles.rail}>
                        <View style={[styles.node, si === 0 && { backgroundColor: C.ink }]} />
                        {si < arr.length - 1 ? <View style={styles.railLine} /> : null}
                      </View>
                      <View style={{ flex: 1, paddingBottom: 14, flexDirection: 'row', gap: 10 }}>
                        <Text style={styles.time}>{time}</Text>
                        <Text style={styles.what}>{what}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            ))}
          </View>

          {/* Meeting point */}
          <View style={[styles.card, SH.sm, { padding: 0, overflow: 'hidden' }]}>
            <MeetMap dest={trip.dest} />
            <View style={{ padding: 16, gap: 4 }}>
              <Row style={{ gap: 8 }}><Feather name="map-pin" size={15} color={C.ink} /><H3>Meeting point</H3></Row>
              <Body>{trip.meetingPoint}</Body>
              <Muted style={{ fontSize: 13 }}>The exact pin is shared in the trip group once you’re accepted.</Muted>
            </View>
          </View>

          {/* Included */}
          <View style={{ gap: 12 }}>
            <H2>What’s included</H2>
            <View style={styles.incl}>
              {trip.includes.map((x) => (
                <View key={x} style={styles.inclItem}>
                  <View style={styles.inclIcon}><Feather name={INCL_ICON(x)} size={16} color={C.ink} /></View>
                  <Text style={styles.inclText}>{x}</Text>
                </View>
              ))}
            </View>
            <View style={{ gap: 6, marginTop: 4 }}>
              {trip.excludes.map((x) => <Row key={x} style={{ gap: 8 }}><Feather name="x" size={14} color={C.muted} /><Muted>{x}</Muted></Row>)}
            </View>
            {trip.stay || trip.transport ? (
              <Row style={{ gap: 10, marginTop: 6 }}>
                {trip.stay ? <View style={styles.mini}><Text style={styles.miniLabel}>Stay</Text><Text style={styles.miniVal}>{trip.stay}</Text></View> : null}
                {trip.transport ? <View style={styles.mini}><Text style={styles.miniLabel}>Getting there</Text><Text style={styles.miniVal}>{trip.transport}</Text></View> : null}
              </Row>
            ) : null}
          </View>

          {/* Reviews */}
          <View style={{ gap: 12 }}>
            <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <H2>Host reviews</H2>
              <Row style={{ gap: 6 }}><Star size={14} /><Text style={styles.dayTitle}>{trip.hostRating.toFixed(1)} · {trip.hostReviews}</Text></Row>
            </Row>
            {reviews.length ? reviews.map((r) => {
              const by = travellerById(r.by);
              return (
                <View key={r.text} style={[styles.card, { gap: 10 }]}>
                  <Row style={{ gap: 10 }}>
                    <Avatar name={by.firstName} size={34} />
                    <View style={{ flex: 1 }}><Text style={styles.dayTitle}>{by.firstName}</Text><Text style={[styles.small, { color: C.muted }]}>{r.trip} · {r.when}</Text></View>
                    <Stars value={r.rating} size={11} />
                  </Row>
                  <Body style={{ fontSize: 15 }}>{r.text}</Body>
                </View>
              );
            }) : <Muted>{host.firstName} is a new host. Reviews show here after their first trip.</Muted>}
          </View>

          {/* Policies */}
          <View>
            <H2>Good to know</H2>
            <Accordion title="Cancellation and refunds" icon="rotate-ccw">
              {trip.refundRules.map((r) => <Row key={r} style={{ alignItems: 'flex-start', gap: 8 }}><Text style={styles.bullet}>•</Text><Muted style={{ flex: 1 }}>{r}</Muted></Row>)}
            </Accordion>
            <Accordion title="Paying the host" icon="smartphone">
              <Muted>Sanchari doesn’t take payments yet. Once {host.firstName} accepts you, pay them directly by UPI and keep the receipt in the trip chat. Refunds come from the host.</Muted>
            </Accordion>
            <Accordion title="Safety on this trip" icon="shield">
              <Muted>Hold SOS for 3 seconds to alert your emergency contacts, the trip group and the Sanchari team with your location. No internet? Call 112.</Muted>
            </Accordion>
            <Accordion title="Community guidelines" icon="heart">
              <Muted>Sanchari is for travel friendships. Be on time, respect the group, and report anything that feels off.</Muted>
            </Accordion>
          </View>

          {notice ? <FadeIn><View style={styles.notice}><Feather name="check-circle" size={18} color={C.accent} /><Text style={styles.noticeText}>{notice}</Text></View></FadeIn> : null}
        </View>
      </Animated.ScrollView>

      {/* Floating top controls + sticky title bar */}
      <Animated.View pointerEvents="none" style={[styles.stickyBg, { opacity: barOpacity, height: 64 + insets.top }]} />
      <SafeAreaView edges={['top']} style={styles.top} pointerEvents="box-none">
        <View style={styles.topInner} pointerEvents="box-none">
          <IconButton name="arrow-left" label="Back" onPress={back} />
          <Animated.Text numberOfLines={1} style={[styles.stickyTitle, { opacity: barOpacity }]}>{trip.dest}</Animated.Text>
          <Row style={{ gap: 8 }}>
            <IconButton name="share" label="Share trip" onPress={() => setNotice('Link copied. Share it on WhatsApp with your friends.')} />
            <View style={[{ borderRadius: 20 }, SH.sm]}><SaveButton tripId={trip.id} size={40} onLight /></View>
          </Row>
        </View>
      </SafeAreaView>

      {/* Sticky bottom CTA */}
      <View style={[styles.cta, { paddingBottom: 12 + insets.bottom }]}>
        <View style={styles.ctaInner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.price}>{rupees(trip.pricePerPerson)}</Text>
            <Text style={[styles.small, { color: C.muted }]}>per person · UPI to host</Text>
          </View>
          <Button title={sentInterest ? 'Request sent' : 'Request to join'} icon={sentInterest ? 'check' : undefined} disabled={sentInterest} onPress={onInterest} size="lg" style={{ paddingHorizontal: 26 }} />
        </View>
      </View>

      {/* View-only member profile (spec Q36): no contact, no request */}
      <Sheet visible={!!peek} onClose={() => setPeek(null)}>
        {peek ? (() => {
          const t = travellerById(peek);
          return (
            <>
              <Row style={{ gap: 14 }}>
                <Avatar name={t.firstName} size={64} />
                <View style={{ flex: 1 }}>
                  <Row style={{ gap: 6 }}><H2>{t.firstName}, {t.age}</H2>{t.verified.id ? <Verified /> : null}</Row>
                  <Muted>@{t.handle} · {t.occupation}</Muted>
                </View>
              </Row>
              <Row style={{ flexWrap: 'wrap', gap: 6 }}>
                <Pill tone="ink" label={t.level} />
                {t.styles.map((s) => <Pill key={s} tone="line" label={s} />)}
              </Row>
              <Muted>{t.tripsDone} trips completed · Speaks {t.languages.join(', ')}</Muted>
              <View style={styles.viewOnly}><Feather name="eye" size={14} color={C.inkSoft} /><Text style={[styles.small, { flex: 1 }]}>View only. You can send a Sanchari request after you join this trip.</Text></View>
              <Button title="Close" kind="outline" onPress={() => setPeek(null)} />
            </>
          );
        })() : null}
      </Sheet>
      <SignUpWall visible={wallOn} />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { marginTop: -28, backgroundColor: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 24, gap: 28, width: '100%', alignSelf: 'center' },
  title: { fontFamily: F.display, fontSize: 30, lineHeight: 33, letterSpacing: -1.3, color: C.ink },
  facts: { flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line, marginVertical: -6 },
  fact: { width: '50%', paddingVertical: 14, gap: 3, paddingRight: 8 },
  factA: { fontFamily: F.bodyBold, fontSize: 15, color: C.ink, marginTop: 4 },
  factB: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  small: { fontFamily: F.bodySemi, fontSize: 12.5, color: C.ink },
  card: { backgroundColor: C.white, borderRadius: R.lg, padding: 18, gap: 14, borderWidth: 1, borderColor: C.line },
  hostStats: { flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line, paddingVertical: 12 },
  hostStat: { flex: 1, alignItems: 'center', gap: 3, borderRightWidth: 1, borderRightColor: C.line },
  statNum: { fontFamily: F.display, fontSize: 20, color: C.ink, letterSpacing: -0.6 },
  statLabel: { fontFamily: F.body, fontSize: 11.5, color: C.muted },
  openSpot: { width: 56, height: 56, borderRadius: 28, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.lineStrong, alignItems: 'center', justifyContent: 'center' },
  ratio: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden' },
  key: { width: 8, height: 8, borderRadius: 4 },
  dayBadge: { backgroundColor: C.ink, borderRadius: R.pill, paddingVertical: 4, paddingHorizontal: 10 },
  dayBadgeText: { fontFamily: F.bodyBold, fontSize: 11.5, color: C.white },
  dayTitle: { fontFamily: F.bodyBold, fontSize: 14.5, color: C.ink },
  stop: { flexDirection: 'row', gap: 12 },
  rail: { width: 14, alignItems: 'center' },
  node: { width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: C.ink, backgroundColor: C.bg, marginTop: 4 },
  railLine: { flex: 1, width: 1.5, backgroundColor: C.lineStrong, marginTop: 2 },
  time: { fontFamily: F.bodyBold, fontSize: 13, color: C.ink, width: 64 },
  what: { fontFamily: F.body, fontSize: 14.5, lineHeight: 20, color: C.inkSoft, flex: 1 },
  map: { height: 150, backgroundColor: '#ECE8E1' },
  incl: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  inclItem: { width: '48.5%', backgroundColor: C.white, borderRadius: R.md, padding: 14, gap: 10, borderWidth: 1, borderColor: C.line, minHeight: 104 },
  inclIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
  inclText: { fontFamily: F.bodySemi, fontSize: 13.5, lineHeight: 18, color: C.ink },
  mini: { flex: 1, borderRadius: R.md, backgroundColor: C.surface2, padding: 14, gap: 3 },
  miniLabel: { fontFamily: F.body, fontSize: 12, color: C.muted },
  miniVal: { fontFamily: F.bodySemi, fontSize: 13.5, color: C.ink },
  bullet: { fontFamily: F.bodyBold, color: C.ink, fontSize: 14 },
  notice: { flexDirection: 'row', gap: 10, backgroundColor: C.accentSoft, borderRadius: R.md, padding: 14, alignItems: 'flex-start' },
  noticeText: { fontFamily: F.bodyMed, fontSize: 14, lineHeight: 20, color: C.accentInk, flex: 1 },
  stickyBg: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: 'rgba(247,245,243,0.97)', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.lineStrong },
  top: { position: 'absolute', top: 0, left: 0, right: 0 },
  topInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12, maxWidth: MAX_W + 40, width: '100%', alignSelf: 'center', gap: 10 },
  stickyTitle: { flex: 1, fontFamily: F.display, fontSize: 17, letterSpacing: -0.5, color: C.ink, textAlign: 'center' },
  cta: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.98)', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.lineStrong, paddingTop: 12, paddingHorizontal: 20 },
  ctaInner: { flexDirection: 'row', alignItems: 'center', gap: 12, maxWidth: MAX_W - 40, width: '100%', alignSelf: 'center' },
  price: { fontFamily: F.display, fontSize: 24, letterSpacing: -0.8, color: C.ink },
  viewOnly: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.surface2, borderRadius: R.sm, padding: 12 },
});
