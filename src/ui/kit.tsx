import { Children, createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type PressableProps, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path } from 'react-native-svg';
import type { StickerName } from '../cat/stickers';
import { touch } from '../state/nav';
import { C, F, R, WORLD, type World } from '../theme';
import { Icon, type IconName } from './icons';
import { Sticker } from './Sticker';

/** The place this part of the screen belongs to. It gives cards, panels and tiles their colours. */
const Here = createContext<World>(WORLD.reading);
export const Place = Here.Provider;
export const usePlace = () => useContext(Here);

/* ------------------------------------------------------------------ words */

const KIND = {
  /** A number or a line that fills the screen. */
  huge: { fontFamily: F.title, fontSize: 40, lineHeight: 46 },
  title: { fontFamily: F.title, fontSize: 27, lineHeight: 33 }, head: { fontFamily: F.title, fontSize: 21, lineHeight: 27 },
  lead: { fontFamily: F.bold, fontSize: 17, lineHeight: 22 }, body: { fontFamily: F.light, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: F.light, fontSize: 14.5, lineHeight: 20 }, tiny: { fontFamily: F.ui, fontSize: 12.5, lineHeight: 16 },
  /** A label in letter-spaced capitals, such as CARD NUMBER. */
  caps: { fontFamily: F.semi, fontSize: 12, lineHeight: 16, letterSpacing: 1.1, textTransform: 'uppercase' },
  read: { fontFamily: F.read, fontSize: 17, lineHeight: 26 },
} satisfies Record<string, TextStyle>;
export type Kind = keyof typeof KIND;

export function T({ k = 'body', c = C.ink, center, style, ...p }: TextProps & { k?: Kind; c?: string; center?: boolean }) {
  return <Text maxFontSizeMultiplier={1.35} {...p} style={[KIND[k], { color: c }, center && { textAlign: 'center' }, style]} />;
}

/* ---------------------------------------------------------------- buttons */

type Reach = number | { top?: number; bottom?: number; left?: number; right?: number };
/**
 * A button with room around it where a finger also counts, so that a small one is still 44 points high.
 * Browsers don't know hitSlop. There, the room is a part of the button that nobody sees.
 */
export function Tap({ reach = 0, children, ...p }: Omit<PressableProps, 'hitSlop'> & { reach?: Reach }) {
  const { top = 0, bottom = 0, left = 0, right = 0 } = typeof reach === 'number' ? { top: reach, bottom: reach, left: reach, right: reach } : reach;
  const room = Platform.OS === 'web' && top + bottom + left + right > 0 ? <View style={{ position: 'absolute', zIndex: -1, top: -top, bottom: -bottom, left: -left, right: -right }} /> : null;
  return <Pressable {...p} hitSlop={{ top, bottom, left, right }}>{(s) => <>{room}{typeof children === 'function' ? children(s) : children}</>}</Pressable>;
}

type BtnKind = 'main' | 'soft' | 'plain' | 'dark' | 'quiet';
const FACE: Record<BtnKind, [face: string, edge: string, text: string]> = {
  main: [C.mustard, '#C47F0C', C.ink], soft: [C.amber[2], '#DDB25A', C.ink], plain: [C.white, '#D9CBA9', C.ink], dark: [C.slate, '#3F474C', C.white], quiet: ['transparent', 'transparent', C.ink],
};
/** A slab of paper with a thick edge. It goes down when pressed. */
export function Btn({ label, onPress, kind = 'main', icon, sticker, small, disabled, style, color, hint }: {
  label: string; onPress: () => void; kind?: BtnKind; icon?: IconName; sticker?: StickerName; small?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>; color?: string; hint?: string;
}) {
  const [face, edge, ink] = FACE[kind], lift = kind === 'quiet' ? 0 : small ? 3 : R.lift, text = color ?? ink, round = small ? 12 : R.btn;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} aria-disabled={!!disabled} disabled={disabled} onPress={onPress} style={[{ opacity: disabled ? 0.45 : 1 }, style]}>
      {({ pressed }) => (
        <View style={{ borderRadius: round, backgroundColor: edge, paddingBottom: pressed ? 0 : lift, marginTop: pressed ? lift : 0 }}>
          <View style={[styles.btn, { backgroundColor: pressed && kind === 'quiet' ? 'rgba(31,29,23,0.07)' : face, minHeight: small ? 44 - lift : 50, borderRadius: round, paddingHorizontal: small ? 14 : 20 }]}>
            {sticker && <Sticker name={sticker} size={small ? 24 : 28} edge={5} />}
            {icon && <Icon name={icon} size={small ? 18 : 21} color={text} width={2.6} />}
            <T k={small ? 'small' : 'lead'} c={text} center style={{ fontFamily: F.bold, flexShrink: 1 }}>{label}</T>
          </View>
        </View>
      )}
    </Pressable>
  );
}

