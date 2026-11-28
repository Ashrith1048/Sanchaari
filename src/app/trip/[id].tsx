import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { SignUpWall } from '@/components/SignUpWall';
import { DestinationArt } from '@/components/TripCard';
import { Avatar, Body, Button, Card, Eyebrow, H2, H3, Muted, Pill, Row, Screen } from '@/components/ui';
import { fmtDates, rupees, travellerById, tripById } from '@/data/sample';
import { profileComplete, useStore } from '@/lib/store';
import { C, F, R, S } from '@/theme';

export default function TripPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const trip = tripById(String(id));
  const store = useStore();
  const [peek, setPeek] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => { if (trip && !store.signedIn) store.viewTrip(trip.id); }, [trip?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!trip) return <Screen><H2>Trip not found</H2><Button title="Back to trips" onPress={() => router.replace('/')} /></Screen>;
  const host = travellerById(trip.hostId);
  const total = trip.ratio.men + trip.ratio.women || 1;
  const sentInterest = store.interests.includes(trip.id);
  const wallOn = !store.signedIn && store.tripViews.length > 3;

  const onInterest = () => {
    if (!store.signedIn) return router.push('/sign-in');
    if (!profileComplete(store.profile)) return router.push('/onboarding');
    store.sendTripInterest(trip.id);
    setNotice(`Interest sent. ${host.firstName} will review your profile and reply here.`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Screen>
        <Row style={{ justifyContent: 'space-between', paddingTop: S.sm }}>
          <Button title="← Back" kind="ghost" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ minHeight: 40, paddingHorizontal: 14 }} />
          <Pill tone="green" label={trip.hostType === 'Verified organiser' ? 'Verified organiser' : 'Approved host'} />
        </Row>

        <DestinationArt dest={trip.dest} height={240}>
          <Row style={{ justifyContent: 'flex-end' }}><Text style={styles.glass}>{trip.km} km · {trip.drive} from Bengaluru</Text></Row>
          <View>
            <Text style={styles.dest}>{trip.dest}</Text>
            <Text style={styles.dates}>{fmtDates(trip.startDate, trip.endDate)}</Text>
          </View>
        </DestinationArt>

        <H2 style={{ fontSize: 24 }}>{trip.title}</H2>

        {/* Price and what's included */}
        <Card>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <View><Eyebrow>Total per person</Eyebrow><Text style={styles.price}>{rupees(trip.pricePerPerson)}</Text></View>
            <Muted style={{ textAlign: 'right', maxWidth: 160 }}>Paid directly to the host by UPI</Muted>
          </Row>
          <View style={{ gap: 6 }}>{trip.includes.map((x) => <Body key={x}>✓  {x}</Body>)}</View>
          <View style={{ gap: 6 }}>{trip.excludes.map((x) => <Muted key={x}>✕  {x}</Muted>)}</View>
        </Card>

        {/* Group */}
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <H3>Who's going</H3>
            <Muted>{trip.spotsLeft} of {trip.groupSize} spots left · Ages {trip.ageRange[0]}–{trip.ageRange[1]}</Muted>
          </Row>
          <View style={{ gap: 6 }}>
            <View style={styles.ratioBar}>
              <View style={{ flex: trip.ratio.men || 0.001, backgroundColor: '#5B8FD8' }} />
              <View style={{ flex: trip.ratio.women || 0.001, backgroundColor: '#D86BA3' }} />
            </View>
            <Row style={{ justifyContent: 'space-between' }}>
              <Muted style={{ fontSize: 12.5 }}>{Math.round((trip.ratio.men / total) * 100)}% men · {Math.round((trip.ratio.women / total) * 100)}% women</Muted>
              <Muted style={{ fontSize: 12.5 }}>{trip.ratio.targetLabel}</Muted>
            </Row>
          </View>
          <Row style={{ flexWrap: 'wrap', gap: S.md }}>
            {trip.memberIds.map((m) => {
              const t = travellerById(m);
              return (
                <Pressable key={m} onPress={() => setPeek(m)} style={{ alignItems: 'center', gap: 4, width: 64 }} accessibilityRole="button" accessibilityLabel={`View ${t.firstName}`}>
                  <Avatar name={t.firstName} color={t.color} size={48} ring={m === trip.hostId ? C.gold : undefined} />
                  <Muted style={{ fontSize: 12 }} numberOfLines={1}>{m === trip.hostId ? 'Host' : t.firstName}</Muted>
                </Pressable>
              );
            })}
          </Row>
          <Muted style={{ fontSize: 12.5 }}>Tap anyone to see a short profile. Requests open once you've joined the trip.</Muted>
        </Card>

        {/* Itinerary */}
        <Card>
          <H3>Day by day</H3>
          {trip.itinerary.map((d, i) => (
            <View key={d.day} style={styles.dayRow}>
              <View style={styles.dot}><Text style={styles.dotText}>{i + 1}</Text></View>
              <View style={{ flex: 1, gap: 2 }}><Text style={styles.day}>{d.day}</Text><Muted>{d.plan}</Muted></View>
            </View>
          ))}
          <View style={styles.meet}><Eyebrow>Meeting point</Eyebrow><Body>{trip.meetingPoint}</Body></View>
        </Card>

        {/* Host */}
        <Card>
          <Row style={{ gap: S.md }}>
            <Avatar name={host.firstName} color={host.color} size={56} ring={C.gold} />
            <View style={{ flex: 1 }}>
              <H3>{host.firstName}, {host.age}</H3>
              <Muted>{trip.hostRating.toFixed(1)} ★ · {trip.hostReviews} reviews · {trip.hostTripsRun} trips run</Muted>
            </View>
          </Row>
          <Row style={{ flexWrap: 'wrap' }}>
            {host.verified.id ? <Pill tone="green" label="ID verified" /> : null}
            {host.verified.rider ? <Pill tone="gold" label="Verified Rider" /> : null}
            <Pill label={host.level} />
          </Row>
          <Muted>Photos from {host.firstName}'s past trips unlock after you join.</Muted>
        </Card>

        {/* Refund rules */}
        <Card>
          <H3>Cancellation and refunds</H3>
          {trip.refundRules.map((r) => <Muted key={r}>•  {r}</Muted>)}
        </Card>

        {notice ? <Card style={{ borderColor: C.green }}><Body style={{ color: C.green }}>{notice}</Body></Card> : null}
        <Button title={sentInterest ? 'Interest sent' : 'I want to join this trip'} disabled={sentInterest} onPress={onInterest} />
      </Screen>

      {/* View-only member profile (spec Q36): no contact, no request */}
      <Modal visible={!!peek} transparent animationType="fade" onRequestClose={() => setPeek(null)}>
        <Pressable style={styles.scrim} onPress={() => setPeek(null)}>
          {peek ? (() => {
            const t = travellerById(peek);
            return (
              <Pressable style={styles.sheet} onPress={() => {}}>
                <Row style={{ gap: S.md }}>
                  <Avatar name={t.firstName} color={t.color} size={56} />
                  <View><H3>{t.firstName}, {t.age}</H3><Muted>{t.occupation} · {t.level}</Muted></View>
                </Row>
                <Row style={{ flexWrap: 'wrap' }}>{t.styles.map((s) => <Pill key={s} label={s} />)}</Row>
                <Muted>{t.tripsDone} trips completed · Speaks {t.languages.join(', ')}</Muted>
                <Muted style={{ fontSize: 12.5 }}>View only. You can send a Sanchari request after you join this trip.</Muted>
                <Button title="Close" kind="ghost" onPress={() => setPeek(null)} />
              </Pressable>
            );
          })() : null}
        </Pressable>
      </Modal>
      <SignUpWall visible={wallOn} />
    </View>
  );
}

