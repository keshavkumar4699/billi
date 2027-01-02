import { describe, expect, it } from 'vitest';
import { MEMORIES } from '../../src/care/lore';
import LIST from '../../assets/library/index.json';
import { TODAY, day, home, open, type App, type Saved } from './app';

const LIBRARY = LIST as { id: string; title: string; chapterSizes: number[] }[];
const TABS = ['Reading', 'Inventory', 'Your cat', 'Memory', 'Profile'] as const, when = (n: number) => Date.parse(`${day(n)}T19:00:00Z`);
const progress = (o: object) => ({ chapter: 0, beat: 0, top: 0, beats: 0, ms: 0, swipes: 0, started: when(-9), last: when(-1), ...o }), last = (id: string) => LIBRARY.find((b) => b.id === id)!.chapterSizes;
/** Someone who has read, kept and found a little of everything. */
const lived = (more: Saved = {}) => home({
  books: { alice: progress({ chapter: 1, beat: 12, top: 100, beats: 96, ms: 31 * 60_000, swipes: 104, last: when(0) }), thursday: progress({ chapter: 2, beat: 4, top: 300, beats: 61, ms: 16 * 60_000, swipes: 70, last: when(-3) }), glass: progress({ chapter: last('glass').length - 1, beat: last('glass').at(-1)!, top: last('glass').reduce((a, b) => a + b, 0), beats: 842, ms: 5 * 3_600_000, swipes: 913, finished: when(-2), last: when(-2) }) },
  done: ['glass'], shelves: ['Bedtime'], owned: ['raincoat', 'hat', 'ball'], gifts: [{ id: 'leaf', at: when(-2), streak: 1 }, { id: 'mouse', at: when(-1), streak: 2 }], badges: [{ days: 7, at: when(-1) }],
  kept: (['quote', 'note', 'like', 'pin', 'share'] as const).map((kind, i) => ({ id: `k${i}`, kind, book: 'alice', chapter: 0, beat: i, text: `Line number ${i + 1}`, ...(kind === 'note' ? { note: 'My own words' } : {}), at: when(-1) })),
  words: [{ word: 'waistcoat', meaning: 'a short coat without sleeves', book: 'alice', chapter: 0, beat: 7, at: when(-1) }], diary: [{ day: day(-1), entry: { kind: 'full' } as never, text: 'I ate until the bowl shone.' }],
  past: [{ cat: 'C5', name: 'Juno', stage: 2, from: day(-90), to: day(-12), book: 'glass' }], ...more, care: { streak: 2, bestStreak: 8, totalMs: 42 * 60_000, ...more.care },
});
const chosen = (a: App) => a.page.getByRole('tablist').last().getByRole('tab', { selected: true }).getAttribute('aria-label');
/** How far the row of five pages has slid, in pages. */
const slid = (a: App) => a.page.evaluate(() => { const row = [...document.querySelectorAll<HTMLElement>('[role=tablist]')].at(-1)!.parentElement!.children[0]; return -new DOMMatrix(getComputedStyle(row).transform).m41 / innerWidth; });
const place = async (a: App, name: string | RegExp) => (await a.button(name).boundingBox())!;

describe('3.1 Five tabs, shown as icons with no names', () => {
  it('in this order, and Reading opens first', async () => {
    const a = await open({ state: lived() }), bar = a.page.getByRole('tablist').last(), tabs = bar.getByRole('tab');
    expect(await tabs.evaluateAll((l) => l.map((e) => e.getAttribute('aria-label')))).toEqual(TABS); expect(await chosen(a)).toBe('Reading'); expect((await bar.innerText()).trim()).toBe('');
    // Side by side from left to right, each with a picture and room for a finger.
    const boxes = await tabs.evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(), p = e.querySelector('svg')!.getBoundingClientRect(); return [r.left, r.width, r.height, p.width]; }));
    for (const [i, [x, w, h, p]] of boxes.entries()) { expect(x).toBeCloseTo((i * 390) / 5, 0); expect(w).toBeGreaterThanOrEqual(44); expect(h).toBeGreaterThanOrEqual(44); expect(p).toBeGreaterThanOrEqual(30); }
    await a.close();
  });
});

