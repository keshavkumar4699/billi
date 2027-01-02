import { C } from '../../theme.ts';
import type { SetLook } from '../sets.ts';
import { dot, fill, group, line, oval, type Art, type Pt } from '../draw.ts';
import { Heap, at, blob, block, dashes, dice, ivy, leaf, mix, rough, s1, shape, smooth, steps, stroke, ticks, veins, type Dice } from './craft.ts';
import { outlook } from './outside.ts';

/** Turns a colour into the one it has in this light: paler behind words, darker at night. */
export type Tone = (c: string) => string;
export const plain: Tone = (c) => c;
export const towards = (to: string, by: number): Tone => (c) => mix(c, to, by);
/** What a colour becomes when light of this colour falls on it. */
export const under = (light: string): Tone => { const k = [1, 3, 5].map((i) => parseInt(light.slice(i, i + 2), 16) / 255); return (c) => `#${[1, 3, 5].map((i, j) => Math.round(parseInt(c.slice(i, i + 2), 16) * k[j]).toString(16).padStart(2, '0')).join('')}`.toUpperCase(); };
/** The house at night, with one lamp on. */
export const dusk = under('#8A9097');
/** Flat light and flat shade, for the hour and the weather of a look. */
export const indoors = (look: SetLook): Tone => (look.night ? dusk : look.weather === 'rain' ? under('#E3E8EA') : plain);

/* ---------------------------------------------------------------- books */

const SPINES = [C.orange, C.cream, C.slate, C.mustard, C.collar, C.leaf, '#8FB0B2', '#DE9157', '#3F4C54', '#C9583A', '#E8C98A'];
/** Rows of books, standing, leaning and lying, each with its own label. All rows together are one shape for each colour. */
export class Books {
  spine = new Heap(); mark = new Heap(); r: Dice; t: Tone; last = -1;
  constructor(seed: number, t: Tone = plain) { this.r = dice(seed); this.t = t; }
  private tone() { let i = Math.floor(this.r() * SPINES.length); if (i === this.last) i = (i + 3) % SPINES.length; this.last = i; return SPINES[i]; }
  /** One book, lifted from a corner and turned by `deg`. */
  book(x: number, y: number, w: number, tall: number, deg = 0, color = this.tone()): this {
    const r = this.r, a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), p = (u: number, v: number): Pt => [x + u * c + v * s, y - u * s + v * c], light = color === C.cream || color === C.mustard || color === '#E8C98A', ink = this.t(light ? '#A8741C' : '#FBE7BE'), k = r();
    this.spine.cut(this.t(color), shape([p(0, 0), p(w, 0), p(w, tall - 1), p(w - 1, tall), p(1, tall), p(0, tall - 1)])); this.spine.cut('#1F1D17', shape([p(w - Math.min(2.4, w * 0.22), 0), p(w, 0), p(w, tall - 1), p(w - Math.min(2.4, w * 0.22), tall)]), 0, 0.13);
    const across = (v: number) => stroke(p(1.8, v), p(w - 1.8, v));
    if (k < 0.34) this.mark.ink(ink, 1.3, across(tall * 0.84) + across(tall * 0.78) + across(tall * 0.16), 0.85); else if (k < 0.6 && w > 9) { this.mark.cut(ink, shape([p(2.2, tall * 0.6), p(w - 2.2, tall * 0.6), p(w - 2.2, tall * 0.82), p(2.2, tall * 0.82)]), 0, 0.9); this.mark.ink(this.t(color), 1, stroke(p(3.8, tall * 0.73), p(w - 3.8, tall * 0.73)) + stroke(p(3.8, tall * 0.68), p(w - 4.8, tall * 0.68))); } else if (k < 0.84) this.mark.ink(ink, 1.3, stroke(p(w / 2, tall * 0.34), p(w / 2, tall * 0.74)) + across(tall * 0.9) + across(tall * 0.12), 0.85); else this.mark.ink(ink, 2, [0.3, 0.5, 0.7].map((v) => stroke(p(w / 2, tall * v), p(w / 2 + 0.1, tall * v))).join(''), 0.9);
    return this;
  }
  /** Books lying on each other, the widest at the bottom. */
  pile(x: number, y: number, w: number, thick: number[], colors: string[] = []): this {
    let v = y;
    thick.forEach((h, i) => { const e = w * (1 - i * 0.07) * this.r.in(0.92, 1), u = x + this.r.off(w * 0.05) + (w - e) / 2, f = colors[i] ?? this.tone(), left = i % 2 === 0; this.mark.cut(this.t('#FFFBEF'), block(u + 2, v + 1.4, u + e - 2, v + h - 1.4)); this.mark.ink(this.t('#D9CBA4'), 0.8, stroke([u + 5, v + h * 0.4], [u + e - 5, v + h * 0.4]) + stroke([u + 5, v + h * 0.62], [u + e - 5, v + h * 0.62])); this.mark.cut(this.t(f), `${block(u, v, u + e, v + 1.8)}${block(u, v + h - 1.8, u + e, v + h)}${left ? block(u, v, u + e * 0.34, v + h) : block(u + e * 0.66, v, u + e, v + h)}`); this.mark.ink(this.t('#FBE7BE'), 1.2, left ? stroke([u + e * 0.08, v + h / 2], [u + e * 0.24, v + h / 2]) : stroke([u + e * 0.76, v + h / 2], [u + e * 0.92, v + h / 2]), 0.9); v += h; });
    return this;
  }
  /** Fills a board from x0 to x1. */
  row(x0: number, x1: number, y: number, h: number, gaps = 0.07): this {
    const r = this.r;
    for (let x = x0 + r.in(0, 3), n = 0; x < x1 - 7; n++) {
      const k = r(), left = x1 - x;
      if (k < gaps && n > 1 && left > 40) { const w = r.in(8, 12), t = h * r.in(0.66, 0.8); this.book(x + t * 0.2, y + w * 0.02, w, t, -11); x += w + t * 0.22 + 3; continue; }
      if (k > 1 - gaps && left > 44) { this.pile(x + 1, y, r.in(27, 36), [7, 6, 7, 5.6].slice(0, r() > 0.5 ? 4 : 3)); x += 40; continue; }
      const w = Math.min(left, r.in(7, 15.5)); if (w < 6) break;
      this.book(x, y, w, h * r.in(0.66, 1)); x += w + 0.8;
    }
    return this;
  }
  art(): Art { return [...this.spine.art(), ...this.mark.art()]; }
}

/* ------------------------------------------------------- walls and floor */

