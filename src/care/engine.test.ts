import { describe, expect, it } from 'vitest';
import {
  RULES, addDays, advance, bringHome, condition, newCare, readBeat, sendToShelter, shelterDays, shelterFee, stageOf,
  type Care, type CareEvent, type Context,
} from './engine';

const ctx: Context = { goal: 20, child: false, paused: false, raining: false, coat: false };
const D = '2027-01-01';

function read(care: Care, n: number, c: Context = ctx) {
  const events: CareEvent[] = [];
  for (let i = 0; i < n; i++) {
    const s = readBeat(care, c, 5000);
    care = s.care;
    events.push(...s.events);
  }
  return { care, events };
}

describe('a day of reading', () => {
  it('needs 5 beats to avoid a missed day', () => {
    expect(advance(read(newCare(D), 4).care, addDays(D, 1), ctx).care.missed).toBe(1);
    expect(advance(read(newCare(D), 5).care, addDays(D, 1), ctx).care.missed).toBe(0);
  });

  it('marks the fifth beat, the half and the full goal, in order', () => {
    expect(read(newCare(D), 25).events).toEqual(['safe', 'half', 'goal']);
  });

  it('clears missed days only when the full goal is met', () => {
    const hungry = { ...newCare(D), missed: 3 };
    expect(read(hungry, 19).care.missed).toBe(3);
    expect(read(hungry, 20).care.missed).toBe(0);
  });

  it('grows the streak on consecutive days and breaks it otherwise', () => {
    let c = read(newCare(D), 20).care;
    c = read(advance(c, addDays(D, 1), ctx).care, 20).care;
    expect(c.streak).toBe(2);
    const after = advance(read(advance(c, addDays(D, 2), ctx).care, 19).care, addDays(D, 3), ctx);
    expect(after.care.streak).toBe(0);
    expect(after.care.bestStreak).toBe(2);
    expect(after.events).toEqual(['streakBroken']);
  });
});

describe('days away', () => {
  const away = (n: number, c = ctx, from = newCare(D)) => advance(from, addDays(D, n), c);

  it('goes hungry, then weak, then to the shelter on day 7', () => {
    expect(condition(away(1).care)).toBe('hungry');
    expect(condition(away(3).care)).toBe('hungry');
    expect(condition(away(4).care)).toBe('weak');
    expect(away(6).care.place).toBe('home');
    expect(away(7).care.place).toBe('shelter');
    expect(shelterDays(away(7).care, addDays(D, 7))).toBe(1);
  });

  it('loses her after 30 shelter days, but never in child mode or while paused', () => {
    expect(away(36).care.place).toBe('shelter');
    expect(shelterDays(away(36).care, addDays(D, 36))).toBe(30);
    expect(away(37).care.place).toBe('gone');
    expect(away(400, { ...ctx, child: true }).care.place).toBe('shelter');
    expect(away(400, { ...ctx, paused: true }).care).toMatchObject({ place: 'home', missed: 0 });
  });

  it('stops the shelter count while the plan is paused', () => {
    const c = sendToShelter(newCare(D), D);
    const later = advance(c, addDays(D, 50), { ...ctx, paused: true }).care;
    expect(later.place).toBe('shelter');
    expect(shelterDays(later, later.day)).toBe(1);
  });

  it('gives the same result for one long gap as for daily visits', () => {
    let daily = newCare(D);
    for (let i = 1; i <= 20; i++) daily = advance(daily, addDays(D, i), ctx).care;
    expect(daily).toEqual(away(20).care);
  });

  it('ignores a clock that moves backwards', () => {
    const c = newCare(D);
    expect(advance(c, addDays(D, -3), ctx).care).toBe(c);
  });
});

describe('the shelter', () => {
  it('charges 20 cents a day in Apple price steps, at most $5.99', () => {
    expect([1, 2, 5, 29, 30, 60].map(shelterFee)).toEqual([0.29, 0.39, 0.99, 5.79, 5.99, 5.99]);
  });

  it('brings her home shy, with a clean slate', () => {
    const c = bringHome(sendToShelter(newCare(D), D), addDays(D, 4));
    expect(c).toMatchObject({ place: 'home', missed: 0, shyUntil: addDays(D, 4 + RULES.shyDays) });
  });

  it('brings her home free in child mode after 3 met goals', () => {
    const child = { ...ctx, child: true };
    let c = sendToShelter(newCare(D), D);
    for (let i = 0; i < 2; i++) c = advance(read(c, 20, child).care, addDays(D, i + 1), child).care;
    expect(c.place).toBe('shelter');
    const last = read(c, 20, child);
    expect(last.care.place).toBe('home');
    expect(last.events).toContain('cameHome');
  });
});

describe('rain', () => {
  const rain = { ...ctx, raining: true };

  it('makes her sick and adds a missed day when she is left out', () => {
    const s = advance(newCare(D), addDays(D, 1), rain);
    expect(s.care).toMatchObject({ sick: true, missed: 2, rainDebt: 1 });
  });

  it('does nothing to her in a coat, indoors, or when she was read to', () => {
    expect(advance(newCare(D), addDays(D, 1), { ...rain, coat: true }).care).toMatchObject({ sick: false, missed: 1 });
    expect(advance({ ...newCare(D), indoors: true }, addDays(D, 1), rain).care).toMatchObject({ sick: false, missed: 1 });
    expect(advance(read(newCare(D), 5).care, addDays(D, 1), rain).care).toMatchObject({ sick: false, missed: 0 });
  });

  it('counts only the known rainy day while the reader is away', () => {
    expect(advance(newCare(D), addDays(D, 3), rain).care.missed).toBe(4);
  });

  it('is healed by 5 beats, which also take the rain day back', () => {
    const sick = advance(newCare(D), addDays(D, 1), rain).care;
    const s = read(sick, 5, rain);
    expect(s.events).toEqual(['safe', 'healed']);
    expect(s.care).toMatchObject({ sick: false, missed: 1, rainDebt: 0 });
  });
});

describe('the sitter', () => {
  it('covers missed days while it lasts, then switches off', () => {
    const c = newCare(D);
    c.sitter.on = true;
    const s = advance(c, addDays(D, 3), ctx);
    expect(s.care.missed).toBe(1);
    expect(s.care.sitter).toMatchObject({ on: false, days: 0 });
  });

  it('banks a day for every 180 beats past the goal, up to 5', () => {
    expect(read(newCare(D), 20 + 180).care.sitter.days).toBe(3);
    expect(read(newCare(D), 20 + 180 * 9).care.sitter.days).toBe(5);
  });
});

it('grows with reading time', () => {
  // A kitten, then a young cat, then the grown cat of the artwork.
  const [young, grown] = RULES.growthMs;
  expect([0, young - 1, young, grown - 1, grown].map(stageOf)).toEqual([0, 0, 1, 1, 2]);
});
