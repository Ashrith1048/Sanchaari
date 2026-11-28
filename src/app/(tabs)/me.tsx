import { router } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';

import { Avatar, Body, Button, Card, Eyebrow, H2, H3, Muted, Pill, Row, Screen } from '@/components/ui';
import { profileComplete, useStore } from '@/lib/store';
import { supabaseConfigured } from '@/lib/supabase';
import { C, F, S } from '@/theme';

export default function Me() {
  const store = useStore();
  const p = store.profile;
  if (!p) return null;
  const email = store.session?.user.email ?? store.demoUser;
  return (
    <Screen style={{ paddingTop: S.lg }}>
      <View style={{ alignItems: 'center', gap: S.sm }}>
        <Avatar name={p.firstName} color="#0F6B5C" size={104} ring={C.gold} />
        <H2>{p.firstName}{p.age ? `, ${p.age}` : ''}</H2>
        <Muted>{[p.occupation, p.city].filter(Boolean).join(' · ')}</Muted>
        <Row style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
          <Pill tone="green" label="Email verified" />
          <Pill label="Explorer" />
          <Pill label={p.isPublic ? 'Public profile' : 'Private profile'} />
        </Row>
      </View>
      {!profileComplete(p) ? (
        <Card style={{ borderColor: C.gold }}>
          <H3>Finish your profile to join trips</H3>
          <Muted>You need a bio, at least 2 travel styles and 3 prompts.</Muted>
          <Button title="Complete profile" onPress={() => router.push('/onboarding')} />
        </Card>
      ) : null}
      <Card>{p.prompts.map((x) => <View key={x.q} style={{ gap: 4 }}><Muted>{x.q}</Muted><Body style={{ fontFamily: F.displaySemi, fontSize: 19, lineHeight: 25 }}>{x.a || '—'}</Body></View>)}</Card>
      <Card>
        <H3>Travel style</H3>
        <Row style={{ flexWrap: 'wrap' }}>{p.styles.map((s) => <Pill key={s} label={s} />)}<Pill tone="gold" label={`${p.pace} pace`} /></Row>
        <Muted>Budget ₹{p.budget[0].toLocaleString('en-IN')}–{p.budget[1].toLocaleString('en-IN')} · Speaks {p.languages.join(', ')}</Muted>
      </Card>
      {p.bike?.name ? <Card style={{ borderColor: C.gold }}><Eyebrow style={{ color: C.gold }}>Rider card</Eyebrow><H3>“{p.bike.name}” · {p.bike.model}</H3><Muted>{p.bike.style}{p.bike.mods ? ` · ${p.bike.mods}` : ''}</Muted></Card> : null}
      <Button title="Edit profile" kind="ghost" onPress={() => router.push('/onboarding')} />
      <Card>
        <H3>Safety</H3>
        <Muted>Emergency contacts and the trip alert button arrive in the next build. In an emergency, call 112.</Muted>
      </Card>
      <Muted style={{ textAlign: 'center' }}>Signed in as {email}{supabaseConfigured ? '' : ' (preview mode)'}</Muted>
      <Button title="Sign out" kind="danger" onPress={async () => { await store.signOut(); router.replace('/'); }} />
      <Text style={{ height: 8 }} />
    </Screen>
  );
}