/** Floorboards that grow as they come nearer, with their grain, knots and nails. */
export function boards(seed: number, x0: number, x1: number, top: number, low: number, tones: string[], dark: string, light: string, first = 9): Art {
  const r = dice(seed), h = new Heap(), m = new Heap(), out: Art = [fill(block(-2000, low, 2000, top), dark)];
  for (let y = top, d = first, j = 0; y > low; y -= d, d *= 1.27, j++) for (let x = x0 - r.in(0, 120); x < x1;) {
    const w = r.in(110, 230) * (0.75 + j * 0.1), a = y - d; h.cut(r.one(tones), rough(r, x + 0.9, a + 0.8, x + w - 0.9, y - 0.6, 0.35));
    const lw = Math.round((0.9 + j * 0.16) * 10) / 10, n = 2 + Math.floor(r() * 2);
    for (let i = 0; i < n; i++) { const l = r.in(0.16, 0.46) * w, u = r.in(x + 8, x + w - l - 8), v = y - d * r.in(0.24, 0.8); m.ink(i % 2 ? light : dark, lw, `M${at(u, v)}Q${at(u + l / 2, v + r.off(d * 0.16))} ${at(u + l, v + r.off(d * 0.06))}`, i % 2 ? 0.8 : 0.55); }
    if (r() > 0.72 && d > 10) { const u = r.in(x + 20, x + w - 20), v = y - d * 0.5; m.ink(dark, lw, `M${at(u - d * 0.34, v)}a${s1(d * 0.34)} ${s1(d * 0.15)} 0 1 0 ${s1(d * 0.68)} 0a${s1(d * 0.34)} ${s1(d * 0.15)} 0 1 0 ${s1(-d * 0.68)} 0M${at(u - d * 0.8, v)}Q${at(u, v + d * 0.52)} ${at(u + d * 0.8, v)}Q${at(u, v - d * 0.52)} ${at(u - d * 0.8, v)}`, 0.6); }
    m.ink(dark, lw + 0.7, [x + 4 + j, x + w - 4 - j].map((u) => stroke([u, y - d * 0.3], [u + 0.1, y - d * 0.3]) + stroke([u, y - d * 0.72], [u + 0.1, y - d * 0.72])).join(''), 0.8);
    x += w;
  }
  return [...out, ...h.art(), ...m.art()];
}

/** Painted boards along the foot of a wall, with a rail on top and a skirting below. */
export function panelling(seed: number, y0: number, y1: number, x0: number, x1: number, tones: string[], dark: string, rail: string, lit: string): Art {
  const r = dice(seed), h = new Heap(), m = new Heap(), w = 27;
  h.cut(dark, block(-2000, y0, 2000, y1)); steps(Math.floor(x0 / w) * w, x1, w).forEach((x) => { h.cut(r.one(tones), block(x + 0.9, y0, x + w - 0.9, y1)); m.ink(lit, 1.2, stroke([x + 2.6, y0 + 16], [x + 2.6, y1 - 4]), 0.55); if (r() > 0.5) m.ink(dark, 1.3, `M${at(x + r.in(8, 20), y0 + r.in(22, 30))}q${s1(r.off(2))} ${s1(-r.in(10, 18))} ${s1(r.off(1.4))} ${s1(-r.in(20, 40))}`, 0.5); });
  return [...h.art(), ...m.art(), fill(block(-2000, y1 - 3, 2000, y1), dark, 0.8), fill(block(-2000, y1, 2000, y1 + 9), rail), fill(block(-2000, y1 + 6.4, 2000, y1 + 9), lit), fill(block(-2000, y0, 2000, y0 + 13), rail), fill(block(-2000, y0 + 10.6, 2000, y0 + 13), lit), line(dashes(r, 26, x0, x1, y0 + 4, y0 + 7, [14, 46]), dark, 1.1, { o: 0.45 })];
}

/** Wallpaper: sprigs, little open books and paws in turn, never louder than a whisper. */
export function wallpaper(x0: number, x1: number, y0: number, y1: number, color: string, o = 1, gap: [number, number] = [84, 74]): Art {
  const thick = new Heap();
  steps(y0, y1, gap[1]).forEach((y, j) => steps(Math.floor(x0 / gap[0]) * gap[0] + (j % 2) * gap[0] * 0.5, x1, gap[0]).forEach((x, i) => {
    const kind = (i * 2 + j) % 4;
    if (kind === 1) { thick.cut(color, `M${at(x - 0.9, y - 2)}q-6 -3.4 -12.4 -2.2l0 -11.2q6.4 -1.2 12.4 2.2ZM${at(x + 0.9, y - 2)}q6 -3.4 12.4 -2.2l0 -11.2q-6.4 -1.2 -12.4 2.2Z`, 0, o); } else if (kind === 3) thick.cut(color, `M${at(x, y)}c4.6 0 7.4 4 6.4 6.8c-.8 2.4 -3.8 1.4 -6.4 1.4c-2.6 0 -5.6 1 -6.4 -1.4c-1 -2.8 1.8 -6.8 6.4 -6.8Z${[[-7.2, 2.4], [-2.6, 6], [2.6, 6], [7.2, 2.4]].map(([u, v]) => `M${at(x + u - 2, y + v)}a2 2.7 0 1 0 4 0a2 2.7 0 1 0 -4 0Z`).join('')}`, 0, o);
    else { thick.cut(color, [[0, 0, 13, 6.4, -48], [0, 0, 13, 6.4, 48], [0, 8, 12, 6, -38], [0, 8, 12, 6, 38], [0, 14, 13, 6, 0]].map(([u, v, l, w, g]) => leaf(x + u, y + v, l, w, g)).join(''), 0, o); thick.ink(color, 1.3, stroke([x, y - 9], [x, y + 16]), o); }
  }));
  return thick.art();
}

/* ------------------------------------------------------------ furniture */

/**
 * A bookcase, from the back board to the front edges. `x` holds the left side of every upright, `y` the top of every board
 * that books stand on, and last the top of the case. `skip` leaves a space free for something else.
 */
export function bookcase(seed: number, x: number[], y: number[], t: Tone, o: { skip?: (col: number, row: number) => boolean; foot?: number; full?: number } = {}): Art {
  const x0 = x[0], x1 = x[x.length - 1] + 9, top = y[y.length - 1], low = y[0] - (o.foot ?? 14), wood = t('#B98049'), edge = t(C.woodDark), lit = t('#D3A26A'), books = new Books(seed, t), r = dice(seed + 3);
  const rows = y.slice(0, -1), boards = rows.map((v, i) => block(x0, v - (i ? 9 : o.foot ?? 14), x1, v)).join('');
  x.slice(0, -1).forEach((a, i) => rows.forEach((v, j) => { if (!o.skip?.(i, j)) books.row(a + 10, x[i + 1] - 2, v, (y[j + 1] - v - (j + 2 < y.length ? 9 : 12)) * (o.full ?? 0.92)); }));
  return [
    fill(block(x0, low, x1, top - 2), t('#6E4722')), fill(rows.map((v, j) => block(x0, y[j + 1] - 20, x1, y[j + 1] - 10)).join(''), '#1F1D17', 0.16), ...books.art(),
    fill(`${block(x0 - 5, top - 12, x1 + 5, top)}${boards}${x.map((a) => block(a, low, a + 9, top - 10)).join('')}`, wood), fill(`${block(x0 - 5, top - 12, x1 + 5, top - 9.6)}${rows.map((v, i) => block(x0, v - (i ? 9 : o.foot ?? 14), x1, v - (i ? 7.2 : (o.foot ?? 14) - 2))).join('')}`, edge, 0.7),
    line(`${stroke([x0 - 3, top - 2], [x1 + 3, top - 2])}${rows.slice(1).map((v) => stroke([x0 + 2, v - 1.4], [x1 - 2, v - 1.4])).join('')}${x.map((a) => stroke([a + 1.6, y[0] + 2], [a + 1.6, top - 14])).join('')}`, lit, 1.5),
    line([top - 6, ...rows.slice(1).map((v) => v - 5)].map((v) => dashes(r, Math.round((x1 - x0) / 46), x0 + 8, x1 - 8, v - 1.4, v + 1, [16, 34], 1.4)).join('') + x.map((a) => steps(y[0] + 12, top - 50, 58).map((v) => `M${at(a + 5.4, v + r.off(6))}q${s1(r.off(1.6))} -14 0 -30`).join('')).join(''), edge, 1, { o: 0.45 }),
  ];
}

