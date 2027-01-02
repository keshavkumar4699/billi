import { guessMood } from './mood.ts';
import type { Beat, Chapter, Mood, RawChapter } from './types.ts';

/** What one screen holds. The words stay large, so this is little on purpose. */
export const SCREEN = {
  /** At most this many sentences, unless they are one quote. */
  sentences: 3,
  /** Sentences share a screen while they fit in this many letters, which is about 30 words. */
  letters: 175,
  /** A longer sentence pauses where its author did, and goes on over the next screen. */
  long: 190,
  /** One whole quote may run on to this, and to twice as many sentences. */
  quote: 320,
  /** What a screen looks best with. */
  ideal: 115,
} as const;

const ABBREVIATIONS = new Set(
  'mr mrs ms dr st sr jr prof rev hon capt col gen lt sgt vs etc no vol fig messrs mme mlle esq viz e.g i.e a.m p.m'.split(' '),
);
const SAID =
  /^(?:[\w’'.]+\s+){0,4}(?:said|says|cried|thought|asked|replied|exclaimed|remarked|shouted|answered|went on|added|continued|murmured|whispered|repeated|began|observed|returned|interrupted|muttered|growled|called)\b/i;

/** Straight quotes and double hyphens become typographic ones. Words never change. */
export function typography(s: string): string {
  return s
    .replace(/\r/g, '')
    .replace(/_/g, '')
    .replace(/\s*--+\s*/g, '—')
    .replace(/`/g, "'")
    .replace(/(^|[\s(\[—“])'(?=(?:tis|twas|twere|em|till|cause|bout)\b)/gi, '$1’')
    .replace(/—'(?=\s|$)/g, '—’')
    .replace(/(^|[\s(\[—“])'/g, '$1‘')
    .replace(/'/g, '’')
    .replace(/—"(?=\s|$)/g, '—”')
    .replace(/(^|[\s(\[—‘])"/g, '$1“')
    .replace(/"/g, '”')
    .replace(/\.\.\.+/g, '…')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

/** Scripts without capitals, such as Devanagari, are never "lower case" here. */
const isLowerCase = (ch: string | undefined) => !!ch && ch === ch.toLowerCase() && ch !== ch.toUpperCase();

/** Splits a paragraph into sentences. Joining the result gives the paragraph back. */
export function sentences(paragraph: string): string[] {
  const text = paragraph.replace(/\s+/g, ' ').trim();
  const out: string[] = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    // The danda ends sentences in Hindi and many other Indian languages.
    if (!'.!?…।॥'.includes(text[i])) continue;
    let end = i + 1;
    while (end < text.length && '.!?…।॥”’)]'.includes(text[end])) end++;
    if (end < text.length && text[end] !== ' ') continue;
    const next = text.slice(end + 1);
    if (next && next[0] !== '(' && isLowerCase(next.replace(/^[“‘(\[—]+/, '')[0])) { i = end - 1; continue; }
    if (text[i] === '.') {
      const word = text.slice(start, i).split(/[\s(“‘—]/).pop()!.toLowerCase();
      if (ABBREVIATIONS.has(word) || /^[a-z]$/.test(word)) { if (word !== 'i') { i = end - 1; continue; } }
    }
    // “Oh dear!” Alice said: the speaker belongs to the speech.
    if (/[”’]$/.test(text.slice(start, end)) && SAID.test(next)) { i = end - 1; continue; }
    out.push(text.slice(start, end));
    start = end + 1;
    i = end;
  }
  if (start < text.length) out.push(text.slice(start));
  return out.flatMap(breakLong);
}

/** A comma before one of these is a place to breathe. Any other comma may be part of a list. */
const BREATHE = /^(?:[“‘(]|(?:and|but|or|nor|for|so|yet|when|whenever|while|which|who|whom|whose|as|if|because|since|until|till|though|although|where|wherever|that|with|without|then|not|before|after|unless|whether|like|just|even)\b)/i;
const uneven = (letters: number) => ((letters - SCREEN.ideal) / SCREEN.ideal) ** 2;

/** A very long sentence becomes phrases of about one screen each. The pauses are the author's own: a dash, a semicolon, a comma. */
function breakLong(s: string): string[] {
  if (s.length <= SCREEN.long) return [s];
  const cuts: [at: number, cost: number][] = [[0, 0]];
  for (const m of s.matchAll(/[;:,)][”’]? +|—(?=[^\s”’])|[.!?][”’] +(?=\()/g)) {
    const at = m.index + m[0].length;
    cuts.push([at, m[0][0] !== ',' ? 0 : BREATHE.test(s.slice(at)) ? 0.3 : 0.9]);
  }
  cuts.push([s.length, 0]);
  const best = [0], from = [0];
  for (let j = 1; j < cuts.length; j++) {
    best[j] = Infinity;
    for (let i = j - 1; i >= 0; i--) {
      const len = cuts[j][0] - cuts[i][0], cost = best[i] + cuts[j][1] + uneven(len) + (len > SCREEN.long ? 2 : 0) + (len < 40 && !/[.!?][”’]? $/.test(s.slice(0, cuts[j][0])) ? 1.5 : 0);
      if (cost < best[j]) { best[j] = cost; from[j] = i; }
    }
  }
  const parts: string[] = [];
  for (let j = cuts.length - 1; j > 0; j = from[j]) parts.unshift(s.slice(cuts[from[j]][0], cuts[j][0]).trim());
  return parts;
}

/** What goes back between two parts of a paragraph. A dash has no space after it. */
export const gap = (before: string) => (/[^\s]—$/.test(before) ? '' : ' ');

/** Speech still open at the end of the text. A bare ’ may be an apostrophe, so only count it after punctuation. */
const openQuotes = (s: string) =>
  (s.match(/“/g) ?? []).length - (s.match(/”/g) ?? []).length +
  Math.max(0, (s.match(/‘/g) ?? []).length - (s.match(/[,.!?;:—…)]’/g) ?? []).length);

/** One person speaking, from the first mark to the last. */
const wholeSpeech = (s: string) => /^“[^“”]*”$/.test(s) || /^‘[^‘”“]*[,.!?…—]’$/.test(s);

/**
 * Groups sentences into beats of 1 to 3, counted from 0 through the whole text. Of all the ways to do it, this takes the one
 * with the most even screens: no speech is cut in half without need, and no word or two is left on a screen of its own.
 */
export function groupProse(paragraphs: string[][]): number[][] {
  const all: { s: string; p: number; first: boolean; last: boolean; open: boolean; short: boolean }[] = [];
  paragraphs.forEach((list, p) => {
    const short = list.join(' ').length < 95;
    let said = '';
    list.forEach((s, i) => { all.push({ s, p, first: i === 0, last: i === list.length - 1, open: openQuotes(said) > 0, short }); said += s; });
  });
  const unfinished = (s: string) => !/[.!?…।॥][”’)\]]*$/.test(s), best = [0], from = [0];
  for (let end = 1; end <= all.length; end++) {
    best[end] = Infinity;
    let text = '', short = true;
    for (let start = end - 1; start >= 0 && end - start <= SCREEN.sentences * 2; start--) {
      const a = all[start], b = all[end - 1], n = end - start, mixed = a.p !== b.p;
      text = text ? a.s + (a.last ? '\n' : gap(a.s)) + text : a.s; short &&= a.short;
      const speech = n > 1 && !mixed && text.length <= SCREEN.quote && wholeSpeech(text);
      const fits = n === 1 || speech || (n <= SCREEN.sentences && text.length <= SCREEN.letters);
      // Quick back-and-forth speech can share a screen. Anything else starts afresh with its paragraph.
      if (!fits || (mixed && !(short && a.first && b.last && text.length <= 150))) continue;
      const cost = best[start] + (speech ? 0.15 : uneven(text.length)) + (a.open ? 0.5 : 0) + (n > 1 && unfinished(b.s) ? 0.6 : 0) + (mixed ? 0.15 * (b.p - a.p) : 0);
      if (cost < best[end]) { best[end] = cost; from[end] = start; }
    }
  }
  const out: number[][] = [];
  for (let end = all.length; end > 0; end = from[end]) out.unshift(Array.from({ length: end - from[end] }, (_, i) => from[end] + i));
  return out;
}

type Cut = { text: string; para: boolean };
function proseBeats(paragraphs: string[]): Cut[] {
  const lists = paragraphs.map(sentences), all = lists.flat(), first = new Set<number>();
  let n = 0;
  for (const l of lists) { first.add(n); n += l.length; }
  return groupProse(lists).map((g) => ({ text: g.reduce((t, k, i) => (i ? t + (first.has(k) ? '\n' : gap(all[k - 1])) + all[k] : all[k]), ''), para: first.has(g[0]) }));
}

/** Verse keeps its lines, four to a screen at most. A longer stanza breaks where a sentence or a line of thought ends. */
function verseBeats(stanzas: string[]): Cut[] {
  return stanzas.flatMap((st) => {
    const lines = st.split('\n'), out: string[] = [];
    let cur: string[] = [];
    lines.forEach((line, i) => {
      cur.push(line);
      const left = lines.length - i - 1;
      if (left && (cur.length === 4 || (cur.length >= 2 && left % 4 === 0 && /[.!?;:]”?$/.test(line)) || (cur.length === 3 && left >= 2 && /[.!?;:]”?$/.test(line)))) { out.push(cur.join('\n')); cur = []; }
    });
    out.push(cur.join('\n'));
    return out.map((text, i) => ({ text, para: i === 0 }));
  });
}

export const isQuote = (s: string) => /^[“‘]/.test(s) && /[”’]$/.test(s) && s.length > 60;

export function chapterToBeats(raw: RawChapter): Chapter {
  const paras = raw.paragraphs
    .map((p) => (raw.verse ? p.split('\n').map(typography).join('\n').trim() : typography(p.replace(/\n/g, ' '))))
    .filter(Boolean);
  let mood: Mood = 'calm';
  const beats: Beat[] = (raw.verse ? verseBeats(paras) : proseBeats(paras)).map(({ text, para }) => {
    mood = guessMood(text, mood);
    const beat: Beat = { text, mood };
    if (isQuote(text)) beat.quote = true;
    if (para) beat.para = true;
    return beat;
  });
  return { title: raw.title, beats, ...(raw.verse ? { verse: true } : {}) };
}

/** The product spec's check: every word appears once, in order, and none is added. */
export function sameWords(paragraphs: string[], beats: Beat[]): boolean {
  const flat = (s: string) => typography(s.replace(/\n/g, ' ')).replace(/\s+/g, '');
  return paragraphs.map(flat).join('') === beats.map((b) => b.text.replace(/\s+/g, '')).join('');
}
