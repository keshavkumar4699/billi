import { C } from '../../../theme.ts';
import { dot, fill, line, type Art, type Pt } from '../../draw.ts';
import { Heap, at, blob, block, bows, dashes, dice, leaf, mix, shape, smooth, steps, stroke, ticks, type Dice } from '../craft.ts';
import { TILE, bands, bird, bloom, bough, bush, butterfly, clouds, disc, drop, frill, fringe, grain, ground, lanterns, pebbles, road, rose, round, spot, stack, type Layers, type Tones } from '../wayside.ts';

/** The Rose Walk, for romance: arches in bloom, two swans, and a letter that was never posted. */
const LEAF: Tones = ['#7F9562', '#9AAE76', '#BBCA93'], VEIN = '#8BA069', WOOD: Tones = ['#DDBD98', '#F0DABB', '#FFF8EC'], BLOSSOM: Tones = ['#E2A48B', '#EFBBA2', '#F9D5BF'], TILES: Tones = ['#A85E4A', '#C77A60', '#DC9878'], ROSES = ['#D4553A', '#F0967C', '#FFEBD6', '#E57A55'] as const;

const heart = (x: number, y: number, s: number) => `M${at(x, y - s)}C${at(x - 1.5 * s, y + 0.05 * s)} ${at(x - 0.85 * s, y + 1.15 * s)} ${at(x, y + 0.42 * s)}C${at(x + 0.85 * s, y + 1.15 * s)} ${at(x + 1.5 * s, y + 0.05 * s)} ${at(x, y - s)}Z`;
/** Leaves and roses along a line: an arch, a post, the top of a hedge. All that is green goes into one heap, and all that blooms into another. */
function climbing(green: Heap, pink: Heap, r: Dice, way: Pt[], wide: number, k: number, fine: boolean, every = 2): void {
  green.cut(LEAF[0], frill(r, way, wide * 1.14, wide * 0.1, -wide * 0.12)); green.cut(LEAF[1], frill(r, way, wide * 0.76, -wide * 0.16, wide * 0.2));
  way.forEach(([x, y], i) => {
    if (fine) { green.cut(i % 2 ? LEAF[2] : VEIN, drop(x + r.off(wide), y + r.off(wide), k * 1.7, k * 1.05, r.in(-90, 90))); green.cut(i % 2 ? VEIN : LEAF[2], drop(x + r.off(wide * 0.9), y + r.off(wide * 0.9), k * 1.5, k * 0.95, r.in(-90, 90))); }
    if (i % every === 0) blooms(pink, r, x + r.off(wide * 0.6), y + r.off(wide * 0.6), r() > 0.4 ? k : k * 0.76, ROSES[Math.floor(r() * 4)], fine);
  });
}
/** A rose, or only its colour where nobody can see more. */
const blooms = (h: Heap, r: Dice, x: number, y: number, k: number, f: string, fine: boolean) => { if (fine) rose(h, r, x, y, k, f); else h.cut(f, blob(r, x, y, k * 1.05, k * 1.05, 5, 0.08)); };
/** White pales with points. `rise` bends the top. */
function pickets(h: Heap, x0: number, x1: number, y: number, tall: number, rise: (u: number) => number = () => 0, fine = true): void {
  h.cut(WOOD[0], block(x0, y + tall * 0.26, x1, y + tall * 0.36) + block(x0, y + tall * 0.66, x1, y + tall * 0.76)); const n = Math.max(2, Math.round((x1 - x0) / 11));
  for (let i = 0; i < n; i++) { const x = x0 + ((i + 0.5) * (x1 - x0)) / n, t = y + tall + rise((i + 0.5) / n); h.cut(WOOD[2], shape([[x - 3.7, y - 3], [x + 3.7, y - 3], [x + 3.7, t - 5], [x, t + 1], [x - 3.7, t - 5]])); if (fine) h.cut(WOOD[1], shape([[x + 1.6, y - 3], [x + 3.7, y - 3], [x + 3.7, t - 5], [x + 1.6, t - 2]])); }
}
/** A swan on the water. Two of them, face to face, draw a heart between them. */
function swan(h: Heap, top: Heap, x: number, y: number, s: number, flip: number, fine: boolean): void {
  const q = (u: number, v: number) => at(x + u * s * flip, y + v * s);
  h.cut('#E9CDB6', `M${q(-26, -1)}Q${q(-2, -9)} ${q(22, -1)}Z`); h.cut('#FFFBF2', `M${q(-28, 14)}C${q(-22, 1)} ${q(-8, -2)} ${q(8, -1)}C${q(19, 0)} ${q(22, 8)} ${q(16, 12)}C${q(6, 19)} ${q(-12, 17)} ${q(-28, 14)}Z`); h.ink('#FFFBF2', 5 * s, `M${q(15, 7)}C${q(27, 15)} ${q(8, 25)} ${q(16, 35)}Q${q(19, 39)} ${q(23, 36)}`);
  top.cut('#E6CDB6', `M${q(-24, 11)}C${q(-14, 3)} ${q(0, 2)} ${q(9, 6)}C${q(-2, 7)} ${q(-12, 10)} ${q(-24, 11)}Z`); top.cut(C.orange, shape([[x + 24 * s * flip, y + 39 * s], [x + 32 * s * flip, y + 33.6 * s], [x + 24 * s * flip, y + 33.6 * s]])); if (fine) { top.ink('#5B4438', 1.7 * s, `M${q(21.6, 37)}l0.1 0`); top.ink('#E6CDB6', 1.2 * s, `M${q(-18, 12.6)}Q${q(-8, 7)} ${q(0, 8)}`); }
}
/** A summer house with a red roof, where the letters are read aloud. */
function gazebo(H: Heap[], green: Heap, pink: Heap, r: Dice, x: number, y: number, s: number, fine: boolean): void {
  const p = (u: number, v: number): Pt => [x + u * s, y + v * s], q = (u: number, v: number) => at(...p(u, v)), bar = (u: number, w: number, v0: number, v1: number) => block(...p(u - w, v0), ...p(u + w, v1));
  H[0].cut('#D8C29A', `M${q(-52, 12)}L${q(52, 12)}L${q(52, 90)}L${q(-52, 90)}Z`, 0, 0.42); H[0].cut(WOOD[0], bar(-28, 2.4, 10, 88) + bar(28, 2.4, 10, 88) + block(...p(-52, 36), ...p(52, 40)));
  H[1].cut(WOOD[1], block(...p(-62, -8), ...p(62, 9))); H[1].cut(WOOD[2], block(...p(-66, 8), ...p(66, 13))); H[1].cut(WOOD[0], block(...p(-20, -8), ...p(20, -3)) + block(...p(-17, 1), ...p(17, 3)));
  for (const u of [-54, -19, 19, 54]) { H[1].cut(WOOD[2], bar(u, 3.6, 12, 90)); H[1].cut(WOOD[1], block(...p(u + 1.2, 12), ...p(u + 3.6, 90))); if (fine) H[1].cut(WOOD[2], `M${q(u - 14, 90)}Q${q(u - 4, 88)} ${q(u - 3, 74)}L${q(u + 3, 74)}Q${q(u + 4, 88)} ${q(u + 14, 90)}Z`); }
  for (const [a, b] of [[-54, -19], [19, 54]]) { H[1].cut(WOOD[2], block(...p(a, 39), ...p(b, 43)) + block(...p(a, 15), ...p(b, 18))); if (fine) H[1].ink(WOOD[2], 1.9 * s, steps(a + 2, b - 9, 9).map((u) => stroke(p(u, 17), p(u + 9, 40)) + stroke(p(u + 9, 17), p(u, 40))).join('')); }
  // The roof, in leaves of red.
  for (let i = 0; i < 6; i++) { const a = -72 + i * 24, b = a + 24, t0 = -11 + i * 3.7, t1 = t0 + 3.7, w = (u: number, t: number) => q(t + (u - t) * 0.44, 110); H[2].cut(i < 2 ? TILES[2] : i < 4 ? TILES[1] : TILES[0], `M${q(a, 89)}Q${w(a, t0)} ${q(t0, 140)}L${q(t1, 140)}Q${w(b, t1)} ${q(b, 89)}Z`); H[2].cut(i % 2 ? WOOD[1] : WOOD[2], `M${q(a, 90)}L${q(b, 90)}A${Math.round(12 * s)} ${Math.round(9 * s)} 0 0 1 ${q(a, 90)}Z`); }
  if (fine) H[3].ink(TILES[0], 1.4 * s, [[-58, 97], [-40, 101], [-46, 108], [-28, 112], [-14, 104], [2, 118], [-18, 122], [16, 100], [30, 104]].map(([u, v]) => `M${q(u, v)}q${Math.round(4 * s)} 3 ${Math.round(8 * s)} 0`).join(''), 0.8); H[3].cut(WOOD[1], bar(0, 9, 139, 151)); H[3].cut(TILES[1], `M${q(-15, 150)}Q${q(-4, 156)} ${q(0, 172)}Q${q(4, 156)} ${q(15, 150)}Z`); H[3].cut(C.mustard, heart(x, y + 176 * s, 5 * s));
  climbing(green, pink, r, [[-55, 20], [-58, 34], [-53, 48], [-57, 62], [-54, 76], [-62, 88], [-50, 96], [-34, 99]].map(([u, v]) => p(u, v)), 8 * s, 5.4 * s, fine, 1);
}

