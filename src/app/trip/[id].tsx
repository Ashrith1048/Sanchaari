import Feather from '@expo/vector-icons/Feather';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Linking, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { ReportSheet, TripArt } from '@/components/Bits';
import { SignUpWall } from '@/components/SignUpWall';
import { SaveButton, isWomenOnly, nights, shortDates, useHost } from '@/components/TripCard';
import { Accordion, Avatar, Body, Button, FadeIn, Field, H2, H3, IconButton, MAX_W, Meter, Muted, Notice, Pill, Row, Screen, Sheet, Star, Stars, Verified } from '@/components/ui';
import { fmtDates, isSampleTraveller, reviewsFor, rupees, travellerById, type Trip } from '@/data/sample';
import * as db from '@/lib/db';
import { copyText, openExternal, pickImage, shareLink, tripUrl, whatsappUrl } from '@/lib/media';
import { profileMissing, useStore } from '@/lib/store';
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
  const tid = String(id);
  const store = useStore();
  const [fetched, setFetched] = useState<Trip | null | undefined>(undefined);
  const [loadErr, setLoadErr] = useState('');
  const known = store.findTrip(tid);
  const trip = known ?? fetched ?? undefined;

  const load = useCallback(() => {
    setLoadErr(''); setFetched(undefined);
    store.fetchTrip(tid).then((t) => setFetched(t)).catch((e) => { setLoadErr(db.friendly(e)); setFetched(null); });
  }, [tid]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!known && store.ready) load(); }, [tid, store.ready]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!trip) {
    const loading = !store.ready || (fetched === undefined && !loadErr);
    return (
      <Screen style={{ gap: 14, paddingTop: 24 }}>
        <IconButton name="arrow-left" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace(store.signedIn ? '/explore' : '/'))} />
        {loading ? <View style={{ paddingTop: 60, alignItems: 'center', gap: 12 }}><ActivityIndicator color={C.ink} /><Muted>Loading trip…</Muted></View> : (
          <>
            <H2>{loadErr ? 'Couldn’t load this trip' : 'Trip not found'}</H2>
            <Muted>{loadErr || 'It may have ended, been cancelled, or still be waiting for review. Check the link, or browse open trips.'}</Muted>
            {loadErr ? <Button title="Try again" icon="refresh-cw" kind="outline" onPress={load} /> : null}
            <Button title="Browse trips" onPress={() => router.replace(store.signedIn ? '/explore' : '/')} />
          </>
        )}
      </Screen>
    );
  }
  return <TripView trip={trip} />;
}

