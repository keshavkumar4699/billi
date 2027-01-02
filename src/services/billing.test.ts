import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { LIMITS } from '../state/store';
import { NEW_CAT, PLANS } from './billing';

vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));

/** Everything a reader can see: the words inside the app's own code. */
const src = new URL('../', import.meta.url), texts = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.')).map((f) => [f, readFileSync(new URL(f, src), 'utf8')] as const);

describe('10.1 There are no coins', () => {
  it('and nothing in the app speaks of any', () => { for (const [file, text] of texts) expect(text, file).not.toMatch(/\b(coins?|gems?|diamonds?|credits?)\b/i); });
});

describe('10.3 Two plans, by the month or the year', () => {
  it('Reader', () => { expect(PLANS.reader).toMatchObject({ month: '$4.99', year: '$49.99', digital: [4, 48], scans: [1, 9] }); });
  it('Reader Plus', () => { expect(PLANS.plus).toMatchObject({ month: '$9.99', year: '$99.99', digital: [12, 144], scans: [2, 18] }); });
  it('a year holds twelve months of books', () => { for (const k of ['reader', 'plus'] as const) { expect(LIMITS[k]).toBe(PLANS[k].digital[0]); expect(PLANS[k].digital[1]).toBe(LIMITS[k] * 12); } });
});

describe('10.5 A new cat costs $10', () => { it('whichever one it is', () => { expect(NEW_CAT).toBe('$10'); }); });
