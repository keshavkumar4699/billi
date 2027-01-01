// npm run try -- <book> [chapter] : shows how the model and the phone's own splitter group the same chapter. It costs about a cent or less.
import Anthropic from '@anthropic-ai/sdk';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { groupHere, groupsToBeats, numberSentences } from '../../src/books/group.ts';
import { MODEL, chapterToGroups, cost } from './beats.ts';
import { readPdf } from './pdf.ts';

const [file, which = '1'] = process.argv.slice(2);
if (!file) { console.error('Give me a book: npm run try -- path/to/book.epub 3'); process.exit(1); }
const bytes = new Uint8Array(readFileSync(file)), pdf = String.fromCharCode(...bytes.slice(0, 4)) === '%PDF';
// The other formats are read by the app's own code, which needs the app's packages installed.
const book = pdf ? await readPdf(bytes) : (await import('../../src/books/import.ts')).readBook(bytes, basename(file));
const c = book.chapters[Number(which) - 1];
if (!c) { console.error(`This book has ${book.chapters.length} chapters.`); process.exit(1); }

const list = numberSentences(c), t0 = Date.now();
const { beats, use } = await chapterToGroups(new Anthropic({ maxRetries: 4 }), { title: c.title, sentences: list.map((s) => s.text), paragraphs: list.map((s) => s.para) });
const show = (name: string, g: typeof beats) => { console.log(`\n=== ${name}: ${g.length} beats\n`); for (const b of groupsToBeats(list, g)) console.log(`[${b.mood}${b.quote ? ', quote' : ''}] ${b.text.replace(/\n/g, '\n    ')}\n`); };
show('On the phone', groupHere(list)); show(MODEL, beats);
console.log(`${book.title}, ${c.title}: ${list.length} sentences, ${use.calls} calls, ${use.here} windows split here, ${use.input} tokens in, ${use.output} out, $${cost(use).toFixed(4)}, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
