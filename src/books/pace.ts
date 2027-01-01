import type { Chapter, Mood } from './types.ts';

/** How long a beat has to stay on screen before it counts as read. */
export const needMs = (text: string) => Math.max(1200, text.trim().split(/\s+/).length * 130);
/** What a calm reader needs, for "about 6 minutes". */
export const readMs = (text: string) => Math.max(2600, text.trim().split(/\s+/).length * 290);
export const AVERAGE_BEAT_MS = 11_000;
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

/** The largest type that fits the space, never larger than the reader asked for. */
export function fitSize(text: string, width: number, height: number, wanted: number, leading = 1.5): number {
  const lines = text.split('\n'), rows = (s: number) => lines.reduce((n, l) => n + Math.max(1, Math.ceil((l.length * s * 0.495) / width)), 0);
  let s = wanted;
  while (s > 15 && rows(s) * s * leading > height) s -= 0.5;
  return s;
}
