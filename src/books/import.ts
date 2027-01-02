import { strFromU8, unzipSync } from 'fflate';
import { isHeading, looksNamed } from './headings.ts';
import { isMobi, readMobi } from './mobi.ts';
import { readFb2, readOdt, readRtf } from './more.ts';
import { BookError, type RawBook, type RawChapter } from './types.ts';

// Reads EPUB, MOBI and its relatives, FB2, DOCX, ODT, RTF, HTML, Markdown and plain text on the phone, with nothing sent anywhere.

const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”',
  eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', aacute: 'á', acirc: 'â', ccedil: 'ç', ocirc: 'ô', ouml: 'ö', uuml: 'ü', auml: 'ä', iuml: 'ï', ntilde: 'ñ', oelig: 'œ', aelig: 'æ',
  copy: '©', shy: '', thinsp: ' ', ensp: ' ', emsp: ' ', zwnj: '', bull: '•', middot: '·', pound: '£', deg: '°', times: '×', frac12: '½', frac14: '¼', frac34: '¾', szlig: 'ß',
};
export const entities = (s: string) => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (all, e: string) => {
  if (e[0] !== '#') return NAMED[e] ?? NAMED[e.toLowerCase()] ?? all;
  const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
  return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
});
export const attr = (tag: string, name: string) => entities(tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'))?.slice(2).find((v) => v !== undefined) ?? '');
export const inner = (xml: string, tag: string) => entities((xml.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'i'))?.[1] ?? '').replace(/<[^>]+>/g, '')).trim();

const BLOCK = /^(p|div|section|article|blockquote|li|ul|ol|tr|table|figure|figcaption|header|footer|main|aside|hr|dl|dt|dd|pre|body)$/;

