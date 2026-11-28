import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, Easing, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type PressableProps, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { C, F, R, S, SH } from '@/theme';

export const MAX_W = 560;
export const ND = Platform.OS !== 'web'; // native driver only off-web
export type IconName = React.ComponentProps<typeof Feather>['name'];

// ---------- Layout ------------------------------------------------------------------------------

export function Screen({ children, scroll = true, style, tabs, edges = ['top', 'left', 'right'], bg = C.bg, maxWidth = MAX_W, refreshControl }: {
  children: React.ReactNode; scroll?: boolean; style?: ViewStyle | ViewStyle[]; tabs?: boolean; edges?: ('top' | 'left' | 'right' | 'bottom')[]; bg?: string; maxWidth?: number; refreshControl?: React.ReactElement<any>;
}) {
  const inner = <View style={[styles.inner, { maxWidth }, style]}>{children}</View>;
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bg }]} edges={edges}>
      {scroll
        ? <ScrollView contentContainerStyle={[styles.scroll, tabs && { paddingBottom: 120 }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" refreshControl={refreshControl as any}>{inner}</ScrollView>
        : inner}
    </SafeAreaView>
  );
}

export const Row = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap: S.sm }, style]}>{children}</View>;
export const Divider = ({ style }: { style?: ViewStyle }) => <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: C.lineStrong }, style]} />;

// ---------- Type --------------------------------------------------------------------------------

type TProps = { children: React.ReactNode; style?: TextStyle | TextStyle[]; numberOfLines?: number };
export const Display = ({ children, style, numberOfLines }: TProps) => <Text numberOfLines={numberOfLines} style={[styles.display, style]}>{children}</Text>;
export const H1 = ({ children, style, numberOfLines }: TProps) => <Text numberOfLines={numberOfLines} style={[styles.h1, style]}>{children}</Text>;
export const H2 = ({ children, style, numberOfLines }: TProps) => <Text numberOfLines={numberOfLines} style={[styles.h2, style]}>{children}</Text>;
export const H3 = ({ children, style, numberOfLines }: TProps) => <Text numberOfLines={numberOfLines} style={[styles.h3, style]}>{children}</Text>;
export const Body = ({ children, style, numberOfLines }: TProps) => <Text numberOfLines={numberOfLines} style={[styles.body, style]}>{children}</Text>;
export const Muted = ({ children, style, numberOfLines }: TProps) => <Text numberOfLines={numberOfLines} style={[styles.muted, style]}>{children}</Text>;
export const Eyebrow = ({ children, style }: TProps) => <Text style={[styles.eyebrow, style]}>{children}</Text>;
export const Label = ({ children, style }: TProps) => <Text style={[styles.label, style]}>{children}</Text>;

// ---------- Motion ------------------------------------------------------------------------------

const OUTER_KEYS = /^(flex|flexGrow|flexShrink|flexBasis|alignSelf|width|minWidth|maxWidth|margin.*|position|top|left|right|bottom|zIndex)$/;

/** Pressable with a soft spring scale on press. */
export function Press({ children, style, scaleTo = 0.97, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; scaleTo?: number; children: React.ReactNode }) {
  const v = useRef(new Animated.Value(1)).current;
  const to = (n: number) => Animated.spring(v, { toValue: n, useNativeDriver: ND, speed: 40, bounciness: 4 }).start();
  // Layout props go on the outer Pressable so flex/width/margins behave like a plain View.
  const flat = (StyleSheet.flatten(style) ?? {}) as Record<string, unknown>;
  const outer: Record<string, unknown> = {}, inner: Record<string, unknown> = {};
  Object.entries(flat).forEach(([k, val]) => { (OUTER_KEYS.test(k) ? outer : inner)[k] = val; });
  if ('flex' in outer || 'flexGrow' in outer) inner.flexGrow = 1;
  return (
    <Pressable {...rest} style={outer as ViewStyle} onPressIn={(e) => { to(scaleTo); rest.onPressIn?.(e); }} onPressOut={(e) => { to(1); rest.onPressOut?.(e); }}>
      <Animated.View style={[inner as ViewStyle, { transform: [{ scale: v }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Fades and lifts children in on mount. */
export function FadeIn({ children, delay = 0, style, y = 10 }: { children: React.ReactNode; delay?: number; style?: ViewStyle | ViewStyle[]; y?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 420, delay, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start(); }, [v, delay]);
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [y, 0] }) }] }]}>{children}</Animated.View>;
}

