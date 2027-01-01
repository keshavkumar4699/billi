import * as Haptics from 'expo-haptics';
import { Platform, Vibration } from 'react-native';
import { useBilli } from '../state/store';

const { Light, Medium, Heavy, Soft } = Haptics.ImpactFeedbackStyle;
type Tap = [wait: number, style: Haptics.ImpactFeedbackStyle];
/** One pattern for each row of the spec's vibration table. */
const PATTERNS: Record<string, Tap[]> = {
  tap: [[0, Light]], tickle: [[0, Light], [70, Light], [70, Light], [90, Soft]], mew: [[0, Light], [130, Light], [130, Light]],
  double: [[0, Soft], [140, Soft]], firm: [[0, Heavy]], rise: [[0, Soft], [150, Light], [150, Medium]], skip: [[0, Light], [90, Soft]],
  purr: [[0, Soft], [260, Soft], [260, Soft], [260, Soft], [260, Soft]], warm: [[0, Soft], [90, Medium], [120, Medium], [120, Soft]], glow: [], long: [[0, Medium], [60, Medium], [60, Medium], [60, Medium], [60, Medium]],
};

export function buzz(name: string) {
  const s = useBilli.getState(), list = PATTERNS[name];
  if (!s.prefs.buzz || !list?.length || Platform.OS === 'web') return;
  if (Platform.OS === 'android' && name === 'long') { Vibration.vibrate(s.reader.child ? 220 : 420); return; }
  let at = 0;
  for (const [wait, style] of list) {
    at += wait;
    // Child mode is always the softest touch.
    setTimeout(() => { Haptics.impactAsync(s.reader.child ? Soft : style).catch(() => {}); }, at);
  }
}
