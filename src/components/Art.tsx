import React, { useState } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';

import { artFor, F, type ArtPalette } from '@/theme';

/*
 * The Sanchari art system. Every trip and place is drawn, not photographed: flat, poster-like vector
 * scenes generated from a destination palette (src/theme.ts ART) and a seed, so two trips to the same
 * place never look identical. Scenes: hills, estate (coffee/tea rows), coast, ruins, forest, town.
 * Variant "type" sets the destination name large on its colour field instead of a scene.
 */

export type ArtVariant = 'scene' | 'type';

const W = 300, H = 400;

export const seedOf = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
};

// A ridge line from left to right, closed to the bottom of the canvas.
function ridge(base: number, amp: number, phase: number, sharp = 0.5, freq = 1) {
  let d = `M0,${H} L0,${base}`;
  for (let x = 0; x <= W; x += 6) {
    const a = Math.sin((x / 52) * freq + phase);
    const b = Math.sin((x / 21) * freq + phase * 1.7);
    const peak = sharp * (1 - Math.abs(Math.sin((x / 70) * freq + phase * 0.6)));
    const y = base - amp * (0.55 * a + 0.25 * b + peak);
    d += ` L${x},${y.toFixed(1)}`;
  }
  return d + ` L${W},${H} Z`;
}

function Hills({ p, s }: { p: ArtPalette; s: number }) {
  return (
    <G>
      <Circle cx={70 + s * 160} cy={120 + s * 30} r={34} fill={p.sun} />
      <Path d={ridge(210, 34, s * 6, 0.9)} fill={p.far} />
      <Rect x={0} y={205} width={W} height={18} fill={p.sun} opacity={0.35} />
      <Path d={ridge(262, 30, s * 9 + 2, 0.6)} fill={p.mid} />
      <Rect x={0} y={262} width={W} height={12} fill={p.sun} opacity={0.22} />
      <Path d={ridge(318, 26, s * 4 + 4, 0.3, 0.8)} fill={p.near} />
      <Path d={ridge(372, 14, s * 3 + 1, 0.1, 0.6)} fill={p.detail} />
    </G>
  );
}

function Estate({ p, s }: { p: ArtPalette; s: number }) {
  const rows = Array.from({ length: 9 }, (_, i) => i);
  return (
    <G>
      <Circle cx={220 - s * 120} cy={110} r={30} fill={p.sun} />
      <Path d={ridge(200, 28, s * 5, 0.7)} fill={p.far} />
      <Path d={ridge(250, 22, s * 7 + 1, 0.3, 0.7)} fill={p.mid} />
      <Path d={`M0,${H} L0,290 Q150,${250 - s * 20} ${W},300 L${W},${H} Z`} fill={p.near} />
      {rows.map((i) => (
        <Path key={i} d={`M-10,${300 + i * 12} Q150,${262 + i * 13 - s * 20} ${W + 10},${310 + i * 12}`} stroke={p.detail} strokeWidth={4.5} strokeDasharray="7 5" strokeLinecap="round" fill="none" opacity={0.55} />
      ))}
      {/* a shade tree */}
      <Line x1={60 + s * 160} y1={300} x2={60 + s * 160} y2={250} stroke={p.detail} strokeWidth={4} />
      <Circle cx={60 + s * 160} cy={240} r={22} fill={p.detail} />
      <Circle cx={48 + s * 160} cy={250} r={14} fill={p.detail} />
    </G>
  );
}

