import type { Genre, RawChapter } from './types.ts';

/** Words that give a book away. Only a first guess: the reader can change it. */
const CLUES: Record<Genre, RegExp> = {
  mystery: /\b(murder|detective|clue|inspector|alibi|suspect|corpse|witness|fingerprint|investigat\w+|crime|burglar)\b/gi,
  poetry: /\b(thee|thou|thy|o'er|ere|hath|doth|sonnet|verse)\b/gi,
  science: /\b(experiment|theory|atom\w*|species|energy|planet|laborator\w+|scientist\w*|gravity|cells?|evolution|data|hypothes\w+)\b/gi,
  horror: /\b(blood|ghost\w*|scream\w*|terror|horror|corpse|grave|haunt\w*|dread|fiend|shriek\w*|ghastly|nightmare)\b/gi,
  humour: /\b(laugh\w*|joke\w*|silly|ridiculous|absurd|giggl\w*|funny|grinn\w*|comic\w*)\b/gi,
  romance: /\b(love[ds]?|marriage|kiss\w*|heart|engagement|lover\w*|affection|attachment|wedding|admir\w+)\b/gi,
  adventure: /\b(ship|captain|island|treasure|voyage|sword|horse|pirate\w*|journey|expedition|rifle|camp|sail\w*)\b/gi,
  fantasy: /\b(dragon\w*|magic\w*|wizard\w*|witch\w*|elf|elves|king|queen|spell|castle|fairy|fairies|enchant\w*|goblin\w*)\b/gi,
  history: /\b(century|empire|army|battle|parliament|revolution|emperor|treaty|war|nation|colon\w+|reign|ancient)\b/gi,
  motivation: /\b(success\w*|habit\w*|goal\w*|mindset|productiv\w*|discipline|confidence|achiev\w*|purpose|focus\w*|growth)\b/gi,
};
const WEIGHT: Partial<Record<Genre, number>> = { romance: 0.55, adventure: 0.8, history: 0.8, fantasy: 0.9, humour: 1.1, mystery: 1.5, motivation: 1.2, science: 1.2 };

export function guessGenre(chapters: RawChapter[]): Genre {
  const verse = chapters.filter((c) => c.verse).length;
  if (verse > chapters.length / 2) return 'poetry';
  const all = chapters.map((c) => c.paragraphs.join(' ')).join(' '), step = Math.max(1, Math.floor(all.length / 12));
  // A dozen samples from across the book are enough, and quick on a long one.
  const text = all.length < 120_000 ? all : Array.from({ length: 12 }, (_, i) => all.slice(i * step, i * step + 9000)).join(' ');
  let best: Genre = 'adventure', top = 0;
  for (const g of Object.keys(CLUES) as Genre[]) { const n = (text.match(CLUES[g])?.length ?? 0) * (WEIGHT[g] ?? 1); if (n > top) { top = n; best = g; } }
  return best;
}
