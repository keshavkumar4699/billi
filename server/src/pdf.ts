import { extractOutline, extractTextItems, getDocumentProxy, getMeta, type StructuredTextItem } from 'unpdf';
import { readFileSync } from 'node:fs';
import { isHeading, looksNamed } from '../../src/books/headings.ts';
import { BookError, type RawBook, type RawChapter } from '../../src/books/types.ts';
import { roots } from '../../src/services/dictionary.ts';

/** A PDF only says where each piece of ink goes. This puts lines, paragraphs and chapters back together. */
type Line = { text: string; x: number; end: number; y: number; size: number; page: number };

const mode = (weights: Map<number, number>) => [...weights].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
const middle = (n: number[]) => [...n].sort((a, b) => a - b)[Math.floor(n.length / 2)] ?? 0;
const plain = (s: string) => s.replace(/\s+/g, ' ').trim();

function linesOf(items: StructuredTextItem[], page: number): Line[] {
  const out: Line[] = [];
  let cur: Line | null = null, chars = 0;
  for (const it of items) {
    if (!it.str.trim()) { if (cur && it.str && !/\s$/.test(cur.text)) cur.text += ' '; continue; }
    const size = it.fontSize || it.height || 10, same: boolean = !!cur && Math.abs(it.y - cur.y) < Math.max(size, cur.size) * 0.5 && it.x >= cur.end - size * 2;
    // Note numbers are small and sit above the line.
    if (same && cur && size < cur.size * 0.78 && /^\s*[\d*†‡]{1,3}\s*$/.test(it.str)) { cur.end = it.x + it.width; continue; }
    if (!same || !cur) { cur = { text: '', x: it.x, end: it.x, y: it.y, size, page }; chars = 0; out.push(cur); }
    else if (it.x - cur.end > size * 0.18 && !/\s$/.test(cur.text) && !/^\s/.test(it.str)) cur.text += ' ';
    cur.text += it.str; cur.end = it.x + it.width;
    // A large first letter doesn't make the whole line large.
    if (it.str.trim().length > chars) { chars = it.str.trim().length; cur.size = size; cur.y = it.y; }
  }
  return out.map((l) => ({ ...l, text: plain(l.text) })).filter((l) => l.text);
}

/** Titles, names and page numbers that stand at the edge of page after page. */
function withoutEdges(pages: Line[][], body: number): Line[][] {
  const key = (l: Line) => l.text.toLowerCase().replace(/[\divxlc]+\b|[^\p{L}]/gu, ''), seen = new Map<string, number>();
  // A chapter's name can be the same as the running title, but it is printed larger.
  const edges = (p: Line[]) => [...p.slice(0, 2), ...p.slice(-2)].filter((l) => l.size < body * 1.16);
  for (const p of pages) for (const k of new Set(edges(p).map(key))) if (k) seen.set(k, (seen.get(k) ?? 0) + 1);
  const often = Math.max(3, Math.min(8, pages.length * 0.1));
  return pages.map((p) => {
    const edge = new Set(edges(p).filter((l) => /^[\s—–-]*([\divxlc]+)[\s—–-]*$/i.test(l.text) || (seen.get(key(l)) ?? 0) >= often));
    return p.filter((l) => !edge.has(l));
  });
}

const isContents = (p: Line[]) => p.length > 3 && p.filter((l) => /(\.\s?){4,}|\s\d{1,4}$/.test(l.text)).length > p.length * 0.6;
const isLegal = (p: Line[], n: number) => n < 8 && p.reduce((a, l) => a + l.text.length, 0) < 2600 && p.some((l) => /\b(isbn|all rights reserved|first published|library of congress)\b|©/i.test(l.text));

/** The app's own dictionary, for words the book uses only once. Without it the rules still work, a little less well. */
let known: ((w: string) => boolean) | undefined;
function inDictionary(w: string): boolean {
  if (!known) {
    try {
      const { words, forms } = JSON.parse(readFileSync(new URL('../../assets/library/dictionary.json', import.meta.url), 'utf8')) as Record<'words' | 'forms', Record<string, string>>;
      known = (x) => roots(x, forms).some((r) => Object.hasOwn(words, r));
    } catch { known = () => false; }
  }
  return known(w);
}
/** Little words that dictionaries of meanings leave out. */
const LITTLE = /^((any|some|every|no)(one|body|thing|where|how|what|time|day)|(my|your|him|her|it|our|them)sel(f|ves)|with(in|out)|(in|on|un)to|al(so|ways|ready|though|most|together)|(what|who|when|where|how)(so)?ever|another|cannot|upon)$/;

