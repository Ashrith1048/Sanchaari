import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Art } from '@/components/Art';
import { AvatarPicker } from '@/components/Bits';
import { Button, Chip, FadeIn, Field, IconButton, Label, MAX_W, Meter, Muted, Notice, Row, Segmented } from '@/components/ui';
import { friendly } from '@/lib/db';
import { LANGUAGES, PROMPTS, STYLE_TAGS, handleOf } from '@/data/sample';
import { EMPTY_PROFILE, profileComplete, useStore, type MyProfile } from '@/lib/store';
import { C, F, R, S, SH } from '@/theme';

const PLACES = ['Coorg', 'Chikmagalur', 'Wayanad', 'Gokarna', 'Hampi', 'Pondicherry', 'Kodaikanal', 'Munnar', 'Ooty', 'Goa'];
const BUDGETS: [number, number][] = [[2000, 4000], [4000, 7000], [7000, 10000], [10000, 15000]];
const INTERESTS = ['Waterfalls', 'Coffee estates', 'Homestays', 'Temples & history', 'Bouldering', 'Reading', ...STYLE_TAGS.slice(0, 4)];

function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <Row style={{ justifyContent: 'space-between' }}><Label>{title}</Label>{hint ? <Text style={styles.hint}>{hint}</Text> : null}</Row>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>
    </View>
  );
}

