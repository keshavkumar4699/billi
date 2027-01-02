import type { Mood } from '../books/types';
import { RULES, closeness, condition, goalShare, happiness, isShy } from '../care/engine';
import type { Feel } from '../cat/director';
import type { Item } from '../cat/puppet';
import type { SceneId } from '../cat/scenes';
import type { Weather } from '../cat/sets';
import { skyOf, usualHour } from './store';
import type { Data } from './types';

/** What the app tells her, under the names the animation direction gives them. `tap` and `event` are signals: see Director.tap and Director.play. */
export type Inputs = {
  mood: Mood;
  /** 0 to 100. */
  goalShare: number;
  /** 0 to 7. */
  missedDays: number;
  weather: Weather;
  isOutside: boolean; isSick: boolean; isShy: boolean;
  place: 'home' | 'shelter' | 'paused';
  reducedMotion: boolean;
};
export function inputsOf(s: Data, o: { mood?: Mood; night?: boolean; still?: boolean } = {}): Inputs {
  const { care } = s, { weather } = skyOf(s);
  return {
    mood: o.mood ?? 'calm', goalShare: Math.round(goalShare(care, s.reader.goal) * 100), missedDays: Math.min(RULES.shelterOn, care.missed), weather,
    isOutside: !o.night && !care.indoors && weather !== 'clear', isSick: care.sick, isShy: isShy(care, care.day),
    place: care.place !== 'home' ? 'shelter' : s.plan.kind === 'none' ? 'paused' : 'home', reducedMotion: !!o.still || s.prefs.still,
  };
}

export const WARM: Item[] = ['scarf', 'jumper', 'bobble'];

export const heartsOf = (s: Data) => {
  const { weather } = skyOf(s);
  return happiness(s.care, s.reader.goal, { dressed: s.cat.wear.length > 0, toy: s.owned.includes('ball') || s.owned.includes('mouse'), spring: weather === 'spring', raining: weather === 'rain' });
};

/** How far from the reader she sits, 0 to 1. Days read with an earlier cat don't count for this one. */
export const distanceOf = (s: Data) => 1 - closeness(s.care, s.care.day, Object.entries(s.log).filter(([d, x]) => d >= s.cat.met && x.beats >= RULES.safeBeats).length);

/** Her behaviour in every tab while something is wrong: asleep without a plan, poorly, weak from the fourth missed day, hungry from the first. */
export function lowScene(s: Data): 'N10' | 'W10' | 'S3' | 'S2' | null {
  if (s.care.place !== 'home') return null;
  if (s.plan.kind === 'none') return 'N10';
  if (s.care.sick) return 'W10';
  const state = condition(s.care);
  return state === 'weak' ? 'S3' : state === 'hungry' ? 'S2' : null;
}

/** What she is doing in the Cat tab when nobody asks anything of her. */
export function baseScene(s: Data, night: boolean, evening = night): SceneId | null {
  const { care, cat, reader } = s, low = lowScene(s), { weather, isOutside: out } = inputsOf(s, { night });
  if (care.place !== 'home') return 'S4';
  if (low === 'N10' || low === 'W10' || low === 'S3') return low;
  if (out && weather === 'rain') return cat.wear.includes('raincoat') ? 'W4' : 'W5';
  if (low) return low;
  // One reader is away and the other is reading, so she has company for the night.
  if (evening && s.friend?.met && s.friend.reads && care.beatsToday < RULES.safeBeats) return 'P6';
  if (!s.friend && care.sitter.on && care.beatsToday < RULES.safeBeats) return 'S7';
  if (out && weather === 'summer') return cat.shade === care.day ? 'W13' : 'W6';
  if (out && weather === 'winter') return WARM.some((w) => cat.wear.includes(w)) ? 'W9' : 'W8';
  if (out && weather === 'spring') return 'W12';
  return goalShare(care, reader.goal) >= 1 ? 'S1' : null;
}
/** She is in her room, and not out in the weather. */
export const isInside = (base: SceneId | null) => !base || base[0] === 'S' || base[0] === 'N' || base[0] === 'P' || base === 'W10';
/** Well enough, awake and indoors. */
export const canPlay = (s: Data, base: SceneId | null) => isInside(base) && !s.care.sick && base !== 'S3' && base !== 'N10' && s.care.place === 'home';

/** How she takes a finger. A weak or poorly cat looks up, but doesn't play. */
export const feelOf = (s: Data): Feel => { const low = lowScene(s); return low === 'N10' ? 'asleep' : low === 'W10' || low === 'S3' ? 'poorly' : heartsOf(s) >= 4 ? 'content' : 'plain'; };

/* ------------------------------------------------------------------ meals */

/** Around 8 in the morning and 7 in the evening. */
export const MEALS = { am: [7, 10], pm: [18, 21] } as const;
const mealAt = (s: Data, hour: number) => { const m = (Object.keys(MEALS) as (keyof typeof MEALS)[]).find((k) => hour >= MEALS[k][0] && hour < MEALS[k][1]); return m ? `${s.care.day} ${m}` : ''; };
let eaten = '';
/** For the preview tools, so that a meal can be seen again. */
export const setTable = () => { eaten = ''; };
/** True once for each meal, whichever tab is open. Hunger and illness come first. */
export function mealtime(s: Data, hour: number): boolean {
  const meal = mealAt(s, hour);
  if (!meal || meal === eaten || s.care.place !== 'home' || lowScene(s)) return false;
  eaten = meal;
  return true;
}

/** She knows when they usually come. Within an hour of it, once a day, after a few days of reading. */
export function greets(s: Data, hour: number): boolean {
  const gap = Math.abs(hour - usualHour(s));
  return s.care.place === 'home' && !lowScene(s) && s.greeted !== s.care.day && s.reader.hours.length >= 3 && Math.min(gap, 24 - gap) <= 1;
}
