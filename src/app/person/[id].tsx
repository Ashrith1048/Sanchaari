import Feather from '@expo/vector-icons/Feather';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Art } from '@/components/Art';
import { Stamp, StampLabel } from '@/components/Stamp';
import { Avatar, Body, Button, FadeIn, H2, H3, IconButton, MAX_W, Muted, Pill, Ring, Row, Screen, Sheet, Verified } from '@/components/ui';
import { LOCATION_BADGES, TRAVELLERS } from '@/data/sample';
import { compatibility } from '@/lib/compat';
import { useStore } from '@/lib/store';
import { C, F, R, SH } from '@/theme';

export default function Person() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = TRAVELLERS.find((x) => x.id === String(id));
  const store = useStore();
  const [msg, setMsg] = useState('');
  const [menu, setMenu] = useState(false);
  const [confirmBlock, setConfirmBlock] = useState(false);
  const y = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();
  if (!t || !store.profile) return <Screen><H2>Traveller not found</H2></Screen>;
  const c = compatibility(store.profile, t);
  const state = store.requests[t.id] ?? 'none';
  const unlocked = state === 'connected' || t.isPublic;
  const me = store.profile;
  const shared = [...new Set([...t.interests, ...t.styles])].filter((x) => me.interests.includes(x) || me.styles.includes(x));
  const sharedPlaces = t.pastPlaces.filter((x) => me.pastPlaces.includes(x));
  const send = () => {
    const r = store.sendRequest(t.id);
    setMsg(r.ok ? `Request sent. ${t.firstName} sees your photo, first name, badges and your ${c.pct}% match.` : `You've used all ${store.dailyLimit} requests for today. You can send more tomorrow.`);
  };
  const back = () => (router.canGoBack() ? router.back() : router.replace('/people'));

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Animated.ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60 }} scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: false })}>
        <Art dest={t.pastPlaces[0] ?? 'Coorg'} seed={t.id + 'cover'} style={{ height: 200 }} />
        <View style={styles.body}>
          <View style={styles.avatarWrap}><Avatar name={t.firstName} size={104} /></View>
          <FadeIn style={{ gap: 6 }}>
            <Row style={{ gap: 7 }}><Text style={styles.name}>{t.firstName}, {t.age}</Text>{t.verified.id ? <Verified size={20} /> : null}</Row>
            <Text style={styles.handle}>@{t.handle}</Text>
            <Muted>{t.occupation} · {t.city}</Muted>
          </FadeIn>
          <Row style={{ flexWrap: 'wrap', gap: 6 }}>
            <Pill tone="ink" label={`${t.level} · ${t.tripsDone} trips`} />
            {t.verified.phone ? <Pill tone="accent" icon="phone" label="Phone verified" /> : null}
            {t.verified.id ? <Pill tone="accent" icon="credit-card" label="ID verified" /> : null}
            {t.verified.rider ? <Pill tone="accent" icon="zap" label="Verified Rider" /> : null}
            {!t.isPublic ? <Pill tone="line" icon="lock" label="Private" /> : null}
          </Row>

          {/* Match */}
          <View style={[styles.card, SH.sm, { flexDirection: 'row', alignItems: 'center', gap: 18 }]}>
            <Ring value={c.pct / 100} size={96} stroke={7} color={C.accent}>
              <Text style={styles.pct}>{c.pct}<Text style={{ fontSize: 16 }}>%</Text></Text>
              <Text style={styles.pctLabel}>match</Text>
            </Ring>
            <View style={{ flex: 1, gap: 8 }}>
              <Text style={styles.cardKicker}>Why you’d travel well</Text>
              {c.top3.map((r) => (
                <Row key={r} style={{ gap: 8, alignItems: 'flex-start' }}>
                  <View style={styles.tick}><Feather name="check" size={11} color={C.white} /></View>
                  <Text style={styles.reason}>{r}</Text>
                </Row>
              ))}
            </View>
          </View>

          {shared.length || sharedPlaces.length ? (
            <View style={{ gap: 10 }}>
              <H3>In common</H3>
              <Row style={{ flexWrap: 'wrap', gap: 6 }}>
                {shared.map((s) => <Pill key={s} tone="line" label={s} />)}
                {sharedPlaces.map((s) => <Pill key={s} tone="line" icon="map-pin" label={s} />)}
              </Row>
            </View>
          ) : null}

          {/* Badges */}
          <View style={{ gap: 12 }}>
            <H3>Badges</H3>
            <Row style={{ justifyContent: 'space-between' }}>
              {t.badges.map((b, i) => {
                const meta = LOCATION_BADGES.find((x) => x.id === b);
                return (
                  <View key={b} style={{ alignItems: 'center', gap: 6, flex: 1 }}>
                    <Stamp id={b} size={84} rotate={[-5, 3, -2][i] ?? 0} sub={meta?.landmark ? 'Visited' : 'Earned'} />
                    <StampLabel title={b} sub={meta?.landmark} />
                  </View>
                );
              })}
            </Row>
          </View>

          {/* Action */}
          <View style={{ gap: 10 }}>
            {state === 'none' && <Button title="Send Sanchari request" size="lg" icon="user-plus" onPress={send} />}
            {state === 'sent' && <Button title="Request sent" size="lg" kind="outline" icon="clock" disabled />}
            {state === 'connected' && <Button title="Remove Sanchaari" size="lg" kind="outline" onPress={() => { store.removeConnection(t.id); setMsg(`Removed. ${t.firstName} isn't notified.`); }} />}
            {msg ? <FadeIn><View style={styles.msg}><Feather name="info" size={15} color={C.accentInk} /><Text style={styles.msgText}>{msg}</Text></View></FadeIn> : null}
            {state === 'none' ? <Muted style={{ textAlign: 'center', fontSize: 12.5 }}>{store.dailyLimit - store.sentToday} of {store.dailyLimit} requests left today</Muted> : null}
          </View>

          {unlocked ? (
            <>
              <View style={{ gap: 12 }}>
                {t.prompts.map((p) => (
                  <View key={p.q} style={[styles.card, SH.sm, { gap: 6 }]}>
                    <Text style={styles.cardKicker}>{p.q}</Text>
                    <Text style={styles.promptA}>{p.a}</Text>
                  </View>
                ))}
              </View>
              <View style={[styles.card, SH.sm]}>
                <H3>Travel style</H3>
                <Row style={{ flexWrap: 'wrap', gap: 6 }}>{t.styles.map((s) => <Pill key={s} tone="line" label={s} />)}<Pill tone="ink" label={`${t.pace} pace`} /></Row>
                <Muted>Budget ₹{t.budget[0].toLocaleString('en-IN')}–{t.budget[1].toLocaleString('en-IN')} · Speaks {t.languages.join(', ')}</Muted>
                <Muted>Been to {t.pastPlaces.join(', ')}</Muted>
              </View>
              {t.bike ? (
                <View style={[styles.card, SH.sm, { padding: 0, overflow: 'hidden' }]}>
                  <Art dest="Chikmagalur" seed={t.id + 'bike'} style={{ height: 96 }} />
                  <View style={{ padding: 16, gap: 4 }}>
                    <Row style={{ justifyContent: 'space-between' }}><Text style={styles.cardKicker}>Rider card</Text><Muted style={{ fontSize: 12.5 }}>{t.bike.likes} likes</Muted></Row>
                    <H3>“{t.bike.name}” · {t.bike.model}</H3>
                    <Muted>{t.bike.style} · {t.bike.mods.join(', ')}</Muted>
                  </View>
                </View>
              ) : null}
              <View style={{ gap: 10 }}>
                <Row style={{ justifyContent: 'space-between' }}><H3>Gallery</H3><Muted>{t.photoCount} posts</Muted></Row>
                <View style={styles.grid}>{t.pastPlaces.concat(t.pastPlaces).slice(0, 6).map((p, i) => <Art key={i} dest={p} seed={t.id + i} style={styles.cell} />)}</View>
                <Muted style={{ fontSize: 12.5 }}>Photo and video posts arrive in the next build.</Muted>
              </View>
            </>
          ) : (
            <View style={{ gap: 12 }}>
              <Row style={{ justifyContent: 'space-between' }}><H3>Gallery</H3><Muted>{t.photoCount} posts</Muted></Row>
              <View style={styles.grid}>
                {Array.from({ length: 6 }).map((_, i) => <View key={i} style={[styles.cell, styles.lockCell]}><Feather name="lock" size={18} color={C.muted} /></View>)}
              </View>
              <View style={[styles.card, { alignItems: 'center', gap: 6, paddingVertical: 22 }]}>
                <H3>{t.firstName}’s profile is private</H3>
                <Muted style={{ textAlign: 'center' }}>Prompts, gallery and trips unlock when {t.firstName} accepts your Sanchari request.</Muted>
              </View>
            </View>
          )}

          <Row style={{ justifyContent: 'center', gap: 24 }}>
            <Text style={styles.link} onPress={() => { setMenu(true); setConfirmBlock(true); }} accessibilityRole="button">Block</Text>
            <Text style={styles.link} onPress={() => setMsg('Report sent to the Sanchari team. Thanks for flagging it.')} accessibilityRole="button">Report</Text>
          </Row>
        </View>
      </Animated.ScrollView>

      <Animated.View pointerEvents="none" style={[styles.stickyBg, { height: 64 + insets.top, opacity: y.interpolate({ inputRange: [120, 180], outputRange: [0, 1], extrapolate: 'clamp' }) }]} />
      <SafeAreaView edges={['top']} style={styles.top} pointerEvents="box-none">
        <View style={styles.topInner} pointerEvents="box-none">
          <IconButton name="arrow-left" label="Back" onPress={back} />
          <Animated.Text style={[styles.stickyTitle, { opacity: y.interpolate({ inputRange: [180, 240], outputRange: [0, 1], extrapolate: 'clamp' }) }]} numberOfLines={1}>{t.firstName}</Animated.Text>
          <IconButton name="more-horizontal" label="More options" onPress={() => { setConfirmBlock(false); setMenu(true); }} />
        </View>
      </SafeAreaView>

      <Sheet visible={menu} onClose={() => setMenu(false)}>
        {confirmBlock ? (
          <>
            <H2>Block {t.firstName}?</H2>
            <Body style={{ color: C.inkSoft }}>They won't be able to find you or send you requests. They aren't told.</Body>
            <Row style={{ gap: 10 }}>
              <Button title="Cancel" kind="outline" onPress={() => { setConfirmBlock(false); setMenu(false); }} style={{ flex: 1 }} />
              <Button title="Block" kind="danger" onPress={() => { setMenu(false); store.block(t.id); router.replace('/people'); }} style={{ flex: 1 }} />
            </Row>
          </>
        ) : (
          <>
            <H2>{t.firstName}</H2>
            {[
              ['flag', 'Report', () => { setMenu(false); setMsg('Report sent to the Sanchari team. Thanks for flagging it.'); }],
              ['slash', 'Block', () => setConfirmBlock(true)],
              ['share', 'Share profile', () => { setMenu(false); setMsg('Profile link copied.'); }],
            ].map(([ic, l, fn]) => (
              <Text key={l as string} onPress={fn as () => void} style={[styles.menuItem, l === 'Block' && { color: C.danger }]} accessibilityRole="button">
                <Feather name={ic as 'flag'} size={16} color={l === 'Block' ? C.danger : C.ink} />{'   '}{l as string}
              </Text>
            ))}
          </>
        )}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 20, gap: 22, maxWidth: MAX_W, width: '100%', alignSelf: 'center' },
  avatarWrap: { marginTop: -56, alignSelf: 'flex-start', borderRadius: 60, backgroundColor: C.bg, padding: 4 },
  name: { fontFamily: F.display, fontSize: 34, lineHeight: 36, letterSpacing: -1.5, color: C.ink },
  handle: { fontFamily: F.bodySemi, fontSize: 14.5, color: C.ink, marginTop: -2 },
  card: { backgroundColor: C.white, borderRadius: R.lg, padding: 18, gap: 12, borderWidth: 1, borderColor: C.line },
  pct: { fontFamily: F.display, fontSize: 30, letterSpacing: -1.3, color: C.ink, lineHeight: 32 },
  pctLabel: { fontFamily: F.bodySemi, fontSize: 11, color: C.muted, marginTop: -2 },
  cardKicker: { fontFamily: F.bodySemi, fontSize: 13, color: C.muted },
  tick: { width: 18, height: 18, borderRadius: 9, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  reason: { fontFamily: F.bodySemi, fontSize: 14, color: C.ink, flex: 1, lineHeight: 20 },
  promptA: { fontFamily: F.bodyBold, fontSize: 19, lineHeight: 26, color: C.ink, letterSpacing: -0.4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 7 },
  cell: { width: '31.9%', aspectRatio: 1, borderRadius: 12 },
  lockCell: { backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line },
  msg: { flexDirection: 'row', gap: 8, backgroundColor: C.accentSoft, borderRadius: R.md, padding: 12, alignItems: 'flex-start' },
  msgText: { fontFamily: F.bodyMed, fontSize: 13.5, lineHeight: 19, color: C.accentInk, flex: 1 },
  link: { fontFamily: F.bodySemi, fontSize: 14, color: C.danger, padding: 8 },
  top: { position: 'absolute', top: 0, left: 0, right: 0 },
  stickyBg: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: 'rgba(247,245,243,0.97)', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.lineStrong },
  stickyTitle: { flex: 1, textAlign: 'center', fontFamily: F.display, fontSize: 17, letterSpacing: -0.5, color: C.ink },
  topInner: { flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12, maxWidth: MAX_W + 40, width: '100%', alignSelf: 'center' },
  menuItem: { fontFamily: F.bodySemi, fontSize: 16, color: C.ink, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.lineStrong },
});
