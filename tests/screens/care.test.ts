import { describe, expect, it } from 'vitest';
import { TODAY, day, home, open, type App, type Saved } from './app';
import { at, settled } from './beats';

/** The app was last opened this many days ago. */
const since = (days: number, more: Saved = {}) => home({ ...more, care: { day: day(-days), ...more.care }, counted: { day: day(-days), keys: [] } });
const dismiss = async (a: App, name: string | RegExp) => { await a.later(600); await a.tap(name); await a.later(600); };
/** Reads this many more beats, staying on each for long enough. */
const read = async (a: App, n: number) => { for (let i = 0; i < n; i++) { await a.later(7600); if (i < n - 1) await a.swipe('up'); } };
const careOf = async (a: App) => (await a.state()).care;

describe('5.1 Five beats a day keep her safe', () => {
  it('and the Cat tab says what is left for today', async () => {
    const a = await open({ state: at(8, { care: { beatsToday: 3 } }) }); await a.tab('Your cat'); await a.sees('Miso is ready for a story', '2 more beats keep her well today.', '2 things left for today', '3 / 5', '3 / 20');
    await a.tab('Reading'); await read(a, 2); await a.tab('Your cat'); await a.sees('Miso has eaten', '15 more beats and she’s full.', '1 thing left for today', '5 of 20 beats'); await a.close();
  });
});

describe('5.3 The full goal fills her belly and clears every missed day', () => {
  it('all at once', async () => {
    const a = await open({ state: at(8, { care: { beatsToday: 18, missed: 3, streak: 0 } }) }); await a.tab('Your cat'); await a.tab('Reading'); await read(a, 2); await a.later(600); expect(await careOf(a)).toMatchObject({ beatsToday: 20, missed: 0, streak: 1 });
    await a.tab('Your cat'); await dismiss(a, 'Thank her'); await a.sees('Miso is full', 'Belly full', 'Everything is done for today', '1 day streak'); expect((await a.scene())!.under).toBe('S1'); await a.close();
  });
});

describe('5.4 Day 1 hungry, day 4 weak, day 7 at the shelter', () => {
  it.each([[1, 'Miso is hungry', 'S2'], [3, 'Miso is hungry', 'S2'], [4, 'Miso is weak', 'S3'], [5, 'Miso is weak', 'S3']] as const)('after %i missed days: %s', async (days, says, scene) => {
    const a = await open({ state: since(days) }); await a.later(500); if (days > 1) await dismiss(a, 'Look around first'); await a.tab('Your cat'); await a.sees(says); expect((await a.scene())!.under).toBe(scene); expect((await careOf(a)).missed).toBe(days); await a.close();
  });
  it('after 7 she is at the shelter, whatever the reader said before', async () => {
    const a = await open({ state: since(7) }); await a.later(700); await a.sees('Miso is at the shelter'); await a.plays('S4'); expect(await a.heard()).toContain('bell'); expect(await careOf(a)).toMatchObject({ place: 'shelter', shelterSince: TODAY }); await a.close();
  });
});

describe('5.5 On day 6 the reader is asked', () => {
  const sixth = () => open({ state: since(6) });
  it('and reading is the first answer', async () => { const a = await sixth(); await a.later(700); await a.sees('Miso is very weak', /makes up for all 6 days/, /goes to the shelter tomorrow/, 'a daily fee'); await a.tap('Read to Miso'); await a.later(600); expect(await a.page.getByRole('tab', { name: 'Reading' }).getAttribute('aria-selected')).toBe('true'); expect((await careOf(a)).place).toBe('home'); await a.close(); });
  it('and saying yes only sends her sooner', async () => { const a = await sixth(); await a.later(700); await a.tap('Send her now'); await a.later(900); expect(await careOf(a)).toMatchObject({ place: 'shelter', shelterSince: TODAY }); await a.sees('Miso is at the shelter'); await a.close(); });
});

