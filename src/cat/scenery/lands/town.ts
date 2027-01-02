import { C } from '../../../theme.ts';
import { dot, fill, group, line, type Art, type Pt } from '../../draw.ts';
import { Heap, at, blob, block, bows, courses, dashes, dice, grass, halo, leaf, mix, rough, shape, smooth, steps, stroke, ticks, type Dice } from '../craft.ts';
import { Books } from '../home.ts';
import { TILE, bands, clouds, grain, ground, road, round, spot, stack, stars, type Layers } from '../wayside.ts';

/** Lamplight Town, for mysteries: tall houses by a canal at dusk, somebody awake behind a few of the windows. */
const INK = C.ink, LIT = C.amber[1], GLOW = C.amber[2], MOON = '#F5E3BC';

/** A roofline far away. */
function skyline(h: Heap, r: Dice, all: [x: number, w: number, tall: number, top: 'flat' | 'gable' | 'spire' | 'dome' | 'steps'][], y: number, f: string, edge: string, fine: boolean): void {
  for (const [x, w, t, top] of all) {
    const l = x - w / 2, e = x + w / 2, b = y + t;
    h.cut(f, block(l, 20, e, b));
    if (top === 'gable') { h.cut(f, shape([[l - 4, b], [e + 4, b], [x, b + w * 0.5]])); h.cut(edge, shape([[x, b + w * 0.5], [e + 4, b], [e - 3, b], [x - 2, b + w * 0.42]])); }
    if (top === 'spire') { h.cut(f, shape([[l - 3, b], [e + 3, b], [x, b + w * 2.1]])); h.cut(edge, shape([[x, b + w * 2.1], [e + 3, b], [x + w * 0.12, b]])); h.ink(f, 2, stroke([x, b + w * 2], [x, b + w * 2.1 + 12]) + stroke([x - 4, b + w * 2.1 + 6], [x + 4, b + w * 2.1 + 6])); }
    if (top === 'dome') { h.cut(f, `M${at(l - 3, b)}C${at(l, b + w * 0.7)} ${at(e, b + w * 0.7)} ${at(e + 3, b)}Z`); h.ink(f, 3, stroke([x, b + w * 0.5], [x, b + w * 0.5 + 16])); }
    if (top === 'steps') for (let i = 1; i < 4; i++) h.cut(f, block(l + (w * i) / 8, b - 1, e - (w * i) / 8, b + i * 8));
    if (top === 'flat') { h.cut(edge, block(l - 3, b - 1, e + 3, b + 4)); h.cut(f, block(l + w * 0.2, b, l + w * 0.34, b + 22) + block(e - w * 0.3, b, e - w * 0.18, b + 16)); }
    if (fine) h.ink(edge, 1.4, dashes(r, 5, l + 4, e - 4, y + 12, b - 8, [5, 11]));
  }
}

