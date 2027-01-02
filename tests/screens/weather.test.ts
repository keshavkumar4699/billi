import { describe, expect, it } from 'vitest';
import { REGIONS } from '../../src/care/sky';
import { TODAY, day, home, open, type App, type Saved } from './app';
import { at } from './beats';

const FORECAST = 'https://api.open-meteo.com/';
const inTab = async (state: object, more: Parameters<typeof open>[0] = {}) => { const a = await open({ state, ...more }); await a.tab('Your cat'); await a.later(700); return a; };
const under = async (a: App) => (await a.scene())!.under;
const hearts = async (a: App) => Number(/has (\d) of 5/.exec((await a.button(/of 5 hearts/).getAttribute('aria-label'))!)![1]);

describe('7.1 Her weather follows the reader’s real place, once they allow it', () => {
  const answer = { current: { temperature_2m: 31.4, weather_code: 0 }, daily: { time: Array.from({ length: 8 }, (_, i) => day(i)), weather_code: Array(8).fill(0), temperature_2m_max: Array(8).fill(33), precipitation_hours: Array(8).fill(0) } };
  const asked = (place: boolean) => async () => {
    const sent: string[] = [], a = await open({ state: home({ seen: ['swipe', 'word', 'hold', 'guide', 'ai'], force: null }), before: async (p) => {
      await p.context().setGeolocation({ latitude: 28.613939, longitude: 77.209023 }); if (place) await p.context().grantPermissions(['geolocation']);
      await p.route(`${FORECAST}**`, (r) => { sent.push(r.request().url()); return r.fulfill({ json: answer }); });
    } });
    // Nothing is asked before she and her weather are on the screen.
    expect(sent).toEqual([]); await a.tab('Your cat'); await a.sees('Her weather can follow the weather where you are.', 'about 11 km wide'); await a.tap('Use my area'); await a.later(300); return [a, sent] as const;
  };
  it('from a rough area, and only the weather is kept', async () => {
    const [a, sent] = await asked(true)(); await a.sees('Her weather follows yours now', '31°'); expect(new URL(sent[0]).searchParams.get('latitude')).toBe('28.6'); expect(new URL(sent[0]).searchParams.get('longitude')).toBe('77.2');
    const kept = JSON.stringify(await a.state()); expect(kept).not.toMatch(/28\.6|77\.2|latitude/); expect((await a.state()).prefs.weather).toBe('live'); await a.close(FORECAST);
  });
  it('7.2 and if they say no, she has mild seasons of her own', async () => { const [a, sent] = await asked(false)(); await a.sees('She has her own seasons.'); expect(sent).toEqual([]); expect((await a.state()).prefs.weather).toBe('seasons'); await a.close(); });
});

describe('7.3 In child mode a parent picks the region', () => {
  it('and the place is never asked for', async () => {
    const a = await inTab(home({ reader: { child: true, age: 9 }, seen: ['swipe', 'word', 'hold', 'guide', 'ai'], force: null })); expect(await a.button('Use my area').count()).toBe(0);
    await a.tab('Profile'); await a.tap(/^Her weather/); await a.sees('Ask a grown-up', 'A parent chooses where she lives.'); await a.page.getByLabel(/times/).fill('1'); await a.tap('Go on'); await a.sees('That isn’t it.'); await a.grownUp(); await a.sees('Location is never asked for in child mode.'); expect(await a.button(/^The same as mine/).count()).toBe(0);
    const place = REGIONS.find((r) => r.id !== 'north')!; await a.tap(new RegExp(`^${place.name}`)); await a.later(500); expect((await a.state()).prefs).toMatchObject({ weather: 'region', region: place.id }); await a.close();
  });
});

