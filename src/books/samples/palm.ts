import { strToU8 } from 'fflate';

// Builds small Kindle-type files for the tests, so that every kind of packing and lock can be tried.
// The results were opened with Calibre and mobitool as well, which read the same words.

const u16 = (n: number) => [(n >> 8) & 255, n & 255], u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const join = (...parts: (Uint8Array | number[])[]) => { const all = parts.map((p) => Uint8Array.from(p)), out = new Uint8Array(all.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of all) { out.set(p, at); at += p.length; } return out; };
const pad = (b: Uint8Array, n: number) => join(b, new Array(Math.max(0, n - b.length)).fill(0)).subarray(0, n);

export function palm(name: string, kind: 'BOOKMOBI' | 'TEXtREAd', records: Uint8Array[]): Uint8Array {
  let at = 78 + records.length * 8 + 2;
  const list = records.flatMap((r, i) => { const here = at; at += r.length; return [...u32(here), 0, ...u32(i * 2).slice(1)]; });
  return join(pad(strToU8(name), 32), new Array(28).fill(0), strToU8(kind), new Array(8).fill(0), u16(records.length), list, [0, 0], ...records);
}

/** The older packing. Letters stay as they are, a space joins the letter after it, and repeats point back. */
export function packPalm(b: Uint8Array): Uint8Array {
  const out: number[] = [];
  for (let i = 0; i < b.length;) {
    let best = 0, back = 0;
    for (let d = 1; d <= Math.min(i, 2047); d++) { let n = 0; while (n < 10 && i + n < b.length && b[i + n] === b[i + n - d]) n++; if (n > best) { best = n; back = d; } }
    if (best >= 3) { const v = 0x8000 | (back << 3) | (best - 3); out.push(v >> 8, v & 255); i += best; }
    else if (b[i] === 32 && b[i + 1] >= 64 && b[i + 1] < 128) { out.push(b[i + 1] ^ 128); i += 2; }
    else if (b[i] && (b[i] < 9 || b[i] > 127)) { out.push(1, b[i]); i++; }
    else out.push(b[i++]);
  }
  return Uint8Array.from(out);
}

/** The newer packing: a list of phrases with short codes for the common ones. Some phrases are themselves packed. */
function phrases(pieces: Uint8Array[]) {
  const key = (b: Uint8Array) => String.fromCharCode(...b), seen = new Map<string, number>();
  const words = pieces.map((p) => key(p)).join('').match(/[A-Za-z]+ ?|[\s\S]/g) ?? [];
  for (const w of words) seen.set(w, (seen.get(w) ?? 0) + 1);
  const singles = [...new Set(pieces.flatMap((p) => [...p].map((c) => String.fromCharCode(c))))];
  const list = [...new Set([...[...seen].filter(([w, n]) => w.length > 1 && n > 1).sort((a, b) => b[1] - a[1]).map(([w]) => w).slice(0, 200), ...singles])].sort((a, b) => (seen.get(b) ?? 0) - (seen.get(a) ?? 0));
  const lengths = list.map((_, i) => (i < 4 ? 4 : i < 20 ? 6 : i < 60 ? 8 : i < 200 ? 10 : 12));
  // The first codes are the highest numbers of their length, and each next one is lower.
  const codes: number[] = [], top: Record<number, number> = {}, low: Record<number, number> = {};
  lengths.forEach((n, i) => { codes.push(i ? codes[i - 1] * 2 ** (n - lengths[i - 1]) - 1 : 2 ** n - 1); top[n] ??= codes[i] + i; low[n] = codes[i]; });
  const pack = (text: string, skip = '') => {
    let bits = '';
    for (let i = 0; i < text.length;) { const w = list.filter((p) => p !== skip && p.length <= 16 && text.startsWith(p, i)).sort((a, b) => b.length - a.length)[0], k = list.indexOf(w); bits += codes[k].toString(2).padStart(lengths[k], '0'); i += w.length; }
    return Uint8Array.from((bits.match(/.{1,8}/g) ?? []).map((b) => parseInt(b.padEnd(8, '0'), 2)));
  };
  const first = Array.from({ length: 256 }, (_, v) => {
    const k = codes.findIndex((c, i) => lengths[i] <= 8 && v >> (8 - lengths[i]) === c);
    return k < 0 ? u32(9) : u32(((top[lengths[k]] << 8) | 128 | lengths[k]) >>> 0);
  }).flat();
  const second = Array.from({ length: 32 }, (_, i) => { const n = i + 1; return low[n] !== undefined ? [...u32(low[n]), ...u32(top[n])] : n > 12 ? [...u32(0), ...u32(0)] : [...u32(2 ** n), ...u32(0)]; }).flat();
  const huff = join(strToU8('HUFF'), u32(24), u32(24), u32(24 + 1024), u32(24), u32(24 + 1024), first, second);
  const at: number[] = [], body: number[] = [];
  for (const w of list) {
    const nested = w.length > 6 && /^[a-z]+ ?$/.test(w), bytes = nested ? pack(w, w) : Uint8Array.from(w, (c) => c.charCodeAt(0));
    at.push(list.length * 2 + body.length); body.push(...u16(bytes.length | (nested ? 0 : 0x8000)), ...bytes);
  }
  return { huff, cdic: join(strToU8('CDIC'), u32(16), u32(list.length), u32(Math.ceil(Math.log2(list.length))), at.flatMap(u16), body), packed: pieces.map((p) => pack(key(p))) };
}

