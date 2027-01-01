type Book = { words: Record<string, string>; forms: Record<string, string> };
let book: Promise<Book> | null = null;
const KIND: Record<string, string> = { n: 'noun', v: 'verb', a: 'adjective', s: 'adjective', r: 'adverb' };

export type Meaning = { word: string; senses: { kind: string; text: string }[] };

/** Endings to take off, in the order that guesses wrong least often. */
const ENDINGS: [RegExp, string[]][] = [
  [/ies$/, ['y']], [/(ss|sh|ch|x|z)es$/, ['$1']], [/ves$/, ['f', 'fe']], [/s$/, ['']],
  [/ied$/, ['y']], [/(.)\1ed$/, ['$1', '$1$1']], [/ed$/, ['', 'e']], [/(.)\1ing$/, ['$1', '$1$1']], [/ing$/, ['', 'e']],
  [/iest$/, ['y']], [/ier$/, ['y']], [/(.)\1est$/, ['$1']], [/(.)\1er$/, ['$1']], [/est$/, ['', 'e']], [/er$/, ['', 'e']],
  [/ily$/, ['y']], [/ly$/, ['', 'le']], [/ness$/, ['']], [/iness$/, ['y']],
];

/** Every dictionary form the word could come from, best guess first. */
export function roots(raw: string, forms: Record<string, string> = {}): string[] {
  const w = raw.toLowerCase().replace(/[’']s$|[’']$/g, '').replace(/’/g, "'").replace(/^[^a-z]+|[^a-z]+$/g, '');
  if (!w) return [];
  const out = [w];
  if (forms[w]) out.push(forms[w]);
  for (const [end, adds] of ENDINGS) if (end.test(w)) for (const a of adds) out.push(w.replace(end, a));
  return [...new Set(out)].filter((x) => x.length > 1);
}

export async function lookUp(raw: string): Promise<Meaning | null> {
  book ??= import('../../assets/library/dictionary.json').then((m) => ((m as { default?: unknown }).default ?? m) as Book);
  const { words, forms } = await book;
  for (const w of roots(raw, forms)) {
    const hit = Object.prototype.hasOwnProperty.call(words, w) ? words[w] : undefined;
    if (hit) return { word: w, senses: hit.split('\n').map((l) => ({ kind: KIND[l[0]] ?? '', text: l.slice(2) })) };
  }
  return null;
}
