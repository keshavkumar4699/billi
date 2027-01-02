import { memo, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { fill, poly, seeded, type Art } from '../cat/draw';
import { C, F } from '../theme';
import { T } from './kit';
import { Picture } from './Stage';

/** Strips of paper that fan out from one point, like a sun in an old picture book. */
export function raysArt(x: number, y: number, far: number, color: string, n = 11): Art {
  return Array.from({ length: n }, (_, i) => {
    const a = ((i * 2 + 0.24) * Math.PI) / n, b = a + Math.PI / n;
    return fill(poly([[x, y], [x + Math.cos(a) * far, y + Math.sin(a) * far], [x + Math.cos(b) * far, y + Math.sin(b) * far]]), color);
  });
}
export const Rays = memo(function Rays({ width, height, y, color, n }: { width: number; height: number; y: number; color: string; n?: number }) {
  const art = useMemo(() => raysArt(width / 2, y, Math.hypot(width, height), color, n), [width, height, y, color, n]);
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}><Picture art={art} view={`0 0 ${width} ${height}`} width={width} height={height} /></View>;
});

const BITS = [C.orange, C.amber[1], C.white, C.leaf, C.pale, C.collar];
/** Cut paper that falls once. Each scrap is a plain view, so a slow phone keeps up. */
export const Confetti = memo(function Confetti({ width, height, still, n = 30 }: { width: number; height: number; still?: boolean; n?: number }) {
  const at = useRef(new Animated.Value(0)).current;
  const bits = useMemo(() => { const r = seeded(7); return Array.from({ length: n }, (_, i) => ({ x: r() * width, drift: (r() - 0.5) * 90, from: r() * 0.34, turn: (r() - 0.5) * 900, w: 7 + r() * 6, h: 10 + r() * 9, round: i % 4 === 0, c: BITS[i % BITS.length] })); }, [width, n]);
  useEffect(() => { if (!still) Animated.timing(at, { toValue: 1, duration: 4200, delay: 260, easing: Easing.linear, useNativeDriver: true }).start(); }, [at, still]);
  if (still) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      {bits.map((b, i) => {
        const to = b.from + 0.64, move = (a: number, z: number) => at.interpolate({ inputRange: [b.from, to], outputRange: [a, z], extrapolate: 'clamp' });
        return <Animated.View key={i} style={{ position: 'absolute', left: b.x, top: -24, width: b.w, height: b.round ? b.w : b.h, borderRadius: b.round ? b.w : 1.5, backgroundColor: b.c, transform: [{ translateX: move(0, b.drift) }, { translateY: move(0, height + 50) }, { rotate: at.interpolate({ inputRange: [b.from, to], outputRange: ['0deg', `${b.turn}deg`], extrapolate: 'clamp' }) }] }} />;
      })}
    </View>
  );
});

/** A folded strip of paper with a few words on it. */
export const Ribbon = ({ children, bg = C.collar, fold = '#651F16', c = C.white, style }: { children: string; bg?: string; fold?: string; c?: string; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ alignSelf: 'center', marginHorizontal: 22 }, style]}>
    {(['left', 'right'] as const).map((side) => (
      <Svg key={side} width={30} height={34} viewBox="0 0 30 34" style={{ position: 'absolute', top: 7, [side]: -20, transform: [{ scaleX: side === 'left' ? 1 : -1 }] }}><Path d="M0 0L30 0L30 34L0 34L9 17Z" fill={bg} /><Path d="M20 28L30 28L30 34Z" fill={fold} /></Svg>
    ))}
    <View style={{ backgroundColor: bg, borderRadius: 3, height: 35, justifyContent: 'center', paddingHorizontal: 20 }}><T k="caps" c={c} center style={{ fontFamily: F.bold, fontSize: 13.5, lineHeight: 18 }} maxFontSizeMultiplier={1.1} numberOfLines={1}>{children}</T></View>
  </View>
);

/** A round window with a thick paper rim. */
export const Porthole = ({ size, children, edge = 'rgba(31,29,23,0.22)' }: { size: number; children: ReactNode; edge?: string }) => (
  <View style={{ width: size, height: size + 5 }}>
    <View style={{ position: 'absolute', top: 5, width: size, height: size, borderRadius: size / 2, backgroundColor: edge }} />
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: size - 16, height: size - 16, borderRadius: size / 2, overflow: 'hidden' }}>{children}</View></View>
  </View>
);
