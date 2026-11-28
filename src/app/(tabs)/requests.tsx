import { router } from 'expo-router';
import React from 'react';
import { Pressable, View } from 'react-native';

import { Avatar, Button, Card, Eyebrow, H2, H3, Muted, Row, Screen } from '@/components/ui';
import { travellerById } from '@/data/sample';
import { compatibility } from '@/lib/compat';
import { useStore } from '@/lib/store';
import { S } from '@/theme';

export default function Requests() {
  const store = useStore();
  if (!store.profile) return null;
  const connected = Object.entries(store.requests).filter(([, v]) => v === 'connected').map(([k]) => k);
  const sent = Object.entries(store.requests).filter(([, v]) => v === 'sent').map(([k]) => k);

  const PersonRow = ({ id, right }: { id: string; right?: React.ReactNode }) => {
    const t = travellerById(id);
    const c = compatibility(store.profile!, t);
    return (
      <Card>
        <Pressable onPress={() => router.push(`/person/${id}`)}>
          <Row style={{ gap: S.md }}>
            <Avatar name={t.firstName} color={t.color} size={48} />
            <View style={{ flex: 1 }}><H3>{t.firstName}, {t.age}</H3><Muted>{c.pct}% match · {c.top3[0]}</Muted></View>
          </Row>
        </Pressable>
        {right}
      </Card>
    );
  };

  return (
    <Screen style={{ paddingTop: S.lg }}>
      <View style={{ gap: 4 }}><Eyebrow>Your travel circle</Eyebrow><H2>Sanchari requests</H2></View>

      <Eyebrow>Waiting for you ({store.incoming.length})</Eyebrow>
      {store.incoming.length ? store.incoming.map((id) => (
        <PersonRow key={id} id={id} right={
          <Row style={{ gap: S.md }}>
            <Button title="Decline" kind="ghost" onPress={() => store.declineIncoming(id)} style={{ flex: 1 }} />
            <Button title="Accept" onPress={() => store.acceptIncoming(id)} style={{ flex: 1 }} />
          </Row>
        } />
      )) : <Muted>No new requests. Requests stay here until you accept or decline them.</Muted>}

      <Eyebrow>Your Sanchaaris ({connected.length})</Eyebrow>
      {connected.length ? connected.map((id) => <PersonRow key={id} id={id} />) : <Muted>Accepted requests show up here. You'll see each other's photos, prompts and trips.</Muted>}

      <Eyebrow>Sent ({sent.length})</Eyebrow>
      {sent.length ? sent.map((id) => <PersonRow key={id} id={id} />) : <Muted>Send requests from the Travellers tab. You have {store.dailyLimit - store.sentToday} left today.</Muted>}
    </Screen>
  );
}