describe('7.4 Rain: her raincoat or the indoors keeps her dry', () => {
  it('without either she is out in it, and wet', async () => { const a = await inTab(home({ force: 'rain' })); await a.sees('Rain', 'Miso is out in it.'); expect(await under(a)).toBe('W5'); expect(await a.button('Bring her in').count()).toBe(1); await a.close(); });
  it('the raincoat makes it fun', async () => { const a = await inTab(home({ force: 'rain', owned: ['raincoat'] })); await a.tap('Put her raincoat on'); await a.later(900); await a.sees('She’s looking for the deepest puddle.'); expect(await under(a)).toBe('W4'); await a.close(); });
  it('brought in, she watches it from her room', async () => { const a = await inTab(home({ force: 'rain' })); await a.tap('Bring her in'); await a.plays('W7'); await a.sees('Miso is inside, watching it run down the window.'); expect((await a.state()).care.indoors).toBe(true); expect(await under(a)).not.toBe('W5'); await a.close(); });
});

describe('7.5 Each day left out in the rain adds one missed day', () => {
  it('and she catches a cold, which shows in every tab', async () => {
    const a = await open({ state: home({ force: 'rain', care: { day: day(-1) }, counted: { day: day(-1), keys: [] } }) }); await a.later(700);
    // One for the day without reading, and one for the rain.
    expect((await a.state()).care).toMatchObject({ sick: true, missed: 2, rainDebt: 1 });
    await a.tab('Your cat'); await a.sees('Miso caught a cold', 'She was left out in the rain. 5 beats and she’s well again.');
    for (const t of ['Your cat', 'Inventory', 'Profile', 'Reading'] as const) { await a.tab(t); await a.later(500); expect(await under(a), t).toBe('W10'); } await a.close();
  });
});

describe('7.6 Five beats heal her', () => {
  it('she lights up, and the rain’s missed day is taken back', async () => {
    const a = await open({ state: at(8, { force: 'rain', care: { sick: true, missed: 1, rainDebt: 1, beatsToday: 4 } }) }); await a.later(7600); expect((await a.state()).care).toMatchObject({ sick: false, missed: 0, beatsToday: 5 });
    await a.catch('Miso is well again. Open it.'); await a.plays('W11'); await a.sees('Well again', '5 beats in, the shivering stopped.'); await a.tap('Good'); await a.close();
  });
});

describe('7.7 Reading in the rain counts double for her hearts', () => {
  it('and the app says so', async () => { const fed: Saved = { care: { beatsToday: 6, indoors: true } }, dry = await inTab(home({ ...fed, force: 'clear' })), wet = await inTab(home({ ...fed, force: 'rain' })); expect(await hearts(wet)).toBe((await hearts(dry)) + 1); await wet.tap(/of 5 hearts/); await wet.sees('in the rain it counts double'); await dry.close(); await wet.close(); });
});

describe('7.8 Sleepy in summer, full of energy in winter, happiest in spring', () => {
  it('summer: a parasol gives her shade', async () => { const a = await inTab(home({ force: 'summer' })); expect(await under(a)).toBe('W6'); await a.tap('Put up a parasol'); await a.later(900); await a.sees('She has the shade to herself.'); expect(await under(a)).toBe('W13'); await a.close(); });
  it('winter: warm clothes, and then she plays', async () => { const a = await inTab(home({ force: 'winter', owned: ['scarf'] })); expect(await under(a)).toBe('W8'); await a.tap('Put her scarf on'); await a.later(900); await a.sees('Miso is warm in her scarf, and has far too much energy.'); expect(await under(a)).toBe('W9'); await a.close(); });
  it('spring: nothing to do but enjoy it', async () => { const a = await inTab(home({ force: 'spring' })); expect(await under(a)).toBe('W12'); await a.sees('Spring'); for (const b of ['Bring her in', /raincoat/, 'Put up a parasol', /^Put her/, 'Find her something warm']) expect(await a.button(b).count(), String(b)).toBe(0); await a.close(); });
});