/** A chair to read in, with buttons in its back, a knitted square over its arm and her cushion. */
export function armchair(x: number, t: Tone = plain): Art {
  const p = (u: number, v: number): Pt => [x + u, v], r = dice(27), [cloth, deep, seat, lit] = ['#E0703A', '#BE5523', '#EA8650', '#F4A473'].map(t), b = new Heap(), m = new Heap(), rug = new Heap();
  b.cut(t(C.woodDark), [[-50, -56], [-30, -33], [32, 35], [50, 56]].map(([a, c]) => shape([p(a - 4, 24), p(a + 4, 24), p(c + 2, 0), p(c - 2.4, 0)])).join(''));
  b.cut(deep, `M${at(...p(-49, 34))}C${at(...p(-61, 92))} ${at(...p(-54, 139))} ${at(...p(-22, 141))}Q${at(...p(0, 146))} ${at(...p(22, 141))}C${at(...p(54, 139))} ${at(...p(61, 92))} ${at(...p(49, 34))}Z`);
  b.cut(cloth, `M${at(...p(-44, 38))}C${at(...p(-53, 92))} ${at(...p(-47, 133))} ${at(...p(-20, 136))}Q${at(...p(0, 140))} ${at(...p(20, 136))}C${at(...p(47, 133))} ${at(...p(53, 92))} ${at(...p(44, 38))}Z`);
  const buttons: [number, number][] = [[-20, 117], [0, 121], [20, 117], [-10, 101], [10, 101], [-21, 84], [0, 84], [21, 84]];
  m.ink(deep, 1.5, [[0, 3], [1, 3], [1, 4], [2, 4], [3, 5], [3, 6], [4, 6], [4, 7]].map(([i, j]) => { const a = buttons[i], c = buttons[j]; return `M${at(...p(...a))}Q${at(...p((a[0] + c[0]) / 2 + (c[0] > a[0] ? -1.6 : 1.6), (a[1] + c[1]) / 2))} ${at(...p(...c))}`; }).join('') + [[-20, 117, -26, 132], [0, 121, 0, 135], [20, 117, 26, 132], [-21, 84, -35, 76], [21, 84, 35, 76]].map(([a, c, d, e]) => stroke(p(a, c), p(d, e))).join(''), 0.75);
  m.ink(deep, 5, buttons.map(([u, v]) => stroke(p(u, v), p(u + 0.1, v))).join('')); m.ink(lit, 1.8, buttons.map(([u, v]) => stroke(p(u - 0.8, v + 1), p(u - 0.7, v + 1))).join(''));
  m.ink(lit, 1.5, `M${at(...p(-44, 108))}C${at(...p(-43, 127))} ${at(...p(-34, 132))} ${at(...p(-20, 134.4))}Q${at(...p(-8, 136.6))} ${at(...p(4, 137))}`, 0.9); m.ink(lit, 1.4, [[-32, 106], [30, 104], [-36, 92], [34, 92], [-12, 110], [11, 111]].map(([u, v]) => ticks(r, ...p(u, v), 2, 4.4, 4)).join(''), 0.7);
  const arm = (s: 1 | -1) => `M${at(...p(64 * s, 17))}L${at(...p(65 * s, 58))}C${at(...p(66 * s, 80))} ${at(...p(38 * s, 80))} ${at(...p(38 * s, 58))}L${at(...p(37 * s, 17))}Z`;
  m.cut(deep, `M${at(...p(-46, 50))}L${at(...p(46, 50))}L${at(...p(46, 15))}L${at(...p(-46, 15))}Z`); m.cut(seat, `M${at(...p(-43, 61))}Q${at(...p(0, 72))} ${at(...p(43, 61))}Q${at(...p(47, 52))} ${at(...p(43, 44))}Q${at(...p(0, 49))} ${at(...p(-43, 44))}Q${at(...p(-47, 52))} ${at(...p(-43, 61))}Z`);
  const f = new Heap(); f.ink(lit, 1.4, `M${at(...p(-41, 60))}Q${at(...p(0, 70.6))} ${at(...p(41, 60))}`); f.ink(deep, 1.3, `M${at(...p(-41, 46.6))}Q${at(...p(0, 51.4))} ${at(...p(41, 46.6))}`, 0.8); f.cut(cloth, `${block(x - 44, 24, x + 44, 41)}`); f.ink(deep, 1.3, steps(-36, 36, 9).map((u) => stroke(p(u, 25), p(u, 38))).join(''), 0.6); f.cut(cloth, arm(-1) + arm(1)); f.cut(seat, `M${at(...p(-51, 74))}a12 12 0 1 0 0.1 0ZM${at(...p(51, 74))}a12 12 0 1 0 0.1 0Z`);
  f.ink(deep, 1.6, [-51, 51].map((u) => `M${at(...p(u + 9, 62))}C${at(...p(u + 9, 72))} ${at(...p(u - 9, 72))} ${at(...p(u - 8, 61))}C${at(...p(u - 7, 54))} ${at(...p(u + 4, 54))} ${at(...p(u + 4, 61))}Q${at(...p(u + 3, 66))} ${at(...p(u - 2, 64))}`).join('')); f.ink(lit, 1.4, [[-58, 40], [-46, 34], [58, 40], [47, 30], [-52, 24]].map(([u, v]) => ticks(r, ...p(u, v), 2, 5, 4)).join(''), 0.7); f.ink(t(C.brass), 2, steps(-43, 43, 5).map((u) => stroke(p(u, 19), p(u + 0.1, 19))).join(''));
  // A blanket of knitted squares over the far arm.
  const sq = [C.mustard, C.cream, C.slate, C.cream, C.collar, C.mustard, C.slate, C.mustard, C.cream].map(t), q = (u: number, v: number): Pt => p(40 + u * 28 + v * 1.5, 79 - v * 46 + Math.sin(u * 3.1) * 3.4 * (1 - v * 0.4));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const k = sq[j * 3 + i], c = q((i + 0.5) / 3, (j + 0.5) / 3); rug.cut(k, shape([q(i / 3, j / 3), q((i + 1) / 3, j / 3), q((i + 1) / 3, (j + 1) / 3), q(i / 3, (j + 1) / 3)])); rug.ink(t(j * 3 + i === 2 || j * 3 + i === 4 || j * 3 + i === 6 ? C.cream : '#9A4A1B'), 1.4, `${stroke([c[0] - 2.6, c[1]], [c[0] + 2.6, c[1]])}${stroke([c[0], c[1] - 2.6], [c[0], c[1] + 2.6])}`, 0.85); }
  rug.ink(t(C.cream), 1.5, steps(0.04, 1, 0.12).map((u) => { const e = q(u, 1); return stroke(e, [e[0] + r.off(0.8), e[1] - 6]); }).join(''));
  const pad = (k: number): string => `M${at(...p(-13 - 19 * k, 60))}Q${at(...p(-18 - 17 * k, 79))} ${at(...p(-15 - 15 * k, 97))}Q${at(...p(-8, 93 + 2 * k))} ${at(...p(8 + 2 * k, 90 + 4 * k))}Q${at(...p(6 + 3 * k, 74))} ${at(...p(5 + 2 * k, 56))}Q${at(...p(-10, 59 - k))} ${at(...p(-13 - 19 * k, 60))}Z`;
  return [oval(x, -3, 74, 7, C.ink, 0.14), ...b.art(), ...m.art(), fill(pad(1), t('#CC8A10')), fill(pad(0.86), t(C.mustard)), group([fill('M0 6c5 0 8 4 7 7.4c-1 2.6 -4 1.6 -7 1.6c-3 0 -6 1 -7 -1.6c-1 -3.4 2 -7.4 7 -7.4Z', t('#B9790A')), dot(-7.6, 3, 2.3, t('#B9790A')), dot(-2.8, -0.6, 2.5, t('#B9790A')), dot(2.8, -0.6, 2.5, t('#B9790A')), dot(7.6, 3, 2.3, t('#B9790A'))], `translate(${s1(x - 11)} -82) rotate(-6)`), ...f.art(), ...rug.art()];
}

