import type { Page } from 'playwright-core';
import { describe, expect, it } from 'vitest';
import { home, open, type App, type Saved } from './app';
import { flat, says } from './beats';
import { SERVER } from './setup';

type Chapter = { title: string; sentences: string[]; paragraphs: number[] };
type Answer = { status?: number; json?: unknown; after?: Promise<unknown> };
const CORS = { 'access-control-allow-origin': '*' };
/** Stands in for the book server, and remembers what it was sent. */
const server = (beats: (c: Chapter, n: number) => Answer, pdf?: () => Answer) => {
  const sent: Chapter[] = [], papers: string[] = [];
  return { sent, papers, before: async (page: Page) => { await page.route(`${SERVER}/**`, async (r) => {
    const q = r.request(), isPdf = q.url().endsWith('/pdf'); let a: Answer;
    if (isPdf) { papers.push((q.postDataBuffer() ?? Buffer.alloc(0)).toString('latin1')); a = pdf!(); } else { const c = q.postDataJSON() as Chapter; sent.push(c); a = beats(c, sent.length); }
    await a.after; await r.fulfill({ status: a.status ?? 200, json: a.json ?? {}, headers: CORS });
  }); } };
};
/** One sentence on each screen, with a mood. */
const singly = (c: Chapter): Answer => ({ json: { beats: c.sentences.map((_, i) => ({ sentences: [i + 1], mood: i ? 'happy' : 'curious', quote: false })) } });

const FIRST = ['The lamp on Gull Street had not been lit for nine years.', 'On Monday it was burning.', 'Nobody in the town would say who had climbed the ladder.'], SECOND = ['The baker knew.', 'He had seen wet footprints on the rungs, and they were very small.'];
const TEXT = `The Lamp on Gull Street\n\nby A. Tester\n\nChapter One\n\n${FIRST.join(' ')}\n\nChapter Two\n\n${SECOND.join(' ')}\n`;
const file = (name: string, text: string | Buffer, mimeType = 'text/plain') => ({ name, mimeType, buffer: Buffer.from(text as string) });
const known = (more: Saved = {}) => home({ plan: { used: 0 }, ...more });

/** From Inventory to the file, the way a reader goes. */
const choose = async (a: App, f: ReturnType<typeof file>, button: string | RegExp = 'Add your own book') => { const [picker] = await Promise.all([a.page.waitForEvent('filechooser'), a.tap(button)]); await picker.setFiles(f); await a.later(500); };
const inventory = async (o: Parameters<typeof open>[0]) => { const a = await open(o); await a.tab('Inventory'); return a; };

describe('14.10 The first upload says that the text goes to an AI model', () => {
  it('before a file can be chosen, and only once', async () => {
    const s = server(singly), a = await inventory({ state: known({ seen: ['swipe', 'word', 'hold', 'sky', 'guide'] }), before: s.before }); await a.tap('Add your own book'); await a.later(300); await a.sees('Before your first book', 'its text is sent to an AI model', 'never changes the author’s words', 'nobody else can see your book', 'EPUB, PDF, MOBI, FB2, Word, text and web pages'); expect(s.sent).toEqual([]);
    await choose(a, file('lamp.txt', TEXT), 'Choose a file'); await a.sees('Is this right?'); expect(s.sent).toEqual([]); await a.tap('Not this one'); await a.later(400); await choose(a, file('lamp.txt', TEXT)); await a.sees('Is this right?'); await a.close(SERVER);
  });
  it('and Profile says it again, in full', async () => { const a = await open({ state: known() }); await a.tab('Profile'); await a.tap('How billi uses AI'); await a.sees('its text is sent to an AI model', 'It returns only sentence numbers and moods', 'Your notes, quotes, words, name and age are never sent.'); await a.close(); });
});

