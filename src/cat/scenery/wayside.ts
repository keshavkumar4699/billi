import { C } from '../../theme.ts';
import { dot, fill, group, line, move, type Art, type Node, type Pt } from '../draw.ts';
import { Heap, at, blob, bows, cloud, dashes, leaf, mix, s1, shape, smooth, steps, stroke, ticks, type Dice } from './craft.ts';

/** What the ten lands of her journey share: ground whose ends meet, clouds, firs, flowers and stones. */

/** A strip of a land repeats every TILE units, so it can slide past for ever. */
export const TILE = 1120;
/** Enough drawn to cover the widest phone at the end of a tile. */
export const SPAN = TILE + 760;
/** One land. It hangs behind her in `still`, and slides past in four strips, each faster than the one behind it. Without `fine`, for small pictures, it leaves out what nobody could see. */
export type Layers = Record<'still' | 'far' | 'mid' | 'near' | 'front', (fine: boolean) => Art>;
/** Dark, middle and light. */
export type Tones = readonly [dark: string, mid: string, light: string];
export type Wave = [times: number, height: number, shift: number];

/** Rolling ground. Its two ends meet. */
export function ground(base: number, waves: Wave[] = []) {
  const y = (x: number) => base + waves.reduce((sum, [k, h, p]) => sum + Math.sin((x * k * Math.PI * 2) / TILE + p) * h, 0), edge = (by = 0) => smooth(steps(-80, SPAN + 80, 40).map((x): Pt => [x, y(x) + by]), false);
  return { y, cut: (f: string, low = -60): Node => fill(`M${at(-80, low)}L${edge().slice(1)}L${at(SPAN + 80, low)}Z`, f), rim: (f: string, w: number, by = 0, o?: number): Node => line(edge(by), f, w, { o }) };
}
/** A band of road between two edges. */
export const road = (top: { y(x: number): number }, low: { y(x: number): number }, f: string): Node => fill(`${smooth(steps(-80, SPAN + 80, 40).map((x): Pt => [x, top.y(x)]), false)}L${smooth(steps(-80, SPAN + 80, 40).reverse().map((x): Pt => [x, low.y(x)]), false).slice(1)}Z`, f);
/** One tile of things, on each of the three tiles a strip can show. */
export const round = (...art: Art): Art => (art.length ? [-1, 0, 1].map((i) => group(art, move(i * TILE, 0))) : []);
/** Heaps that lie one over another, for things made in layers. */
export const stack = (n: number) => { const all = Array.from({ length: n }, () => new Heap()); return Object.assign(all, { art: (): Art => all.flatMap((h) => h.art()) }); };
/** A point that is only a drop of colour. */
export const spot = (x: number, y: number) => stroke([x, y], [x + 0.1, y]);
/** A sky in flat bands that grow lighter towards the land. It reaches past both sides of a tablet. */
export const bands = (r: Dice, ...all: [y: number, f: string][]): Art => all.map(([y, f], i) => fill(`M${at(-1100, -60)}L${smooth(steps(-1100, 1100, 220).map((x): Pt => [x, y + r.off(9 + i * 2)]), false).slice(1)}L${at(1100, -60)}Z`, f));

/** Clouds with a lit top and a few drawn lines. */
export function clouds(h: Heap, r: Dice, all: [x: number, y: number, wide: number, high: number][], [shade, mid, lit]: Tones, fine = true): void {
  for (const [x, y, w, t] of all) { h.cut(mid, cloud(r, x, y, w, t, 8)); h.cut(lit, cloud(r, x - w * 0.16, y + t * 0.24, w * 0.6, t * 0.56, 6)); if (fine) h.ink(shade, 2, dashes(r, 4, x - w * 0.66, x + w * 0.7, y + t * 0.03, y + t * 0.28, [w * 0.14, w * 0.34], 1.4)); }
}
export const bird = (x: number, y: number, s: number) => `M${at(x - 9 * s, y + 4 * s)}Q${at(x - 4 * s, y + 8 * s)} ${at(x, y)}Q${at(x + 4 * s, y + 8 * s)} ${at(x + 9 * s, y + 4 * s)}`;
/** Stars, and a few of them with four points. */
export function stars(r: Dice, n: number, y0: number, y1: number, f: string, wide = 900): Art {
  const some = (k: number) => Array.from({ length: k }, () => spot(r.in(-wide / 2, wide / 2), r.in(y0, y1))).join('');
  return [line(some(Math.round(n * 0.5)), f, 2, { o: 0.55 }), line(some(Math.round(n * 0.38)), f, 2.8, { o: 0.85 }), fill(Array.from({ length: Math.round(n * 0.12) }, () => { const x = r.in(-wide / 2, wide / 2), y = r.in(y0, y1), a = r.in(4.5, 7), b = a * 0.24; return shape([[x, y + a], [x + b, y + b], [x + a, y], [x + b, y - b], [x, y - a], [x - b, y - b], [x - a, y], [x - b, y + b]]); }).join(''), f)];
}

