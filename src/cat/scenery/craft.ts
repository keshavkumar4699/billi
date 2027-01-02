import { dot, fill, line, seeded, type Art, type Node, type Pt } from '../draw.ts';

/**
 * Tools for her surroundings. They are cut and drawn the way she is: flat shapes in close tones, edges a hand has cut, and
 * small groups of dashes like the ones on her chest. Here y counts upwards from the floor. Hundreds of stones or leaves are
 * gathered into one shape for each colour, so a rich picture is still quick to draw.
 */
export const s1 = (v: number) => String(Math.round(v * 10) / 10);
/** A point of a path. */
export const at = (x: number, y: number) => `${s1(x)} ${s1(-y)}`;

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** A colour on the way from one to another. */
export const mix = (a: string, b: string, t: number) => { const x = hex(a), y = hex(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`.toUpperCase(); };

/** The same, in a few even steps, so that close tones stay one colour. */
export const step = (a: string, b: string, t: number, of = 6) => mix(a, b, Math.round(Math.max(0, Math.min(1, t)) * of) / of);

/** Every scene has its own dice, so nothing jumps from one picture to the next. */
export type Dice = { (): number; in(a: number, b: number): number; one<T>(of: readonly T[]): T; off(by: number): number };
export function dice(seed: number): Dice {
  const r = seeded(seed) as Dice;
  r.in = (a, b) => a + r() * (b - a);
  r.one = (of) => of[Math.floor(r() * of.length)];
  r.off = (by) => (r() * 2 - 1) * by;
  return r;
}

/** Gathers shapes by colour. What is put on first lies lowest. */
export class Heap {
  kinds = new Map<string, { node: Node & { k: 'p' }; d: string[] }>();
  /** A flat shape. `soft` rounds its corners. */
  cut(color: string, d: string, soft = 0, o?: number): this {
    const key = `f${color}${soft}${o}`, got = this.kinds.get(key) ?? { node: soft ? { k: 'p', d: '', f: color, s: color, w: soft, cap: 'round', o } : { k: 'p', d: '', f: color, o }, d: [] };
    got.d.push(d); this.kinds.set(key, got);
    return this;
  }
  /** A drawn line. */
  ink(color: string, w: number, d: string, o?: number): this {
    const key = `s${color}${w}${o}`, got = this.kinds.get(key) ?? { node: { k: 'p', d: '', s: color, w, cap: 'round', o }, d: [] };
    got.d.push(d); this.kinds.set(key, got);
    return this;
  }
  art(): Art { return [...this.kinds.values()].map(({ node, d }) => ({ ...node, d: d.join('') })); }
}

/** A shape with straight sides. */
export const shape = (pts: Pt[]) => `M${pts.map(([x, y]) => at(x, y)).join('L')}Z`;
export const block = (x0: number, y0: number, x1: number, y1: number) => shape([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
/** A block cut by hand: no corner is quite where a ruler would put it. */
export const rough = (r: Dice, x0: number, y0: number, x1: number, y1: number, by: number) => shape([[x0 + r.off(by), y0 + r.off(by)], [x1 + r.off(by), y0 + r.off(by)], [x1 + r.off(by), y1 + r.off(by)], [x0 + r.off(by), y1 + r.off(by)]]);
export const slab = (x0: number, y0: number, x1: number, y1: number, f: string, o?: number): Node => fill(block(x0, y0, x1, y1), f, o);
/** A smooth outline through points. */
export function smooth(pts: Pt[], shut = true): string {
  const n = pts.length, p = (i: number) => pts[shut ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  let d = `M${at(...pts[0])}`;
  for (let i = 0; i < (shut ? n : n - 1); i++) { const a = p(i - 1), b = p(i), c = p(i + 1), e = p(i + 2); d += `C${at(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6)} ${at(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6)} ${at(...c)}`; }
  return shut ? `${d}Z` : d;
}
export const stroke = (...pts: Pt[]) => `M${pts.map(([x, y]) => at(x, y)).join('L')}`;
/** An uneven round shape: a pebble, a puddle, a patch of moss. */
export const blob = (r: Dice, x: number, y: number, rx: number, ry: number, n = 8, by = 0.16) => smooth(Array.from({ length: n }, (_, i): Pt => { const a = (i / n) * Math.PI * 2, k = 1 + r.off(by); return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]; }));
/** A shape edged with bows, for clouds and the crowns of trees. */
export function bows(r: Dice, x: number, y: number, rx: number, ry: number, n: number, deep = 0.9, flat = -1): string {
  const pts = Array.from({ length: n }, (_, i): Pt => { const a = (i / n) * Math.PI * 2 + r.off(0.5 / n), k = 1 + r.off(0.07); return [x + Math.cos(a) * rx * k, y + Math.max(flat, Math.sin(a)) * ry * k]; });
  return `M${at(...pts[0])}${pts.map((p, i) => { const q = pts[(i + 1) % n], w = Math.hypot(q[0] - p[0], q[1] - p[1]); return `A${s1((w / 2) / deep)} ${s1((w / 2) / deep)} 0 0 0 ${at(...q)}`; }).join('')}Z`;
}

/** A cloud: bows along the top, and nearly flat below. */
export function cloud(r: Dice, x: number, y: number, w: number, h: number, n = 7): string {
  const pts = Array.from({ length: n + 1 }, (_, i): Pt => { const u = (i / n) * 2 - 1 + (i % n ? r.off(0.5 / n) : 0); return [x + u * w, y + h * Math.max(0, 1 - u * u) ** 0.62 * (i % n ? r.in(0.74, 1.12) : 0)]; });
  return `M${at(...pts[0])}${pts.slice(1).map((q, i) => { const p = pts[i], d = s1(Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.56); return `A${d} ${d} 0 0 1 ${at(...q)}`; }).join('')}Q${at(x + w * 1.02, y - h * 0.16)} ${at(x + w * 0.7, y - h * 0.15)}T${at(x, y - h * 0.12)}T${at(x - w * 0.7, y - h * 0.14)}Q${at(x - w * 1.02, y - h * 0.15)} ${at(...pts[0])}Z`;
}

/** A few short dashes side by side, as on her chest. */
export const ticks = (r: Dice, x: number, y: number, n: number, long = 5, wide = 5, lean = 0.12) => Array.from({ length: n }, (_, i) => { const a = x + (i - (n - 1) / 2) * wide + r.off(wide * 0.2), b = y + r.off(long * 0.55), l = long * r.in(0.6, 1.15); return `M${at(a, b)}L${at(a + l * (lean + r.off(0.08)), b + l)}`; }).join('');
/** Dashes that lie down, for water, wood and far ground. */
export const dashes = (r: Dice, n: number, x0: number, x1: number, y0: number, y1: number, long: [number, number], bend = 0) => Array.from({ length: n }, () => { const l = r.in(...long), x = r.in(x0, Math.max(x0, x1 - l)), y = r.in(y0, y1); return bend ? `M${at(x, y)}Q${at(x + l / 2, y + bend)} ${at(x + l, y)}` : `M${at(x, y)}L${at(x + l, y)}`; }).join('');

/** A pointed leaf from its stalk outwards. Angle 0 points up, and grows to the right. */
export function leaf(x: number, y: number, long: number, wide: number, deg: number, curl = 0): string {
  const a = (deg * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a), p = (u: number, v: number) => at(x + u * s + v * c, y + u * c - v * s), w = wide / 2;
  return `M${p(0, 0)}C${p(long * 0.22, -w * 1.2)} ${p(long * 0.7, -w + curl)} ${p(long, curl)}C${p(long * 0.66, w + curl)} ${p(long * 0.2, w * 1.1)} ${p(0, 0)}Z`;
}
/** The line down its middle, and the lines that leave it. */
export function veins(x: number, y: number, long: number, wide: number, deg: number, curl = 0, n = 3): string {
  const a = (deg * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a), p = (u: number, v: number) => at(x + u * s + v * c, y + u * c - v * s), w = wide / 2;
  return `M${p(long * 0.04, 0)}Q${p(long * 0.5, curl * 0.3)} ${p(long * 0.86, curl * 0.86)}${Array.from({ length: n }, (_, i) => { const u = long * (0.24 + (i * 0.5) / n), k = curl * (u / long) ** 1.6; return [-1, 1].map((e) => `M${p(u, k)}L${p(u + long * 0.13, k + e * w * (0.66 - i * 0.1))}`).join(''); }).join('')}`;
}
/** An ivy leaf: five points, hanging. */
export function ivy(x: number, y: number, s: number, deg: number): string {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), k = Math.sin(a);
  return `M${([[0, 0.36], [0.34, 0.62], [0.52, 0.2], [0.98, 0.12], [0.5, -0.3], [0, -1], [-0.5, -0.3], [-0.98, 0.12], [-0.52, 0.2], [-0.34, 0.62]] as Pt[]).map(([u, v]) => at(x + (u * c - v * k) * s, y + (u * k + v * c) * s)).join('L')}Z`;
}
/** A tuft of grass, each blade a thin curved point. */
export const grass = (r: Dice, x: number, y: number, h: number, n = 5, wide = 1) => Array.from({ length: n }, (_, i) => { const u = n > 1 ? i / (n - 1) - 0.5 : 0, t = h * (1 - Math.abs(u) * 0.7) * r.in(0.75, 1.1), b = x + u * n * 2.1 * wide, e = b + u * h * 0.9 + r.off(h * 0.1), w = 1.3 * wide; return `M${at(b - w, y)}Q${at(b - w + (e - b) * 0.2, y + t * 0.6)} ${at(e, y + t)}Q${at(b + w + (e - b) * 0.34, y + t * 0.55)} ${at(b + w, y)}Z`; }).join('');

/** Rows of blocks with every second row moved along. `put` gets each block, and decides what becomes of it. */
export function courses(r: Dice, x0: number, x1: number, rows: number[], wide: [number, number], put: (x0: number, y0: number, x1: number, y1: number, row: number) => void): void {
  for (let i = 0; i + 1 < rows.length; i++) for (let x = x0 - r.in(0, wide[0]); x < x1;) { const w = r.in(...wide); put(x, rows[i], x + w, rows[i + 1], i); x += w; }
}
/** Numbers from a to b in even steps. */
export const steps = (a: number, b: number, by: number) => Array.from({ length: Math.floor((b - a) / by + 1e-6) + 1 }, (_, i) => a + i * by);

/** Light from a lamp, in rings of flat colour. */
export const halo = (x: number, y: number, r: number, f: string, o = 0.16, n = 3): Art => Array.from({ length: n }, (_, i) => dot(x, -y, r * (1 - i / n), f, o));
export const ray = (pts: Pt[], f: string, o: number): Node => fill(shape(pts), f, o);
export const inked = (d: string, f: string, w: number, o?: number): Node => line(d, f, w, { o });
