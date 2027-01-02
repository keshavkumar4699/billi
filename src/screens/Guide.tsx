import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { buzz } from '../services/buzz';
import { useBilli } from '../state/store';
import { TABS, useNav } from '../state/nav';
import { C } from '../theme';
import { useStill } from '../ui/cast';
import { dot, paw } from '../cat/draw';
import type { StickerName } from '../cat/stickers';
import { useBox } from '../ui/frame';
import { Btn, Row, T } from '../ui/kit';
import { BAR } from '../ui/Pager';
import { Picture } from '../ui/Stage';
import { Face, Sticker } from '../ui/Sticker';

/** What to do when the guide closes, such as adding the reader's own book. */
export const afterGuide: { run: (() => void) | null } = { run: null };

export const SAYS: [sign: StickerName | 'cat', title: string, line: (cat: string) => string][] = [
  ['read', 'This is where you read', (c) => `One beat at a time. Swipe up for the next one, and each beat you finish feeds ${c}.`],
  ['bag', 'Your books, and her things', () => 'Add a book of your own, pick one from the shared shelf, or open the Shop. Everything to wear is free.'],
  ['cat', 'Her own room', (c) => `See how ${c} is, dress her and play. If she needs something, she’ll tell you here.`],
  ['map', 'The road you’ve walked', () => 'Every book is a land. Your words, quotes and notes stay along the path, where you found them.'],
  ['card', 'Your library card', () => 'Your week, your badges, your daily goal, and when she may call you.'],
];

/** The icons have no names, so each one is introduced once, in its own place. */
export function Guide() {
  const on = useNav((s) => s.guide), tab = useNav((s) => s.tab), name = useBilli((s) => s.cat.name), cat = useBilli((s) => s.cat.id), { width, bottom, side } = useBox(), still = useStill();
  const [step, setStep] = useState(0), at = useRef(new Animated.Value(0)).current, cell = (width - side * 2) / TABS.length;
  useEffect(() => { if (on) { setStep(0); useNav.setState({ tab: 0, over: null }); } }, [on]);
  useEffect(() => { if (on) { at.setValue(still ? 1 : 0); Animated.timing(at, { toValue: 1, duration: 260, delay: 160, useNativeDriver: true }).start(); } }, [on, step, still, at]);
  if (!on) return null;
  const end = () => { useBilli.getState().seen_('guide'); useNav.setState({ guide: false, tab: 0 }); const run = afterGuide.run; afterGuide.run = null; run?.(); };
  const next = () => { buzz('tap'); if (step + 1 >= SAYS.length) { end(); return; } setStep(step + 1); useNav.setState({ tab: step + 1 }); };
  const [sign, title, line] = SAYS[step], last = step === SAYS.length - 1;
  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Pressable accessible={false} onPress={next} style={StyleSheet.absoluteFill} />
      <Animated.View style={{ position: 'absolute', left: 14 + side, right: 14 + side, bottom: BAR + bottom + 15, opacity: at, transform: [{ translateY: at.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>
        <View style={{ borderRadius: 26, backgroundColor: EDGE, paddingBottom: 5 }}>
          <View style={styles.bubble}>
            <View style={styles.sign}>{sign === 'cat' ? <Face id={cat} size={76} /> : <Sticker name={sign} size={76} tilt={-5} edge={6} />}</View>
            <T k="title" center>{title}</T><T center style={{ marginTop: 4 }}>{line(name)}</T>
            <Row style={{ marginTop: 14 }}>
              <View style={{ flex: 1 }} accessible accessibilityLabel={`${step + 1} of ${SAYS.length}`}><Picture art={SAYS.map((_, i) => (i <= step ? paw(i * 19, 0, 0.56, C.orange, 90) : dot(i * 19, 0, 3, '#D9C89F')))} view="-10 -10 100 20" width={100} height={20} /></View>
              {!last && <Btn kind="quiet" small label="Skip" onPress={end} />}
              <Btn small label={last ? 'Start reading' : 'Next'} onPress={next} />
            </Row>
          </View>
        </View>
        <View style={[styles.tail, { left: cell * (tab + 0.5) - 14 - 13 }]} />
      </Animated.View>
    </View>
  );
}
const EDGE = '#D9A648';
const styles = StyleSheet.create({
  bubble: { borderRadius: 26, backgroundColor: '#FFF6E2', borderWidth: 3, borderColor: C.white, padding: 16, paddingTop: 42, paddingBottom: 13 },
  sign: { position: 'absolute', top: -42, left: 0, right: 0, alignItems: 'center' },
  tail: { position: 'absolute', bottom: -12, width: 0, height: 0, borderLeftWidth: 13, borderRightWidth: 13, borderTopWidth: 14, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: EDGE },
});
