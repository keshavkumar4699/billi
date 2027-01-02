import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { groupsToBeats, numberSentences, problemWith, toChapter } from './group';
import { bookId, readBook } from './import';
import { chapterToBeats, sameWords } from './split';
import { BookError } from './types';

const zip = (files: Record<string, string>) => zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])));
const why = (f: () => unknown) => { try { f(); } catch (e) { return (e as BookError).why; } return 'nothing'; };
const para = 'It was a bright cold day in April, and the clocks were being wound. Nobody spoke.';

const epub = (more: Record<string, string> = {}) => zip({
  'META-INF/container.xml': '<container><rootfiles><rootfile full-path="OEBPS/book.opf"/></rootfiles></container>',
  'OEBPS/book.opf': `<package><metadata><dc:title>The Clock &amp; the Cat</dc:title><dc:creator id="a">R. Nair</dc:creator></metadata><manifest>
    <item id="cov" href="cover.xhtml" media-type="application/xhtml+xml"/><item id="nav" href="nav.xhtml" properties="nav" media-type="application/xhtml+xml"/>
    <item id="c1" href="text/one.xhtml" media-type="application/xhtml+xml"/><item id="c2" href="text/two%20b.xhtml" media-type="application/xhtml+xml"/></manifest>
    <spine><itemref idref="cov"/><itemref idref="nav"/><itemref idref="c1"/><itemref idref="c2"/></spine></package>`,
  'OEBPS/cover.xhtml': '<html><body><p>The Clock and the Cat</p></body></html>',
  'OEBPS/nav.xhtml': '<html><body><nav><a href="text/one.xhtml">One</a><a href="text/two%20b.xhtml">The Second Morning</a></nav></body></html>',
  'OEBPS/text/one.xhtml': `<html><head><title>x</title></head><body><h1>Chapter 1</h1><h2>The Clock</h2><p>${para}<sup><a href="#n">1</a></sup></p><p>&#8220;Who&rsquo;s there?&#x201D; said <i>the cat</i>.</p></body></html>`,
  'OEBPS/text/two b.xhtml': `<html><body><p>${para}</p><script>bad()</script></body></html>`,
  ...more,
});