/** A door for a mouse, in the skirting. */
export const mouseDoor = (x: number, y: number, t: Tone, lit: boolean): Art => [
  fill(`M${at(x - 11, y)}L${at(x - 11, y + 13)}A11 11 0 0 1 ${at(x + 11, y + 13)}L${at(x + 11, y)}Z`, t(C.cream)), fill(`M${at(x - 8, y)}L${at(x - 8, y + 13)}A8 8 0 0 1 ${at(x + 8, y + 13)}L${at(x + 8, y)}Z`, t('#9A4A1B')), line(stroke([x - 3, y + 1], [x - 3, y + 19]) + stroke([x + 2.6, y + 1], [x + 2.6, y + 19.4]), t('#7C3B25'), 1), dot(x, -(y + 13.4), 2.6, lit ? C.amber[2] : t('#FDE0A0')), dot(x + 5.2, -(y + 7), 1.2, t(C.brass)), fill(block(x - 13, y - 2.4, x + 13, y + 0.6), t(C.wood)),
];

/** Small books hung over a string, and little lamps between them, from wall to wall. */
export function garland(y: number, sag: number, t: Tone, lit: boolean, span = 660): Art {
  const book = new Heap(), page = new Heap(), bulb = new Heap(), glow = new Heap(), cord: string[] = [], tones = [C.orange, C.cream, C.slate, C.mustard, C.leaf, C.collar].map(t), wire = t('#75858B');
  for (const m of [-span, 0, span]) {
    const on = (u: number, k = sag): Pt => [m + u, y - k * (1 - (u / (span / 2)) ** 2)]; cord.push(`M${at(m - span / 2, y)}Q${at(m, y - sag * 2)} ${at(m + span / 2, y)}M${at(m - span / 2, y)}Q${at(m, y - sag * 3.5)} ${at(m + span / 2, y)}`);
    for (let i = 0; i < 11; i++) { const u = -290 + i * 58, [a, b] = on(u), g = (u / (span / 2)) * 0.22, c = Math.cos(g), s = Math.sin(g), p = (v: number, w: number): Pt => [a + v * c + w * s, b - v * s + w * c], f = tones[i % 6]; book.cut(f, shape([p(0, 1), p(14, -2), p(12, -25), p(0, -21), p(-12, -25), p(-14, -2)])); page.cut(t('#FFFBEF'), shape([p(-11.4, -24.4), p(0, -20), p(11.4, -24.4), p(11.8, -27), p(0, -23), p(-11.8, -27)])); page.cut('#1F1D17', shape([p(0, 1), p(14, -2), p(12, -25), p(0, -21)]), 0, 0.1); page.ink(t(i % 6 === 1 || i % 6 === 3 ? '#B9790A' : C.cream), 1.3, `${stroke(p(-10, -8), p(-4, -7))}${stroke(p(-10, -12), p(-5, -11))}${stroke(p(4, -7), p(10, -8))}`, 0.8); page.ink(wire, 1.2, stroke(p(0, 1), p(0, -20)), 0.6); }
    for (let i = 0; i < 12; i++) { const [a, b] = on(-302 + i * 55, sag * 1.75); bulb.cut(t(C.slate), block(a - 2.2, b - 6, a + 2.2, b + 1)); bulb.cut(lit ? C.amber[2] : t('#FDE9C0'), `M${at(a, b - 4)}c5 2 6.4 7.6 3.6 11.4c-1.8 2.2 -5.4 2.2 -7.2 0c-2.8 -3.8 -1.4 -9.4 3.6 -11.4Z`); bulb.ink('#FFFFFF', 1.2, stroke([a - 1.8, b - 9], [a - 1.9, b - 12]), 0.8); if (lit) { for (const [q, o] of [[24, 0.1], [14, 0.16]]) glow.cut(C.amber[1], `M${at(a - q, b - 9)}a${q} ${q} 0 1 0 ${q * 2} 0a${q} ${q} 0 1 0 ${-q * 2} 0Z`, 0, o); } }
  }
  return [line(cord.join(''), wire, 1.8), ...glow.art(), ...bulb.art(), ...book.art(), ...page.art()];
}

