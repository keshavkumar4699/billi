import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path } from 'react-native-svg';
import { touch } from '../state/nav';
import { C, F } from '../theme';
import { Icon, type IconName } from './icons';

const KIND = {
  title: { fontFamily: F.bold, fontSize: 28, lineHeight: 33 }, head: { fontFamily: F.bold, fontSize: 20, lineHeight: 26 },
  lead: { fontFamily: F.semi, fontSize: 17, lineHeight: 23 }, body: { fontFamily: F.ui, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: F.ui, fontSize: 14.5, lineHeight: 20 }, tiny: { fontFamily: F.semi, fontSize: 13, lineHeight: 17 },
  read: { fontFamily: F.read, fontSize: 17, lineHeight: 26 },
} satisfies Record<string, TextStyle>;
export type Kind = keyof typeof KIND;

export function T({ k = 'body', c = C.ink, center, style, ...p }: TextProps & { k?: Kind; c?: string; center?: boolean }) {
  return <Text maxFontSizeMultiplier={1.35} {...p} style={[KIND[k], { color: c }, center && { textAlign: 'center' }, style]} />;
}

type BtnKind = 'main' | 'soft' | 'plain' | 'dark' | 'quiet';
const FACE: Record<BtnKind, [face: string, edge: string, text: string]> = {
  main: [C.mustard, '#C47F0C', C.ink], soft: [C.amber[2], '#E3B95F', C.ink], plain: [C.white, '#DCCDAA', C.ink], dark: [C.slate, '#3F474C', C.white], quiet: ['transparent', 'transparent', C.ink],
};
/** A slab of paper with a visible edge. It goes down when pressed. */
export function Btn({ label, onPress, kind = 'main', icon, small, disabled, style, color, hint }: {
  label: string; onPress: () => void; kind?: BtnKind; icon?: IconName; small?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>; color?: string; hint?: string;
}) {
  const [face, edge, ink] = FACE[kind], lift = kind === 'quiet' ? 0 : small ? 3 : 4, text = color ?? ink;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} aria-disabled={!!disabled} disabled={disabled} onPress={onPress} style={[{ opacity: disabled ? 0.45 : 1 }, style]}>
      {({ pressed }) => (
        <View style={{ borderRadius: small ? 15 : 18, backgroundColor: edge, paddingBottom: pressed ? 0 : lift, marginTop: pressed ? lift : 0 }}>
          <View style={[styles.btn, { backgroundColor: pressed && kind === 'quiet' ? 'rgba(31,29,23,0.07)' : face, minHeight: small ? 42 : 52, borderRadius: small ? 15 : 18, paddingHorizontal: small ? 15 : 20 }]}>
            {icon && <Icon name={icon} size={small ? 19 : 22} color={text} />}
            <T k={small ? 'small' : 'lead'} c={text} center style={{ fontFamily: F.bold, flexShrink: 1 }}>{label}</T>
          </View>
        </View>
      )}
    </Pressable>
  );
}

export function IconBtn({ name, label, onPress, on, color = C.ink, size = 24, bg, style, disabled }: { name: IconName; label: string; onPress: () => void; on?: string; color?: string; size?: number; bg?: string; style?: StyleProp<ViewStyle>; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} aria-selected={!!on} aria-disabled={!!disabled} onPress={onPress} disabled={disabled} hitSlop={4}
      style={({ pressed }) => [styles.icon, bg ? { backgroundColor: bg } : null, { opacity: disabled ? 0.35 : 1, transform: [{ scale: pressed ? 0.88 : 1 }] }, style]}>
      <Icon name={name} size={size} color={color} full={on} />
    </Pressable>
  );
}

export function Card({ children, edge = '#E3D5B4', bg = C.white, onPress, label, style, pad = 16 }: { children: ReactNode; edge?: string; bg?: string; onPress?: () => void; label?: string; style?: StyleProp<ViewStyle>; pad?: number }) {
  const inside = (pressed: boolean) => (
    <View style={{ borderRadius: 20, backgroundColor: edge, paddingBottom: pressed ? 1 : 3, marginTop: pressed ? 2 : 0 }}><View style={{ borderRadius: 20, backgroundColor: bg, padding: pad }}>{children}</View></View>
  );
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={style}>{({ pressed }) => inside(pressed)}</Pressable> : <View style={style}>{inside(false)}</View>;
}

