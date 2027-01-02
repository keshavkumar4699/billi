import { appendFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Moment } from '../../src/state/types';
import { TODAY, day, home, open, type App, type Saved } from './app';
import { at } from './beats';
import { onEverySize } from './looks';

const long = (n: number) => `k${n}`, when = (n: number) => Date.parse(`${day(n)}T19:12:00Z`);
/** A reader who has used the app for a while, so that every list has something in it. */
const LOG = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [day(-i), { beats: [9, 22, 20, 31, 20, 8, 24][i % 7], ms: 540_000 }]));
const keep = (i: number, kind: string, text: string, more = {}) => ({ id: long(i), kind, text, book: 'alice', chapter: i % 3, beat: i * 3, at: when(-i), ...more });
const KEPT = [keep(1, 'quote', '“And what is the use of a book,” thought Alice, “without pictures or conversations?”'), keep(2, 'note', 'Down, down, down. Would the fall never come to an end?', { note: 'This is how falling asleep feels.' }), keep(3, 'like', 'Curiouser and curiouser!'), keep(4, 'pin', 'There was a table set out under a tree in front of the house.'), keep(5, 'share', 'We’re all mad here.')];
const WORDS = [['antipathies', 'strong feelings of not liking something'], ['hookah', 'a pipe whose smoke is drawn through water'], ['latitude', 'how far north or south a place is']].map(([word, meaning], i) => ({ word, meaning, book: 'alice', chapter: 0, beat: i, at: when(-2) }));
const DIARY = ['Nine beats so far. I am pretending not to count.', 'We read until the window went dark.', 'It rained. I stayed in and listened.'].map((text, i) => ({ day: day(-i), entry: 'safe', text }));
const book = (o: object) => ({ chapter: 0, beat: 0, top: 0, beats: 0, ms: 0, swipes: 0, started: when(-60), last: when(0), ...o });
const BOOKS = { alice: book({ chapter: 2, beat: 30, top: 420, beats: 420, ms: 3.1e6, swipes: 455 }), persuasion: book({ chapter: 23, beat: 90, top: 9999, beats: 4100, ms: 3.3e7, swipes: 4380, finished: when(-20), last: when(-20) }) };
const OWNED = ['cushion', 'blanket', 'raincoat', 'scarf', 'jumper', 'bobble', 'hat', 'shades', 'ribbon', 'parasol', 'ball', 'mouse'];
const full = (more: Saved = {}) => home({ log: LOG, kept: KEPT, words: WORDS, diary: DIARY, books: BOOKS, owned: OWNED, gifts: [{ id: 'leaf', at: when(-3), streak: 2 }, { id: 'feather', at: when(-2), streak: 3 }], badges: [{ days: 7, at: when(-30) }, { days: 30, at: when(-5) }], shelves: ['Bedtime', 'For the long train home'], ...more, care: { beatsToday: 9, streak: 31, bestStreak: 112, ...more.care } } as unknown as Saved);

const shut = async (a: App) => { await a.page.getByRole('button', { name: 'Close' }).last().click({ position: { x: 20, y: 20 } }); await a.later(600); };
type Stop = [what: string, go: (a: App) => Promise<unknown>];
const tap = (name: string | RegExp) => async (a: App) => { await a.tap(name); await a.later(700); };
const tab = (name: Parameters<App['tab']>[0]) => (a: App) => a.tab(name);
const away = (more: Saved = {}) => full({ ...more, care: { place: 'shelter', shelterSince: day(-3), missed: 7, childGoalDays: 1, ...more.care } });
const gone = full({ care: { place: 'gone' }, past: [{ name: 'Miso', cat: 'C2', stage: 2, from: day(-60), to: TODAY, book: 'Persuasion', words: 'You always picked the sad ones.' }] });