describe('3.2 Sliding left or right changes the tab', () => {
  it('through all five and back, and not past the ends', async () => {
    const a = await open({ state: lived() });
    await a.swipe('right', 220); await a.later(500); expect(await chosen(a)).toBe('Reading');
    for (const t of TABS.slice(1)) { await a.swipe('left', 220, [300, 330]); await a.later(500); expect(await chosen(a)).toBe(t); }
    await a.swipe('left', 220, [300, 330]); await a.later(500); expect(await chosen(a)).toBe('Profile'); expect(await slid(a)).toBe(4);
    for (const t of [...TABS].reverse().slice(1)) { await a.swipe('right', 220, [90, 330]); await a.later(500); expect(await chosen(a)).toBe(t); }
    await a.close();
  });
  it('in 0.4 seconds, and a tap never has to wait for it', async () => {
    const a = await open({ state: lived() }); await a.freeze();
    await a.tap('Your cat'); await a.later(120); const some = await slid(a); expect(some).toBeGreaterThan(0.2); expect(some).toBeLessThan(1.99); await a.later(220); const nearly = await slid(a); expect(nearly).toBeGreaterThan(some); expect(nearly).toBeLessThan(2); await a.later(100); expect(await slid(a)).toBe(2);
    await a.tap('Inventory'); await a.later(60); await a.tap('Memory'); await a.later(440); expect(await slid(a)).toBe(3); expect(await chosen(a)).toBe('Memory');
    await a.close();
  });
  it('but a row that scrolls sideways keeps the finger', async () => {
    const a = await open({ state: lived() }); await a.tab('Memory'); const row = (await a.button('Lands').boundingBox())!; await a.swipe('left', 200, [300, row.y + 20]); await a.later(500); expect(await chosen(a)).toBe('Memory'); await a.close();
  });
  it('and a tap right after a slide still counts', async () => {
    const a = await open({ state: lived() });
    for (let i = 0; i < 4; i++) { await a.swipe(i % 2 ? 'right' : 'left', 220, [i % 2 ? 90 : 300, 330]); await a.later(500); await a.page.getByRole('tab', { name: 'Your cat' }).tap(); await a.later(500); expect(await chosen(a), `tap ${i + 1}`).toBe('Your cat'); await a.tab(i % 2 ? 'Reading' : 'Inventory'); }
    await a.close();
  });
});

