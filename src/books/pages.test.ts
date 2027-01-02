import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { unpack } from './packed';
import { layPages, pageRows, pageWith, paragraphs } from './pages';

/* "Full page: available at any point." It is one page of the book, never the whole chapter at once. */
const book = (id: string) => unpack(JSON.parse(readFileSync(new URL(`../../assets/library/${id}.json`, import.meta.url), 'utf8')));
const phone = { width: 310, height: 590, size: 17, line: 28, head: 3 }, rows = Math.floor(590 / 28);

describe('4.11 The full page is one page of the book', () => {
  it.each(['alice', 'persuasion', 'innocence', 'tales'])('of %s holds one printed page, with nothing to scroll', (id) => {
    for (const c of book(id).chapters) { const s = { ...phone, verse: c.verse }; for (const p of layPages(c.beats, s)) if (p.to - p.from > 1) expect(pageRows(c.beats, p, s)).toBeLessThanOrEqual(rows); }
  });
  it('splits a chapter into many pages, each beat on exactly one', () => {
    const { beats } = book('alice').chapters[0], pages = layPages(beats, phone);
    expect(pages.length).toBeGreaterThan(8);
    expect(pages[0].from).toBe(0);
    pages.forEach((p, i) => expect(p.to).toBe(pages[i + 1]?.from ?? beats.length));
  });
  it('holds about as much as a paperback page', () => {
    const { beats } = book('persuasion').chapters[3], pages = layPages(beats, phone).slice(1, -1), n = pages.map((p) => beats.slice(p.from, p.to).reduce((k, b) => k + b.text.length, 0)).sort((a, b) => a - b);
    expect(n[n.length >> 1]).toBeGreaterThan(550);
    expect(n[n.length >> 1]).toBeLessThan(1100);
  });
  it('opens where the reader is', () => {
    const pages = [{ from: 0, to: 8 }, { from: 8, to: 15 }, { from: 15, to: 21 }];
    expect([0, 7, 8, 20, 21].map((b) => pageWith(pages, b))).toEqual([0, 0, 1, 2, 2]);
  });
  it('keeps the author’s paragraphs', () => {
    const { beats } = book('alice').chapters[0], all = paragraphs(beats, { from: 0, to: beats.length });
    expect(all.length).toBeLessThan(beats.length * 0.6);
    expect(all.flatMap((p) => p.beats)).toEqual(beats.map((_, i) => i));
    // A page that starts in the middle of a paragraph isn’t indented.
    const inside = beats.findIndex((b, i) => i > 0 && !b.para);
    expect(paragraphs(beats, { from: inside, to: inside + 4 })[0].fresh).toBe(false);
  });
  it('knows a poem from a story', () => {
    for (const c of book('innocence').chapters) expect(c.verse).toBe(true);
    for (const id of ['alice', 'persuasion', 'buster', 'tales']) for (const c of book(id).chapters) expect(c.verse).toBeUndefined();
  });
  it('gives a book from before paragraphs were marked one for each beat', () => {
    const old = [{ text: 'One.', mood: 'calm' as const }, { text: 'Two.', mood: 'calm' as const }];
    expect(paragraphs(old, { from: 0, to: 2 })).toHaveLength(2);
  });
});
