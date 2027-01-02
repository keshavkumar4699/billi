import { describe, expect, it } from 'vitest';
import { LAB, catLabel } from '../../src/cat/cats';
import { TODAY, day, home, open, type App } from './app';
import { at, settled } from './beats';

const shop = async (state: object) => { const a = await open({ state }); await a.tab('Inventory'); await a.tap('Open the shop'); await a.later(500); return a; };
const plans = async (state: object) => { const a = await shop(state); await a.tap('See the plans'); await a.later(500); return a; };
const careOf = async (a: App) => (await a.state()).care;
const PAST = [{ name: 'Miso', cat: 'C2' as const, stage: 2, from: day(-60), to: TODAY, book: 'Alice’s Adventures in Wonderland' }];
const gone = (o: object = {}) => home({ care: { place: 'gone' }, past: PAST, ...o });

describe('1.2 Five cats from the same laboratory wait in the Shop', () => {
  it('with the same brass tag, each with her own ways', async () => {
    const a = await shop(home()); await a.sees('From the same laboratory', 'Five more cats with a brass tag like Miso’s.'); expect(await a.page.getByRole('radio').evaluateAll((l) => l.map((e) => e.getAttribute('aria-label')))).toEqual(LAB.map(catLabel));
    const said = new Set<string>(); for (const id of LAB) { await a.tap(catLabel(id)); await a.later(200); const t = await a.text(); said.add(t.slice(t.indexOf(catLabel(id), t.indexOf('they wait here')))); } expect(said.size).toBe(5);
    // One cat lives with the reader at a time.
    expect(await a.button(/^Adopt/).count()).toBe(0); await a.close();
  });
});

describe('10.1 Everything in the Shop is free and kept', () => {
  it('ten things, taken with a tap, and no coins anywhere', async () => {
    const a = await shop(home()); expect(await a.page.getByRole('button', { name: /^Take the .*, free$/ }).count()).toBe(10); expect(await a.text()).not.toMatch(/\bcoins?\b|\bgems?\b/i);
    for (const what of ['raincoat', 'straw hat', 'ball of wool']) { await a.tap(`Take the ${what}, free`); await a.later(300); } expect((await a.state()).owned).toEqual(expect.arrayContaining(['raincoat', 'hat', 'ball'])); await a.tap('Leave the shop'); await a.tap('Her things'); await a.sees('Raincoat', 'Straw hat', 'Ball of wool');
    // Worn and taken off again, it is still hers.
    await a.tab('Your cat'); await a.tap('Dress Miso'); await a.later(400); await a.tap('Raincoat'); await a.later(300); expect((await a.state()).cat.wear).toEqual(['raincoat']); await a.tap('Take everything off'); await a.later(300); expect(await a.state()).toMatchObject({ cat: { wear: [] }, owned: expect.arrayContaining(['raincoat']) }); await a.close();
  });
});

describe('10.2 The trial is three days, for adults and children', () => {
  it.each([false, true])('with the shared shelf and one book of their own (child: %s)', async (child) => {
    const a = await shop(home({ reader: { child, age: child ? 9 : 24 }, plan: { kind: 'trial', since: TODAY, until: day(2), used: 0 } })); await a.sees('1 of 1 left in your trial', 'The shared shelf is always open.'); await a.tap('See the plans'); await a.later(400); await a.sees('Your trial has 2 days left.', 'one book of your own is included', 'Nothing is charged by itself.'); await a.close();
  });
});

describe('10.3 Two plans, by the month or the year', () => {
  it('with the document’s prices and numbers of books', async () => {
    const a = await plans(home({ plan: { kind: 'trial', until: day(2), used: 0 } })), cards = () => a.page.getByRole('radio', { name: /books of your own/ }).evaluateAll((l) => l.map((e) => e.getAttribute('aria-label')));
    expect(await cards()).toEqual(['Reader, $4.99 a month, 4 books of your own each month', 'Reader Plus, $9.99 a month, 12 books of your own each month']); await a.sees('It renews every month at $4.99 until you cancel');
    await a.tap(/^Yearly/); expect(await cards()).toEqual(['Reader, $49.99 a year, 48 books of your own each year', 'Reader Plus, $99.99 a year, 144 books of your own each year']);
    await a.tap(/^Reader Plus/); await a.sees('It renews every year at $99.99 until you cancel'); await a.tap('Choose Reader Plus, $99.99 a year'); await a.later(500); expect((await a.state()).plan).toMatchObject({ kind: 'plus', yearly: true }); await a.close();
  });
});

