import { beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../../app.json';
import { LIBRARY } from '../books/library';
import { RULES, addDays } from '../care/engine';
import { MEMORIES } from '../care/lore';
import { makeBackup, putBack, readBackup } from '../services/backup';
import { today } from '../services/clock';
import { ITEM_NAME, LIMITS, fit, lengthOf, useBilli } from './store';
import type { Owned } from './types';

const held = vi.hoisted(() => ({ texts: new Map<string, string>() }));
vi.mock('@react-native-async-storage/async-storage', () => {
  const m = new Map<string, string>();
  return { default: { getItem: async (k: string) => m.get(k) ?? null, setItem: async (k: string, v: string) => void m.set(k, v), removeItem: async (k: string) => void m.delete(k) } };
});
vi.mock('../services/files', () => ({ loadText: async (id: string) => held.texts.get(id) ?? Promise.reject(new Error('missing')), saveText: async (id: string, t: string) => void held.texts.set(id, t) }));

const book = LIBRARY[0], s = () => useBilli.getState();
const begin = (age = 30) => s().begin({ age, cat: 'Miso', genre: 'fantasy', book: book.id, goal: 20 });
let page = 0;
/** Reads n beats, each one new. */
const read = (n: number, ms = 5000) => { const all: string[] = []; for (let i = 0; i < n; i++) all.push(...s().read(book, 0, page++, ms)); return all; };
const kinds = () => s().moments.map((m) => m.kind);
const quiet = () => s().set({ moments: [] });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 4, 4, 19, 0));
  s().reset(); held.texts.clear(); page = 0;
});

describe('1.1 The black cat is every reader’s first cat', () => {
  it('whatever they answer', () => { for (const age of [8, 14, 15, 60]) { begin(age); expect(s().cat).toMatchObject({ id: 'C2', name: 'Miso' }); } });
});

describe('2.2 Age 14 or under turns on child mode', () => {
  it('and 15 doesn’t', () => { for (const [age, child] of [[6, true], [14, true], [15, false], [40, false]] as const) { begin(age); expect(s().reader.child, `age ${age}`).toBe(child); } });
});

describe('10.2 The trial is three days, for adults and children', () => {
  it('with the shared library and one book of their own', () => {
    for (const age of [9, 30]) { begin(age); expect(s().plan).toMatchObject({ kind: 'trial', until: addDays(today(), 3), used: 0 }); }
    expect(LIMITS.trial).toBe(1); expect(LIBRARY.length).toBeGreaterThanOrEqual(5);
    for (const b of LIBRARY) { s().open(b); expect(s().current).toBe(b.id); } expect(s().plan.used).toBe(0);
  });
});

describe('7.4 Brought in from the rain, she stays dry', () => {
  it('on her first day home she is inside already', () => {
    begin(); s().set({ force: 'rain' });
    expect(s().care.indoors).toBe(true);
    vi.setSystemTime(new Date(2026, 4, 5, 9, 0)); s().wake();
    expect(s().care).toMatchObject({ sick: false, missed: 1, indoors: false });
  });
  it('so is a cat from the shelter, and someone new', () => {
    begin(); s().sendAway(); s().payShelter(); expect(s().care).toMatchObject({ place: 'home', indoors: true });
    s().adopt('C4', 'Anar'); expect(s().care.indoors).toBe(true);
  });
});

describe('4.3 Scrolling back and forth earns nothing', () => {
  beforeEach(() => { begin(); s().subscribe_('reader', false); });
  it('a beat counts once a day, and again tomorrow', () => {
    for (let i = 0; i < 4; i++) s().read(book, 0, 7, 5000);
    expect(s().care.beatsToday).toBe(1);
    s().skip(1);
    s().read(book, 0, 7, 5000);
    expect(s().care.beatsToday).toBe(1);
    expect(s().books[book.id].beats).toBe(2);
  });
  it('a book counts as finished only when half of it was really read', () => {
    s().open(book); s().go(book, 0, 10, true); expect(s().finish(book)).toBe(false); expect(s().done).toEqual([]);
  });
});