/** What can hang on a wall. Coordinates are those of the frame, from its middle, downwards. */
export const bridgePicture = (t: Tone): Art => [fill('M-40 -50L40 -50L40 50L-40 50Z', t('#F6D9A4')), dot(8, -16, 12, t(C.orange)), fill('M-40 6L-28 6L-28 -12L-20 -20L-12 -12L-12 6L-6 6L-6 -18L8 -18L8 6L16 6L16 -8L24 -17L32 -8L32 6L40 6L40 20L-40 20Z', t('#B9896A')), fill('M-40 10L40 10L40 50L-40 50Z', t('#7E959B')), fill('M-40 2Q0 -16 40 2L40 26L26 26A26 22 0 0 0 -26 26L-40 26Z', t(C.slate)), line('M-34 34L-16 34M-6 30L14 30M2 38L22 38M-22 42L-4 42', t('#DDE6E2'), 1.6), line('M-30 8L-22 5M-8 1L2 0M14 2L24 5', t('#8D9BA1'), 1.4)];
export const portrait = (t: Tone): Art => [fill('M-30 -40L30 -40L30 40L-30 40Z', t(C.mustard)), fill('M-11 30L-11.6 2L-15 -2L-12 -22L-6 -14L6 -14L12 -22L15 -2L11.6 2L12 30Z', t(C.ink)), dot(-5.6, -5, 3.4, t(C.cream)), dot(5.6, -5, 3.4, t(C.cream)), dot(-5, -5, 1.6, t(C.ink)), dot(6, -5, 1.6, t(C.ink)), fill('M-1.8 0L1.8 0L0 2.4Z', t(C.cream)), line('M-9 7L9 7', t(C.collar), 2.6), line('M-3 13L-3 17M2 12L2 16M-1 19L-1 23M5 18L5 22', t(C.cream), 1)];
/** A fish, stitched on cloth in a hoop. */
export const hoop = (x: number, y: number, r: number, t: Tone): Art => [dot(x + 2, -y + 3, r + 2, '#1F1D17', 0.12), dot(x, -y, r, t(C.brass)), dot(x, -y, r - 3.4, t('#8A6A2C')), dot(x, -y, r - 4.6, t('#E8EEEA')), group([fill('M-13 1Q-3 -10 9 -1L16 -7L15 7L9 2Q-3 11 -13 1Z', t(C.orange)), line('M-4 -3Q-2 0 -4 4M1 -3.4Q3 0 1 4.2M10.6 -2L14 -4.4M10.6 2L13.4 4.4', t('#FBD9A8'), 1.2), dot(-8, -0.5, 1.5, t(C.ink)), line('M-10 -12q3 -3 6 0q3 3 6 0M-4 13q3 -3 6 0q3 3 6 0', t('#8FB0B2'), 1.5), line(`M0 ${-r - 1}L0 ${-r - 6}`, t(C.brass), 3)], `translate(${s1(x)} ${s1(-y)})`)];

/* ------------------------------------------------------------- windows */

/** A window with its view, its bars, a sill, and light on the glass. */
export function pane(x: number, y: number, w: number, h: number, look: SetLook, t: Tone = plain, frame: string = C.paper): Art {
  const glass = block(x, y, x + w, y + h), f = t(frame), lit = mix(f, '#FFFFFF', 0.5), dark = mix(f, t('#8C7A52'), 0.34), mid = mix(f, t('#CDB98C'), 0.5), b = new Heap(), m = new Heap();
  b.cut(dark, block(x - 12, y - 11, x + w + 12, y + h + 12)); b.cut(f, block(x - 11, y - 10, x + w + 10, y + h + 11)); b.cut(mid, block(x - 3, y - 3, x + w + 3, y + h + 3));
  m.cut(mid, `${block(x + w / 2 - 3, y, x + w / 2 + 3.6, y + h)}${block(x, y + h * 0.5 - 3.4, x + w, y + h * 0.5 + 2.4)}`); m.cut(f, `${block(x + w / 2 - 3, y, x + w / 2 + 2, y + h)}${block(x, y + h * 0.5 - 2, x + w, y + h * 0.5 + 2.4)}`);
  return [
    ...b.art(), group([...outlook(x, y, w, h, look, t), fill(`${shape([[x + w * 0.08, y + h * 0.54], [x + w * 0.2, y + h * 0.54], [x + w * 0.44, y + h], [x + w * 0.32, y + h]])}${shape([[x + w * 0.25, y + h * 0.54], [x + w * 0.29, y + h * 0.54], [x + w * 0.5, y + h * 0.94], [x + w * 0.49, y + h]])}${shape([[x + w * 0.6, y], [x + w * 0.7, y], [x + w * 0.92, y + h * 0.48], [x + w * 0.82, y + h * 0.48]])}`, '#FFFFFF', look.dusk ? 0.13 : look.night ? 0.07 : 0.2)], undefined, { clip: glass }), ...m.art(),
    line(`${stroke([x - 8, y - 6], [x - 8, y + h + 7])}${stroke([x - 8, y + h + 7.4], [x + w + 6, y + h + 7.4])}`, lit, 1.5), dot(x + w / 2 + 0.4, -(y + h * 0.44), 2.2, t(C.brass)), line(stroke([x + w / 2 + 0.4, y + h * 0.44], [x + w / 2 + 0.4, y + h * 0.4]), t(C.brass), 2.2),
    // The sill, with its shadow on the wall.
    fill(block(x - 16, y - 24, x + w + 18, y - 18), '#1F1D17', 0.1), fill(block(x - 18, y - 19, x + w + 18, y - 8), f), fill(block(x - 18, y - 19, x + w + 18, y - 15.4), mid), line(stroke([x - 15, y - 9.6], [x + w + 15, y - 9.6]), lit, 1.4), ...(look.weather === 'winter' && !look.night ? [fill(smooth([[x - 1, y - 2], [x + 2, y + 5], [x + w * 0.24, y + 8], [x + w * 0.48, y + 4], [x + w * 0.74, y + 8], [x + w - 2, y + 5], [x + w + 1, y - 2]]), t('#FFFFFF'))] : []),
  ];
}

