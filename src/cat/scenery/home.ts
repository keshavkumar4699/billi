import { C } from '../../theme.ts';
import type { SetLook } from '../sets.ts';
import { dot, fill, group, line, oval, type Art, type Pt } from '../draw.ts';
import { Heap, at, blob, block, dashes, dice, ivy, leaf, mix, rough, s1, shape, smooth, steps, stroke, ticks, veins, type Dice } from './craft.ts';
import { outlook } from './outside.ts';

/** Turns a colour into the one it has in this light: paler behind words, darker at night. */
export type Tone = (c: string) => string;
export const plain: Tone = (c) => c;
export const towards = (to: string, by: number): Tone => (c) => mix(c, to, by);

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

/* ------------------------------------------------------------- windows */

/** A window with its view, its bars, a sill, and light on the glass. */
export function pane(x: number, y: number, w: number, h: number, look: SetLook, t: Tone = plain, frame = C.paper): Art {
  const glass = block(x, y, x + w, y + h), f = t(frame), dark = mix(f, t('#8C7A52'), 0.34), mid = mix(f, t('#CDB98C'), 0.5), b = new Heap(), m = new Heap();
  b.cut(dark, block(x - 12, y - 11, x + w + 12, y + h + 12)); b.cut(f, block(x - 11, y - 10, x + w + 10, y + h + 11)); b.cut(mid, block(x - 3, y - 3, x + w + 3, y + h + 3));
  m.cut(mid, `${block(x + w / 2 - 3, y, x + w / 2 + 3.6, y + h)}${block(x, y + h * 0.5 - 3.4, x + w, y + h * 0.5 + 2.4)}`); m.cut(f, `${block(x + w / 2 - 3, y, x + w / 2 + 2, y + h)}${block(x, y + h * 0.5 - 2, x + w, y + h * 0.5 + 2.4)}`);
  return [
    ...b.art(), group([...outlook(x, y, w, h, look, t), fill(`${shape([[x + w * 0.08, y + h * 0.54], [x + w * 0.2, y + h * 0.54], [x + w * 0.44, y + h], [x + w * 0.32, y + h]])}${shape([[x + w * 0.25, y + h * 0.54], [x + w * 0.29, y + h * 0.54], [x + w * 0.5, y + h * 0.94], [x + w * 0.49, y + h]])}${shape([[x + w * 0.6, y], [x + w * 0.7, y], [x + w * 0.92, y + h * 0.48], [x + w * 0.82, y + h * 0.48]])}`, '#FFFFFF', look.night ? 0.07 : 0.2)], undefined, { clip: glass }), ...m.art(),
    line(`${stroke([x - 8, y - 6], [x - 8, y + h + 7])}${stroke([x - 8, y + h + 7.4], [x + w + 6, y + h + 7.4])}`, '#FFFFFF', 1.5, { o: 0.6 }), dot(x + w / 2 + 0.4, -(y + h * 0.44), 2.2, t(C.brass)), line(stroke([x + w / 2 + 0.4, y + h * 0.44], [x + w / 2 + 0.4, y + h * 0.4]), t(C.brass), 2.2),
    // The sill, with its shadow on the wall.
    fill(block(x - 16, y - 24, x + w + 18, y - 18), '#1F1D17', 0.1), fill(block(x - 18, y - 19, x + w + 18, y - 8), f), fill(block(x - 18, y - 19, x + w + 18, y - 15.4), mid), line(stroke([x - 15, y - 9.6], [x + w + 15, y - 9.6]), '#FFFFFF', 1.4, { o: 0.6 }), ...(look.weather === 'winter' && !look.night ? [fill(smooth([[x - 1, y - 2], [x + 2, y + 5], [x + w * 0.24, y + 8], [x + w * 0.48, y + 4], [x + w * 0.74, y + 8], [x + w - 2, y + 5], [x + w + 1, y - 2]]), t('#FFFFFF'))] : []),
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