type House = { x: number; w: number; tall: number; wall: string; roof: string; top: 'side' | 'front' | 'steps' | 'bell' | 'attic'; cols: number; rows: number; shop?: 'books' | 'tea'; door?: number; shutters?: string };
/** A house front, from its chimneys to its step. Each layer lies on the one before. Gives back what stands in its shop window. */
function house(L: Heap[], r: Dice, { x, w, tall, wall, roof, top, cols, rows, shop, door, shutters }: House, fine: boolean): Art {
  const goods: Art = [], b = 20, l = x - w / 2, e = x + w / 2, T = b + tall, dark = mix(wall, INK, 0.24), pale = mix(wall, C.pale, 0.3), frame = mix(wall, C.pale, 0.55), tile = mix(roof, INK, 0.24), sun = mix(roof, C.pale, 0.16), base = shop ? 62 : 0;
  const stacks: [number, number][] = top === 'side' || top === 'attic' ? [[l + w * 0.16, w * 0.5 + 8], [e - w * 0.22, w * 0.42 + 8]] : [[e - w * 0.2, w * 0.5]];
  for (const [u, v] of stacks) { L[0].cut(mix(roof, '#8A5A44', 0.34), block(u - 8, T - 6, u + 8, T + v)); if (fine) L[0].cut(tile, block(u + 3, T - 6, u + 8, T + v) + block(u - 10, T + v - 5, u + 10, T + v)); L[0].cut(mix(roof, '#B8744E', 0.5), block(u - 6, T + v, u - 1, T + v + 7) + block(u + 2, T + v, u + 7, T + v + 7)); }
  const pane = (X: number, Y: number, W: number, H: number, on: boolean, arch = false) => {
    const d = (g: number, v = 0) => (arch ? `M${at(X - W / 2 - g, Y - g + v)}L${at(X - W / 2 - g, Y + H - W / 2)}A${W / 2 + g} ${W / 2 + g} 0 0 1 ${at(X + W / 2 + g, Y + H - W / 2)}L${at(X + W / 2 + g, Y - g + v)}Z` : block(X - W / 2 - g, Y - g + v, X + W / 2 + g, Y + H + g));
    L[4].cut(frame, d(2.4)); L[5].cut(on ? LIT : fine ? mix(wall, '#22303A', 0.62) : '#2E3B44', d(0)); if (!fine) return; L[4].cut(pale, block(X - W / 2 - 5, Y - 5.4, X + W / 2 + 5, Y - 2));
    if (on) { L[5].cut(GLOW, block(X - W / 2, Y, X + W / 2, Y + H * 0.42)); if (r() > 0.4) L[6].cut(mix(C.mustard, '#A8641C', 0.35), `M${at(X - W / 2, Y + H)}L${at(X - W / 2 + W * 0.4, Y + H)}Q${at(X - W * 0.24, Y + H * 0.5)} ${at(X - W / 2, Y + H * 0.3)}ZM${at(X + W / 2, Y + H)}L${at(X + W / 2 - W * 0.4, Y + H)}Q${at(X + W * 0.24, Y + H * 0.5)} ${at(X + W / 2, Y + H * 0.3)}Z`); } else L[6].ink(mix(wall, C.pale, 0.28), 1.4, stroke([X - W * 0.3, Y + H * 0.28], [X + W * 0.06, Y + H * 0.66]));
    L[7].ink(frame, 1.5, stroke([X, Y], [X, Y + H]) + stroke([X - W / 2, Y + H * 0.58], [X + W / 2, Y + H * 0.58]));
    if (shutters && !arch) { L[4].cut(shutters, block(X - W / 2 - 10, Y - 1, X - W / 2 - 3.4, Y + H + 1) + block(X + W / 2 + 3.4, Y - 1, X + W / 2 + 10, Y + H + 1)); L[7].ink(mix(shutters, INK, 0.3), 1, steps(3, H - 3, 4).map((v) => stroke([X - W / 2 - 9, Y + v], [X - W / 2 - 4.4, Y + v]) + stroke([X + W / 2 + 4.4, Y + v], [X + W / 2 + 9, Y + v])).join('')); }
  };
  // The roof, in rows of tiles, or the gable that hides it.
  const rise = top === 'attic' ? w * 0.34 : w * 0.4;
  if (top === 'side' || top === 'attic') {
    const cut = top === 'attic' ? 8 : 15; L[1].cut(roof, shape([[l - 7, T - 3], [e + 7, T - 3], [e - cut, T + rise], [l + cut, T + rise]])); if (fine) L[2].cut(tile, shape([[l - 7, T - 3], [e + 7, T - 3], [e + 6, T + 2], [l - 6, T + 2]])); if (fine) L[2].cut(sun, shape([[l + cut, T + rise], [e - cut, T + rise], [e - cut, T + rise - 3.4], [l + cut, T + rise - 3.4]]));
    if (fine) for (let v = T + 8, i = 0; v < T + rise - 5; v += 8, i++) { const k = (v - T) / rise, a = l - 5 + (cut + 5) * k + (i % 2) * 5, z = e + 5 - (cut + 5) * k; L[2].ink(tile, 1.5, steps(a, z - 10, 10).filter(() => r() > 0.16).map((u) => `M${at(u, v)}Q${at(u + 5, v - 4.4)} ${at(u + 10, v)}`).join('')); }
    for (const u of top === 'attic' ? steps(l + w * 0.24, e - w * 0.2, w * 0.27) : [x]) { const y = T + 7; L[3].cut(wall, block(u - 11, y, u + 11, y + 23)); L[3].cut(tile, shape([[u - 15, y + 22], [u + 15, y + 22], [u, y + 35]])); pane(u, y + 4, 11, 15, r() > 0.45); }
  } else {
    L[1].cut(roof, shape([[l + 4, T - 4], [e - 4, T - 4], [x + 6, T + w * 0.6], [x - 6, T + w * 0.6]]));
    if (top === 'front') { L[3].cut(wall, shape([[l, T - 1], [e, T - 1], [x, T + w * 0.56]])); L[6].ink(sun, 5, stroke([l - 7, T - 4], [x, T + w * 0.6]) + stroke([x, T + w * 0.6], [e + 7, T - 4])); L[4].cut(pale, blob(r, x, T + w * 0.2, 9, 9, 10, 0.02)); L[5].cut(LIT, blob(r, x, T + w * 0.2, 6.4, 6.4, 10, 0.02)); L[7].ink(frame, 1.3, stroke([x - 6, T + w * 0.2], [x + 6, T + w * 0.2]) + stroke([x, T + w * 0.2 - 6], [x, T + w * 0.2 + 6])); }
    if (top === 'steps') { for (let i = 0; i < 5; i++) { const a = (w * i) / 11, v = T + i * 12; L[3].cut(wall, block(l + a, v - 1, e - a, v + 12)); L[4].cut(pale, block(l + a - 2, v + 10, l + a + w / 11 + 1, v + 13.6) + block(e - a - w / 11 - 1, v + 10, e - a + 2, v + 13.6)); } L[4].cut(pale, block(x - w * 0.14, T + 58, x + w * 0.14, T + 62)); pane(x, T + 14, 15, 24, true, true); }
    if (top === 'bell') { L[3].cut(wall, `M${at(l, T - 1)}C${at(l + w * 0.06, T + 26)} ${at(x - w * 0.3, T + 18)} ${at(x - w * 0.22, T + 48)}C${at(x - w * 0.16, T + 66)} ${at(x + w * 0.16, T + 66)} ${at(x + w * 0.22, T + 48)}C${at(x + w * 0.3, T + 18)} ${at(e - w * 0.06, T + 26)} ${at(e, T - 1)}Z`); L[4].ink(pale, 4, `M${at(l, T)}C${at(l + w * 0.06, T + 26)} ${at(x - w * 0.3, T + 18)} ${at(x - w * 0.22, T + 48)}C${at(x - w * 0.16, T + 66)} ${at(x + w * 0.16, T + 66)} ${at(x + w * 0.22, T + 48)}C${at(x + w * 0.3, T + 18)} ${at(e - w * 0.06, T + 26)} ${at(e, T)}`); pane(x, T + 12, 15, 25, r() > 0.5, true); }
    if (fine) { L[6].ink(INK, 2.4, stroke([x, T + (top === 'steps' ? 50 : 46)], [x + 13, T + (top === 'steps' ? 50 : 46)]), 0.5); }
  }
  // The wall, with bricks showing here and there, and pale stones at its corners.
  L[3].cut(wall, block(l, 8, e, T)); L[4].cut(pale, block(l - 3, T - 7, e + 3, T - 2));
  if (fine) {
    L[4].cut(dark, block(e - w * 0.07, 8, e, T - 5), 0, 0.5); L[4].cut(dark, block(l - 1, T - 9.4, e + 1, T - 7) + block(l, 8, e, b + 5));
    L[4].cut(pale, steps(b + 12, T - 20, 22).map((v) => block(l, v, l + 6, v + 9) + block(e - 6, v + 11, e, v + 20)).join(''), 0, 0.5);
    L[4].ink(dark, 1.3, Array.from({ length: 9 }, () => { const u = r.in(l + 10, e - 20), v = r.in(b + base + 4, T - 14); return `${stroke([u, v], [u + 8, v])}${stroke([u + 11, v], [u + 17, v])}${stroke([u + 5, v - 4.4], [u + 14, v - 4.4])}`; }).join(''), 0.75);
  }
  const gap = (tall - base - 22) / rows, W = Math.min(17, (w / cols) * 0.42), H = Math.min(28, gap * 0.62), at0 = b + base + 12;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const X = l + ((i + 0.5) * w) / cols, Y = at0 + j * gap; if (!shop && j === 0 && i === door) continue;
    pane(X, Y, W, H, r() > 0.42); if (fine && j === 1 && r() > 0.45) { L[6].cut('#7B4A2C', shape([[X - W / 2 - 5, Y - 2], [X + W / 2 + 5, Y - 2], [X + W / 2 + 3, Y - 9], [X - W / 2 - 3, Y - 9]])); L[6].cut('#6F875C', bows(r, X, Y, W / 2 + 4, 4, 8)); L[7].ink(r() > 0.5 ? C.orange : '#E9CF9C', 3, [-0.6, -0.1, 0.45].map((u) => spot(X + u * W, Y + 2 + r.off(1.6))).join('')); }
  }
  if (door !== undefined && !shop) {
    const X = l + ((door + 0.5) * w) / cols, d = r.one(['#8E3F23', '#3E5A5E', '#A9661F']); L[4].cut(pale, block(X - 13, b - 6, X + 13, b + 49)); L[5].cut(d, block(X - 10, b - 6, X + 10, b + 36)); L[5].cut(LIT, block(X - 10, b + 38.4, X + 10, b + 46)); if (fine) L[6].cut(mix(d, INK, 0.28), block(X - 7, b + 4, X - 1.4, b + 15) + block(X + 1.4, b + 4, X + 7, b + 15) + block(X - 7, b + 19, X - 1.4, b + 32) + block(X + 1.4, b + 19, X + 7, b + 32)); if (fine) L[7].ink(C.brass, 2.4, spot(X + 7.6, b + 17)); L[6].cut('#A9B5B8', block(X - 17, b - 8, X + 17, b + 1) + block(X - 21, b - 14, X + 21, b - 7));
  }
  if (shop) {
    const books = shop === 'books', f = books ? '#8E3F23' : '#3E5A5E', X0 = l + 7, X1 = e - 7, D = e - 23; L[4].cut(f, block(X0, 8, X1, b + 54)); L[4].cut(mix(f, INK, 0.3), block(X0, 8, X1, b + 7)); L[5].cut(GLOW, block(X0 + 6, b + 12, D - 15, b + 40)); L[5].cut(LIT, block(X0 + 6, b + 30, D - 15, b + 40)); L[5].cut(LIT, block(D - 7, b + 16, D + 9, b + 38)); if (fine) { L[6].ink(mix(f, INK, 0.3), 1.8, stroke([D - 10, 12], [D - 10, b + 42]) + stroke([D + 12, 12], [D + 12, b + 42])); L[7].ink(C.brass, 2.4, spot(D + 8, b + 11)); }
    if (books) { const B = new Books(711); B.row(X0 + 9, D - 17, b + 13, 13); goods.push(...(fine ? [...B.spine.art(), ...B.mark.art()] : B.spine.art().slice(0, 4))); if (fine) L[7].ink(f, 1.4, stroke([(X0 + D - 9) / 2, b + 12], [(X0 + D - 9) / 2, b + 40])); } else for (const u of steps(X0 + 16, D - 24, 17)) { L[6].cut(C.slate, `M${at(u - 6, b + 21)}Q${at(u - 5, b + 12.6)} ${at(u, b + 12.6)}T${at(u + 6, b + 21)}Z`); if (fine) { L[6].ink(C.slate, 1.6, `M${at(u + 5, b + 19)}q5 1 0 5`); L[7].ink('#FFF6DC', 1.3, `M${at(u - 2, b + 24)}q-2 -3 0 -5t0 -5M${at(u + 2, b + 25)}q2 -3 0 -5`); } }
    const n = 9, W2 = (w + 4) / n; for (let i = 0; i < n; i++) { const a = l - 2 + i * W2, c = [l + 4 + (i * (w - 8)) / n, l + 4 + ((i + 1) * (w - 8)) / n]; L[7].cut(i % 2 ? '#E9CF9C' : books ? C.mustard : '#7C9A8E', `M${at(c[0], b + 60)}L${at(c[1], b + 60)}L${at(a + W2, b + 44)}A${W2 / 2} ${W2 / 2} 0 0 1 ${at(a, b + 44)}Z`); } L[7].cut(mix(f, INK, 0.3), block(l + 2, b + 59, e - 2, b + 63));
  }
  return goods;
}
/** A cat who lives here, asleep on a roof or a sill. */
const sleeper = (x: number, y: number, s: number) => `M${at(x - 15 * s, y)}C${at(x - 16 * s, y + 9 * s)} ${at(x - 6 * s, y + 13 * s)} ${at(x + 2 * s, y + 11 * s)}L${at(x + 4 * s, y + 18 * s)}L${at(x + 8 * s, y + 14 * s)}L${at(x + 12 * s, y + 14 * s)}L${at(x + 16 * s, y + 18 * s)}L${at(x + 16 * s, y + 7 * s)}Q${at(x + 15 * s, y)} ${at(x + 8 * s, y)}Z`;
/** A street lamp. Its light lies on the air in flat rings. */
function post(h: Heap, x: number, y: number, tall: number): Art {
  const k = '#2B343A', lit = '#46535B', t = y + tall, c = new Heap();
  h.cut(k, `${shape([[x - 11, y - 4], [x + 11, y - 4], [x + 8, y + 5], [x - 8, y + 5]])}${shape([[x - 7, y + 4], [x + 7, y + 4], [x + 3.4, y + 26], [x - 3.4, y + 26]])}${block(x - 5, y + 25, x + 5, y + 29)}${shape([[x - 2.8, y + 28], [x + 2.8, y + 28], [x + 2, t - 6], [x - 2, t - 6]])}${block(x - 5, t - 9, x + 5, t - 5)}${shape([[x - 8, t - 2], [x + 8, t - 2], [x + 5, t - 7], [x - 5, t - 7]])}`); h.ink(k, 3, `${stroke([x - 15, t - 24], [x + 15, t - 24])}M${at(x - 13, t - 24)}q-5 5 0 8M${at(x + 13, t - 24)}q5 5 0 8`); h.ink(lit, 1.5, stroke([x - 1, y + 32], [x - 0.8, t - 12]) + stroke([x - 4.4, y + 6], [x - 2.2, y + 22]));
  c.cut(LIT, shape([[x - 8, t - 2], [x + 8, t - 2], [x + 11, t + 20], [x - 11, t + 20]])); c.cut(GLOW, shape([[x - 4, t + 1], [x + 4, t + 1], [x + 5.4, t + 15], [x - 5.4, t + 15]])); c.ink(k, 1.8, stroke([x, t - 2], [x, t + 20]) + stroke([x - 8.4, t - 2], [x - 11.4, t + 20]) + stroke([x + 8.4, t - 2], [x + 11.4, t + 20])); c.cut(k, `${shape([[x - 15, t + 19], [x + 15, t + 19], [x + 6, t + 30], [x - 6, t + 30]])}${block(x - 3, t + 29, x + 3, t + 34)}`); c.ink(k, 3, stroke([x, t + 33], [x, t + 38]));
  return [...halo(x, t + 9, 62, GLOW, 0.2, 3), ...c.art()];
}

