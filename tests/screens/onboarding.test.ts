import { describe, expect, it } from 'vitest';
import { open, type App } from './app';

/** The words on the page in the story. */
const beat = (a: App) => a.page.locator('[data-words]').last().innerText();
/** How a new reader gets through the story, one step after another. */
const WAY = {
  age: async (a: App) => { await a.page.getByLabel('Your age').fill('24'); await a.tap('Begin'); },
  canal: async (a: App) => { await a.page.touchscreen.tap(195, 260); },
  closer: (a: App) => a.tap('Offer her some food'),
  food: (a: App) => a.later(4500),
  book: (a: App) => a.tap('Read it to her'),
  reading: async (a: App) => { for (let i = 0; i < 3; i++) { await a.later(4000); await a.swipe('up'); } },
  glow: (a: App) => a.tap('Look closer'),
  tag: (a: App) => a.tap('Give her a name'),
  name: async (a: App) => { await a.page.getByLabel('Her name').fill('Miso'); await a.tap('Call her Miso'); await a.tap('Hello, Miso'); },
  genre: async (a: App) => { await a.tap('Fantasy'); await a.tap('Next'); },
  shelf: (a: App) => a.tap(/^Start with /),
  promise: async (a: App) => { await a.tap(/^40 beats/); await a.tap('Promise Miso'); },
  ask: (a: App) => a.tap('Not now'),
  terms: async (a: App) => { await a.tap('Take Miso home'); await a.later(900); },
};
type Step = keyof typeof WAY | 'home';
const upTo = async (step: Step) => { const a = await open(); for (const [id, go] of Object.entries(WAY)) { if (id === step) break; await go(a); } return a; };

describe('2.1 A short story comes before the first screen, and needs no upload', () => {
  it('from the canal to her first evening at home', async () => {
    const a = await open(); expect(await a.page.getByRole('tablist').count()).toBe(0);
    for (const [id, go] of Object.entries(WAY)) { expect(await a.page.getByRole('tablist').count(), id).toBe(0); await go(a); }
    await a.tap('Skip'); await a.later(600); expect(await a.page.getByRole('tab', { name: 'Reading' }).getAttribute('aria-selected')).toBe('true');
    const s = await a.state(); expect(s).toMatchObject({ step: 'home', cat: { id: 'C2', name: 'Miso' }, reader: { age: 24, child: false, goal: 40, genre: 'fantasy' }, plan: { kind: 'trial', used: 0 }, uploads: [] });
    // What was read by the canal already fed her.
    expect(s.care.beatsToday).toBe(3); await a.close();
  });
  it('it can be skipped', async () => { const a = await upTo('canal'); await a.tap('Skip the story'); await a.sees('What will you call her?'); await a.close(); });
});

describe('2.2 Age 14 or under turns on child mode', () => {
  it('the age is the first question, and there is only one', async () => { const a = await open(); await a.sees('How old are you?', 'A cat who lives on books'); expect(await a.page.locator('input').count()).toBe(1); await a.page.getByLabel('Your age').fill('3'); expect(await a.button('Begin').isDisabled()).toBe(true); await a.close(); });
  it.each([[14, true], [15, false]])('at %i: %s', async (age, child) => {
    const a = await open(); await a.page.getByLabel('Your age').fill(String(age)); await a.tap('Begin'); await a.tap('Skip the story'); for (const step of ['name', 'genre', 'shelf', 'promise', 'ask'] as const) await WAY[step](a);
    // A child reads nothing about fees or about losing her.
    if (child) { await a.sees('Child mode is on', 'she always comes home', 'asks a grown-up first'); expect(await a.text()).not.toMatch(/gone for good|\$0\.29/); } else expect(await a.text()).not.toContain('Child mode');
    await WAY.terms(a); expect((await a.state()).reader).toMatchObject({ age, child }); await a.close();
  });
});