describe('4.13 The reader’s place is kept in every book', () => {
  it('and the scrolls are counted for each', () => {
    begin(); const [a, b] = LIBRARY;
    s().go(a, 0, 4, true); s().go(a, 0, 5, true); s().go(b, 0, 2); s().open(a);
    expect(s().current).toBe(a.id); expect(s().books[a.id]).toMatchObject({ chapter: 0, beat: 5, swipes: 2 }); expect(s().books[b.id]).toMatchObject({ beat: 2, swipes: 0 });
  });
});

describe('6.6 She learns their usual hour', () => {
  it('from the days on which she was fed', () => { begin(); expect(read(4)).not.toContain('safe'); expect(s().reader.hours).toEqual([]); expect(read(1)).toContain('safe'); expect(s().reader.hours).toEqual([19]); });
  it('and writes a line in her diary every day', () => {
    begin(); s().subscribe_('reader', true); s().set({ force: 'clear' });
    for (let d = 0; d < 4; d++) { if (d !== 2) read(6); s().skip(1); }
    expect(s().diary.map((l) => l.day)).toEqual([3, 2, 1, 0].map((n) => addDays('2026-05-04', n)));
  });
});

describe('6.3 A streak brings small gifts', () => {
  it('one for every day with a full goal', () => {
    begin(); s().subscribe_('reader', true);
    for (let d = 1; d <= 4; d++) { read(20); if (d < 4) s().skip(1); }
    expect(s().gifts.map((g) => g.id)).toEqual(['leaf', 'feather', 'button', 'mouse']);
    // The toy mouse is hers to play with.
    expect(s().owned).toContain('mouse'); expect(kinds().filter((k) => k === 'streak')).toHaveLength(4);
  });
});

describe('6.4 Long streaks earn badges', () => {
  it('among them 100 and 200 days', () => { expect(RULES.badges).toEqual(expect.arrayContaining([100, 200])); for (const days of [100, 200]) { begin(); s().subscribe_('reader', true); s().set({ care: { ...s().care, streak: days - 1 } }); read(20); expect(s().badges.map((b) => b.days)).toEqual([days]); expect(kinds()).toContain('badge'); } });
  it('the first after a week, and each only once', () => {
    begin(); s().subscribe_('reader', true);
    for (let d = 1; d <= 7; d++) { read(20); if (d < 7) { expect(s().badges).toHaveLength(0); s().skip(1); } }
    expect(s().care.streak).toBe(7);
    expect(s().gifts).toHaveLength(7);
    expect(s().badges.map((b) => b.days)).toEqual([7]);
    expect(kinds().filter((k) => k === 'badge')).toHaveLength(1);
  });
});

describe('6.1 She grows with the time spent reading', () => {
  it('and the app shows it', () => { begin(); read(1); quiet(); s().spend(book, RULES.growthMs[0]); expect(s().moments).toEqual([{ kind: 'grew', stage: 1 }]); });
});

describe('5.5 On day 6 the reader is asked, and on day 7 she is at the shelter', () => {
  const six = () => { begin(); s().subscribe_('reader', true); s().set({ force: 'clear', care: { ...s().care, sitter: { on: false, days: 0, extra: 0 } } }); s().skip(6); };
  it('a yes sends her the same day', () => { six(); s().sendAway(); expect(s().care).toMatchObject({ place: 'shelter', shelterSince: today() }); });
  it('no answer, or a no: she goes a day later, and comes home once the fee is paid', () => {
    six(); expect(s().care).toMatchObject({ missed: 6, place: 'home' }); expect(kinds()).toEqual(['ask']);
    s().skip(1); expect(s().care.place).toBe('shelter'); expect(kinds()).toEqual(['ask', 'shelter']);
    s().skip(2); s().payShelter();
    expect(s().care).toMatchObject({ place: 'home', missed: 0, shyUntil: addDays(today(), RULES.shyDays) });
    s().payShelter(); expect(kinds().filter((k) => k === 'home')).toHaveLength(1);
  });
});