/** Cloth at both sides of a window, tied back, on a rod with rings. */
export function drapes(x: number, y: number, w: number, h: number, cloth: string, fold: string, lit: string, tie: string, wood: string, brass: string): Art {
  const top = y + h + 17, low = y - 26, b = new Heap(), m = new Heap(), mid = low + (top - low) * 0.4;
  for (const s of [-1, 1]) {
    const e = s < 0 ? x - 13 : x + w + 13, p = (u: number, v: number): Pt => [e + u * s, v];
    b.cut(cloth, `M${at(...p(16, top))}L${at(...p(-24, top))}C${at(...p(-22, top - 50))} ${at(...p(-10, mid + 30))} ${at(...p(-1, mid))}C${at(...p(-9, mid - 16))} ${at(...p(-13, low + 24))} ${at(...p(-12, low))}Q${at(...p(-7, low - 3))} ${at(...p(-2, low))}T${at(...p(8, low))}T${at(...p(18, low))}C${at(...p(21, low + 40))} ${at(...p(19, mid - 10))} ${at(...p(17, mid))}C${at(...p(20, mid + 40))} ${at(...p(18, top - 40))} ${at(...p(16, top))}Z`);
    b.cut(fold, `M${at(...p(-24, top))}L${at(...p(-15, top))}C${at(...p(-14, top - 50))} ${at(...p(-4, mid + 30))} ${at(...p(2, mid))}L${at(...p(-1, mid))}C${at(...p(-10, mid + 30))} ${at(...p(-22, top - 50))} ${at(...p(-24, top))}ZM${at(...p(2, mid - 4))}C${at(...p(-3, mid - 30))} ${at(...p(-6, low + 20))} ${at(...p(-5, low))}L${at(...p(-1, low))}C${at(...p(-1, low + 24))} ${at(...p(2, mid - 30))} ${at(...p(4, mid - 4))}ZM${at(...p(12, top))}L${at(...p(16, top))}C${at(...p(18, top - 40))} ${at(...p(20, mid + 40))} ${at(...p(17, mid))}L${at(...p(13, mid))}C${at(...p(15, mid + 40))} ${at(...p(13, top - 40))} ${at(...p(12, top))}Z`);
    m.ink(fold, 1.6, `M${at(...p(-6, top - 3))}C${at(...p(-5, top - 50))} ${at(...p(2, mid + 36))} ${at(...p(5, mid + 8))}M${at(...p(4, top - 3))}C${at(...p(6, top - 50))} ${at(...p(9, mid + 36))} ${at(...p(9, mid + 8))}M${at(...p(8, mid - 10))}C${at(...p(8, mid - 30))} ${at(...p(8, low + 20))} ${at(...p(8, low + 5))}M${at(...p(13, mid - 10))}Q${at(...p(15, mid - 40))} ${at(...p(14, low + 8))}`); m.ink(lit, 1.5, steps(low + 14, mid - 14, 15).map((v, i) => stroke(p(3 + (i % 2) * 8, v), p(3.4 + (i % 2) * 8, v + 5))).join('') + steps(mid + 22, top - 12, 17).map((v, i) => { const q = (v - mid) / (top - mid); return [0, 1].map((n) => stroke(p(6 - q * 16 + n * 10 + (i % 2) * 4, v), p(6.4 - q * 16 + n * 10 + (i % 2) * 4, v + 5))).join(''); }).join(''), 0.75);
    m.ink(tie, 5, `M${at(...p(-2, mid + 1))}Q${at(...p(8, mid - 5))} ${at(...p(19, mid + 3))}`); m.ink(fold, 1.2, `M${at(...p(0, mid + 2.4))}Q${at(...p(8, mid - 2.6))} ${at(...p(17, mid + 4.6))}`, 0.7); m.ink(brass, 2.4, steps(-20, 12, 8).map((u) => `M${at(...p(u - 2.4, top + 3.4))}a2.4 3.4 0 1 0 4.8 0a2.4 3.4 0 1 0 -4.8 0`).join(''));
  }
  return [...b.art(), line(stroke([x - 46, top + 4], [x + w + 46, top + 4]), wood, 5), line(stroke([x - 44, top + 5.4], [x + w + 40, top + 5.4]), mix(wood, '#FFFFFF', 0.3), 1.3), ...m.art(), dot(x - 49, -(top + 4), 5.4, brass), dot(x + w + 49, -(top + 4), 5.4, brass), dot(x - 50.4, -(top + 5.6), 1.6, '#FFFFFF', 0.6), dot(x + w + 47.6, -(top + 5.6), 1.6, '#FFFFFF', 0.6)];
}

/* --------------------------------------------------------- things to have */

/** A rug that somebody braided: coil in coil, each with its own stitches. */
export function braid(seed: number, x: number, y: number, rx: number, ry: number, coils: [color: string, share: number][], fringe?: string): Art {
  const r = dice(seed), out: Art = [], under = new Heap();
  if (fringe) under.ink(fringe, 2.2, Array.from({ length: 84 }, (_, i) => { const q = (i / 84) * Math.PI * 2 + r.off(0.01); return `M${at(x + Math.cos(q) * (rx - 1), y + Math.sin(q) * (ry - 0.6))}l${s1(Math.cos(q) * 10 + r.off(1))} ${s1(-Math.sin(q) * 3.4)}`; }).join(''));
  out.push(oval(x + 3, -y + 4, rx + 5, ry + 3, '#1F1D17', 0.13), ...under.art());
  const all = coils.reduce((n, c) => n + c[1], 0); let k = 1;
  for (const [f, share] of coils) {
    const w = share / all, mid = k - w / 2; out.push(oval(x, -y, rx * k, ry * k, f)); k -= w;
    if (mid < 0.06) continue;
    const n = Math.round(96 * mid + 8), lit = new Heap(), a = mix(f, '#FFFFFF', 0.3), b = mix(f, '#1F1D17', 0.2), dy = ry * w * 0.3, dx = rx * w * 0.3;
    for (let i = 0; i < n; i++) { const q = (i / n) * Math.PI * 2, e = q + 0.5 / n * Math.PI * 1.3, c = Math.cos(q), s = Math.sin(q), c2 = Math.cos(e), s2 = Math.sin(e); lit.ink(i % 2 ? a : b, 1.3, stroke([x + c * (rx * mid - dx), y + s * (ry * mid - dy)], [x + c2 * (rx * mid + dx), y + s2 * (ry * mid + dy)]), 0.75); }
    out.push(...lit.art());
  }
  return out;
}