describe('3.3 Inventory holds the books', () => {
  it('a card to go on reading, and books that are new, being read or finished', async () => {
    const a = await open({ state: lived() }); await a.tab('Inventory'); await a.sees('Continue reading', 'Alice’s Adventures in Wonderland', 'Finished', 'New', /\d+% read/);
    for (const b of LIBRARY) expect(await a.page.getByRole('button', { name: new RegExp(`^${b.title}, (new|finished|\\d+% read)$`) }).count(), b.title).toBe(1);
    expect(await a.button(/^The Absence of Mr Glass, finished$/).count()).toBe(1); expect(await a.button(/^Persuasion, new$/).count()).toBe(1);
    await a.tap(/^Continue reading Alice/); await a.later(500); expect(await chosen(a)).toBe('Reading'); await a.close();
  });
  it('that can be searched, sorted and put on shelves', async () => {
    const a = await open({ state: lived() }); await a.tab('Inventory'); const listed = () => a.page.locator('[role=button][aria-label],button[aria-label]').evaluateAll((l) => l.filter((e) => !e.closest('[aria-hidden=true],[inert]')).map((e) => e.getAttribute('aria-label')!).filter((t) => /, (new|finished|\d+% read)$/.test(t)).map((t) => t.replace(/, [^,]*$/, '')));
    expect((await listed()).slice(0, 3)).toEqual(['Alice’s Adventures in Wonderland', 'The Absence of Mr Glass', 'The Man Who Was Thursday']);
    await a.tap('Sort'); await a.tap('By title'); await a.later(400); const titles = await listed(); expect(titles).toEqual([...titles].sort((x, y) => x.localeCompare(y))); expect(titles).toHaveLength(LIBRARY.length);
    await a.page.getByLabel('Search your books').fill('austen'); await a.later(50); expect(await listed()).toEqual(['Persuasion']); await a.page.getByLabel('Search your books').fill('');
    for (const [chip, n] of [['Reading', 2], ['Finished', 1], ['New', LIBRARY.length - 3]] as const) { await a.page.getByRole('button', { name: chip, exact: true }).last().click(); await a.later(50); expect((await listed()).length, chip).toBe(n); }
    await a.tap(/^Persuasion, new$/); await a.tap('Bedtime'); await a.page.getByRole('button', { name: 'Close' }).first().click({ position: { x: 10, y: 10 } }); await a.later(500); expect((await a.state()).books.persuasion.shelf).toBe('Bedtime');
    await a.page.getByRole('button', { name: 'Bedtime', exact: true }).last().click(); await a.later(50); expect(await listed()).toEqual(['Persuasion']);
    await a.close();
  });
});

describe('3.4 Inventory also holds her things, her gifts and the way to the Shop', () => {
  it('with the Shop button in plain sight at the top', async () => {
    const a = await open({ state: lived() }); await a.tab('Inventory'); const shop = await place(a, 'Open the shop');
    expect(shop.y).toBeLessThan(a.height * 0.12); expect(Math.min(shop.width, shop.height)).toBeGreaterThanOrEqual(44); expect(await a.button('Open the shop').innerText()).toBe('Shop');
    await a.tap('Her things'); await a.sees('Raincoat', 'Straw hat', 'Ball of wool'); await a.tap(/^Raincoat/); expect((await a.state()).cat.wear).toEqual(['raincoat']);
    await a.tap('Gifts'); await a.sees('Found by Miso', '2 / 12'); expect(await a.button(/day 1 of a streak/).count() + await a.page.getByLabel(/day 1 of a streak/).count()).toBeGreaterThan(0);
    await a.tap('Open the shop'); await a.sees('The Shop'); await a.close();
  });
});

describe('3.5 The Cat tab is about her', () => {
  it('name, growth, personality, clothes, companion and streak', async () => {
    const a = await open({ state: lived() }); await a.tab('Your cat'); await a.sees('Miso', 'Growing up', 'Who Miso is becoming', '2 day streak', 'Two readers, two cats');
    for (const b of ['Call Miso', 'Dress Miso', 'Play with Miso', 'Companion', 'Pet Miso']) expect(await a.button(b).count(), b).toBe(1);
    await a.tap('Dress Miso'); await a.sees('Clothes', 'Raincoat'); await a.close();
  });
});

