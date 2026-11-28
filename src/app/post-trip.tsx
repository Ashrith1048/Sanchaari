import Feather from '@expo/vector-icons/Feather';
import { Redirect, router } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Chip, Field, IconButton, Label, MAX_W, Muted, Notice, Row } from '@/components/ui';
import { CATEGORIES, friendly, type NewTrip } from '@/lib/db';
import { pickImage, type PickedImage } from '@/lib/media';
import { useStore } from '@/lib/store';
import { C, F, R, SH } from '@/theme';

const PLACES = ['Coorg', 'Chikmagalur', 'Wayanad', 'Gokarna', 'Hampi', 'Pondicherry', 'Kodaikanal', 'Munnar', 'Ooty', 'Goa'];
const DEFAULT_REFUND = 'Full refund up to 7 days before the trip.\n50% refund 3 to 6 days before.\nNo refund in the last 2 days, unless the host cancels.';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const todayIso = () => iso(new Date());
function weekend(offsetWeeks: number): [string, string] {
  const d = new Date();
  const toSat = (6 - d.getDay() + 7) % 7; // 0 on a Saturday: this weekend starts today
  const sat = new Date(d.getFullYear(), d.getMonth(), d.getDate() + toSat + offsetWeeks * 7);
  const sun = new Date(sat.getFullYear(), sat.getMonth(), sat.getDate() + 1);
  return [iso(sat), iso(sun)];
}
const validDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(s + 'T00:00:00').getTime()) && iso(new Date(s + 'T00:00:00')) === s;
const lines = (s: string) => s.split(/\n|,/).map((x) => x.trim()).filter(Boolean).slice(0, 20);

type Day = { title: string; details: string };