/** A fir in tiers of boughs, lit from the left. Put trees that overlap into heaps of their own. */
export function fir(h: Heap, r: Dice, x: number, y: number, tall: number, [dark, mid, light]: Tones, bark: string, fine = true): void {
  const n = 5, tier = Array.from({ length: n }, (_, i) => ({ b: tall * (0.11 + i * 0.16), e: tall * (0.27 - i * 0.043), t: tall * Math.min(1, 0.11 + i * 0.16 + 0.36 - i * 0.01) })), P = (u: number, v: number): Pt => [x + u, y + v];
  h.cut(bark, shape([P(-tall * 0.026, -3), P(tall * 0.026, -3), P(tall * 0.02, tall * 0.2), P(-tall * 0.02, tall * 0.2)]));
  tier.forEach(({ b, e, t }, i) => {
    const k = 6 - (i >> 1), hem = Array.from({ length: k }, (_, j): [Pt, Pt] => [[e * (1 - (2 * (j + 0.45)) / k), b - tall * r.in(0.022, 0.04)], [e * (1 - (2 * (j + 1)) / k), b + (j === k - 1 ? 0 : tall * 0.012)]]);
    h.cut(mid, `M${at(...P(-e, b))}Q${at(...P(-e * 0.3, b + (t - b) * 0.3))} ${at(...P(0, t))}Q${at(...P(e * 0.3, b + (t - b) * 0.3))} ${at(...P(e, b))}L${hem.map(([a, c]) => `${at(...P(...a))}L${at(...P(...c))}`).join('L')}Z`);
    h.cut(dark, `M${at(...P(0, t))}Q${at(...P(e * 0.3, b + (t - b) * 0.3))} ${at(...P(e, b))}L${at(...P(...hem[0][0]))}L${at(...P(...hem[0][1]))}L${at(...P(e * 0.34, b + tall * 0.03))}Q${at(...P(e * 0.1, b + (t - b) * 0.4))} ${at(...P(0, t))}Z`);
    if (i) { const low = tier[i - 1], w = low.e * (1 - (b - tall * 0.03 - low.b) / (low.t - low.b)) ** 1.5 * 0.86; h.cut(dark, shape([P(-w, b - tall * 0.03), P(-w * 0.4, b - tall * 0.018), P(w * 0.4, b - tall * 0.018), P(w, b - tall * 0.03), P(w * 0.3, b - tall * 0.064), P(-w * 0.3, b - tall * 0.064)])); }
    if (fine) h.ink(light, Math.max(1.2, tall * 0.011), [0.3, 0.52, 0.72].map((u) => { const a = -e * u, c = b + (t - b) * 0.34 * (1 - u) + tall * 0.006; return stroke(P(a, c + tall * 0.02), P(a - e * 0.12, c - tall * 0.006)); }).join(''));
  });
}
/** The crown of a tree far away, or a bush: bows in three tones. */
export function bush(h: Heap, r: Dice, x: number, y: number, rx: number, ry: number, [dark, mid, light]: Tones, fine = true): void {
  h.cut(dark, bows(r, x, y + ry * 0.7, rx, ry, 10, 0.9, -0.7)); h.cut(mid, bows(r, x - rx * 0.12, y + ry * 0.92, rx * 0.82, ry * 0.78, 9, 0.9, -0.8)); h.cut(light, bows(r, x - rx * 0.3, y + ry * 1.18, rx * 0.44, ry * 0.4, 7));
  if (fine) { h.cut(light, Array.from({ length: 7 }, () => drop(x + r.off(rx * 0.7), y + ry * r.in(0.5, 1.4), 7.4, 4.6, r.in(-70, 70))).join('')); h.cut(mix(dark, mid, 0.4), Array.from({ length: 6 }, () => drop(x + r.in(-0.3, 0.7) * rx, y + ry * r.in(0.3, 1.1), 7.4, 4.6, r.in(-70, 70))).join('')); }
}