export const Row = ({ children, style, gap = 10 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;

/** Chips and shelves scroll sideways. While a finger is on one, the tabs hold still. */
export function Side({ children, gap = 8, pad = 18, style }: { children: ReactNode; gap?: number; pad?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[{ flexGrow: 0 }, style]} contentContainerStyle={{ gap, paddingHorizontal: pad }} onTouchStart={() => { touch.sideways = true; }} onTouchEnd={() => { touch.sideways = false; }} onTouchCancel={() => { touch.sideways = false; }} onScrollEndDrag={() => { touch.sideways = false; }}>
      {children}
    </ScrollView>
  );
}

export function Chip({ label, on, onPress, icon, bg = C.white, onBg = C.ink }: { label: string; on?: boolean; onPress: () => void; icon?: IconName; bg?: string; onBg?: string }) {
  return (
    <Pressable accessibilityRole="button" aria-selected={!!on} accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.chip, { backgroundColor: on ? onBg : bg, opacity: pressed ? 0.75 : 1 }]}>
      {icon && <Icon name={icon} size={18} color={on ? C.white : C.ink} />}
      <T k="small" c={on ? C.white : C.ink} style={{ fontFamily: F.semi }}>{label}</T>
    </Pressable>
  );
}

export function Toggle({ on, onPress, label }: { on: boolean; onPress: () => void; label: string }) {
  const at = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => { Animated.timing(at, { toValue: on ? 1 : 0, duration: 140, useNativeDriver: true }).start(); }, [on, at]);
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} aria-checked={on} onPress={onPress} hitSlop={10} style={[styles.toggle, { backgroundColor: on ? C.mustard : '#CFC9B9' }]}>
      <Animated.View style={[styles.knob, { transform: [{ translateX: at.interpolate({ inputRange: [0, 1], outputRange: [0, 22] }) }] }]} />
    </Pressable>
  );
}

/** One line in a list of settings. */
export function Line({ icon, title, note, right, onPress, last }: { icon?: IconName; title: string; note?: string; right?: ReactNode; onPress?: () => void; last?: boolean }) {
  const body = (
    <Row gap={12} style={[styles.line, !last && styles.ruled]}>
      {icon && <Icon name={icon} size={22} color={C.slate} />}
      <View style={{ flex: 1 }}><T k="lead" style={{ fontSize: 16.5 }}>{title}</T>{note ? <T k="small" c="#6B655A">{note}</T> : null}</View>
      {right ?? (onPress ? <Icon name="next" size={18} color="#8D867A" /> : null)}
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

export function Hearts({ n, of = 5, size = 20 }: { n: number; of?: number; size?: number }) {
  return <Row gap={3}><View accessible accessibilityLabel={`Happiness: ${n} of ${of} hearts`} style={{ flexDirection: 'row', gap: 3 }}>{Array.from({ length: of }, (_, i) => <Icon key={i} name="heart" size={size} color={i < n ? '#C8402C' : '#CDBE9C'} full={i < n ? '#E2573C' : 'rgba(255,254,248,0.6)'} width={1.8} />)}</View></Row>;
}

export const Bar = ({ share, color = C.mustard, track = '#EFE2C2', h = 10 }: { share: number; color?: string; track?: string; h?: number }) => (
  <View style={{ height: h, borderRadius: h / 2, backgroundColor: track, overflow: 'hidden' }}><View style={{ width: `${Math.max(0, Math.min(1, share)) * 100}%`, height: h, borderRadius: h / 2, backgroundColor: color }} /></View>
);
export const Section = ({ title, note, right, c = C.ink }: { title: string; note?: string; right?: ReactNode; c?: string }) => (
  <Row style={{ marginTop: 22, marginBottom: 10, alignItems: 'flex-end' }}><View style={{ flex: 1 }}><T k="head" c={c}>{title}</T>{note ? <T k="small" c={c} style={{ opacity: 0.75 }}>{note}</T> : null}</View>{right}</Row>
);

const styles = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 8 },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 15, borderRadius: 20 },
  toggle: { width: 52, height: 30, borderRadius: 15, padding: 3 },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: C.white },
  line: { minHeight: 56, paddingVertical: 9 }, ruled: { borderBottomWidth: 1.5, borderBottomColor: '#F0E6CF' },
  field: { minHeight: 52, borderRadius: 16, borderWidth: 2.5, backgroundColor: C.white, paddingHorizontal: 16, paddingVertical: 10, fontFamily: F.ui, fontSize: 17, color: C.ink },
});
