import { createContext, useContext, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';

export type Box = {
  width: number; height: number; top: number; bottom: number;
  /** Room to leave at each side on a tablet or an open foldable. Nothing on a phone. */
  side: number;
};
const Size = createContext<Box>({ width: 390, height: 844, top: 47, bottom: 34, side: 0 });
/** Cards and lines of text never get wider than this. Scenery always reaches the edges. */
export const COLUMN = 640;
/** The space the app has. On a wide browser window it is a phone in the middle, not the window. */
export const useBox = () => useContext(Size);

/** Adding ?fill to the address shows the app across the whole window, as on a tablet or an open foldable. */
const FILL = Platform.OS === 'web' && /[?&]fill\b/.test(window.location.search);

export function Frame({ children, beside }: { children: ReactNode; beside?: ReactNode }) {
  const win = useWindowDimensions(), inset = useSafeAreaInsets();
  const wide = Platform.OS === 'web' && win.width > 600 && !FILL;
  const phone = { width: 400, height: Math.min(866, win.height - 32) };
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const size = wide ? phone : box ?? { width: win.width, height: win.height };
  const value: Box = { ...size, top: wide ? 14 : Math.max(inset.top, 10), bottom: wide ? 10 : Math.max(inset.bottom, 8), side: Math.max(0, Math.round((size.width - COLUMN) / 2)) };
  return (
    <View style={[styles.room, wide && styles.wide]} onLayout={(e) => { const { width, height } = e.nativeEvent.layout; if (!wide && (width !== box?.width || height !== box?.height)) setBox({ width, height }); }}>
      <View style={wide ? [styles.phone, phone] : styles.fill}><Size.Provider value={value}>{children}</Size.Provider></View>
      {wide && win.width > 760 ? beside : null}
    </View>
  );
}
/** In a browser a hidden edge can still be scrolled by focus. A clipped one can't. */
const cut = (Platform.OS === 'web' ? 'clip' : 'hidden') as 'hidden';
const styles = StyleSheet.create({
  room: { flex: 1, backgroundColor: C.paper, overflow: cut },
  wide: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28, backgroundColor: '#E9D3A4' },
  fill: { flex: 1, overflow: cut },
  phone: { borderRadius: 38, overflow: cut, borderWidth: 7, borderColor: C.ink, boxSizing: 'content-box' },
});