/** A small leaf, a grain or a petal in one curve that comes back to its stalk. Angle 0 points up, and grows to the right. */
export function drop(x: number, y: number, long: number, wide: number, deg: number): string {
  const q = Math.atan((1.3 * wide) / long), k = long / (0.75 * Math.cos(q)), a = (deg * Math.PI) / 180, p = (b: number) => at(x + Math.sin(a + b) * k, y + Math.cos(a + b) * k);
  return `M${at(x, y)}C${p(-q)} ${p(q)} ${at(x, y)}Z`;
}
/** Five petals, each one curve that leaves the middle and comes back. */
export const five = (x: number, y: number, k: number, turn: number) => [0, 72, 144, 216, 288].map((g) => { const p = (d: number) => { const a = ((g + turn + d) * Math.PI) / 180; return at(x + Math.sin(a) * k * 2.17, y + Math.cos(a) * k * 2.17); }; return `M${at(x, y)}C${p(-52)} ${p(52)} ${at(x, y)}Z`; }).join('');

/** A flower on its stalk. */
export function bloom(h: Heap, r: Dice, x: number, y: number, tall: number, f: string, { heart = '#8A5A08', stem = C.leafDark as string, size = 1, kind = 'daisy' as 'daisy' | 'poppy' | 'bell' | 'rose' } = {}): void {
  const lean = r.off(tall * 0.12), X = x + lean, Y = y + tall, k = 7.4 * size;
  h.ink(stem, 2.4 * Math.sqrt(size), `M${at(x, y - 3)}Q${at(x + lean * 0.1, y + tall * 0.5)} ${at(X, Y)}`); h.cut(stem, leaf(x + lean * 0.1, y + tall * 0.24, tall * 0.34 + 5, 7 * size, 52) + leaf(x + lean * 0.16, y + tall * 0.4, tall * 0.26 + 4, 6 * size, -48));
  if (kind === 'poppy') { h.cut(mix(f, '#7C1F12', 0.3), blob(r, X, Y + 1, k * 1.5, k * 1.05, 8, 0.07)); h.cut(f, smooth([[X - k * 1.5, Y + 2], [X - k * 1.1, Y + k * 0.95], [X - k * 0.2, Y + k * 0.66], [X + k * 0.5, Y + k * 1.05], [X + k * 1.4, Y + k * 0.5], [X + k * 1.1, Y - k * 0.3], [X, Y + k * 0.06], [X - k * 1.1, Y - k * 0.3]])); h.cut(heart, blob(r, X, Y + k * 0.18, k * 0.34, k * 0.24, 7, 0.1)); } else if (kind === 'bell') {
    for (const [u, v] of [[0, 0], [k * 0.9, -k * 1.2], [-k * 0.9, -k * 2.1], [k * 0.8, -k * 3]]) h.cut(f, `M${at(X + u - k * 0.5, Y + v - k * 0.5)}Q${at(X + u - k * 0.46, Y + v + k * 0.5)} ${at(X + u, Y + v + k * 0.5)}Q${at(X + u + k * 0.46, Y + v + k * 0.5)} ${at(X + u + k * 0.5, Y + v - k * 0.5)}L${at(X + u + k * 0.2, Y + v - k * 0.34)}L${at(X + u, Y + v - k * 0.58)}L${at(X + u - k * 0.2, Y + v - k * 0.34)}Z`);
  } else if (kind === 'rose') rose(h, r, X, Y, k * 1.15, f); else { h.cut(f, five(X, Y, k * 1.34, r.in(0, 72))); h.cut(heart, blob(r, X, Y, k * 0.42, k * 0.42, 5, 0.05)); }
}
/** A rose from above: petals around a turning line. */
export function rose(h: Heap, r: Dice, x: number, y: number, k: number, f: string): void {
  const big = k > 8, p = (u: number, v: number) => at(x + u * k, y + v * k);
  h.cut(mix(f, '#5B1710', 0.16), five(x, y, k * 1.2, r.in(0, 72))); h.cut(f, blob(r, x, y + k * 0.06, k * 0.84, k * 0.8, big ? 7 : 5, 0.07)); h.ink(mix(f, '#5B1710', 0.36), big ? 1.8 : 1.1, `M${p(0.3, -0.22)}Q${p(0.42, 0.34)} ${p(-0.04, 0.38)}T${p(-0.3, -0.12)}${big ? `M${p(-0.14, 0.02)}Q${p(0, 0.24)} ${p(0.12, 0.06)}T${p(-0.02, -0.2)}` : ''}`);
}
/** An ear of wheat or a blade gone to seed. */
export function ear(h: Heap, r: Dice, x: number, y: number, tall: number, f: string, stem: string): void {
  const lean = r.in(2, tall * 0.2) * (r() > 0.3 ? 1 : -1), a = Math.atan2(lean, tall) * 57.3; h.ink(stem, 1.7, `M${at(x, y - 2)}Q${at(x + lean * 0.15, y + tall * 0.6)} ${at(x + lean, y + tall)}`);
  h.cut(f, [0, 1, 2, 3].flatMap((i) => [-1, 1].map((e) => shape([[x + lean * (1 - i * 0.07), y + tall - i * 5.4 - 1], [x + lean * (1 - i * 0.07) + e * 4.6, y + tall - i * 5.4 + 3.4], [x + lean * (1 - i * 0.07) + e * 3.4, y + tall - i * 5.4 + 9], [x + lean * (1 - i * 0.07), y + tall - i * 5.4 + 5]]))).join('') + leaf(x + lean, y + tall + 2, 10, 4, a));
}