describe('5.7 When she is gone, there is a memorial, and someone new can move in', () => {
  it('the reader’s books, words and quotes stay', () => {
    begin(); s().subscribe_('reader', true); s().set({ force: 'clear' });
    s().keep('quote', { book: book.id, chapter: 0, beat: 1 }, 'Curiouser and curiouser!');
    s().skip(7); s().skip(RULES.shelterDaysMax);
    expect(s().care.place).toBe('gone');
    expect(s().past).toMatchObject([{ name: 'Miso', cat: 'C2', words: 'Curiouser and curiouser!' }]);
    s().adopt('C4', 'Kesar');
    expect(s().cat).toMatchObject({ id: 'C4', name: 'Kesar' });
    expect(s().care).toMatchObject({ place: 'home', totalMs: 0, missed: 0 });
    expect(s().kept).toHaveLength(1);
  });
});

describe('5.8 In child mode she comes home after three full goals, for nothing', () => {
  it('however long she waited', () => {
    begin(9); s().subscribe_('reader', true); s().set({ force: 'clear' });
    s().skip(7); s().skip(90); expect(s().care.place).toBe('shelter');
    for (let d = 0; d < 3; d++) { read(20); if (d < 2) { expect(s().care.place).toBe('shelter'); s().skip(1); } }
    expect(s().care.place).toBe('home');
    // First she is home, and then she brings a gift.
    expect(kinds()).toContain('home'); expect(kinds().indexOf('home')).toBeLessThan(kinds().lastIndexOf('streak'));
  });
});

describe('10.8 When the free days or a plan end, she sleeps', () => {
  it('and nothing happens to her until there is a plan again', () => {
    begin(); s().skip(3); expect(s().plan.kind).toBe('trial');
    quiet(); s().skip(1); expect(s().plan.kind).toBe('none'); expect(kinds()).toEqual(['trialEnded']);
    const { missed } = s().care;
    s().skip(60); expect(s().care).toMatchObject({ missed, place: 'home' }); expect(kinds()).toEqual(['trialEnded']);
    expect(read(5)).toEqual([]);
    s().subscribe_('plus', false); expect(read(5)).toContain('safe');
  });
});

describe('7.6 Five beats make her well, and the app shows it', () => {
  it('the rain’s missed day is taken back', () => {
    begin(); s().subscribe_('reader', false); read(5); s().skip(1); s().set({ force: 'rain' });
    s().skip(1); expect(s().care).toMatchObject({ sick: true, missed: 2 });
    quiet(); expect(read(5)).toContain('healed'); expect(s().care).toMatchObject({ sick: false, missed: 1 }); expect(kinds()).toEqual(['healed']);
  });
});

describe('1.4 Each finished book unlocks one piece of her past', () => {
  it('in order, and only once for each book', () => {
    begin(); s().subscribe_('reader', false);
    s().open(book); expect(s().finish(book)).toBe(false);
    s().set({ books: { ...s().books, [book.id]: { ...s().books[book.id], beats: Math.ceil(lengthOf(book) / 2) } } }); quiet();
    expect(s().finish(book)).toBe(true); expect(s().finish(book)).toBe(true);
    expect(s().done).toEqual([book.id]); expect(s().moments).toEqual([{ kind: 'finished', book: book.id, first: true }, { kind: 'memory', n: 0 }]);
    expect(MEMORIES[0].text.length).toBeGreaterThan(20);
    const next = LIBRARY[1]; s().set({ books: { ...s().books, [next.id]: { ...s().books[book.id], finished: undefined, beats: lengthOf(next) } } }); quiet();
    s().finish(next); expect(s().moments).toEqual([{ kind: 'finished', book: next.id, first: false }, { kind: 'memory', n: 1 }]);
  });
});

describe('4.6 Like, save, note and share', () => {
  beforeEach(() => { begin(); s().subscribe_('reader', false); });
  it('takes a like back on the second tap, but keeps every quote that was picked by hand', () => {
    const at = { book: book.id, chapter: 0, beat: 2 }, span = { b0: 2, w0: 0, b1: 2, w1: 3 };
    s().keep('like', at, 'x'); s().keep('like', at, 'x'); expect(s().kept).toHaveLength(0);
    s().keep('quote', at, 'x', { span }); s().keep('quote', at, 'x', { span }); expect(s().kept).toHaveLength(2);
  });
  it('a note and a share are kept with their place in the book', () => {
    const at = { book: book.id, chapter: 0, beat: 2 }; s().keep('note', at, 'x', { note: 'mine' }); s().keep('share', at, 'x');
    expect(s().kept.map((k) => [k.kind, k.beat, k.note])).toEqual([['share', 2, undefined], ['note', 2, 'mine']]);
  });
});

