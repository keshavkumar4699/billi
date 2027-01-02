import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BookError } from '../../src/books/types.ts';
import { readPdf } from '../src/pdf.ts';
import { paper, type Ink } from './paper.ts';

/** A page of a novel: running title on top, number below, indented paragraphs between. */
const page = (n: number, lines: [string, ('in' | 'head')?][]): Ink[] => {
  let y = 520;
  return [[150, 560, 8, 'THE LAMP ON GULL STREET'], ...lines.map(([text, kind]): Ink => { const at: Ink = [kind === 'in' ? 74 : 60, y, kind === 'head' ? 16 : 10, text]; y -= kind === 'head' ? 34 : 14; return at; }), [205, 40, 8, String(n)]];
};
const novel = [
  page(1, [['Chapter One', 'head'], ['The lamp on Gull Street had not been lit for eleven years, and every-'], ['body on the street knew why. It was a well-known story there. They'], ['never told it to anyone who came to stay.'], ['“It is a well-known story,” said Nora, who was nine, and who had been', 'in'], ['told that she said so too often.']]),
  page(2, [['She stood at the window in her socks, and the street below her lay', 'in'], ['yellow and wet. A cat was sitting exactly in the middle of the light, as'], ['if it had been waiting for someone to turn it on and had not been at']]),
  page(3, [['all surprised when somebody did.'], ['Chapter Two', 'head'], ['The cat did not run away. It looked at Nora the way a shopkeeper looks'], ['at somebody who has come in only to get out of the rain.'], ['“Is it yours?” Nora asked. She meant the light.', 'in']]),
  page(4, [['The cat yawned. Somewhere above them, behind a shutter that had been', 'in'], ['painted shut before Nora was born, somebody laughed, quietly and for a'], ['long time, and the lamp went out.']]),
];
const why = async (bytes: Uint8Array) => { try { await readPdf(bytes); } catch (e) { return (e as BookError).why; } return 'nothing'; };

describe('14.3 PDFs are read on the server, as text in chapters', () => {
  it('puts paragraphs and chapters back together', async () => {
    const b = await readPdf(paper(novel, '/Title (The Lamp on Gull Street) /Author (A. Tester)'));
    assert.deepEqual([b.title, b.author], ['The Lamp on Gull Street', 'A. Tester']);
    assert.deepEqual(b.chapters.map((c) => [c.title, c.paragraphs.length]), [['Chapter One', 3], ['Chapter Two', 3]]);
    const all = b.chapters.flatMap((c) => c.paragraphs);
    assert.equal(all[0], 'The lamp on Gull Street had not been lit for eleven years, and everybody on the street knew why. It was a well-known story there. They never told it to anyone who came to stay.');
    assert.match(all[2], /had not been at all surprised when somebody did\.$/);
    assert.ok(!/GULL STREET|\b\d\b/.test(all.join(' ')), 'running titles and page numbers are gone');
  });
  it('takes chapter names from the bookmarks when there are any', async () => {
    const b = await readPdf(paper(novel, '', [['One: The Lamp', 0], ['Two: The Cat', 3]]));
    assert.deepEqual(b.chapters.map((c) => c.title), ['One: The Lamp', 'Two: The Cat']);
  });
  it('14.4 explains scans, damaged files and other things', async () => {
    assert.equal(await why(paper([[], [], [[60, 500, 10, 'page 3']]])), 'empty');
    assert.equal(await why(new TextEncoder().encode('%PDF-1.7 nothing here')), 'broken');
  });
});