export const roses: Layers = {
  still: (fine) => {
    const r = dice(751), h = new Heap(); clouds(h, r, [[-178, 330, 96, 24], [60, 402, 112, 26], [-60, 486, 104, 28], [220, 470, 90, 24], [-440, 440, 130, 32], [460, 380, 130, 30], [30, 610, 130, 32]], ['#F2BFA2', '#FBDCC6', '#FFF1E2'], fine);
    return [fill(block(-1100, -60, 1100, 1700), '#FBD8BC'), ...bands(r, [350, '#FCDEC4'], [256, '#FDE6CE'], [176, '#FEEEDA']), ...disc(134, 262, 44, '#FFF8E6', '#FFF1D8', 0.5), ...h.art(), line([[-66, 352, 1], [-40, 366, 0.9], [-120, 388, 0.6], [200, 356, 0.6]].map(([x, y, s]) => bird(x, y, s)).join(''), '#B07A62', 2.3)];
  },
  far: (fine) => {
    const r = dice(752), a = ground(126, [[1, 20, 2.3], [3, 9, 1]]), b = ground(78, [[2, 18, -0.22], [5, 3, 0]]), c = new Heap(), w = new Heap(), s = new Heap(), t = new Heap(), H = stack(5);
    c.cut('#D8BE98', [30, 180, 250, 610, 690, 880, 1060].map((x) => bows(r, x, a.y(x) + 2, r.in(12, 22), r.in(9, 15), 8, 0.9, -0.4)).join('')); c.ink('#DCC09B', 2, [[300, 90], [690, 120], [930, 90]].map(([x, l]) => steps(0, 4, 1).map((i) => `M${at(x + i * 15, 96)}Q${at(x + 18 + i * 13, 118)} ${at(x + l * 0.5 + i * 11, a.y(x + l * 0.5 + i * 11) - 4)}`).join('')).join(''));
    // The lake, with the evening in it.
    w.cut('#FBE2CC', dashesOf(r, fine ? 26 : 10)); w.ink('#DDAF95', 1.7, dashes(r, fine ? 22 : 8, 320, 1110, 64, 100, [18, 54], 1.2)); w.cut('#FFF3DF', [412, 428, 420, 436].map((x, i) => blob(r, x, 98 - i * 7, 17 - i * 3, 1.5, 7, 0.1)).join(''));
    swan(s, t, 426, 74, 0.86, 1, fine); swan(s, t, 480, 74, 0.86, -1, fine); swan(s, t, 1010, 76, 0.7, 1, fine); t.ink('#B0A06C', 1.7, [[372, 70], [380, 68], [536, 72], [960, 74], [1068, 70]].flatMap(([x, y]) => [-5, 0, 5].map((u) => `M${at(x + u, y - 6)}Q${at(x + u, y + 10)} ${at(x + u * 1.7, y + 20 + (u ? 0 : 6))}`)).join(''));
    // A house up to its ears in roses.
    const X = 104, Y = b.y(104) - 3, k = (u: number, v: number): Pt => [X + u, Y + v], q = (u: number, v: number) => at(...k(u, v)); H[0].cut('#FBE8CB', block(...k(-34, -4), ...k(34, 30))); H[0].cut('#EBCFA8', block(...k(14, -4), ...k(34, 30))); H[0].cut('#B98462', block(...k(18, 44), ...k(27, 68))); H[1].cut('#C99B68', `M${q(-44, 27)}Q${q(-34, 34)} ${q(-25, 56)}Q${q(0, 62)} ${q(25, 56)}Q${q(34, 34)} ${q(44, 27)}Q${q(0, 33)} ${q(-44, 27)}Z`); H[1].cut('#B48655', `M${q(8, 30)}Q${q(18, 44)} ${q(16, 58.4)}L${q(25, 56)}Q${q(34, 34)} ${q(44, 27)}Z`); if (fine) H[2].ink('#DDB582', 1.4, ticks(r, X - 14, Y + 38, 5, 8, 7) + ticks(r, X - 8, Y + 48, 4, 6, 7)); H[2].cut('#F6D27E', block(...k(-25, 10), ...k(-14, 21)) + block(...k(11, 10), ...k(22, 21))); H[2].cut('#8E5B45', `M${q(-7, -4)}L${q(-7, 14)}Q${q(0, 23)} ${q(7, 14)}L${q(7, -4)}Z`); H[2].ink('#FBE8CB', 1.3, stroke(k(-19.5, 10), k(-19.5, 21)) + stroke(k(-25, 15.5), k(-14, 15.5)) + stroke(k(16.5, 10), k(16.5, 21)) + stroke(k(11, 15.5), k(22, 15.5))); climbing(H[3], H[4], r, [[-34, 2], [-35, 11], [-34, 20], [-24, 27], [-12, 27], [0, 27], [11, 26]].map(([u, v]) => k(u, v)), 4.4, 3, false, 1);
    const smoke = `M${q(21, 70)}C${q(12, 82)} ${q(36, 90)} ${q(24, 104)}C${q(16, 114)} ${q(30, 122)} ${q(40, 118)}C${q(32, 114)} ${q(32, 108)} ${q(36, 100)}C${q(42, 86)} ${q(22, 82)} ${q(25, 70)}Z`;
    for (const [x, tall] of [[186, 74], [202, 92], [218, 66], [640, 80], [658, 98], [676, 72], [842, 84]]) { const y = b.y(x) - 4; H[0].cut('#AFB681', leaf(x, y, tall, tall * 0.3, 0)); H[1].cut('#C4C796', leaf(x - tall * 0.03, y + 6, tall * 0.84, tall * 0.15, -1)); } for (const x of [22, 48, 160, 258, 584, 760, 800, 900]) bush(H[2], r, x, b.y(x) - 5, r.in(12, 18), r.in(10, 16), x % 3 ? ['#B5BA85', '#C5C897', '#D6D6AC'] : ['#E0AE93', '#EBC1A8', '#F6D6C1'], false);
    const g = new Heap(); g.ink('#B4B880', 1.8, dashes(r, fine ? 30 : 10, 0, TILE, 40, 58, [12, 30], 1.6));
    return [a.cut('#E3CBA4'), ...round(...c.art()), fill(block(-80, 30, TILE + 840, 101), '#F2C6AC'), ...round(...w.art(), ...s.art(), ...t.art()), b.cut('#C8CA98'), ...round(fill(smoke, '#FFF1E0', 0.8), ...H.art(), ...g.art())];
  },
  mid: (fine) => {
    const r = dice(753), g = ground(46, [[2, 7, 1], [5, 3, 0]]), T = new Heap(), L = new Heap(), G = stack(4), q = new Heap(), B = new Heap(), P = new Heap(), V = new Heap();
    for (const [x, s] of [[14, 1], [330, 0.94], [566, 1.12], [640, 0.8], [900, 1.06], [1040, 0.84]]) { const y = g.y(x) - 6, c = (u: number, v: number): Pt => [x + u * s, y + v * s]; T.cut('#94684E', bough(c(0, -4), c(-7, 40), c(3, 92), 15 * s, 5 * s) + bough(c(-4, 46), c(-20, 66), c(-34, 90), 7 * s, 2.4 * s) + bough(c(-3, 52), c(14, 70), c(34, 86), 7 * s, 2.4 * s)); for (const [u, v, k] of [[4, 92, 42], [-32, 82, 30], [34, 78, 31], [-8, 116, 32], [22, 112, 28]]) bush(B, r, ...c(u, v - k * 0.62), k * s, k * 0.84 * s, BLOSSOM, false); if (fine) { B.cut('#FCE3D2', Array.from({ length: 12 }, () => drop(...c(r.in(-52, 40), r.in(66, 136)), 7.4, 4.8, r.in(-80, 80))).join('')); B.cut('#E7AF96', Array.from({ length: 14 }, () => drop(...c(r.in(-44, 56), r.in(58, 128)), 7.4, 4.8, r.in(-80, 80))).join('')); } }
    // Hedges, cut once a year and then forgiven.
    const hedge = (x0: number, x1: number, tall: number) => climbing(L, P, r, steps(x0, x1, 15).map((x): Pt => [x, g.y(x) + tall]), 12, 5.6, fine, 2), low = (x0: number, x1: number, tall: number) => L.cut(LEAF[0], block(x0 - 10, g.y((x0 + x1) / 2) - 12, x1 + 10, g.y((x0 + x1) / 2) + tall + 2));
    for (const [a, b, t] of [[232, 300, 28], [366, 540, 30], [690, 770, 28], [946, 1010, 30]]) { low(a, b, t); hedge(a, b, t); if (fine) { L.cut(LEAF[1], Array.from({ length: Math.round((b - a) / 8) }, () => drop(r.in(a, b), r.in(40, 64), 9, 5.4, r.in(-70, 70))).join('')); } }
    gazebo(G, V, P, r, 128, g.y(128) - 1, 1.06, fine);
    // A fountain, and a bush that somebody cut with love.
    { const X = 838, Y = g.y(838) - 3, p = (u: number, v: number) => at(X + u, Y + v), a = '#E9D5B8', b = '#FBEBD3', d = '#CDB391'; q.cut(a, `M${p(-46, 12)}L${p(46, 12)}L${p(40, -6)}L${p(-40, -6)}Z`); q.cut(d, `M${p(16, 12)}L${p(46, 12)}L${p(40, -6)}L${p(20, -6)}Z`); q.cut(b, block(X - 50, Y + 11, X + 50, Y + 17)); q.cut(a, block(X - 6, Y + 17, X + 6, Y + 52) + `M${p(-26, 52)}L${p(26, 52)}L${p(12, 42)}L${p(-12, 42)}Z`); q.cut(b, block(X - 29, Y + 51, X + 29, Y + 55)); q.cut(a, block(X - 3.6, Y + 55, X + 3.6, Y + 70) + blob(r, X, Y + 74, 7, 6, 8, 0.02)); q.ink('#FFFDF6', 2.2, [-1, 1].map((e) => `M${p(0, 82)}Q${p(e * 20, 92)} ${p(e * 24, 57)}M${p(0, 80)}Q${p(e * 12, 86)} ${p(e * 14, 57)}M${p(e * 26, 51)}Q${p(e * 40, 50)} ${p(e * 42, 19)}`).join(''), 0.9); }
    { const X = 1092, Y = g.y(1092) - 2; q.cut('#A9785A', shape([[X - 14, Y + 20], [X + 14, Y + 20], [X + 10, Y - 4], [X - 10, Y - 4]])); q.cut('#8A5A42', block(X - 2.4, Y + 20, X + 2.4, Y + 40)); q.cut(LEAF[0], heart(X, Y + 64, 30)); q.cut(LEAF[1], heart(X - 2, Y + 67, 24)); if (fine) { q.cut(LEAF[2], Array.from({ length: 9 }, () => drop(X + r.off(20), Y + r.in(52, 84), 8, 5, r.in(-70, 70))).join('')); for (const [u, v] of [[-16, 76], [12, 80], [0, 58], [20, 66], [-9, 64]]) rose(P, r, X + u, Y + v, 4, ROSES[1]); } }
    const f = new Heap(); f.cut('#AEBB81', fringe(r, g.y, 3, 11, fine ? 11 : 16, 5)); f.ink('#A5B276', 1.9, Array.from({ length: fine ? 26 : 10 }, () => ticks(r, r.in(0, TILE), r.in(16, 36), 3, 6, 5)).join(''));
    return [...round(...T.art(), ...B.art(), ...L.art(), ...G.art(), ...q.art(), ...V.art(), ...P.art()), g.cut('#BAC48D'), ...round(...f.art())];
  },
  near: (fine) => {
    const r = dice(754), g = ground(10, [[3, 3, 0]]), up = ground(-1, [[5, 1.7, 1]]), low = ground(-45, [[4, 2.5, 1], [7, 1.4, 0]]), back = new Heap(), f = new Heap(), q = new Heap(), green = new Heap(), pink = new Heap(), d = new Heap(), e = new Heap();
    back.cut('#9DAE73', fringe(r, () => 12, 9, 25, fine ? 8 : 12)); back.cut('#ADBC82', fringe(r, () => 8, 6, 18, fine ? 7 : 11));
    pickets(f, 306, 376, 4, 40, () => 0, fine); pickets(f, 496, 600, 4, 40, () => 0, fine); pickets(f, 730, 772, 4, 40, () => 0, fine); pickets(f, 890, 960, 4, 40, () => 0, fine);
    // Arches, with a gate that is never shut.
    for (const [X, w, t] of [[436, 48, 166], [831, 46, 158]]) {
      const rail = (k: number) => `M${at(X - w - k, 0)}L${at(X - w - k, t - w)}A${w + k} ${w + k} 0 0 1 ${at(X + w + k, t - w)}L${at(X + w + k, 0)}`; f.ink(WOOD[1], 4.4, rail(8)); f.ink(WOOD[2], 4.4, rail(-7)); if (fine) f.ink(WOOD[2], 2.4, [-1, 1].flatMap((e) => steps(8, t - w - 8, 15).map((v) => stroke([X + e * w - 7, v], [X + e * w + 7, v + 14]) + stroke([X + e * w + 7, v], [X + e * w - 7, v + 14]))).join(''));
      for (const e of [-1, 1]) { f.cut(WOOD[0], shape([[X + e * (w - 8), 10], [X + e * (w - 34), 7], [X + e * (w - 34), 12], [X + e * (w - 8), 15]]) + shape([[X + e * (w - 8), 30], [X + e * (w - 34), 27], [X + e * (w - 34), 32], [X + e * (w - 8), 35]])); f.cut(WOOD[2], [0, 1, 2, 3].map((i) => { const x = X + e * (w - 12 - i * 7), v = 44 - i * 2.6; return shape([[x - 2.5, 0], [x + 2.5, 0], [x + 2.5, v - 3], [x, v], [x - 2.5, v - 3]]); }).join('')); }
      climbing(green, pink, r, [...steps(10, t - w - 6, 13).map((v): Pt => [X - w + r.off(3), v]), ...steps(4, 176, 14).map((a): Pt => [X - Math.cos((a * Math.PI) / 180) * w, t - w + Math.sin((a * Math.PI) / 180) * w]), ...steps(8, t - w - 6, 13).reverse().map((v): Pt => [X + w + r.off(3), v])], 10.5, 6.6, fine, 1);
    }
    // A bench for two, with a letter and a book on it.
    { const X = 130, W = C.wood, D = C.woodDark; q.ink('#4F5A50', 3.4, [-42, 42].map((u) => `M${at(X + u - 7, -1)}Q${at(X + u - 4, 14)} ${at(X + u - 6, 24)}M${at(X + u + 7, -1)}Q${at(X + u + 3, 12)} ${at(X + u + 6, 24)}Q${at(X + u + 10, 44)} ${at(X + u + 7, 60)}M${at(X + u - 8, 38)}Q${at(X + u - 2, 42)} ${at(X + u + 7, 40)}`).join('')); q.cut(D, block(X - 50, 20, X + 54, 23)); q.cut(W, block(X - 52, 23, X + 52, 28)); q.cut(mix(W, '#FFF1DC', 0.3), block(X - 52, 26.4, X + 52, 28)); for (const v of [36, 45, 54]) { q.cut(W, block(X - 47, v, X + 58, v + 6)); q.cut(D, block(X - 47, v, X + 58, v + 1.5)); } if (fine) q.ink(D, 1.1, dashes(r, 9, X - 42, X + 52, 38, 59, [10, 22], 0.6), 0.7);
      q.cut('#8E3F23', shape([[X + 12, 28], [X + 40, 28], [X + 38, 33], [X + 13, 33]])); q.cut('#FFF6E4', shape([[X + 14, 29.2], [X + 38, 29.2], [X + 37, 31.8], [X + 14, 31.8]])); q.cut('#FFF8EC', shape([[X - 32, 28], [X - 6, 29], [X - 8, 45], [X - 34, 44]])); q.ink('#DDBD98', 1.4, stroke([X - 34, 44], [X - 20, 35], [X - 8, 45])); q.cut('#D4553A', heart(X - 20, 35.6, 3.6)); }
    // Somebody came by bicycle, with a basket full.
    { const X = 668, Y = 20, k = '#5E8B86', w = (x: number) => `M${at(x - 21, Y)}A21 21 0 1 1 ${at(x + 21, Y)}A21 21 0 1 1 ${at(x - 21, Y)}Z`; q.ink('#4A3B34', 3, w(X - 34) + w(X + 34)); if (fine) q.ink('#CDB79A', 1, [X - 34, X + 34].map((x) => steps(0, 150, 30).map((a) => { const c = Math.cos(a / 57.3) * 19, v = Math.sin(a / 57.3) * 19; return stroke([x - c, Y - v], [x + c, Y + v]); }).join('')).join('')); q.ink(k, 3.6, `${stroke([X - 34, Y], [X - 12, Y + 32], [X + 20, Y + 34], [X - 4, Y], [X - 34, Y])}${stroke([X - 4, Y], [X - 15, Y + 42])}${stroke([X + 34, Y], [X + 18, Y + 46])}`); q.ink('#4A3B34', 3, `M${at(X + 17, Y + 46)}Q${at(X + 12, Y + 54)} ${at(X + 4, Y + 50)}`); q.cut('#8A5A38', `M${at(X - 26, Y + 44)}Q${at(X - 14, Y + 50)} ${at(X - 6, Y + 43)}Q${at(X - 14, Y + 40)} ${at(X - 26, Y + 44)}Z`); q.ink('#4A3B34', 2.4, `M${at(X - 9, Y - 4)}A6 6 0 1 1 ${at(X + 3, Y - 2)}M${at(X + 2, Y - 8)}L${at(X + 8, Y - 9)}`); q.cut('#C99A62', shape([[X + 21, Y + 22], [X + 47, Y + 22], [X + 51, Y + 42], [X + 18, Y + 42]])); if (fine) q.ink('#A67A48', 1.4, [27, 33, 38].map((v) => stroke([X + 20, Y + v], [X + 49, Y + v])).join('')); climbing(green, pink, r, [[X + 21, Y + 45], [X + 29, Y + 49], [X + 38, Y + 50], [X + 47, Y + 45]], 6.4, 6, fine, 1); }
    for (const [x, rx, ry] of [[232, 30, 22], [602, 24, 18], [1000, 34, 25], [1046, 24, 18]]) { bush(green, r, x, -2, rx, ry, LEAF, fine); for (let i = 0; i < (fine ? 7 : 4); i++) { const X = x + ((i + 0.5) / (fine ? 7 : 4) - 0.5) * rx * 1.7, Y = ry * r.in(0.4, 1.5); blooms(pink, r, X, Y, 5.8, ROSES[(i + x) % 4], fine); } }
    const posts = [34, 560, 1092], iron = '#5A5148'; for (const x of posts) { q.cut(iron, block(x - 2.6, 0, x + 2.6, 112) + shape([[x - 8, -2], [x + 8, -2], [x + 4, 9], [x - 4, 9]]) + block(x - 4.6, 64, x + 4.6, 68)); q.ink(iron, 2, `M${at(x, 94)}Q${at(x + 18, 104)} ${at(x + 19, 88)}`); q.cut('#B9855A', `M${at(x + 9, 78)}L${at(x + 29, 78)}Q${at(x + 27, 66)} ${at(x + 19, 66)}T${at(x + 9, 78)}Z`); q.ink(iron, 1.2, stroke([x + 10, 78], [x + 19, 90], [x + 28, 78])); climbing(green, pink, r, [[x + 11, 79], [x + 19, 82], [x + 28, 79]], 5.2, 4.4, fine, 1); }
    butterfly(q, 286, 92, 0.9, '#E57A55'); butterfly(q, 604, 84, 0.8, '#FFEBD6'); butterfly(q, 922, 76, 0.9, C.mustard);
    d.cut('#D4AC80', Array.from({ length: fine ? 22 : 8 }, () => blob(r, r.in(0, TILE), r.in(-40, -8), r.in(16, 42), r.in(1.4, 3), 5, 0.2)).join('')); pebbles(d, r, fine ? 22 : 10, -41, -6, ['#C49B70', '#DDBB92', '#F4DCBB'], 6); d.cut('#C6C28B', fringe(r, (x) => low.y(x) - 1, 3, 9, 11, 4)); if (fine) for (let i = 0; i < 54; i++) d.cut(ROSES[i % 4 === 2 ? 2 : i % 2], drop(r.in(0, TILE), r.in(-43, -5), r.in(6, 9), 5.4, r.in(-90, 90)));
    grain(e, r, '#E2C595', fine ? 42 : 16, -160, -60, 8, 1.9); if (fine) for (let i = 0; i < 22; i++) e.cut(ROSES[i % 3 === 1 ? 3 : i % 2], drop(r.in(0, TILE), r.in(-126, -60), 9, 5.8, r.in(-90, 90)));
    return [g.cut('#B4C088'), ...round(...back.art(), ...f.art(), ...q.art(), ...green.art(), ...pink.art(), ...lanterns(posts.map((x) => [x, 112, 1] as const), { frame: iron, far: 44, glow: '#FFE3A8' })), road(up, low, '#E3BE93'), low.cut('#F4DDB4', -340), ...round(...d.art(), ...e.art())];
  },
  front: (fine) => {
    if (!fine) return []; const r = dice(755), h = new Heap(), q = new Heap(); for (const x of [46, 300, 560, 820, 1030]) { h.cut('#A9B47C', Array.from({ length: 6 }, (_, i) => leaf(x + i * 9 - 26, -120, r.in(30, 52), 9, r.in(-30, 30), r.off(8))).join('')); h.cut('#BFC490', Array.from({ length: 4 }, (_, i) => leaf(x + 6 + i * 10 - 22, -120, r.in(22, 40), 8, r.in(-30, 30), r.off(7))).join('')); }
    for (const [x, t, f] of [[30, 48, ROSES[0]], [66, 62, ROSES[1]], [306, 44, ROSES[2]], [548, 60, ROSES[1]], [582, 44, ROSES[0]], [826, 56, ROSES[2]], [1018, 46, ROSES[3]], [1050, 62, ROSES[0]]] as const) bloom(q, r, x, -116, t, f, { kind: 'rose', stem: '#8A9C66', size: 1.7 });
    return round(...h.art(), ...q.art());
  },
};

/** Light on the water, in thin flat drops. */
function dashesOf(r: Dice, n: number): string { return Array.from({ length: n }, () => blob(r, r.in(320, 1110), r.in(62, 99), r.in(10, 30), r.in(0.9, 1.9), 7, 0.1)).join(''); }
