/**
 * Prepares the shared library: public-domain texts in, beats out.
 * Usage: node scripts/build-library.ts <folder with the Gutenberg .txt files>
 * The texts come from the Project Gutenberg selections in NLTK's corpora.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { chapterToBeats, sameWords } from '../src/books/split.ts';
import { MOODS, type Genre, type RawChapter } from '../src/books/types.ts';

const dir = process.argv[2];
if (!dir) throw new Error('Pass the folder that holds the Gutenberg text files.');
const read = (f: string) => readFileSync(`${dir}/${f}.txt`, 'latin1').replace(/\r/g, '');
const tidy = (s: string) => s.toLowerCase().replace(/(^|[\s-])([a-z])/g, (m) => m.toUpperCase()).replace(/\b(And|The|Of|A|In|To|For)\b/g, (w, _x, i) => (i ? w.toLowerCase() : w));
const paragraphs = (s: string) =>
  s.split(/\n\s*\n/).map((p) => p.replace(/^\s+|\s+$/g, '')).filter((p) => p && !/^[*\s]+$/.test(p) && !/^(THE END|FINIS|END)\.?$/i.test(p));

function byHeading(text: string, heading: RegExp, title: (m: RegExpMatchArray) => string): RawChapter[] {
  const marks = [...text.matchAll(heading)];
  return marks.map((m, i) => ({
    title: title(m),
    paragraphs: paragraphs(text.slice(m.index! + m[0].length, marks[i + 1]?.index ?? text.length)),
  }));
}

type Source = { id: string; title: string; author: string; genre: Genre; note: string; chapters: RawChapter[] };

const alice = byHeading(read('carroll-alice'), /^\s*CHAPTER [IVX]+\.?\s+(.+)$/gm, (m) => m[1].trim());
const brown = read('chesterton-brown');
const glass = brown.slice(brown.indexOf('I. The Absence of Mr Glass'), brown.indexOf('II. The Paradise of Thieves'));
const blake = read('blake-poems');
const innocence = blake.slice(blake.indexOf(' INTRODUCTION'), blake.indexOf(' SONGS OF EXPERIENCE'));
const thursday = read('chesterton-thursday');

/** Folk tales with short sentences. Six of these come from India. */
const TALES = ['The Talkative Tortoise', 'The Little Yellow Tulip', 'The Little Jackals and the Lion', 'The Little Red Hen', 'The Little Jackal and the Alligator', 'The Sun and the Wind', 'The Brahmin, the Tiger, and the Jackal', 'The Gingerbread Man', 'The Little Jackal and the Camel', 'The Little Half-Chick', 'The Diamond and the Dewdrop', 'The Country Mouse and the City Mouse', 'The Elves and the Shoemaker', 'The Castle of Fortune'];
const bryant = byHeading(read('bryant-stories'), /^\n\n([A-Z][A-Z' ,-]{5,})(?=\n\n)/gm, (m) => tidy(m[1].trim()));

const sources: Source[] = [
  { id: 'alice', title: 'Alice’s Adventures in Wonderland', author: 'Lewis Carroll', genre: 'fantasy', note: '1865', chapters: alice },
  {
    id: 'tales', title: 'Stories to Tell to Children', author: 'Sara Cone Bryant', genre: 'fantasy', note: 'Fourteen folk tales, 1918',
    chapters: TALES.map((t) => bryant.find((c) => c.title === t) ?? (() => { throw new Error(`No tale called ${t}`); })()),
  },
  {
    id: 'glass', title: 'The Absence of Mr Glass', author: 'G. K. Chesterton', genre: 'mystery', note: 'A Father Brown story, 1914',
    chapters: [{ title: 'The Absence of Mr Glass', paragraphs: paragraphs(glass.replace(/^.*\n/, '')) }],
  },
  {
    id: 'innocence', title: 'Songs of Innocence', author: 'William Blake', genre: 'poetry', note: 'Selected poems, 1789',
    chapters: byHeading(innocence, /^ ([A-Z][A-Z' ,-]{3,})$/gm, (m) => tidy(m[1].replace(/\s+/g, ' ').trim()))
      .filter((c) => c.title !== 'The Little Black Boy')
      .map((c) => ({ ...c, verse: true })),
  },
  {
    id: 'persuasion', title: 'Persuasion', author: 'Jane Austen', genre: 'romance', note: '1818',
    chapters: byHeading(read('austen-persuasion'), /^Chapter (\d+)$/gm, (m) => `Chapter ${m[1]}`),
  },
  {
    id: 'thursday', title: 'The Man Who Was Thursday', author: 'G. K. Chesterton', genre: 'adventure', note: 'A nightmare, 1908',
    chapters: byHeading(thursday, /^CHAPTER [IVX]+\.?\s+(.+)$/gm, (m) => tidy(m[1])),
  },
  {
    id: 'buster', title: 'The Adventures of Buster Bear', author: 'Thornton W. Burgess', genre: 'humour', note: '1920',
    chapters: byHeading(read('burgess-busterbrown'), /^[IVX]+\n\n([A-Z][A-Z' ,.!?-]+)$/gm, (m) => tidy(m[1])),
  },
];

/**
 * Moods checked by hand, one digit per beat (see MOODS for the order). The
 * first chapter a new reader meets should not depend on a word list.
 */
const BY_HAND: Record<string, Record<number, string>> = {
  alice: { 0: '7117111111445111002211101222121321777411413311312633110011045441212451633333021311241002' },
};

const index = sources.map((s) => {
  const chapters = s.chapters.filter((c) => c.paragraphs.length).map((c, n) => {
    const ch = chapterToBeats(c);
    const checked = BY_HAND[s.id]?.[n];
    if (checked) {
      if (checked.length !== ch.beats.length) throw new Error(`${s.id} ${n}: ${ch.beats.length} beats, ${checked.length} moods`);
      ch.beats.forEach((b, i) => { b.mood = MOODS[Number(checked[i])]; });
    }
    if (!sameWords(c.paragraphs, ch.beats)) throw new Error(`Words changed in ${s.id}: ${c.title}`);
    return ch;
  });
  if (!chapters.length) throw new Error(`No chapters found in ${s.id}`);
  // Compact form: [text, mood number, 1 when it is a quote]
  const packed = chapters.map((c) => ({
    title: c.title,
    beats: c.beats.map((b) => (b.quote ? [b.text, MOODS.indexOf(b.mood), 1] : [b.text, MOODS.indexOf(b.mood)])),
  }));
  writeFileSync(`assets/library/${s.id}.json`, JSON.stringify(packed));
  const sizes = chapters.map((c) => c.beats.length);
  const lens = chapters.flatMap((c) => c.beats.map((b) => b.text.length)).sort((a, b) => a - b);
  console.log(s.id.padEnd(11), 'chapters', String(sizes.length).padEnd(3), 'beats', String(sizes.reduce((a, b) => a + b)).padEnd(5),
    'chars p50', lens[lens.length >> 1], 'p95', lens[Math.floor(lens.length * 0.95)], 'max', lens.at(-1));
  return { id: s.id, title: s.title, author: s.author, genre: s.genre, note: s.note, source: 'library', chapterSizes: sizes };
});
writeFileSync('assets/library/index.json', JSON.stringify(index, null, 1));
