import { guessMood } from './mood.ts';
import type { Beat, Chapter, Mood, RawChapter } from './types.ts';

/** About what fits on a phone, in large type, without scrolling. */
const TARGET = 230;
/** A quotation may run longer than a normal beat to stay whole. */
const QUOTE_MAX = 420;
/** Sentences longer than this may break at a semicolon. */
const LONG = 300;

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
    if (next && isLowerCase(next.replace(/^[“‘(\[—]+/, '')[0])) { i = end - 1; continue; }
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

/** Very long sentences break at a semicolon or colon, for readers who lose the thread. */
function breakLong(s: string): string[] {
  if (s.length <= LONG) return [s];
  const parts: string[] = [];
  let rest = s;
  while (rest.length > LONG) {
    const cuts = [...rest.matchAll(/[;:]—?[”’]? /g)].map((m) => m.index + m[0].length)
      .filter((i) => i > 70 && rest.length - i > 50);
    if (!cuts.length) break;
    const cut = cuts.filter((i) => i <= TARGET + 30).pop() ?? cuts[0];
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut);
  }
  parts.push(rest);
  return parts;
}

/** Speech still open at the end of the text. A bare ’ may be an apostrophe, so only count it after punctuation. */
const openQuotes = (s: string) =>
  (s.match(/“/g) ?? []).length - (s.match(/”/g) ?? []).length +
  Math.max(0, (s.match(/‘/g) ?? []).length - (s.match(/[,.!?;:—…)]’/g) ?? []).length);

/** Groups sentences into beats of 1 to 3, paragraph by paragraph. They are counted from 0 through the whole text. */
export function groupProse(paragraphs: string[][]): number[][] {
  const out: number[][] = [];
  let current = '', held: number[] = [], n = 0;
  const flush = () => { if (held.length) out.push(held); current = ''; held = []; };

  for (const list of paragraphs) {
    const long = list.join(' ').length, short = long < 90;
    // Quick back-and-forth speech can share a beat. Anything else starts afresh.
    if (held.length && !(short && current.length + long < 170 && held.length + list.length <= 3)) flush();
    list.forEach((s, i) => {
      const joined = current ? current + (i === 0 ? '\n' : ' ') + s : s;
      const insideQuote = openQuotes(current) > 0;
      const fits = joined.length <= (insideQuote ? QUOTE_MAX : TARGET) && (held.length < 3 || insideQuote);
      if (held.length && !fits) { flush(); current = s; } else current = joined;
      held.push(n++);
    });
    if (!short) flush();
  }
  flush();
  return out;
}

function proseBeats(paragraphs: string[]): string[] {
  const lists = paragraphs.map(sentences), all = lists.flat(), first = new Set<number>();
  let n = 0;
  for (const l of lists) { first.add(n); n += l.length; }
  return groupProse(lists).map((g) => g.reduce((t, k, i) => (i ? t + (first.has(k) ? '\n' : ' ') + all[k] : all[k]), ''));
}

/** Verse keeps its lines. A stanza is a beat, and a long stanza breaks at punctuation. */
function verseBeats(stanzas: string[]): string[] {
  return stanzas.flatMap((st) => {
    const lines = st.split('\n');
    if (lines.length <= 5) return [st];
    const out: string[] = [];
    let cur: string[] = [];
    lines.forEach((line, i) => {
      cur.push(line);
      const left = lines.length - i - 1;
      if (left >= 2 && ((cur.length >= 3 && /[.!?;:]”?$/.test(line)) || cur.length >= 6)) {
        out.push(cur.join('\n')); cur = [];
      }
    });
    if (cur.length) out.push(cur.join('\n'));
    return out;
  });
}

export const isQuote = (s: string) => /^[“‘]/.test(s) && /[”’]$/.test(s) && s.length > 60;

export function chapterToBeats(raw: RawChapter): Chapter {
  const paras = raw.paragraphs
    .map((p) => (raw.verse ? p.split('\n').map(typography).join('\n').trim() : typography(p.replace(/\n/g, ' '))))
    .filter(Boolean);
  let mood: Mood = 'calm';
  const beats: Beat[] = (raw.verse ? verseBeats(paras) : proseBeats(paras)).map((text) => {
    mood = guessMood(text, mood);
    const beat: Beat = { text, mood };
    if (isQuote(text)) beat.quote = true;
    return beat;
  });
  return { title: raw.title, beats };
}

/** The product spec's check: every word appears once, in order, and none is added. */
export function sameWords(paragraphs: string[], beats: Beat[]): boolean {
  const flat = (s: string) => typography(s.replace(/\n/g, ' ')).replace(/\s+/g, '');
  return paragraphs.map(flat).join('') === beats.map((b) => b.text.replace(/\s+/g, '')).join('');
}