function Coast({ p, s }: { p: ArtPalette; s: number }) {
  const sx = 90 + s * 120;
  return (
    <G>
      <Circle cx={sx} cy={205} r={44} fill={p.sun} />
      <Rect x={0} y={222} width={W} height={H} fill={p.far} />
      <Rect x={0} y={258} width={W} height={H} fill={p.mid} />
      {[232, 242, 270, 284, 300].map((y, i) => (
        <Line key={y} x1={sx - 60 + i * 9} y1={y} x2={sx + 30 + i * 14} y2={y} stroke={p.sun} strokeWidth={2.5} strokeLinecap="round" opacity={0.7 - i * 0.1} />
      ))}
      <Path d={`M0,${H} L0,320 Q${120 + s * 60},300 ${W},350 L${W},${H} Z`} fill={p.near} />
      {/* headland */}
      <Path d={`M${W},222 L${W - 70 - s * 30},222 Q${W - 40},180 ${W},170 Z`} fill={p.detail} opacity={0.85} />
      {/* palm */}
      <G opacity={0.92}>
        <Path d={`M${40 + s * 30},${340} Q${48 + s * 30},${290} ${62 + s * 30},${252}`} stroke={p.detail} strokeWidth={5} fill="none" strokeLinecap="round" />
        {[-70, -25, 20, 60, 110].map((a) => {
          const r = (a * Math.PI) / 180, cx = 62 + s * 30, cy = 252;
          return <Path key={a} d={`M${cx},${cy} Q${cx + Math.cos(r) * 22},${cy + Math.sin(r) * 22 - 10} ${cx + Math.cos(r) * 40},${cy + Math.sin(r) * 40 + 6}`} stroke={p.detail} strokeWidth={4} fill="none" strokeLinecap="round" />;
        })}
      </G>
    </G>
  );
}

function Ruins({ p, s }: { p: ArtPalette; s: number }) {
  const gx = 150 + (s - 0.5) * 80;
  const tiers = [0, 1, 2, 3, 4, 5];
  return (
    <G>
      <Circle cx={gx + 70} cy={120} r={36} fill={p.sun} />
      <Path d={ridge(250, 16, s * 4, 0.2, 0.6)} fill={p.far} />
      {/* gopuram: stepped tower */}
      {tiers.map((i) => (
        <Rect key={i} x={gx - 34 + i * 5} y={250 - i * 18} width={68 - i * 10} height={19} fill={p.mid} />
      ))}
      <Rect x={gx - 4} y={128} width={8} height={16} fill={p.mid} />
      <Rect x={gx - 9} y={226} width={18} height={30} rx={9} fill={p.near} opacity={0.7} />
      {/* boulders */}
      <Ellipse cx={40} cy={300} rx={64} ry={46} fill={p.mid} />
      <Ellipse cx={95} cy={315} rx={40} ry={32} fill={p.near} />
      <Ellipse cx={250} cy={296} rx={70} ry={50} fill={p.near} />
      <Ellipse cx={210} cy={262} rx={26} ry={22} fill={p.mid} />
      <Path d={`M0,${H} L0,330 Q150,312 ${W},334 L${W},${H} Z`} fill={p.detail} />
    </G>
  );
}

function Forest({ p, s }: { p: ArtPalette; s: number }) {
  const fx = 120 + s * 70;
  const crown = (cx: number, cy: number, r: number, c: string, k: string) => (
    <G key={k}>
      <Circle cx={cx} cy={cy} r={r} fill={c} />
      <Circle cx={cx - r * 0.7} cy={cy + r * 0.35} r={r * 0.7} fill={c} />
      <Circle cx={cx + r * 0.7} cy={cy + r * 0.3} r={r * 0.75} fill={c} />
    </G>
  );
  return (
    <G>
      <Circle cx={230} cy={90} r={26} fill={p.sun} />
      <Path d={ridge(180, 30, s * 5, 0.8)} fill={p.far} />
      {/* waterfall */}
      <Rect x={fx} y={150} width={26} height={170} fill={p.sun} opacity={0.9} />
      {[0, 1, 2].map((i) => <Line key={i} x1={fx + 6 + i * 7} y1={160} x2={fx + 6 + i * 7} y2={310} stroke={p.far} strokeWidth={1.5} opacity={0.6} />)}
      {[0, 60, 120, 180, 240, 300].map((x, i) => crown(x + (s * 30), 250 + (i % 2) * 12, 30, p.mid, 'm' + i))}
      {[-20, 50, 120, 190, 260].map((x, i) => crown(x + (s * 20), 320 + (i % 2) * 10, 36, p.near, 'n' + i))}
      <Rect x={0} y={360} width={W} height={40} fill={p.detail} />
    </G>
  );
}