/** A fringe of grass along a line, cut in one piece. */
export function fringe(r: Dice, y: (x: number) => number, h0: number, h1: number, gap: number, low = 9, x0 = 0, x1 = TILE): string {
  let d = `M${at(x0, y(x0) - low)}`;
  for (let x = x0; x < x1 - 0.1; x += gap) d += `L${at(x + gap * 0.5 + r.off(gap * 0.95), y(x) + r.in(h0, h1))}L${at(x + gap, y(x) + r.in(0, h0 * 0.35))}`;
  return `${d}L${at(x1, y(x1) - low)}Z`;
}
/** A birch: a white stem with dark marks, and leaves in three tones. `H` takes five heaps, from back to front. */
export function birch(H: Heap[], r: Dice, x: number, y: number, tall: number, [dark, mid, light]: Tones, fine = true): void {
  const b = r.off(tall * 0.05), P = (u: number, v: number): Pt => [x + u * tall + b * v * v, y + v * tall], w = tall * 0.02;
  H[1].cut('#F8EFD9', `M${at(x - w * 1.3, y - 4)}Q${at(...P(-0.022, 0.5))} ${at(...P(-0.008, 0.98))}L${at(...P(0.008, 0.98))}Q${at(...P(0.022, 0.5))} ${at(x + w * 1.4, y - 4)}Z`); H[1].ink('#F8EFD9', tall * 0.016, `M${at(...P(0, 0.52))}Q${at(...P(0.05, 0.62))} ${at(...P(0.14, 0.78))}M${at(...P(0, 0.62))}Q${at(...P(-0.05, 0.72))} ${at(...P(-0.13, 0.86))}`);
  if (fine) H[2].cut('#D9CBA6', `M${at(x + w * 0.2, y - 4)}Q${at(...P(0.006, 0.5))} ${at(...P(0.002, 0.98))}L${at(...P(0.008, 0.98))}Q${at(...P(0.022, 0.5))} ${at(x + w * 1.4, y - 4)}Z`);
  H[2].ink('#5E574A', Math.max(1.6, tall * 0.011), [0.06, 0.14, 0.2, 0.31, 0.38, 0.49, 0.57, 0.68].map((v, i) => { const [u, k] = P(i % 2 ? 0.004 : -0.018, v); return stroke([u, k], [u + w * r.in(0.6, 1.1), k + r.off(1)]); }).join(''));
  const all: [number, number, number][] = [[0.03, 1, 0.13], [0.17, 0.83, 0.1], [-0.15, 0.91, 0.105], [0.09, 0.93, 0.11], [-0.05, 0.83, 0.1], [0.18, 0.7, 0.07], [-0.19, 0.79, 0.07]];
  all.forEach(([u, v, k], i) => { const [X, Y] = P(u, v), R = k * tall; (i < 5 ? H[0] : H[3]).cut(dark, bows(r, X + R * 0.16, Y - R * 0.12, R, R * 1.08, fine ? 8 : 5)); H[3].cut(mid, bows(r, X - R * 0.1, Y + R * 0.1, R * 0.86, R * 0.9, fine ? 7 : 5)); H[3].cut(light, bows(r, X - R * 0.3, Y + R * 0.38, R * 0.44, R * 0.42, fine ? 6 : 4)); if (fine) { H[4].cut(light, Array.from({ length: 5 }, () => drop(X + r.off(R * 0.8), Y + r.off(R * 0.8), tall * 0.038, tall * 0.026, r.in(-80, 80))).join('')); H[4].cut(dark, Array.from({ length: 4 }, () => drop(X + r.off(R * 0.8), Y + r.in(-0.9, 0.3) * R, tall * 0.038, tall * 0.026, r.in(-80, 80))).join('')); } });
}
/** A page that the wind has taken, with a few lines on it. */
export function leafOfPaper(h: Heap, x: number, y: number, s: number, deg: number): void {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), k = Math.sin(a), p = (u: number, v: number) => at(x + (u * c + v * k) * s, y + (v * c - u * k) * s);
  h.cut('#E4D3A8', `M${p(-8, -10)}Q${p(0, -13)} ${p(9, -9)}L${p(8, -6)}Q${p(0, -10)} ${p(-8, -7)}Z`); h.cut('#FFFBEF', `M${p(-8, -9)}Q${p(0, -12)} ${p(8, -8)}Q${p(10, 2)} ${p(7, 11)}Q${p(0, 7)} ${p(-9, 10)}Q${p(-6, 0)} ${p(-8, -9)}Z`); h.ink('#B8AE97', 1.1 * s, [5.4, 1.8, -1.8, -5.4].map((v, i) => `M${p(-5, v)}Q${p(0, v - 1.8)} ${p(i === 3 ? 1.6 : 5.4, v + 0.4)}`).join(''));
}
/** A butterfly seen from the side. */
export const butterfly = (h: Heap, x: number, y: number, s: number, f: string): void => { h.cut(f, `M${at(x, y)}C${at(x - 9 * s, y + 13 * s)} ${at(x - 15 * s, y + 7 * s)} ${at(x - 9 * s, y + 1 * s)}C${at(x - 13 * s, y - 3 * s)} ${at(x - 5 * s, y - 9 * s)} ${at(x, y)}Z`); h.cut(mix(f, '#FFFFFF', 0.35), `M${at(x, y)}C${at(x - 1 * s, y + 15 * s)} ${at(x + 10 * s, y + 13 * s)} ${at(x + 5 * s, y + 3 * s)}C${at(x + 9 * s, y - 2 * s)} ${at(x + 3 * s, y - 7 * s)} ${at(x, y)}Z`); h.ink('#4A3A2E', 1.5 * s, stroke([x - 1.4 * s, y - 4 * s], [x + 2 * s, y + 5 * s]) + `M${at(x + 2 * s, y + 5 * s)}q${s1(1 * s)} ${s1(-3 * s)} ${s1(3.6 * s)} ${s1(-4 * s)}`); };