/** Splits a page into paragraphs, starting a new chapter at each large heading. */
export function readHtml(html: string): RawChapter[] {
  const src = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<\?[\s\S]*?\?>|<!(?!\[CDATA)[^>]*>/g, '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<(script|style|head|nav|svg|math)\b[\s\S]*?<\/\1>/gi, ' ')
    // Note numbers sit above the line and aren't the author's words.
    .replace(/<sup\b[^>]*>\s*(<a\b[^>]*>)?\s*[[(]?[\d*†‡]+[\])]?\s*(<\/a>)?\s*<\/sup>/gi, '');
  const out: RawChapter[] = [{ title: '', paragraphs: [] }];
  let text = '', head = '', level = 0;
  const flush = () => {
    const t = entities(text).replace(/[ \t\r\f\v\u00a0]*\n[ \t\r\f\v\u00a0]*/g, '\n').replace(/[ \t\u00a0]+/g, ' ').trim();
    if (t) out[out.length - 1].paragraphs.push(t);
    text = '';
  };
  for (const m of src.matchAll(/<\/?([a-zA-Z][\w:-]*)\b[^>]*>|[^<]+|</g)) {
    const tag = m[1]?.toLowerCase();
    if (!tag) { const t = m[0].replace(/\s+/g, ' '); if (level) head += t; else text += t; continue; }
    const close = m[0][1] === '/', h = /^h([1-6])$/.exec(tag);
    if (h) {
      if (!close) { flush(); level = Number(h[1]); head = ''; } else {
        const title = entities(head).replace(/\s+/g, ' ').trim(), last = out[out.length - 1];
        if (title) {
          if (level > 3) last.paragraphs.push(title);
          // "Chapter 1" and the name under it are one title.
          else if (!last.paragraphs.length && last.title) last.title = `${last.title}: ${title}`.slice(0, 120);
          else if (!last.paragraphs.length) last.title = title;
          else out.push({ title, paragraphs: [] });
        }
        level = 0;
      }
    } else if (tag === 'br') { if (level) head += ' '; else text += '\n'; }
    else if (BLOCK.test(tag) && !level) flush();
  }
  flush();
  return out.filter((c) => c.paragraphs.length);
}

/** Lines broken on purpose, over and over, are verse. */
const isVerse = (p: string[]) => { const many = p.filter((x) => x.includes('\n')); return many.length > 1 && many.length >= p.length * 0.6 && many.every((x) => x.split('\n').every((l) => l.length < 70)); };
const settle = (c: RawChapter): RawChapter => (isVerse(c.paragraphs) ? { ...c, verse: true } : { ...c, paragraphs: c.paragraphs.map((p) => p.replace(/(\w-)\n/g, '$1').replace(/\n/g, ' ')) });

const join = (base: string, href: string) => {
  const parts = [...base.split('/').slice(0, -1), ...decodeURIComponent(href.split('#')[0]).split('/')], out: string[] = [];
  for (const p of parts) if (p === '..') out.pop(); else if (p && p !== '.') out.push(p);
  return out.join('/');
};

function readEpub(files: Record<string, Uint8Array>): RawBook {
  const text = (p: string) => (files[p] ? decode(files[p]) : '');
  const lock = text('META-INF/encryption.xml');
  // Scrambled fonts are harmless. Scrambled pages mean the book is locked.
  if (/CipherReference[^>]+URI="[^"]+\.x?html?"/i.test(lock) || files['META-INF/rights.xml']) throw new BookError('locked');
  const opfPath = attr(text('META-INF/container.xml').match(/<rootfile\b[^>]*>/i)?.[0] ?? '', 'full-path') || Object.keys(files).find((f) => f.endsWith('.opf')) || '';
  const opf = text(opfPath);
  if (!opf) throw new BookError('broken');
  const items = new Map<string, { href: string; props: string; type: string }>();
  for (const [tag] of opf.matchAll(/<(?:opf:)?item\b[^>]*>/gi)) items.set(attr(tag, 'id'), { href: join(opfPath, attr(tag, 'href')), props: attr(tag, 'properties'), type: attr(tag, 'media-type') });

  // Chapter names from the table of contents, for pages without a heading.
  const names = new Map<string, string>();
  for (const it of items.values()) {
    if (/ncx/.test(it.type)) for (const [, label, src] of text(it.href).matchAll(/<navPoint\b[\s\S]*?<text>([\s\S]*?)<\/text>[\s\S]*?<content\b[^>]*src="([^"]+)"/gi)) { const k = join(it.href, entities(src)); if (!names.has(k)) names.set(k, entities(label).trim()); }
    if (/\bnav\b/.test(it.props)) for (const [, src, label] of text(it.href).matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) { const k = join(it.href, entities(src)); if (!names.has(k)) names.set(k, entities(label.replace(/<[^>]+>/g, '')).trim()); }
  }

  const chapters: RawChapter[] = [];
  for (const [tag] of opf.matchAll(/<(?:opf:)?itemref\b[^>]*>/gi)) {
    const it = items.get(attr(tag, 'idref'));
    if (!it || attr(tag, 'linear') === 'no' || /\bnav\b/.test(it.props) || !/html/.test(it.type)) continue;
    const list = readHtml(text(it.href)), size = list.reduce((n, c) => n + c.paragraphs.join('').length, 0);
    if (size < 1500 && /(cover|title-?page|half-?title|copyright|imprint|colophon|contents|\btoc\b)/i.test(`${it.href} ${attr(tag, 'idref')} ${names.get(it.href) ?? ''}`)) continue;
    list.forEach((c, i) => {
      const title = c.title || (i === 0 ? names.get(it.href) ?? '' : '');
      // A page with no name carries on from the page before.
      if (!title && chapters.length) chapters[chapters.length - 1].paragraphs.push(...c.paragraphs); else chapters.push({ ...c, title });
    });
  }
  return { title: inner(opf, 'dc:title'), author: inner(opf, 'dc:creator'), chapters };
}

function readDocx(files: Record<string, Uint8Array>): RawBook {
  const xml = files['word/document.xml'] ? decode(files['word/document.xml']) : '', core = files['docProps/core.xml'] ? decode(files['docProps/core.xml']) : '';
  if (!xml) throw new BookError('broken');
  const chapters: RawChapter[] = [{ title: '', paragraphs: [] }];
  let title = inner(core, 'dc:title');
  for (const [p] of xml.replace(/<w:(del|instrText)\b[\s\S]*?<\/w:\1>/g, '').matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)) {
    const t = entities([...p.matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>|<w:(br|tab|cr)\b[^>]*>/g)].map((m) => m[1] ?? (m[2] === 'tab' ? ' ' : '\n')).join('')).replace(/[ \t]+/g, ' ').trim();
    if (!t) continue;
    const style = attr(p.match(/<w:pStyle\b[^>]*>/)?.[0] ?? '', 'w:val');
    if (/^title$/i.test(style)) { title = title || t; continue; }
    if (/^heading ?[12]$/i.test(style)) { const last = chapters[chapters.length - 1]; if (last.paragraphs.length) chapters.push({ title: t, paragraphs: [] }); else last.title = last.title ? `${last.title}: ${t}` : t; } else chapters[chapters.length - 1].paragraphs.push(t);
  }
  return { title, author: inner(core, 'dc:creator'), chapters: chapters.filter((c) => c.paragraphs.length) };
}