export type Made = { title?: string; author?: string; packing?: 'none' | 'palm' | 'phrases'; lock?: boolean; utf8?: boolean; tails?: boolean };
export function mobi(html: string, { title = 'The Lamp', author = 'A. Tester', packing = 'palm', lock = false, utf8 = true, tails = false }: Made = {}): Uint8Array {
  const bytes = (s: string) => (utf8 ? strToU8(s) : Uint8Array.from(s, (c) => ({ '’': 0x92, '“': 0x93, '”': 0x94, '—': 0x97 } as Record<string, number>)[c] ?? c.charCodeAt(0)));
  const text = bytes(html), pieces = Array.from({ length: Math.ceil(text.length / 4096) }, (_, i) => text.slice(i * 4096, (i + 1) * 4096));
  const made = packing === 'phrases' ? phrases(pieces) : null, packed = made?.packed ?? (packing === 'palm' ? pieces.map(packPalm) : pieces);
  // Extra bytes at the end: a letter's overlap, then a small table with its own length.
  const records = packed.map((p) => (tails ? join(p, [0], [7, 7, 0x83]) : p));
  const facts = [[100, author], [503, title]].map(([k, v]) => { const b = bytes(String(v)); return [...u32(Number(k)), ...u32(b.length + 8), ...b]; }), exth = join(strToU8('EXTH'), u32(12 + facts.flat().length), u32(facts.length), facts.flat());
  const head = new Uint8Array(232), set = (i: number, v: number[]) => head.set(v, i - 16);
  head.fill(255); set(16, [...strToU8('MOBI')]); set(20, u32(232)); set(24, u32(2)); set(28, u32(utf8 ? 65001 : 1252)); set(36, u32(6)); set(80, u32(records.length + 1));
  set(84, u32(16 + 232 + exth.length)); set(88, u32(bytes(title).length)); set(104, u32(6)); set(108, u32(records.length + 1 + (made ? 2 : 0)));
  set(112, u32(made ? records.length + 1 : 0)); set(116, u32(made ? 2 : 0)); set(128, u32(0x40)); set(240, [0, 0, 0, tails ? 3 : 0]);
  const first = join(u16(packing === 'none' ? 1 : packing === 'palm' ? 2 : 17480), [0, 0], u32(text.length), u16(records.length), u16(4096), u16(lock ? 2 : 0), [0, 0], head, exth, bytes(title), [0, 0, 0, 0]);
  return palm(title.replace(/[^\w]+/g, '_'), 'BOOKMOBI', [first, ...records, ...(made ? [made.huff, made.cdic] : []), Uint8Array.from([0xe9, 0x8e, 0x0d, 0x0a])]);
}
