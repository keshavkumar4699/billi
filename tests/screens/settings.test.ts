import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TODAY, day, home, open, type App, type Saved } from './app';
import { at } from './beats';

const profile = async (o: Parameters<typeof open>[0]) => { const a = await open(o); await a.tab('Profile'); return a; };
const on = (a: App, name: string) => a.button(name).getAttribute('aria-checked');
/** What she looks like on the screen in front. */
const drawn = (a: App) => a.page.evaluate(() => [...document.querySelectorAll('[data-scene]')].filter((x) => { const r = x.getBoundingClientRect(); return r.right > 1 && r.left < innerWidth - 1; }).at(-1)!.innerHTML);
const save = async (a: App, button: RegExp) => { const [d] = await Promise.all([a.page.waitForEvent('download'), a.tap(button)]); return { name: d.suggestedFilename(), text: readFileSync(await d.path(), 'utf8') }; };
const give = async (a: App, button: string, name: string, text: string) => { const [p] = await Promise.all([a.page.waitForEvent('filechooser'), a.tap(button)]); await p.setFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) }); await a.later(500); };

describe('11.3 Quiet hours are the reader’s own', () => {
  it('from and until, by the hour', async () => { const a = await profile({ state: home() }); await a.sees('Quiet hours', 'Nothing is sent between these'); await a.tap(/^From /); await a.sees('Quiet from'); await a.tap('23:00'); await a.later(400); await a.tap(/^Until /); await a.sees('Quiet until'); await a.tap('6:00'); await a.later(400); expect((await a.state()).prefs.quiet).toEqual({ from: 23, to: 6 }); await a.sees('From 23:00', 'Until 6:00'); await a.close(); });
});

describe('13.1 Vibration and sound each have a section and a switch of their own', () => {
  it('and one never changes the other', async () => {
    const a = await profile({ state: home() }); for (const title of ['Vibration', 'Sound']) expect(await a.page.getByRole('heading', { name: title, exact: true }).count(), title).toBe(1); expect(await a.text()).not.toMatch(/sound only/i);
    await a.tap('Sound'); await a.later(200); expect([await on(a, 'Vibration'), await on(a, 'Sound')]).toEqual(['true', 'false']); await a.tap('Vibration'); await a.tap('Sound'); await a.later(200); expect([await on(a, 'Vibration'), await on(a, 'Sound')]).toEqual(['false', 'true']); expect((await a.state()).prefs).toMatchObject({ buzz: false, sound: true }); await a.close();
  });
  it('with sound off, nothing is heard', async () => { for (const sound of [true, false]) { const a = await open({ state: at(8, { prefs: { sound } }) }); await a.later(3000); await a.heard(); const lift = await a.press(a.button('Tickle Miso')); await a.later(4000); expect([...new Set(await a.heard())], String(sound)).toEqual(sound ? ['purr'] : []); await lift(); await a.close(); } });
});

describe('13.7 With reduced motion she holds a still pose', () => {
  it.each([['the phone’s own setting', { still: true }, {}], ['the switch in Profile', {}, { prefs: { still: true } }]] as [string, { still?: boolean }, Saved][])('%s', async (_, phone, saved) => { const a = await open({ ...phone, state: at(8, saved) }); await a.later(4000); const now = await drawn(a); await a.later(1500); expect(await drawn(a)).toBe(now); await a.close(); });
  it('and without it she is never frozen', async () => { const a = await open({ state: at(8) }); await a.later(4000); const now = await drawn(a); await a.later(1500); expect(await drawn(a)).not.toBe(now); await a.close(); });
  it('the switch works at once', async () => { const a = await profile({ state: home() }); await a.tap('Hold still'); await a.later(300); expect(await on(a, 'Hold still')).toBe('true'); await a.tab('Reading'); await a.later(3000); const now = await drawn(a); await a.later(1500); expect(await drawn(a)).toBe(now); await a.close(); });
});

const KEPT = { kept: [{ id: 'k1', kind: 'quote', book: 'alice', chapter: 0, beat: 2, text: 'Down the rabbit-hole.', at: 1 }, { id: 'k2', kind: 'note', book: 'alice', chapter: 1, beat: 0, text: 'Curiouser and curiouser!', note: 'Read this to Dadi.', at: 2 }], words: [{ word: 'burrow', meaning: 'a hole that a rabbit digs', book: 'alice', at: 3 }] } as unknown as Saved;
describe('17.1 A backup brings everything back', () => {
  it('on another phone, from one file', async () => {
    const a = await profile({ state: at(8, { ...KEPT, care: { streak: 12, bestStreak: 30 }, owned: ['raincoat'] }) }), file = await save(a, /^Save a backup/); expect(file.name).toBe(`billi-backup-${TODAY}.json`); await a.sees('Backup saved'); await a.close();
    const b = await profile({ state: home({ cat: { name: 'Tutu', id: 'C4' } }) }); await give(b, 'Bring a backup back', file.name, file.text); await b.sees('Bring Miso back?', 'This replaces everything in the app now, including Tutu.'); expect((await b.state()).cat.name).toBe('Tutu'); await b.tap('Bring Miso back'); await b.later(700);
    expect(await b.state()).toMatchObject({ cat: { name: 'Miso', id: 'C2' }, care: { streak: 12, bestStreak: 30 }, owned: ['raincoat'], books: { alice: { beat: 8 } }, kept: [{ id: 'k1' }, { id: 'k2' }], words: [{ word: 'burrow' }] }); await b.close();
  });
  it('another file changes nothing', async () => { const a = await profile({ state: home() }); for (const text of ['not a backup', '{"billi":1}', JSON.stringify({ billi: 1, state: { step: 'home', cat: { id: 'C9' }, care: { day: TODAY } } })]) { await give(a, 'Bring a backup back', 'x.json', text); await a.sees('That file isn’t a billi backup'); await a.later(5000); } expect((await a.state()).cat.name).toBe('Miso'); await a.close(); });
});

