import { describe, expect, it } from 'vitest';
import { fitSize, rowCounter } from './pace';

const LONG = '“Do not confuse it,” replied the constable, “with those chance dynamite outbreaks from Russia or from Ireland, which are really the outbreaks of oppressed, if mistaken, men. This is a vast philosophic movement, consisting of an outer and an inner ring. You might even call the outer ring the laity and the inner ring the priesthood.';

describe('fitting words on a page', () => {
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
