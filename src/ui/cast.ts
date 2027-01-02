import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { CARE_STAGE } from '../care/stage';
import type { GiftId } from '../care/lore';
import { Director, homeFrame } from '../cat/director';
import type { Cast } from '../cat/player';
import type { SetLook } from '../cat/sets';
import { buzz } from '../services/buzz';
import { isNight } from '../services/clock';
import { hush, play } from '../services/sound';
import { feelOf } from '../state/her';
import { skyOf, useBilli } from '../state/store';

/** The cat as she is now: her age, clothes and light. */
export function useCast(o: { night?: boolean; label?: string; gift?: GiftId } = {}): Cast {
  const id = useBilli((s) => s.cat.id), wear = useBilli((s) => s.cat.wear), stage = useBilli(CARE_STAGE), friend = useBilli((s) => s.friend);
  const { night, label, gift } = o;
  return useMemo(() => ({ cat: id, stage, wear, night, label, gift, pal: { cat: friend?.cat ?? (id === 'C4' ? 'C1' : 'C4'), stage: 2, wear: [] } }), [id, wear, stage, friend, night, label, gift]);
}

/** The light and weather outside her window. */
export function useLook(): SetLook {
  const weather = useBilli((s) => skyOf(s).weather), night = isNight();
  return useMemo(() => ({ weather, night }), [weather, night]);
}

let reduced = false;
AccessibilityInfo.isReduceMotionEnabled().then((v) => { reduced = v; }).catch(() => {});
export function useStill(): boolean {
  const chosen = useBilli((s) => s.prefs.still), [phone, setPhone] = useState(reduced);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setPhone).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => { reduced = v; setPhone(v); });
    return () => sub.remove();
  }, []);
  return chosen || phone;
}

/** Each tab shows her hunger, but she only asks once a day. */
const asked = new Set<string>();
function saidAlready(scene: string | null, kind: string): boolean {
  const key = `${useBilli.getState().care.day} ${kind}`, before = asked.has(key);
  if (scene !== 'S2') return false;
  asked.add(key);
  return before;
}

/** One director for each place she can be seen, with her sounds and touches attached. */
export function useDirector(life = true, x = 0): Director {
  const still = useStill(), feel = useBilli(feelOf), ref = useRef<Director | null>(null);
  if (!ref.current) {
    const d = ref.current = new Director(homeFrame(x), life);
    d.onCue = (kind, name) => { if (kind === 'hush') hush(name); else if (!saidAlready(d.scene, kind)) (kind === 'sound' ? play : buzz)(name); };
  }
  ref.current.still = still;
  ref.current.feel = feel;
  return ref.current;
}