describe('3.6 Memory keeps everything that happened', () => {
  it('finished books with the time and the scrolls each one took', async () => { const a = await open({ state: lived() }); await a.tab('Memory'); await a.tap('Finished'); await a.sees('The Absence of Mr Glass', '5 h', '913 scrolls'); await a.close(); });
  it('new words, and every kind of thing that was kept', async () => {
    const a = await open({ state: lived() }); await a.tab('Memory'); await a.tap('Words'); await a.sees('waistcoat', 'a short coat without sleeves');
    await a.tap('Keepsakes'); await a.sees('All 5', 'Quotes 1', 'Notes 1', 'Likes 1', 'Pins 1', 'My own words'); expect(await a.button('Shared 1').count()).toBe(1); for (let i = 1; i < 6; i++) await a.sees(`Line number ${i}`);
    await a.tap('Notes 1'); await a.later(50); expect(await a.text()).not.toContain('Line number 1'); await a.close();
  });
  it('her diary, her memories of the laboratory, and the cats who are gone', async () => {
    const a = await open({ state: lived() }); await a.tab('Memory'); await a.tap('Diary'); await a.sees('Miso’s diary', 'I ate until the bowl shone.');
    await a.tap('Her past'); await a.sees('Before you met', '1 / 12', MEMORIES[0].title, 'Juno', 'The last book she heard was The Absence of Mr Glass.'); expect(await a.text()).not.toContain(MEMORIES[1].title); await a.close();
  });
  it('as a journey: the book is a land, and she walks as far as it was read', async () => {
    const a = await open({ state: lived() }); await a.tab('Memory'); await a.sees('Mushroom Deep', 'Exploring', 'Miso is here', /You set out into Mushroom Deep/, 'Line number 1', 'waistcoat', 'Miso came home');
    expect((await a.button(/^1 quote on this trail$/).count())).toBe(1); await a.close();
  });
});

describe('3.7 Profile has the settings', () => {
  it('every one the document names, with vibration and sound apart', async () => {
    const a = await open({ state: lived() }); await a.tab('Profile'); await a.sees('Asha’s card', 'Streak badges', 'Daily goal', 'Notifications', 'Quiet hours', 'Vibration', 'Sound', 'Child mode', 'Your plan', 'Your data', 'About');
    for (const b of ['7-day badge, earned', 'Notifications', 'Vibration', 'Sound', 'Child mode', 'Restore purchases', /^Save a backup/, 'Bring a backup back', /^Export notes and words/, 'Delete everything', 'Help', 'How billi uses AI', /^From /, /^Until /]) expect(await a.button(b).count(), String(b)).toBe(1);
    for (const g of [20, 40, 80]) expect(await a.button(new RegExp(`^${g} beats a day`)).count()).toBe(1);
    // The two have a heading each, and neither is inside the other.
    const heads = await a.page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[role=heading],h1,h2,h3')].map((e) => e.innerText)); expect(heads).toEqual(expect.arrayContaining(['Vibration', 'Sound']));
    await a.close();
  });
});

describe('3.8 The Shop is not a tab', () => {
  it('it opens over the others, and closes again', async () => { const a = await open({ state: lived() }); expect(await a.page.getByRole('tab', { name: /shop/i }).count()).toBe(0); await a.tab('Inventory'); await a.tap('Open the shop'); await a.sees('The Shop'); await a.tap('Leave the shop'); await a.later(500); expect(await chosen(a)).toBe('Inventory'); await a.close(); });
});

describe('3.9 While she is at the shelter, the Cat tab is empty', () => {
  it('and points to the Shop, where the fee is paid', async () => {
    const a = await open({ state: lived({ care: { place: 'shelter', shelterSince: day(-3), missed: 7, streak: 0 } }) }); await a.tab('Your cat'); await a.sees('Miso is at the shelter', 'Day 4 at the shelter', 'Bring Miso home');
    for (const b of ['Call Miso', 'Dress Miso', 'Play with Miso', 'Pet Miso', 'Companion']) expect(await a.button(b).count(), b).toBe(0);
    // An empty cushion, and only her collar.
    expect((await a.scene())!.under).toBe('S4'); await a.tap('Bring Miso home'); await a.sees('The Shop'); expect(await a.button(/^Bring her home, \$/).count()).toBe(1); await a.close();
  });
});

describe('3.10 Badges are in Profile and nowhere else', () => {
  it('once they have been handed over', async () => {
    const a = await open({ state: lived() }), here = () => a.page.locator('[aria-label*="-day badge"]').filter({ visible: true }).evaluateAll((l) => l.filter((e) => !e.closest('[aria-hidden=true],[inert]')).length);
    for (const t of TABS) { await a.tab(t); expect(await here(), t).toBe(t === 'Profile' ? 5 : 0); } await a.close();
  });
});