describe('14.5 A book of one’s own becomes beats', () => {
  it('from the file to its first screen', async () => {
    const s = server(singly), a = await inventory({ state: known(), before: s.before }); await choose(a, file('lamp.txt', TEXT));
    // The reader can correct what was found.
    await a.sees('Is this right?', 'What kind of book is it?'); expect(await a.page.getByLabel('Title').inputValue()).toBe('The Lamp on Gull Street'); expect(await a.page.getByLabel('Author').inputValue()).toBe('A. Tester'); await a.tap('Mystery'); await a.tap('Add it, 2 chapters'); await a.later(600); await a.sees('The Lamp on Gull Street is ready'); await a.plays('N8');
    // 17.4: the chapter's title and its numbered sentences went out, and nothing else.
    expect(s.sent.map((c) => Object.keys(c).sort())).toEqual(Array(2).fill(['paragraphs', 'sentences', 'title'])); expect(s.sent.map((c) => c.sentences)).toEqual([FIRST, SECOND]); expect(JSON.stringify(s.sent)).not.toMatch(/Asha|Miso|24/);
    await a.tap('Start reading'); await a.later(800); expect(flat(await says(a))).toBe(FIRST[0]); await a.swipe('up'); await a.later(600); expect(flat(await says(a))).toBe(FIRST[1]);
    const now = await a.state(); expect(now.uploads).toMatchObject([{ title: 'The Lamp on Gull Street', author: 'A. Tester', genre: 'mystery', chapterSizes: [3, 2], source: 'upload' }]); expect(now.plan.used).toBe(1);
    // It is on the shelf, and still there after the app was closed.
    await a.page.reload(); await a.page.waitForSelector('[role=tablist]'); await a.later(900); await a.sees(FIRST[1]); await a.tab('Inventory'); expect(await a.button(/^The Lamp on Gull Street, \d+% read$/).count()).toBe(1); await a.close(SERVER);
  });
  it('14.1 a Word file too', async () => {
    const { strToU8, zipSync } = await import('fflate'), p = (t: string, style = '') => `<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ''}<w:r><w:t xml:space="preserve">${t}</w:t></w:r></w:p>`;
    const word = Buffer.from(zipSync({ 'word/document.xml': strToU8(`<w:document>${p('Night Ferry', 'Title')}${p('One', 'Heading1')}${p(FIRST.join(' '))}</w:document>`) })), s = server(singly), a = await inventory({ state: known(), before: s.before }); await choose(a, file('ferry.docx', word)); expect(await a.page.getByLabel('Title').inputValue()).toBe('Night Ferry'); await a.tap('Add it, 1 chapter'); await a.sees('Night Ferry is ready'); expect(s.sent[0].sentences).toEqual(FIRST); await a.close(SERVER);
  });
});

describe('14.3 A PDF is read by the server', () => {
  it('and goes on like any other book', async () => { const s = server(singly, () => ({ json: { title: 'Tide Tables', author: '', chapters: [{ title: 'One', paragraphs: [FIRST.join(' ')] }] } })), a = await inventory({ state: known(), before: s.before }); await choose(a, file('tide.pdf', '%PDF-1.7 a page', 'application/pdf')); await a.sees('Is this right?'); expect(s.papers).toEqual(['%PDF-1.7 a page']); await a.tap('Add it, 1 chapter'); await a.sees('Tide Tables is ready'); await a.close(SERVER); });
});

describe('14.4 A book that can’t be opened says why', () => {
  it('a book locked by a shop', async () => {
    const { strToU8, zipSync } = await import('fflate'), x = (t: string) => strToU8(t), locked = Buffer.from(zipSync({ 'META-INF/container.xml': x('<container><rootfiles><rootfile full-path="b.opf"/></rootfiles></container>'), 'META-INF/encryption.xml': x('<EncryptedData><CipherReference URI="one.xhtml"/></EncryptedData>'), 'b.opf': x('<package><manifest><item id="a" href="one.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="a"/></spine></package>'), 'one.xhtml': x('<p>secret</p>') }));
    const a = await inventory({ state: known() }); await choose(a, file('shop.epub', locked, 'application/epub+zip')); await a.sees('This one didn’t work', 'locked by the shop that sold it'); await a.plays('N9');
    // 14.8: it cost nothing.
    expect((await a.state()).plan.used).toBe(0); await a.close();
  });
});

