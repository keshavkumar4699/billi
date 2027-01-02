import { describe, expect, it } from 'vitest';
import { bend, dot, fill, group, keep, line, oval, words, type Art } from './draw';
import { HOME } from './pose';
import { idle } from './player';
import { drawCat } from './puppet';

const cat = (t: number) => drawCat('C2', idle(HOME, t, 1), { stage: 2, wear: ['scarf'] });
const count = (a: Art, was: Art = []): number => a.reduce((n, x, i) => n + (!x || x === was[i] ? 0 : 1 + (x.k === 'g' ? count(x.c, (was[i] as typeof x | undefined)?.c) : 0)), 0);

describe('15.3 Twelve drawings a second, and only what moved is drawn again', () => {
  it('gives back the same drawing when nothing moved', () => {
    const a = cat(1);
    expect(keep(a, cat(1))).toBe(a);
  });

  it('draws exactly the new picture, and keeps most of the old one', () => {
    let seen = cat(0), moved = 0, all = 0;
    for (let t = 1 / 12; t < 30; t += 1 / 12) {
      const now = cat(t), next = keep(seen, now);
      expect(next).toEqual(now);
      moved += count(next, seen); all += count(next);
      seen = next;
    }
    expect(moved).toBeGreaterThan(0);
    expect(moved / all).toBeLessThan(0.5);
  });

  it('notices every kind of change', () => {
    const was: Art = [fill('M0 0L1 1Z', '#111111'), line('M0 0L1 1', '#111111', 2), dot(0, 0, 4, '#111111'), oval(0, 0, 4, 2, '#111111'), words(0, 0, 9, 'hi', '#111111'), group([dot(1, 1, 1, '#111111')], 'translate(1 1)'), null];
    const now: Art[] = [
      [fill('M0 0L2 1Z', '#111111')], [fill('M0 0L1 1Z', '#222222')], [fill('M0 0L1 1Z', '#111111', 0.5)], [was[0], line('M0 0L1 1', '#111111', 3)], [was[0], line('M0 0L1 1', '#111111', 2, { dash: '2 2' })], [was[0], was[1], dot(0, 0, 5, '#111111')],
      [...was.slice(0, 3), oval(0, 0, 4, 3, '#111111')], [...was.slice(0, 4), words(0, 0, 9, 'ho', '#111111')], [...was.slice(0, 5), group([dot(1, 1, 1, '#111111')], 'translate(2 1)')], [...was.slice(0, 5), group([dot(1, 1, 2, '#111111')], 'translate(1 1)')],
      [...was.slice(0, 5), group([dot(1, 1, 1, '#111111')], 'translate(1 1)', { clip: 'M0 0Z' })], [...was.slice(0, 6), dot(0, 0, 1, '#111111')], [...was, dot(0, 0, 1, '#111111')],
    ];
    for (const art of now) { const all = [...art, ...was.slice(art.length)]; expect(keep(was, all)).not.toBe(was); expect(keep(was, all)).toEqual(all); }
    expect(keep(was, was.map((n) => n && { ...n }))).toBe(was);
  });
});

describe('1.3 Bending a body keeps every point of the artwork', () => {
  it('whatever digit a number starts with', () => {
    const d = 'M90 -98.5C9 9.25 -9 -90 99 0L9.5 -9Z';
    expect(bend(d, (x, y) => [x, y])).toBe(d);
    expect(bend(d, (x, y) => [x + 1, y * 2])).toBe('M91 -197C10 18.5 -8 -180 100 0L10.5 -18Z');
  });
});
