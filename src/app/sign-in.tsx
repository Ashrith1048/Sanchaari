import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Art } from '@/components/Art';
import { Button, FadeIn, Field, IconButton, Logo, Muted, Row, Screen } from '@/components/ui';
import { useStore } from '@/lib/store';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import { C, F, R, S } from '@/theme';

function CodeCells({ value, onChange, onSubmit }: { value: string; onChange: (v: string) => void; onSubmit: () => void }) {
  const ref = useRef<{ focus: () => void } | null>(null);
  const [focus, setFocus] = useState(true);
  return (
    <Pressable onPress={() => ref.current?.focus()} style={{ position: 'relative' }} accessibilityLabel="Enter the 6-digit code">
      <View style={styles.cells}>
        {Array.from({ length: 6 }).map((_, i) => {
          const active = focus && (i === value.length || (i === 5 && value.length >= 6));
          return (
            <View key={i} style={[styles.cell, value[i] ? styles.cellFilled : null, active && styles.cellActive]}>
              <Text style={styles.cellText}>{value[i] ?? ''}</Text>
            </View>
          );
        })}
      </View>
      <TextInput ref={ref as never} value={value} onChangeText={(v) => onChange(v.replace(/\D/g, '').slice(0, 8))} keyboardType="number-pad" autoComplete="one-time-code"
        maxLength={8} autoFocus placeholder="123456" accessibilityLabel="Code" onSubmitEditing={onSubmit} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
        style={styles.hidden} caretHidden />
    </Pressable>
  );
}