describe('5.6 The shelter fee is paid in the Shop', () => {
  it('once, and then she comes home', async () => {
    const a = await open({ state: home({ care: { place: 'shelter', shelterSince: day(-3), missed: 7 } }) }); await a.tab('Your cat'); await a.sees('Day 4 at the shelter', '$0.79 today'); await a.tap('Bring Miso home'); await a.later(300); await a.sees('this is day 4', 'you pay once', 'Each day adds 20 cents. It never goes above $5.99.');
    await a.tap('Bring her home, $0.79'); await a.later(300); expect(await careOf(a)).toMatchObject({ place: 'home', missed: 0, shelterSince: null }); await a.later(900); await a.sees('Miso is home'); await a.plays('N5', 'S5'); await a.tap('Let her settle in'); await a.later(600);
    // 5.9: for a few days she keeps her distance.
    await a.sees('Miso is a little shy'); await a.close();
  });
});

describe('5.7 After 30 days at the shelter she is gone', () => {
  it('and her page is kept in Memory', async () => {
    const a = await open({ state: home({ care: { day: day(-1), place: 'shelter', shelterSince: day(-30), missed: 7 } }) }); await a.later(700); await a.sees('Goodbye, Miso', 'Everything you read together is kept on her page.'); await a.plays('S8'); await a.tap('Open Miso’s page'); await a.later(700); await a.sees('Her past', 'Miso', 'Before you met'); expect((await a.state()).past).toMatchObject([{ name: 'Miso', cat: 'C2' }]);
    await a.tab('Your cat'); await a.sees('It’s quiet here'); await a.tap('Open the Shop'); await a.sees('From the same laboratory'); await a.close();
  });
});

describe('5.8 Child mode has no fee and no death', () => {
  it('the shelter costs nothing, and three full goals bring her home', async () => {
    const child = { child: true, age: 9 }, a = await open({ state: at(8, { reader: child, care: { place: 'shelter', shelterSince: day(-2), missed: 7, childGoalDays: 2, beatsToday: 19 } }) });
    await a.tab('Your cat'); await a.sees('Miso is at the shelter', '2 of 3 full bellies', '1 to go'); expect(await a.text()).not.toMatch(/\$|fee|cent/); await a.tab('Inventory'); await a.tap('Open the shop'); await a.later(300); await a.sees('Fill her belly on 1 more day and she comes home.'); expect(await a.text()).not.toMatch(/Bring her home, \$|20 cents/); await a.tap('Leave the shop');
    await a.tab('Reading'); await a.later(8000); expect((await careOf(a)).place).toBe('home'); await a.tab('Your cat'); await a.later(900); await a.sees('Miso is home'); await a.plays('K2'); await a.tap('Hold her'); await a.later(900); await a.sees('Miso brought you'); await a.close();
  });
  it('and however long it takes, she is still there', async () => { const a = await open({ state: home({ reader: { child: true, age: 9 }, care: { day: day(-50), place: 'shelter', shelterSince: day(-90), missed: 7 } }) }); await a.later(900); expect((await careOf(a)).place).toBe('shelter'); expect((await a.state()).past).toEqual([]); await a.close(); });
});

describe('5.10 Hunger shows in every tab', () => {
  it.each([[2, 'S2', /too hungry to walk/], [4, 'S3', /too hungry to walk/]] as const)('after %i missed days', async (missed, scene, trail) => {
    const a = await open({ state: home({ care: { missed } }) });
    for (const t of ['Reading', 'Inventory', 'Your cat', 'Profile'] as const) { await a.tab(t); await a.later(600); const s = await a.scene(); expect(s!.under, t).toBe(scene); }
    await a.tab('Memory'); await a.sees(trail); await a.close();
  });
});

describe('6.1 She grows with the time spent reading', () => {
  it('and the reader sees it when it happens', async () => {
    const a = await open({ state: at(8, { care: { totalMs: 15 * 60_000 - 3000 } }) }); await a.tab('Your cat'); await a.sees('Kitten', /15 min/); await a.tab('Reading'); await a.later(9000); await a.tap('Miso looks bigger today. Open it.'); await a.plays('E4'); await a.sees('Growing up', 'Miso is a young cat now', '15 minutes'); await a.tap('Well done, both of you'); await a.later(500); await a.tab('Your cat'); await a.sees('Young cat, 12 days with you'); await a.close();
  });
});

describe('6.2 What she hears shapes her', () => {
  it.each([['mystery', 'Inquisitive'], ['poetry', 'Dreamy']] as const)('%s makes her %s', async (genre, trait) => { const a = await open({ state: home({ cat: { taste: { [genre]: 60 } } }) }); await a.tab('Your cat'); await a.sees('Who Miso is becoming', trait); await a.close(); });
});

