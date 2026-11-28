import Feather from '@expo/vector-icons/Feather';
import {
  PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider, router, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { Button, FadeIn, Logo, MAX_W } from '@/components/ui';
import { StoreProvider, useStore } from '@/lib/store';
import { C, F, R } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: C.bg, card: C.bg, primary: C.ink, text: C.ink, border: C.line } };

/** Toasts and the offline banner, shown above every screen. */
function Overlay() {
  const { toasts, online } = useStore();
  return (
    <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.overlay}>
      {!online ? (
        <View style={styles.offline} accessibilityRole="alert">
          <Feather name="wifi-off" size={14} color={C.white} />
          <Text style={styles.offlineText}>You’re offline. Changes need a connection.</Text>
        </View>
      ) : null}
      <View pointerEvents="none" style={{ gap: 8, width: '100%', maxWidth: MAX_W - 24, alignSelf: 'center' }}>
        {toasts.map((t) => (
          <FadeIn key={t.id} y={-8}>
            <View style={[styles.toast, t.tone === 'error' && { backgroundColor: C.danger }]} accessibilityLiveRegion="polite" accessibilityRole={t.tone === 'error' ? 'alert' : undefined}>
              <Feather name={t.tone === 'error' ? 'alert-circle' : t.tone === 'info' ? 'info' : 'check-circle'} size={16} color={C.white} />
              <Text style={styles.toastText}>{t.text}</Text>
            </View>
          </FadeIn>
        ))}
      </View>
    </SafeAreaView>
  );
}

/** Shown if a screen crashes, instead of a blank page. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ flex: 1, padding: 24, gap: 16, justifyContent: 'center', maxWidth: MAX_W, width: '100%', alignSelf: 'center' }}>
        <Logo size={26} />
        <Text style={styles.errTitle}>Something went wrong.</Text>
        <Text style={styles.errText}>This screen hit a problem. Try again, and if it keeps happening, write to us from Help so we can fix it.</Text>
        <Text style={styles.errCode} numberOfLines={3}>{error?.message}</Text>
        <Button title="Try again" icon="refresh-cw" onPress={retry} size="lg" />
        <Button title="Go to home" kind="outline" onPress={() => router.replace('/')} size="lg" />
      </View>
    </SafeAreaView>
  );
}

export default function RootLayout() {
  const [loaded, fontError] = useFonts({ PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold });
  const ready = loaded || !!fontError; // if fonts can't load (offline), carry on with system fonts
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  if (!ready) return null;
  return (
    <SafeAreaProvider>
      <ThemeProvider value={theme}>
        <StoreProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'fade' }} />
          <Overlay />
        </StoreProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center', paddingHorizontal: 12, paddingTop: 8, gap: 8 },
  offline: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.inkSoft, borderRadius: R.pill, paddingVertical: 8, paddingHorizontal: 14 },
  offlineText: { fontFamily: F.bodySemi, fontSize: 13, color: C.white },
  toast: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: C.ink, borderRadius: R.lg, paddingVertical: 12, paddingHorizontal: 16 },
  toastText: { fontFamily: F.bodySemi, fontSize: 14, lineHeight: 19, color: C.white, flex: 1 },
  errTitle: { fontFamily: F.display, fontSize: 34, lineHeight: 36, letterSpacing: -1.5, color: C.ink },
  errText: { fontFamily: F.body, fontSize: 15.5, lineHeight: 23, color: C.muted },
  errCode: { fontFamily: F.body, fontSize: 12, color: C.faint },
});
