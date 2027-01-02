import { describe, expect, it } from 'vitest';
import { fitSize, needMs, rowCounter } from './pace';

const LONG = '“Do not confuse it,” replied the constable, “with those chance dynamite outbreaks from Russia or from Ireland, which are really the outbreaks of oppressed, if mistaken, men. This is a vast philosophic movement, consisting of an outer and an inner ring. You might even call the outer ring the laity and the inner ring the priesthood.';

describe('4.3 A beat counts only when it was on screen long enough to read', () => {
  it('never under a second, and longer for more words', () => {
    expect(needMs('Oh.')).toBeGreaterThanOrEqual(1000);
    const five = needMs('one two three four five'), fifty = needMs(Array.from({ length: 50 }, () => 'word').join(' '));
    expect(fifty).toBeGreaterThan(five);
    // Nobody reads faster than about 460 words a minute, and a slow reader isn’t held back.
    expect((50 / fifty) * 60_000).toBeLessThanOrEqual(500); expect((50 / fifty) * 60_000).toBeGreaterThan(350);
  });
});

describe('18.5 The words always fit their screen', () => {
  it('breaks lines where a browser breaks them', () => {
    expect([rowCounter(LONG, 312)(22), rowCounter(LONG, 342)(22)]).toEqual([13, 12]);
    expect(rowCounter('one\ntwo\n\nthree', 300)(20)).toBe(4);
  });
  it('makes type smaller until the last line fits, and never larger than asked', () => {
    const rows = rowCounter(LONG, 312), s = fitSize(LONG, 312, 400, 22);
    expect(rows(s) * Math.round(s * 1.5)).toBeLessThanOrEqual(400);
    expect(s).toBeLessThan(22);
    expect(fitSize('Short.', 312, 400, 22)).toBe(22);
  });
  it('copes with long words and other alphabets', () => {
    expect(rowCounter('a'.repeat(200), 300)(20)).toBe(8);
    expect(rowCounter('बिल्ली किताब के पास बैठी है', 300)(20)).toBe(1);
    expect(rowCounter('猫'.repeat(40), 300)(20)).toBe(3);
  });
});