/** Marks for headings: one for the book's own, one for a chapter's. */
const TOP = '\u0002', SUB = '\u0001';
const rowsOf = (b: string) => b.split('\n').map((l) => l.trim()).filter(Boolean);
/** Many texts open with their title and "by" somebody. Those lines aren't the story. */
function frontOf(blocks: string[]): { title: string; author: string; used: number } | null {
  const line = /^\[(.+) by (.+?)(?: \d{4})?\]$/.exec(blocks[0]?.trim() ?? '');
  if (line) return { title: line[1], author: line[2], used: 1 };
  const rows: { text: string; block: number }[] = [];
  for (let i = 0; i < Math.min(4, blocks.length) && rows.length < 7; i++) {
    const r = rowsOf(blocks[i]);
    if (isHeading(r.join(' ')) || blocks[i][0] === SUB || r.some((l) => l.length > 90)) break;
    rows.push(...r.map((text) => ({ text: text.replace(TOP, ''), block: i })));
  }
  const by = rows.findIndex((r, i) => i > 0 && /^(written\s+)?by\b/i.test(r.text));
  if (by > 0 && by < 4) {
    const same = rows[by].text.replace(/^(written\s+)?by\b[\s:]*/i, ''), who = same || rows[by + 1]?.text;
    if (who && /^[\p{Lu}\p{Lo}]/u.test(who) && looksNamed(who.replace(/\.$/, ''))) return { title: rows.slice(0, by).map((r) => r.text).join(' '), author: who, used: rows[same ? by : by + 1].block + 1 };
  }
  const next = blocks[1] ?? '', one = rows.filter((r) => r.block === 0);
  if (one.length === 1 && looksNamed(one[0].text) && (next[0] === SUB || isHeading(rowsOf(next).join(' ')))) return { title: one[0].text, author: '', used: 1 };
  return null;
}

