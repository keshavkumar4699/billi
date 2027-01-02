import { RULES, closeness, condition, goalShare, happiness, isShy } from '../../care/engine';
import type { Item } from '../../cat/puppet';
import type { SceneId } from '../../cat/scenes';
import type { Weather } from '../../cat/sets';
import type { StickerName } from '../../cat/stickers';
import { skyOf } from '../../state/store';
import type { Data } from '../../state/types';

export const AGE = ['Kitten', 'Young cat', 'Grown cat'];
export const SKY: Record<Weather, StickerName> = { clear: 'sunny', rain: 'rain', summer: 'sunny', winter: 'snow', spring: 'blossom' };
export const WARM: Item[] = ['scarf', 'jumper', 'bobble'];

export const heartsOf = (s: Data) => {
  const { weather } = skyOf(s);
  return happiness(s.care, s.reader.goal, { dressed: s.cat.wear.length > 0, toy: s.owned.includes('ball') || s.owned.includes('mouse'), spring: weather === 'spring', raining: weather === 'rain' });
};

/** How far from the reader she sits, 0 to 1. Days read with an earlier cat don't count for this one. */
export const distanceOf = (s: Data) => 1 - closeness(s.care, s.care.day, Object.entries(s.log).filter(([d, x]) => d >= s.cat.met && x.beats >= RULES.safeBeats).length);

/** What she is doing when nobody asks anything of her. */
export function baseScene(s: Data, night: boolean): SceneId | null {
  const { care, cat, reader, plan } = s, state = condition(care), { weather } = skyOf(s), out = !night && !care.indoors;
  if (care.place !== 'home') return 'S4';
  if (plan.kind === 'none') return 'N10';
  if (care.sick) return 'W10';
  if (state === 'weak') return 'S3';
  if (out && weather === 'rain') return cat.wear.includes('raincoat') ? 'W4' : 'W5';
  if (state === 'hungry') return 'S2';
  if (care.sitter.on && care.beatsToday < RULES.safeBeats) return 'S7';
  if (out && weather === 'summer') return cat.shade === care.day ? 'W13' : 'W6';
  if (out && weather === 'winter') return WARM.some((w) => cat.wear.includes(w)) ? 'W9' : 'W8';
  if (out && weather === 'spring') return 'W12';
  return goalShare(care, reader.goal) >= 1 ? 'S1' : null;
}
/** She is in her room, and not out in the weather. */
export const isInside = (base: SceneId | null) => !base || base[0] === 'S' || base[0] === 'N' || base === 'W10';
/** Well enough, awake and indoors. */
export const canPlay = (s: Data, base: SceneId | null) => isInside(base) && !s.care.sick && base !== 'S3' && base !== 'N10' && s.care.place === 'home';

export type Status = { title: string; line: string; act: string; to: 'read' | 'plans' };
export function statusOf(s: Data): Status {
  const { care, cat, reader, plan } = s, n = care.beatsToday, goal = reader.goal, name = cat.name, read = { act: `Read to ${name}`, to: 'read' as const };
  const state = condition(care);
  if (plan.kind === 'none') return { title: `${name} is asleep`, line: 'She isn’t hungry and nothing can happen to her. A plan wakes her up.', act: 'See the plans', to: 'plans' };
  if (care.sick) return { title: `${name} caught a cold`, line: `She was left out in the rain. ${RULES.safeBeats - n} beats and she’s well again.`, ...read };
  if (state === 'weak') return { title: `${name} is weak`, line: `She hasn’t eaten for ${care.missed} days. Your whole goal today, ${goal} beats, makes up for all of them.`, ...read };
  if (state === 'hungry') return { title: `${name} is hungry`, line: `${RULES.safeBeats - n} beats will do for today. ${goal} clears ${care.missed === 1 ? 'the day she missed' : care.missed === 2 ? 'both missed days' : `all ${care.missed} missed days`}.`, ...read };
  if (isShy(care, care.day)) return { title: `${name} is a little shy`, line: 'She’s just home from the shelter. A few days of reading and she’ll come close again.', ...read };
  if (n >= goal) return { title: `${name} is full`, line: 'Every beat from here on helps to save a sitter day.', ...read };
  if (n >= RULES.safeBeats) return { title: `${name} has eaten`, line: `${goal - n} more ${goal - n === 1 ? 'beat' : 'beats'} and she’s full.`, ...read };
  return { title: `${name} is ready for a story`, line: n ? `${RULES.safeBeats - n} more ${RULES.safeBeats - n === 1 ? 'beat keeps' : 'beats keep'} her well today.` : `${RULES.safeBeats} beats keep her well today. ${goal} fill her up.`, ...read };
}