export function Skeleton({ h = 16, w = '100%', r = R.sm, style }: { h?: number; w?: number | `${number}%`; r?: number; style?: ViewStyle }) {
  const v = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: ND }),
      Animated.timing(v, { toValue: 0.5, duration: 700, useNativeDriver: ND }),
    ]));
    a.start();
    return () => a.stop();
  }, [v]);
  return <Animated.View style={[{ height: h, width: w, borderRadius: r, backgroundColor: C.surface3, opacity: v }, style]} />;
}

// ---------- Controls ----------------------------------------------------------------------------

type BtnKind = 'primary' | 'outline' | 'ghost' | 'accent' | 'danger' | 'light' | 'gold' | 'green';
export function Button({ title, onPress, kind = 'primary', disabled, loading, style, icon, iconRight, size = 'md', testID, accessibilityLabel }: {
  title: string; onPress?: () => void; kind?: BtnKind; disabled?: boolean; loading?: boolean; style?: ViewStyle | ViewStyle[];
  icon?: IconName | React.ReactNode; iconRight?: IconName; size?: 'sm' | 'md' | 'lg'; testID?: string; accessibilityLabel?: string;
}) {
  const k = kind === 'gold' ? 'primary' : kind === 'green' ? 'accent' : kind;
  const bg = { primary: C.ink, outline: 'transparent', ghost: 'transparent', accent: C.accent, danger: C.dangerSoft, light: C.white }[k];
  const fg = { primary: C.white, outline: C.ink, ghost: C.ink, accent: C.white, danger: C.danger, light: C.ink }[k];
  const h = size === 'sm' ? 38 : size === 'lg' ? 56 : 50;
  const ic = typeof icon === 'string' ? <Feather name={icon as IconName} size={size === 'sm' ? 15 : 17} color={fg} /> : icon;
  return (
    <Press accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }} testID={testID} onPress={onPress} disabled={disabled || loading}
      style={[styles.btn, { backgroundColor: bg, minHeight: h, paddingHorizontal: size === 'sm' ? 16 : 22, opacity: disabled ? 0.38 : 1 },
        k === 'outline' && styles.btnOutline, style]}>
      {loading ? <ActivityIndicator color={fg} /> : (
        <>
          {ic}
          <Text style={[styles.btnText, { color: fg, fontSize: size === 'sm' ? 14 : 15.5 }]}>{title}</Text>
          {iconRight ? <Feather name={iconRight} size={16} color={fg} /> : null}
        </>
      )}
    </Press>
  );
}

export function IconButton({ name, onPress, label, tone = 'light', size = 44, style }: { name: IconName; onPress?: () => void; label: string; tone?: 'light' | 'dark' | 'plain'; size?: number; style?: ViewStyle }) {
  const bg = tone === 'dark' ? C.ink : tone === 'plain' ? 'transparent' : C.white;
  return (
    <Press accessibilityRole="button" accessibilityLabel={label} onPress={onPress} scaleTo={0.9} hitSlop={size < 44 ? (44 - size) / 2 : undefined}
      style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }, tone === 'light' && SH.sm, tone === 'plain' && { borderWidth: 1, borderColor: C.line }, style ?? {}]}>
      <Feather name={name} size={size * 0.45} color={tone === 'dark' ? C.white : C.ink} />
    </Press>
  );
}

export function Chip({ label, on, onPress, small, dot, icon, count }: { label: string; on?: boolean; onPress?: () => void; small?: boolean; dot?: string; icon?: IconName; count?: number }) {
  return (
    <Press accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress} scaleTo={0.95} hitSlop={small ? { top: 6, bottom: 6, left: 2, right: 2 } : { top: 3, bottom: 3 }}
      style={[styles.chip, small && styles.chipSm, on && styles.chipOn]}>
      {dot ? <View style={[styles.dot, { backgroundColor: dot }]} /> : null}
      {icon ? <Feather name={icon} size={13} color={on ? C.white : C.inkSoft} /> : null}
      <Text style={[styles.chipText, small && { fontSize: 13 }, on && { color: C.white }]}>{label}</Text>
      {count != null ? <Text style={[styles.chipCount, on && { color: 'rgba(255,255,255,0.7)' }]}>{count}</Text> : null}
    </Press>
  );
}