/** A pot with a painted band, for whatever grows in it. */
export function pot(x: number, y: number, w: number, h: number, f: string, band: string, lit = '#FFFFFF'): Art {
  const k = w / 2, d = mix(f, '#1F1D17', 0.2);
  return [fill(shape([[x - k, y + h], [x + k, y + h], [x + k * 0.72, y], [x - k * 0.72, y]]), f), fill(shape([[x + k * 0.46, y + h], [x + k, y + h], [x + k * 0.72, y], [x + k * 0.34, y]]), d, 0.55), fill(shape([[x - k * 0.94, y + h * 0.66], [x + k * 0.94, y + h * 0.66], [x + k * 0.86, y + h * 0.36], [x - k * 0.86, y + h * 0.36]]), band), line(steps(-0.7, 0.62, 0.33).map((u) => stroke([x + k * u, y + h * 0.42], [x + k * (u + 0.16), y + h * 0.6], [x + k * (u + 0.32), y + h * 0.42])).join(''), f, 1.5), fill(block(x - k - 2.6, y + h - 2, x + k + 2.6, y + h + 6), f), fill(block(x - k - 2.6, y + h - 2, x + k + 2.6, y + h), d, 0.6), line(stroke([x - k, y + h + 4], [x + k * 0.3, y + h + 4]), lit, 1.3, { o: 0.5 })];
}
/** Tall pointed leaves with a pale edge. */
export function blades(seed: number, x: number, y: number, tall: number, t: Tone = plain): Art {
  const r = dice(seed), h = new Heap(), m = new Heap(), [a, b, c] = ['#4F6B40', '#66844F', '#C9C987'].map(t);
  for (const [u, k, g] of [[-9, 0.74, -13], [9, 0.8, 12], [-4, 0.96, -5], [5, 1, 4], [-14, 0.5, -24], [14, 0.54, 24], [0, 0.66, 0]] as const) { const l = tall * k, w = 15 - Math.abs(u) * 0.24, curl = r.off(3); h.cut(c, leaf(x + u, y, l, w, g, curl)); m.cut(u % 2 ? a : b, leaf(x + u, y + 1, l * 0.965, w * 0.7, g, curl)); const q = (g * Math.PI) / 180; m.ink(t('#9DB184'), 1.3, steps(0.14, 0.8, 0.11).map((v) => { const e = w * 0.3 * (1 - Math.abs(v - 0.45)), cx = x + u + Math.sin(q) * l * v + Math.cos(q) * curl * v, cy = y + Math.cos(q) * l * v; return `M${at(cx - e, cy - 1)}Q${at(cx, cy + 2.4)} ${at(cx + e, cy - 1)}`; }).join(''), 0.7); }
  return [...h.art(), ...m.art()];
}
/** Broad leaves on long stalks, each with its veins. */
export function bigLeaves(x: number, y: number, s: number, t: Tone, of: [u: number, v: number, long: number, deg: number, tone: 0 | 1 | 2][]): Art {
  const stalk = new Heap(), h = new Heap(), tones = ['#56743F', '#6C8C50', '#89A668'].map(t);
  for (const [u, v] of of) stalk.ink(t('#4C6738'), Math.round(3 * s * 10) / 10, `M${at(x, y)}Q${at(x + u * 0.2 * s, y + v * 0.7 * s)} ${at(x + u * s, y + v * s)}`);
  for (const [u, v, l, g, f] of of) { const lit = mix(tones[f], t('#E6EBC8'), 0.45), a = (g * Math.PI) / 180, px = x + u * s, py = y + v * s, w = l * 0.58, c = l * 0.08; h.cut(tones[f], leaf(px, py, l * s, w * s, g, c * s)); h.cut(mix(tones[f], t('#2F4526'), 0.24), `M${at(px, py)}Q${at(px + Math.sin(a) * l * 0.5 * s + Math.cos(a) * c * 0.3 * s, py + Math.cos(a) * l * 0.5 * s - Math.sin(a) * c * 0.3 * s)} ${at(px + (Math.sin(a) * l + Math.cos(a) * c) * s, py + (Math.cos(a) * l - Math.sin(a) * c) * s)}C${at(px + (Math.sin(a) * l * 0.66 + Math.cos(a) * (w / 2 + c)) * s, py + (Math.cos(a) * l * 0.66 - Math.sin(a) * (w / 2 + c)) * s)} ${at(px + (Math.sin(a) * l * 0.2 + Math.cos(a) * w * 0.55) * s, py + (Math.cos(a) * l * 0.2 - Math.sin(a) * w * 0.55) * s)} ${at(px, py)}Z`, 0, 0.6); h.ink(lit, Math.round(1.5 * s * 10) / 10, veins(px, py, l * s, w * s, g, c * s, 3)); }
  return [...stalk.art(), ...h.art()];
}
/** Something green that hangs down from where it stands. */
export function trailing(seed: number, x: number, y: number, t: Tone, ends: [u: number, down: number][]): Art {
  const r = dice(seed), h = new Heap(), l = new Heap(), tones = ['#56743F', '#6C8C50', '#89A668'].map(t);
  for (const [u, d] of ends) { const sway = (v: number) => x + u * Math.min(1, v * 2.4) + Math.sin(v * 5 + u) * 4 * v, py = (v: number) => y + 7 * Math.sin(Math.min(1, v * 3) * Math.PI) - d * v * v; h.ink(tones[0], 1.5, smooth(steps(0, 1, 0.125).map((v): Pt => [sway(v), py(v)]), false)); steps(0.12, 1, 7.5 / d).forEach((v, i) => l.cut(tones[Math.floor(r() * 3)], ivy(sway(v) + (i % 2 ? 4.4 : -4.4), py(v), 6.4 * (1.1 - v * 0.4), (i % 2 ? 30 : -30) + r.off(16)), 1)); }
  for (let i = 0; i < 9; i++) l.cut(tones[i % 3], ivy(x + r.off(13), y + r.in(1, 12), r.in(6, 8), r.off(90)), 1);
  return [...h.art(), ...l.art()];
}

/** A cup, with two curls of steam. */
export const mug = (x: number, y: number, s: number, f: string, band: string, steam?: string): Art => [
  line(`M${at(x + 9 * s, y + 15 * s)}q${s1(9 * s)} ${s1(-s)} ${s1(6.4 * s)} ${s1(7 * s)}q${s1(-2 * s)} ${s1(4 * s)} ${s1(-8 * s)} ${s1(3 * s)}`, f, Math.round(3.2 * s * 10) / 10), fill(shape([[x - 11 * s, y + 20 * s], [x + 11 * s, y + 20 * s], [x + 8 * s, y], [x - 8 * s, y]]), f), fill(shape([[x + 4 * s, y + 20 * s], [x + 11 * s, y + 20 * s], [x + 8 * s, y], [x + 3 * s, y]]), '#1F1D17', 0.08), line(stroke([x - 9.4 * s, y + 13 * s], [x + 9.4 * s, y + 13 * s]), band, Math.round(3 * s * 10) / 10), oval(x, -(y + 20 * s), 11 * s, 2.1 * s, mix(f, '#8A5026', 0.7)),
  steam ? line([-3, 4].map((u, i) => `M${at(x + u * s, y + (25 + i * 2) * s)}c${s1(-5 * s)} ${s1(-5 * s)} ${s1(5 * s)} ${s1(-9 * s)} 0 ${s1(-15 * s)}`).join(''), steam, Math.round(2 * s * 10) / 10, { o: 0.7 }) : null,
];

/** Wool in a wicker basket, with two needles. */
export function basket(seed: number, x: number, y: number, s: number, t: Tone = plain): Art {
  const r = dice(seed), w = new Heap(), p = (u: number, v: number): Pt => [x + u * s, y + v * s], q = (v: number) => Math.round(v * s * 10) / 10, out: Art = [line(`${stroke(p(-6, 30), p(-20, 58))}${stroke(p(2, 30), p(20, 60))}`, t(C.brass), q(2.2)), dot(x - 20 * s, -(y + 58 * s), 2.6 * s, t(C.collar)), dot(x + 20 * s, -(y + 60 * s), 2.6 * s, t(C.collar))];
  for (const [u, v, k, f] of [[-14, 30, 12, C.orange], [13, 31, 13, C.cream], [0, 36, 12, '#8FB0B2']] as const) { const d = t(mix(f, '#1F1D17', 0.2)); out.push(dot(x + u * s, -(y + v * s), k * s, t(f)), line([-0.5, 0, 0.5].map((e) => `M${at(...p(u - k * 0.9, v + e * k))}Q${at(...p(u, v + e * k + k * 0.7))} ${at(...p(u + k * 0.84, v + e * k * 0.6))}`).join('') + `M${at(...p(u - k * 0.3, v - k * 0.9))}Q${at(...p(u - k * 0.7, v))} ${at(...p(u + k * 0.2, v + k * 0.94))}`, d, q(1.3))); }
  const wick = t('#D2A05A'), dk = t('#A8743F'), lt = t('#E9C486'); w.cut(wick, shape([p(-30, 27), p(30, 27), p(23, 0), p(-23, 0)])); steps(2.6, 24, 5.4).forEach((v, j) => { const e = 23 + (v / 27) * 7; steps(-e + 2, e - 6, 7.4).forEach((u, i) => w.ink((i + j) % 2 ? dk : lt, q(2.2), stroke(p(u + 0.8, v + 0.6), p(u + 5, v + 2.4)))); }); w.ink(dk, q(5), stroke(p(-29, 27), p(29, 27))); w.ink(lt, q(1.6), dashes(r, 7, x - 28 * s, x + 22 * s, y + 27.4 * s, y + 28.6 * s, [3 * s, 6 * s]));
  return [...out, ...w.art(), line(`M${at(...p(24, 30))}Q${at(...p(38, 24))} ${at(...p(36, 6))}T${at(...p(52, 1))}`, t(C.cream), q(1.8))];
}