/** Places in the open sheet where something could be written. */
const writes = (a: App) => a.page.locator('[aria-modal=true]').locator('input,textarea').count();
describe('8.3 Two cats are paired without a chat', () => {
  it('there is nowhere to write to anyone, and a parent approves it in child mode', async () => {
    for (const child of [false, true]) {
      const a = await inTab(home({ reader: { child, age: child ? 9 : 30 } })); await a.tap('Companion'); await a.sees('Reading with a companion', 'While either of you reads five beats a day, both cats are safe.', 'one person you know. There’s no chat'); expect(await writes(a)).toBe(0);
      if (child) await a.sees('a parent has to say yes first'); await a.tap('Meet a practice friend'); await a.later(400); if (child) { await a.sees('Ask a grown-up', 'Pairing connects two readers.'); expect((await a.state()).friend).toBeNull(); await a.grownUp(); }
      await a.sees('This is Toffee'); expect((await a.state()).friend).toMatchObject({ name: 'Toffee', met: false, reads: true }); expect(await writes(a)).toBe(0); await a.close();
    }
  });
});

const friend = (o: object = {}) => ({ name: 'Toffee', cat: 'C4' as const, met: true, since: day(-5), reads: true, ...o });
describe('8.1 While either reader reads, both cats are safe', () => {
  it('a day without reading isn’t a missed one', async () => { const days = (reads: boolean) => home({ friend: friend({ reads }), care: { day: day(-3) }, counted: { day: day(-3), keys: [] } }), a = await open({ state: days(true) }); await a.later(700); expect((await a.state()).care.missed).toBe(0); await a.close(); const b = await open({ state: days(false) }); await b.later(700); expect((await b.state()).care.missed).toBe(3); await b.close(); });
});

describe('8.5 The two cats visit each other', () => {
  it('they arrive, meet, play and wash, and say goodbye when the pair ends', async () => {
    const a = await inTab(home({ friend: friend({ met: false }) })); await a.sees('Toffee', 'Miso hasn’t met them yet.'); await a.tap('Let them meet'); for (const id of ['P1', 'P2', 'P3', 'P4']) await a.plays(id); expect((await a.state()).friend!.met).toBe(true);
    await a.later(6000); await a.tap('Say goodbye'); await a.plays('P5'); expect((await a.state()).friend).toBeNull(); await a.close();
  });
  it('and in the evening Toffee stays over while the reader is away', async () => { const a = await inTab(home({ friend: friend() }), { time: '20:30' }); expect(await under(a)).toBe('P6'); await a.close(); });
});

describe('9.2 The reader switches the sitter on', () => {
  it('and sees how many days are saved and used', async () => {
    const a = await inTab(home({ care: { sitter: { on: false, days: 2, extra: 60, used: 1 } } })); await a.sees('2 sitter days saved', '120 beats past your goal save the next one. 1 used so far.'); const toggle = a.button('Sitter'); expect(await toggle.getAttribute('aria-checked')).toBe('false'); await a.tap('Sitter'); await a.later(600); expect((await a.state()).care.sitter.on).toBe(true);
    // Her room is drawn only while it can be seen, so the page goes back up to it first.
    await a.tap('Call Miso'); await a.later(4000); expect(await under(a)).toBe('S7'); await a.close();
  });
  it('9.1 and a cat with a companion has no sitter', async () => { const a = await inTab(home({ friend: friend() })); expect(await a.button('Sitter').count()).toBe(0); await a.close(); });
});

describe('11.1 What needs the reader shows in the app first', () => {
  it('as a dot on the tab where it can be put right', async () => {
    const dots = async (state: object) => { const a = await open({ state }); await a.later(400); const has = await a.page.getByRole('tablist').last().getByRole('tab').evaluateAll((l) => l.map((e) => e.querySelectorAll('div').length)); await a.close(); return has; }, plain = await dots(home());
    const more = async (state: object) => (await dots(state)).map((n, i) => n > plain[i]); expect(await more(home({ care: { missed: 1 } }))).toEqual([false, false, true, false, false]); expect(await more(home({ plan: { kind: 'trial', until: TODAY } }))).toEqual([false, false, false, false, true]);
  });
});