/** A small mark on a round or square piece of paper: close, back, sort. */
export function IconBtn({ name, label, onPress, on, color = C.ink, size = 22, bg, style, disabled }: { name: IconName; label: string; onPress: () => void; on?: string; color?: string; size?: number; bg?: string; style?: StyleProp<ViewStyle>; disabled?: boolean }) {
  return (
    <Tap accessibilityRole="button" accessibilityLabel={label} aria-selected={!!on} aria-disabled={!!disabled} onPress={onPress} disabled={disabled} reach={4}
      style={({ pressed }) => [styles.icon, bg ? { backgroundColor: bg } : null, { opacity: disabled ? 0.35 : 1, transform: [{ scale: pressed ? 0.88 : 1 }] }, style]}>
      <Icon name={name} size={size} color={color} full={on} width={2.6} />
    </Tap>
  );
}

/** A sign that can be tapped. Words under it only where a picture can't say enough. */
export function StickerBtn({ name, label, words, over, onPress, size = 42, tilt = 0, badge, faint, style, c = C.ink, onLongPress }: { name: StickerName; label: string; words?: string; /** The sign lies over a picture, so its words need a dark ground. */ over?: boolean; onPress: () => void; size?: number; tilt?: number; badge?: boolean | number; faint?: boolean; style?: StyleProp<ViewStyle>; c?: string; onLongPress?: () => void }) {
  const wide = Math.max(44, size);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} onLongPress={onLongPress} style={({ pressed }) => [{ minWidth: wide, minHeight: wide, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.9 : 1 }] }, style]}>
      <View><Sticker name={name} size={size} tilt={tilt} faint={faint} />{badge ? <Badge n={badge === true ? undefined : badge} /> : null}</View>
      {words && <View style={over ? styles.over : undefined}><T k="tiny" c={over ? C.white : c} center style={{ fontFamily: F.semi }} maxFontSizeMultiplier={1.15}>{words}</T></View>}
    </Pressable>
  );
}

/** A red mark on a corner: something is waiting. */
export const Badge = ({ n, style }: { n?: number; style?: StyleProp<ViewStyle> }) => (
  <View pointerEvents="none" style={[styles.badge, n === undefined ? { width: 13, height: 13 } : { minWidth: 19, height: 19, paddingHorizontal: 4 }, style]}>{n === undefined ? null : <T k="tiny" c={C.white} style={{ fontFamily: F.bold, fontSize: 11, lineHeight: 14 }} maxFontSizeMultiplier={1}>{n}</T>}</View>
);

