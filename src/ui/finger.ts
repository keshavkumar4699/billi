import { useEffect, type ComponentRef, type RefObject } from 'react';
import { Platform, type GestureResponderEvent, type View } from 'react-native';
import { touch } from '../state/nav';

/**
 * Follows a swipe from where the finger really landed. React Native starts counting again once it knows a touch is a
 * swipe. On a slow phone a quick flick can arrive as a single move, and would then count as no distance at all.
 */
export function finger() {
  let x = 0, y = 0, at = 0;
  return {
    /** Goes in `onStartShouldSetPanResponderCapture`. It only looks, and lets the touch through. */
    down: (e: GestureResponderEvent) => { const t = e.nativeEvent; x = t.pageX; y = t.pageY; at = t.timestamp; return false; },
    /** How far it went, in points, and how fast on the way, in points a millisecond. */
    up: (e: GestureResponderEvent) => { const t = e.nativeEvent, ms = Math.max(8, t.timestamp - at), dx = t.pageX - x, dy = t.pageY - y; return { dx, dy, vx: dx / ms, vy: dy / ms }; },
  };
}
/** Whether a move goes sideways, which is how tabs change. */
export const sideways = (dx: number, dy: number, far = 6) => Math.abs(dx) > far && Math.abs(dx) > Math.abs(dy) * 1.5;
/**
 * Tells a browser that a swipe is ours. Otherwise it takes the swipe for a scroll, and swallows the tap that comes after it.
 * Pages that never scroll claim every move. The others claim only what goes sideways.
 */
export function useClaim(host: RefObject<ComponentRef<typeof View> | null>, all = false) {
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = host.current as unknown as HTMLElement | null;
    let x = 0, y = 0;
    const down = (e: TouchEvent) => { x = e.touches[0].clientX; y = e.touches[0].clientY; };
    const claim = (e: TouchEvent) => { const t = e.touches[0]; if (e.cancelable && (all || touch.moved || (!touch.sideways && sideways(t.clientX - x, t.clientY - y)))) e.preventDefault(); };
    el?.addEventListener('touchstart', down, { passive: true }); el?.addEventListener('touchmove', claim, { passive: false });
    return () => { el?.removeEventListener('touchstart', down); el?.removeEventListener('touchmove', claim); };
  }, [host, all]);
}
/** The quicker of two speeds in the same direction. */
export const quicker = (a: number, b: number) => (a * b < 0 ? a : Math.abs(a) > Math.abs(b) ? a : b);