describe('14.7 Every sentence is there once, whatever the model answers', () => {
  it.each([
    ['one is missing', (c: Chapter) => ({ json: { beats: [{ sentences: [1], mood: 'calm', quote: false }, ...(c.sentences.length > 2 ? [{ sentences: [3], mood: 'calm', quote: false }] : [])] } })], ['one comes twice', (c: Chapter) => ({ json: { beats: [...c.sentences.keys()].flatMap((i) => [{ sentences: [i + 1], mood: 'calm', quote: false }, { sentences: [i + 1], mood: 'calm', quote: false }]) } })], ['the server is down', () => ({ status: 500 })],
  ] as [string, (c: Chapter) => Answer][])('%s', async (_, answer) => {
    const s = server(answer), a = await inventory({ state: known(), before: s.before }); await choose(a, file('lamp.txt', TEXT)); await a.tap('Add it, 2 chapters'); await a.sees('is ready');
    const kept = await a.page.evaluate(() => new Promise<string>((ok) => { const r = indexedDB.open('billi-books', 1); r.onsuccess = () => { const all = r.result.transaction('books').objectStore('books').getAll(); all.onsuccess = () => ok(String(all.result[0])); }; }));
    expect(flat((JSON.parse(kept) as { beats: [string][] }[]).flatMap((c) => c.beats.map((b) => b[0])).join(' '))).toBe([...FIRST, ...SECOND].join(' '));
    // The browser itself writes down that a server failed. Nothing else may have gone wrong.
    expect(a.errors.filter((e) => !/status of 500/.test(e))).toEqual([]); a.errors.length = 0; await a.close(SERVER);
  });
});

describe('14.8 A book that is added twice counts once', () => {
  it('and the reader is told', async () => { const s = server(singly), a = await inventory({ state: known(), before: s.before }); await choose(a, file('lamp.txt', TEXT)); await a.tap('Add it, 2 chapters'); await a.sees('is ready'); await a.tap('Start reading'); await a.later(700); await a.tab('Inventory'); await choose(a, file('the same one.txt', TEXT)); await a.sees('You already had this one, so it didn’t use up a book.'); expect((await a.state()).plan.used).toBe(1); expect(s.sent).toHaveLength(2); await a.close(SERVER); });
});

describe('14.9 The reader sees how far it is', () => {
  it('chapter by chapter and with the time left, while they go on reading', async () => {
    const long = `Long Days\n\nby A. Tester\n\n${['One', 'Two', 'Three', 'Four', 'Five', 'Six'].map((n) => `Chapter ${n}\n\n${FIRST.join(' ')}`).join('\n\n')}`, doors: (() => void)[] = [], s = server((c) => ({ ...singly(c), after: new Promise<void>((ok) => { doors.push(ok); }) })), a = await inventory({ state: known(), before: s.before });
    await choose(a, file('days.txt', long)); await a.tap('Add it, 6 chapters'); await a.plays('N7'); await a.sees('Getting your book ready', '0 / 6', 'Sorting chapter 1 of 6', 'You can close this and carry on reading.');
    await a.later(60_000); doors.shift()!(); await a.sees('1 / 6', 'Sorting chapter 2 of 6, about 5 minutes left'); await a.page.getByRole('button', { name: 'Close' }).last().click({ position: { x: 20, y: 20 } }); await a.later(600);
    // In Inventory it goes on, and a book can be read meanwhile.
    await a.sees('Long Days', 'Sorting chapter 2 of 6'); await a.tab('Reading'); await a.swipe('up'); while ((await a.state()).uploads.length < 1) { doors.shift()?.(); await a.later(400); } await a.tab('Inventory'); await a.sees('Ready to read'); await a.close(SERVER);
  });
});

describe('16.7 While the app waits, she waits too', () => {
  it('a slow book shows her, and a quick one doesn’t flash', async () => {
    let arrive = () => {}; const held = new Promise<void>((ok) => { arrive = ok; }), a = await open({ state: home({ current: 'persuasion' }), before: (p) => p.route('**/persuasion*', async (r) => { await held; await r.continue(); }) }); await a.plays('N6'); await a.sees('Opening your book'); arrive(); await a.page.waitForSelector('[data-words]'); expect(await a.text()).not.toContain('Opening your book'); await a.close();
  });
});