const styles = StyleSheet.create({
  glass: { color: '#fff', fontFamily: F.bodySemi, fontSize: 12, backgroundColor: 'rgba(0,0,0,0.3)', paddingVertical: 5, paddingHorizontal: 10, borderRadius: R.pill, overflow: 'hidden' },
  dest: { color: '#fff', fontFamily: F.display, fontSize: 48, letterSpacing: -1.5, lineHeight: 50 },
  dates: { color: 'rgba(255,255,255,0.88)', fontFamily: F.bodySemi, fontSize: 15 },
  price: { fontFamily: F.display, color: C.gold, fontSize: 34 },
  ratioBar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: C.surface2 },
  dayRow: { flexDirection: 'row', gap: S.md },
  dot: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.goldSoft, alignItems: 'center', justifyContent: 'center' },
  dotText: { color: C.gold, fontFamily: F.bodyBold, fontSize: 13 },
  day: { color: C.ink, fontFamily: F.bodySemi, fontSize: 15 },
  meet: { backgroundColor: C.surface2, borderRadius: R.md, padding: S.md, gap: 4 },
  scrim: { flex: 1, backgroundColor: C.overlay, justifyContent: 'center', padding: S.lg },
  sheet: { backgroundColor: C.surface, borderRadius: R.xl, padding: S.xl, gap: S.md, borderWidth: 1, borderColor: C.line, maxWidth: 480, width: '100%', alignSelf: 'center' },
});
