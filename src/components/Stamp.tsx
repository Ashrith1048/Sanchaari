import Feather from '@expo/vector-icons/Feather';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Path, Text as SvgText, TextPath } from 'react-native-svg';

import { Art } from '@/components/Art';
import { ART, C, F } from '@/theme';

/** A passport stamp: a place drawn inside a perforated ring, with its name set around the edge. */
export function Stamp({ id, earned = true, size = 92, on, rotate = 0, sub }: { id: string; earned?: boolean; size?: number; on?: boolean; rotate?: number; sub?: string }) {
  const isPlace = !!ART[id];
  const r = size / 2;
  const inner = size * 0.62;
  const pathR = r - 9;
  const ring = `M ${r},${r} m -${pathR},0 a ${pathR},${pathR} 0 1,1 ${pathR * 2},0 a ${pathR},${pathR} 0 1,1 -${pathR * 2},0`;
  const ink = earned ? C.ink : C.faint;
  const label = (id + ' · ' + (sub ?? 'Sanchari') + ' · ').toUpperCase();
  return (
    <View style={{ width: size, height: size, transform: [{ rotate: `${rotate}deg` }], opacity: earned ? 1 : 0.9 }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs><Path id={`ring-${id}`} d={ring} /></Defs>
        <Circle cx={r} cy={r} r={r - 1.5} stroke={on ? C.accent : ink} strokeWidth={on ? 2.5 : 1.2} fill={earned ? C.white : 'transparent'} strokeDasharray={earned ? undefined : '3 4'} />
        <Circle cx={r} cy={r} r={inner / 2 + 3} stroke={ink} strokeWidth={0.8} fill="none" />
        {earned ? (
          <SvgText fill={ink} fontSize={size * 0.085} fontFamily={F.bodyBold} letterSpacing={1}>
            <TextPath href={`#ring-${id}`} startOffset="0">{label}</TextPath>
          </SvgText>
        ) : null}
      </Svg>
      <View style={[styles.inner, { width: inner, height: inner, borderRadius: inner / 2, left: (size - inner) / 2, top: (size - inner) / 2 }]}>
        {earned && isPlace ? <Art dest={id} seed={id + 'stamp'} style={StyleSheet.absoluteFill} label={`${id} badge`} />
          : earned ? <View style={[StyleSheet.absoluteFill, styles.iconBg]}><Feather name={/km/.test(id) ? 'navigation' : /Rider/.test(id) ? 'zap' : 'flag'} size={inner * 0.36} color={C.white} /></View>
            : <View style={[StyleSheet.absoluteFill, styles.locked]}><Feather name="lock" size={inner * 0.28} color={C.faint} /></View>}
      </View>
    </View>
  );
}

export function StampLabel({ title, sub, dim }: { title: string; sub?: string; dim?: boolean }) {
  return (
    <View style={{ alignItems: 'center', gap: 1 }}>
      <Text style={[styles.title, dim && { color: C.muted }]} numberOfLines={1}>{title}</Text>
      {sub ? <Text style={styles.sub} numberOfLines={2}>{sub}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  inner: { position: 'absolute', overflow: 'hidden' },
  iconBg: { backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  locked: { backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: F.bodyBold, fontSize: 13, color: C.ink, textAlign: 'center' },
  sub: { fontFamily: F.body, fontSize: 11, color: C.muted, textAlign: 'center', lineHeight: 14 },
});