/** The square, raised button at the end of a card. Grey until the thing is done. */
export function CheckBtn({ done, label, onPress, icon }: { done?: boolean; label: string; onPress?: () => void; icon?: IconName }) {
  const face = done ? C.done : '#EFECE3', edge = done ? '#446A2A' : '#CFC9B8';
  return (
    <Tap accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={label} aria-checked={onPress ? undefined : !!done} disabled={!onPress} onPress={onPress} reach={6}>
      {({ pressed }) => <View style={{ borderRadius: 12, backgroundColor: edge, paddingBottom: pressed ? 0 : 3, marginTop: pressed ? 3 : 0 }}><View style={{ width: 48, height: 38, borderRadius: 12, backgroundColor: face, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon ?? 'check'} size={22} width={3.4} color={done ? C.white : C.done} /></View></View>}
    </Tap>
  );
}

/* ------------------------------------------------------------------ paper */

/** White paper with a thin darker edge below it. */
export function Card({ children, edge, bg = C.white, onPress, label, style, pad = 14, round = R.card }: { children: ReactNode; edge?: string; bg?: string; onPress?: () => void; label?: string; style?: StyleProp<ViewStyle>; pad?: number; round?: number }) {
  const place = usePlace();
  const inside = (pressed: boolean) => (
    <View style={{ borderRadius: round, backgroundColor: edge ?? place.edge, paddingBottom: pressed ? 1 : 3, marginTop: pressed ? 2 : 0 }}><View style={{ borderRadius: round, backgroundColor: bg, padding: pad }}>{children}</View></View>
  );
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={style}>{({ pressed }) => inside(pressed)}</Pressable> : <View style={style}>{inside(false)}</View>;
}

/** A darker piece of the page, for how far along she is. White words sit on it. */
export const Panel = ({ children, style, bg }: { children: ReactNode; style?: StyleProp<ViewStyle>; bg?: string }) => {
  const place = usePlace();
  return <View style={[{ borderRadius: 22, backgroundColor: bg ?? place.panel, padding: 14 }, style]}>{children}</View>;
};

/** One thing on a card: a sign, what it is, and what can be done about it. */
export function Item({ sticker, art, title, note, right, onPress, label, tint, style }: { sticker?: StickerName; art?: ReactNode; title: string; note?: string; right?: ReactNode; onPress?: () => void; label?: string; tint?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Card onPress={onPress} label={label ?? (note ? `${title}. ${note}` : title)} pad={11} style={style}>
      <Row gap={12} style={{ minHeight: 48 }}>
        <View style={{ width: 50, height: 50, borderRadius: 17, backgroundColor: tint ?? '#F6EAD0', alignItems: 'center', justifyContent: 'center' }}>{art ?? (sticker ? <Sticker name={sticker} size={40} /> : null)}</View>
        <View style={{ flex: 1 }}><T k="lead">{title}</T>{note ? <T k="small" c={C.soft}>{note}</T> : null}</View>
        {right ?? (onPress ? <Chevron /> : null)}
      </Row>
    </Card>
  );
}
/** A round arrow: there is more behind this. */
export const Chevron = ({ bg = '#B3A78D', size = 24 }: { bg?: string; size?: number }) => <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}><Icon name="next" size={size * 0.62} color={C.white} width={3.4} /></View>;

/** A square in the page's own colour, for one thing she owns or may own. */
export function Tile({ children, size, on, label, name, onPress, dark, bg }: { children?: ReactNode; size: number; on?: boolean; label: string; name?: string; onPress?: () => void; dark?: boolean; bg?: string }) {
  const place = usePlace(), known = Children.toArray(children).length > 0;
  return (
    <Pressable accessibilityRole={onPress ? 'button' : 'image'} accessibilityLabel={label} aria-selected={onPress ? !!on : undefined} disabled={!onPress} onPress={onPress} style={({ pressed }) => ({ width: size, transform: [{ scale: pressed ? 0.95 : 1 }] })}>
      <View style={{ width: size, height: size, borderRadius: R.tile, backgroundColor: bg ?? place.tile, alignItems: 'center', justifyContent: 'center', opacity: dark ? 0.62 : 1 }}>
        {known ? children : <T k="huge" c={place.glyph} style={{ opacity: 0.5 }} maxFontSizeMultiplier={1}>?</T>}
        {on && <Tick />}
      </View>
      {name && <T k="tiny" c={place.text} center numberOfLines={2} style={{ marginTop: 5, fontFamily: F.semi }} maxFontSizeMultiplier={1.15}>{name}</T>}
    </Pressable>
  );
}

/** An orange tick on a corner: this is the one. */
export const Tick = ({ style }: { style?: StyleProp<ViewStyle> }) => <View pointerEvents="none" style={[styles.tick, style]}><Icon name="check" size={13} color={C.white} width={4} /></View>;