describe('17.2 Notes, quotes and words can be taken out as text', () => {
  it('sorted by book', async () => { const a = await profile({ state: home(KEPT) }), file = await save(a, /^Export notes and words/); expect(file.name).toBe('billi-notes.txt'); expect(file.text).toContain('Alice'); for (const x of ['“Down the rabbit-hole.”', '“Curiouser and curiouser!”', 'Read this to Dadi.', 'burrow: a hole that a rabbit digs']) expect(file.text).toContain(x); await a.close(); });
  it('with nothing kept yet, it says so', async () => { const a = await profile({ state: home() }); await a.tap(/^Export notes and words/); await a.sees('There’s nothing to export yet'); await a.close(); });
});

describe('17.3 Everything can be deleted', () => {
  it('after one question, and then the app is new', async () => {
    const a = await profile({ state: home(KEPT) }); await a.page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('billi-books', 1); r.onupgradeneeded = () => r.result.createObjectStore('books'); r.onsuccess = () => { const t = r.result.transaction('books', 'readwrite'); t.objectStore('books').put('[]', 'mine'); t.oncomplete = () => { r.result.close(); ok(); }; }; }));
    await a.tap('Delete everything'); await a.later(400); await a.sees('Delete everything?', 'Only a backup can bring them back.'); await a.tap('Keep Miso'); await a.later(500); expect((await a.state()).step).toBe('home');
    await a.tap('Delete everything'); await a.later(400); await a.tap('Delete everything'); await a.later(700); await a.sees('How old are you?'); expect(JSON.stringify(await a.state())).not.toMatch(/Miso|Asha|rabbit|Dadi/); expect((await a.state()).step).toBe('new'); await a.close();
  });
  it('a book of one’s own goes too', async () => {
    const mine = { id: 'mine', title: 'My Own', author: '', genre: 'mystery' as const, chapterSizes: [1], source: 'upload' as const }, a = await profile({ state: home({ uploads: [mine] }) });
    const books = () => a.page.evaluate(() => new Promise<unknown[]>((ok) => { const r = indexedDB.open('billi-books', 1); r.onupgradeneeded = () => r.result.createObjectStore('books'); r.onsuccess = () => { const q = r.result.transaction('books').objectStore('books').getAllKeys(); q.onsuccess = () => { r.result.close(); ok(q.result); }; }; }));
    await a.page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('billi-books', 1); r.onupgradeneeded = () => r.result.createObjectStore('books'); r.onsuccess = () => { const t = r.result.transaction('books', 'readwrite'); t.objectStore('books').put('[]', 'mine'); t.oncomplete = () => { r.result.close(); ok(); }; }; })); expect(await books()).toEqual(['mine']);
    await a.tap('Delete everything'); await a.later(400); await a.tap('Delete everything'); await a.later(700); await a.sees('How old are you?'); expect(await books()).toEqual([]); await a.close();
  });
});

describe('17.5 In child mode, a parent decides what matters', () => {
  const child = () => profile({ state: home({ reader: { child: true, age: 9 } }) });
  it.each(['Her weather', 'Stop renewing', 'Restore purchases', 'Delete everything', 'Child mode'])('%s', async (what) => { const a = await child(); await a.tap(new RegExp(`^${what}`)); await a.later(400); await a.sees('Ask a grown-up'); const was = await a.state(); await a.page.getByLabel(/times/).fill('3'); await a.tap('Go on'); await a.sees('That isn’t it. Try again.'); expect(await a.state()).toEqual(was); await a.close(); });
  it('turning child mode on needs nobody, turning it off does', async () => { const a = await profile({ state: home({ prefs: { weather: 'live' } }) }); await a.tap('Child mode'); await a.sees('Child mode is on'); await a.later(300); expect(await a.state()).toMatchObject({ reader: { child: true }, prefs: { weather: 'seasons' } }); await a.tap('Child mode'); await a.later(400); await a.grownUp(); await a.sees('Child mode is off'); expect((await a.state()).reader.child).toBe(false); await a.close(); });
});

describe('10.10 A plan can be stopped', () => {
  it('and lasts until its day', async () => { const a = await profile({ state: home() }); await a.sees(/Renews on 1 February/); await a.tap(/^Stop renewing/); await a.sees('Miso stays awake until 1 February', 'Ends on 1 February'); expect((await a.state()).plan).toMatchObject({ kind: 'reader', cancelled: true, until: day(22) }); await a.close(); });
});
