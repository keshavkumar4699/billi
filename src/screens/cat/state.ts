import { RULES, condition, isShy } from '../../care/engine';
import type { Weather } from '../../cat/sets';
import type { StickerName } from '../../cat/stickers';
import type { Data } from '../../state/types';

export const AGE = ['Kitten', 'Young cat', 'Grown cat'];
export const SKY: Record<Weather, StickerName> = { clear: 'sunny', rain: 'rain', summer: 'sunny', winter: 'snow', spring: 'blossom' };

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
