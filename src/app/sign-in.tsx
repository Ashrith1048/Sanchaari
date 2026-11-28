import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Card, Display, Eyebrow, Field, Muted, Screen } from '@/components/ui';
import { useStore } from '@/lib/store';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import { C, S } from '@/theme';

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
    const { error: e } = await supabase!.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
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
    router.replace(store.profile ? '/explore' : '/onboarding');
  };

  return (
    <Screen style={{ paddingTop: S.xl }}>
      <Button title="← Back" kind="ghost" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ alignSelf: 'flex-start', minHeight: 40, paddingHorizontal: 14 }} />
      <View style={{ gap: S.sm, marginTop: S.xl }}>
        <Eyebrow style={{ color: C.gold }}>{step === 'email' ? 'Step 1 of 2' : 'Step 2 of 2'}</Eyebrow>
        <Display>{step === 'email' ? 'Join Sanchari' : 'Check your email'}</Display>
        <Body style={{ color: C.muted }}>
          {step === 'email' ? 'We’ll email you a code. No password needed.' : `We sent a code to ${email.trim()}. It can take a minute to arrive.`}
        </Body>
      </View>
      {step === 'email' ? (
        <>
          <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="you@example.com" onSubmitEditing={sendCode} />
          <Button title="Send code" onPress={sendCode} loading={busy} disabled={!email} />
        </>
      ) : (
        <>
          <Field label="Code" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" maxLength={8} placeholder="123456" onSubmitEditing={verify} style={{ letterSpacing: 6, fontSize: 22 }} />
          <Button title="Verify and continue" onPress={verify} loading={busy} />
          <Button title="Use a different email" kind="ghost" onPress={() => { setStep('email'); setCode(''); }} />
        </>
      )}
      {error ? <Card style={{ borderColor: C.danger }}><Body style={{ color: C.danger }}>{error}</Body></Card> : null}
      {!supabaseConfigured ? <Muted>Preview mode: no emails are sent. Any 6 digits work.</Muted> : null}
      <Muted style={{ fontSize: 12.5 }}>18+ only. By continuing you agree to Sanchari's community guidelines.</Muted>
    </Screen>
  );
}