type Tone = 'accent' | 'muted' | 'danger' | 'ink' | 'line' | 'gold' | 'green' | 'white';
export function Pill({ label, tone = 'muted', icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const map: Record<Tone, [string, string]> = {
    accent: [C.accentSoft, C.accentInk], green: [C.accentSoft, C.accentInk], gold: [C.surface2, C.ink], muted: [C.surface2, C.inkSoft],
    danger: [C.dangerSoft, C.danger], ink: [C.ink, C.white], line: ['transparent', C.inkSoft], white: [C.white, C.ink],
  };
  const [bg, fg] = map[tone];
  return (
    <View style={[styles.pill, { backgroundColor: bg }, tone === 'line' && { borderWidth: 1, borderColor: C.line }]}>
      {icon ? <Feather name={icon} size={11.5} color={fg} /> : null}
      <Text style={[styles.pillText, { color: fg }]}>{label}</Text>
    </View>
  );
}

export function Card({ children, style, flat }: { children: React.ReactNode; style?: ViewStyle | ViewStyle[]; flat?: boolean }) {
  return <View style={[styles.card, !flat && SH.sm, style]}>{children}</View>;
}

export function Field({ label, hint, error, ...props }: TextInputProps & { label: string; hint?: string; error?: boolean }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 7 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor={C.faint} {...props}
        onFocus={(e) => { setFocus(true); props.onFocus?.(e); }} onBlur={(e) => { setFocus(false); props.onBlur?.(e); }}
        style={[styles.input, focus && styles.inputFocus, error && { borderColor: C.danger }, props.multiline && { minHeight: 96, textAlignVertical: 'top', paddingTop: 14 }, props.style]} />
      {hint ? <Muted style={{ fontSize: 12.5 }}>{hint}</Muted> : null}
    </View>
  );
}