/** A bough, a root, an arm of iron: a bent line that grows thin. */
export function bough(a: Pt, b: Pt, c: Pt, w0: number, w1: number): string {
  const n = (p: Pt, q: Pt, w: number): Pt => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(-(q[1] - p[1]) / l) * w, ((q[0] - p[0]) / l) * w]; }, u = n(a, b, w0 / 2), v = n(a, c, (w0 + w1) / 4), w = n(b, c, w1 / 2);
  return `M${at(a[0] + u[0], a[1] + u[1])}Q${at(b[0] + v[0], b[1] + v[1])} ${at(c[0] + w[0], c[1] + w[1])}L${at(c[0] - w[0], c[1] - w[1])}Q${at(b[0] - v[0], b[1] - v[1])} ${at(a[0] - u[0], a[1] - u[1])}Z`;
}
/** A round shape as part of a path. */
export const ring = (x: number, y: number, k: number) => `M${at(x - k, y)}a${s1(k)} ${s1(k)} 0 1 0 ${s1(k * 2)} 0a${s1(k)} ${s1(k)} 0 1 0 ${s1(-k * 2)} 0Z`;
/** Lanterns that stand or hang, with their light in flat rings. All of them together are a few shapes. */
export function lanterns(all: readonly (readonly [x: number, y: number, s: number])[], { lit = C.amber[1] as string, glow = C.amber[2] as string, frame = '#3A3230', rings = 3, far = 34 } = {}): Art {
  const each = (f: (p: (u: number, v: number) => Pt, x: number, y: number, s: number) => string) => all.map(([x, y, s]) => f((u, v) => [x + u * s, y + v * s], x, y, s)).join('');
  return [...Array.from({ length: rings }, (_, i) => fill(each((_p, x, y, s) => ring(x, y + 11 * s, far * s * (1 - i * 0.28))), glow, 0.2)), fill(each((p) => shape([p(-6, 2), p(6, 2), p(7, 19), p(-7, 19)])), lit), fill(each((p) => smooth([p(-2.6, 4), p(-3, 9), p(0, 15), p(3, 9), p(2.6, 4)])), '#FFF3D2'), fill(each((p) => shape([p(-8, -1), p(8, -1), p(7, 3), p(-7, 3)]) + shape([p(-9.4, 18), p(9.4, 18), p(4, 25), p(-4, 25)])), frame), line(each((p) => `${stroke(p(-6.4, 2), p(-7.4, 19))}${stroke(p(6.4, 2), p(7.4, 19))}M${at(...p(-4, 25))}Q${at(...p(0, 35))} ${at(...p(4, 25))}`), frame, 1.5)];
}
/** A thick line edged with bows, in one piece, for all that climbs: over an arch, up a post, along a hedge. */
export function frill(r: Dice, way: Pt[], wide: number, du = 0, dv = 0): string {
  const side = (e: number) => way.map(([x, y], i): Pt => { const a = way[Math.max(0, i - 1)], b = way[Math.min(way.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = e * wide * (1 + r.off(0.13)); return [x - ((b[1] - a[1]) / l) * k + du, y + ((b[0] - a[0]) / l) * k + dv]; }), all = [...side(-1), ...side(1).reverse()];
  return `M${at(...all[0])}${all.map((p, i) => { const q = all[(i + 1) % all.length], d = s1(Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.56); return `A${d} ${d} 0 0 0 ${at(...q)}`; }).join('')}Z`;
}

/** A boulder with a lit top and a shadowed foot. */
export function boulder(h: Heap, r: Dice, x: number, y: number, rx: number, ry: number, [dark, mid, light]: Tones, fine = true): void {
  const p = (pts: number[][]) => smooth(pts.map(([u, v]): Pt => [x + u * rx, y + v * ry]));
  h.cut(mid, p([[-1, -0.05], [-0.92, 0.5], [-0.5, 0.94], [0.1, 1], [0.66, 0.8], [1, 0.3], [0.96, -0.1], [0, -0.16]])); h.cut(dark, p([[0.12, -0.14], [0.34, 0.24], [0.3, 0.6], [0.66, 0.78], [1, 0.3], [0.96, -0.1], [0.5, -0.15]])); h.cut(light, p([[-0.72, 0.44], [-0.44, 0.84], [0.04, 0.92], [0.28, 0.78], [-0.1, 0.66], [-0.46, 0.5]]));
  if (fine) h.ink(dark, 1.6, `${stroke([x - rx * 0.56, y + ry * 0.3], [x - rx * 0.4, y + ry * 0.12])}${stroke([x - rx * 0.3, y + ry * 0.34], [x - rx * 0.16, y + ry * 0.14])}${stroke([x - rx * 0.02, y + ry * 0.4], [x + rx * 0.06, y + ry * 0.24])}`);
}
/** Small stones lying about, lighter on top. */
export function pebbles(h: Heap, r: Dice, n: number, y0: number, y1: number, [dark, , light]: Tones, big = 8, x0 = 0, x1 = TILE): void {
  for (let i = 0; i < n; i++) { const x = x0 + ((i + r.in(0.1, 0.9)) / n) * (x1 - x0), y = r.in(y0, y1), w = r.in(big * 0.4, big); h.cut(dark, blob(r, x, y - w * 0.08, w, w * 0.46, 5, 0.1)); h.cut(light, blob(r, x - w * 0.1, y + w * 0.08, w * 0.72, w * 0.26, 4, 0.1)); }
}
/** Small groups of dashes, as on her chest. They give plain ground a grain. */
export const grain = (h: Heap, r: Dice, f: string, n: number, y0: number, y1: number, long = 6, w = 1.7, o?: number) => h.ink(f, w, Array.from({ length: n }, (_, i) => ticks(r, ((i + r()) / n) * TILE, r.in(y0, y1), 2 + Math.floor(r() * 3), long, long * 0.95)).join(''), o);
/** A moon or a sun with rings of flat light. The rings lie behind, and the disc itself can be found by its size. */
export const disc = (x: number, y: number, rad: number, f: string, ring: string, o = 0.2, n = 3): Art => [...Array.from({ length: n }, (_, i) => dot(x, -y, rad * (2.1 - i * 0.36), ring, o)), dot(x, -y, rad, f)];
