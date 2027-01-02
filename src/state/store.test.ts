import { beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../../app.json';
import { LIBRARY } from '../books/library';
import { RULES, addDays } from '../care/engine';
import { MEMORIES } from '../care/lore';
import { makeBackup, putBack, readBackup } from '../services/backup';
import { today } from '../services/clock';
import { fit, lengthOf, useBilli } from './store';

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

describe('starting', () => {
  it('turns child mode on at 14 and off at 15', () => {
    begin(14); expect(s().reader.child).toBe(true);
    begin(15); expect(s().reader.child).toBe(false);
  });
  it('gives three free days and writes the first line of her diary', () => {
    begin();
    expect(s().plan).toMatchObject({ kind: 'trial', until: addDays(today(), 3) });
    expect(s().diary).toHaveLength(1);
    expect(s().step).toBe('home');
  });
});

describe('her first day home', () => {
  it('is spent inside, so the first rain can’t make her ill', () => {
    begin(); s().set({ force: 'rain' });
    expect(s().care.indoors).toBe(true);
    vi.setSystemTime(new Date(2026, 4, 5, 9, 0)); s().wake();
    expect(s().care).toMatchObject({ sick: false, missed: 1, indoors: false });
  });
  it('is the same for a cat from the shelter and for someone new', () => {
    begin(); s().sendAway(); s().payShelter(); expect(s().care).toMatchObject({ place: 'home', indoors: true });
    s().adopt('C4', 'Anar'); expect(s().care.indoors).toBe(true);
  });
});

describe('a day of reading', () => {
  beforeEach(() => { begin(); s().subscribe_('reader', false); });
  it('counts a beat once a day, and again tomorrow', () => {
    for (let i = 0; i < 4; i++) s().read(book, 0, 7, 5000);
    expect(s().care.beatsToday).toBe(1);
    s().skip(1);
    s().read(book, 0, 7, 5000);
    expect(s().care.beatsToday).toBe(1);
    expect(s().books[book.id].beats).toBe(2);
  });
  it('remembers the usual hour once she has eaten', () => { expect(read(5)).toContain('safe'); expect(s().reader.hours).toEqual([19]); });
  it('brings a gift when the goal is met, and a badge on the seventh day', () => {
    for (let d = 1; d <= 7; d++) { read(20); if (d < 7) { expect(s().badges).toHaveLength(0); s().skip(1); } }
    expect(s().care.streak).toBe(7);
    expect(s().gifts).toHaveLength(7);
    expect(s().badges.map((b) => b.days)).toEqual([7]);
    expect(kinds().filter((k) => k === 'badge')).toHaveLength(1);
  });
  it('makes her grow with the time spent reading', () => { read(1); quiet(); s().spend(book, RULES.growthMs[0]); expect(s().moments).toEqual([{ kind: 'grew', stage: 1 }]); });
});

describe('days without reading', () => {
  it('asks on the sixth day, takes her to the shelter on the seventh, and brings her home for the fee', () => {
    begin(); s().subscribe_('reader', true); s().set({ force: 'clear', care: { ...s().care, sitter: { on: false, days: 0, extra: 0 } } });
    s().skip(6); expect(s().care).toMatchObject({ missed: 6, place: 'home' }); expect(kinds()).toEqual(['ask']);
    s().skip(1); expect(s().care.place).toBe('shelter'); expect(kinds()).toEqual(['ask', 'shelter']);
    s().skip(2); s().payShelter();
    expect(s().care).toMatchObject({ place: 'home', missed: 0, shyUntil: addDays(today(), RULES.shyDays) });
    s().payShelter(); expect(kinds().filter((k) => k === 'home')).toHaveLength(1);
  });
  it('keeps her page when she is gone, and lets someone new move in', () => {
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
  it('never takes a child’s cat away, and three full days bring her home for nothing', () => {
    begin(9); s().subscribe_('reader', true); s().set({ force: 'clear' });
    s().skip(7); s().skip(90); expect(s().care.place).toBe('shelter');
    for (let d = 0; d < 3; d++) { read(20); if (d < 2) { expect(s().care.place).toBe('shelter'); s().skip(1); } }
    expect(s().care.place).toBe('home'); expect(kinds()).toContain('home');
  });
  it('lets her sleep when the free days end, and nothing happens to her', () => {
    begin(); s().skip(3); expect(s().plan.kind).toBe('trial');
    quiet(); s().skip(1); expect(s().plan.kind).toBe('none'); expect(kinds()).toEqual(['trialEnded']);
    const { missed } = s().care;
    s().skip(60); expect(s().care).toMatchObject({ missed, place: 'home' }); expect(kinds()).toEqual(['trialEnded']);
    expect(read(5)).toEqual([]);
    s().subscribe_('plus', false); expect(read(5)).toContain('safe');
  });
  it('makes up for a cold with five beats', () => {
    begin(); s().subscribe_('reader', false); read(5); s().skip(1); s().set({ force: 'rain' });
    s().skip(1); expect(s().care).toMatchObject({ sick: true, missed: 2 });
    quiet(); expect(read(5)).toContain('healed'); expect(s().care).toMatchObject({ sick: false, missed: 1 }); expect(kinds()).toEqual(['healed']);
  });
});

describe('books and keepsakes', () => {
  beforeEach(() => { begin(); s().subscribe_('reader', false); });
  it('finishes a book only when half of it was read', () => {
    s().open(book); expect(s().finish(book)).toBe(false);
    s().set({ books: { ...s().books, [book.id]: { ...s().books[book.id], beats: Math.ceil(lengthOf(book) / 2) } } }); quiet();
    expect(s().finish(book)).toBe(true); expect(s().finish(book)).toBe(true);
    expect(s().done).toEqual([book.id]); expect(s().moments).toEqual([{ kind: 'finished', book: book.id, first: true }, { kind: 'memory', n: 0 }]);
    expect(MEMORIES[0].text.length).toBeGreaterThan(20);
  });
  it('takes a like back on the second tap, but keeps every quote that was picked by hand', () => {
    const at = { book: book.id, chapter: 0, beat: 2 }, span = { b0: 2, w0: 0, b1: 2, w1: 3 };
    s().keep('like', at, 'x'); s().keep('like', at, 'x'); expect(s().kept).toHaveLength(0);
    s().keep('quote', at, 'x', { span }); s().keep('quote', at, 'x', { span }); expect(s().kept).toHaveLength(2);
  });
  it('keeps a word once', () => {
    const w = { word: 'curious', meaning: 'eager to know', book: book.id, chapter: 0, beat: 1 };
    s().learn(w); s().learn(w); expect(s().words).toHaveLength(1); s().forget('curious'); expect(s().words).toHaveLength(0);
  });
  it('wears one thing in each place', () => { s().wear('hat'); s().wear('scarf'); s().wear('bobble'); expect(s().cat.wear).toEqual(['scarf', 'bobble']); s().wear('scarf'); expect(s().cat.wear).toEqual(['bobble']); });
  it('goes back to Alice when the open book is removed', () => {
    const own = { ...book, id: 'u-1', source: 'upload' as const };
    s().addBook(own, true); s().open(own); expect(s().plan.used).toBe(1); s().dropBook('u-1');
    expect(s()).toMatchObject({ current: 'alice', uploads: [] }); expect(s().books['u-1']).toBeUndefined(); expect(s().plan.used).toBe(1);
  });
});

describe('saved lives', () => {
  it('mends what is missing or damaged', () => {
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
  it('stays out of Android’s cloud backup, as the app promises', () => { expect(app.expo.android.allowBackup).toBe(false); });
  it('refuses a file that is something else', () => { for (const t of ['', 'hello', '[]', '{}', 'null', '{"billi":1}', '{"billi":1,"state":{"step":"home","cat":{"id":"C9"},"care":{"day":"2026-05-04"}}}']) expect(readBackup(t)).toBeNull(); });
});
