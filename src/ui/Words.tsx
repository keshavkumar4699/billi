import { memo, useEffect, useMemo, useRef, type ComponentRef } from 'react';
import { Platform, Text, type StyleProp, type TextStyle, type View } from 'react-native';
import { touch } from '../state/nav';
import { C, F } from '../theme';

/** How far a reader's larger system text may stretch a page. */
export const WORDS_GROW = 1.15;

/** Words and the dashes stuck to them, with the spaces between kept apart. */
const PIECES = /[^\s—]+—?|—|\s+/g;
export const wordsOf = (text: string): string[] => (text.match(PIECES) ?? []).filter((p) => !/^\s/.test(p));
/** The words from a to b, spaced as the author spaced them. */
export function slice(text: string, a: number, b: number): string {
  let n = -1, out = '';
  for (const p of text.match(PIECES) ?? []) {
    if (/^\s/.test(p)) { if (n >= a && n < b) out += p; } else { n++; if (n >= a && n <= b) out += p; }
  }
  return out;
}

type Props = {
  text: string; size: number; leading?: number; style?: StyleProp<TextStyle>;
  /** The colour behind a word, if it is marked. */
  mark?: (word: number) => string | null;
  onWord?: (word: number, raw: string) => void; onHold?: (word: number) => void; onBlank?: () => void;
};
/** A beat, with every word listening for a finger. */
export const Words = memo(function Words({ text, size, leading = 1.5, style, mark, onWord, onHold, onBlank }: Props) {
  const pieces = useMemo(() => text.match(PIECES) ?? [], [text]);
  let n = -1;
  return (
    <Text
      onLongPress={Platform.OS === 'web' ? undefined : onBlank} suppressHighlighting maxFontSizeMultiplier={WORDS_GROW}
      {...(Platform.OS === 'web' ? { dataSet: { words: '1' } } : {})}
      style={[{ fontFamily: F.read, fontSize: size, lineHeight: Math.round(size * leading), color: C.ink }, Platform.OS === 'web' && ({ userSelect: 'none', WebkitTouchCallout: 'none' } as object), style]}
    >
      {pieces.map((p, i) => {
        if (/^\s/.test(p)) {
          const both = mark && n >= 0 && mark(n) && mark(n + 1) === mark(n) ? mark(n)! : null;
          return both ? <Text key={i} style={{ backgroundColor: both }}>{p}</Text> : p;
        }
        const w = ++n, on = mark?.(w);
        return (
          <Text
            key={i} suppressHighlighting onPress={onWord && (() => { if (!touch.moved) onWord(w, p); })}
            onLongPress={Platform.OS === 'web' ? undefined : onHold && (() => onHold(w))}
            {...(Platform.OS === 'web' ? { dataSet: { w } } : {})} style={on ? { backgroundColor: on } : undefined}
          >{p}</Text>
        );
      })}
    </Text>
  );
});

/** Browsers have no long press on a word, so this watches for one. Phones have their own. */
export function useHold(host: React.RefObject<ComponentRef<typeof View> | null>, onHold: (word: number | null) => void) {
  const call = useRef(onHold);
  call.current = onHold;
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = host.current as unknown as HTMLElement | null;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined, x = 0, y = 0;
    const down = (e: PointerEvent) => {
      const at = e.target as HTMLElement;
      clearTimeout(timer);
      if (!at.closest('[data-words]')) return;
      x = e.clientX; y = e.clientY;
      const w = at.closest<HTMLElement>('[data-w]');
      timer = setTimeout(() => { touch.moved = true; call.current(w ? Number(w.dataset.w) : null); }, 430);
    };
    const move = (e: PointerEvent) => { if (Math.hypot(e.clientX - x, e.clientY - y) > 8) clearTimeout(timer); };
    const up = () => clearTimeout(timer), menu = (e: Event) => { if ((e.target as HTMLElement).closest('[data-words]')) e.preventDefault(); };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('contextmenu', menu);
    for (const n of ['pointerup', 'pointercancel'] as const) window.addEventListener(n, up);
    return () => {
      clearTimeout(timer);
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('contextmenu', menu);
      for (const n of ['pointerup', 'pointercancel'] as const) window.removeEventListener(n, up);
    };
  }, [host]);
}
