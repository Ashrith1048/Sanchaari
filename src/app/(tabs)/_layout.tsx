import Feather from '@expo/vector-icons/Feather';
import { Redirect, Tabs } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { MAX_W, ND, type IconName } from '@/components/ui';
import { useStore } from '@/lib/store';
import { C, F, SH } from '@/theme';

type BottomTabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

const ICONS: Record<string, IconName> = { explore: 'compass', people: 'users', requests: 'inbox', badges: 'award', me: 'user' };

function TabBar({ state, descriptors, navigateToTab, insets }: BottomTabBarProps) {
  const { incoming } = useStore();
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={[styles.bar, SH.lg]} accessibilityRole="tablist">
        {state.routes.map((r, i) => {
          const on = i === state.index;
          const title = String(descriptors[r.key]?.options.title ?? r.name);
          const badge = r.name === 'requests' ? incoming.length : 0;
          return (
            <Pressable key={r.key} onPress={() => navigateToTab(r.key)} style={styles.item} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={title}>
              <TabIcon on={on}>
                <Feather name={ICONS[r.name] ?? 'circle'} size={19} color={on ? C.white : C.muted} />
                {badge ? <View style={styles.badge}><Text style={styles.badgeText}>{badge}</Text></View> : null}
              </TabIcon>
              <Text style={[styles.label, on && { color: C.ink }]}>{title}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function TabIcon({ on, children }: { on: boolean; children: React.ReactNode }) {
  const v = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => { Animated.spring(v, { toValue: on ? 1 : 0, useNativeDriver: ND, speed: 22, bounciness: 6 }).start(); }, [on, v]);
  return (
    <View style={styles.iconWrap}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.iconOn, { opacity: v, transform: [{ scaleX: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] }]} />
      {children}
    </View>
  );
}

export default function TabsLayout() {
  const { ready, signedIn, profile, profileLoading } = useStore();
  if (!ready || (signedIn && profileLoading && !profile)) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}><ActivityIndicator color={C.ink} accessibilityLabel="Loading" /></View>;
  }
  if (!signedIn) return <Redirect href="/" />;
  if (!profile) return <Redirect href="/onboarding" />;
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, animation: 'shift', sceneStyle: { backgroundColor: C.bg } }}>
      <Tabs.Screen name="explore" options={{ title: 'Trips' }} />
      <Tabs.Screen name="people" options={{ title: 'Travellers' }} />
      <Tabs.Screen name="requests" options={{ title: 'Requests' }} />
      <Tabs.Screen name="badges" options={{ title: 'Badges' }} />
      <Tabs.Screen name="me" options={{ title: 'Profile' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 12, alignItems: 'center' },
  bar: { flexDirection: 'row', width: '100%', maxWidth: MAX_W - 24, backgroundColor: 'rgba(255,255,255,0.97)', borderRadius: 26, paddingVertical: 8, borderWidth: 1, borderColor: C.line },
  item: { flex: 1, alignItems: 'center', gap: 3, minHeight: 48, justifyContent: 'center' },
  iconWrap: { width: 44, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  iconOn: { backgroundColor: C.ink, borderRadius: 15 },
  label: { fontFamily: F.bodySemi, fontSize: 10.5, color: C.muted },
  badge: { position: 'absolute', top: -3, right: 2, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 2, borderColor: C.white },
  badgeText: { color: C.white, fontFamily: F.bodyBold, fontSize: 9.5 },
});