describe('14.1 EPUB, Word and text files are read directly', () => {
  it('reads an EPUB in order, with names, and leaves out the cover and contents', () => {
    const b = readBook(epub(), 'clock.epub');
    expect([b.title, b.author]).toEqual(['The Clock & the Cat', 'R. Nair']);
    expect(b.chapters.map((c) => c.title)).toEqual(['Chapter 1: The Clock', 'The Second Morning']);
    expect(b.chapters[0].paragraphs).toEqual([para, '“Who’s there?” said the cat.']);
  });
  it('14.4 says so when a book is locked', () => {
    expect(why(() => readBook(epub({ 'META-INF/encryption.xml': '<EncryptedData><CipherReference URI="OEBPS/text/one.xhtml"/></EncryptedData>' }), 'x.epub'))).toBe('locked');
    expect(why(() => readBook(epub({ 'META-INF/encryption.xml': '<EncryptedData><CipherReference URI="OEBPS/fonts/a.otf"/></EncryptedData>' }), 'x.epub'))).toBe('nothing');
  });
  it('reads a Word file by its headings', () => {
    const p = (t: string, style = '') => `<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ''}<w:r><w:t xml:space="preserve">${t}</w:t></w:r></w:p>`;
    const b = readBook(zip({ 'word/document.xml': `<w:document>${p('My Book', 'Title')}${p('Arrival', 'Heading1')}${p(para)}${p('Leaving', 'Heading1')}${p(para)}</w:document>` }), 'mine.docx');
    expect(b.title).toBe('My Book');
    expect(b.chapters.map((c) => c.title)).toEqual(['Arrival', 'Leaving']);
  });
  it('finds chapters in plain text and joins broken lines', () => {
    const b = readBook(strToU8(`CHAPTER I\n\nThe Door\n\nIt was a bright cold day in April, and the clocks were\nbeing wound. Nobody spoke, because it was a well-\nknown rule.\n\nCHAPTER II\n\n${para}`), 'my_story.txt');
    expect(b.title).toBe('my story');
    expect(b.chapters.map((c) => c.title)).toEqual(['CHAPTER I: The Door', 'CHAPTER II']);
    expect(b.chapters[0].paragraphs).toHaveLength(1);
    expect(b.chapters[0].paragraphs[0]).toContain('well-known rule');
  });
  it('takes the title and the author from the first lines of a text', () => {
    const lamp = { title: 'The Lamp on Gull Street', author: 'A. Tester' };
    for (const top of ['The Lamp on Gull Street\nby A. Tester\n\nChapter One', 'The Lamp on Gull Street\n\nBy A. Tester\n\nChapter One', 'The Lamp on Gull Street\n\nby\n\nA. Tester\n\nChapter One']) {
      const b = readBook(strToU8(`${top}\n\n${para}\n\nChapter Two\n\n${para}`), 'lamp.txt');
      expect(b).toMatchObject(lamp);
      expect(b.chapters.map((c) => [c.title, c.paragraphs])).toEqual([['Chapter One', [para]], ['Chapter Two', [para]]]);
    }
    expect(readBook(strToU8(`The Lamp on Gull Street\n\nChapter One\n\n${para}`), 'lamp.txt').title).toBe('The Lamp on Gull Street');
    expect(readBook(strToU8(`# The Lamp on Gull Street\n\n*by A. Tester*\n\n## One\n\n${para}\n\n## Two\n\n${para}`), 'lamp.md')).toMatchObject({ ...lamp, chapters: [{ title: 'One' }, { title: 'Two' }] });
  });
  it('leaves a story that starts straight away as it is', () => {
    const b = readBook(strToU8(`${para}\n\nShe stood by the window.\n\n${para}`), 'plain.txt');
    expect(b.chapters[0].paragraphs).toEqual([para, 'She stood by the window.', para]);
    const c = readBook(strToU8(`The rain had stopped\nby the time they came.\n\n${para}`), 'rain.txt');
    expect(c.chapters[0].paragraphs.join(' ')).toContain('by the time they came');
  });
  it('keeps the lines of a poem', () => {
    const b = readBook(strToU8('# Two songs\n\nPiping down the valleys wild,\nPiping songs of pleasant glee,\n\nOn a cloud I saw a child,\nAnd he laughing said to me:'), 'songs.md');
    expect(b.chapters[0]).toMatchObject({ title: 'Two songs', verse: true });
  });
  it('14.4 explains PDFs, Kindle files, empty files and others', () => {
    expect(why(() => readBook(strToU8('%PDF-1.7'), 'a.pdf'))).toBe('pdf');
    expect(why(() => readBook(strToU8('x'), 'a.azw3'))).toBe('kindle');
    expect(why(() => readBook(strToU8('   '), 'a.txt'))).toBe('empty');
    expect(why(() => readBook(strToU8('x'), 'a.mp3'))).toBe('format');
    expect(why(() => readBook(strToU8('PK broken'), 'a.epub'))).toBe('broken');
  });
  it('14.8 knows a file it has seen before', () => {
    expect(bookId(strToU8(para))).toBe(bookId(strToU8(para)));
    expect(bookId(strToU8(para))).not.toBe(bookId(strToU8(`${para}.`)));
  });
});

describe('14.5 Sentences go out with numbers, and only numbers come back', () => {
  const raw = { title: 'One', paragraphs: [para, '“Who’s there?” said the cat. Nobody answered. The door was open.'] };
  const list = numberSentences(raw);
  it('numbers every sentence once', () => { expect(list.map((s) => s.n)).toEqual([1, 2, 3, 4, 5]); });
  it('accepts a full answer and keeps every word', () => {
    const g = [{ sentences: [1, 2], mood: 'calm' as const, quote: false }, { sentences: [3, 4, 5], mood: 'curious' as const, quote: false }];
    expect(problemWith(g, 5)).toBeNull();
    expect(sameWords(raw.paragraphs, groupsToBeats(list, g))).toBe(true);
    expect(toChapter(raw, g).beats).toHaveLength(2);
  });
  it('14.7 rejects answers that skip, repeat, reorder or stop early, and splits on the phone instead', () => {
    const m = (...s: number[][]) => s.map((sentences) => ({ sentences, mood: 'calm' as const, quote: false }));
    for (const bad of [m([1, 2], [4, 5]), m([1, 2], [2, 3], [4, 5]), m([2, 1], [3, 4, 5]), m([1, 2, 3]), m([1, 2, 3, 4, 5, 6]), m([], [1, 2, 3, 4, 5])]) {
      expect(problemWith(bad, 5)).not.toBeNull();
      expect(toChapter(raw, bad)).toEqual(chapterToBeats(raw));
    }
  });
});