export function readPlain(raw: string, markdown = false): RawBook {
  let text = raw.replace(/\r\n?/g, '\n');
  // Project Gutenberg wraps its books in a licence.
  const from = text.search(/\*\*\* ?START OF (THE|THIS) PROJECT GUTENBERG/i), to = text.search(/\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG/i);
  const head = text.slice(0, Math.max(0, from)), field = (k: string) => (head.match(new RegExp(`^${k}: (.+)$`, 'm'))?.[1] ?? '').trim();
  const meta = { title: field('Title'), author: field('Author') };
  if (from >= 0) text = text.slice(text.indexOf('\n', from), to > from ? to : undefined);
  if (markdown) text = text.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/```[\s\S]*?```/g, '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/^> ?/gm, '').replace(/^(#{1,3}) +(.+?) *#*$/gm, (_, n: string, t: string) => `\n\n${n.length === 1 ? TOP : SUB}${t}\n\n`).replace(/(\*\*|__)(.+?)\1/g, '$2').replace(/(^|\W)[*_]([^*_\n]+)[*_](?=\W|$)/g, '$1$2');

  const blank = (text.match(/\n[ \t]*\n/g) ?? []).length, lines = text.split('\n').filter((l) => l.trim()).length;
  // With no empty lines at all, each line is a paragraph of its own.
  let blocks = (blank < lines * 0.04 && lines > 8 ? text.split('\n') : text.split(/\n[ \t]*\n+/)).map((b) => b.replace(/^\n+|\s+$/g, '')).filter((b) => b.trim());
  const tops = blocks.filter((b) => b[0] === TOP);
  if (tops.length === 1 && blocks[0] === tops[0]) meta.title ||= tops[0].slice(1);
  if (!(tops.length === 1 && blocks[0] === tops[0] && !blocks.some((b) => b[0] === SUB))) {
    const front = frontOf(blocks);
    if (front) { meta.title ||= front.title; meta.author ||= front.author; blocks = blocks.slice(front.used); }
  }
  const chapters: RawChapter[] = [{ title: '', paragraphs: [] }];
  let named = false;
  for (const b of blocks) {
    const flat = b.trim().replace(/\s*\n\s*/g, ' '), last = chapters[chapters.length - 1];
    if (b[0] === SUB || b[0] === TOP || isHeading(flat)) {
      const t = flat.replace(SUB, '').replace(TOP, '');
      if (last.paragraphs.length) chapters.push({ title: t, paragraphs: [] }); else last.title = last.title ? `${last.title}: ${t}` : t;
      named = true;
    } else if (named && !last.paragraphs.length && !b.includes('\n') && !last.title.includes(':') && looksNamed(flat)) last.title = `${last.title.replace(/[.\s]+$/, '')}: ${flat}`;
    else {
      const rows = b.split('\n').map((l) => l.trim());
      last.paragraphs.push(rows.length > 1 && rows.every((l) => l.length < 56) ? rows.join('\n') : rows.reduce((a, l) => (/\w-$/.test(a) ? a + l : `${a} ${l}`)));
    }
  }
  return { ...meta, chapters: chapters.filter((c) => c.paragraphs.length) };
}

/** UTF-8 first, then the older single-byte kind. */
export function decode(b: Uint8Array): string {
  if (b[0] === 0xff && b[1] === 0xfe) { let s = ''; for (let i = 2; i + 1 < b.length; i += 2) s += String.fromCharCode(b[i] | (b[i + 1] << 8)); return s; }
  const s = strFromU8(b[0] === 0xef && b[1] === 0xbb ? b.subarray(3) : b);
  if (!s.includes('\ufffd')) return s;
  const CP: Record<number, string> = { 0x85: '…', 0x91: '‘', 0x92: '’', 0x93: '“', 0x94: '”', 0x95: '•', 0x96: '–', 0x97: '—' };
  let out = '';
  for (const c of b) out += CP[c] ?? String.fromCharCode(c);
  return out;
}

/** Pages that only say what the other pages are. */
const isList = (c: RawChapter) => /^(table of )?contents$/i.test(c.title.trim()) || (c.paragraphs.length > 3 && /^(table of )?contents$/i.test(c.paragraphs[0]));
/** "Chapter 3" and "Prologue", but not "Part of me". */
const COUNTED = /^\w+\s+(\d+|[ivxlc]+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(thir|four|fif|six|seven|eigh|nine)teen|(twen|thir|for|fif)ty|the\s+\w+(st|nd|rd|th))\b|^\p{L}+[.:]?$/iu;
const sizeOf = (c: RawChapter) => c.paragraphs.reduce((n, p) => n + p.length, 0);
/**
 * Many files have chapters without saying so: the heading is only a line like the others.
 * A page with no heading takes its name from such a first line, and one very long page is parted at them.
 */
