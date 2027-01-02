import { useEffect } from 'react';
import { AppState, Pressable, type StyleProp, type ViewStyle } from 'react-native';
import { goalShare } from '../care/engine';
import type { Director } from '../cat/director';
import { bedPath, mealPath } from '../cat/meal';
import { SCENES, type SceneId } from '../cat/scenes';
import { hour } from '../services/clock';
import { greets, lowScene, mealtime } from '../state/her';
import { useBilli } from '../state/store';

/** Where a finger can reach her. A tap makes her look, more taps tip her over, and a finger that rests there makes her purr. */
export function Touch({ director, label, style }: { director: Director; label: string; style: StyleProp<ViewStyle> }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} style={style} delayLongPress={380} onPress={() => director.tap()} onLongPress={() => director.hold()} onPressOut={() => director.lift()} />;
}

/** Scenes that find her in her room. On another screen they play wherever she sits there. */
const ROOMY: SceneId[] = ['S2', 'S3', 'W10', 'M8', 'X4'];
/**
 * Hunger, illness and a paused plan show in every tab, and everything else waits for them.
 * `x` is where she sits on this screen.
 */
export function useLow(director: Director, x: number): ReturnType<typeof lowScene> {
  const low = useBilli(lowScene), id = low === 'N10' ? 'M8' : low;
  useEffect(() => { director.shift = Object.fromEntries(ROOMY.map((s) => [s, x - SCENES[s].keys.at(-1)!.cat.x])); }, [director, x]);
  useEffect(() => { director.setBase(id); }, [director, id]);
  return low;
}

/** She knows when they usually come, and looks up. Returns the seconds that takes, or 0. */
export function hello(director: Director): number {
  const s = useBilli.getState();
  if (!greets(s, hour())) return 0;
  s.set({ greeted: s.care.day });
  director.play('X4', { asked: true });
  return SCENES.X4.length;
}

/** Around 8 in the morning and 7 in the evening she eats, in whichever tab is open. */
export function useMeals(director: Director, active: boolean, x?: number) {
  useEffect(() => {
    if (!active) return;
    const look = () => {
      const s = useBilli.getState();
      if (mealtime(s, hour())) director.play('S6', { hold: 1.6, delay: director.scene === 'X4' ? SCENES.X4.length : 0, path: mealPath({ beats: s.care.beatsToday, share: goalShare(s.care, s.reader.goal), x }) });
    };
    look();
    const timer = setInterval(look, 30_000);
    return () => clearInterval(timer);
  }, [director, active, x]);
}

/** When the reader leaves the app she curls up for the night, and she is up again when they return. */
export function useBedtime(director: Director, active: boolean, x?: number) {
  useEffect(() => {
    if (!active) return;
    const sub = AppState.addEventListener('change', (v) => {
      const asleep = useBilli.getState().plan.kind === 'none';
      if (v === 'active') { if (director.scene === 'N2') director.rest(); } else if (!asleep && director.scene !== 'N2') director.play('N2', { asked: true, path: bedPath(x) });
    });
    return () => sub.remove();
  }, [director, active, x]);
}
