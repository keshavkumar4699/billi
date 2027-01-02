import { describe, expect, it } from 'vitest';
import { open } from './app';
import { ALICE, at, flat, settled, words } from './beats';

describe('4.6 Like, save, note and share', () => {
  it('each keeps the beat in its own way', async () => {
    const a = await open({ state: at(5), before: (p) => p.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: async (d: { text: string }) => { (window as unknown as { shared: string }).shared = d.text; } }); }) }), kept = async () => (await a.state()).kept.map((k) => k.kind), text = ALICE.chapters[0].beats[5].text;
    await a.tap('Like this beat'); expect(await kept()).toEqual(['like']); await a.tap('Unlike this beat'); expect(await kept()).toEqual([]);
    await a.tap('Save this beat as a quote'); await a.plays('G7'); await a.sees('Miso put it in your keepsakes'); expect(await kept()).toEqual(['quote']);
    await a.tap('Write a note'); await a.page.getByLabel('Your note').fill('She never looks where she is going.'); await a.tap('Keep this note'); expect((await a.state()).kept[0]).toMatchObject({ kind: 'note', note: 'She never looks where she is going.', book: 'alice', chapter: 0, beat: 5, text });
    await a.later(400); await a.tap('Share this beat'); expect(await a.page.evaluate(() => (window as unknown as { shared: string }).shared)).toContain(text.slice(0, 30)); expect(await kept()).toEqual(['share', 'note', 'quote']);
    await a.close();
  });
});

describe('4.7 A tap on a word shows what it means', () => {
  it('and the word is kept in Memory', async () => {
    const a = await open({ state: at(0) }); await settled(a); await words(a).locator('[data-w]', { hasText: 'sister' }).first().tap(); await a.later(300); await a.sees('sister', /female/i, 'Miso keeps this word in Memory'); expect((await a.state()).words[0]).toMatchObject({ word: 'sister', book: 'alice', chapter: 0, beat: 0 });
    await a.close();
  });
});

describe('4.8 A long press on a word is a highlighter', () => {
  it('that can go on over several beats', async () => {
    const a = await open({ state: at(1) }), beats = ALICE.chapters[0].beats; await settled(a);
    await a.hold(words(a).locator('[data-w="2"]')); await a.sees('Tap the last word, or swipe up to carry on'); await a.swipe('up'); await settled(a); await words(a).locator('[data-w="4"]').tap(); await a.later(100); await a.tap('Save');
    const [k] = (await a.state()).kept, pieces = (t: string) => t.match(/[^\s—]+—?|—/g)!;
    expect(k).toMatchObject({ kind: 'quote', span: { b0: 1, w0: 2, b1: 2, w1: 4 } }); expect(flat(k.text).startsWith(pieces(beats[1].text)[2])).toBe(true); expect(flat(k.text).endsWith(pieces(beats[2].text)[4])).toBe(true);
    // It stays marked on the page.
    expect(await words(a).locator('[data-w="0"]').evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
    await a.close();
  });
});

describe('4.9 A long press beside the words opens more options', () => {
  it('with a pin among them', async () => {
    const a = await open({ state: at(7) }), finger = await a.page.context().newCDPSession(a.page), spot = [{ x: 40, y: 560 }];
    await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: spot }); await a.later(700); await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await a.sees('This beat', 'Pin this beat', 'Read as a full page', 'Chapters', 'Text size'); await a.tap(/^Pin this beat/); await a.sees('Pinned to the trail'); expect((await a.state()).kept).toMatchObject([{ kind: 'pin', chapter: 0, beat: 7 }]);
    await a.close();
  });
});

describe('4.10 A tap on the cat tickles her', () => {
  it('a look for one tap, on her back for more, and a purr for a finger that rests', async () => {
    const a = await open({ state: at(7) }), cat = a.button('Tickle Miso'); await a.later(4000); await a.heard();
    await cat.tap(); await a.later(90); expect((await a.scene())!.id).toBe('H1'); await a.later(1600); expect((await a.scene())!.id).not.toBe('H1');
    for (let i = 0; i < 4; i++) { await cat.tap(); await a.later(250); } expect((await a.scene())!.id).toBe('H1'); await a.later(3500);
    const lift = await a.press(cat); await a.later(900); expect((await a.scene())!.id).toBe('H2'); await a.later(3000); expect((await a.scene())!.id).toBe('H2'); expect(await a.heard()).toContain('purr'); await lift(); await a.later(900); expect((await a.scene())!.id).not.toBe('H2');
    await a.close();
  });
});

describe('4.11 A full page is there at any point', () => {
  it('one page of the book, opened where the reader was', async () => {
    const a = await open({ state: at(20) }), beats = ALICE.chapters[0].beats; await a.tap('Read as a full page'); await a.later(500);
    const text = flat(await a.text()); expect(text).toContain(flat(beats[20].text).slice(0, 24)); expect(text.length).toBeGreaterThan(400); expect(text.length).toBeLessThan(1900); await a.sees(/\d+ of \d+/);
    // Nothing on it scrolls.
    expect(await a.page.evaluate(() => [...document.querySelectorAll<HTMLElement>('*')].filter((e) => !e.closest('[aria-hidden=true]') && e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.clientHeight > 200).length)).toBe(0);
    await a.tap('Next page'); await a.later(700); await a.tap('Back to beats'); await settled(a); expect((await a.state()).books.alice.beat).toBeGreaterThan(20); await a.close();
  });
});