describe('2.3 By the canal she wants neither company nor food, until a book falls open', () => {
  it('a tap brings the reader closer', async () => { const a = await upTo('canal'); await a.plays('O1'); await a.sees('It’s raining on the canal.'); expect(await a.heard()).toContain('rain'); await WAY.canal(a); await a.plays('O2'); await a.close(); });
  it('ordinary food doesn’t interest her', async () => { const a = await upTo('food'); await a.plays('O3'); await a.sees('She isn’t interested.'); expect(await a.button('Read it to her').count()).toBe(0); await a.close(); });
  it('then the wind drops a book', async () => { const a = await upTo('book'); await a.plays('O4'); await a.sees('the wind drops a book'); await a.later(2500); expect(await a.heard()).toEqual(expect.arrayContaining(['clink', 'wind', 'rustle'])); await a.close(); });
});

describe('2.4 One swipe and her ear twitches, a few more and her belly glows', () => {
  it('which is how swiping is learned', async () => {
    const a = await upTo('reading'), first = await beat(a); await a.later(4000); await a.swipe('up'); await a.plays('O5'); await a.later(400); expect(await beat(a)).not.toBe(first);
    await a.later(4000); await a.swipe('up'); await a.later(4000); await a.swipe('up'); await a.plays('O6'); await a.sees('Her belly is glowing.'); await a.later(3000); expect(await a.heard()).toContain('chime'); await a.close();
  });
});

describe('2.5 A faded tag hangs on her collar', () => {
  it('and nobody explains it', async () => { const a = await upTo('tag'); await a.plays('O7'); await a.sees('a worn brass tag on her collar'); expect(await a.text()).not.toMatch(/laborator|experiment/i); await a.close(); });
});

describe('2.6 The reader names her', () => {
  it('with a name of their own, or one that is offered', async () => { const a = await upTo('name'); expect(await a.button(/^Call her/).isDisabled()).toBe(true); await a.tap('Kajal'); await a.tap('Call her Kajal'); await a.plays('O8'); await a.tap('Hello, Kajal'); await a.sees('What do you like to read?'); await a.close(); });
});

describe('2.7 The reader picks a genre, then a book', () => {
  it('ten genres, and she reacts to the choice', async () => { const a = await upTo('genre'); await a.sees('What do you like to read?'); expect(await a.page.getByRole('radio').count()).toBe(10); await a.tap('Mystery'); await a.plays('O9'); await a.close(); });
  it('the built-in one, or one of their own', async () => {
    const a = await upTo('shelf'); await a.sees('A first book for Miso'); await a.tap('I’ll add a book of my own after this'); for (const step of ['shelf', 'promise', 'ask', 'terms'] as const) await WAY[step](a);
    await a.tap('Skip'); await a.later(600); await a.sees('Before your first book'); await a.close();
  });
});

describe('2.8 The reader promises 20, 40 or 80 beats a day, then is asked about notifications', () => {
  it('in this order', async () => { const a = await upTo('promise'); await a.sees('20 beats', '40 beats', '80 beats'); expect(await a.text()).not.toContain('Can she call you?'); await a.tap(/^80 beats/); await a.plays('O10'); await a.tap('Promise Miso'); await a.sees('Can she call you?'); await a.tap('Not now'); await WAY.terms(a); expect((await a.state()).reader.goal).toBe(80); await a.close(); });
});

describe('2.9 A guide shows what each tab is for', () => {
  it('in the order of the tabs', async () => {
    const a = await upTo('home'), titles = ['This is where you read', 'Your books, and her things', 'Her own room', 'The road you’ve walked', 'Your library card'];
    for (const [i, title] of titles.entries()) { await a.sees(title); await a.tap(i < 4 ? 'Next' : 'Start reading'); await a.later(600); }
    expect(await a.text()).not.toContain('Your library card'); await a.close();
  });
});

describe('10.7 The price and the terms are shown before the free days begin', () => {
  it('both plans, and that they renew', async () => { const a = await upTo('terms'); await a.sees('Your first 3 days are free', '$4.99', '$9.99', 'renews until you cancel'); expect(await a.page.getByRole('tablist').count()).toBe(0); await a.close(); });
});