/** One choice out of a few, on a long card. */
export function Pill({ sticker, art, title, note, right, on, onPress, label, style }: { sticker?: StickerName; art?: ReactNode; title: string; note?: string; right?: ReactNode; on?: boolean; onPress: () => void; label?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable accessibilityRole="radio" aria-checked={!!on} accessibilityLabel={label ?? (note ? `${title}. ${note}` : title)} onPress={onPress} style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.98 : 1 }] }, style]}>
      <Row gap={12} style={{ minHeight: 64, borderRadius: R.card, borderWidth: 3, borderColor: on ? C.orange : '#EADFC4', backgroundColor: on ? '#FFF3DC' : C.white, paddingHorizontal: 13, paddingVertical: 8 }}>
        {art ?? (sticker ? <Sticker name={sticker} size={42} /> : null)}
        <View style={{ flex: 1 }}><T k="lead">{title}</T>{note ? <T k="small" c={C.soft}>{note}</T> : null}</View>
        {right}
      </Row>
      {on && <Tick />}
    </Pressable>
  );
}

/** A board hung from the wall by five straps, with a collection on it. */
export function Board({ title, note, children, count, onPress, label, bg = '#FFF6E9', strap = C.wood, style, right }: { title: string; note?: string; children: ReactNode; count?: string; onPress?: () => void; label?: string; bg?: string; strap?: string; style?: StyleProp<ViewStyle>; right?: ReactNode }) {
  const place = usePlace();
  const face = (
    <View style={{ paddingTop: 13 }}>
      <View style={{ borderRadius: 24, backgroundColor: count ? strap : place.edge, paddingBottom: count ? 0 : 5 }}>
        <View style={{ borderRadius: 24, backgroundColor: bg, padding: 16, paddingTop: 22, gap: 12 }}>
          <Row><View style={{ flex: 1 }}><T k="head" accessibilityRole="header" c="#6A4321">{title}</T>{note ? <T k="small" c="#80603F">{note}</T> : null}</View>{right}</Row>
          {children}
        </View>
        {count && <Row gap={8} style={{ height: 36, justifyContent: 'center' }}><T k="small" c={C.white} style={{ fontFamily: F.bold }}>{count}</T>{onPress && <Chevron size={20} bg={C.white} />}</Row>}
      </View>
      <View pointerEvents="none" style={styles.straps}>{[0, 1, 2, 3, 4].map((i) => <View key={i} style={{ width: 12, height: 26, borderRadius: 4, backgroundColor: strap, borderBottomWidth: 2, borderBottomColor: 'rgba(31,29,23,0.18)' }} />)}</View>
    </View>
  );
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={label ?? `${title}${count ? `, ${count}` : ''}`} onPress={onPress} style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.985 : 1 }] }, style]}>{face}</Pressable> : <View style={style}>{face}</View>;
}

/** A cloth name plate with a stitched edge. */
export const Plate = ({ children, bg = C.amber[1], stitch = '#B77A12', tilt = -1.6, style }: { children: ReactNode; bg?: string; stitch?: string; tilt?: number; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ alignSelf: 'center', backgroundColor: bg, padding: 5, borderRadius: 4, transform: [{ rotate: `${tilt}deg` }] }, style]}><View style={{ borderWidth: 1.6, borderStyle: 'dashed', borderColor: stitch, borderRadius: 3, paddingHorizontal: 18, paddingVertical: 5 }}>{typeof children === 'string' ? <T k="head" c="#5F3D06" center>{children}</T> : children}</View></View>
);

/** What she says, with a little corner pointing at her. */
export const Bubble = ({ children, style, point = 'down' }: { children: ReactNode; style?: StyleProp<ViewStyle>; point?: 'down' | 'left' }) => (
  <View style={[{ alignSelf: 'center', paddingBottom: point === 'down' ? 9 : 0, paddingLeft: point === 'left' ? 9 : 0 }, style]}>
    <View style={{ backgroundColor: C.white, borderRadius: 16, paddingHorizontal: 15, paddingVertical: 9 }}>{typeof children === 'string' ? <T k="small" center style={{ fontFamily: F.semi }}>{children}</T> : children}</View>
    {point === 'down' ? <Svg width={20} height={11} viewBox="0 0 20 11" style={{ position: 'absolute', bottom: 0, alignSelf: 'center' }}><Path d="M1 0L19 0Q13 4 9 11Q8 4 1 0Z" fill={C.white} /></Svg>
      : <Svg width={11} height={20} viewBox="0 0 11 20" style={{ position: 'absolute', left: 0, top: 16 }}><Path d="M11 1L11 19Q7 12 0 9Q7 8 11 1Z" fill={C.white} /></Svg>}
  </View>
);

