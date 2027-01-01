import type { Mood } from './types.ts';

/**
 * A small word-list reader for the cat's mood. It is the offline stand-in for
 * the AI conversion described in the product spec, so it stays conservative:
 * with no clear signal she is calm.
 */
const WORDS: Record<Exclude<Mood, 'calm'>, string> = {
  curious:
    'wonder wondered wondering curious curiosity strange strangely odd oddly queer peculiar puzzle puzzled puzzling mystery mysterious secret secrets why question questions examine examined discover discovered discovery peeped peered search searching riddle clue perhaps suspect suspected noticed',
  happy:
    'laugh laughed laughing laughter smile smiled smiling merry happy happily happiness joy joyful delight delighted glad gladly cheerful cheer dance danced dancing sing sang song pleasant pleased fun funny chuckled grin grinned giggled love lovely kiss kissed delicious welcome play played',
  sad:
    'sad sadly sadness cry cried crying tears tear weep wept weeping sorrow sorrowful grief grieve mourn lonely alone miserable misery unhappy sigh sighed sobbed sobbing sob poor regret lost dead died death farewell heartbroken melancholy gloomy pity',
  tense:
    'suddenly hurried hurry hastily quick quickly chase chased ran rushed anxious anxiously nervous nervously danger dangerous threat threatened warned warning angry angrily furious furiously shouted quarrel struggle struggled pistol sword bomb police pursue pursued silence trembling caught escape escaped',
  scared:
    'afraid fear feared fearful fright frightened frightening terror terrified terrible horror horrible horrid scream screamed shriek shrieked ghost ghastly dreadful dreadfully monster blood murder murdered corpse haunted shudder shuddered nightmare panic alarm alarmed',
  inspired:
    'hope hoped brave bravely courage noble triumph triumphant glory glorious great heaven heavenly shine shining shone bright brilliant sun sunrise star stars light freedom free beautiful splendid magnificent wonderful eternal soul truth wisdom believe resolved determined',
  sleepy:
    'sleep sleepy asleep slept sleeping doze dozed dozing dream dreamed dreamy drowsy yawn yawned yawning bed pillow lullaby night quiet quietly still gentle gently soft softly rest rested resting slow slowly tired hush silent silently moon moonlight murmured',
};

const INDEX = new Map<string, Mood>();
for (const [mood, words] of Object.entries(WORDS)) {
  for (const w of words.split(' ')) INDEX.set(w, mood as Mood);
}

/** Strong feelings win ties over mild ones. */
const WEIGHT: Record<Mood, number> = {
  scared: 1.5, sad: 1.35, tense: 1.1, inspired: 1, happy: 1.15, curious: 1.05, sleepy: 0.85, calm: 0,
};

export function guessMood(text: string, previous: Mood = 'calm'): Mood {
  const score: Partial<Record<Mood, number>> = {};
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  for (const w of words) {
    const m = INDEX.get(w);
    if (m) score[m] = (score[m] ?? 0) + WEIGHT[m];
  }
  if (/\?/.test(text)) score.curious = (score.curious ?? 0) + 0.7;
  if ((text.match(/!/g) ?? []).length >= 2) score.tense = (score.tense ?? 0) + 0.6;
  // A feeling lingers a little, so she doesn't flicker between moods.
  if (previous !== 'calm') score[previous] = (score[previous] ?? 0) + 0.45;

  let best: Mood = 'calm';
  let top = 0.9; // one clear word is enough, half a hint is not
  for (const [m, s] of Object.entries(score) as [Mood, number][]) {
    if (s > top) { top = s; best = m; }
  }
  return best;
}