/** Segmented control with a sliding thumb. */
export function Segmented<T extends string>({ options, value, onChange, counts }: { options: readonly T[]; value: T; onChange: (v: T) => void; counts?: Partial<Record<T, number>> }) {
  const [w, setW] = useState(0);
  const idx = Math.max(0, options.indexOf(value));
  const x = useRef(new Animated.Value(idx)).current;
  useEffect(() => { Animated.spring(x, { toValue: idx, useNativeDriver: ND, speed: 18, bounciness: 3 }).start(); }, [idx, x]);
  const seg = w ? (w - 8) / options.length : 0;
  return (
    <View style={styles.seg} onLayout={(e) => setW(e.nativeEvent.layout.width)} accessibilityRole="tablist">
      {seg ? <Animated.View style={[styles.segThumb, { width: seg, transform: [{ translateX: x.interpolate({ inputRange: [0, options.length], outputRange: [0, seg * options.length] }) }] }]} /> : null}
      {options.map((o) => (
        <Pressable key={o} onPress={() => onChange(o)} style={styles.segBtn} accessibilityRole="tab" accessibilityState={{ selected: o === value }}>
          <Text style={[styles.segText, o === value && { color: C.ink }]}>{o}{counts?.[o] ? `  ${counts[o]}` : ''}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Animated horizontal meter. */
export function Meter({ value, color = C.ink, track = C.surface3, h = 6, style }: { value: number; color?: string; track?: string; h?: number; style?: ViewStyle }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: Math.max(0, Math.min(1, value)), duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [value, v]);
  return (
    <View style={[{ height: h, borderRadius: h, backgroundColor: track, overflow: 'hidden' }, style]}>
      <Animated.View style={{ height: h, borderRadius: h, backgroundColor: color, width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} />
    </View>
  );
}

const ACircle = Animated.createAnimatedComponent(Circle);
/** Ring meter (match %, level XP). */
export function Ring({ value, size = 64, stroke = 5, color = C.accent, track = C.surface3, children }: { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: React.ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: Math.max(0, Math.min(1, value)), duration: 1100, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [value, v]);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <ACircle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={`${c} ${c}`} strokeDashoffset={v.interpolate({ inputRange: [0, 1], outputRange: [c, 0] })}
          transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </Svg>
      {children}
    </View>
  );
}

// ---------- People ------------------------------------------------------------------------------

/** Grayscale initials avatar with a fine ring, or the person's uploaded photo when there is one. `color` is ignored. */
export function Avatar({ name, size = 44, ring = true, active, uri }: { name: string; color?: string; size?: number; ring?: boolean | string; active?: boolean; uri?: string }) {
  const initials = (name || '?').trim().split(/\s+/).map((x) => x[0]).join('').slice(0, 2).toUpperCase();
  const tones = ['#E9E6E1', '#DEDAD3', '#D3CEC6', '#E4E1DC', '#CBC6BE'];
  const bg = tones[((name || '?').charCodeAt(0) + ((name || '?').charCodeAt(1) || 0)) % tones.length];
  const gap = size > 60 ? 3 : 2;
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, padding: ring ? gap : 0, borderWidth: ring ? 1 : 0, borderColor: active ? C.accent : C.ink }}>
      <View style={{ flex: 1, borderRadius: size, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {uri && !failed
          ? <Image source={{ uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" onError={() => setFailed(true)} accessibilityLabel={`Photo of ${name}`} />
          : <Text style={{ color: C.ink, fontFamily: F.bodyBold, fontSize: size * 0.34, letterSpacing: -0.5 }}>{initials}</Text>}
      </View>
    </View>
  );
}

export function AvatarStack({ names, size = 28, max = 4, extra }: { names: string[]; size?: number; max?: number; extra?: number }) {
  const shown = names.slice(0, max);
  const more = (extra ?? 0) + Math.max(0, names.length - max);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {shown.map((n, i) => (
        <View key={n + i} style={{ marginLeft: i ? -size * 0.32 : 0, borderRadius: size, backgroundColor: C.bg, padding: 1.5 }}>
          <Avatar name={n} size={size} ring={false} />
        </View>
      ))}
      {more > 0 ? <View style={[styles.more, { width: size + 3, height: size + 3, marginLeft: -size * 0.32 }]}><Text style={styles.moreText}>+{more}</Text></View> : null}
    </View>
  );
}

export const Verified = ({ size = 15, color = C.accent }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityLabel="Verified">
    <Path d="M12 1.8l2.6 1.9 3.2-.1 1 3.1 2.6 1.9-1 3.1 1 3.1-2.6 1.9-1 3.1-3.2-.1L12 22.2l-2.6-1.9-3.2.1-1-3.1-2.6-1.9 1-3.1-1-3.1 2.6-1.9 1-3.1 3.2.1z" fill={color} />
    <Path d="M8 12.3l2.6 2.6L16.2 9.3" stroke="#fff" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const Star = ({ size = 12, color = C.ink }: { size?: number; color?: string }) => <Ionicons name="star" size={size} color={color} />;

export function Stars({ value, size = 12 }: { value: number; size?: number }) {
  return (
    <Row style={{ gap: 1 }}>
      {[1, 2, 3, 4, 5].map((i) => <Ionicons key={i} name="star" size={size} color={i <= Math.round(value) ? C.ink : C.surface3} />)}
    </Row>
  );
}

// ---------- Brand -------------------------------------------------------------------------------

/** Sanchari mark: a winding road through a circle. */
export function Logo({ size = 28, dark = true, word = true }: { size?: number; dark?: boolean; word?: boolean }) {
  const fg = dark ? C.ink : C.white, inv = dark ? C.white : C.ink;
  return (
    <Row style={{ gap: 8 }}>
      <Svg width={size} height={size} viewBox="0 0 32 32">
        <Circle cx={16} cy={16} r={16} fill={fg} />
        <Path d="M9 25 C 9 18, 23 19, 22 13 C 21.4 9.5, 14 10, 14 6.5" stroke={inv} strokeWidth={3} fill="none" strokeLinecap="round" />
        <Circle cx={14} cy={6.5} r={2.2} fill={inv} />
      </Svg>
      {word ? <Text style={{ fontFamily: F.display, fontSize: size * 0.72, letterSpacing: -0.9, color: fg }}>Sanchari</Text> : null}
    </Row>
  );
}

/** Inline status line for results and errors next to the button that caused them. */
export function Notice({ text, tone = 'ok', style }: { text: string; tone?: 'ok' | 'error' | 'info'; style?: ViewStyle }) {
  if (!text) return null;
  const bg = tone === 'error' ? C.dangerSoft : tone === 'info' ? C.surface2 : C.accentSoft;
  const fg = tone === 'error' ? C.danger : tone === 'info' ? C.inkSoft : C.accentInk;
  return (
    <FadeIn y={4}>
      <View style={[styles.notice, { backgroundColor: bg }, style]} accessibilityLiveRegion="polite" accessibilityRole={tone === 'error' ? 'alert' : undefined}>
        <Feather name={tone === 'error' ? 'alert-circle' : tone === 'info' ? 'info' : 'check-circle'} size={16} color={fg} style={{ marginTop: 2 }} />
        <Text style={[styles.noticeText, { color: fg }]}>{text}</Text>
      </View>
    </FadeIn>
  );
}

/** Retry card for lists that failed to load (offline, server down). */
export function LoadError({ text, onRetry, busy }: { text: string; onRetry: () => void; busy?: boolean }) {
  return (
    <View style={[styles.empty, { borderStyle: 'solid', borderColor: C.line, backgroundColor: C.white }]}>
      <Feather name="wifi-off" size={20} color={C.ink} />
      <H3 style={{ textAlign: 'center' }}>Couldn’t load this</H3>
      <Muted style={{ textAlign: 'center', maxWidth: 300 }}>{text}</Muted>
      <Button title="Try again" kind="outline" size="sm" icon="refresh-cw" onPress={onRetry} loading={busy} style={{ marginTop: 6 }} />
    </View>
  );
}

// ---------- Blocks ------------------------------------------------------------------------------

export function SectionHead({ title, sub, action, onAction }: { title: string; sub?: string; action?: string; onAction?: () => void }) {
  return (
    <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
      <View style={{ flex: 1, gap: 2 }}>
        <H2>{title}</H2>
        {sub ? <Muted>{sub}</Muted> : null}
      </View>
      {action ? <Text onPress={onAction} style={[styles.action, { minHeight: 44, textAlignVertical: 'center' }]} accessibilityRole="button">{action}</Text> : null}
    </Row>
  );
}

/** Empty state with a small composed illustration made of shapes. */
export function Empty({ icon, title, text, action, onAction }: { icon: IconName; title: string; text: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.empty}>
      <View style={{ width: 96, height: 72, marginBottom: 4 }}>
        <View style={[styles.emptyTile, { left: 0, top: 14, transform: [{ rotate: '-8deg' }], backgroundColor: C.surface3 }]} />
        <View style={[styles.emptyTile, { right: 0, top: 10, transform: [{ rotate: '7deg' }], backgroundColor: C.surface2 }]} />
        <View style={[styles.emptyTile, { left: 24, top: 0, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }, SH.md]}>
          <Feather name={icon} size={20} color={C.ink} />
        </View>
      </View>
      <H3 style={{ textAlign: 'center' }}>{title}</H3>
      <Muted style={{ textAlign: 'center', maxWidth: 290 }}>{text}</Muted>
      {action ? <Button title={action} kind="outline" size="sm" onPress={onAction} style={{ marginTop: 6 }} /> : null}
    </View>
  );
}

export function Accordion({ title, children, icon, initiallyOpen }: { title: string; children: React.ReactNode; icon?: IconName; initiallyOpen?: boolean }) {
  const [open, setOpen] = useState(!!initiallyOpen);
  const v = useRef(new Animated.Value(initiallyOpen ? 1 : 0)).current;
  useEffect(() => { Animated.timing(v, { toValue: open ? 1 : 0, duration: 220, useNativeDriver: ND }).start(); }, [open, v]);
  return (
    <View style={styles.acc}>
      <Pressable onPress={() => setOpen(!open)} style={styles.accHead} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Row style={{ flex: 1, gap: 12 }}>
          {icon ? <Feather name={icon} size={17} color={C.ink} /> : null}
          <Text style={styles.accTitle}>{title}</Text>
        </Row>
        <Animated.View style={{ transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}>
          <Feather name="chevron-down" size={18} color={C.ink} />
        </Animated.View>
      </Pressable>
      {open ? <FadeIn y={4} style={{ paddingBottom: S.lg, gap: 8 }}>{children}</FadeIn> : null}
    </View>
  );
}

/** Bottom sheet with a slide-up animation and a scrim. */
export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (visible) { v.setValue(0); Animated.spring(v, { toValue: 1, useNativeDriver: ND, speed: 16, bounciness: 2 }).start(); } }, [visible, v]);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" />
      <Animated.View style={[styles.sheet, { paddingBottom: S.xl + insets.bottom, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [500, 0] }) }] }]}>
        <View style={styles.grab} />
        <ScrollView style={{ maxHeight: 640 }} contentContainerStyle={{ gap: S.lg, paddingBottom: 4 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flexGrow: 1, paddingBottom: 48 },
  inner: { width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: 20, gap: S.lg },
  display: { fontFamily: F.display, color: C.ink, fontSize: 44, lineHeight: 44, letterSpacing: -2.2 },
  h1: { fontFamily: F.display, color: C.ink, fontSize: 32, lineHeight: 34, letterSpacing: -1.4 },
  h2: { fontFamily: F.display, color: C.ink, fontSize: 22, lineHeight: 26, letterSpacing: -0.8 },
  h3: { fontFamily: F.bodyBold, color: C.ink, fontSize: 16.5, lineHeight: 22, letterSpacing: -0.2 },
  body: { fontFamily: F.body, color: C.ink, fontSize: 15.5, lineHeight: 23 },
  muted: { fontFamily: F.body, color: C.muted, fontSize: 14, lineHeight: 20 },
  eyebrow: { fontFamily: F.bodySemi, color: C.muted, fontSize: 13, letterSpacing: -0.1 },
  label: { fontFamily: F.bodySemi, color: C.inkSoft, fontSize: 13.5 },
  btn: { borderRadius: R.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  btnOutline: { borderWidth: 1, borderColor: C.ink },
  btnText: { fontFamily: F.bodyBold, letterSpacing: -0.2 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: R.pill, borderWidth: 1, borderColor: C.line, backgroundColor: C.white, paddingVertical: 9, paddingHorizontal: 15 },
  chipSm: { paddingVertical: 7, paddingHorizontal: 12 },
  chipOn: { backgroundColor: C.ink, borderColor: C.ink },
  chipText: { fontFamily: F.bodySemi, color: C.ink, fontSize: 14 },
  chipCount: { fontFamily: F.bodySemi, color: C.muted, fontSize: 12 },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1, borderColor: 'rgba(0,0,0,0.12)' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: R.pill, paddingVertical: 4, paddingHorizontal: 9, alignSelf: 'flex-start' },
  pillText: { fontFamily: F.bodySemi, fontSize: 12 },
  card: { backgroundColor: C.surface, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: S.lg, gap: S.md },
  input: { ...({ outlineStyle: 'none' } as object), backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: R.md, paddingHorizontal: 16, paddingVertical: 14, color: C.ink, fontFamily: F.body, fontSize: 16 },
  inputFocus: { borderColor: C.ink },
  seg: { flexDirection: 'row', backgroundColor: C.surface2, borderRadius: R.pill, padding: 4, position: 'relative' },
  segThumb: { position: 'absolute', top: 4, left: 4, bottom: 4, borderRadius: R.pill, backgroundColor: C.white, ...SH.sm },
  segBtn: { flex: 1, paddingVertical: 9, alignItems: 'center' },
  segText: { fontFamily: F.bodySemi, fontSize: 13.5, color: C.muted },
  more: { borderRadius: 99, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: C.bg },
  moreText: { color: C.white, fontFamily: F.bodyBold, fontSize: 10.5 },
  action: { fontFamily: F.bodySemi, color: C.ink, fontSize: 14, textDecorationLine: 'underline', paddingVertical: 4 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: S.xxl, paddingHorizontal: S.lg, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, borderStyle: 'dashed' },
  emptyTile: { position: 'absolute', width: 48, height: 60, borderRadius: 10 },
  acc: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.lineStrong },
  accHead: { flexDirection: 'row', alignItems: 'center', paddingVertical: 18 },
  accTitle: { fontFamily: F.bodySemi, fontSize: 15.5, color: C.ink },
  notice: { flexDirection: 'row', gap: 10, borderRadius: R.md, padding: 13, alignItems: 'flex-start' },
  noticeText: { fontFamily: F.bodyMed, fontSize: 14, lineHeight: 20, flex: 1 },
  scrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.overlay },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, maxWidth: MAX_W, width: '100%', alignSelf: 'center', backgroundColor: C.bg, borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl, paddingHorizontal: 22, paddingTop: 10, gap: S.lg },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: C.lineStrong, marginBottom: 4 },
});
