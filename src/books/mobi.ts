import { strFromU8 } from 'fflate';
import { decode, entities, readHtml } from './import.ts';
import { BookError, type RawBook } from './types.ts';

// Reads MOBI, PRC, AZW and AZW3 files, which are all the same kind of box: a Palm database of numbered records.
// The first record describes the book, the next ones hold its text in short packed pieces.

const u16 = (b: Uint8Array, i: number) => (b[i] << 8) | b[i + 1];
const u32 = (b: Uint8Array, i: number) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const name = (b: Uint8Array, i: number, n = 4) => String.fromCharCode(...b.subarray(i, i + n));
const NONE = 0xffffffff;

export const isMobi = (b: Uint8Array) => b.length > 86 && /^(BOOKMOBI|TEXtREAd)$/.test(name(b, 60, 8));

/** Bytes added one after another, without knowing how many there will be. */
class Out {
  at = 0;
  buf: Uint8Array;
  constructor(size: number) { this.buf = new Uint8Array(Math.max(4096, size)); }
  room(n: number) { if (this.at + n > this.buf.length) { const next = new Uint8Array(Math.max(this.buf.length * 2, this.at + n)); next.set(this.buf); this.buf = next; } }
  put(c: number) { this.room(1); this.buf[this.at++] = c; }
  add(b: Uint8Array) { this.room(b.length); this.buf.set(b, this.at); this.at += b.length; }
  get all() { return this.buf.subarray(0, this.at); }
}

/** The older packing: plain letters, a space joined to a letter, or "the same as a little earlier". */
function unpackPalm(b: Uint8Array, out: Out) {
  const start = out.at;
  for (let i = 0; i < b.length;) {
    const c = b[i++];
    if (c === 0 || (c > 8 && c < 128)) out.put(c);
    else if (c <= 8) { out.add(b.subarray(i, i + c)); i += c; }
    else if (c >= 192) { out.put(32); out.put(c ^ 128); }
    else {
      const two = (c << 8) | (b[i++] ?? 0), back = (two >> 3) & 0x7ff, n = (two & 7) + 3;
      if (!back || back > out.at - start) throw new BookError('broken');
      for (let k = 0; k < n; k++) out.put(out.buf[out.at - back]);
    }
  }
}

/** The newer packing: short codes for phrases that are listed in records of their own, and phrases made of other phrases. */
class Phrases {
  private first: [length: number, done: boolean, top: number][] = [];
  private low: number[] = [0];
  private high: number[] = [0];
  private list: { bytes: Uint8Array; plain: boolean }[] = [];
  constructor(huff: Uint8Array, books: Uint8Array[]) {
    if (name(huff, 0) !== 'HUFF') throw new BookError('broken');
    const a = u32(huff, 8), b = u32(huff, 12);
    for (let i = 0; i < 256; i++) { const v = u32(huff, a + i * 4), n = v & 31; this.first.push([n, !!(v & 128), ((v >>> 8) + 1) * 2 ** (32 - n) - 1]); }
    for (let n = 1; n <= 32; n++) { const i = b + (n - 1) * 8; this.low.push(u32(huff, i) * 2 ** (32 - n)); this.high.push((u32(huff, i + 4) + 1) * 2 ** (32 - n) - 1); }
    for (const c of books) {
      if (name(c, 0) !== 'CDIC') throw new BookError('broken');
      const all = u32(c, 8), n = Math.min(2 ** u32(c, 12), all - this.list.length);
      for (let i = 0; i < n; i++) { const at = 16 + u16(c, 16 + i * 2), size = u16(c, at); this.list.push({ bytes: c.subarray(at + 2, at + 2 + (size & 0x7fff)), plain: !!(size & 0x8000) }); }
    }
  }
  unpack(b: Uint8Array, out: Out, deep = 0) {
    if (deep > 32) throw new BookError('broken');
    const bits = b.length * 8;
    for (let at = 0; ;) {
      // The next 32 bits, starting anywhere in a byte.
      const i = at >> 3, s = at & 7, code = (((((b[i] ?? 0) << 24) | ((b[i + 1] ?? 0) << 16) | ((b[i + 2] ?? 0) << 8) | (b[i + 3] ?? 0)) << s) | ((b[i + 4] ?? 0) >> (8 - s))) >>> 0;
      let [n, done, top] = this.first[code >>> 24];
      if (!n) throw new BookError('broken');
      if (!done) { while (n < 32 && code < this.low[n]) n++; top = this.high[n]; }
      at += n;
      if (at > bits) return;
      const p = this.list[Math.floor((top - code) / 2 ** (32 - n))];
      if (!p) throw new BookError('broken');
      if (!p.plain) { const o = new Out(64); p.bytes = p.bytes.slice(); this.unpack(p.bytes, o, deep + 1); p.bytes = o.all.slice(); p.plain = true; }
      out.add(p.bytes);
    }
  }
}

