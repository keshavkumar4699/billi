import { strToU8, zipSync } from 'fflate';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readBook } from './import';
import { mobi, packPalm, palm } from './samples/palm';
import { BookError, type RawBook } from './types';

const sample = (kind: string) => readBook(new Uint8Array(readFileSync(new URL(`./samples/alice.${kind}`, import.meta.url))), `alice.${kind}`);
const why = (f: () => unknown) => { try { f(); } catch (e) { return (e as BookError).why; } return 'nothing'; };
const words = (b: RawBook) => b.chapters.map((c) => [c.title, ...c.paragraphs]);

const para = (n: number) => `The keeper lit lamp number ${n} and looked at the sea. “It’s late,” said the keeper — and the cat agreed, as the cat always did when the keeper looked at the sea.`;
const page = (title: string, from: number, n: number) => `<h2>${title}</h2>${Array.from({ length: n }, (_, i) => `<p height="0pt" width="1em">${para(from + i)}</p>`).join('')}`;
const html = `<html><head><guide><reference type="toc" filepos=00001/></guide></head><body>${page('Chapter 1', 1, 30)}<mbp:pagebreak/>${page('Chapter 2', 31, 30)}<mbp:pagebreak/><h2>Contents</h2><p>Chapter 1</p><p>Chapter 2</p></body></html>`;
const story = [['Chapter 1', ...Array.from({ length: 30 }, (_, i) => para(1 + i))], ['Chapter 2', ...Array.from({ length: 30 }, (_, i) => para(31 + i))]];