/** A table lamp. By night it is lit. */
export function lamp(x: number, y: number, s: number, lit: boolean, t: Tone = plain): Art {
  const p = (u: number, v: number): Pt => [x + u * s, y + v * s], q = (v: number) => Math.round(v * s * 10) / 10, shade = lit ? C.amber[2] : t(C.mustard), low = lit ? C.amber[1] : t('#CC8A10');
  return [
    lit ? group([dot(x, -(y + 62 * s), 120 * s, C.amber[1], 0.1), dot(x, -(y + 62 * s), 84 * s, C.amber[1], 0.13), dot(x, -(y + 62 * s), 52 * s, C.amber[2], 0.2)]) : null,
    fill(`M${at(...p(-17, 0))}Q${at(...p(-15, 9))} ${at(...p(-4, 10))}L${at(...p(-3, 16))}Q${at(...p(-10, 24))} ${at(...p(-3, 32))}L${at(...p(-2.4, 42))}L${at(...p(2.4, 42))}L${at(...p(3, 32))}Q${at(...p(10, 24))} ${at(...p(3, 16))}L${at(...p(4, 10))}Q${at(...p(15, 9))} ${at(...p(17, 0))}Z`, t(C.brass)), line(`M${at(...p(-4, 27))}Q${at(...p(-5.6, 23))} ${at(...p(-2, 18))}M${at(...p(-12, 4))}Q${at(...p(-9, 7))} ${at(...p(-4, 7.6))}`, t('#EBD09A'), q(1.6)),
    fill(shape([p(-15, 78), p(15, 78), p(28, 40), p(-28, 40)]), shade), fill(shape([p(-15, 78), p(15, 78), p(17, 72), p(-17, 72)]), low), fill(shape([p(-26.6, 44), p(26.6, 44), p(28, 40), p(-28, 40)]), low), line([-18, -9, 0, 9, 18].map((u) => stroke(p(u * 0.62, 70), p(u * 1.14, 46))).join(''), low, q(1.4), { o: 0.8 }), line(steps(-25, 25, 5).map((u) => stroke(p(u, 39), p(u, 35.6))).join(''), low, q(1.8)), line(`M${at(...p(9, 40))}Q${at(...p(12, 34))} ${at(...p(9, 27))}`, t(C.brass), q(1.2)), dot(x + 9 * s, -(y + 26 * s), 1.8 * s, t(C.brass)),
  ];
}

/** Two slanted panes of sun on a wall or a floor, with the shade of a bough in them. */
export function sunlight(x: number, y: number, w: number, h: number, lean: number, f: string, shade: string, o = 1): Art {
  const p = (u: number, v: number): Pt => [x + u * w + v * lean, y + v * h], g = new Heap(), s = new Heap(), r = dice(83), panes: [number, number, number, number][] = [[0, 0.46, 0, 0.47], [0.54, 1, 0, 0.47], [0, 0.46, 0.53, 1], [0.54, 1, 0.53, 1]];
  for (const [a, b, c, d] of panes) g.cut(f, shape([p(a, c), p(b, c), p(b, d), p(a, d)]), 0, o);
  for (const [u0, v0, u1, v1] of [[-0.08, 1.02, 0.5, 0.62], [0.02, 0.98, 0.2, 0.44], [0.3, 1.04, 0.86, 0.84]]) {
    s.ink(shade, 2.2, `M${at(...p(u0, v0))}Q${at(...p((u0 + u1) / 2 + 0.04, (v0 + v1) / 2 + 0.07))} ${at(...p(u1, v1))}`, o);
    steps(0.14, 1, 0.1).forEach((k, i) => { const q = p(u0 + (u1 - u0) * k + 0.04 * Math.sin(k * 3), v0 + (v1 - v0) * k + 0.07 * Math.sin(k * 3)), l = w * r.in(0.085, 0.12); s.cut(shade, leaf(...q, l, l * 0.46, (i % 2 ? 78 : 168) + r.off(18)), 0, o); });
  }
  return [group([...g.art(), ...s.art()], undefined, { clip: panes.map(([a, b, c, d]) => shape([p(a, c), p(b, c), p(b, d), p(a, d)])).join('') })];
}

/** A picture in a frame. */
export function framed(x: number, y: number, w: number, h: number, wood: string, mat: string, inside: Art, deg = 0): Art {
  const k = w / 2, e = h / 2;
  return [group([fill(`M${-k - 1} ${-e + 3}L${k + 4} ${-e + 3}L${k + 4} ${e + 4}L${-k - 1} ${e + 4}Z`, '#1F1D17', 0.12), fill(`M${-k - 5} ${-e - 5}L${k + 5} ${-e - 5}L${k + 5} ${e + 5}L${-k - 5} ${e + 5}Z`, wood), line(`M${-k - 3} ${-e - 3}L${k + 3} ${-e - 3}M${-k - 3} ${-e - 3}L${-k - 3} ${e + 3}`, mix(wood, '#FFFFFF', 0.32), 1.3), fill(`M${-k} ${-e}L${k} ${-e}L${k} ${e}L${-k} ${e}Z`, mat), group(inside, undefined, { clip: `M${-k + 5} ${-e + 5}L${k - 5} ${-e + 5}L${k - 5} ${e - 5}L${-k + 5} ${e - 5}Z` })], `translate(${s1(x)} ${s1(-y)}) rotate(${deg})`)];
}
/** Spots, for a plain wall or a stone that looks too even. */
export const specks = (r: Dice, n: number, x0: number, y0: number, x1: number, y1: number, f: string, w = 1.4, o = 1): Art => [line(Array.from({ length: n }, () => { const x = r.in(x0, x1), y = r.in(y0, y1); return stroke([x, y], [x + r.in(0.1, 2.4), y + r.off(0.9)]); }).join(''), f, w, { o })];
export const mossy = (r: Dice, x: number, y: number, w: number, f: string) => blob(r, x, y, w, w * 0.34, 9, 0.24);
export const hatch = ticks;
