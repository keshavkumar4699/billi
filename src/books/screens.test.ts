import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fitScreens, groupsToBeats, numberSentences, problemWith, toChapter, type Group } from './group';
import { unpack } from './packed';
import { SCREEN, chapterToBeats, groupProse, sentences } from './split';
import type { BookMeta } from './types';

/* "Beat: 1 to 3 sentences that complete a thought. A memorable quote stays whole, even if it runs longer." */
const book = (id: string) => unpack(JSON.parse(readFileSync(new URL(`../../assets/library/${id}.json`, import.meta.url), 'utf8'))).chapters.flatMap((c) => c.beats);
const LIBRARY = JSON.parse(readFileSync(new URL('../../assets/library/index.json', import.meta.url), 'utf8')) as BookMeta[];
const words = (s: string) => s.split(/\s+/).length;
const s = (n: number, text = 'This is a short sentence.') => Array.from({ length: n }, () => text);

describe('4.1 One screen holds 1 to 3 sentences, and more only for a quote', () => {
  it.each(LIBRARY.filter((b) => b.genre !== 'poetry').map((b) => b.id))('%s never shows more than 3 sentences, unless it is a quote', (id) => {
    for (const { text, quote } of book(id)) {
      if (!quote) expect(sentences(text.replace(/\n/g, ' ')).length, text).toBeLessThanOrEqual(SCREEN.sentences);
      expect(text.length, text).toBeLessThanOrEqual(quote ? SCREEN.quote : 260);
    }
  });
  it.each(LIBRARY.map((b) => b.id))('%s has about 20 words on a usual screen, and rarely more than 40', (id) => {
    const n = book(id).map((b) => words(b.text)).sort((a, b) => a - b);
    expect(n[n.length >> 1]).toBeLessThanOrEqual(25);
    expect(n[Math.floor(n.length * 0.97)]).toBeLessThanOrEqual(42);
  });
  it('shows a poem four lines at a time at most', () => { for (const { text } of book('innocence')) expect(text.split('\n').length).toBeLessThanOrEqual(5); });
});

describe('4.1 A screen completes a thought', () => {
  it('puts short ones together, 3 at most', () => { expect(groupProse([s(7)]).map((g) => g.length)).toEqual(expect.arrayContaining([3])); for (const g of groupProse([s(7)])) expect(g.length).toBeLessThanOrEqual(3); });
  it('gives a longer one a screen of its own', () => {
    const long = 'The lamp at the end of the lane was lit every evening by the same quiet man, who never once looked up at the window.';
    expect(groupProse([[long, long, long]])).toEqual([[0], [1], [2]]);
  });
  it('doesn’t leave two words alone when they fit with the line before', () => {
    const a = 'The lamp at the end of the lane was lit every evening by the same quiet man with the long green coat.', b = 'He never looked up at the window, though she was always there.';
    expect(groupProse([[a, b, 'Not once.']])).toEqual([[0], [1, 2]]);
  });
  it('keeps one whole quote together past the usual length', () => {
    const q = '“I have been waiting for you all evening. I waited the evening before that one too. I would wait again tomorrow, and I would not mind it at all. A book is patient. It has nowhere else to be.”';
    expect(q.length).toBeGreaterThan(SCREEN.letters);
    expect(chapterToBeats({ title: '', paragraphs: [q] }).beats).toEqual([expect.objectContaining({ text: q, quote: true })]);
  });
  it('lets a very long sentence pause where its author did', () => {
    const t = 'She walked down to the water before the others were awake, because the boats went out early; and when she had counted them all, and found the blue one missing, she sat down on the wall to wait, which was not a thing she often did.';
    const parts = sentences(t);
    expect(parts.length).toBe(2);
    expect(parts.join(' ')).toBe(t);
    for (const p of parts) expect(p).toMatch(/[,;:.]$/);
  });
});

describe('14.7 Whatever the model answers, every sentence is there once and in order', () => {
  const raw = { title: 'One', paragraphs: [s(8, 'The rain had stopped by the time she reached the door of the old shop.').join(' ')] };
  const list = numberSentences(raw), all = (quote: boolean): Group[] => [{ sentences: list.map((x) => x.n), mood: 'sad', quote }];
  it('is cut to size when a beat holds too much, with no sentence lost', () => {
    const fitted = fitScreens(list, all(false));
    expect(problemWith(fitted, 8)).toBeNull();
    for (const g of fitted) expect(g).toMatchObject({ mood: 'sad', quote: false });
    for (const b of groupsToBeats(list, all(false))) expect(sentences(b.text).length).toBeLessThanOrEqual(3);
  });
  it('can’t put a whole page on one screen by calling it a quote', () => { expect(fitScreens(list, all(true)).length).toBeGreaterThan(1); });
  it('keeps a real quote of four sentences whole', () => {
    const q = numberSentences({ title: '', paragraphs: ['“One can wait. One can hope. One can read. And one can sleep.”'] });
    expect(groupsToBeats(q, [{ sentences: [1, 2, 3, 4], mood: 'inspired', quote: true }])).toEqual([{ text: '“One can wait. One can hope. One can read. And one can sleep.”', mood: 'inspired', quote: true, para: true }]);
  });
  it('falls back to the splitter when a sentence is missing', () => { expect(toChapter(raw, [{ sentences: [1, 3], mood: 'sad', quote: false }]).beats.length).toBeGreaterThan(2); });
});