function TripView({ trip }: { trip: Trip }) {
  const store = useStore();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [peek, setPeek] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [sheet, setSheet] = useState<'' | 'join' | 'missing' | 'share' | 'more' | 'leave' | 'delete'>('');
  const [reporting, setReporting] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [joins, setJoins] = useState<db.JoinRequest[] | null>(null);
  const [cover, setCover] = useState<string | undefined>(trip.coverUrl);
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (!store.signedIn) store.viewTrip(trip.id); }, [trip.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setCover(trip.coverUrl); }, [trip.coverUrl]);

  const sample = trip.source === 'sample';
  const dbTrip = db.isUuid(trip.id);
  const owner = trip.hostId === 'me' || (!!store.uid && trip.hostId === store.uid);
  const pending = trip.status === 'draft';
  const host = useHost(trip);
  const hostT = sample ? travellerById(trip.hostId) : null;
  const live = store.mode === 'live' && !!store.uid;

  const loadJoins = useCallback(async () => {
    if (!live || !dbTrip) return;
    try { setJoins(await db.tripMembers(trip.id)); } catch { setJoins([]); }
  }, [live, dbTrip, trip.id]);
  useEffect(() => { loadJoins(); }, [loadJoins]);

  const total = trip.ratio.men + trip.ratio.women;
  const state = store.joinState[trip.id];
  const wallOn = !store.signedIn && store.tripViews.length > 3;
  const reviews = hostT ? reviewsFor(hostT.id) : [];
  const heroH = Math.min(420, Math.max(320, width * 0.9));
  const back = () => (router.canGoBack() ? router.back() : router.replace(store.signedIn ? '/explore' : '/'));
  const url = tripUrl(trip.id);
  const approved = (joins ?? []).filter((j) => j.status === 'approved');
  const asks = (joins ?? []).filter((j) => j.status === 'requested');
  const n = nights(trip);

  const run = async (key: string, fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(key); setErr('');
    try { await fn(); } catch (e) { setErr(db.friendly(e)); store.notify(db.friendly(e), 'error'); } finally { setBusy(''); }
  };

  const onInterest = () => {
    if (!store.signedIn) return router.push('/sign-in');
    if (profileMissing(store.profile).length) return setSheet('missing');
    setErr(''); setSheet('join');
  };
  const sendAsk = () => run('join', async () => {
    await store.sendTripInterest(trip.id, note.trim() || undefined);
    setSheet(''); setNote('');
    setNotice(sample
      ? `Request saved. This is a sample trip, so nobody receives it, but this is exactly what ${host.name} would see.`
      : `Request sent. ${host.name} will look at your profile and reply. You’ll see it under Requests → Sent.`);
  });
  const leave = () => run('leave', async () => {
    await store.leaveTrip(trip.id);
    setSheet('');
    setNotice(state === 'approved' ? 'You’ve left this trip. The host has been told.' : 'Request withdrawn.');
  });
  const decide = (uid: string, ok: boolean) => run('d' + uid, async () => {
    await db.decideJoin(trip.id, uid, ok);
    await loadJoins();
    store.notify(ok ? 'Approved. They can now see the trip details.' : 'Declined. They see “not this time”.');
  });
  const changeCover = () => run('cover', async () => {
    const img = await pickImage({ maxSide: 1600 });
    if (!img) return;
    const u = await store.setTripCover(trip.id, img);
    setCover(u);
    store.notify('Cover photo updated.');
  });
  const remove = () => run('delete', async () => {
    await store.deleteMyTrip(trip.id);
    setSheet('');
    store.notify('Trip deleted.');
    router.replace('/explore');
  });
  const share = async () => {
    const r = await shareLink(trip.title, `${trip.title} · ${fmtDates(trip.startDate, trip.endDate)} · ${rupees(trip.pricePerPerson)} per person on Sanchari`, url);
    if (r === 'copied') store.notify('Link copied. Paste it anywhere to share.');
    else if (r === 'failed') store.notify('Could not share. Copy the link from the share options.', 'error');
    else if (r === 'shared') setSheet('');
  };
  const whatsapp = () => {
    openExternal(whatsappUrl(`Join me on this trip: ${trip.title} (${fmtDates(trip.startDate, trip.endDate)}) ${url}`)).then((ok) => { if (!ok) store.notify('Could not open WhatsApp.', 'error'); });
  };
  const copy = async () => {
    const ok = await copyText(url);
    store.notify(ok ? 'Link copied.' : 'Could not copy. Long-press the link above to copy it.', ok ? 'ok' : 'error');
  };

  const barOpacity = y.interpolate({ inputRange: [heroH - 140, heroH - 80], outputRange: [0, 1], extrapolate: 'clamp' });
  const heroScale = y.interpolate({ inputRange: [-200, 0], outputRange: [1.4, 1], extrapolate: 'clamp' });
  const joined = sample ? trip.groupSize - trip.spotsLeft : approved.length || trip.groupSize - trip.spotsLeft;

  const facts: [React.ComponentProps<typeof Feather>['name'], string, string][] = [
    ['calendar', shortDates(trip.startDate, trip.endDate), n ? `${n} night${n > 1 ? 's' : ''}` : 'Day trip'],
    ['users', `${trip.groupSize} people`, `${trip.spotsLeft} spot${trip.spotsLeft === 1 ? '' : 's'} left`],
    ['user-check', `Ages ${trip.ageRange[0]}–${trip.ageRange[1]}`, trip.ratio.targetLabel],
  ];
  if (trip.km) facts.push(['navigation', `${trip.km} km`, `${trip.drive} from Bengaluru`]);
  else facts.push(['tag', trip.style, trip.category ? 'Trip type' : 'Style']);

  const cta = (() => {
    if (owner) return <Button title={pending ? 'Pending review' : 'Your trip'} icon={pending ? 'clock' : 'check'} kind="outline" onPress={() => setSheet('more')} size="lg" style={{ paddingHorizontal: 22 }} testID="trip-manage" />;
    if (state === 'approved') return <Button title="You’re in · Leave" icon="check" kind="outline" onPress={() => setSheet('leave')} size="lg" testID="trip-leave" />;
    if (state === 'requested') return <Button title="Requested · Withdraw" icon="clock" kind="outline" onPress={() => setSheet('leave')} size="lg" testID="trip-withdraw" />;
    if (state === 'declined') return <Button title="Not this time" disabled size="lg" />;
    if (trip.spotsLeft <= 0 || trip.status === 'full') return <Button title="Trip is full" disabled size="lg" />;
    return <Button title="Request to join" onPress={onInterest} size="lg" style={{ paddingHorizontal: 26 }} testID="trip-join" />;
  })();

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: false })}
        contentContainerStyle={{ paddingBottom: 130 + insets.bottom }}>
        {/* Hero: uploaded cover, or the trip's illustration */}
        <Animated.View style={{ height: heroH, transform: [{ scale: heroScale }] }}>
          <TripArt trip={{ ...trip, coverUrl: cover }} style={{ flex: 1 }} label={cover ? `Cover photo of ${trip.title}` : `Illustration of ${trip.dest}`} />
        </Animated.View>

        <View style={[styles.sheet, { maxWidth: MAX_W }]}>
          {pending ? <Notice tone="info" text={owner ? 'Pending review. Only you can see this trip. The Sanchari team checks new hosts’ trips and publishes them, usually within a day.' : 'This trip is waiting for review.'} /> : null}
          {sample ? <Notice tone="info" text="Sample trip. It shows how Sanchari works; the host and members are examples." /> : null}
          <FadeIn style={{ gap: 12 }}>
            <Row style={{ flexWrap: 'wrap', gap: 6 }}>
              {sample || trip.hostType === 'Verified organiser' || !pending ? <Pill tone="accent" icon="check" label={trip.hostType === 'Verified organiser' ? 'Verified organiser' : sample ? 'Approved host' : 'Host'} /> : null}
              {isWomenOnly(trip) ? <Pill tone="ink" icon="shield" label="Women-only" /> : null}
              {(trip.vibes?.length ? trip.vibes : [trip.style]).slice(0, 2).map((v) => <Pill key={v} tone="line" label={v} />)}
            </Row>
            <Text style={styles.title}>{trip.title}</Text>
            <Muted>{trip.dest} · {artFor(trip.dest).region} · {fmtDates(trip.startDate, trip.endDate)}</Muted>
          </FadeIn>

          {/* Facts */}
          <View style={styles.facts}>
            {facts.map(([ic, a, b]) => (
              <View key={a + b} style={styles.fact}>
                <Feather name={ic} size={17} color={C.ink} />
                <Text style={styles.factA}>{a}</Text>
                <Text style={styles.factB} numberOfLines={1}>{b}</Text>
              </View>
            ))}
          </View>

          <View style={{ gap: 8 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={styles.small}>{joined} joined</Text>
              <Text style={[styles.small, { color: C.accent }]}>{trip.spotsLeft} of {trip.groupSize} spots left</Text>
            </Row>
            <Meter value={trip.groupSize ? (trip.groupSize - trip.spotsLeft) / trip.groupSize : 0} color={C.accent} />
          </View>

          {trip.summary ? <Body style={{ fontSize: 16.5, lineHeight: 25 }}>{trip.summary}</Body> : null}

          {/* Host */}
          <View style={[styles.card, SH.sm]}>
            <Pressable disabled={!hostT && !db.isUuid(trip.hostId)} onPress={() => (hostT ? setPeek(hostT.id) : !owner ? router.push(`/person/${trip.hostId}`) : router.push('/me'))} accessibilityRole="button" accessibilityLabel={`About ${host.name}`}>
              <Row style={{ gap: 14 }}>
                <Avatar name={host.name} size={58} uri={owner ? store.profile?.avatarUrl ?? host.avatarUrl : host.avatarUrl} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Row style={{ gap: 6 }}><H3>Hosted by {owner ? 'you' : host.name}</H3>{hostT?.verified.id ? <Verified /> : null}</Row>
                  <Muted>{hostT ? `${trip.hostType} · ${trip.hostTripsRun} trips run · ${hostT.level}` : `${trip.hostType} · new on Sanchari`}</Muted>
                </View>
              </Row>
            </Pressable>
            {hostT ? (
              <View style={styles.hostStats}>
                <View style={styles.hostStat}><Text style={styles.statNum}>{trip.hostRating.toFixed(1)}</Text><Stars value={trip.hostRating} size={10} /></View>
                <View style={styles.hostStat}><Text style={styles.statNum}>{trip.hostReviews}</Text><Text style={styles.statLabel}>reviews</Text></View>
                <View style={[styles.hostStat, { borderRightWidth: 0 }]}><Text style={styles.statNum}>{hostT.tripsDone}</Text><Text style={styles.statLabel}>trips taken</Text></View>
              </View>
            ) : null}
            <Row style={{ gap: 8 }}>
              <Feather name="shield" size={14} color={C.accent} />
              <Text style={[styles.small, { color: C.accentInk, flex: 1 }]}>{sample || trip.hostType === 'Verified organiser' ? 'ID, selfie and references checked by the Sanchari team.' : 'The Sanchari team reviews every new host’s first trip before it goes public.'}</Text>
            </Row>
          </View>

          {/* Host tools: join requests */}
          {owner && dbTrip ? (
            <View style={[styles.card, SH.sm]}>
              <Row style={{ justifyContent: 'space-between' }}><H3>Join requests · {asks.length}</H3><Feather name="inbox" size={16} color={C.ink} /></Row>
              {joins === null ? <ActivityIndicator color={C.ink} /> : asks.length ? asks.map((j) => (
                <View key={j.userId} style={{ gap: 10 }}>
                  <Row style={{ gap: 12 }}>
                    <Avatar name={j.name} size={42} uri={j.avatarUrl} ring={false} />
                    <View style={{ flex: 1 }}><Text style={styles.dayTitle}>{j.name}</Text>{j.note ? <Muted style={{ fontSize: 13 }}>“{j.note}”</Muted> : null}</View>
                    <IconButton name="user" label={`Open ${j.name}'s profile`} onPress={() => router.push(`/person/${j.userId}`)} size={40} />
                  </Row>
                  <Row style={{ gap: 10 }}>
                    <Button title="Decline" kind="outline" size="sm" onPress={() => decide(j.userId, false)} loading={busy === 'd' + j.userId} disabled={!!busy} style={{ flex: 1, minHeight: 44 }} />
                    <Button title="Approve" size="sm" icon="check" onPress={() => decide(j.userId, true)} loading={busy === 'd' + j.userId} disabled={!!busy || trip.spotsLeft <= 0} style={{ flex: 1, minHeight: 44 }} />
                  </Row>
                </View>
              )) : <Muted>{pending ? 'Once the team publishes your trip, requests to join show up here.' : 'No requests yet. Share the trip to find people.'}</Muted>}
              <Button title="Share trip" kind="outline" icon="share" onPress={() => setSheet('share')} />
            </View>
          ) : null}

          {/* Who's going */}
          <View style={{ gap: 14 }}>
            <H2>Who’s going</H2>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
              {sample ? trip.memberIds.map((m) => {
                const t = travellerById(m);
                return (
                  <Pressable key={m} onPress={() => setPeek(m)} style={{ alignItems: 'center', gap: 6, width: 62 }} accessibilityRole="button" accessibilityLabel={`View ${t.firstName}`}>
                    <Avatar name={t.firstName} size={56} active={m === trip.hostId} />
                    <Text style={styles.small} numberOfLines={1}>{m === trip.hostId ? 'Host' : t.firstName}</Text>
                  </Pressable>
                );
              }) : (
                <>
                  <Pressable onPress={() => (owner ? router.push('/me') : db.isUuid(trip.hostId) ? router.push(`/person/${trip.hostId}`) : undefined)} style={{ alignItems: 'center', gap: 6, width: 62 }} accessibilityRole="button" accessibilityLabel={`View ${host.name}`}>
                    <Avatar name={host.name} size={56} active uri={owner ? store.profile?.avatarUrl : host.avatarUrl} />
                    <Text style={styles.small} numberOfLines={1}>Host</Text>
                  </Pressable>
                  {approved.map((j) => (
                    <Pressable key={j.userId} onPress={() => router.push(`/person/${j.userId}`)} style={{ alignItems: 'center', gap: 6, width: 62 }} accessibilityRole="button" accessibilityLabel={`View ${j.name}`}>
                      <Avatar name={j.name} size={56} uri={j.avatarUrl} />
                      <Text style={styles.small} numberOfLines={1}>{j.name}</Text>
                    </Pressable>
                  ))}
                </>
              )}
              {Array.from({ length: Math.min(trip.spotsLeft, 3) }).map((_, i) => (
                <View key={i} style={{ alignItems: 'center', gap: 6, width: 62 }}>
                  <View style={styles.openSpot}><Feather name="plus" size={18} color={C.muted} /></View>
                  <Text style={[styles.small, { color: C.muted }]}>Open</Text>
                </View>
              ))}
            </ScrollView>
            {total > 0 ? (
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
            ) : null}
            <Muted style={{ fontSize: 13 }}>{sample ? 'Tap anyone for a short, view-only profile. Requests open once you’ve joined the trip.' : 'Members show here once the host approves them.'}</Muted>
          </View>

          {/* Itinerary */}
          {trip.itinerary.length ? (
            <View style={{ gap: 6 }}>
              <H2>Day by day</H2>
              {trip.itinerary.map((d, di) => {
                const stops = d.plan.split(/ · |\n+/).map((x) => x.trim()).filter(Boolean);
                return (
                  <View key={d.day + di} style={{ marginTop: 10 }}>
                    <Row style={{ gap: 10, marginBottom: 6 }}>
                      <View style={styles.dayBadge}><Text style={styles.dayBadgeText}>Day {di + 1}</Text></View>
                      <Text style={styles.dayTitle}>{d.day}</Text>
                    </Row>
                    {stops.map((stop, si, arr) => {
                      const { time, what } = splitStop(stop);
                      return (
                        <View key={stop + si} style={styles.stop}>
                          <View style={styles.rail}>
                            <View style={[styles.node, si === 0 && { backgroundColor: C.ink }]} />
                            {si < arr.length - 1 ? <View style={styles.railLine} /> : null}
                          </View>
                          <View style={{ flex: 1, paddingBottom: 14, flexDirection: 'row', gap: 10 }}>
                            {time ? <Text style={styles.time}>{time}</Text> : null}
                            <Text style={styles.what}>{what}</Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                );
              })}
            </View>
          ) : null}

          {/* Meeting point */}
          <View style={[styles.card, SH.sm, { padding: 0, overflow: 'hidden' }]}>
            <MeetMap dest={trip.dest} />
            <View style={{ padding: 16, gap: 4 }}>
              <Row style={{ gap: 8 }}><Feather name="map-pin" size={15} color={C.ink} /><H3>Meeting point</H3></Row>
              <Body>{trip.meetingPoint}</Body>
              <Muted style={{ fontSize: 13 }}>The exact pin is shared with the group once you’re accepted.</Muted>
            </View>
          </View>

          {/* Included */}
          {trip.includes.length || trip.excludes.length ? (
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
          ) : null}

          {/* Reviews */}
          <View style={{ gap: 12 }}>
            <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <H2>Host reviews</H2>
              {hostT ? <Row style={{ gap: 6 }}><Star size={14} /><Text style={styles.dayTitle}>{trip.hostRating.toFixed(1)} · {trip.hostReviews}</Text></Row> : null}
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
            }) : <Muted>{owner ? 'You' : host.name} {owner ? 'are' : 'is'} a new host. Reviews show here after the first trip.</Muted>}
          </View>

          {/* Policies */}
          <View>
            <H2>Good to know</H2>
            <Accordion title="Cancellation and refunds" icon="rotate-ccw">
              {trip.refundRules.length ? trip.refundRules.map((r) => <Row key={r} style={{ alignItems: 'flex-start', gap: 8 }}><Text style={styles.bullet}>•</Text><Muted style={{ flex: 1 }}>{r}</Muted></Row>) : <Muted>Ask the host before you pay.</Muted>}
            </Accordion>
            <Accordion title="Paying the host" icon="smartphone">
              <Muted>Sanchari doesn’t handle payments yet, so there’s no pay button in the app. Once {owner ? 'you accept someone' : `${host.name} accepts you`}, payment is agreed and made directly by UPI. Keep the receipt. Refunds come from the host, following the policy above. Never pay before you’re accepted.</Muted>
            </Accordion>
            <Accordion title="Safety on this trip" icon="shield">
              <Muted>The in-trip SOS (sharing your location with your contacts and the team) isn’t switched on yet. In an emergency, call 112. Tell someone at home where you’re going and who with.</Muted>
              <Button title="Call 112" kind="outline" size="sm" icon="phone" onPress={() => Linking.openURL('tel:112').catch(() => store.notify('Dial 112 from your phone.', 'info'))} style={{ marginTop: 10, alignSelf: 'flex-start', minHeight: 44 }} />
            </Accordion>
            <Accordion title="Community guidelines" icon="heart">
              <Muted>Sanchari is for travel friendships. Be on time, respect the group, and report anything that feels off.</Muted>
              <Button title="Read the guidelines" kind="ghost" size="sm" iconRight="arrow-right" onPress={() => router.push('/guidelines')} style={{ marginTop: 6, alignSelf: 'flex-start', minHeight: 44 }} />
            </Accordion>
          </View>

          {!owner ? (
            <Pressable onPress={() => (store.signedIn ? setReporting(true) : router.push('/sign-in'))} accessibilityRole="button" style={styles.reportLink} testID="report-trip">
              <Feather name="flag" size={14} color={C.danger} /><Text style={styles.reportText}>Report this trip</Text>
            </Pressable>
          ) : null}

          {notice ? <FadeIn><View style={styles.notice} accessibilityLiveRegion="polite"><Feather name="check-circle" size={18} color={C.accent} /><Text style={styles.noticeText}>{notice}</Text></View></FadeIn> : null}
        </View>
      </Animated.ScrollView>

      {/* Floating top controls + sticky title bar */}
      <Animated.View pointerEvents="none" style={[styles.stickyBg, { opacity: barOpacity, height: 64 + insets.top }]} />
      <SafeAreaView edges={['top']} style={styles.top} pointerEvents="box-none">
        <View style={styles.topInner} pointerEvents="box-none">
          <IconButton name="arrow-left" label="Back" onPress={back} />
          <Animated.Text numberOfLines={1} style={[styles.stickyTitle, { opacity: barOpacity }]}>{trip.dest}</Animated.Text>
          <Row style={{ gap: 8 }}>
            <IconButton name="share" label="Share trip" onPress={() => setSheet('share')} />
            {owner ? <IconButton name="more-horizontal" label="Manage trip" onPress={() => setSheet('more')} />
              : <View style={[{ borderRadius: 22 }, SH.sm]}><SaveButton tripId={trip.id} size={44} onLight /></View>}
          </Row>
        </View>
      </SafeAreaView>

      {/* Sticky bottom CTA */}
      <View style={[styles.cta, { paddingBottom: 12 + insets.bottom }]}>
        <View style={styles.ctaInner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.price}>{trip.pricePerPerson ? rupees(trip.pricePerPerson) : 'Free'}</Text>
            <Text style={[styles.small, { color: C.muted }]}>per person · UPI to host</Text>
          </View>
          {cta}
        </View>
      </View>

      {/* Ask to join */}
      <Sheet visible={sheet === 'join'} onClose={() => setSheet('')}>
        <H2>Ask to join</H2>
        <Muted>{host.name} sees your photo, first name, badges and profile. Add a short note if you like.</Muted>
        <Field label="Note to the host (optional)" value={note} onChangeText={setNote} multiline maxLength={300} placeholder="e.g. I’ve done Kumara Parvatha, happy to share the driving." />
        <Notice tone="error" text={err} />
        <Button title="Send request" icon="send" onPress={sendAsk} loading={busy === 'join'} testID="send-join" />
        <Button title="Cancel" kind="outline" onPress={() => setSheet('')} />
      </Sheet>

      {/* Profile not ready */}
      <Sheet visible={sheet === 'missing'} onClose={() => setSheet('')}>
        <H2>Finish your profile first</H2>
        <Muted>Hosts decide based on your profile, so before you ask to join, add: {profileMissing(store.profile).join(', ')}.</Muted>
        <Button title="Finish profile" onPress={() => { setSheet(''); router.push(store.profile?.avatarUrl ? '/onboarding' : '/me'); }} testID="finish-profile" />
        <Button title="Not now" kind="outline" onPress={() => setSheet('')} />
      </Sheet>

      {/* Leave / withdraw */}
      <Sheet visible={sheet === 'leave'} onClose={() => setSheet('')}>
        <H2>{state === 'approved' ? 'Leave this trip?' : 'Withdraw your request?'}</H2>
        <Muted>{state === 'approved' ? `Your spot opens up for someone else and ${host.name} is told. Any refund follows the trip’s cancellation policy.` : `${host.name} won’t see your request any more. You can ask again later.`}</Muted>
        <Notice tone="error" text={err} />
        <Button title={state === 'approved' ? 'Leave trip' : 'Withdraw request'} kind="danger" onPress={leave} loading={busy === 'leave'} testID="confirm-leave" />
        <Button title="Keep it" kind="outline" onPress={() => setSheet('')} />
      </Sheet>

      {/* Share */}
      <Sheet visible={sheet === 'share'} onClose={() => setSheet('')}>
        <H2>Share this trip</H2>
        <Text style={styles.link} selectable numberOfLines={2}>{url}</Text>
        {pending ? <Notice tone="info" text="This trip is pending review, so the link only works for you until it’s published." /> : null}
        {sample ? <Notice tone="info" text="This is a sample trip. The link opens the same sample for anyone." /> : null}
        <Button title="Share…" icon="share" onPress={share} testID="share-native" />
        <Button title="Send on WhatsApp" kind="outline" icon="message-circle" onPress={whatsapp} testID="share-whatsapp" />
        <Button title="Copy link" kind="outline" icon="copy" onPress={copy} testID="share-copy" />
      </Sheet>

      {/* Owner tools */}
      <Sheet visible={sheet === 'more'} onClose={() => setSheet('')}>
        <H2>Manage your trip</H2>
        {pending ? <Muted>It’s waiting for review. Only you can see it until the team publishes it.</Muted> : <Muted>It’s live. People can find it and ask to join.</Muted>}
        <Notice tone="error" text={err} />
        <Button title={cover ? 'Change cover photo' : 'Add a cover photo'} icon="image" kind="outline" onPress={changeCover} loading={busy === 'cover'} testID="change-cover" />
        <Button title="Share trip" icon="share" kind="outline" onPress={() => setSheet('share')} />
        {pending ? <Button title="Delete this trip" kind="danger" icon="trash-2" onPress={() => setSheet('delete')} testID="delete-trip" /> : <Muted style={{ fontSize: 13 }}>To cancel a published trip, write to us from Help so members are told and refunds are handled.</Muted>}
      </Sheet>

      <Sheet visible={sheet === 'delete'} onClose={() => setSheet('')}>
        <H2>Delete this trip?</H2>
        <Muted>It hasn’t been published, so nobody else has seen it. This can’t be undone.</Muted>
        <Notice tone="error" text={err} />
        <Button title="Delete trip" kind="danger" onPress={remove} loading={busy === 'delete'} testID="confirm-delete-trip" />
        <Button title="Keep it" kind="outline" onPress={() => setSheet('')} />
      </Sheet>

      {/* View-only member profile (spec Q36): no contact, no request */}
      <Sheet visible={!!peek} onClose={() => setPeek(null)}>
        {peek ? (() => {
          const t = travellerById(peek);
          return (
            <>
              <Row style={{ gap: 14 }}>
                <Avatar name={t.firstName} size={64} uri={t.avatarUrl} />
                <View style={{ flex: 1 }}>
                  <Row style={{ gap: 6 }}><H2>{t.firstName}, {t.age}</H2>{t.verified.id ? <Verified /> : null}</Row>
                  <Muted>@{t.handle} · {t.occupation}</Muted>
                </View>
              </Row>
              <Row style={{ flexWrap: 'wrap', gap: 6 }}>
                <Pill tone="ink" label={t.level} />
                {isSampleTraveller(t.id) ? <Pill tone="line" icon="info" label="Sample" /> : null}
                {t.styles.map((s) => <Pill key={s} tone="line" label={s} />)}
              </Row>
              <Muted>{t.tripsDone} trips completed · Speaks {t.languages.join(', ')}</Muted>
              <View style={styles.viewOnly}><Feather name="eye" size={14} color={C.inkSoft} /><Text style={[styles.small, { flex: 1 }]}>View only. You can send a Sanchari request after you join this trip.</Text></View>
              <Button title="Close" kind="outline" onPress={() => setPeek(null)} />
            </>
          );
        })() : null}
      </Sheet>
      <ReportSheet visible={reporting} onClose={() => setReporting(false)} target={{ tripId: trip.id }} name="this trip" />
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
  reportLink: { flexDirection: 'row', gap: 8, alignItems: 'center', alignSelf: 'center', minHeight: 44, paddingHorizontal: 12 },
  reportText: { fontFamily: F.bodySemi, fontSize: 14, color: C.danger },
  link: { fontFamily: F.bodySemi, fontSize: 14, color: C.accentInk, backgroundColor: C.surface2, borderRadius: R.sm, padding: 12 },
  viewOnly: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.surface2, borderRadius: R.sm, padding: 12 },
});
