import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addDays, newCare, type Care } from '../care/engine';
import type { SceneId } from '../cat/scenes';
import { baseScene, canPlay, distanceOf, feelOf, greets, heartsOf, inputsOf, lowScene, mealtime, setTable } from './her';
import { fit, nextRain, skyOf } from './store';
import type { Data } from './types';

vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../services/files', () => ({ loadText: async () => '', saveText: async () => {} }));

const D = '2027-01-10';
type More = Omit<Partial<Data>, 'care' | 'cat'> & { care?: Partial<Care>; cat?: Partial<Data['cat']> };
const her = ({ care, cat, ...more }: More = {}): Data => { const base = fit({ step: 'home' }); return { ...base, force: 'clear', plan: { ...base.plan, kind: 'reader' }, ...more, cat: { ...base.cat, name: 'Miso', met: '2026-12-01', ...cat }, care: { ...newCare(D), ...care } }; };
const day = (o: More = {}) => baseScene(her(o), false), night = (o: More = {}) => baseScene(her(o), true);
const friend = { name: 'Toffee', cat: 'C4' as const, met: true, since: '2027-01-01', reads: true };

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2027, 0, 10, 13, 0)); setTable(); });

describe('5.4 Her behaviour shows how she is', () => {
  it('hungry from day 1, weak from day 4, and she stops playing', () => {
    expect([0, 1, 3, 4, 6].map((missed) => lowScene(her({ care: { missed } })))).toEqual([null, 'S2', 'S2', 'S3', 'S3']);
    expect(canPlay(her({ care: { missed: 1 } }), 'S2')).toBe(true); expect(canPlay(her({ care: { missed: 4 } }), 'S3')).toBe(false);
  });
  it('fed and full she is content', () => { expect(lowScene(her({ care: { beatsToday: 20 } }))).toBeNull(); expect(day({ care: { beatsToday: 20 } })).toBe('S1'); });
});

describe('5.10 Hunger comes before everything else she could be doing', () => {
  it.each(['summer', 'winter', 'spring'] as const)('also on a %s day', (force) => { expect(day({ force, care: { missed: 1 } })).toBe('S2'); expect(day({ force, care: { missed: 5 } })).toBe('S3'); });
  it('but not during a pause or a stay at the shelter', () => { expect(lowScene(her({ care: { missed: 3 }, plan: { ...her().plan, kind: 'none' } }))).toBe('N10'); expect(lowScene(her({ care: { missed: 7, place: 'shelter' } }))).toBeNull(); });
});

describe('7.4 Rain: wet, then ill if she is left out', () => {
  it('a raincoat, a roof or the night helps', () => {
    expect(day({ force: 'rain' })).toBe('W5'); expect(day({ force: 'rain', cat: { wear: ['raincoat'] } })).toBe('W4'); expect(day({ force: 'rain', care: { indoors: true } })).toBeNull(); expect(night({ force: 'rain' })).toBeNull();
    expect(day({ care: { sick: true } })).toBe('W10');
  });
  it('the reader hears of rain on its way', () => {
    const live = (wet: string[]) => her({ force: null, prefs: { ...her().prefs, weather: 'live' }, live: { at: Date.now(), sky: { weather: 'clear', temp: 12 }, next: Object.fromEntries(Array.from({ length: 8 }, (_, i) => addDays(D, i)).map((d) => [d, { weather: wet.includes(d) ? 'rain' as const : 'clear' as const }])) } });
    expect(nextRain(live([]))).toBeNull(); expect(nextRain(live([addDays(D, 1)]))).toBe('tomorrow'); expect(nextRain(live([addDays(D, 3)]))).toBe('on Wednesday');
    expect(skyOf(live([addDays(D, 3)]), addDays(D, 3)).weather).toBe('rain');
  });
});

describe('7.8 Sleepy in summer, full of energy in winter, happiest in spring', () => {
  it('shade, warm clothes and play help, and spring needs nothing', () => {
    expect(day({ force: 'summer' })).toBe('W6'); expect(day({ force: 'summer', cat: { shade: D } })).toBe('W13');
    expect(day({ force: 'winter' })).toBe('W8'); for (const w of ['scarf', 'jumper', 'bobble'] as const) expect(day({ force: 'winter', cat: { wear: [w] } })).toBe('W9');
    expect(day({ force: 'spring' })).toBe('W12'); expect(heartsOf(her({ force: 'spring' }))).toBe(heartsOf(her({})) + 1);
  });
});