export default function Onboarding() {
  const store = useStore();
  const insets = useSafeAreaInsets();
  const [p, setP] = useState<MyProfile>(store.profile ?? EMPTY_PROFILE);
  const touched = useRef(false);
  useEffect(() => { if (store.profile && !touched.current) setP(store.profile); }, [store.profile]);
  useEffect(() => { if (store.ready && !store.signedIn) router.replace('/sign-in'); }, [store.ready, store.signedIn]);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const age = Number(p.age);
  const ageBad = !!p.age && (age < 18 || age > 99);
  const set = (patch: Partial<MyProfile>) => { touched.current = true; setP((c) => ({ ...c, ...patch })); };
  const toggle = (key: 'styles' | 'languages' | 'interests' | 'pastPlaces', v: string) =>
    set({ [key]: p[key].includes(v) ? p[key].filter((x) => x !== v) : [...p[key], v] } as Partial<MyProfile>);
  const bike = (patch: Partial<NonNullable<MyProfile['bike']>>) => set({ bike: { name: p.bike?.name ?? '', model: p.bike?.model ?? '', style: p.bike?.style ?? '', mods: p.bike?.mods ?? '', ...patch } });
  const steps = ['About you', 'Travel style', 'Prompts', 'Rider card'];
  const titles = ['Who’s travelling?', 'How do you travel?', 'Show your vibe.', 'Got a bike?'];
  const subs = [
    'Just the basics. Your first name and photo are what people see first.',
    'This powers your match with other travellers. Pick what’s true, not what sounds good.',
    'A line about you and three prompts. They unlock for people you accept.',
    'Riders can add a bike card. It shows on your profile and earns rider badges.',
  ];
  const canNext = [
    !!p.firstName.trim() && age >= 18 && age <= 99 && !!p.city.trim(),
    p.styles.length >= 2 && p.interests.length >= 2,
    p.prompts.length === 3 && p.prompts.every((x) => x.a.trim().length > 0) && p.bio.trim().length >= 10,
    true,
  ][step];
  const finish = async () => {
    if (saving) return;
    setSaving(true); setErr('');
    try {
      await store.saveProfile({ ...p, firstName: p.firstName.trim(), city: p.city.trim(), interests: [...new Set([...p.interests, ...p.styles])] });
      store.notify(store.profile ? 'Profile saved.' : 'Welcome to Sanchari!');
      router.replace('/explore');
    } catch (e) { setErr(friendly(e)); } finally { setSaving(false); }
  };
  const missingHint = [
    !p.firstName.trim() ? 'your first name' : '', !p.age ? 'your age' : ageBad ? 'an age between 18 and 99' : '', !p.city.trim() ? 'your area' : '',
  ].filter(Boolean);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'left', 'right']}>
      <View style={styles.top}>
        <IconButton name={step ? 'arrow-left' : 'x'} label={step ? 'Back' : 'Close'} tone="plain" size={38}
          onPress={() => (step ? setStep(step - 1) : router.canGoBack() ? router.back() : router.replace('/'))} />
        <View style={styles.bars}>{steps.map((s, i) => <Meter key={s} value={i < step ? 1 : i === step ? 0.5 : 0} h={4} style={{ flex: 1 }} />)}</View>
        <Text style={styles.count}>{step + 1}/{steps.length}</Text>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <FadeIn key={step} style={styles.body}>
          <View style={{ gap: 8 }}>
            <Text style={styles.eyebrow}>Step {step + 1} of {steps.length} · {steps[step]}</Text>
            <Text style={styles.title}>{titles[step]}</Text>
            <Text style={styles.sub}>{subs[step]}</Text>
          </View>

          {step === 0 && (
            <>
              <View style={styles.photoRow}>
                <AvatarPicker name={p.firstName} size={96} url={p.avatarUrl} onPicked={(url, path) => set({ avatarUrl: url, avatarPath: path ?? p.avatarPath })} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.cardTitle}>{p.firstName || 'Your name'}{p.age ? `, ${p.age}` : ''}</Text>
                  <Muted>{handleOf(p.firstName)}</Muted>
                  <Text style={styles.hint}>{p.avatarUrl ? 'Tap the photo to change it' : 'Tap to add a clear photo of your face. You need one to join trips.'}</Text>
                </View>
              </View>
              <Field label="First name" value={p.firstName} onChangeText={(v) => set({ firstName: v })} placeholder="Shown to other travellers" />
              <Row style={{ gap: S.md, alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}><Field label="Age" value={p.age} onChangeText={(v) => set({ age: v.replace(/\D/g, '') })} keyboardType="number-pad" maxLength={2} placeholder="18+" error={ageBad} /></View>
                <View style={{ flex: 2.2 }}><Field label="Area and city" value={p.city} onChangeText={(v) => set({ city: v })} placeholder="e.g. HSR Layout, Bengaluru" /></View>
              </Row>
              <Field label="Occupation (optional)" value={p.occupation} onChangeText={(v) => set({ occupation: v })} placeholder="e.g. Product designer" />
              {p.age && age < 18 ? <Text style={styles.err} accessibilityRole="alert">Sanchari is for people 18 and older.</Text> : p.age && age > 99 ? <Text style={styles.err} accessibilityRole="alert">Check your age.</Text> : null}
              {!canNext && missingHint.length ? <Text style={styles.hint}>To continue, add {missingHint.join(', ')}.</Text> : null}
            </>
          )}

          {step === 1 && (
            <>
              <Group title="Travel style" hint={`${p.styles.length} picked · at least 2`}>{STYLE_TAGS.map((t) => <Chip key={t} label={t} small on={p.styles.includes(t)} onPress={() => toggle('styles', t)} />)}</Group>
              <View style={{ gap: 10 }}><Label>Trip pace</Label><Segmented options={['Relaxed', 'Balanced', 'Packed'] as const} value={p.pace} onChange={(v) => set({ pace: v })} /></View>
              <Group title="Weekend budget per person">{BUDGETS.map((b) => <Chip key={b[0]} small label={`₹${b[0] / 1000}k–${b[1] / 1000}k`} on={p.budget[0] === b[0]} onPress={() => set({ budget: b })} />)}</Group>
              <Group title="Interests" hint={`${p.interests.length} picked · at least 2`}>{INTERESTS.map((t) => <Chip key={t} small label={t} on={p.interests.includes(t)} onPress={() => toggle('interests', t)} />)}</Group>
              <Group title="Languages">{LANGUAGES.map((t) => <Chip key={t} small label={t} on={p.languages.includes(t)} onPress={() => toggle('languages', t)} />)}</Group>
              <Group title="Places you’ve been" hint="Earns place badges">{PLACES.map((t) => <Chip key={t} small label={t} on={p.pastPlaces.includes(t)} onPress={() => toggle('pastPlaces', t)} />)}</Group>
            </>
          )}

          {step === 2 && (
            <>
              <Field label="A line about you as a travel buddy" value={p.bio} onChangeText={(v) => set({ bio: v })} multiline maxLength={160}
                placeholder="e.g. Early riser, chai over coffee, will carry the first-aid kit." hint={`${p.bio.length}/160 · at least 10 characters`} />
              <Row style={{ justifyContent: 'space-between' }}><Label>Your prompts</Label><Text style={styles.hint}>{p.prompts.length}/3</Text></Row>
              {p.prompts.map((pr, i) => (
                <View key={pr.q} style={[styles.prompt, SH.sm]}>
                  <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Text style={styles.promptQ}>{pr.q}</Text>
                    <Text onPress={() => set({ prompts: p.prompts.filter((_, j) => j !== i) })} style={styles.remove} accessibilityRole="button" accessibilityLabel={`Remove prompt: ${pr.q}`}>Remove</Text>
                  </Row>
                  <TextInput value={pr.a} onChangeText={(v) => set({ prompts: p.prompts.map((x, j) => (j === i ? { ...x, a: v } : x)) })} maxLength={120}
                    placeholder="Your answer" placeholderTextColor={C.faint} style={styles.promptA} accessibilityLabel={`Answer: ${pr.q}`} />
                </View>
              ))}
              {p.prompts.length < 3 && (
                <View style={{ gap: 10 }}>
                  <Muted>Pick a prompt</Muted>
                  <View style={{ gap: 8 }}>
                    {PROMPTS.filter((q) => !p.prompts.some((x) => x.q === q)).map((q) => (
                      <Chip key={q} small icon="plus" label={q} onPress={() => set({ prompts: [...p.prompts, { q, a: '' }] })} />
                    ))}
                  </View>
                </View>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <View style={[styles.rider, SH.md]}>
                <Art dest="Coorg" seed="rider2" style={{ height: 110 }} />
                <View style={{ padding: 16, gap: 4 }}>
                  <Text style={styles.hint}>Rider card</Text>
                  <Text style={styles.cardTitle}>{p.bike?.name ? `“${p.bike.name}”` : 'Your bike'}</Text>
                  <Muted>{p.bike?.model || 'Model and year'}{p.bike?.style ? ` · ${p.bike.style}` : ''}</Muted>
                </View>
              </View>
              <Field label="Bike name (optional)" value={p.bike?.name ?? ''} onChangeText={(v) => bike({ name: v })} placeholder="e.g. Thunder" />
              <Field label="Model and year" value={p.bike?.model ?? ''} onChangeText={(v) => bike({ model: v })} placeholder="e.g. Royal Enfield Himalayan 450 (2024)" />
              <Field label="Riding style" value={p.bike?.style ?? ''} onChangeText={(v) => bike({ style: v })} placeholder="e.g. Touring, ghat roads" />
              <Field label="Mods and accessories" value={p.bike?.mods ?? ''} onChangeText={(v) => bike({ mods: v })} placeholder="e.g. Crash guard, saddle bags" />
              <View style={[styles.toggle, SH.sm]}>
                <View style={styles.toggleIcon}><Feather name={p.isPublic ? 'globe' : 'lock'} size={17} color={C.ink} /></View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.cardTitle}>Public profile</Text>
                  <Muted style={{ fontSize: 13 }}>Off: only accepted Sanchaaris see your photos and prompts.</Muted>
                </View>
                <Switch value={p.isPublic} onValueChange={(v) => set({ isPublic: v })} accessibilityLabel="Public profile" trackColor={{ true: C.accent, false: C.surface3 }} thumbColor="#fff" />
              </View>
            </>
          )}
        </FadeIn>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: 12 + insets.bottom }]}>
        {err ? <View style={{ maxWidth: MAX_W - 40, width: '100%', alignSelf: 'center', marginBottom: 10 }}><Notice tone="error" text={err} /></View> : null}
        <View style={styles.footerInner}>
          {step > 0 ? <Button title="Back" kind="outline" onPress={() => setStep(step - 1)} style={{ flex: 1 }} /> : null}
          {step < steps.length - 1
            ? <Button title="Continue" disabled={!canNext} onPress={() => setStep(step + 1)} style={{ flex: 2 }} iconRight="arrow-right" testID="continue" />
            : <Button title={profileComplete({ ...p }) ? 'Finish profile' : 'Finish'} onPress={finish} loading={saving} style={{ flex: 2 }} icon="check" testID="finish" />}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 10, maxWidth: MAX_W, width: '100%', alignSelf: 'center' },
  bars: { flex: 1, flexDirection: 'row', gap: 6 },
  count: { fontFamily: F.bodySemi, fontSize: 13, color: C.muted },
  body: { paddingHorizontal: 20, paddingTop: 16, gap: 24, maxWidth: MAX_W, width: '100%', alignSelf: 'center' },
  eyebrow: { fontFamily: F.bodySemi, fontSize: 13, color: C.accent },
  title: { fontFamily: F.display, fontSize: 38, lineHeight: 40, letterSpacing: -1.8, color: C.ink },
  sub: { fontFamily: F.body, fontSize: 15.5, lineHeight: 23, color: C.muted },
  hint: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  err: { fontFamily: F.bodySemi, fontSize: 14, color: C.danger },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 18, backgroundColor: C.white, borderRadius: R.lg, padding: 16, borderWidth: 1, borderColor: C.line },
  photo: { width: 96, height: 96, borderRadius: 48, borderWidth: 1.5, borderColor: C.lineStrong, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg },
  photoPlus: { position: 'absolute', right: 2, bottom: 2, width: 26, height: 26, borderRadius: 13, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.white },
  cardTitle: { fontFamily: F.bodyBold, fontSize: 17, color: C.ink, letterSpacing: -0.3 },
  prompt: { backgroundColor: C.white, borderRadius: R.lg, padding: 16, gap: 8, borderWidth: 1, borderColor: C.line },
  promptQ: { fontFamily: F.bodySemi, fontSize: 13.5, color: C.muted, flex: 1 },
  promptA: { ...({ outlineStyle: 'none' } as object), fontFamily: F.bodyBold, fontSize: 18, color: C.ink, paddingVertical: 6, letterSpacing: -0.3 },
  remove: { fontFamily: F.bodySemi, fontSize: 13, color: C.ink, textDecorationLine: 'underline', padding: 12, margin: -12 },
  rider: { backgroundColor: C.white, borderRadius: R.lg, overflow: 'hidden', borderWidth: 1, borderColor: C.line },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.white, borderRadius: R.lg, padding: 16, borderWidth: 1, borderColor: C.line },
  toggleIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(247,245,243,0.97)', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.lineStrong, paddingTop: 12, paddingHorizontal: 20 },
  footerInner: { flexDirection: 'row', gap: 10, maxWidth: MAX_W - 40, width: '100%', alignSelf: 'center' },
});
