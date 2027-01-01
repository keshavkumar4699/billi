import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { buzz } from '../services/buzz';
import { useBilli } from '../state/store';
import { TABS, useNav } from '../state/nav';
import { C } from '../theme';
import { useStill } from '../ui/cast';
import { useBox } from '../ui/frame';
import { Btn, Row, T } from '../ui/kit';
import { BAR } from '../ui/Pager';

/** What to do when the guide closes, such as adding the reader's own book. */
export const afterGuide: { run: (() => void) | null } = { run: null };

const SAYS: [title: string, line: (cat: string) => string][] = [
  ['This is where you read', (c) => `One beat at a time. Swipe up for the next one, and each beat you finish feeds ${c}.`],
  ['Your books, and her things', () => 'Add a book of your own, pick one from the shared shelf, or open the Shop. Everything to wear is free.'],
  ['Her own room', (c) => `See how ${c} is, dress her and play. If she needs something, she’ll tell you here.`],
  ['The road you’ve walked', () => 'Every book is a land. Your words, quotes and notes stay along the path, where you found them.'],
  ['You', () => 'Your week, your badges, your daily goal, and when she may call you.'],
];

/** The icons have no names, so each one is introduced once, in its own place. */
export function Guide() {
  const on = useNav((s) => s.guide), tab = useNav((s) => s.tab), name = useBilli((s) => s.cat.name), { width, bottom, side } = useBox(), still = useStill();
  const [step, setStep] = useState(0), at = useRef(new Animated.Value(0)).current, cell = (width - side * 2) / TABS.length;
  useEffect(() => { if (on) { setStep(0); useNav.setState({ tab: 0, over: null }); } }, [on]);
  useEffect(() => { if (on) { at.setValue(still ? 1 : 0); Animated.timing(at, { toValue: 1, duration: 260, delay: 160, useNativeDriver: true }).start(); } }, [on, step, still, at]);
  if (!on) return null;
  const end = () => { useBilli.getState().seen_('guide'); useNav.setState({ guide: false, tab: 0 }); const run = afterGuide.run; afterGuide.run = null; run?.(); };
  const next = () => { buzz('tap'); if (step + 1 >= SAYS.length) { end(); return; } setStep(step + 1); useNav.setState({ tab: step + 1 }); };
  const [title, line] = SAYS[step], last = step === SAYS.length - 1;
  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Pressable accessible={false} onPress={next} style={StyleSheet.absoluteFill} />
      <Animated.View style={{ position: 'absolute', left: 14 + side, right: 14 + side, bottom: BAR + bottom + 16, opacity: at, transform: [{ translateY: at.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>
        <View style={{ borderRadius: 24, backgroundColor: '#C47F0C', paddingBottom: 4 }}>
          <View style={styles.bubble}>
            <T k="head">{title}</T><T style={{ marginTop: 2 }}>{line(name)}</T>
            <Row style={{ marginTop: 14 }}>
              <Row gap={6} style={{ flex: 1 }}>{SAYS.map((s, i) => <View key={s[0]} style={[styles.dot, i === step && { backgroundColor: C.ink }]} />)}</Row>
              {!last && <Btn kind="quiet" small label="Skip" onPress={end} />}
              <Btn small kind="dark" label={last ? 'Start reading' : 'Next'} onPress={next} />
            </Row>
          </View>
        </View>
        <View style={[styles.tail, { left: cell * (tab + 0.5) - 14 - 13 }]} />
      </Animated.View>
    </View>
  );
}
const styles = StyleSheet.create({
  bubble: { borderRadius: 24, backgroundColor: C.amber[1], padding: 18, paddingBottom: 14 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(31,29,23,0.25)' },
  tail: { position: 'absolute', bottom: -11, width: 0, height: 0, borderLeftWidth: 13, borderRightWidth: 13, borderTopWidth: 13, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: '#C47F0C' },
});