describe('7.7 Reading in the rain counts double', () => { it('in her hearts', () => { const fed = { beatsToday: 5, indoors: true }; expect(heartsOf(her({ force: 'rain', care: fed }))).toBe(heartsOf(her({ care: fed })) + 1); }); });

describe('8.5 While one reader is away and the other reads, the cats keep each other company', () => {
  it('curled up together in the evening', () => { expect(night({ friend })).toBe('P6'); expect(night({ friend: { ...friend, reads: false } })).not.toBe('P6'); expect(night({ friend, care: { beatsToday: 5 } })).not.toBe('P6'); expect(day({ friend })).not.toBe('P6'); });
});

describe('9.1 The sitter reads only to a cat without a companion', () => {
  const sitter = { on: true, days: 2, extra: 0 };
  it('and only when switched on', () => { expect(day({ care: { sitter } })).toBe('S7'); expect(day({ care: { sitter: { ...sitter, on: false } } })).not.toBe('S7'); expect(day({ friend, care: { sitter } })).not.toBe('S7'); });
});

describe('4.12 She eats at around 8 in the morning and 7 in the evening', () => {
  const eats = (hour: number, o: More = {}) => { setTable(); return mealtime(her(o), hour); };
  it('at those times and no others', () => { expect(Array.from({ length: 24 }, (_, h) => h).filter((h) => eats(h))).toEqual([7, 8, 9, 18, 19, 20]); });
  it('once for each meal', () => { expect(eats(8)).toBe(true); expect(mealtime(her(), 9)).toBe(false); expect(mealtime(her(), 19)).toBe(true); });
  it('not while she is hungry, ill, paused or away', () => { for (const care of [{ missed: 1 }, { sick: true }, { place: 'shelter' as const }]) expect(eats(8, { care })).toBe(false); });
});

describe('6.6 She greets the reader at their usual time', () => {
  const at = (hours: number[], hour: number, o: More = {}) => greets(her({ ...o, reader: { ...her().reader, hours } }), hour);
  it('within an hour of it, once she knows it, and once a day', () => {
    expect([17, 18, 19, 20, 21].map((h) => at([19, 19, 20], h))).toEqual([false, true, true, true, false]);
    expect(at([19, 19], 19)).toBe(false); expect(at([19, 19, 19], 19, { greeted: D })).toBe(false);
    // Around midnight, too.
    expect(at([0, 0, 0], 23)).toBe(true);
  });
});

describe('6.7 She starts at a distance, then comes close', () => {
  const log = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [addDays('2026-12-02', i), { beats: 20, ms: 60_000 }]));
  it('with every day that fed her', () => { expect(distanceOf(her())).toBe(1); expect(distanceOf(her({ log: log(7) }))).toBeCloseTo(2 / 3); expect(distanceOf(her({ log: log(30) }))).toBe(0); });
  it('days with an earlier cat don’t count, and after the shelter she is shy', () => { expect(distanceOf(her({ log: log(30), cat: { met: D } }))).toBe(1); expect(distanceOf(her({ log: log(30), care: { shyUntil: addDays(D, 2) } }))).toBe(1); });
});

describe('15.13 The app tells her these things, by the document’s names', () => {
  it('mood, goalShare, missedDays, weather, isOutside, isSick, isShy, place and reducedMotion', () => {
    expect(inputsOf(her({ force: 'rain', care: { beatsToday: 10, missed: 2, sick: true, shyUntil: addDays(D, 1) } }), { mood: 'sad', still: true })).toEqual({ mood: 'sad', goalShare: 50, missedDays: 2, weather: 'rain', isOutside: true, isSick: true, isShy: true, place: 'home', reducedMotion: true });
    expect(inputsOf(her({ care: { place: 'shelter', missed: 9 } }))).toMatchObject({ place: 'shelter', missedDays: 7, mood: 'calm', isOutside: false }); expect(inputsOf(her({ plan: { ...her().plan, kind: 'none' } })).place).toBe('paused');
  });
  it('and she takes a touch as she feels', () => { const full = { beatsToday: 20 }; expect(feelOf(her())).toBe('plain'); expect(feelOf(her({ care: full, cat: { wear: ['hat'] } }))).toBe('content'); expect(feelOf(her({ care: { missed: 5 } }))).toBe('poorly'); expect(feelOf(her({ plan: { ...her().plan, kind: 'none' } }))).toBe('asleep'); });
  it('at the shelter her room is empty', () => { expect(day({ care: { place: 'shelter' } })).toBe<SceneId>('S4'); });
});
