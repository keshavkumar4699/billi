import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, KeyboardAvoidingView, PanResponder, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { create } from 'zustand';
import { C } from '../theme';
import { COLUMN, useBox } from './frame';
import { T } from './kit';

type Sheet = { id: number; body: ReactNode; field?: string; low?: boolean };
type Toast = { id: number; text: string };
export const useOver = create<{ sheet: Sheet | null; toast: Toast | null }>(() => ({ sheet: null, toast: null }));
let count = 0;
/** One paper sheet at a time, from the bottom. A low one stays under the cat and doesn't dim her. */
export const openSheet = (body: ReactNode, field?: string, low?: boolean) => useOver.setState({ sheet: { id: ++count, body, field, low } });
export const closeSheet = () => useOver.setState({ sheet: null });
export const say = (text: string) => useOver.setState({ toast: { id: ++count, text } });

export function SheetHost() {
  const sheet = useOver((s) => s.sheet), { height, bottom } = useBox();
  const [held, setHeld] = useState<Sheet | null>(null), y = useRef(new Animated.Value(1)).current, drag = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (sheet) { setHeld(sheet); drag.setValue(0); Animated.timing(y, { toValue: 0, duration: 220, useNativeDriver: true }).start(); }
    else Animated.timing(y, { toValue: 1, duration: 170, useNativeDriver: true }).start(({ finished }) => { if (finished) setHeld(null); });
  }, [sheet, y, drag]);
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: (_, g) => drag.setValue(Math.max(0, g.dy)),
    onPanResponderRelease: (_, g) => { if (g.dy > 70 || g.vy > 0.8) closeSheet(); else Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start(); },
  })).current;
  if (!held) return null;
  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={closeSheet} style={StyleSheet.absoluteFill} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#1F1D17', opacity: y.interpolate({ inputRange: [0, 1], outputRange: [held.low ? 0 : 0.42, 0] }) }]}>
      </Animated.View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.low} pointerEvents="box-none">
        <Animated.View accessibilityViewIsModal style={[styles.sheet, { maxHeight: height * (held.low ? 0.54 : 0.86), backgroundColor: held.field ?? C.paper, transform: [{ translateY: Animated.add(y.interpolate({ inputRange: [0, 1], outputRange: [0, height * 0.9] }), drag) }] }]}>
          <View {...pan.panHandlers} style={styles.grip}><View style={styles.bar} /></View>
          <ScrollView key={held.id} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottom + 18 }}>{held.body}</ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

export function ToastHost() {
  const toast = useOver((s) => s.toast), { top } = useBox(), at = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!toast) return;
    at.setValue(0);
    Animated.timing(at, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    const timer = setTimeout(() => Animated.timing(at, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => useOver.setState((s) => (s.toast === toast ? { toast: null } : s))), 1700 + toast.text.length * 45);
    return () => clearTimeout(timer);
  }, [toast, at]);
  if (!toast) return null;
  return (
    <Animated.View pointerEvents="none" accessibilityLiveRegion="polite" style={[styles.toast, { top: top + 6, opacity: at, transform: [{ translateY: at.interpolate({ inputRange: [0, 1], outputRange: [-14, 0] }) }] }]}>
      <T k="small" c={C.white} center style={{ fontFamily: 'Baloo2_600SemiBold' }}>{toast.text}</T>
    </Animated.View>
  );
}
const styles = StyleSheet.create({
  low: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  sheet: { width: '100%', maxWidth: COLUMN, alignSelf: 'center', borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  grip: { height: 30, alignItems: 'center', justifyContent: 'center' }, bar: { width: 44, height: 5, borderRadius: 3, backgroundColor: '#D9CBA6' },
  toast: { position: 'absolute', alignSelf: 'center', maxWidth: '88%', backgroundColor: C.ink, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 10, zIndex: 50 },
});
