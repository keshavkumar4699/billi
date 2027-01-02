import { describe, expect, it } from 'vitest';
import {
  RULES, addDays, advance, bringHome, closeness, condition, daysLeft, goalShare, happiness, isShy, newCare, readBeat, sendToShelter, shelterDays, shelterFee, stageOf,
  type Care, type CareEvent, type Context,
} from './engine';

const ctx: Context = { goal: 20, child: false, paused: false, rains: () => false, coat: false };
const child = { ...ctx, child: true };
const D = '2027-01-01';
const NO_SITTER = { on: false, days: 0, extra: 0 };

function read(care: Care, n: number, c: Context = ctx) {
  const events: CareEvent[] = [];
  for (let i = 0; i < n; i++) {
    const s = readBeat(care, c, 5000);
    care = s.care;
    events.push(...s.events);
  }
  return { care, events };
}
const away = (n: number, c = ctx, from = newCare(D)) => advance(from, addDays(D, n), c);
/** What she is like on each morning while nobody reads. */
const days = (n: number, c = ctx, from = newCare(D)) => Array.from({ length: n }, (_, i) => away(i + 1, c, from).care);

describe('5.1 Fewer than 5 beats is a missed day', () => {
  it('0 to 4 count as missed, 5 do not', () => {
    for (let n = 0; n <= 4; n++) expect(away(1, ctx, read(newCare(D), n).care).care.missed, `${n} beats`).toBe(1);
    expect(away(1, ctx, read(newCare(D), 5).care).care.missed).toBe(0);
  });
});

describe('5.2 From 5 beats on, her belly fills by the share of the goal', () => {
  it.each(RULES.goals)('with a goal of %i', (goal) => {
    const c = { ...ctx, goal };
    for (const n of [5, goal / 4, goal / 2, goal - 1]) { const { care } = read(newCare(D), n, c); expect(goalShare(care, goal)).toBeCloseTo(n / goal); expect(away(1, c, care).care.missed).toBe(0); }
  });
  it('says so at the fifth beat, at the half and at the full goal', () => { expect(read(newCare(D), 25).events).toEqual(['safe', 'half', 'goal']); });
  it('leaves earlier missed days where they are', () => { expect(read({ ...newCare(D), missed: 3 }, 19).care.missed).toBe(3); });
});

describe('5.3 A full goal fills her belly and clears every missed day', () => {
  it('goals are 20, 40 or 80 beats', () => { expect(RULES.goals).toEqual([20, 40, 80]); });
  it('and the streak grows by one', () => {
    const { care } = read({ ...newCare(D), missed: 6 }, 20);
    expect(care).toMatchObject({ missed: 0, streak: 1 }); expect(goalShare(care, 20)).toBe(1); expect(condition(care)).toBe('thriving');
  });
});