/** Where one colour of ground meets the next: a hill, a slope, or a line cut by hand. */
export function Edge({ width, to, h = 22, kind = 'slope', from, style }: { width: number; to: string; h?: number; kind?: 'slope' | 'hill' | 'cut'; from?: string; style?: StyleProp<ViewStyle> }) {
  const d = kind === 'hill' ? `M0 ${h * 0.82}Q${width * 0.28} ${-h * 0.16} ${width * 0.62} ${h * 0.24}T${width} ${h * 0.5}L${width} ${h + 1}L0 ${h + 1}Z`
    : kind === 'slope' ? `M0 ${h * 0.2}Q${width * 0.4} ${h * 0.2} ${width * 0.66} ${h * 0.52}T${width} ${h * 0.72}L${width} ${h + 1}L0 ${h + 1}Z`
      : `M0 ${h * 0.5}${Array.from({ length: 9 }, (_, i) => `L${(((i + 1) * width) / 9).toFixed(1)} ${(h * [0.34, 0.6, 0.42, 0.28, 0.56, 0.4, 0.62, 0.36, 0.5][i]).toFixed(1)}`).join('')}L${width} ${h + 1}L0 ${h + 1}Z`;
  return <Svg width={width} height={h} viewBox={`0 0 ${width} ${h}`} style={[{ backgroundColor: from, pointerEvents: 'none' }, style]}><Path d={d} fill={to} /></Svg>;
}

/* ------------------------------------------------------------------- rows */

export const Row = ({ children, style, gap = 10 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;

/** Chips and shelves scroll sideways. While a finger is on one, the tabs hold still. */
export function Side({ children, gap = 8, pad = 16, style }: { children: ReactNode; gap?: number; pad?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[{ flexGrow: 0 }, style]} contentContainerStyle={{ gap, paddingHorizontal: pad }} onTouchStart={() => { touch.sideways = true; }} onTouchEnd={() => { touch.sideways = false; }} onTouchCancel={() => { touch.sideways = false; }} onScrollEndDrag={() => { touch.sideways = false; }}>
      {children}
    </ScrollView>
  );
}

export function Chip({ label, on, onPress, icon, bg, onBg = C.ink }: { label: string; on?: boolean; onPress: () => void; icon?: IconName; bg?: string; onBg?: string }) {
  const place = usePlace();
  return (
    <Tap accessibilityRole="button" aria-selected={!!on} accessibilityLabel={label} onPress={onPress} reach={{ top: 4, bottom: 4 }} style={({ pressed }) => [styles.chip, { backgroundColor: on ? onBg : bg ?? place.chip, opacity: pressed ? 0.75 : 1 }]}>
      {icon && <Icon name={icon} size={17} color={on ? C.white : C.ink} width={2.5} />}
      <T k="small" c={on ? C.white : C.ink} style={{ fontFamily: F.semi }}>{label}</T>
    </Tap>
  );
}

/** A strip of kinds. The open one sits on white paper. */
export function Strip<K extends string>({ items, at, onPick, bg, style }: { items: { id: K; sticker?: StickerName; icon?: IconName; /** A small drawing in the page's own colour. */ glyph?: ReactNode; label: string; words?: boolean }[]; at: K; onPick: (k: K) => void; bg?: string; style?: StyleProp<ViewStyle> }) {
  const place = usePlace(), named = items.every((i) => i.words);
  const all = items.map((i) => (
    <Pressable key={i.id} accessibilityRole="tab" accessibilityLabel={i.label} aria-selected={at === i.id} onPress={() => onPick(i.id)} style={[{ height: 46, minWidth: 50, paddingHorizontal: 10, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 7, backgroundColor: at === i.id ? C.white : 'transparent' }, named && { flexGrow: 1, paddingHorizontal: 8 }]}>
      {i.sticker && <Sticker name={i.sticker} size={named ? 28 : 34} />}
      {i.glyph}
      {i.icon && <Icon name={i.icon} size={23} color={at === i.id ? C.ink : place.glyph} width={2.6} />}
      {i.words && <T k="small" numberOfLines={1} style={{ fontFamily: F.semi }} maxFontSizeMultiplier={1.1}>{i.label}</T>}
    </Pressable>
  ));
  return <View accessibilityRole="tablist" style={[{ backgroundColor: bg ?? place.bar, paddingVertical: 6 }, style]}>{named ? <Row gap={4} style={{ paddingHorizontal: 8 }}>{all}</Row> : <Side gap={4} pad={10}>{all}</Side>}</View>;
}

export function Toggle({ on, onPress, label }: { on: boolean; onPress: () => void; label: string }) {
  const at = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => { Animated.timing(at, { toValue: on ? 1 : 0, duration: 140, useNativeDriver: true }).start(); }, [on, at]);
  return (
    <Tap accessibilityRole="switch" accessibilityLabel={label} aria-checked={on} onPress={onPress} reach={9} style={[styles.toggle, { backgroundColor: on ? C.done : '#CFC9B9' }]}>
      <Animated.View style={[styles.knob, { transform: [{ translateX: at.interpolate({ inputRange: [0, 1], outputRange: [0, 22] }) }] }]} />
    </Tap>
  );
}

