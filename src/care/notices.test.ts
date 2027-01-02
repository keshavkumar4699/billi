import { describe, expect, it } from 'vitest';
import { addDays, advance, dayKey, newCare, type Care } from './engine';
import { awake, planNotices, type Reader } from './notices';
import { REGIONS, liveSky, seasonSky } from './sky';
import { diaryLine, traitsOf } from './lore';

const noon = new Date(2027, 0, 10, 12, 0), D = '2027-01-10';
const reader = (care: Partial<Care> = {}, more: Partial<Omit<Reader, 'ctx'>> = {}, ctx: Partial<Reader['ctx']> = {}): Reader => ({
  cat: 'Miso', hour: 19, quiet: { from: 22, to: 8 }, ctx: { goal: 20, child: false, raining: false, coat: false, ...ctx },
  care: { ...newCare(D), ...care }, plan: { kind: 'reader', until: '2027-12-31' }, ...more,
});
const plan = (r: Reader, at = noon) => planNotices(r, at);
const keys = (r: Reader, at = noon) => plan(r, at).map((n) => `${n.key} ${n.at.getMonth() + 1}/${n.at.getDate()}`);
const say = (r: Reader, key: string, at = noon) => plan(r, at).find((n) => n.key === key)?.body;
const fed = { beatsToday: 20 };

describe('when a notification is sent', () => {
  it('warns on day 1 and day 6, says she is safe on day 7, and gives a week of notice', () => {
    // Day n is the day on which she has n missed days. Today she was read to, so the 11th is the first day missed.
    expect(keys(reader(fed))).toEqual(['waiting 1/12', 'sitterOffer 1/13', 'weak 1/17', 'shelter 1/18', 'loss 2/10', 'renews 12/28']);
    expect(keys(reader())[0]).toBe('waiting 1/11');
  });
  it('agrees with the care rules, day for day', () => {
    const r = reader(fed), on = (key: string) => dayKey(plan(r).find((n) => n.key === key)!.at), ctx = { ...r.ctx, paused: false }, state = (day: string) => advance(r.care, day, ctx).care;
    expect(state(on('waiting')).missed).toBe(1);
    expect(state(on('weak'))).toMatchObject({ missed: 6, place: 'home' });
    expect(state(on('shelter'))).toMatchObject({ place: 'shelter', shelterSince: on('shelter') });
    expect(state(addDays(on('loss'), 6)).place).toBe('shelter');
    expect(state(addDays(on('loss'), 7)).place).toBe('gone');
  });
  it('sends nothing between day 1 and day 6, and nothing for a day she has already been read to', () => {
    expect(keys(reader({ missed: 2, sitter: { on: false, days: 0, extra: 0 } }))[0]).toBe('weak 1/14');
    expect(keys(reader({ missed: 1, missedOn: D, beatsToday: 5, sitter: { on: false, days: 0, extra: 0 } }))[0]).toBe('weak 1/16');
    expect(keys(reader({ missed: 1, missedOn: D }))[0]).toBe('waiting 1/10');
  });
  it('doesn’t repeat day 1 to someone who reads a little every day but never clears the day they missed', () => {
    expect(keys(reader({ missed: 1, missedOn: '2027-01-06' })).join()).not.toContain('waiting');
  });
  it('sends one a day, apart from the loss warning', () => {
    for (const care of [{}, fed, { streak: 9 }, { missed: 3 }, { missed: 6 }, { sitter: { on: true, days: 2, extra: 0 } }]) {
      for (const kind of ['trial', 'reader'] as const) {
        const list = plan(reader(care, { plan: { kind, until: kind === 'trial' ? '2027-01-13' : '2027-01-14' } })).filter((n) => !n.always), days = list.map((n) => dayKey(n.at));
        expect(new Set(days).size).toBe(days.length);
        expect(new Set(list.map((n) => n.key)).size).toBe(list.length);
      }
    }
  });
  it('counts what has already gone out today', () => {
    expect(keys(reader({ missed: 1, missedOn: D }, { sent: { ready: D } }))[0]).not.toBe('waiting 1/10');
    expect(keys(reader({ missed: 1, missedOn: D }, { sent: { ready: '2027-01-09' } }))[0]).toBe('waiting 1/10');
  });
  it('keeps quiet hours', () => {
    expect(awake(23, { from: 22, to: 8 })).toBe(8);
    expect(awake(3, { from: 22, to: 8 })).toBe(8);
    expect(awake(21, { from: 22, to: 8 })).toBe(21);
    for (const n of plan(reader({}, { hour: 23 }))) expect(n.at.getHours()).toBeGreaterThanOrEqual(8);
  });
});

