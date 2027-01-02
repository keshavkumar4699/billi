import { describe, expect, it } from 'vitest';
import { sentences } from '../../src/books/split';
import { home, open } from './app';
import { ALICE, at, book, flat, says, settled, words } from './beats';

describe('4.1 One screen holds 1 to 3 sentences, whole', () => {
  it.each([['alice', 0], ['persuasion', 2], ['thursday', 3]])('beat after beat of %s', async (id, chapter) => {
    const beats = book(id).chapters[chapter].beats, a = await open({ state: home({ current: id, books: { [id]: { chapter, beat: 0, top: 0, beats: 0, ms: 0, swipes: 0, started: 1, last: 1 } } }) });
    for (let i = 0; i < 24; i++) {
      await settled(a);
      const text = await says(a), box = (await words(a).boundingBox())!, bar = (await a.page.getByRole('tablist').boundingBox())!, tools = (await a.button('Like this beat').boundingBox())!;
      expect(text).toBe(flat(beats[i].text));
      if (!beats[i].quote) expect(sentences(text).length, text).toBeLessThanOrEqual(3);
      // Nothing is cut off at the sides, under the book's name or behind the icons.
      expect(box.x, text).toBeGreaterThanOrEqual(16); expect(box.x + box.width, text).toBeLessThanOrEqual(a.width - 16); expect(box.y, text).toBeGreaterThan(90); expect(box.y + box.height, text).toBeLessThan(Math.min(bar.y, tools.y < bar.y - 100 ? bar.y : tools.y + 2));
      await a.page.keyboard.press('ArrowDown');
    }
    await a.close();
  });
});

describe('4.2 Swiping up brings the next beat', () => {
  it('down brings the last one back, and sideways changes the tab', async () => {
    const a = await open({ state: at(4) }), beats = ALICE.chapters[0].beats;
    expect(await says(a)).toBe(flat(beats[4].text)); await a.swipe('up'); await settled(a); expect(await says(a)).toBe(flat(beats[5].text)); await a.swipe('down'); await settled(a); expect(await says(a)).toBe(flat(beats[4].text));
    // A short pull isn’t a swipe.
    await a.swipe('up', 24); await settled(a); expect(await says(a)).toBe(flat(beats[4].text));
    await a.swipe('left', 200); await a.later(600); expect(await a.page.getByRole('tab', { name: 'Inventory' }).getAttribute('aria-selected')).toBe('true');
    await a.swipe('right', 200); await a.later(600); expect(await a.page.getByRole('tab', { name: 'Reading' }).getAttribute('aria-selected')).toBe('true'); expect(await says(a)).toBe(flat(beats[4].text));
    await a.close();
  });
});

describe('4.2 The browser and the app agree on what a swipe is', () => {
  it('so a tap right after one always counts', async () => {
    const a = await open({ state: at(30) }), liked = async () => (await a.state()).kept.length;
    for (let i = 0; i < 6; i++) { const was = await liked(); await a.swipe(i % 2 ? 'down' : 'up'); await settled(a); await a.button(/^(Like|Unlike) this beat$/).tap(); await a.later(60); expect(await liked(), `tap ${i + 1}`).not.toBe(was); }
    await a.close();
  });
});

describe('4.3 A beat counts only when it stayed long enough to be read', () => {
  it('flicking through earns nothing, and no beat counts twice', async () => {
    const a = await open({ state: at(3) }), count = async () => (await a.state()).care.beatsToday;
    for (let i = 0; i < 4; i++) { await a.swipe('up'); await a.later(300); } expect(await count()).toBe(0);
    await a.later(9000); expect(await count()).toBe(1); await a.swipe('down'); await a.later(9000); expect(await count()).toBe(2); await a.swipe('up'); await a.later(9000); expect(await count()).toBe(2);
    // 4.5: the counter says so, and what is missing.
    await a.button('2 of 20 beats today').click(); await a.sees('2 of 20 beats today', '3 more and Miso has eaten today');
    await a.close();
  });
  it('time with a sheet open doesn’t count', async () => { const a = await open({ state: at(3) }); await a.tap('More options'); await a.later(12_000); expect((await a.state()).care.beatsToday).toBe(0); await a.close(); });
});

describe('4.4 She lives at the bottom of the screen, behind the words', () => {
  it('on a faded background, and never in front of a word', async () => {
    const a = await open({ state: at(6) }); await settled(a);
    const stage = (await a.page.locator('[data-scene]').first().boundingBox())!, bar = (await a.page.getByRole('tablist').boundingBox())!, text = (await words(a).boundingBox())!;
    expect(Math.abs(stage.y + stage.height - bar.y)).toBeLessThan(2); expect(stage.y).toBeGreaterThan(a.height * 0.3);
    // Whatever lies on top at a word is the word.
    expect(await a.page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-words] [data-w]')].filter((w) => { const r = w.getClientRects()[0]; return r && r.left >= 0 && r.right <= innerWidth; }).every((w) => { const r = w.getClientRects()[0]; return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('[data-w]') === w; }))).toBe(true);
    expect(text.y).toBeLessThan(a.height * 0.5); await a.close();
  });
  it('and she goes about her day, in the mood of the beat', async () => {
    const mood = { calm: 'M1', curious: 'M2', happy: 'M3', sad: 'M4', tense: 'M5', scared: 'M6', inspired: 'M7', sleepy: 'M8' } as const, beats = ALICE.chapters[1].beats, n = beats.findIndex((b, i) => i > 3 && b.mood !== 'calm' && b.mood !== beats[i - 1].mood), a = await open({ state: at(n - 1, {}, 1) });
    await a.later(9000); await a.swipe('up'); await a.later(900); expect([mood[beats[n].mood], 'G6']).toContain((await a.scene())!.id); await a.close();
  });
});

describe('4.5 The counter shows how far she is from a full belly', () => {
  it('and fills up as the reader reads', async () => {
    const a = await open({ state: at(8, { care: { beatsToday: 19, totalBeats: 300, streak: 2 } }) }); expect(await a.button('19 of 20 beats today').count()).toBe(1);
    await a.later(4000); await a.plays('D2'); await a.sees('20 / 20'); expect((await a.state()).care).toMatchObject({ beatsToday: 20, streak: 3, missed: 0 });
    // Her gift never interrupts a beat. It waits behind a card.
    await a.catch('Miso brought you something. Open it.'); await a.plays('D3'); await a.sees(/3 days in a row/, /brought you/); await a.close();
  });
});

describe('4.12 She eats at around 8 in the morning and 7 in the evening', () => {
  it.each([['08:05', true], ['19:05', true], ['13:00', false]])('at %s: %s', async (time, eats) => {
    const a = await open({ state: at(7, { care: { beatsToday: 6 } }), time }); await a.later(1500); expect((await a.scene())!.id === 'S6').toBe(eats); await a.close();
  });
});

describe('4.13 The reader’s place is kept', () => {
  it('when the app is opened again', async () => {
    const a = await open({ state: at(10) }); await a.swipe('up'); await settled(a); const text = await says(a); await a.page.reload(); await a.page.waitForSelector('[data-words]'); await a.later(900); expect(await says(a)).toBe(text); expect((await a.state()).books.alice).toMatchObject({ beat: 11, swipes: 11 }); await a.close();
  });
});