describe('4.7 A word that was looked up is kept in Memory', () => {
  beforeEach(() => begin());
  it('once', () => {
    const w = { word: 'curious', meaning: 'eager to know', book: book.id, chapter: 0, beat: 1 };
    s().learn(w); s().learn(w); expect(s().words).toHaveLength(1); s().forget('curious'); expect(s().words).toHaveLength(0);
  });
});

describe('10.1 Everything in the Shop is free and kept', () => {
  beforeEach(() => begin());
  it('taken once, hers for good', () => { for (const i of Object.keys(ITEM_NAME) as Owned[]) { s().take(i); s().take(i); } expect([...s().owned].sort()).toEqual(Object.keys(ITEM_NAME).sort()); s().skip(40); expect(s().owned).toHaveLength(Object.keys(ITEM_NAME).length); });
  it('wears one thing in each place', () => { s().wear('hat'); s().wear('scarf'); s().wear('bobble'); expect(s().cat.wear).toEqual(['scarf', 'bobble']); s().wear('scarf'); expect(s().cat.wear).toEqual(['bobble']); });
});

describe('3.3 A book of one’s own can be taken off the shelf', () => {
  beforeEach(() => { begin(); s().subscribe_('reader', false); });
  it('and Alice is open again', () => {
    const own = { ...book, id: 'u-1', source: 'upload' as const };
    s().addBook(own, true); s().open(own); expect(s().plan.used).toBe(1); s().dropBook('u-1');
    expect(s()).toMatchObject({ current: 'alice', uploads: [] }); expect(s().books['u-1']).toBeUndefined(); expect(s().plan.used).toBe(1);
  });
});

describe('17.1 A backup brings everything back', () => {
  it('damaged or missing parts are mended', () => {
    const d = fit({ step: 'home', cat: { id: 'C5', name: 'Kajal', wear: 'hat' }, care: 7, kept: null, plan: { kind: 'plus' }, extra: 1 });
    expect(d.cat).toMatchObject({ id: 'C5', name: 'Kajal', wear: [] });
    expect(d.care.beatsToday).toBe(0); expect(d.kept).toEqual([]); expect(d.plan).toMatchObject({ kind: 'plus', used: 0 });
    expect('extra' in d).toBe(false); expect(fit(null).step).toBe('new');
  });
  it('comes back whole from a backup, with the books in it', async () => {
    begin(); held.texts.set('u-1', '{"book":1}'); s().addBook({ ...book, id: 'u-1', source: 'upload' }, false); read(6); s().keep('note', { book: 'u-1', chapter: 0, beat: 0 }, 'x', { note: 'y' });
    const { name, text } = await makeBackup(), before = s().care;
    expect(name).toBe('billi-backup-2026-05-04.json');
    s().reset(); held.texts.clear();
    const b = readBackup(text); expect(b).not.toBeNull();
    await putBack(b!);
    expect(s()).toMatchObject({ step: 'home', care: before, cat: { name: 'Miso' } }); expect(s().kept[0].note).toBe('y'); expect(held.texts.get('u-1')).toBe('{"book":1}');
  });
});

describe('17.4 Nothing leaves the phone without the reader', () => {
  it('her life stays out of Android’s cloud backup', () => { expect(app.expo.android.allowBackup).toBe(false); });
});

describe('17.1 A file that isn’t a backup is refused', () => {
  it('and nothing changes', () => { for (const t of ['', 'hello', '[]', '{}', 'null', '{"billi":1}', '{"billi":1,"state":{"step":"home","cat":{"id":"C9"},"care":{"day":"2026-05-04"}}}']) expect(readBackup(t)).toBeNull(); });
});
