import { MOODS, type Beat, type BookText } from './types.ts';

/** A book as it is stored: the words, the mood as a number, then 1 for a quote and 2 for the start of a paragraph, added together. */
export type Packed = { title: string; beats: [text: string, mood: number, marks?: number][]; verse?: 1 }[];

const marksOf = (b: Beat) => (b.quote ? 1 : 0) + (b.para ? 2 : 0);
export const pack = (b: BookText): Packed => b.chapters.map((c) => ({ title: c.title, beats: c.beats.map((x) => { const m = marksOf(x), at = MOODS.indexOf(x.mood); return m ? [x.text, at, m] : [x.text, at]; }), ...(c.verse ? { verse: 1 } : {}) }));
export const unpack = (p: Packed): BookText => ({
  chapters: p.map((c) => ({ title: c.title, ...(c.verse ? { verse: true } : {}), beats: c.beats.map(([text, mood, m = 0]) => ({ text, mood: MOODS[mood], ...(m & 1 ? { quote: true } : {}), ...(m & 2 ? { para: true } : {}) })) })),
});