describe('14.2 Other e-book formats are turned into text first', () => {
  // Made with Calibre from the opening of a book in the public domain.
  const book = sample('epub');
  it('opens the sample EPUB', () => {
    expect([book.title, book.author]).toEqual(['Alice’s Adventures in Wonderland', 'Lewis Carroll']);
    expect(book.chapters.map((c) => [c.title, c.paragraphs.length])).toEqual([['CHAPTER I. Down the Rabbit-Hole', 5], ['CHAPTER II. The Pool of Tears', 5], ['CHAPTER III. A Caucus-Race and a Long Tale', 5]]);
    expect(book.chapters[0].paragraphs[0]).toMatch(/^Alice was beginning to get very tired/);
  });
  it.each(['mobi', 'azw3', 'fb2', 'rtf'])('reads the same words from %s', (kind) => {
    const b = sample(kind);
    expect(words(b)).toEqual(words(book));
    expect(b.author).toBe('Lewis Carroll');
  });
  it.each(['none', 'palm', 'phrases'] as const)('unpacks a MOBI packed with "%s"', (packing) => {
    const b = readBook(mobi(html, { packing }), 'lamp.mobi');
    expect([b.title, b.author]).toEqual(['The Lamp', 'A. Tester']);
    expect(words(b)).toEqual(story);
  });
  it('leaves out the extra bytes behind each piece, and knows the older alphabet', () => {
    expect(words(readBook(mobi(html, { tails: true }), 'a.prc'))).toEqual(story);
    expect(words(readBook(mobi(html, { tails: true, packing: 'phrases' }), 'a.azw'))).toEqual(story);
    expect(words(readBook(mobi(html, { utf8: false }), 'a.mobi'))).toEqual(story);
  });
  it('reads a plain Palm text', () => {
    const text = `The Lamp\nby A. Tester\n\nChapter One\n\n${para(1)}\n\n${para(2)}\n\nChapter Two\n\n${para(3)}`, b = packPalm(strToU8(text));
    const head = Uint8Array.from([0, 2, 0, 0, 0, 0, text.length >> 8, text.length & 255, 0, 1, 16, 0, 0, 0, 0, 0]);
    expect(readBook(palm('The_Lamp', 'TEXtREAd', [head, b]), 'lamp.pdb')).toMatchObject({ title: 'The Lamp', author: 'A. Tester', chapters: [{ title: 'Chapter One', paragraphs: [para(1), para(2)] }, { title: 'Chapter Two', paragraphs: [para(3)] }] });
  });
  it('14.4 says so when a shop has locked the book, or when only a Kindle can open it', () => {
    expect(why(() => readBook(mobi(html, { lock: true }), 'bought.azw'))).toBe('locked');
    expect(why(() => readBook(strToU8('CONT\u0002\u0000 something else entirely'), 'new.kfx'))).toBe('kindle');
    expect(why(() => readBook(mobi(html).slice(0, 900), 'half.mobi'))).toBe('broken');
  });
  it('reads FB2 with its parts, poems and older alphabet, without the notes', () => {
    const fb2 = (enc: string) => `<?xml version="1.0" encoding="${enc}"?><FictionBook><description><title-info><author><first-name>A.</first-name><last-name>Tester</last-name></author><book-title>Лампа</book-title></title-info></description>
      <body><title><p>Лампа</p></title><section><title><p>Part One</p></title><section><title><p>The Sea</p></title><p>${'Море было тихим, и кот молчал. '.repeat(2)}<a type="note" l:href="#n1">[1]</a></p><poem><stanza><v>One lamp,</v><v>one cat.</v></stanza></poem></section></section></body><body name="notes"><section><p>A note.</p></section></body></FictionBook>`;
    const old = Uint8Array.from(fb2('windows-1251'), (c) => { const n = c.charCodeAt(0); return n >= 0x410 && n < 0x450 ? n - 0x350 : n; });
    for (const b of [readBook(strToU8(fb2('utf-8')), 'lamp.fb2'), readBook(old, 'lamp.fb2'), readBook(zipSync({ 'lamp.fb2': strToU8(fb2('utf-8')) }), 'lamp.fb2.zip')]) {
      expect([b.title, b.author]).toEqual(['Лампа', 'A. Tester']);
      expect(words(b)).toEqual([['Лампа: Part One: The Sea', 'Море было тихим, и кот молчал. Море было тихим, и кот молчал.', 'One lamp, one cat.']]);
    }
  });
  it('reads an OpenDocument text by its headings', () => {
    const b = readBook(zipSync({ 'content.xml': strToU8(`<?xml version="1.0"?><office:text><text:h text:style-name="P1" text:outline-level="1">Arrival</text:h><text:p text:style-name="P2">${para(1)}<text:note><text:note-body><text:p>A note.</text:p></text:note-body></text:note></text:p><text:p/><text:h text:outline-level="1">Leaving</text:h><text:p>${para(2)}<text:line-break/>Then<text:s text:c="2"/>home.</text:p></office:text>`), 'meta.xml': strToU8('<dc:title>The Lamp</dc:title><dc:creator>A. Tester</dc:creator>') }), 'lamp.odt');
    expect([b.title, b.author]).toEqual(['The Lamp', 'A. Tester']);
    expect(words(b)).toEqual([['Arrival', para(1)], ['Leaving', `${para(2)} Then home.`]]);
  });
  it('finds chapters that are only lines like the others', () => {
    const inner = Array.from({ length: 4 }, (_, i) => `<p>CHAPTER ${i + 1}</p><p>The Sea</p><p>${para(i)}</p><p>Part of me agreed with the cat</p>`).join('');
    const b = readBook(zipSync({ 'META-INF/container.xml': strToU8('<rootfile full-path="b.opf"/>'), 'b.opf': strToU8('<dc:title>The Lamp</dc:title><item id="a" href="a.html" media-type="application/xhtml+xml"/><itemref idref="a"/>'), 'a.html': strToU8(`<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html><body><p>The Lamp, by A. Tester</p>${inner}</body></html>`) }), 'lamp.epub');
    expect(b.chapters.map((c) => [c.title, c.paragraphs.length])).toEqual([1, 2, 3, 4].map((n) => [`CHAPTER ${n}: The Sea`, 2]));
    expect(JSON.stringify(b)).not.toMatch(/xml|DOCTYPE/);
  });
});
