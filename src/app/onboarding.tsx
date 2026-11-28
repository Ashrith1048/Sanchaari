import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { Body, Button, Card, Chip, Display, Eyebrow, Field, H3, Label, Muted, Row, Screen } from '@/components/ui';
import { LANGUAGES, PROMPTS, STYLE_TAGS } from '@/data/sample';
import { EMPTY_PROFILE, profileComplete, useStore, type MyProfile } from '@/lib/store';
import { C, F, R, S } from '@/theme';

const PLACES = ['Coorg', 'Chikmagalur', 'Wayanad', 'Gokarna', 'Hampi', 'Pondicherry', 'Kodaikanal', 'Munnar', 'Ooty', 'Goa'];
const BUDGETS: [number, number][] = [[2000, 4000], [4000, 7000], [7000, 10000], [10000, 15000]];

export default function Onboarding() {
  const store = useStore();
  const [p, setP] = useState<MyProfile>(store.profile ?? EMPTY_PROFILE);
  const [step, setStep] = useState(0);
  const [promptPick, setPromptPick] = useState<string | null>(null);
  const set = (patch: Partial<MyProfile>) => setP((c) => ({ ...c, ...patch }));
  const toggle = (key: 'styles' | 'languages' | 'interests' | 'pastPlaces', v: string) =>
    set({ [key]: p[key].includes(v) ? p[key].filter((x) => x !== v) : [...p[key], v] } as Partial<MyProfile>);

  const steps = ['About you', 'Travel style', 'Prompts', 'Rider card'];
  const canNext = [
    !!p.firstName.trim() && Number(p.age) >= 18 && !!p.city.trim(),
    p.styles.length >= 2 && p.interests.length >= 2,
    p.prompts.length === 3 && p.prompts.every((x) => x.a.trim().length > 0) && p.bio.trim().length >= 10,
    true,
  ][step];

  const finish = async () => {
    await store.saveProfile({ ...p, interests: [...new Set([...p.interests, ...p.styles])] });
    router.replace('/explore');
  };

  return (
    <Screen style={{ paddingTop: S.xl }}>
      <Row>{steps.map((s, i) => <View key={s} style={[styles.bar, i <= step && { backgroundColor: C.gold }]} />)}</Row>
      <View style={{ gap: 6 }}>
        <Eyebrow style={{ color: C.gold }}>Step {step + 1} of {steps.length} · {steps[step]}</Eyebrow>
        <Display style={{ fontSize: 34, lineHeight: 36 }}>{['Who’s travelling?', 'How do you travel?', 'Show your vibe', 'Got a bike?'][step]}</Display>
      </View>

      {step === 0 && (
        <>
          <View style={styles.photo}><Text style={styles.photoText}>{p.firstName ? p.firstName[0].toUpperCase() : '+'}</Text></View>
          <Muted style={{ textAlign: 'center', marginTop: -8 }}>Photo upload comes in the next build</Muted>
          <Field label="First name" value={p.firstName} onChangeText={(v) => set({ firstName: v })} placeholder="Shown to other travellers" />
          <Row style={{ gap: S.md }}>
            <View style={{ flex: 1 }}><Field label="Age" value={p.age} onChangeText={(v) => set({ age: v.replace(/\D/g, '') })} keyboardType="number-pad" maxLength={2} placeholder="18+" /></View>
            <View style={{ flex: 2 }}><Field label="Area and city" value={p.city} onChangeText={(v) => set({ city: v })} placeholder="e.g. HSR Layout, Bengaluru" /></View>
          </Row>
          <Field label="Occupation (optional)" value={p.occupation} onChangeText={(v) => set({ occupation: v })} placeholder="e.g. Product designer" />
          {p.age && Number(p.age) < 18 ? <Body style={{ color: C.danger }}>Sanchari is for people 18 and older.</Body> : null}
        </>
      )}

      {step === 1 && (
        <>
          <View style={{ gap: S.sm }}><Label>Travel style · pick at least 2</Label><Row style={{ flexWrap: 'wrap' }}>{STYLE_TAGS.map((t) => <Chip key={t} label={t} small on={p.styles.includes(t)} onPress={() => toggle('styles', t)} />)}</Row></View>
          <View style={{ gap: S.sm }}><Label>Trip pace</Label><Row>{(['Relaxed', 'Balanced', 'Packed'] as const).map((t) => <Chip key={t} label={t} on={p.pace === t} onPress={() => set({ pace: t })} />)}</Row></View>
          <View style={{ gap: S.sm }}><Label>Weekend budget per person</Label><Row style={{ flexWrap: 'wrap' }}>{BUDGETS.map((b) => <Chip key={b[0]} small label={`₹${b[0] / 1000}k–${b[1] / 1000}k`} on={p.budget[0] === b[0]} onPress={() => set({ budget: b })} />)}</Row></View>
          <View style={{ gap: S.sm }}><Label>Interests · pick at least 2</Label><Row style={{ flexWrap: 'wrap' }}>{['Waterfalls', 'Coffee estates', 'Homestays', 'Temples & history', 'Bouldering', 'Reading', ...STYLE_TAGS.slice(0, 4)].map((t) => <Chip key={t} small label={t} on={p.interests.includes(t)} onPress={() => toggle('interests', t)} />)}</Row></View>
          <View style={{ gap: S.sm }}><Label>Languages</Label><Row style={{ flexWrap: 'wrap' }}>{LANGUAGES.map((t) => <Chip key={t} small label={t} on={p.languages.includes(t)} onPress={() => toggle('languages', t)} />)}</Row></View>
          <View style={{ gap: S.sm }}><Label>Places you've been</Label><Row style={{ flexWrap: 'wrap' }}>{PLACES.map((t) => <Chip key={t} small label={t} on={p.pastPlaces.includes(t)} onPress={() => toggle('pastPlaces', t)} />)}</Row></View>
        </>
      )}

      {step === 2 && (
        <>
          <Field label="A line about you as a travel buddy" value={p.bio} onChangeText={(v) => set({ bio: v })} multiline maxLength={160} placeholder="e.g. Early riser, chai over coffee, will carry the first-aid kit." />
          <Label>Answer 3 prompts ({p.prompts.length}/3)</Label>
          {p.prompts.map((pr, i) => (
            <Card key={pr.q} style={{ gap: S.sm }}>
              <Row style={{ justifyContent: 'space-between' }}><H3 style={{ flex: 1 }}>{pr.q}</H3><Pressable onPress={() => set({ prompts: p.prompts.filter((_, j) => j !== i) })}><Muted>Remove</Muted></Pressable></Row>
              <Field label="Your answer" value={pr.a} onChangeText={(v) => set({ prompts: p.prompts.map((x, j) => (j === i ? { ...x, a: v } : x)) })} maxLength={120} />
            </Card>
          ))}
          {p.prompts.length < 3 && (
            <View style={{ gap: S.sm }}>
              <Muted>Pick a prompt</Muted>
              <Row style={{ flexWrap: 'wrap' }}>{PROMPTS.filter((q) => !p.prompts.some((x) => x.q === q)).map((q) => <Chip key={q} small label={q} on={promptPick === q} onPress={() => { set({ prompts: [...p.prompts, { q, a: '' }] }); setPromptPick(null); }} />)}</Row>
            </View>
          )}
        </>
      )}

      {step === 3 && (
        <>
          <Body style={{ color: C.muted }}>Riders can add a bike card. It shows on your profile and earns rider badges. Skip if you don't ride.</Body>
          <Field label="Bike name (optional)" value={p.bike?.name ?? ''} onChangeText={(v) => set({ bike: { name: v, model: p.bike?.model ?? '', style: p.bike?.style ?? '', mods: p.bike?.mods ?? '' } })} placeholder="e.g. Thunder" />
          <Field label="Model and year" value={p.bike?.model ?? ''} onChangeText={(v) => set({ bike: { name: p.bike?.name ?? '', model: v, style: p.bike?.style ?? '', mods: p.bike?.mods ?? '' } })} placeholder="e.g. Royal Enfield Himalayan 450 (2024)" />
          <Field label="Riding style" value={p.bike?.style ?? ''} onChangeText={(v) => set({ bike: { name: p.bike?.name ?? '', model: p.bike?.model ?? '', style: v, mods: p.bike?.mods ?? '' } })} placeholder="e.g. Touring, ghat roads" />
          <Field label="Mods and accessories" value={p.bike?.mods ?? ''} onChangeText={(v) => set({ bike: { name: p.bike?.name ?? '', model: p.bike?.model ?? '', style: p.bike?.style ?? '', mods: v } })} placeholder="e.g. Crash guard, saddle bags" />
          <Card>
            <Row style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1, gap: 2 }}><H3>Public profile</H3><Muted>Off: only accepted Sanchaaris see your photos and posts.</Muted></View>
              <Switch value={p.isPublic} onValueChange={(v) => set({ isPublic: v })} trackColor={{ true: C.gold, false: C.surface3 }} thumbColor="#fff" />
            </Row>
          </Card>
        </>
      )}

      <Row style={{ gap: S.md, marginTop: S.sm }}>
        {step > 0 ? <Button title="Back" kind="ghost" onPress={() => setStep(step - 1)} style={{ flex: 1 }} /> : null}
        {step < steps.length - 1
          ? <Button title="Continue" disabled={!canNext} onPress={() => setStep(step + 1)} style={{ flex: 2 }} />
          : <Button title={profileComplete({ ...p }) ? 'Finish profile' : 'Finish'} onPress={finish} style={{ flex: 2 }} />}
      </Row>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: C.surface3 },
  photo: { width: 112, height: 112, borderRadius: 56, alignSelf: 'center', backgroundColor: C.surface2, borderWidth: 2, borderColor: C.gold, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  photoText: { fontFamily: F.display, color: C.gold, fontSize: 40 },
  unused: { borderRadius: R.md },
});
