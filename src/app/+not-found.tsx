import { router, usePathname } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Art } from '@/components/Art';
import { Button, Logo, Screen } from '@/components/ui';
import { useStore } from '@/lib/store';
import { C, F } from '@/theme';

export default function NotFound() {
  const path = usePathname();
  const { signedIn } = useStore();
  return (
    <Screen style={{ paddingTop: 24, gap: 20 }}>
      <Logo size={24} />
      <Art dest="Kodaikanal" seed="lost" variant="scene" style={{ height: 200, borderRadius: 20 }} label="Illustration of misty hills" />
      <View style={{ gap: 8 }}>
        <Text style={styles.title} accessibilityRole="header">This road doesn’t go anywhere.</Text>
        <Text style={styles.text}>We couldn’t find <Text style={{ fontFamily: F.bodySemi }}>{path}</Text>. The link may be old, or the trip may have been taken down.</Text>
      </View>
      <Button title={signedIn ? 'Browse trips' : 'Go to home'} size="lg" onPress={() => router.replace(signedIn ? '/explore' : '/')} />
      <Button title="Get help" kind="outline" size="lg" onPress={() => router.push('/help')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: F.display, fontSize: 34, lineHeight: 36, letterSpacing: -1.5, color: C.ink },
  text: { fontFamily: F.body, fontSize: 15.5, lineHeight: 23, color: C.muted },
});