describe('5.4 Day 1 hungry, day 4 weak, day 7 at the shelter', () => {
  it('day for day', () => {
    expect(days(7).map((c) => (c.place === 'home' ? condition(c) : c.place))).toEqual(['hungry', 'hungry', 'hungry', 'weak', 'weak', 'weak', 'shelter']);
    expect(days(7).map((c) => c.missed)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
  it('five beats get her back on her feet for the day', () => { expect(condition(read(away(5).care, 5).care)).toBe('thriving'); });
  it('one long gap is the same as coming by every day without reading', () => {
    let daily = newCare(D);
    for (let i = 1; i <= 20; i++) daily = advance(daily, addDays(D, i), ctx).care;
    expect(daily).toEqual(away(20).care);
  });
  it('a clock that moves backwards takes nothing from her', () => { const c = newCare(D); expect(advance(c, addDays(D, -3), ctx).care).toBe(c); });
});

describe('5.5 Day 6 is the day on which the reader is asked', () => {
  it('without an answer, or with a no, she is at the shelter on day 7', () => { expect(RULES.askOn).toBe(6); expect(away(6).care).toMatchObject({ place: 'home', missed: 6 }); expect(away(7).care).toMatchObject({ place: 'shelter', shelterSince: addDays(D, 7) }); });
  it('a yes only sends her sooner', () => { expect(sendToShelter(away(6).care, addDays(D, 6))).toMatchObject({ place: 'shelter', shelterSince: addDays(D, 6) }); });
});

describe('5.6 The shelter costs 20 cents a day, at most $6, paid once', () => {
  it('in the steps an app store allows: $0.29, $0.39, $0.99 and $5.99', () => {
    expect([1, 2, 5, 30].map(shelterFee)).toEqual([0.29, 0.39, 0.99, 5.99]);
    for (let n = 2; n <= 30; n++) expect(shelterFee(n)).toBeCloseTo(n * 0.2 - 0.01);
    expect(shelterFee(60)).toBe(5.99);
  });
  it('counts the day she arrives as the first', () => { expect([7, 8, 11].map((n) => shelterDays(away(n).care, addDays(D, n)))).toEqual([1, 2, 5]); });
});

describe('5.7 After 30 days at the shelter she is gone', () => {
  it('on the thirtieth day she can still come home, on the next she can’t', () => {
    expect(shelterDays(away(36).care, addDays(D, 36))).toBe(30); expect(daysLeft(away(36).care, addDays(D, 36))).toBe(1);
    expect(away(36).care.place).toBe('shelter'); expect(away(37).care.place).toBe('gone');
  });
});

describe('5.8 Child mode has no fee and no death', () => {
  it('she waits for as long as it takes', () => { expect(away(400, child).care.place).toBe('shelter'); });
  it('three days of full goals bring her home', () => {
    let c = sendToShelter(newCare(D), D);
    for (let i = 0; i < 2; i++) { c = advance(read(c, 20, child).care, addDays(D, i + 1), child).care; expect(c.place).toBe('shelter'); }
    const last = read(c, 20, child);
    expect(last.care).toMatchObject({ place: 'home', missed: 0 }); expect(last.events).toContain('cameHome');
  });
  it('a day that falls short doesn’t count', () => { const c = advance(read(sendToShelter(newCare(D), D), 19, child).care, addDays(D, 1), child).care; expect(c.childGoalDays).toBe(0); });
});

describe('5.9 After the shelter she is shy for a few days', () => {
  it('and keeps her distance, with a clean slate', () => {
    const back = addDays(D, 10), c = bringHome(sendToShelter(newCare(D), D), back);
    expect(c).toMatchObject({ place: 'home', missed: 0 });
    expect([0, 1, 2, 3].map((n) => isShy(c, addDays(back, n)))).toEqual([true, true, true, false]);
    expect(closeness(c, back, 200)).toBe(0); expect(closeness(c, addDays(back, 3), 200)).toBe(1);
  });
});

describe('6.1 She grows with the time spent reading', () => {
  it('a kitten, a young cat, then the grown cat of the artwork', () => {
    const [young, grown] = RULES.growthMs;
    expect([0, young - 1, young, grown - 1, grown].map(stageOf)).toEqual([0, 0, 1, 1, 2]);
    expect(readBeat({ ...newCare(D), totalMs: young - 1000 }, ctx, 5000).events).toContain('grew');
  });
});

describe('6.3 A streak counts only days with a full goal, one after another', () => {
  it('grows by a day at a time, and ends after a day that fell short', () => {
    let c = read(newCare(D), 20).care;
    c = read(advance(c, addDays(D, 1), ctx).care, 20).care;
    expect(c.streak).toBe(2);
    const after = advance(read(advance(c, addDays(D, 2), ctx).care, 19).care, addDays(D, 3), ctx);
    expect(after.care).toMatchObject({ streak: 0, bestStreak: 2 }); expect(after.events).toEqual(['streakBroken']);
  });
  it('doesn’t grow twice on one day', () => { expect(read(newCare(D), 60).care.streak).toBe(1); });
});

describe('6.5 Happiness comes from reading, new clothes, toys and spring', () => {
  const none = { dressed: false, toy: false, spring: false, raining: false }, fed = read(newCare(D), 5).care, full = read(newCare(D), 20).care, hearts = (c: Care, o = {}) => happiness(c, 20, { ...none, ...o });
  it('each of them adds a heart', () => { expect([hearts(newCare(D)), hearts(fed), hearts(full)]).toEqual([1, 2, 3]); for (const o of [{ dressed: true }, { toy: true }, { spring: true }]) expect(hearts(fed, o)).toBe(3); });
  it('five at most, and hunger or a cold takes one away', () => { expect(hearts(full, { dressed: true, toy: true, spring: true })).toBe(5); expect(hearts({ ...newCare(D), missed: 1 }, { toy: true })).toBe(1); expect(hearts({ ...fed, sick: true })).toBe(1); });
});

describe('6.7 Trust grows over weeks', () => {
  it('she starts at a distance and comes close', () => { expect(closeness(newCare(D), D, 0)).toBe(0); expect(closeness(newCare(D), D, 7)).toBeCloseTo(1 / 3); expect(closeness(newCare(D), D, RULES.trustDays)).toBe(1); expect(RULES.trustDays).toBeGreaterThanOrEqual(14); });
});

describe('7.5 Each day left out in the rain adds one missed day', () => {
  const rain = { ...ctx, rains: () => true };
  it('and makes her ill', () => { const s = away(1, rain); expect(s.care).toMatchObject({ sick: true, missed: 2, rainDebt: 1 }); expect(s.events).toEqual(['missed', 'sick']); });
  it('so in a rainy week without the reader she is at the shelter in 4 days', () => {
    expect(days(4, rain).map((c) => c.missed)).toEqual([2, 4, 6, 7]); expect(days(4, rain).map((c) => c.place)).toEqual(['home', 'home', 'home', 'shelter']);
    expect(away(3, rain).events.filter((e) => e === 'sick')).toHaveLength(1);
  });
  it('only on the days it rains', () => { expect(away(3, { ...ctx, rains: (day) => day === addDays(D, 1) }).care).toMatchObject({ missed: 4, sick: true }); });
  it('a raincoat or a roof keeps her dry, for as long as the reader is away', () => {
    expect(away(4, { ...rain, coat: true }).care).toMatchObject({ sick: false, missed: 4 });
    expect(away(4, rain, { ...newCare(D), indoors: true }).care).toMatchObject({ sick: false, missed: 4, indoors: false });
  });
  it('a day on which she was read to is not a day left out', () => { expect(away(1, rain, read(newCare(D), 5).care).care).toMatchObject({ sick: false, missed: 0 }); });
  it('the reader is still asked on day 6 before she goes', () => { for (let first = 0; first < 6; first++) expect(days(7, { ...ctx, rains: (day) => day >= addDays(D, first) }).map((c) => c.missed), `rain from day ${first}`).toContain(6); });
});

describe('7.6 Five beats heal her and take the rain’s missed days back', () => {
  const rain = { ...ctx, rains: () => true };
  it('after one rainy day', () => { const s = read(away(1, rain).care, 5, rain); expect(s.events).toEqual(['safe', 'healed']); expect(s.care).toMatchObject({ sick: false, missed: 1, rainDebt: 0 }); });
  it('after two', () => { expect(read(away(2, rain).care, 5, rain).care).toMatchObject({ sick: false, missed: 2, rainDebt: 0 }); });
  it('four are not enough', () => { expect(read(away(1, rain).care, 4, rain).care.sick).toBe(true); });
});

describe('7.7 Reading to her in the rain counts double for her happiness', () => {
  it('two hearts instead of one', () => { const fed = read(newCare(D), 5).care, o = { dressed: false, toy: false, spring: false }; expect(happiness(fed, 20, { ...o, raining: true }) - happiness(newCare(D), 20, { ...o, raining: true })).toBe(2); expect(happiness(fed, 20, { ...o, raining: false }) - happiness(newCare(D), 20, { ...o, raining: false })).toBe(1); });
});

describe('8.1 While either reader reads 5 beats a day, both cats are safe', () => {
  it('and nobody pays', () => { const c = away(60, { ...ctx, friend: () => true }); expect(c.care).toMatchObject({ place: 'home', missed: 0 }); expect(c.events).toEqual([]); });
  it('also in the rain', () => { expect(away(5, { ...ctx, rains: () => true, friend: () => true }).care).toMatchObject({ sick: false, missed: 0 }); });
});

describe('8.2 The seven days start only when both have stopped', () => {
  const stops = addDays(D, 10), pair = { ...ctx, friend: (day: string) => day < stops };
  it('counted from the other reader’s last day', () => { expect(away(10, pair).care.missed).toBe(0); expect(away(11, pair).care.missed).toBe(1); expect(away(16, pair).care.place).toBe('home'); expect(away(17, pair).care).toMatchObject({ place: 'shelter', shelterSince: addDays(D, 17) }); });
  it('and each pays for their own cat only', () => { expect(shelterFee(shelterDays(away(18, pair).care, addDays(D, 18)))).toBe(0.39); });
});

describe('8.4 When a pair ends, the normal rules apply from that day', () => {
  it('with no days carried over', () => { const during = away(9, { ...ctx, friend: () => true }).care; expect(advance(during, addDays(D, 15), ctx).care).toMatchObject({ place: 'home', missed: 6 }); expect(advance(during, addDays(D, 16), ctx).care.place).toBe('shelter'); });
});

describe('9.1 The sitter is only for a cat without a companion', () => {
  const on = { ...newCare(D), sitter: { on: true, days: 2, extra: 0 } };
  it('with one, no sitter day is used', () => { const c = away(3, { ...ctx, friend: () => false }, on).care; expect(c.sitter.days).toBe(2); expect(c.missed).toBe(3); });
});

describe('9.2 The sitter works only when the reader has switched it on', () => {
  it('then each day away uses one, and it switches off after the last', () => { const s = away(3, ctx, { ...newCare(D), sitter: { on: true, days: 2, extra: 0 } }); expect(s.care.missed).toBe(1); expect(s.care.sitter).toMatchObject({ on: false, days: 0, used: 2 }); });
  it('switched off, the days stay saved', () => { expect(away(3).care).toMatchObject({ missed: 3, sitter: { days: 2 } }); });
});

describe('9.3 180 beats beyond the goal save one sitter day, up to 5', () => {
  it('counts only what goes beyond the goal', () => {
    const from = { ...newCare(D), sitter: NO_SITTER };
    expect(read(from, 20 + 179).care.sitter.days).toBe(0); expect(read(from, 20 + 180).care.sitter.days).toBe(1); expect(read(from, 20 + 180 * 9).care.sitter.days).toBe(5);
  });
  it('adds them up over several days', () => { let c: Care = { ...newCare(D), sitter: NO_SITTER }; for (let i = 0; i < 3; i++) c = advance(read(c, 80).care, addDays(D, i + 1), ctx).care; expect(c.sitter.days).toBe(1); });
});

describe('9.4 New readers start with two sitter days', () => { it('switched off', () => { expect(newCare(D).sitter).toMatchObject({ on: false, days: 2 }); }); });

describe('10.8 A lapsed plan pauses her', () => {
  const paused = { ...ctx, paused: true };
  it('no hunger, no fee and no death', () => { expect(away(400, paused).care).toMatchObject({ place: 'home', missed: 0 }); });
  it('and her days at the shelter stop counting', () => { const c = advance(sendToShelter(newCare(D), D), addDays(D, 50), paused).care; expect(c.place).toBe('shelter'); expect(shelterFee(shelterDays(c, c.day))).toBe(0.29); });
});