describe('10.4 The shelter fee goes up in the store’s steps', () => {
  it.each([[1, '$0.29'], [2, '$0.39'], [5, '$0.99'], [30, '$5.99']])('on day %i: %s', async (days, fee) => { const a = await shop(home({ care: { place: 'shelter', shelterSince: day(1 - days), missed: 7 } })); await a.sees(`this is day ${days}`, `Bring her home, ${fee}`); await a.close(); });
});

describe('10.5 A new cat costs $10', () => {
  it('when nobody lives with the reader any more', async () => {
    const a = await shop(gone()); await a.sees('Miso’s page is in Memory'); await a.tap(catLabel('C4')); await a.tap('Adopt, $10'); await a.later(300); expect(await a.button(/^Take .* home, \$10$/).isDisabled()).toBe(true); await a.page.getByLabel('Her name').fill('Mirch'); await a.tap('Take Mirch home, $10'); await a.plays('E3');
    expect(await a.state()).toMatchObject({ cat: { id: 'C4', name: 'Mirch', met: TODAY }, care: { place: 'home', missed: 0, totalMs: 0 }, past: [{ name: 'Miso' }] }); await a.close();
  });
  it('and a child can’t buy one', async () => { const a = await shop(gone({ reader: { child: true, age: 9 } })); expect(await a.button(/Adopt/).count()).toBe(0); expect(await a.text()).not.toContain('$10'); await a.close(); });
});

describe('10.6 The Shop shows how many books are left this month', () => {
  it.each([['reader', 1, '3 of 4 left this month'], ['plus', 12, '0 of 12 left this month'], ['trial', 1, '0 of 1 left in your trial']] as const)('%s, %i used', async (kind, used, says) => { const a = await shop(home({ plan: { kind, used } })); await a.sees(says); await a.close(); });
  it('and with none left, another file isn’t even asked for', async () => { const a = await open({ state: home({ plan: { used: 4 } }) }); await a.tab('Inventory'); await a.tap('Add your own book'); await a.sees('No more books of your own this month', 'More open up on the first of next month.'); await a.close(); });
});

describe('10.8 When a plan lapses she is paused', () => {
  it('no hunger, no fees and no death, and reading still works', async () => {
    const lapsed = { kind: 'none' as const, until: day(-20) }, a = await open({ state: at(8, { plan: lapsed, care: { day: day(-20) }, counted: { day: day(-20), keys: [] } }) }); await a.later(700); expect(await careOf(a)).toMatchObject({ place: 'home', missed: 0 });
    await a.tab('Your cat'); await a.sees('Miso is asleep', 'nothing can happen to her'); expect((await a.scene())!.under).toBe('N10');
    await a.tab('Reading'); await a.later(7600); await a.swipe('up'); await settled(a); expect((await a.state()).books.alice.beat).toBe(9); expect((await careOf(a)).beatsToday).toBe(0);
    // A plan wakes her up.
    await a.tab('Your cat'); await a.tap('See the plans'); await a.later(400); await a.sees('A plan wakes her up.'); await a.tap('Choose Reader, $4.99 a month'); await a.later(600); expect((await a.state()).plan.kind).toBe('reader'); await a.tab('Your cat'); await a.later(500); expect((await a.scene())!.under).not.toBe('N10'); await a.close();
  });
  it('the trial ends the same way, and the reader is told', async () => { const a = await open({ state: home({ plan: { kind: 'trial', until: day(-1), used: 0 }, care: { day: day(-1) } }) }); await a.later(700); await a.sees('Miso is asleep'); await a.plays('N10'); await a.tap('See the plans'); await a.sees('Choose Reader, $4.99 a month'); await a.close(); });
});

describe('10.9 Purchases can be restored', () => {
  it('from the plans and from Profile', async () => { const a = await plans(home()); await a.tap('Restore purchases'); await a.sees('There was nothing to restore'); await a.tap('Close'); await a.later(400); await a.tab('Profile'); expect(await a.button('Restore purchases').count()).toBe(1); await a.close(); });
});

describe('17.5 In child mode, a parent does the buying', () => {
  it('no plan without the grown-up’s answer', async () => {
    const a = await plans(home({ reader: { child: true, age: 9 }, plan: { kind: 'trial', until: day(2), used: 0 } })); await a.tap('Choose Reader, $4.99 a month'); await a.later(400); await a.sees('Ask a grown-up', 'Choosing a plan costs money.'); expect((await a.state()).plan.kind).toBe('trial');
    await a.page.getByLabel(/times/).fill('7'); await a.tap('Go on'); await a.sees('That isn’t it. Try again.'); expect((await a.state()).plan.kind).toBe('trial'); await a.grownUp(); expect((await a.state()).plan.kind).toBe('reader'); await a.close();
  });
});