describe('what a notification says', () => {
  it('uses the document’s words for an adult', () => {
    const r = reader();
    expect(say(r, 'waiting')).toBe('Miso is waiting by your book.');
    expect(say(r, 'weak')).toBe('Miso is very weak. She goes to the shelter tomorrow, where a daily fee applies. Send her now?');
    expect(say(r, 'shelter')).toBe('Miso is safe at the shelter.');
    expect(say(r, 'loss')).toBe('Miso can only wait one more week.');
  });
  it('uses the document’s words in child mode, with no fee and no loss', () => {
    const r = reader({}, {}, { child: true });
    expect(say(r, 'waiting')).toBe('Miso is waiting by your book.');
    expect(say(r, 'weak')).toBe('Miso is very tired. Tomorrow she’ll rest at the shelter until you’re back.');
    expect(say(r, 'shelter')).toBe('Miso is safe at the shelter. Read for 3 days to bring her home.');
    expect(say(r, 'loss')).toBeUndefined();
    expect(plan(r).map((n) => n.body).join(' ')).not.toMatch(/fee|week|pay|die/);
  });
});

describe('notifications about the plan', () => {
  const trial = { kind: 'trial', until: '2027-01-13' } as const;
  it('go out on day 1 of the trial and on the day it ends', () => {
    expect(keys(reader(fed, { plan: trial }))).toEqual(['trialStarts 1/10', 'waiting 1/12', 'trialEnds 1/13']);
    // Met after the usual hour: the next morning. It is never said twice.
    const late = new Date(2027, 0, 10, 20, 30), early = new Date(2027, 0, 11, 8, 30);
    expect(keys(reader(fed, { plan: trial }), late)[0]).toBe('trialStarts 1/11');
    expect(keys(reader({ day: '2027-01-11' }, { plan: trial }), early)[0]).toBe('trialStarts 1/11');
    expect(keys(reader({ day: '2027-01-11' }, { plan: trial, sent: { trialStarts: D } }), early)[0]).toBe('waiting 1/12');
  });
  it('go out 3 days before a renewal, and when a plan lapses', () => {
    expect(say(reader(), 'renews')).toBe('Your plan renews in 3 days.');
    const r = reader(fed, { plan: { kind: 'plus', until: '2027-01-15', cancelled: true } });
    expect(say(r, 'renews')).toMatch(/ends in 3 days/);
    expect(keys(r)).toContain('lapsed 1/16');
  });
  it('announce nothing bad once it has lapsed', () => {
    expect(keys(reader({ missed: 3 }, { plan: { kind: 'none', until: '2027-01-01' } }))).toEqual([]);
    expect(keys(reader({ missed: 2, sitter: { on: false, days: 0, extra: 0 } }, { plan: { kind: 'plus', until: '2027-01-12', cancelled: true } })).map((k) => k.split(' ')[0])).toEqual(['lapsed']);
  });
});

describe('notifications about the sitter, her streak and the weather', () => {
  it('offer the sitter when she has been missed for two days, and only to a cat without a companion', () => {
    const saved = { ...fed, sitter: { on: false, days: 2, extra: 0 } };
    expect(keys(reader(saved))).toEqual(expect.arrayContaining(['waiting 1/12', 'sitterOffer 1/13', 'weak 1/17']));
    expect(keys(reader({ ...saved, missed: 2, beatsToday: 0 }, { sent: { sitterOffer: '2027-01-09' } })).join()).not.toContain('sitterOffer');
    expect(keys(reader(saved, {}, { friend: () => false })).join()).not.toContain('sitter');
  });
  it('say when the sitter starts and when the days run out, and hunger waits until then', () => {
    expect(keys(reader({ ...fed, sitter: { on: true, days: 2, extra: 0 } }))).toEqual(['sitterStarts 1/12', 'sitterDone 1/13', 'waiting 1/14', 'weak 1/19', 'shelter 1/20', 'loss 2/12', 'renews 12/28']);
  });
  it('say when a streak breaks', () => {
    // Fed, but not full, so there is no hunger to report that day.
    expect(say(reader({ beatsToday: 6, streak: 4 }), 'streak')).toBe('Your 4-day streak has ended. Miso kept your page.');
    expect(keys(reader({ beatsToday: 6, streak: 4 }))[0]).toBe('streak 1/11');
  });
  it('mention the weather only when it makes her ill', () => {
    const wet = { raining: true };
    expect(keys(reader({}, {}, wet))[0]).toBe('sick 1/11');
    for (const care of [fed, { indoors: true }]) expect(keys(reader(care, {}, wet)).join()).not.toContain('sick');
    expect(keys(reader({}, {}, { raining: true, coat: true })).join()).not.toContain('sick');
  });
  it('stay silent while a companion’s reader looks after her', () => { expect(keys(reader({}, {}, { friend: () => true }))).toEqual(['renews 12/28']); });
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
