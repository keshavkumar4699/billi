import { describe, expect, it } from 'vitest';
import { open, type App } from './app';

/** The words on the page in the story. */
const beat = (a: App) => a.page.locator('[data-words]').last().innerText();

describe('2.1 A short story comes before the first screen, and needs no upload', () => {
  it('from the canal to her first evening at home', async () => {
    const a = await open();
    // 2.2: one question first, and nothing else on the way.
    await a.sees('How old are you?', 'A cat who lives on books'); expect(await a.page.getByRole('tablist').count()).toBe(0);
    await a.page.getByLabel('Your age').fill('24'); await a.tap('Begin');

    // 2.3: a rainy evening, a small shape under a bridge. A tap brings the reader closer.
    await a.plays('O1'); await a.sees('It’s raining on the canal.'); expect(await a.heard()).toContain('rain');
    await a.page.touchscreen.tap(195, 260); await a.plays('O2'); await a.sees('no closer');
    await a.tap('Offer her some food'); await a.plays('O3'); await a.sees('She isn’t interested.'); expect(await a.button('Read it to her').count()).toBe(0);
    // Then a book falls open by itself.
    await a.later(4500); await a.plays('O4'); await a.sees('the wind drops a book'); await a.later(2500); expect(await a.heard()).toEqual(expect.arrayContaining(['clink', 'wind', 'rustle']));
    await a.tap('Read it to her');

    // 2.4: one swipe and her ear twitches, a few more and her belly glows.
    const first = await beat(a); await a.later(4000); await a.swipe('up'); await a.plays('O5'); await a.later(400); expect(await beat(a)).not.toBe(first);
    await a.later(4000); await a.swipe('up'); await a.later(4000); await a.swipe('up'); await a.plays('O6'); await a.sees('Her belly is glowing.'); await a.later(3000); expect(await a.heard()).toContain('chime');
    // 2.5: a faded tag, and no explanation.
    await a.tap('Look closer'); await a.plays('O7'); await a.sees('a worn brass tag on her collar'); expect(await a.text()).not.toMatch(/laborator|experiment/i);

    // 2.6: her name.
    await a.tap('Give her a name'); await a.sees('What will you call her?'); await a.page.getByLabel('Her name').fill('Miso'); await a.tap('Call her Miso'); await a.plays('O8'); await a.tap('Hello, Miso');
    // 2.7: a kind of book, and then a book of one's own or the one that is there.
    await a.sees('What do you like to read?'); expect(await a.page.getByRole('radio').count()).toBe(10); await a.tap('Fantasy'); await a.plays('O9'); await a.tap('Next');
    await a.sees('A first book for Miso', 'I’ll add a book of my own after this'); await a.tap(/^Start with /);
    // 2.8: the daily promise, then the question about notifications.
    await a.sees('20 beats', '40 beats', '80 beats'); await a.tap(/^40 beats/); await a.plays('O10'); await a.tap('Promise Miso'); await a.sees('Can she call you?'); await a.tap('Not now');
    // 10.7: what it costs is said before the free days begin.
    await a.sees('Your first 3 days are free', '$4.99', '$9.99', 'renews until you cancel'); await a.tap('Take Miso home'); await a.later(900);

    // 2.9: a guide shows what each icon does, in the order of the tabs.
    for (const title of ['This is where you read', 'Your books, and her things', 'Her own room', 'The road you’ve walked']) { await a.sees(title); await a.tap('Next'); await a.later(600); }
    await a.sees('Your library card'); await a.tap('Start reading'); await a.later(600);
    const s = await a.state();
    expect(s).toMatchObject({ step: 'home', cat: { id: 'C2', name: 'Miso' }, reader: { age: 24, child: false, goal: 40, genre: 'fantasy' }, plan: { kind: 'trial', used: 0 }, uploads: [] });
    // What was read by the canal already fed her.
    expect(s.care.beatsToday).toBe(3);
    expect(await a.page.getByRole('tab', { name: 'Reading' }).getAttribute('aria-selected')).toBe('true');
    await a.close();
  });

  it('it can be skipped, and a book of one’s own comes right after', async () => {
    const a = await open(); await a.page.getByLabel('Your age').fill('31'); await a.tap('Begin'); await a.tap('Skip the story');
    await a.tap('Kajal'); await a.tap('Call her Kajal'); await a.tap('Hello, Kajal'); await a.tap('History'); await a.tap('Next'); await a.tap('I’ll add a book of my own after this'); await a.tap(/^Start with /); await a.tap(/^20 beats/); await a.tap('Promise Kajal'); await a.tap('Not now'); await a.tap('Take Kajal home'); await a.later(900);
    await a.tap('Skip'); await a.later(600);
    // 14.10: first it is said that the book's words go to an AI model.
    await a.sees('Before your first book', /AI/);
    await a.close();
  });
});

describe('2.2 Age 14 or under turns on child mode', () => {
  it('and the story says that nothing costs money without a grown-up', async () => {
    const a = await open(); await a.page.getByLabel('Your age').fill('3'); expect(await a.button('Begin').isDisabled()).toBe(true);
    await a.page.getByLabel('Your age').fill('14'); await a.tap('Begin'); await a.tap('Skip the story'); await a.tap('Billi'); await a.tap('Call her Billi'); await a.tap('Hello, Billi'); await a.tap('Humour'); await a.tap('Next'); await a.tap(/^Start with /); await a.tap(/^20 beats/); await a.tap('Promise Billi'); await a.tap('Not now');
    await a.sees('Child mode is on', 'she always comes home', 'asks a grown-up first'); expect(await a.text()).not.toMatch(/gone for good|\$0\.29/);
    await a.tap('Take Billi home'); await a.later(900); expect((await a.state()).reader).toMatchObject({ age: 14, child: true });
    await a.close();
  });
});