const TOURS: [what: string, saved: object, stops: Stop[]][] = [
  ['Reading', at(8), [['a beat', async () => {}], ['today', tap(/of 20 beats today/)], ['chapters', async (a) => { await shut(a); await tap(/Open the chapter list/)(a); }], ['options', async (a) => { await shut(a); await tap('More options')(a); }], ['full page', async (a) => { await shut(a); await tap('Read as a full page')(a); }]]],
  ['Reading, longest beat', at(0, { current: 'persuasion', prefs: { text: 3 } }), [['a beat', async () => {}], ['full page', tap('Read as a full page')]]],
  ['Inventory', full(), [['books', tab('Inventory')], ['a book', tap(/^Alice.*read$/)], ['her things', async (a) => { await shut(a); await tap('Her things')(a); }], ['gifts', tap('Gifts')]]],
  ['Her room', full(), [['well', tab('Your cat')], ['hearts', tap(/of 5 hearts/)], ['a companion', async (a) => { await shut(a); await tap('Companion')(a); }], ['clothes', async (a) => { await shut(a); await tap('Dress Miso')(a); }], ['toys', tap('Play')]]],
  ['Her room in the rain', full({ force: 'rain', care: { missed: 2, beatsToday: 0, sitter: { on: true, days: 3, extra: 90, used: 2 } } }), [['hungry', tab('Your cat')]]],
  ['Her room with a friend', full({ friend: { name: 'Toffee', cat: 'C4', met: true, since: day(-5), reads: true } } as Saved), [['a companion', tab('Your cat')]]],
  ['At the shelter', away(), [['her tab', tab('Your cat')], ['the fee', tap('Bring Miso home')]]],
  ['At the shelter, child mode', away({ reader: { child: true, age: 9 } }), [['her tab', tab('Your cat')]]],
  ['After she is gone', gone, [['her tab', tab('Your cat')], ['adopting', async (a) => { await tap('Open the Shop')(a); await tap('Adopt, $10')(a); }]]],
  ['Memory', full(), [['trail', tab('Memory')], ['finished', tap('Finished')], ['words', tap('Words')], ['keepsakes', tap('Keepsakes')]]],
  ['Memory, her side', gone, [['diary', async (a) => { await a.tab('Memory'); await tap('Diary')(a); }], ['her past', tap('Her past')], ['lands', tap('Lands')]]],
  ['Profile', full(), [['card', tab('Profile')], ['every day', tap(/See every day/)], ['help', async (a) => { await shut(a); await tap('Help')(a); }], ['weather', async (a) => { await shut(a); await tap(/^Her weather/)(a); }], ['delete', async (a) => { await shut(a); await tap('Delete everything')(a); }]]],
  ['Profile, more', full({ reader: { child: true, age: 9 } }), [['a grown-up', async (a) => { await a.tab('Profile'); await tap(/^Stop renewing/)(a); }], ['quiet hours', async (a) => { await shut(a); await tap(/^From/)(a); }], ['tools', async (a) => { await shut(a); await tap(/^Preview tools/)(a); }]]],
  ['Shop', full({ owned: ['cushion', 'hat'] }), [['shelves', async (a) => { await a.tab('Inventory'); await tap('Open the shop')(a); }], ['plans', tap('See the plans')], ['by the year', tap(/^Yearly/)]]],
  ['Trial', full({ plan: { kind: 'trial', until: day(2), used: 1 } }), [['none left', async (a) => { await a.tab('Inventory'); await tap('Add your own book')(a); }], ['plans', tap('See the plans')]]],
  ['Lapsed', full({ plan: { kind: 'none', until: day(-3) } }), [['her tab', tab('Your cat')], ['plans', tap('See the plans')]]],
  ...([{ kind: 'streak', days: 112, gift: 'shell' }, { kind: 'badge', days: 100 }, { kind: 'grew', stage: 1 }, { kind: 'healed' }, { kind: 'memory', n: 4 }, { kind: 'back', days: 3 }, { kind: 'home' }, { kind: 'adopted' }, { kind: 'finished', book: 'alice', first: true }, { kind: 'trialEnded' }, { kind: 'ask' }, { kind: 'shelter' }, { kind: 'gone' }] as Moment[]).map((m): [string, object, Stop[]] => [`Moment: ${m.kind}`, full({ moments: [m], ...(m.kind === 'ask' ? { care: { missed: 6 } } : m.kind === 'shelter' ? { care: { place: 'shelter' as const, shelterSince: TODAY, missed: 7 } } : m.kind === 'gone' ? { care: { place: 'gone' as const }, past: (gone as Saved).past } : {}) }), [['the page', async (a) => { await a.later(600); if (await a.page.getByRole('tablist').count()) await a.tab('Your cat'); await a.later(2500); }]]]),
];

/** One walk through the app serves both groups of tests. */
const walks = new Map<string, Promise<string[]>>(), SMALL = /is only \d+ by \d+$/;
const walk = (what: string, saved: object, stops: Stop[]) => {
  const go = async () => {
    const a = await open({ state: saved, fill: true }), found: string[] = [];
    for (const [where, go] of stops) { await go(a); found.push(...await onEverySize(a, `${what}, ${where}`)); await a.page.setViewportSize({ width: 390, height: 844 }); await a.later(500); }
    if (process.env.FAULTS && found.length) appendFileSync(process.env.FAULTS, `${found.join('\n')}\n`); await a.close(); return found;
  };
  if (!walks.has(what)) walks.set(what, go());
  return walks.get(what)!;
};
describe('18.5 Every screen fits a small phone, a usual one and a tablet: nothing is cut off and nothing overlaps', () => {
  it.each(TOURS)('%s', async (...tour) => { expect((await walk(...tour)).filter((f) => !SMALL.test(f))).toEqual([]); });
});
describe('18.4 Everything that can be tapped is at least 44 points wide and high', () => {
  it.each(TOURS)('%s', async (...tour) => { expect((await walk(...tour)).filter((f) => SMALL.test(f))).toEqual([]); });
});