/** Joins words that were cut at the end of a line, and keeps hyphens that belong. Printers use three kinds. */
function healer(lines: string[]) {
  const all = lines.map((l) => l.replace(/[\p{L}’']+[-\u2010\u00ad]$/u, '')).join(' ').toLowerCase().replace(/\u2010/g, '-');
  const words = new Set(all.match(/[\p{L}’']+(?:-[\p{L}’']+)*/gu));
  const belongs = (x: string, y: string) => {
    const one = x + y;
    if (words.has(one) || LITTLE.test(one)) return false;
    return words.has(`${x}-${y}`) || (!inDictionary(one) && x.length > 2 && y.length > 2 && [x, y].every((w) => words.has(w) || inDictionary(w)));
  };
  return (a: string, b: string) => {
    const end = /([\p{L}’']+)[-\u2010\u00ad]$/u.exec(a)?.[1], start = /^\p{Ll}[\p{L}’']*/u.exec(b)?.[0];
    if (end && start) return !a.endsWith('\u00ad') && belongs(end.toLowerCase(), start) ? `${a.slice(0, -1)}-${b}` : a.slice(0, -1) + b;
    // A dash holds on to its neighbours, except before somebody speaks.
    const tight = /^[—–]/.test(b) || (/[—–-]$/.test(a) && !/^[“‘"]/.test(b));
    return `${a}${tight ? '' : ' '}${b}`;
  };
}

export async function readPdf(bytes: Uint8Array): Promise<RawBook> {
  let pdf: Awaited<ReturnType<typeof getDocumentProxy>>;
  try { pdf = await getDocumentProxy(bytes, { verbosity: 0 }); } catch (e) { throw new BookError((e as Error).name === 'PasswordException' ? 'locked' : 'broken'); }
  try {
    const { items } = await extractTextItems(pdf), { info } = await getMeta(pdf);
    const rough = items.map(linesOf), total = rough.flat().reduce((n, l) => n + l.text.length, 0);
    // A scan is a stack of photographs. There are no words in it to read.
    if (total < 200 || total < items.length * 40) throw new BookError('empty');
    const sizes = new Map<number, number>();
    for (const l of rough.flat()) { const k = Math.round(l.size * 2) / 2; sizes.set(k, (sizes.get(k) ?? 0) + l.text.length); }
    const body = mode(sizes), pages = withoutEdges(rough, body).map((p, i) => (isContents(p) || isLegal(p, i) ? [] : p)), heal = healer(pages.flat().map((l) => l.text));
    // Bookmarks name the chapters better than any guess from the size of the letters.
    const marks = new Map<number, string>();
    for (const o of (await extractOutline(pdf).catch(() => []))) if (o.targetPageNumber) marks.set(o.targetPageNumber - 1, marks.get(o.targetPageNumber - 1) ?? plain(o.title));
    const marked = marks.size > 1;

    const chapters: RawChapter[] = [{ title: '', paragraphs: [] }];
    let text = '', last: Line | null = null, big = '';
    const flush = () => { if (text) chapters[chapters.length - 1].paragraphs.push(text); text = ''; };
    const start = (title: string) => { flush(); const c = chapters[chapters.length - 1]; if (c.paragraphs.length) chapters.push({ title, paragraphs: [] }); else c.title = title; };
    /** Large letters open a chapter, unless the bookmarks already do. Then they are words like any other. */
    const named = () => { if (marked) { flush(); text = big; flush(); } else start(big.slice(0, 140)); };
    const letters = (s: string) => s.toLowerCase().replace(/[^\p{L}\d]/gu, '');

    pages.forEach((p, n) => {
      const left = new Map<number, number>(), gaps: number[] = [];
      p.forEach((l, i) => { if (Math.abs(l.size - body) < 1) { const k = Math.round(l.x); left.set(k, (left.get(k) ?? 0) + 1); if (i && Math.abs(p[i - 1].size - body) < 1) gaps.push(p[i - 1].y - l.y); } });
      const margin = mode(left), edge = Math.max(0, ...p.map((l) => l.end)), gap = middle(gaps.filter((g) => g > 0)) || body * 1.3;
      const mark = marked ? marks.get(n) : undefined;
      if (mark) start(mark);
      p.forEach((l, i) => {
        const large = l.size >= body * 1.16 && l.text.length < 120, head = large || (isHeading(l.text) && l.text.length < 60);
        if (head) {
          flush(); last = null;
          // The bookmark has already said this.
          if (marked) { const t = letters(l.text), now = letters(chapters[chapters.length - 1].title); if (!now || (!now.includes(t) && !t.includes(now))) { if (i < 4 && mark) return; big = big ? `${big} ${l.text}` : l.text; } return; }
          big = big ? `${big}${/^(chapter|part|book)\b[^:]{0,14}$/i.test(big) ? ': ' : ' '}${l.text}` : l.text;
          return;
        }
        if (big) { named(); big = ''; }
        const prev = last, over = prev && prev.page !== l.page;
        const fresh = !prev
          || (!over && prev.y - l.y > gap * 1.42)
          || l.x > margin + body * 0.7 && !(prev.x > margin + body * 0.7 && Math.abs(prev.x - l.x) < 2)
          // A line that ends early, after a full stop, ends the paragraph.
          || (prev.end < edge - (edge - margin) * 0.16 && /[.!?…”’"')]$/.test(prev.text));
        if (fresh) flush();
        text = text ? heal(text, l.text) : l.text;
        last = l;
      });
    });
    if (big) named();
    flush();

    let title = plain(info.Title ?? ''), author = plain(info.Author ?? '');
    if (/^(untitled|microsoft word|document\d*$)|\.(docx?|pdf|indd|tex|html?)$/i.test(title)) title = '';
    let list = chapters.filter((c) => c.paragraphs.length);
    // The title page is not a chapter.
    const first = list[0];
    if (list.length > 1 && first.paragraphs.join(' ').length < 220) {
      const by = first.paragraphs.find((t) => /^by\s/i.test(t));
      title ||= first.title || first.paragraphs.find((t) => t !== by && looksNamed(t)) || '';
      author ||= by?.replace(/^by\s+/i, '') ?? '';
      list = list.slice(1);
    }
    if (list.reduce((n, c) => n + c.paragraphs.join('').length, 0) < 200) throw new BookError('empty');
    return { title: title.slice(0, 140), author: author.slice(0, 100), chapters: list.map((c, i) => ({ ...c, title: c.title || (list.length === 1 ? 'The whole story' : `Part ${i + 1}`) })) };
  } finally { void pdf.loadingTask.destroy(); }
}
