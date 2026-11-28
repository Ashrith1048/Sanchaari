import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { C, F, R, S } from '@/theme';

export const MAX_W = 560;

export function Screen({ children, scroll = true, style }: { children: React.ReactNode; scroll?: boolean; style?: ViewStyle }) {
  const inner = <View style={[styles.inner, style]}>{children}</View>;
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {scroll ? <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>{inner}</ScrollView> : inner}
    </SafeAreaView>
  );
}

type TProps = { children: React.ReactNode; style?: TextStyle | TextStyle[]; numberOfLines?: number };
export const Display = ({ children, style, numberOfLines }: TProps) => <Text numberOfLines={numberOfLines} style={[styles.display, style]}>{children}</Text>;
export const H2 = ({ children, style }: TProps) => <Text style={[styles.h2, style]}>{children}</Text>;
export const H3 = ({ children, style, numberOfLines }: TProps) => <Text numberOfLines={numberOfLines} style={[styles.h3, style]}>{children}</Text>;
export const Body = ({ children, style, numberOfLines }: TProps) => <Text numberOfLines={numberOfLines} style={[styles.body, style]}>{children}</Text>;
export const Muted = ({ children, style, numberOfLines }: TProps) => <Text numberOfLines={numberOfLines} style={[styles.muted, style]}>{children}</Text>;
export const Eyebrow = ({ children, style }: TProps) => <Text style={[styles.eyebrow, style]}>{children}</Text>;

export function Button({ title, onPress, kind = 'gold', disabled, loading, style, icon }: {
  title: string; onPress?: () => void; kind?: 'gold' | 'ghost' | 'green' | 'danger'; disabled?: boolean; loading?: boolean; style?: ViewStyle; icon?: React.ReactNode;
}) {
  const bg = kind === 'gold' ? C.gold : kind === 'green' ? C.green : kind === 'danger' ? C.dangerSoft : C.surface2;
  const fg = kind === 'gold' ? C.goldInk : kind === 'green' ? '#04201A' : kind === 'danger' ? C.danger : C.ink;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [styles.btn, { backgroundColor: bg, opacity: disabled ? 0.45 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }, kind === 'ghost' && styles.btnGhost, style]}>
      {loading ? <ActivityIndicator color={fg} /> : <>{icon}<Text style={[styles.btnText, { color: fg }]}>{title}</Text></>}
    </Pressable>
  );
}

export function Chip({ label, on, onPress, small }: { label: string; on?: boolean; onPress?: () => void; small?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress}
      style={[styles.chip, small && styles.chipSm, on && styles.chipOn]}>
      <Text style={[styles.chipText, small && { fontSize: 12.5 }, on && { color: C.goldInk }]}>{label}</Text>
    </Pressable>
  );
}

export function Pill({ label, tone = 'muted' }: { label: string; tone?: 'gold' | 'green' | 'muted' | 'danger' }) {
  const map = { gold: [C.goldSoft, C.gold], green: [C.greenSoft, C.green], muted: [C.surface2, C.muted], danger: [C.dangerSoft, C.danger] } as const;
  return <View style={[styles.pill, { backgroundColor: map[tone][0] }]}><Text style={[styles.pillText, { color: map[tone][1] }]}>{label}</Text></View>;
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle | ViewStyle[] }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Avatar({ name, color, size = 44, ring }: { name: string; color: string; size?: number; ring?: string }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, padding: ring ? 2 : 0, backgroundColor: ring ?? 'transparent' }}>
      <LinearGradient colors={[color, shade(color)]} style={{ flex: 1, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#fff', fontFamily: F.display, fontSize: size * 0.38 }}>{(name || '?').slice(0, 1).toUpperCase()}</Text>
      </LinearGradient>
    </View>
  );
}
const shade = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.floor(v * 0.55));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};

export function Field({ label, hint, ...props }: TextInputProps & { label: string; hint?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor={C.faint} {...props} style={[styles.input, props.multiline && { minHeight: 84, textAlignVertical: 'top' }, props.style]} />
      {hint ? <Muted style={{ fontSize: 12 }}>{hint}</Muted> : null}
    </View>
  );
}

export const Row = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap: S.sm }, style]}>{children}</View>;

export const Label = ({ children }: { children: React.ReactNode }) => <Text style={styles.label}>{children}</Text>;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { flexGrow: 1, paddingBottom: 40 },
  inner: { width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: S.lg, gap: S.lg },
  display: { fontFamily: F.display, color: C.ink, fontSize: 40, lineHeight: 42, letterSpacing: -1 },
  h2: { fontFamily: F.display, color: C.ink, fontSize: 26, lineHeight: 30, letterSpacing: -0.5 },
  h3: { fontFamily: F.bodyBold, color: C.ink, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: F.body, color: C.ink, fontSize: 15.5, lineHeight: 22 },
  muted: { fontFamily: F.body, color: C.muted, fontSize: 14, lineHeight: 20 },
  eyebrow: { fontFamily: F.bodyBold, color: C.muted, fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase' },
  btn: { minHeight: 52, borderRadius: R.md, paddingHorizontal: S.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S.sm },
  btnGhost: { borderWidth: 1, borderColor: C.line },
  btnText: { fontFamily: F.bodyBold, fontSize: 16 },
  chip: { borderRadius: R.pill, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, paddingVertical: 8, paddingHorizontal: 14 },
  chipSm: { paddingVertical: 6, paddingHorizontal: 11 },
  chipOn: { backgroundColor: C.gold, borderColor: C.gold },
  chipText: { fontFamily: F.bodySemi, color: C.ink, fontSize: 14 },
  pill: { borderRadius: R.pill, paddingVertical: 4, paddingHorizontal: 10, alignSelf: 'flex-start' },
  pillText: { fontFamily: F.bodyBold, fontSize: 12 },
  card: { backgroundColor: C.surface, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: S.lg, gap: S.md },
  label: { fontFamily: F.bodySemi, color: C.muted, fontSize: 13 },
  input: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: R.md, paddingHorizontal: 14, paddingVertical: 13, color: C.ink, fontFamily: F.body, fontSize: 16 },
});
