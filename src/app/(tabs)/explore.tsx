import React, { useState } from 'react';
import { View } from 'react-native';

import { TripCard } from '@/components/TripCard';
import { Chip, Eyebrow, H2, Muted, Row, Screen } from '@/components/ui';
import { TRIPS } from '@/data/sample';
import { useStore } from '@/lib/store';
import { S } from '@/theme';

const FILTERS = ['All', 'This weekend', 'Nature', 'Adventure', 'Beaches', 'Culture', 'Women-only'];

export default function Explore() {
  const { profile } = useStore();
  const [f, setF] = useState('All');
  const list = TRIPS.filter((t) =>
    f === 'All' ? true : f === 'This weekend' ? t.startDate === '2026-12-12' : f === 'Women-only' ? t.ratio.targetLabel === 'Women-only group' : t.style === f,
  );
  return (
    <Screen style={{ paddingTop: S.lg }}>
      <View style={{ gap: 4 }}>
        <Eyebrow>Hi {profile?.firstName || 'there'} · weekends from Bengaluru</Eyebrow>
        <H2>Trips leaving soon</H2>
      </View>
      <Row style={{ flexWrap: 'wrap' }}>{FILTERS.map((x) => <Chip key={x} small label={x} on={f === x} onPress={() => setF(x)} />)}</Row>
      {list.length ? list.map((t) => <TripCard key={t.id} trip={t} />) : <Muted>No trips match this filter yet. New trips go up every week.</Muted>}
    </Screen>
  );
}