/** One line in a list of settings. */
export function Line({ icon, sticker, art, title, note, right, onPress, last }: { icon?: IconName; sticker?: StickerName; art?: ReactNode; title: string; note?: string; right?: ReactNode; onPress?: () => void; last?: boolean }) {
  const body = (
    <Row gap={12} style={[styles.line, !last && styles.ruled]}>
      {art ? <View style={{ width: 36, alignItems: 'center' }}>{art}</View> : sticker ? <Sticker name={sticker} size={36} /> : icon ? <View style={{ width: 36, alignItems: 'center' }}><Icon name={icon} size={23} color={C.slate} width={2.4} /></View> : null}
      <View style={{ flex: 1 }}><T k="lead" style={{ fontFamily: F.semi, fontSize: 16.5 }}>{title}</T>{note ? <T k="small" c={C.soft}>{note}</T> : null}</View>
      {right ?? (onPress ? <Chevron bg="#CDBE9C" size={22} /> : null)}
    </Row>
  );
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={note ? `${title}, ${note}` : title} onPress={onPress}>{body}</Pressable> : body;
}

export function Field(p: TextInputProps & { label: string }) {
  const [on, setOn] = useState(false);
  return (
    <TextInput accessibilityLabel={p.label} placeholderTextColor="#8D867A" cursorColor={C.orange} selectionColor={Platform.OS === 'android' ? C.amber[1] : C.orange} selectionHandleColor={C.orange} maxFontSizeMultiplier={1.3} {...p} onFocus={(e) => { setOn(true); p.onFocus?.(e); }} onBlur={(e) => { setOn(false); p.onBlur?.(e); }}
      style={[styles.field, { borderColor: on ? C.mustard : '#DCCDAA' }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object), p.style]} />
  );
}

/* ---------------------------------------------------------------- amounts */

/** Her belly. It fills like a glass as the day's beats are read. */
export function Belly({ share, size = 44, children }: { share: number; size?: number; children?: ReactNode }) {
  const at = useRef(new Animated.Value(share)).current, [shown, setShown] = useState(share);
  useEffect(() => {
    const id = at.addListener(({ value }) => setShown(value));
    Animated.timing(at, { toValue: share, duration: 420, useNativeDriver: false }).start();
    return () => at.removeListener(id);
  }, [share, at]);
  const r = 20, y = 24 + r - Math.max(0, Math.min(1, shown)) * r * 2, full = share >= 1;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 48 48" style={StyleSheet.absoluteFill}>
        <Defs><ClipPath id={`belly${size}`}><Circle cx={24} cy={24} r={r} /></ClipPath></Defs>
        <Circle cx={24} cy={24} r={23.4} fill={full ? C.amber[2] : '#EFE2C2'} /><Circle cx={24} cy={24} r={r} fill={full ? C.amber[1] : C.white} />
        <G clipPath={`url(#belly${size})`}>{shown > 0.01 && <Path d={`M2 ${y}Q13 ${y - 2.6} 24 ${y}T46 ${y}L46 48L2 48Z`} fill={full ? C.amber[0] : C.amber[1]} />}</G>
      </Svg>
      {children}
    </View>
  );
}