function Town({ p, s }: { p: ArtPalette; s: number }) {
  const cols = [p.far, p.mid, p.near, p.far, p.mid];
  return (
    <G>
      <Circle cx={60 + s * 180} cy={90} r={30} fill={p.sun} />
      {cols.map((c, i) => {
        const x = i * 64 - 10, h = 150 + ((i * 37 + s * 100) % 60);
        return (
          <G key={i}>
            <Rect x={x} y={320 - h} width={64} height={h} fill={c} />
            <Rect x={x} y={320 - h} width={64} height={8} fill={p.detail} opacity={0.18} />
            {[0, 1].map((r) => [0, 1].map((k) => (
              <Path key={`${r}${k}`} d={`M${x + 12 + k * 24},${320 - h + 40 + r * 52} l0,-12 a8,8 0 0 1 16,0 l0,12 z`} fill={p.detail} opacity={0.75} />
            )))}
          </G>
        );
      })}
      {/* bougainvillea */}
      <Circle cx={40 + s * 100} cy={180} r={14} fill="#C9577A" opacity={0.9} />
      <Circle cx={56 + s * 100} cy={190} r={10} fill="#C9577A" opacity={0.9} />
      <Rect x={0} y={320} width={W} height={20} fill={p.near} />
      <Rect x={0} y={340} width={W} height={60} fill={p.detail} />
      <Line x1={20} y1={360} x2={140} y2={360} stroke={p.sun} strokeWidth={2} opacity={0.6} />
      <Line x1={160} y1={374} x2={280} y2={374} stroke={p.sun} strokeWidth={2} opacity={0.5} />
    </G>
  );
}

const SCENES = { hills: Hills, estate: Estate, coast: Coast, ruins: Ruins, forest: Forest, town: Town };

export function Art({ dest, seed = 'x', variant = 'scene', style, children, label }: {
  dest: string; seed?: string; variant?: ArtVariant; style?: ViewStyle | ViewStyle[]; children?: React.ReactNode; label?: string;
}) {
  const p = artFor(dest);
  const s = seedOf(seed + dest);
  const SceneC = SCENES[p.scene];
  const [w, setW] = useState(0);
  // Fit the destination name on one line without breaking the word (web has no adjustsFontSizeToFit).
  const typeSize = w ? Math.max(14, Math.min(40, (w - 36) / (dest.length * 0.66))) : 0;
  return (
    <View onLayout={variant === 'type' ? (e) => setW(e.nativeEvent.layout.width) : undefined} style={[styles.wrap, { backgroundColor: p.field }, style]} accessibilityRole="image" accessibilityLabel={label ?? `Illustration of ${dest}`}>
      {variant === 'scene' ? (
        <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
          <Rect x={0} y={0} width={W} height={H} fill={p.field} />
          <SceneC p={p} s={s} />
        </Svg>
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.typeWrap]}>
          <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
            <Circle cx={230 - s * 60} cy={90} r={48} fill={p.sun} />
            <Path d={ridge(360, 18, s * 6, 0.4)} fill={p.mid} opacity={0.5} />
            <Path d={ridge(388, 10, s * 3, 0.2)} fill={p.near} opacity={0.6} />
          </Svg>
          {typeSize ? <Text style={[styles.typeName, { color: p.text, fontSize: typeSize, lineHeight: typeSize * 1.02, letterSpacing: -typeSize * 0.05 }]} numberOfLines={1}>{dest}</Text> : null}
          <Text style={[styles.typeRegion, { color: p.text }]} numberOfLines={1}>{p.region}</Text>
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden', position: 'relative' },
  typeWrap: { padding: 16, justifyContent: 'flex-end' },
  typeName: { fontFamily: F.display, fontSize: 34, lineHeight: 34, letterSpacing: -1.6 },
  typeRegion: { fontFamily: F.bodySemi, fontSize: 11.5, marginTop: 6, opacity: 0.85, marginBottom: 36 },
});
