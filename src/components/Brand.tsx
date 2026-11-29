import React, { useId } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { BRAND, F, SKY, SKY_STOPS } from '@/theme';

/**
 * The Sanchari mark: sunrise over two ridges of the Western Ghats, with a winding road (an "S")
 * that leads to the sun. Drawn on a 64-unit grid. Keep the same paths in scripts/make-web-assets.js.
 */
export const MARK = {
  far: 'M0 38 C10 33 18 35 26 31 C34 27 44 31 52 28 C57 26 61 27 64 28 V64 H0 Z',
  near: 'M0 47 C10 42 20 46 30 42 C40 38 50 42 64 39 V64 H0 Z',
  road: 'M18 64 C17 56 40 56 40 50 C40 45 28 46 30 40',
};

export function BrandMark({ size = 40, rounded = true }: { size?: number; rounded?: boolean }) {
  const id = 'sky' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityLabel="Sanchari logo">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          {SKY.map((c, i) => <Stop key={c} offset={SKY_STOPS[i]} stopColor={c} />)}
        </LinearGradient>
        <ClipPath id={id + 'c'}><Rect width={64} height={64} rx={rounded ? 18 : 0} /></ClipPath>
      </Defs>
      <G clipPath={`url(#${id}c)`}>
      <Rect width={64} height={64} fill={`url(#${id})`} />
      <Circle cx={12} cy={11} r={1.1} fill={BRAND.cream} opacity={0.8} />
      <Circle cx={21} cy={7} r={0.8} fill={BRAND.cream} opacity={0.6} />
      <Circle cx={8} cy={20} r={0.7} fill={BRAND.cream} opacity={0.5} />
      <Circle cx={42} cy={27} r={14} fill={BRAND.sun} opacity={0.22} />
      <Circle cx={42} cy={27} r={9} fill={BRAND.sun} />
      <Path d={MARK.far} fill={BRAND.ridge} />
      <Path d={MARK.near} fill={BRAND.ghat} />
      <Path d={MARK.road} stroke={BRAND.cream} strokeWidth={4.2} fill="none" strokeLinecap="round" />
      </G>
    </Svg>
  );
}

/** Mark plus "Sanchari" wordmark. `light` sets the word in cream for dark backgrounds. */
export function Wordmark({ size = 28, light = false, color }: { size?: number; light?: boolean; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.3 }} accessibilityRole="header" accessibilityLabel="Sanchari">
      <BrandMark size={size} />
      <Text style={{ fontFamily: F.display, fontSize: size * 0.74, letterSpacing: -size * 0.035, color: color ?? (light ? BRAND.cream : '#111110') }}>Sanchari</Text>
    </View>
  );
}