export function Hearts({ n, of = 5, size = 22 }: { n: number; of?: number; size?: number }) {
  return <View accessible accessibilityLabel={`Happiness: ${n} of ${of} hearts`} style={{ flexDirection: 'row', gap: 1 }}>{Array.from({ length: of }, (_, i) => <Sticker key={i} name={i < n ? 'heart' : 'heartOff'} size={size} edge={8} />)}</View>;
}

export const Bar = ({ share, color = C.orange, track = '#EFE2C2', h = 10 }: { share: number; color?: string; track?: string; h?: number }) => (
  <View style={{ height: h, borderRadius: h / 2, backgroundColor: track, overflow: 'hidden' }}><View style={{ width: `${Math.max(0, Math.min(1, share)) * 100}%`, height: h, borderRadius: h / 2, backgroundColor: color }} /></View>
);
/** A thick bar with its number written on it. */
export function Progress({ share, text, h = 24, color = C.orange, label }: { share: number; text: string; h?: number; color?: string; label?: string }) {
  const s = Math.max(0, Math.min(1, share));
  return (
    <View accessible accessibilityLabel={label ?? text} style={{ height: h, borderRadius: h / 2, backgroundColor: C.white, padding: 3, justifyContent: 'center' }}>
      <View style={{ width: `${Math.max(s, 0.07) * 100}%`, height: h - 6, borderRadius: h / 2, backgroundColor: color, overflow: 'hidden' }}><View style={{ position: 'absolute', left: 8, right: 8, top: 3, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,254,248,0.45)' }} /></View>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}><T k="tiny" c="#5A3307" style={{ fontFamily: F.bold, fontSize: 13 }} maxFontSizeMultiplier={1.1}>{text}</T></View>
    </View>
  );
}

export const Section = ({ title, note, right, c }: { title: string; note?: string; right?: ReactNode; c?: string }) => {
  const place = usePlace();
  return <Row style={{ marginTop: 22, marginBottom: 10, alignItems: 'flex-end' }}><View style={{ flex: 1 }}><T k="head" accessibilityRole="header" c={c ?? place.text}>{title}</T>{note ? <T k="small" c={c ?? place.soft}>{note}</T> : null}</View>{right}</Row>;
};

const styles = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 8 },
  icon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -2, right: -4, borderRadius: 10, backgroundColor: C.alert, borderWidth: 2, borderColor: C.white, alignItems: 'center', justifyContent: 'center' },
  tick: { position: 'absolute', top: -5, right: -5, width: 24, height: 24, borderRadius: 12, backgroundColor: C.orange, borderWidth: 2.5, borderColor: C.white, alignItems: 'center', justifyContent: 'center' },
  over: { backgroundColor: 'rgba(31,29,23,0.62)', borderRadius: 9, paddingHorizontal: 8, paddingVertical: 1.5, marginTop: -3 },
  straps: { position: 'absolute', left: 0, right: 0, top: 0, flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: '9%' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 38, paddingHorizontal: 14, borderRadius: 19 },
  toggle: { width: 52, height: 30, borderRadius: 15, padding: 3 },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: C.white },
  line: { minHeight: 58, paddingVertical: 9 }, ruled: { borderBottomWidth: 1.5, borderBottomColor: '#F3EAD5' },
  field: { minHeight: 50, borderRadius: R.btn, borderWidth: 2.5, backgroundColor: C.white, paddingHorizontal: 16, paddingVertical: 10, fontFamily: F.ui, fontSize: 17, color: C.ink },
});
