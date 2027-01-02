import { useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, Easing, PanResponder, Platform, Pressable, StyleSheet, View } from 'react-native';
import type { StickerName } from '../cat/stickers';
import { TABS, touch, useNav } from '../state/nav';
import { finger, quicker, sideways, useClaim } from './finger';
import { useBox } from './frame';
import { Badge, Edge } from './kit';
import { Face, Sticker } from './Sticker';
import { useBilli } from '../state/store';

export const BAR = 64;
/** A change of tabs takes this long, by a tap or by a slide. */
export const TAB_MS = 400;
const slide = (x: Animated.Value, toValue: number) => Animated.timing(x, { toValue, duration: TAB_MS, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
/** Her own face is the third. */
const ICONS: [StickerName | null, string][] = [['read', 'Reading'], ['bag', 'Inventory'], [null, 'Your cat'], ['map', 'Memory'], ['card', 'Profile']];

/** Five places side by side. Slide left or right, or tap an icon. */
export function Pager({ pages, alerts }: { pages: ((active: boolean) => ReactNode)[]; alerts: boolean[] }) {
  const { width, height, bottom, side } = useBox(), tab = useNav((s) => s.tab), over = useNav((s) => !!s.over), covered = useNav((s) => !!s.over || s.moment || s.guide);
  const x = useRef(new Animated.Value(-tab * width)).current, size = useRef(width), host = useRef<ComponentRef<typeof View>>(null);
  const [ready, setReady] = useState(1);
  size.current = width;

  // The tab being read comes first. The others are drawn one by one behind it.
  useEffect(() => {
    if (ready >= TABS.length) return;
    const t = setTimeout(() => setReady(ready + 1), 220);
    return () => clearTimeout(t);
  }, [ready]);
  useEffect(() => slide(x, -tab * width), [tab, width, x]);

  const pan = useMemo(() => {
    const settle = (dx: number, vx: number) => {
      const from = useNav.getState().tab, w = size.current;
      const to = dx < -w * 0.24 || vx < -0.45 ? from + 1 : dx > w * 0.24 || vx > 0.45 ? from - 1 : from;
      const next = Math.max(0, Math.min(TABS.length - 1, to));
      if (next !== from) useNav.setState({ tab: next });
      else slide(x, -from * w);
    };
    const f = finger();
    return PanResponder.create({
      onStartShouldSetPanResponderCapture: (e) => { touch.moved = false; return f.down(e); },
      onMoveShouldSetPanResponder: (_, g) => !touch.sideways && sideways(g.dx, g.dy, 14),
      onPanResponderGrant: () => { touch.moved = true; x.stopAnimation(); },
      onPanResponderMove: (_, g) => {
        const at = useNav.getState().tab, end = (at === 0 && g.dx > 0) || (at === TABS.length - 1 && g.dx < 0);
        x.setValue(-at * size.current + g.dx * (end ? 0.25 : 1));
      },
      onPanResponderRelease: (e, g) => { const u = f.up(e); settle(u.dx, quicker(g.vx, u.vx)); },
      onPanResponderTerminate: (_, g) => settle(g.dx, 0),
    });
  }, [x]);

  useClaim(host);
  // A browser sends a click after a drag or a long press. That click isn't a tap, wherever it lands by then.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = host.current as unknown as HTMLElement;
    const stop = (e: Event) => { if (touch.moved) { e.stopPropagation(); e.preventDefault(); touch.moved = false; } };
    // Focus can push a row sideways, even one that isn't meant to scroll.
    const straight = () => { if (el.scrollLeft) el.scrollLeft = 0; };
    const fresh = () => { touch.moved = false; };
    window.addEventListener('pointerdown', fresh, true); window.addEventListener('click', stop, true); el.addEventListener('scroll', straight);
    return () => { window.removeEventListener('pointerdown', fresh, true); window.removeEventListener('click', stop, true); el.removeEventListener('scroll', straight); };
  }, []);
  // Keys must not reach the pages beside this one, or any page under an open screen.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = host.current as unknown as HTMLElement;
    el.inert = covered;
    [...el.children[0].children].forEach((page, i) => { (page as HTMLElement).inert = i !== tab; });
  }, [tab, covered]);

  const step = (width - side * 2) / TABS.length, mark = Math.min(62, step - 8), cat = useBilli((s) => s.cat.id);
  return (
    <View ref={host} style={[{ width, height, overflow: 'hidden' }, Platform.OS === 'web' && ({ touchAction: 'pan-y', overflow: 'clip' } as object)]} {...pan.panHandlers} aria-hidden={covered}>
      <Animated.View style={{ flexDirection: 'row', width: width * TABS.length, height, transform: [{ translateX: x }] }}>
        {pages.map((page, i) => (
          <View key={TABS[i]} style={{ width, height, overflow: 'hidden' }} aria-hidden={i !== tab} importantForAccessibility={i === tab ? 'auto' : 'no-hide-descendants'} accessibilityElementsHidden={i !== tab}>
            {i < ready || i === tab ? page(i === tab && !over) : null}
          </View>
        ))}
      </Animated.View>
      <View style={[styles.bar, { height: BAR + bottom, paddingBottom: bottom, paddingHorizontal: side }]} accessibilityRole="tablist" pointerEvents="box-none">
        <Animated.View pointerEvents="none" style={[styles.open, { left: side + (step - mark) / 2, width: mark, transform: [{ translateX: x.interpolate({ inputRange: [-width * (TABS.length - 1), 0], outputRange: [step * (TABS.length - 1), 0] }) }] }]} />
        {ICONS.map(([icon, name], i) => (
          <Pressable key={name} accessibilityRole="tab" accessibilityLabel={name} aria-selected={i === tab} onPress={() => { if (i !== tab) useNav.setState({ tab: i }); }} style={styles.tab}>
            <View>{icon ? <Sticker name={icon} size={38} tilt={[-5, 4, 0, -4, 5][i]} /> : <Face id={cat} size={40} />}{alerts[i] && i !== tab && <Badge />}</View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row' },
  tab: { flex: 1, height: BAR, alignItems: 'center', justifyContent: 'center' },
  /** The square behind the open tab. Pale, so it takes the colour of every page it slides over. */
  open: { position: 'absolute', top: 5, height: BAR - 10, borderRadius: 16, backgroundColor: 'rgba(255,254,248,0.42)' },
});

/** The strip under the icons. It belongs to the page, so its colour slides with the page. Its top is cut by hand. */
export function BarStrip({ color }: { color: string }) {
  const { bottom, width } = useBox();
  return <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: BAR + bottom + 5 }}><Edge width={width} h={7} kind="cut" to={color} /><View style={{ flex: 1, backgroundColor: color, marginTop: -1 }} /></View>;
}
