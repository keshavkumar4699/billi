import { attr, decode, entities, inner, readHtml, readPlain } from './import.ts';
import { BookError, type RawBook } from './types.ts';

// The other kinds of book file: FB2, OpenDocument and RTF. Each is turned into text the app already reads.

const latin = (b: Uint8Array) => { const out: string[] = []; for (let i = 0; i < b.length; i += 8192) out.push(String.fromCharCode(...b.subarray(i, i + 8192))); return out.join(''); };

/** Older Russian books say so in their first line. */
function decodeXml(b: Uint8Array): string {
  const head = String.fromCharCode(...b.subarray(0, 200)), kind = head.match(/encoding\s*=\s*["']([\w-]+)/i)?.[1].toLowerCase();
  if (kind !== 'windows-1251' && kind !== 'cp1251') return decode(b);
  const marks: Record<number, string> = { 0x84: '„', 0x85: '…', 0x91: '‘', 0x92: '’', 0x93: '“', 0x94: '”', 0x96: '–', 0x97: '—', 0xa0: ' ', 0xa8: 'Ё', 0xab: '«', 0xb8: 'ё', 0xb9: '№', 0xbb: '»' };
  const out: string[] = [];
  for (const c of b) out.push(marks[c] ?? String.fromCharCode(c >= 0xc0 ? c + 0x350 : c));
  return out.join('');
}

export function readFb2(b: Uint8Array): RawBook {
  const xml = decodeXml(b), about = xml.match(/<title-info\b[\s\S]*?<\/title-info>/i)?.[0] ?? '', who = about.match(/<author\b[\s\S]*?<\/author>/i)?.[0] ?? '';
  // The first body is the story. Later ones hold notes.
  const body = xml.match(/<body\b[^>]*>[\s\S]*?<\/body>/i)?.[0];
  if (!body) throw new BookError('broken');
  const html = body
    .replace(/<a\b[^>]*type\s*=\s*["']note["'][^>]*>[\s\S]*?<\/a>/gi, '')
    .replace(/<title\b[^>]*>([\s\S]*?)<\/title>/gi, (_, t: string) => `<h2>${t.replace(/<\/p>\s*<p\b[^>]*>/gi, '. ').replace(/<[^>]+>/g, ' ')}</h2>`)
    .replace(/<subtitle\b[^>]*>([\s\S]*?)<\/subtitle>/gi, '<p>$1</p>')
    .replace(/<v\b[^>]*>([\s\S]*?)<\/v>\s*/gi, '$1<br/>').replace(/<(\/?)stanza\b[^>]*>/gi, '<$1div>').replace(/<(\/?)(epigraph|cite|poem|text-author|annotation)\b[^>]*>/gi, '<$1div>');
  return { title: inner(about, 'book-title'), author: ['first-name', 'middle-name', 'last-name'].map((n) => inner(who, n)).filter(Boolean).join(' '), chapters: readHtml(html) };
}

export function readOdt(content: string, meta: string): RawBook {
  const html = content.replace(/<text:note\b[\s\S]*?<\/text:note>/g, '').replace(/<text:tracked-changes>[\s\S]*?<\/text:tracked-changes>/g, '')
    .replace(/<text:line-break\/>/g, '<br/>').replace(/<text:(s|tab)\b[^>]*\/>/g, ' ').replace(/<(\/?)text:p\b[^>]*?(\/?)>/g, (_, end, own) => (own ? '' : `<${end}p>`))
    .replace(/<text:h\b[^>]*>([\s\S]*?)<\/text:h>/g, (all, t: string) => { const n = Math.min(6, Number(attr(all, 'text:outline-level')) || 1); return `<h${n}>${t}</h${n}>`; });
  return { title: inner(meta, 'dc:title'), author: inner(meta, 'dc:creator') || inner(meta, 'meta:initial-creator'), chapters: readHtml(html) };
}

const SKIP = /^(fonttbl|colortbl|stylesheet|pict|object|header[lrf]?|footer[lrf]?|footnote|listtable|listoverridetable|rsidtbl|themedata|datastore|generator|xmlnstbl)$/;
const SAID: Record<string, string> = { emdash: '—', endash: '–', lquote: '‘', rquote: '’', ldblquote: '“', rdblquote: '”', bullet: '•', tab: ' ', line: '\n', '~': ' ', _: '-', '\\': '\\', '{': '{', '}': '}' };

export function readRtf(b: Uint8Array): RawBook {
  // Pictures are long runs of numbers, and none of them are words.
  const raw = latin(b).replace(/\{\\(\*\\shppict|nonshppict|pict)\b[^{}]*(\{[^{}]*(\{[^{}]*\}[^{}]*)*\}[^{}]*)*\}/g, ''), facts: Record<string, string> = {}, blocks: string[] = [];
  type State = { skip: boolean; into: string | null; uc: number; level: number };
  let now: State = { skip: false, into: null, uc: 1, level: -1 }, text = '', drop = 0;
  const held: State[] = [], say = (s: string) => { if (drop > 0) { drop--; return; } if (now.into) facts[now.into] = (facts[now.into] ?? '') + s; else if (!now.skip) text += s; };
  const end = () => { const t = text.trim(); if (t) blocks.push(now.level >= 0 && now.level < 3 && t.length < 120 ? `# ${t}` : t); text = ''; };
  for (const [all, hex, word, n, sign] of raw.matchAll(/\\'([\da-f]{2})|\\([a-z]+)(-?\d+)? ?|\\([^a-z\d])|[{}]|[^\\{}\r\n]/gi)) {
    if (all === '{') held.push({ ...now });
    else if (all === '}') now = held.pop() ?? now;
    else if (hex) say(decode(new Uint8Array([parseInt(hex, 16)])));
    else if (word) {
      if (SKIP.test(word)) now.skip = true;
      else if (word === 'title' || word === 'author') now.into = word;
      else if (word === 'info') now.skip = true;
      else if (word === 'uc') now.uc = Number(n);
      else if (word === 'u') { say(String.fromCharCode((Number(n) + 65536) % 65536)); drop = now.uc; }
      else if (word === 'par' || word === 'page' || word === 'sect') { if (!now.skip) end(); }
      else if (word === 'pard') now.level = -1;
      else if (word === 'outlinelevel') now.level = Number(n);
      else if (SAID[word]) say(SAID[word]);
    } else if (sign) { if (sign === '*') now.skip = true; else if (SAID[sign]) say(SAID[sign]); } else say(all);
  }
  end();
  const book = readPlain(blocks.join('\n\n'), true);
  return { ...book, title: facts.title?.trim() || book.title, author: facts.author?.trim() || book.author };
}