/** Some pieces carry a few extra bytes at the end that aren't text. */
function tail(b: Uint8Array, flags: number): number {
  let n = 0;
  for (let f = flags >> 1; f; f >>= 1) {
    if (!(f & 1)) continue;
    let size = 0;
    for (const v of b.subarray(Math.max(0, b.length - n - 4), b.length - n)) { if (v & 128) size = 0; size = (size << 7) | (v & 127); }
    n += size;
  }
  return flags & 1 ? n + (b[b.length - n - 1] & 3) + 1 : n;
}

const words = (b: Uint8Array, utf8: boolean) => (utf8 ? strFromU8(b).replace(/\ufffd/g, '') : decode(b));

/** A text of this kind without any marks comes back as `plain`. */
export function readMobi(b: Uint8Array): RawBook & { plain?: string } {
  const count = u16(b, 76);
  const record = (i: number) => {
    const from = i < count ? u32(b, 78 + i * 8) : NONE, to = i + 1 < count ? u32(b, 86 + i * 8) : b.length;
    if (from > to || to > b.length) throw new BookError('broken');
    return b.subarray(from, to);
  };
  const head = record(0), packing = u16(head, 0), pieces = u16(head, 8), mobi = name(head, 16) === 'MOBI', size = mobi ? u32(head, 20) : 0;
  // A shop's lock. Only the shop's own app has the key.
  if (u16(head, 12)) throw new BookError('locked');
  const at = (i: number) => (mobi && i + 4 <= size + 16 ? u32(head, i) : NONE), utf8 = at(28) === 65001, version = mobi ? at(36) : 0;
  const extra = mobi && size >= 228 && version >= 5 ? u16(head, 242) : 0;
  if (packing !== 1 && packing !== 2 && packing !== 17480) throw new BookError('broken');
  const phrases = packing === 17480 ? new Phrases(record(at(112)), Array.from({ length: at(116) - 1 }, (_, i) => record(at(112) + 1 + i))) : null;
  const out = new Out(u32(head, 4) + 4096);
  for (let i = 1; i <= pieces; i++) {
    const r = record(i), piece = r.subarray(0, Math.max(0, r.length - tail(r, extra)));
    if (phrases) phrases.unpack(piece, out); else if (packing === 2) unpackPalm(piece, out); else out.add(piece);
  }

  // The newest kind keeps style sheets behind the text, in parts of their own.
  let text = out.all;
  if (version >= 8 && at(192) !== NONE && at(196) > 1 && at(192) < count) { const parts = record(at(192)); if (name(parts, 0) === 'FDST') text = text.subarray(0, u32(parts, 16)); }

  const facts: Record<number, string[]> = {};
  if (mobi && at(128) & 0x40 && name(head, 16 + size) === 'EXTH') {
    for (let n = u32(head, 24 + size), i = 28 + size; n > 0 && i + 8 <= head.length; n--) { const kind = u32(head, i), long = u32(head, i + 4); if (long < 8) break; (facts[kind] ??= []).push(entities(words(head.subarray(i + 8, i + long), utf8)).trim()); i += long; }
  }
  const title = facts[503]?.[0] ?? (mobi ? entities(words(head.subarray(at(84), at(84) + at(88)), utf8)) : words(b.subarray(0, 32), false).replace(/\0[\s\S]*$/, '').replace(/_/g, ' '));
  // A printed page in a Kindle box holds pictures of pages, not words.
  if (name(text, 0) === '%MOP') throw new BookError('kindle');
  const body = words(text, utf8);
  // Palm texts may be plain. Everything else is a web page, where a page break starts a new chapter.
  const chapters = mobi || /<(p|html|body)\b/i.test(body) ? body.split(/<mbp:pagebreak\b[^>]*\/?>(?:\s*<\/mbp:pagebreak>)?|<\?xml\b[^>]*\?>/i).flatMap((part) => readHtml(part)) : [];
  return { title, author: (facts[100] ?? []).join(', '), chapters, ...(chapters.length ? {} : { plain: body }) };
}