describe('6.3 A streak brings small gifts', () => {
  it('for every day with a full goal, and they are kept in Inventory', async () => {
    const a = await open({ state: at(8, { care: { beatsToday: 19, streak: 3, bestStreak: 3 } }) }); await a.later(8000); await a.tap('Miso brought you something. Open it.'); await a.plays('D3'); await a.sees('A gift for you', '4', 'days in a row'); const [gift] = (await a.state()).gifts; expect(gift).toMatchObject({ streak: 4 });
    await a.tap('Thank her'); await a.later(600); await a.tab('Inventory'); await a.tap('Gifts'); await a.sees('1 / 12'); expect(await a.page.getByLabel(/, day 4 of a streak$/).count()).toBe(1); await a.close();
  });
});

describe('6.4 Long streaks earn badges', () => {
  it.each([6, 99, 199])('the day after day %i', async (streak) => {
    const a = await open({ state: at(8, { care: { beatsToday: 19, streak, bestStreak: streak } }) }); await a.later(8000); await a.tap(/Open it\.$/); await a.later(500); await a.tap('Thank her'); await a.later(900); if (!(await a.button('Keep it').count())) await a.tap(/Open it\.$/); await a.later(400); await a.plays('E5'); await a.sees('New badge', String(streak + 1));
    // It can be shared as a picture.
    const packed: string[] = []; a.page.on('request', (r) => { const f = /(\w+?)\.[0-9a-f]+\.ttf/.exec(r.url()); if (f) packed.push(f[1]); });
    const [file] = await Promise.all([a.page.waitForEvent('download'), a.tap('Share the picture')]); expect(file.suggestedFilename()).toBe(`billi ${streak + 1} days.png`);
    // The picture is drawn in billi’s own letters, which have to travel inside it.
    expect([...new Set(packed)].sort()).toEqual(['FrauncesSoft_700Bold', 'Rubik_600SemiBold', 'Rubik_700Bold']); await a.tap('Keep it'); await a.later(600); await a.tab('Profile'); expect(await a.button(`${streak + 1}-day badge, earned`).count()).toBe(1); await a.close();
  });
});

describe('6.5 Her happiness shows as small hearts', () => {
  it('in the Cat tab, and nothing there can be bought or spent', async () => {
    const hearts = async (more: Saved) => { const a = await open({ state: home(more) }); await a.tab('Your cat'); const n = Number(/has (\d) of 5/.exec((await a.button(/of 5 hearts/).getAttribute('aria-label'))!)![1]); return [a, n] as const; };
    const [a, plain] = await hearts({}), [b, more] = await hearts({ cat: { wear: ['ribbon'] }, owned: ['ribbon', 'ball'], care: { beatsToday: 20 }, force: 'spring' }); expect(more).toBeGreaterThan(plain); await b.close();
    await a.tap(/of 5 hearts/); await a.sees('What fills her hearts', 'You read to her today', 'She’s wearing something', 'She has a toy', 'It’s spring', 'They can’t be bought, spent or lost for good.'); expect(await a.page.locator('[aria-modal=true] [role=button]').count()).toBe(0); await a.close();
  });
});

describe('6.6 She answers to her name, greets the reader and keeps a diary', () => {
  it('a tap on her name calls her', async () => { const a = await open({ state: home() }); await a.tab('Your cat'); await a.later(4000); await a.tap('Call Miso'); await a.plays('X4'); await a.close(); });
  it('she looks up when they come at their usual time', async () => { const hours = [13, 13, 13, 13], a = await open({ state: home({ reader: { hours } }) }); await a.plays('X4'); expect((await a.state()).greeted).toBe(TODAY); await a.close(); const b = await open({ state: home({ reader: { hours } }), time: '16:30' }); await b.later(600); expect((await b.scene())!.id).not.toBe('X4'); await b.close(); });
  it('and writes a line about the day', async () => { const a = await open({ state: at(8, { care: { beatsToday: 19 } }) }); await a.later(8000); await settled(a); const [line] = (await a.state()).diary; expect(line.day).toBe(TODAY); await a.tab('Memory'); await a.tap('Diary'); await a.sees('Miso’s diary', line.text); await a.close(); });
});
