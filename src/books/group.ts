import { guessMood } from './mood.ts';
import { SCREEN, chapterToBeats, gap, groupProse, isQuote, sentences, typography } from './split.ts';
import { MOODS, type Beat, type Chapter, type Mood, type RawChapter } from './types.ts';

/**
 * The contract between the app, the server and the model: sentences go out
 * with numbers, and only numbers come back. The author's words never pass
 * through the model's answer, so they can't be changed by it.
 */
export type Numbered = { n: number; text: string; para: number };
export type Group = { sentences: number[]; mood: Mood; quote: boolean };

export function numberSentences(c: RawChapter): Numbered[] {
  const out: Numbered[] = [];
  c.paragraphs.forEach((p, para) => {
    const list = c.verse ? p.split('\n').map(typography) : sentences(typography(p.replace(/\n/g, ' ')));
    for (const text of list) if (text) out.push({ n: out.length + 1, text, para });
  });
  return out;
}

/** Returns what is wrong, or null when every sentence appears once and in order. */
export function problemWith(groups: Group[], count: number): string | null {
  let next = 1;
  for (const g of groups) {
    if (!g.sentences.length) return 'an empty beat';
    for (const n of g.sentences) { if (n !== next) return `expected sentence ${next}, got ${n}`; next++; }
    if (!MOODS.includes(g.mood)) return `unknown mood ${g.mood}`;
  }
  return next - 1 === count ? null : `stopped at sentence ${next - 1} of ${count}`;
}

const textOf = (parts: Numbered[]) => parts.reduce((t, s, i) => (i ? t + (s.para === parts[i - 1].para ? gap(parts[i - 1].text) : '\n') + s.text : s.text), '');
const byPara = (parts: Numbered[]) => {
  const paras: string[][] = [];
  parts.forEach((s, i) => { if (!i || s.para !== parts[i - 1].para) paras.push([]); paras[paras.length - 1].push(s.text); });
  return paras;
};

/**
 * One screen never holds more than 1 to 3 sentences of a comfortable length, whatever the model answers. Only a quote may
 * be longer, and not without end. A beat that holds too much is cut by the splitter and keeps its mood.
 */
export function fitScreens(list: Numbered[], groups: Group[]): Group[] {
  return groups.flatMap((g) => {
    const parts = g.sentences.map((n) => list[n - 1]), size = textOf(parts).length, k = g.quote ? 2 : 1;
    if (parts.length === 1 || (parts.length <= SCREEN.sentences * k && size <= (g.quote ? SCREEN.quote * 1.3 : SCREEN.letters * 1.15))) return [g];
    return groupProse(byPara(parts)).map((x) => ({ sentences: x.map((i) => parts[i].n), mood: g.mood, quote: false }));
  });
}

export function groupsToBeats(list: Numbered[], groups: Group[]): Beat[] {
  return fitScreens(list, groups).map((g) => ({ text: textOf(g.sentences.map((n) => list[n - 1])), mood: g.mood, ...(g.quote ? { quote: true } : {}), ...(list[g.sentences[0] - 2]?.para !== list[g.sentences[0] - 1].para ? { para: true } : {}) }));
}

/** What the splitter makes of the same sentences, for when the model has no good answer. */
export function groupHere(list: Numbered[]): Group[] {
  let mood: Mood = 'calm';
  return groupProse(byPara(list)).map((g) => {
    const text = textOf(g.map((i) => list[i]));
    mood = guessMood(text, mood);
    return { sentences: g.map((i) => i + 1), mood, quote: isQuote(text) };
  });
}

/** Uses the model's grouping when it checks out, and the splitter on the phone when it doesn't. */
export function toChapter(raw: RawChapter, groups: Group[] | null): Chapter {
  if (groups && !raw.verse) {
    const list = numberSentences(raw);
    if (problemWith(groups, list.length) === null) return { title: raw.title, beats: groupsToBeats(list, groups) };
  }
  return chapterToBeats(raw);
}
