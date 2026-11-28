import Feather from '@expo/vector-icons/Feather';
import { Redirect, Tabs } from 'expo-router';
import React from 'react';

import { useStore } from '@/lib/store';
import { C, F } from '@/theme';

export default function TabsLayout() {
  const { ready, signedIn, profile, incoming } = useStore();
  if (ready && !signedIn) return <Redirect href="/" />;
  if (ready && !profile) return <Redirect href="/onboarding" />;
  const icon = (name: React.ComponentProps<typeof Feather>['name']) => ({ color }: { color: unknown }) => <Feather name={name} size={21} color={String(color)} />;
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: C.gold,
      tabBarInactiveTintColor: C.faint,
      tabBarStyle: { backgroundColor: C.surface, borderTopColor: C.line, height: 64, paddingTop: 6 },
      tabBarLabelStyle: { fontFamily: F.bodySemi, fontSize: 11, paddingBottom: 6 },
      sceneStyle: { backgroundColor: C.bg },
    }}>
      <Tabs.Screen name="explore" options={{ title: 'Trips', tabBarIcon: icon('compass') }} />
      <Tabs.Screen name="people" options={{ title: 'Travellers', tabBarIcon: icon('users') }} />
      <Tabs.Screen name="requests" options={{ title: 'Requests', tabBarIcon: icon('user-plus'), tabBarBadge: incoming.length || undefined, tabBarBadgeStyle: { backgroundColor: C.gold, color: C.goldInk } }} />
      <Tabs.Screen name="badges" options={{ title: 'Badges', tabBarIcon: icon('award') }} />
      <Tabs.Screen name="me" options={{ title: 'Profile', tabBarIcon: icon('user') }} />
    </Tabs>
  );
}