export default function PostTrip() {
  const store = useStore();
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState('');
  const [dest, setDest] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [price, setPrice] = useState('');
  const [spots, setSpots] = useState('8');
  const [meet, setMeet] = useState('');
  const [category, setCategory] = useState<string>('weekend_getaway');
  const [days, setDays] = useState<Day[]>([{ title: '', details: '' }]);
  const [incl, setIncl] = useState('');
  const [excl, setExcl] = useState('');
  const [refund, setRefund] = useState(DEFAULT_REFUND);
  const [desc, setDesc] = useState('');
  const [minAge, setMinAge] = useState('18');
  const [maxAge, setMaxAge] = useState('');
  const [cover, setCover] = useState<PickedImage | null>(null);
  const [picking, setPicking] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (store.ready && !store.signedIn) return <Redirect href="/sign-in" />;
  if (store.ready && !store.profileLoading && !store.profile) return <Redirect href="/onboarding" />;

  const today = todayIso();
  const errors: Record<string, string> = {};
  if (title.trim().length < 3) errors.title = 'Give the trip a name of at least 3 characters.';
  if (dest.trim().length < 2) errors.dest = 'Where are you going?';
  if (!validDate(start)) errors.start = 'Use the format YYYY-MM-DD, e.g. ' + weekend(0)[0] + '.';
  else if (start < today) errors.start = 'The start date is in the past.';
  if (!validDate(end)) errors.end = 'Use the format YYYY-MM-DD.';
  else if (validDate(start) && end < start) errors.end = 'The trip can’t end before it starts.';
  else if (validDate(start) && (new Date(end).getTime() - new Date(start).getTime()) / 86400000 > 59) errors.end = 'Trips can be up to 60 days.';
  const priceN = Number(price);
  if (price.trim() === '' || !Number.isInteger(priceN) || priceN < 0) errors.price = 'Enter the cost per person in rupees (0 if free).';
  else if (priceN > 500000) errors.price = 'That looks too high. Check the amount.';
  const spotsN = Number(spots);
  if (!Number.isInteger(spotsN) || spotsN < 1 || spotsN > 60) errors.spots = 'Between 1 and 60 travellers (not counting you).';
  if (meet.trim().length > 200) errors.meet = 'Keep the meeting point under 200 characters.';
  const minN = Number(minAge), maxN = maxAge.trim() ? Number(maxAge) : undefined;
  if (!Number.isInteger(minN) || minN < 18 || minN > 99) errors.age = 'Minimum age must be 18 or more.';
  else if (maxN !== undefined && (!Number.isInteger(maxN) || maxN > 99 || maxN < minN)) errors.age = 'Maximum age must be between the minimum and 99.';
  if (refund.trim().length < 10) errors.refund = 'Explain your refund rules in at least 10 characters.';
  if (days.some((d) => d.details.trim() && !d.title.trim())) errors.days = 'Give each day a short title.';
  const ok = Object.keys(errors).length === 0;
  const show = (k: string) => (tried ? errors[k] : '');

  const choose = async () => {
    if (picking) return;
    setErr(''); setPicking(true);
    try { const img = await pickImage({ maxSide: 1600 }); if (img) setCover(img); }
    catch (e) { setErr(friendly(e)); } finally { setPicking(false); }
  };

  const submit = async () => {
    setTried(true);
    if (!ok) { setErr('Fix the highlighted fields, then post again.'); return; }
    if (busy) return;
    setBusy(true); setErr('');
    const t: NewTrip = {
      title: title.trim(), destination: dest.trim(), startDate: start, endDate: end, price: priceN, groupSize: spotsN, meetingPoint: meet.trim(),
      category, inclusions: lines(incl), exclusions: lines(excl), refundPolicy: refund.trim(), description: desc.trim(), minAge: minN, maxAge: maxN,
      itinerary: days.filter((d) => d.title.trim()).map((d) => ({ title: d.title.trim(), details: d.details.trim() })),
    };
    try {
      const r = await store.postTrip(t, cover);
      if (r.coverError) store.notify(`Trip saved, but the cover photo didn’t upload: ${r.coverError} You can add it from the trip page.`, 'error');
      else store.notify(r.pending ? 'Trip sent for review. Only you can see it until it’s published.' : 'Your trip is live.');
      router.replace(`/trip/${r.id}`);
    } catch (e) {
      setErr(friendly(e));
    } finally { setBusy(false); }
  };

  const setDay = (i: number, patch: Partial<Day>) => setDays((d) => d.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'left', 'right']}>
      <View style={styles.top}>
        <IconButton name="x" label="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/explore'))} />
        <Text style={styles.topTitle}>Post a trip</Text>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 + insets.bottom }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.body}>
          <View style={{ gap: 8 }}>
            <Text style={styles.title}>Plan it, then find your people.</Text>
            <Muted>{store.isHost ? 'You’re an approved host, so your trip goes live as soon as you post it.' : 'New hosts’ trips are checked by the Sanchari team before they go public. Until then it shows as “Pending review” and only you can see it.'}</Muted>
          </View>

          {/* Cover */}
          <Pressable onPress={choose} accessibilityRole="button" accessibilityLabel={cover ? 'Change cover photo' : 'Add a cover photo'} style={[styles.cover, SH.sm]} testID="pick-cover">
            {cover ? <Image source={{ uri: cover.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityLabel="Cover photo preview" /> : (
              <View style={{ alignItems: 'center', gap: 8 }}>
                <Feather name="image" size={26} color={C.muted} />
                <Text style={styles.coverText}>Add a cover photo (optional)</Text>
                <Muted style={{ fontSize: 12.5 }}>Your own photo of the place. JPG or PNG.</Muted>
              </View>
            )}
            {picking ? <View style={[StyleSheet.absoluteFill, styles.coverBusy]}><ActivityIndicator color={C.white} /></View> : null}
            {cover ? <View style={styles.coverEdit}><Feather name="edit-2" size={13} color={C.white} /><Text style={styles.coverEditText}>Change</Text></View> : null}
          </Pressable>
          {cover ? <Button title="Remove photo" kind="ghost" size="sm" onPress={() => setCover(null)} style={{ alignSelf: 'flex-start', minHeight: 44, marginTop: -12 }} /> : null}

          <Field label="Trip name" value={title} onChangeText={setTitle} maxLength={80} placeholder="e.g. Kudremukh sunrise trek" error={!!show('title')} testID="f-title" />
          {show('title') ? <Text style={styles.err}>{errors.title}</Text> : null}

          <View style={{ gap: 10 }}>
            <Field label="Destination" value={dest} onChangeText={setDest} maxLength={80} placeholder="Type a place, or pick one" error={!!show('dest')} testID="f-dest" />
            <View style={styles.wrap}>{PLACES.map((p) => <Chip key={p} small label={p} on={dest === p} onPress={() => setDest(p)} />)}</View>
            {show('dest') ? <Text style={styles.err}>{errors.dest}</Text> : null}
          </View>

          <View style={{ gap: 10 }}>
            <Label>Dates</Label>
            <Row style={{ gap: 8, flexWrap: 'wrap' }}>
              <Chip small icon="calendar" label="This weekend" on={start === weekend(0)[0] && end === weekend(0)[1]} onPress={() => { const [a, b] = weekend(0); setStart(a); setEnd(b); }} />
              <Chip small icon="calendar" label="Next weekend" on={start === weekend(1)[0] && end === weekend(1)[1]} onPress={() => { const [a, b] = weekend(1); setStart(a); setEnd(b); }} />
            </Row>
            <Row style={{ gap: 10, alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}><Field label="Start (YYYY-MM-DD)" value={start} onChangeText={setStart} maxLength={10} placeholder={weekend(0)[0]} error={!!show('start')} testID="f-start" /></View>
              <View style={{ flex: 1 }}><Field label="End (YYYY-MM-DD)" value={end} onChangeText={setEnd} maxLength={10} placeholder={weekend(0)[1]} error={!!show('end')} testID="f-end" /></View>
            </Row>
            {show('start') ? <Text style={styles.err}>{errors.start}</Text> : null}
            {show('end') ? <Text style={styles.err}>{errors.end}</Text> : null}
          </View>

          <Row style={{ gap: 10, alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}><Field label="Cost per person (₹)" value={price} onChangeText={(v) => setPrice(v.replace(/[^\d]/g, ''))} keyboardType="number-pad" maxLength={6} placeholder="e.g. 4500" error={!!show('price')} testID="f-price" /></View>
            <View style={{ flex: 1 }}><Field label="Spots for travellers" value={spots} onChangeText={(v) => setSpots(v.replace(/[^\d]/g, ''))} keyboardType="number-pad" maxLength={2} placeholder="8" error={!!show('spots')} testID="f-spots" /></View>
          </Row>
          {show('price') ? <Text style={styles.err}>{errors.price}</Text> : null}
          {show('spots') ? <Text style={styles.err}>{errors.spots}</Text> : null}

          <Field label="Meeting point" value={meet} onChangeText={setMeet} maxLength={200} placeholder="e.g. Silk Board bus stop, 5:30 AM" error={!!show('meet')} testID="f-meet" />

          <View style={{ gap: 10 }}>
            <Label>Kind of trip</Label>
            <View style={styles.wrap}>{CATEGORIES.map(([k, l]) => <Chip key={k} small label={l} on={category === k} onPress={() => setCategory(k)} />)}</View>
          </View>

          <Field label="About the trip" value={desc} onChangeText={setDesc} multiline maxLength={2000} placeholder="What’s the plan, who’s it for, what to expect." hint={`${desc.length}/2000`} testID="f-desc" />

          {/* Itinerary */}
          <View style={{ gap: 12 }}>
            <Row style={{ justifyContent: 'space-between' }}><Label>Day by day</Label><Text style={styles.hint}>{days.length} day{days.length === 1 ? '' : 's'}</Text></Row>
            {days.map((d, i) => (
              <View key={i} style={[styles.day, SH.sm]}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <View style={styles.dayBadge}><Text style={styles.dayBadgeText}>Day {i + 1}</Text></View>
                  {days.length > 1 ? <IconButton name="trash-2" label={`Remove day ${i + 1}`} tone="plain" onPress={() => setDays((x) => x.filter((_, j) => j !== i))} /> : null}
                </Row>
                <Field label="Title" value={d.title} onChangeText={(v) => setDay(i, { title: v })} maxLength={120} placeholder={i === 0 ? 'e.g. Drive and sunset point' : 'e.g. Summit and back'} testID={`f-day-${i}`} />
                <Field label="Plan" value={d.details} onChangeText={(v) => setDay(i, { details: v })} multiline maxLength={3000} placeholder={'One stop per line, e.g.\n6 AM Leave Bengaluru\n1 PM Lunch at the homestay'} />
              </View>
            ))}
            {show('days') ? <Text style={styles.err}>{errors.days}</Text> : null}
            {days.length < 60 ? <Button title="Add a day" kind="outline" icon="plus" onPress={() => setDays((x) => [...x, { title: '', details: '' }])} testID="add-day" /> : null}
          </View>

          <Field label="What’s included" value={incl} onChangeText={setIncl} multiline placeholder={'One per line or comma-separated, e.g.\n1 night homestay, Breakfast, Local guide'} testID="f-incl" />
          <Field label="Not included" value={excl} onChangeText={setExcl} multiline placeholder="e.g. Travel to the meeting point, Lunch" />

          <View style={{ gap: 6 }}>
            <Row style={{ gap: 10, alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}><Field label="Minimum age" value={minAge} onChangeText={(v) => setMinAge(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={2} error={!!show('age')} /></View>
              <View style={{ flex: 1 }}><Field label="Maximum age (optional)" value={maxAge} onChangeText={(v) => setMaxAge(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={2} placeholder="Any" error={!!show('age')} /></View>
            </Row>
            {show('age') ? <Text style={styles.err}>{errors.age}</Text> : <Text style={styles.hint}>Sanchari is 18+ only.</Text>}
          </View>

          <Field label="Cancellation and refunds" value={refund} onChangeText={setRefund} multiline maxLength={2000} error={!!show('refund')} hint="One rule per line. Travellers see this before asking to join." />
          {show('refund') ? <Text style={styles.err}>{errors.refund}</Text> : null}

          <View style={styles.pay}>
            <Feather name="smartphone" size={16} color={C.inkSoft} />
            <Text style={styles.payText}>Sanchari doesn’t collect payments. Travellers pay you directly by UPI after you accept them, and refunds follow the rules above.</Text>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: 12 + insets.bottom }]}>
        <View style={{ maxWidth: MAX_W - 40, width: '100%', alignSelf: 'center', gap: 10 }}>
          <Notice tone="error" text={err} />
          <Button title={store.isHost ? 'Post trip' : 'Send for review'} icon="send" size="lg" onPress={submit} loading={busy} testID="submit-trip" />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 8, maxWidth: MAX_W + 40, width: '100%', alignSelf: 'center' },
  topTitle: { fontFamily: F.display, fontSize: 17, letterSpacing: -0.5, color: C.ink },
  body: { paddingHorizontal: 20, paddingTop: 8, gap: 22, maxWidth: MAX_W, width: '100%', alignSelf: 'center' },
  title: { fontFamily: F.display, fontSize: 32, lineHeight: 35, letterSpacing: -1.4, color: C.ink },
  cover: { height: 180, borderRadius: R.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.lineStrong, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  coverText: { fontFamily: F.bodyBold, fontSize: 15, color: C.ink },
  coverBusy: { backgroundColor: 'rgba(17,17,16,0.45)', alignItems: 'center', justifyContent: 'center' },
  coverEdit: { position: 'absolute', right: 10, bottom: 10, flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: 'rgba(17,17,16,0.78)', borderRadius: R.pill, paddingVertical: 6, paddingHorizontal: 12 },
  coverEditText: { fontFamily: F.bodySemi, fontSize: 12.5, color: C.white },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  err: { fontFamily: F.bodySemi, fontSize: 13, color: C.danger, marginTop: -12 },
  hint: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  day: { backgroundColor: C.white, borderRadius: R.lg, padding: 14, gap: 12, borderWidth: 1, borderColor: C.line },
  dayBadge: { backgroundColor: C.ink, borderRadius: R.pill, paddingVertical: 4, paddingHorizontal: 10 },
  dayBadgeText: { fontFamily: F.bodyBold, fontSize: 11.5, color: C.white },
  pay: { flexDirection: 'row', gap: 10, backgroundColor: C.surface2, borderRadius: R.sm, padding: 12, alignItems: 'flex-start' },
  payText: { fontFamily: F.bodyMed, fontSize: 13, lineHeight: 19, color: C.inkSoft, flex: 1 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(247,245,243,0.97)', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.lineStrong, paddingTop: 12, paddingHorizontal: 20 },
});
