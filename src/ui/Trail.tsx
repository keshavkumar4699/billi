import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, View, type StyleProp, type ViewStyle } from 'react-native';
import type { CatId } from '../cat/cats';
import { dot, paw, type Art } from '../cat/draw';
import type { Item } from '../cat/puppet';
import type { StickerName } from '../cat/stickers';
import { C, F } from '../theme';
import { Panel, Row, T } from './kit';
import { Picture } from './Stage';
import { Face, Sticker } from './Sticker';

const STEP = 14;
/** Prints behind her and small marks ahead of her, in one drawing. */
const Prints = memo(function Prints({ from, at, to, ink, faint, h }: { from: number; at: number; to: number; ink: string; faint: string; h: number }) {
  const art = useMemo<Art>(() => Array.from({ length: Math.max(0, Math.floor((to - from) / STEP) + 1) }, (_, i) => {
    const x = from + i * STEP, y = i % 2 ? 4 : -4;
    return x < at ? paw(x, y, 0.44, ink, 90) : dot(x, 0, 2.3, faint);
  }), [from, at, to, ink, faint]);
  return <View style={{ position: 'absolute', left: 0, top: 0 }}><Picture art={art} view={`0 ${-h / 2} ${Math.max(1, to + 20)} ${h}`} width={Math.max(1, to + 20)} height={h} /></View>;
});

/** How far along she is, as a walk: where she set out, the prints she has left, and what waits at the end. */
export function Trail({ share, start, end, cat, wear, ink = C.white, faint = 'rgba(255,254,248,0.5)', size = 36, style }: {
  share: number; start: StickerName; end: StickerName | 'unknown'; cat: CatId; wear?: Item[]; ink?: string; faint?: string; size?: number; style?: StyleProp<ViewStyle>;
}) {
  const [w, setW] = useState(0), r = size / 2, s = Math.max(0, Math.min(1, share)), near = size * 0.86, x = r + near + Math.max(0, w - 2 * (r + near)) * s, at = useRef(new Animated.Value(x)).current, first = useRef(true);
  useEffect(() => {
    if (!w) return;
    if (first.current) { first.current = false; at.setValue(x); } else Animated.spring(at, { toValue: x, useNativeDriver: true, speed: 9, bounciness: 7 }).start();
  }, [x, w, at]);
  return (
    <View onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))} style={[{ height: size, pointerEvents: 'none' }, style]}>
      {w > 0 && (
        <>
          <Prints from={r + size * 0.78} at={x - size * 0.5} to={w - r - size * 0.72} ink={ink} faint={faint} h={size} />
          <View style={{ position: 'absolute', left: 0 }}><Sticker name={start} size={size} tilt={-6} /></View>
          <View style={{ position: 'absolute', right: 0 }}>{end === 'unknown' ? <Unknown size={size} /> : <Sticker name={end} size={size} tilt={5} />}</View>
          <Animated.View style={{ position: 'absolute', left: -r, transform: [{ translateX: at }] }}><Face id={cat} wear={wear} size={size} /></Animated.View>
        </>
      )}
    </View>
  );
}
/** The end of a path nobody has walked yet. */
export const Unknown = ({ size }: { size: number }) => <View style={{ width: size, height: size, borderRadius: size * 0.32, borderWidth: 3, borderColor: C.white, backgroundColor: C.night, alignItems: 'center', justifyContent: 'center' }}><T c={C.white} maxFontSizeMultiplier={1} style={{ fontFamily: F.title, fontSize: size * 0.54, lineHeight: size * 0.68 }}>?</T></View>;

/** The darker panel under a scene: what she is doing, how much is left, and the walk itself. */
export function PathPanel({ left, right, children, bg, style, ...trail }: { left: string; right: string; children?: ReactNode; bg?: string; style?: StyleProp<ViewStyle> } & Parameters<typeof Trail>[0]) {
  return (
    <Panel bg={bg} style={[{ paddingHorizontal: 14, paddingTop: 12, paddingBottom: 12, gap: 8 }, style]}>
      <Row gap={8}><T k="small" c={C.white} numberOfLines={1} style={{ fontFamily: F.semi, flex: 1 }}>{left}</T><T k="small" c={C.white} style={{ fontFamily: F.semi }}>{right}</T></Row>
      <Trail {...trail} />
      {children}
    </Panel>
  );
}
