import type { Chapter, Mood } from './types.ts';

/** How long a beat has to stay on screen before it counts as read. */
export const needMs = (text: string) => Math.max(1200, text.trim().split(/\s+/).length * 130);
/** What a calm reader needs, for "about 6 minutes". */
export const readMs = (text: string) => Math.max(2600, text.trim().split(/\s+/).length * 290);
/** One beat with its swipe, for a book that isn't open. Most take 6 or 7 seconds to read. */
export const AVERAGE_BEAT_MS = 8_000;
export const minutes = (ms: number) => { const m = Math.round(ms / 60_000); return m < 1 ? 'under a minute' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };

const PULL: Record<Mood, number> = { sad: 3, inspired: 3, scared: 2.4, tense: 2, happy: 1.4, curious: 0.5, calm: 0, sleepy: 0 };
/** The most moving beat of a chapter: a strong mood, with strong moods around it. */
export function peakOf(c: Chapter): number {
  let best = -1, at = -1;
  c.beats.forEach((b, i) => {
    if (i < 3) return;
    const near = [-2, -1, 1, 2].reduce((n, d) => n + (c.beats[i + d] ? PULL[c.beats[i + d].mood] : 0), 0);
    const score = PULL[b.mood] * 2 + near + (b.quote ? 2 : 0) + Math.min(1, b.text.length / 300);
    if (score > best) { best = score; at = i; }
  });
  return best > 7 ? at : -1;
}

/** How wide Literata's letters are, in hundredths of the type size. */
const LETTERS: Record<number, string> = {
  24: "'", 31: 'j', 33: '!(),.:;[]i‘’ïî·°', 34: 'l', 35: '-', 39: '"f', 40: 't', 41: '1I', 43: '/', 45: '*s', 47: '_r', 49: 'z', 51: '257c–ç', 52: '9e“”éèêë', 54: '36?aàâä',
  55: '48£', 56: '$Jg', 57: 'xy', 58: '+0<=>', 59: 'ovöô', 60: 'PSq', 61: 'Fbdk', 62: 'p§', 63: 'uüûù', 64: 'EL', 66: 'BZhnñ', 67: '#', 70: 'C', 71: 'XY', 72: 'R', 73: 'A', 74: 'TV', 75: 'GK',
  76: 'DOQ', 80: 'æ', 81: '&U', 83: 'N', 84: 'H', 85: '%@', 86: 'w', 88: '…', 91: 'œ', 97: 'm', 100: 'M—', 109: 'W',
};
const WIDTH = new Map(Object.entries(LETTERS).flatMap(([w, set]) => [...set].map((c) => [c, Number(w)] as const))), SPACE = 20;
/** Marks that sit on another letter take no room. Chinese and Japanese letters are square. */
const widthOf = (c: string) => WIDTH.get(c) ?? (/\p{M}/u.test(c) ? 0 : c >= '\u2E80' ? 100 : 62);
const span = (s: string) => { let n = 0; for (const c of s) n += widthOf(c); return n; };

/** How many lines the words take at each size, broken where a screen breaks them: at spaces, and after dashes. */
export function rowCounter(text: string, width: number): (size: number) => number {
  const lines = text.split('\n').map((l) => l.trim().split(/\s+/).flatMap((w) => (w.match(/[^—-]+[—-]*|[—-]+/g) ?? []).map((p, i) => [span(p), i ? 0 : SPACE] as const)));
  return (size) => {
    const room = (width / size) * 100;
    return lines.reduce((rows, parts) => {
      let x = 0, n = 1;
      for (const [w, gap] of parts) {
        if (x > 0 && x + gap + w > room) { n++; x = w; } else x += (x > 0 ? gap : 0) + w;
        if (x > room) { n += Math.ceil(x / room) - 1; x %= room; }
      }
      return rows + n;
    }, 0);
  };
}

/** The largest type that fits the space, never larger than the reader asked for. */
export function fitSize(text: string, width: number, height: number, wanted: number, leading = 1.5): number {
  const rows = rowCounter(text, width);
  let s = wanted;
  while (s > 15 && rows(s) * Math.round(s * leading) > height) s -= 0.5;
  return s;
}

/** How long a beat takes to slide into place. */
export const TURN_MS = 230;
/** When her mood may start, counted from the turn: 0.3 seconds after the beat settles. After a quick swipe, one beat has to stay for a second first. */
export const moodAfter = (stayed: number) => (stayed < 1000 ? 1000 : TURN_MS + 300);