// Testing phase (decided 29 Nov): sign in with a 6-digit code sent by email. Phone OTP replaces this before launch.
export default function SignIn() {
  const store = useStore();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const validEmail = /^\S+@\S+\.\S+$/.test(email.trim());

  const sendCode = async () => {
    setError('');
    if (!validEmail) return setError('Enter a valid email address.');
    if (!supabaseConfigured) { setStep('code'); return; }
    setBusy(true);
    const { error: e } = await supabase!.auth.signInWithOtp({ email: email.trim(), options: {
      shouldCreateUser: true,
      // On web, the button in the email brings people back to this site and signs them in.
      emailRedirectTo: Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : undefined,
    } });
    setBusy(false);
    if (e) return setError(e.message.includes('rate') ? 'Too many codes sent. Wait a few minutes and try again.' : e.message);
    setStep('code');
  };

  const verify = async () => {
    setError('');
    if (!/^\d{6,8}$/.test(code.trim())) return setError('Enter the code from the email.');
    if (!supabaseConfigured) {
      store.setDemoUser(email.trim());
      return router.replace(store.profile ? '/explore' : '/onboarding');
    }
    setBusy(true);
    const { error: e } = await supabase!.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
    setBusy(false);
    if (e) return setError('That code didn’t work. Check the latest email, or send a new code.');
    // The profile loads after the session arrives; the tabs wait for it and send new people to onboarding.
    router.replace('/explore');
  };

  return (
    <Screen style={{ paddingTop: S.md, gap: 22 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <IconButton name="arrow-left" label="Back" onPress={() => (step === 'code' ? setStep('email') : router.canGoBack() ? router.back() : router.replace('/'))} />
        <Logo size={22} />
        <Text style={styles.step}>{step === 'email' ? '1' : '2'} of 2</Text>
      </Row>

      <View style={styles.artRow}>
        {['Coorg', 'Gokarna', 'Hampi'].map((d, i) => (
          <Art key={d} dest={d} seed={d + 'signin'} style={[styles.artTile, { transform: [{ rotate: `${[-6, 0, 6][i]}deg` }, { translateY: i === 1 ? -8 : 4 }], zIndex: i === 1 ? 2 : 1 }]} />
        ))}
      </View>

      <FadeIn key={step} style={{ gap: 10 }}>
        <Text style={styles.title}>{step === 'email' ? 'Join Sanchari.' : 'Check your email.'}</Text>
        <Text style={styles.sub}>
          {step === 'email' ? 'We’ll email you a 6-digit code. No password to remember.' : <>We sent a 6-digit code to <Text style={{ fontFamily: F.bodyBold, color: C.ink }}>{email.trim()}</Text>. It can take a minute to arrive. Check spam if you don’t see it.</>}
        </Text>
      </FadeIn>

      {step === 'email' ? (
        <View style={{ gap: 14 }}>
          <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="you@example.com" onSubmitEditing={sendCode} error={!!error} />
          <Button title="Send code" size="lg" onPress={sendCode} loading={busy} disabled={!email} iconRight="arrow-right" />
        </View>
      ) : (
        <View style={{ gap: 14 }}>
          <CodeCells value={code} onChange={setCode} onSubmit={verify} />
          <Button title="Verify and continue" size="lg" onPress={verify} loading={busy} disabled={code.length < 6} />
          <Button title="Use a different email" kind="ghost" onPress={() => { setStep('email'); setCode(''); }} />
        </View>
      )}

      {error ? <View style={styles.error}><Feather name="alert-circle" size={16} color={C.danger} /><Text style={styles.errorText}>{error}</Text></View> : null}
      {!supabaseConfigured ? <View style={styles.preview}><Feather name="info" size={14} color={C.inkSoft} /><Text style={styles.previewText}>Preview mode: no emails are sent. Any 6 digits work.</Text></View> : null}

      <View style={styles.trust}>
        {[['lock', 'Your profile stays private until you accept a request'], ['shield', 'Hosts are verified by a person'], ['user-x', 'No swiping. Sanchari is for travel friends']].map(([ic, t]) => (
          <Row key={t} style={{ gap: 10 }}><Feather name={ic as 'lock'} size={15} color={C.ink} /><Text style={styles.trustText}>{t}</Text></Row>
        ))}
      </View>
      <Muted style={{ fontSize: 12.5, lineHeight: 20 }}>
        18+ only. By continuing you agree to Sanchari’s{' '}
        <Text style={styles.legal} onPress={() => router.push('/terms')} accessibilityRole="link">Terms</Text>,{' '}
        <Text style={styles.legal} onPress={() => router.push('/privacy')} accessibilityRole="link">Privacy policy</Text> and{' '}
        <Text style={styles.legal} onPress={() => router.push('/guidelines')} accessibilityRole="link">Community guidelines</Text>.
      </Muted>
    </Screen>
  );
}

const styles = StyleSheet.create({
  legal: { fontFamily: F.bodySemi, color: C.ink, textDecorationLine: 'underline' },
  step: { fontFamily: F.bodySemi, fontSize: 13, color: C.muted, width: 40, textAlign: 'right' },
  artRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 10, height: 128 },
  artTile: { width: 92, height: 118, borderRadius: 16, marginHorizontal: -6, borderWidth: 3, borderColor: C.white },
  title: { fontFamily: F.display, fontSize: 42, lineHeight: 43, letterSpacing: -2, color: C.ink },
  sub: { fontFamily: F.body, fontSize: 16, lineHeight: 24, color: C.muted },
  cells: { flexDirection: 'row', gap: 8, justifyContent: 'space-between' },
  cell: { flex: 1, height: 60, borderRadius: R.md, borderWidth: 1, borderColor: C.line, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' },
  cellFilled: { borderColor: C.lineStrong },
  cellActive: { borderColor: C.ink, borderWidth: 1.5 },
  cellText: { fontFamily: F.display, fontSize: 24, color: C.ink },
  hidden: { ...({ outlineStyle: 'none' } as object), position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.01, color: 'transparent', fontSize: 1 },
  error: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: C.dangerSoft, borderRadius: R.sm, padding: 12 },
  errorText: { fontFamily: F.bodyMed, fontSize: 14, color: C.danger, flex: 1 },
  preview: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: C.surface2, borderRadius: R.sm, padding: 12 },
  previewText: { fontFamily: F.bodyMed, fontSize: 13, color: C.inkSoft, flex: 1 },
  trust: { gap: 12, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 18 },
  trustText: { fontFamily: F.body, fontSize: 14, color: C.inkSoft, flex: 1 },
});