function named(book: RawBook): RawBook {
  const out: RawChapter[] = [], flat = (p: string) => p.replace(/\s*\n\s*/g, ' ');
  for (const c of book.chapters.filter((x) => !isList(x))) {
    const at = c.paragraphs.flatMap((p, i) => (isHeading(flat(p)) && COUNTED.test(flat(p)) ? [i] : []));
    if (at.length < 2 || (at.length < 3 && sizeOf(c) < 20000)) at.length = c.title || at[0] !== 0 || c.paragraphs.length < 2 ? 0 : 1;
    if (at[0] !== 0) {
      const before = { ...c, paragraphs: c.paragraphs.slice(0, at[0]) };
      // A page with no name carries on from the page before.
      if (!c.title && out.length) out[out.length - 1].paragraphs.push(...before.paragraphs); else out.push(before);
    }
    at.forEach((from, i) => {
      const rest = c.paragraphs.slice(from + 1, at[i + 1]), line = flat(c.paragraphs[from]), next = rest[0] ? flat(rest[0]) : '';
      // "Chapter 1" and the name under it are one title.
      if (rest.length > 1 && line.length < 16 && looksNamed(next)) { rest.shift(); out.push({ title: `${line.replace(/[.\s]+$/, '')}: ${next}`, paragraphs: rest }); }
      else if (rest.length) out.push({ title: line, paragraphs: rest });
    });
  }
  // A first page with little more than the book's name on it isn't the story.
  const [first] = out, plain = (t: string) => t.toLowerCase().replace(/[^\p{L}]+/gu, ' ').trim();
  if (out.length > 1 && !first.title && sizeOf(first) < 300 && plain(book.title) && plain(first.paragraphs.join(' ')).includes(plain(book.title))) out.shift();
  return { ...book, chapters: out };
}

/** A title from a file name, when the file has none of its own. */
export const tidyName = (file: string) => file.replace(/\.[a-z0-9]+$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Untitled';

export function readBook(bytes: Uint8Array, file: string): RawBook {
  const ext = file.toLowerCase().split('.').pop() ?? '';
  const starts = (s: string) => [...s].every((c, i) => bytes[i] === c.charCodeAt(0));
  let book: RawBook;
  if (starts('%PDF')) throw new BookError('pdf');
  if (isMobi(bytes)) {
    const found = readMobi(bytes);
    book = found;
    // A plain Palm text often says more about itself than its box does, where a name ends after 31 letters.
    if (found.plain !== undefined) { const text = readPlain(found.plain); book = { ...text, title: text.title || found.title }; }
  } else if (/^(mobi|azw\d?|kfx|prc|kpf)$/.test(ext) || starts('CONT') || starts('\u00eaDRMION')) throw new BookError('kindle');
  else if (starts('PK')) {
    let files: Record<string, Uint8Array>;
    try { files = unzipSync(bytes, { filter: (f) => /\.(x?html?|xml|opf|ncx|fb2)$/i.test(f.name) && f.originalSize < 30_000_000 }); } catch { throw new BookError('broken'); }
    if (files['word/document.xml']) book = readDocx(files); else if (files['META-INF/container.xml']) book = readEpub(files);
    else if (files['content.xml']) book = readOdt(decode(files['content.xml']), files['meta.xml'] ? decode(files['meta.xml']) : '');
    else { const fb2 = Object.keys(files).find((f) => /\.fb2$/i.test(f)); if (!fb2) throw new BookError('format'); book = readFb2(files[fb2]); }
  } else if (starts('{\\rtf')) book = readRtf(bytes);
  else if (ext === 'fb2') book = readFb2(bytes);
  else if (/^x?html?$/.test(ext)) { const t = decode(bytes); book = { title: inner(t, 'title'), author: attr(t.match(/<meta\b[^>]*name\s*=\s*["']?author\b[^>]*>/i)?.[0] ?? '', 'content'), chapters: readHtml(t) }; }
  else if (/^(txt|text|md|markdown)$/.test(ext) || !ext) book = readPlain(decode(bytes), /^(md|markdown)$/.test(ext));
  else throw new BookError('format');

  const chapters = named(book).chapters.map(settle).filter((c) => c.paragraphs.join('').length > 30);
  if (!chapters.length) throw new BookError('empty');
  return {
    title: (book.title || tidyName(file)).replace(/\s+/g, ' ').slice(0, 140), author: book.author.replace(/\s+/g, ' ').slice(0, 100),
    chapters: chapters.map((c, i) => ({ ...c, title: c.title || (chapters.length === 1 ? 'The whole story' : `Part ${i + 1}`) })),
  };
}

/** The same file always gets the same name, so uploading it twice isn't counted twice. */
export function bookId(bytes: Uint8Array): string {
  let a = 0x811c9dc5, b = 0x1b873593;
  for (let i = 0; i < bytes.length; i++) { a = Math.imul(a ^ bytes[i], 0x01000193); b = Math.imul(b ^ bytes[i], 0x85ebca6b) ^ (b >>> 13); }
  return `u-${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`;
}