export const town: Layers = {
  still: (fine) => {
    const r = dice(701), h = new Heap(), x = 152, y = 408;
    clouds(h, r, [[-158, 452, 92, 24], [224, 356, 82, 20], [20, 556, 118, 30], [-420, 540, 130, 34], [460, 500, 120, 30], [-380, 380, 90, 22]], ['#5B6B74', '#697A83', '#76878F'], fine);
    return [fill(block(-1100, -60, 1100, 1700), '#5F6F78'), ...bands(r, [330, '#68787F'], [226, '#76858A'], [150, '#8B9593']), ...stars(r, 70, 270, 900, MOON), ...[86, 68, 52].map((k) => dot(x, -y, k, MOON, 0.07)), fill(`M${at(x + 20, y + 32.3)}A38 38 0 1 0 ${at(x + 20, y - 32.3)}A33 33 0 1 1 ${at(x + 20, y + 32.3)}Z`, MOON), ...h.art()];
  },
  far: (fine) => {
    const r = dice(702), a = new Heap(), b = new Heap(), q = new Heap(), F = '#74838A', B = '#63737B';
    skyline(a, r, [[30, 60, 130, 'gable'], [104, 40, 196, 'spire'], [176, 70, 120, 'flat'], [250, 54, 150, 'steps'], [318, 60, 128, 'gable'], [398, 74, 158, 'dome'], [474, 60, 118, 'flat'], [548, 56, 146, 'gable'], [622, 62, 122, 'steps'], [700, 42, 176, 'spire'], [770, 74, 130, 'flat'], [846, 58, 154, 'gable'], [918, 66, 120, 'flat'], [992, 54, 148, 'steps'], [1060, 62, 132, 'gable']], 40, F, '#6B7A82', fine);
    skyline(b, r, [[64, 92, 92, 'gable'], [160, 78, 118, 'steps'], [420, 96, 96, 'flat'], [520, 84, 124, 'gable'], [616, 80, 88, 'flat'], [706, 88, 112, 'steps'], [808, 92, 90, 'gable'], [906, 76, 126, 'flat'], [1000, 90, 98, 'gable'], [1092, 74, 116, 'flat']], 40, B, '#58686F', fine);
    // The clock tower, which knows what time it is for everybody.
    const x = 424, B2 = '#5B6B73'; b.cut(B2, block(x - 31, 20, x + 31, 262) + block(x - 37, 200, x + 37, 206) + block(x - 37, 260, x + 37, 267) + shape([[x - 37, 267], [x + 37, 267], [x + 9, 312], [x - 9, 312]]) + shape([[x - 9, 311], [x + 9, 311], [x, 342]])); b.ink(B2, 2.4, stroke([x, 338], [x, 356])); b.cut('#51616A', block(x + 18, 20, x + 31, 260) + shape([[x + 37, 267], [x + 9, 312], [x, 342], [x + 4, 312], [x + 20, 267]])); b.ink('#51616A', 1.8, [60, 84, 108, 132, 156, 180].map((v) => stroke([x - 22, v], [x - 8, v]) + stroke([x - 2, v + 9], [x + 12, v + 9])).join(''));
    q.cut('#4B5A62', blob(r, x, 234, 23, 23, 14, 0.01)); q.cut(LIT, blob(r, x, 234, 19, 19, 14, 0.01)); q.cut(GLOW, blob(r, x, 234, 13, 13, 12, 0.02)); q.ink('#4B5A62', 2.4, stroke([x, 234], [x, 247]) + stroke([x, 234], [x + 9, 229])); q.ink('#4B5A62', 2, [0, 90, 180, 270].map((g) => { const c = Math.cos((g * Math.PI) / 180), s = Math.sin((g * Math.PI) / 180); return stroke([x + c * 15, 234 + s * 15], [x + c * 17, 234 + s * 17]); }).join(''));
    for (const [u, v] of [[42, 84], [82, 106], [150, 128], [176, 92], [286, 96], [314, 120], [398, 100], [440, 78], [508, 130], [538, 96], [604, 86], [694, 122], [722, 86], [790, 92], [894, 128], [920, 92], [986, 104], [1080, 120], [1104, 84]]) q.cut(LIT, block(u - 4.6, v, u + 4.6, v + 13)); if (fine) q.ink(B, 1.4, [[42, 84], [82, 106], [150, 128], [176, 92], [398, 100], [508, 130], [538, 96], [694, 122], [790, 92], [894, 128], [986, 104], [1080, 120]].map(([u, v]) => stroke([u, v], [u, v + 13]) + stroke([u - 4, v + 7], [u + 4, v + 7])).join(''));
    const smoke = (u: number, v: number): Art => [fill(blob(r, u + 4, v + 12, 9, 6, 8, 0.1), '#8D999B', 0.5), fill(blob(r, u + 15, v + 26, 13, 8, 8, 0.1), '#8D999B', 0.38), fill(blob(r, u + 32, v + 42, 18, 10, 9, 0.1), '#8D999B', 0.26)];
    return [...round(...a.art(), ...b.art(), ...q.art(), ...smoke(440, 158), ...smoke(890, 186), ...smoke(1076, 176)), ground(64, [[3, 6, 0], [5, 3, 1]]).cut('#7F8D92')];
  },
  mid: (fine) => {
    const r = dice(703), L = stack(8), top = new Heap(), yard = ground(24);
    const all: House[] = [
      { x: 72, w: 138, tall: 138, wall: '#4B5A63', roof: '#3A464E', top: 'side', cols: 4, rows: 1, shop: 'books' }, { x: 196, w: 98, tall: 190, wall: '#5C666A', roof: '#39454D', top: 'steps', cols: 3, rows: 4, door: 1 }, { x: 312, w: 124, tall: 148, wall: '#43525B', roof: '#6A4536', top: 'attic', cols: 4, rows: 3, door: 0, shutters: '#5F7F7C' },
      { x: 478, w: 112, tall: 176, wall: '#665C57', roof: '#39454D', top: 'bell', cols: 3, rows: 4, door: 2 }, { x: 604, w: 128, tall: 134, wall: '#495860', roof: '#3A464E', top: 'side', cols: 4, rows: 1, shop: 'tea' }, { x: 722, w: 100, tall: 198, wall: '#53626A', roof: '#333F47', top: 'front', cols: 3, rows: 4, door: 0 },
      { x: 838, w: 120, tall: 150, wall: '#414F58', roof: '#6A4536', top: 'attic', cols: 4, rows: 3, door: 3, shutters: '#8A5A33' }, { x: 1004, w: 108, tall: 184, wall: '#57666D', roof: '#39454D', top: 'bell', cols: 3, rows: 4, door: 1 },
    ];
    const goods = all.flatMap((h) => house(L, r, h, fine));
    // Two lanes between the houses, each with a light at its far end.
    for (const x of [400, 922]) { const w = x === 400 ? 46 : 52; L[0].cut('#33414A', block(x - w / 2 - 4, 8, x + w / 2 + 4, 136)); L[1].cut('#56646B', shape([[x - 9, 8], [x + 9, 8], [x + 9, 84], [x, 96], [x - 9, 84]])); L[2].cut(LIT, block(x - 4, 44, x + 4, 55)); L[3].cut('#4D5B63', `M${at(x - w / 2 - 3, 142)}L${at(x + w / 2 + 3, 142)}L${at(x + w / 2 + 3, 92)}Q${at(x, 142)} ${at(x - w / 2 - 3, 92)}Z`); L[4].ink('#3B4950', 1.3, [0, 1, 2].map((i) => stroke([x - 15 + i * 11, 136], [x - 8 + i * 11, 136])).join('')); }
    top.cut(C.ink, sleeper(330, 199, 0.92) + sleeper(1012, 250, 0.7)); top.ink(C.ink, 3.4, `M${at(317, 201)}Q${at(306, 196)} ${at(309, 187)}`);
    if (fine) { top.cut('#8E3F23', blob(r, 148.5, 118, 11, 11, 12, 0.02)); top.cut('#F3DDB0', blob(r, 148.5, 115.6, 4.4, 3.5, 7, 0.04)); top.ink('#F3DDB0', 3.2, spot(143.6, 120) + spot(147, 122.8) + spot(150.6, 122.8) + spot(153.6, 120)); top.ink('#2B343A', 2, stroke([141, 136], [156, 136]) + stroke([148.5, 129], [148.5, 136])); }
    const g = new Heap(); g.ink('#8E9BA0', 1.6, dashes(r, 30, 0, TILE, 10, 20, [14, 30])); g.cut('#56694F', [248, 372, 424, 660, 778, 896, 946, 1062].map((x) => bows(r, x, 27, r.in(8, 13), r.in(8, 13), 8, 0.9, -0.5)).join(''));
    return [...round(...L.slice(0, 7).flatMap((h) => h.art()), ...goods, ...L[7].art(), ...top.art()), yard.cut('#A4B0B4'), yard.rim('#C0CACB', 3, -1.4), ...round(...g.art())];
  },
  near: (fine) => {
    const r = dice(704), h = new Heap(), q = new Heap(), s = new Heap(), kerb = ground(-1), low = ground(-50, [[4, 2, 0]]), lamps = [176, 548, 918];
    const stones: [number, string][] = [[0.34, '#B9C4C6'], [0.64, '#AEBABD'], [0.86, '#C5CECF'], [1, '#A0ADB1']];
    courses(r, 0, TILE - 12, [-49, -38.6, -29.4, -21, -13.4], fine ? [17, 30] : [26, 44], (a, b, c, d) => { const k = r(); s.cut(stones.find(([u]) => k <= u)![1], rough(r, a + 2.4, b + 2, Math.min(c, TILE) - 2.4, d - 2, 0.9), 2.4); });
    if (fine) s.ink('#D5DCDC', 1.4, Array.from({ length: 46 }, () => { const x = r.in(0, TILE), y = r.in(-44, -16); return stroke([x, y], [x + r.in(4, 9), y + 0.4]); }).join(''));
    // Kerbstones, and the light of each lamp lying on the road.
    courses(r, 0, TILE - 20, [-11, -3], [40, 62], (a, b, c, d) => { s.cut(r() > 0.5 ? '#D3DADA' : '#CAD3D4', block(a + 0.9, b, Math.min(c, TILE) - 0.9, d)); });
    const pools: Art = lamps.flatMap((x) => [fill(smooth([[x - 92, -30], [x - 50, -14], [x + 10, -11], [x + 70, -18], [x + 98, -34], [x + 40, -47], [x - 40, -46]]), GLOW, 0.26), fill(smooth([[x - 56, -30], [x - 20, -18], [x + 30, -20], [x + 54, -32], [x + 14, -41], [x - 30, -40]]), GLOW, 0.3)]);
    // A railing, a letterbox, a bench somebody left a book on, and a box of books to take away.
    const rail = (x0: number, x1: number) => { h.ink('#35424A', 3, stroke([x0, 12], [x1, 12]) + stroke([x0, 46], [x1, 46])); h.ink('#35424A', 2.4, steps(x0 + 4, x1 - 4, 11).map((x) => stroke([x, 4], [x, 54])).join('')); h.cut('#35424A', steps(x0 + 4, x1 - 4, 11).map((x) => shape([[x - 2.8, 53], [x, 62], [x + 2.8, 53]])).join('')); h.cut('#2B343A', [x0, x1].map((x) => `${block(x - 4, 0, x + 4, 60)}${blob(r, x, 64, 5, 5, 8, 0.02)}`).join('')); };
    rail(300, 412); rail(980, 1092);
    q.cut('#9C3F22', `${block(672, 2, 698, 54)}M${at(669, 54)}Q${at(669, 68)} ${at(685, 68)}T${at(701, 54)}Z`); q.cut('#7C2F18', `${block(690, 2, 698, 54)}${block(668, 51, 702, 56)}${block(669, 0, 701, 6)}`); q.cut('#2B343A', block(677, 43, 692, 46.4)); q.cut('#F3DDB0', block(677, 24, 692, 36)); q.ink('#9C3F22', 1.3, stroke([680, 32], [689, 32]) + stroke([680, 28.4], [689, 28.4]));
    q.cut('#4A3A2E', block(768, 0, 774, 30) + block(842, 0, 848, 30) + block(768, 30, 772, 58) + block(844, 30, 848, 58)); q.cut('#9A6B3E', block(760, 27, 856, 32) + block(762, 40, 854, 46) + block(762, 50, 854, 56)); q.cut('#7B5230', block(760, 24.6, 856, 27.6)); q.ink('#C08F5B', 1.3, stroke([768, 44], [806, 44]) + stroke([814, 53.4], [848, 53.4]) + stroke([768, 30.4], [800, 30.4])); q.cut('#FFF6DC', `M${at(800, 33)}Q${at(808, 37.4)} ${at(815, 33.4)}Q${at(823, 37.4)} ${at(831, 33)}L${at(830, 38)}Q${at(822, 42)} ${at(815, 38)}Q${at(808, 42)} ${at(801, 38)}Z`); q.ink('#8E3F23', 2, `M${at(799, 32.4)}Q${at(808, 36)} ${at(815, 32.4)}Q${at(823, 36)} ${at(832, 32.4)}`);
    q.cut('#8A5F38', block(56, 0, 104, 26)); q.cut('#6E4828', block(56, 0, 104, 3.4) + block(56, 12, 104, 14) + block(97, 0, 104, 26)); q.ink('#B98A58', 1.2, stroke([62, 20], [84, 20]) + stroke([66, 7.4], [90, 7.4])); const B = new Books(721); B.row(59, 102, 26, 21, 0.05);
    const pool = r; h.cut('#6F8060', [[292, 2], [422, 2], [664, 2], [752, 1], [866, 2], [974, 2]].map(([x, y]) => grass(pool, x, y, 15, 5, 0.9)).join('')); if (fine) h.cut(C.mustard, [[238, -6], [452, -8], [604, -4], [744, -7], [1050, -5]].map(([x, y]) => leaf(x, y, 9, 5, r.in(-90, 90))).join('')); if (fine) h.cut('#C4602C', [[254, -24], [500, -36], [636, -28], [880, -20], [1010, -40], [30, -34]].map(([x, y]) => leaf(x, y, 9, 5, r.in(-90, 90))).join(''));
    const lit = lamps.flatMap((x) => post(h, x, 4, 148)), d = new Heap(); grain(d, r, '#97A5A9', fine ? 40 : 16, -150, -64, 6, 1.8); if (fine) for (let i = 0; i < 20; i++) { const x = ((i + r()) / 20) * TILE, y = r.in(-120, -60), w = r.in(7, 12); d.cut('#B3BEC1', rough(r, x, y, x + w * 1.6, y + w * 0.6, 1), 2.4); }
    return [ground(13).cut('#AFBABD'), road(kerb, low, '#93A1A6'), low.cut('#A9B5B8', -340), ...round(...s.art(), ...pools, ...d.art(), ...h.art(), ...q.art(), ...B.spine.art(), ...B.mark.art(), ...lit)];
  },
  front: (fine) => {
    const r = dice(705), h = new Heap(), k = '#39454D'; for (const x of [60, 250, 440, 810, 1000]) { h.cut(k, `${shape([[x - 9, -112], [x + 9, -112], [x + 6, -62], [x - 6, -62]])}${block(x - 8, -68, x + 8, -63)}${blob(r, x, -56, 8, 8, 9, 0.02)}`); h.ink('#55646C', 1.8, stroke([x - 3, -104], [x - 2, -72])); }
    h.ink(k, 3, [[60, 250], [250, 440], [810, 1000]].map(([a, b]) => `M${at(a, -66)}Q${at((a + b) / 2, -106)} ${at(b, -66)}`).join(''), undefined); if (fine) h.cut('#7C8B90', [[90, -100], [470, -104], [640, -98], [790, -102], [1030, -100]].map(([x, y]) => grass(r, x, y, 24, 7, 1.2)).join(''));
    return round(...h.art());
  },
};
