import type { GestureResponderEvent } from 'react-native';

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
/** The quicker of two speeds in the same direction. */
export const quicker = (a: number, b: number) => (a * b < 0 ? a : Math.abs(a) > Math.abs(b) ? a : b);
