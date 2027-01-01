import { describe, expect, it } from 'vitest';
import { newCare, type Care } from './engine';
import { awake, planNotices, type Reader } from './notices';
import { REGIONS, liveSky, seasonSky } from './sky';
import { diaryLine, traitsOf } from './lore';

const noon = new Date(2027, 0, 10, 12, 0);
const reader = (care: Partial<Care> = {}, more: Partial<Reader> = {}): Reader => ({
  cat: 'Miso', child: false, goal: 20, hour: 19, quiet: { from: 22, to: 8 },
  care: { ...newCare('2027-01-10'), ...care }, plan: { kind: 'reader', until: '2027-12-31' }, ...more,
});
const keys = (r: Reader) => planNotices(r, noon).map((n) => `${n.key} ${n.at.getMonth() + 1}/${n.at.getDate()}`);

describe('notifications', () => {
  it('warns on day 1 and day 6, then says she is safe, then gives a week of notice', () => {
    expect(keys(reader({ beatsToday: 20 }))).toEqual(['waiting 1/11', 'weak 1/16', 'shelter 1/18', 'loss 2/10', 'renews 12/28']);
  });
  it('counts today when nothing has been read yet', () => {
    expect(keys(reader())[0]).toBe('waiting 1/10');
  });
  it('never mentions fees or loss in child mode', () => {
    const list = planNotices(reader({ beatsToday: 20 }, { child: true }), noon);
    expect(list.some((n) => n.key === 'loss')).toBe(false);
    expect(list.map((n) => n.body).join(' ')).not.toMatch(/fee|week/);
    expect(list.find((n) => n.key === 'shelter')!.body).toContain('Read for 3 days');
  });
  it('sends at most one a day, apart from the loss warning', () => {
    const list = planNotices(reader({ streak: 9, missed: 0 }), noon);
    const days = list.filter((n) => !n.always).map((n) => n.at.toDateString());
    expect(new Set(days).size).toBe(days.length);
  });
  it('keeps quiet hours', () => {
    expect(awake(23, { from: 22, to: 8 })).toBe(8);
    expect(awake(3, { from: 22, to: 8 })).toBe(8);
    expect(awake(21, { from: 22, to: 8 })).toBe(21);
    for (const n of planNotices(reader({}, { hour: 23 }), noon)) expect(n.at.getHours()).toBeGreaterThanOrEqual(8);
  });
  it('announces nothing bad once the plan has lapsed', () => {
    expect(keys(reader({ missed: 3 }, { plan: { kind: 'none', until: '2027-01-01' } }))).toEqual([]);
  });
  it('says a cancelled plan ends, not that it renews, and nothing bad after that', () => {
    const list = planNotices(reader({ beatsToday: 20 }, { plan: { kind: 'plus', until: '2027-01-15', cancelled: true } }), noon);
    expect(list.map((n) => n.key)).toEqual(['waiting', 'renews']);
    expect(list[1].body).toMatch(/ends in 3 days/);
  });
  it('lets the sitter days run out before hunger counts', () => {
    const on = reader({ beatsToday: 20, sitter: { on: true, days: 2, extra: 0 } });
    expect(keys(on)).toContain('weak 1/18');
  });
});

describe('weather', () => {
  it('gives every region twelve months', () => { for (const r of REGIONS) expect(r.months, r.id).toMatch(/^[wpscr]{12}$/); });
  it('is the same all day, and wet about half the time in the monsoon', () => {
    const july = Array.from({ length: 31 }, (_, i) => seasonSky(`2027-07-${String(i + 1).padStart(2, '0')}`, 'north-india').weather);
    expect(seasonSky('2027-07-04', 'north-india')).toEqual(seasonSky('2027-07-04', 'north-india'));
    const wet = july.filter((w) => w === 'rain').length;
    expect(wet).toBeGreaterThan(8); expect(wet).toBeLessThan(24);
  });
  it('turns the seasons round in the south', () => {
    const count = (south: boolean) => Array.from({ length: 28 }, (_, i) => seasonSky(`2027-01-${String(i + 1).padStart(2, '0')}`, 'north', south).weather).filter((w) => w === 'summer').length;
    expect(count(false)).toBe(0); expect(count(true)).toBeGreaterThan(20);
  });
  it('reads live weather codes', () => {
    expect(liveSky(63, 18, 7, false).weather).toBe('rain');
    expect(liveSky(73, 0, 1, false).weather).toBe('winter');
    expect(liveSky(0, 34, 6, false).weather).toBe('summer');
    expect(liveSky(1, 18, 4, false).weather).toBe('spring');
    expect(liveSky(1, 18, 4, true).weather).toBe('clear');
  });
});

describe('her character', () => {
  it('comes from what was read most', () => {
    expect(traitsOf({ mystery: 40, poetry: 90, science: 3 }).map((t) => t.word)).toEqual(['Dreamy', 'Inquisitive']);
  });
  it('fills in the diary', () => { expect(diaryLine('goal', '2027-01-10', { n: 20 })).not.toContain('{'); });
});
