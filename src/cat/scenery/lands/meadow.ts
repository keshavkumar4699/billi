import { C } from '../../../theme.ts';
import { dot, fill, line, type Art, type Pt } from '../../draw.ts';
import { Heap, at, blob, block, bows, dashes, dice, leaf, mix, rough, shape, smooth, steps, stroke, ticks, type Dice } from '../craft.ts';
import { TILE, bands, birch, bird, bloom, bush, butterfly, clouds, disc, ear, fringe, grain, ground, leafOfPaper, pebbles, road, round, spot, stack, type Layers, type Tones } from '../wayside.ts';

/** The Long Meadow, for poetry: gold birches, a mill on the hill, and pages that the wind has taken. */
const GOLD: Tones = ['#CBA23C', '#DFBF58', '#F1D88A'], GREEN: Tones = ['#8FA465', '#A5B878', '#BCCB91'];

/** A sheep, which only thinks of grass. */
function sheep(h: Heap, top: Heap, r: Dice, x: number, y: number, s: number, flip: number): void {
  const p = (u: number, v: number): Pt => [x + u * s * flip, y + v * s], dark = '#5B4D40';
  h.ink(dark, 3 * s, [-9, -4, 7, 12].map((u) => stroke(p(u, 12), p(u, 0))).join('')); h.cut('#E3D0A6', bows(r, ...p(2, 19), 19 * s, 12 * s, 11)); h.cut('#FFF6E0', bows(r, ...p(0, 21.5), 17.4 * s, 10.4 * s, 11)); top.ink('#DCC79A', 1.3 * s, ticks(r, ...p(1, 21), 4, 4 * s, 6 * s));
  top.cut(dark, smooth([p(-15, 24), p(-20, 23), p(-25, 15), p(-22.6, 12), p(-18, 14), p(-13.6, 19)])); top.cut(dark, flip > 0 ? leaf(...p(-14.4, 23), 7 * s, 4 * s, 118) : leaf(...p(-14.4, 23), 7 * s, 4 * s, -118)); top.cut('#FFF6E0', bows(r, ...p(-15, 25.4), 5 * s, 3.6 * s, 7));
}

export const meadow: Layers = {
  still: (fine) => {
    const r = dice(711), h = new Heap(), x = -96, y = 312;
    clouds(h, r, [[150, 430, 104, 26], [-206, 470, 86, 20], [40, 548, 120, 30], [420, 470, 130, 30], [-470, 410, 120, 28], [-120, 650, 120, 30]], ['#EBD3A0', '#FDF0D2', '#FFF9EA'], fine);
    return [fill(block(-1100, -60, 1100, 1700), '#FAE3B4'), ...bands(r, [360, '#FBE9C2'], [250, '#FCEFD0'], [170, '#FDF4DD']), ...disc(x, y, 56, '#FFFBEC', '#FFF6DA', 0.5), ...h.art(), line([[72, 352, 1], [104, 372, 0.8], [126, 346, 0.7], [48, 384, 0.6], [150, 380, 0.6]].map(([u, v, s]) => bird(u, v, s)).join(''), '#8B7A52', 2.4)];
  },
  far: (fine) => {
    const r = dice(712), a = ground(128, [[1, 22, 0], [3, 8, 2]]), b = ground(92, [[2, 16, 1], [3, 8, 0]]), c = new Heap(), d = new Heap(), e = new Heap(), g = ground(64, [[2, 9, 2.6], [3, 5, 1]]);
    // Hedges, and fields ploughed in rows.
    c.cut('#CBD09A', [60, 190, 250, 520, 604, 700, 880, 1040].map((x) => bows(r, x, a.y(x) + 2, r.in(13, 24), r.in(9, 15), 8, 0.9, -0.4)).join(''));
    for (const [x, w] of [[110, 120], [420, 150], [800, 130], [960, 110]]) c.ink('#CED19B', 2.2, steps(0, 5, 1).map((i) => `M${at(x + i * w * 0.14, 80)}Q${at(x + w * 0.2 + i * w * 0.13, 116)} ${at(x + w * 0.42 + i * w * 0.1, a.y(x + w * 0.42 + i * w * 0.1) - 3)}`).join(''));
    // The mill, and a village that is mostly roofs.
    const X = 356, Y = a.y(356) - 4; d.cut('#EAD9AE', shape([[X - 17, Y], [X + 17, Y], [X + 11, Y + 54], [X - 11, Y + 54]])); d.cut('#D6C08C', shape([[X + 4, Y], [X + 17, Y], [X + 11, Y + 54], [X + 3, Y + 54]])); d.cut('#C98F5E', `M${at(X - 14, Y + 53)}Q${at(X - 11, Y + 70)} ${at(X, Y + 71)}T${at(X + 14, Y + 53)}Z`); d.cut('#A9794C', block(X - 4, Y, X + 4, Y + 13) + block(X - 3, Y + 30, X + 3, Y + 37));
    for (const q of [28, 118, 208, 298]) { const t = (q * Math.PI) / 180, s = Math.sin(t), k = Math.cos(t), p = (u: number, v: number): Pt => [X + u * s + v * k, Y + 60 + u * k - v * s]; e.ink('#A07848', 2.2, stroke(p(0, 0), p(54, 0))); e.cut('#F7E9C6', shape([p(13, 1), p(52, 1), p(52, 11), p(13, 11)])); if (fine) e.ink('#C9AE78', 1.1, [21, 30, 39, 47].map((u) => stroke(p(u, 1), p(u, 11))).join('') + stroke(p(13, 6), p(52, 6))); } e.ink('#8A6238', 5, spot(X, Y + 60));
    for (const [x, s, f] of [[742, 1, 0], [766, 1.25, 1], [796, 0.9, 0], [824, 1.1, 1]] as const) { const y = b.y(x) - 2; d.cut(f ? '#F3E2B8' : '#EAD6A6', block(x - 12 * s, y, x + 12 * s, y + 17 * s)); d.cut('#D79F72', shape([[x - 15 * s, y + 16 * s], [x + 15 * s, y + 16 * s], [x + 6 * s, y + 29 * s], [x - 6 * s, y + 29 * s]])); d.cut('#B98D5E', block(x - 3, y + 5, x + 3, y + 11)); }
    { const x = 782, y = b.y(782); d.cut('#F3E2B8', block(x - 7, y + 12, x + 7, y + 48)); d.cut('#C98F66', shape([[x - 9.4, y + 47], [x + 9.4, y + 47], [x, y + 76]])); d.cut('#B98D5E', block(x - 2, y + 34, x + 2, y + 41)); }
    for (const x of [300, 470, 560, 690, 860, 1000, 60, 160]) bush(d, r, x, b.y(x) - 6, r.in(13, 20), r.in(12, 19), ['#B9C586', '#C6CF95', '#D3DAA8'], false);
    const f = new Heap(); f.ink('#AEBD7C', 1.8, dashes(r, 34, 0, TILE, 40, 74, [12, 30], 1.6)); for (const x of [214, 236, 640, 926, 950]) { const y = g.y(x) - 3, s = r.in(0.8, 1.1); f.cut('#E0BE66', `M${at(x - 15 * s, y)}Q${at(x - 15 * s, y + 22 * s)} ${at(x, y + 23 * s)}T${at(x + 15 * s, y)}Z`); f.cut('#C9A348', `M${at(x + 3 * s, y)}Q${at(x + 7 * s, y + 20 * s)} ${at(x, y + 23 * s)}Q${at(x + 15 * s, y + 22 * s)} ${at(x + 15 * s, y)}Z`); if (fine) f.ink('#F1D88A', 1.3, ticks(r, x - 6 * s, y + 9 * s, 3, 5, 4)); }
    return [a.cut('#DCDCA6'), ...round(...c.art()), b.cut('#CBD49A'), ...round(...d.art(), ...e.art()), g.cut('#BDCB8D'), ...round(...f.art())];
  },
  mid: (fine) => {
    const r = dice(713), H = stack(5), g = ground(48, [[2, 10, 2], [5, 4, 0]]), s = new Heap(), t = new Heap(), w = new Heap();
    for (const [x, tall] of [[96, 196], [150, 236], [196, 170], [452, 150], [696, 226], [748, 176], [800, 240], [1016, 168]]) birch(H, r, x, g.y(x) - 4, tall, GOLD, fine);
    // A wall of field stones with a gate in it.
    const wall = (x0: number, x1: number) => { for (let x = x0; x < x1; x += 15) for (const k of [0, 1, 2]) { const y = g.y(x) + k * 9 - 2, u = x + (k % 2) * 7; w.cut(r.one(['#C9C2A4', '#BDB698', '#D6CFB2']), rough(r, u, y, u + 13.4, y + 7.6, 1.1), 1.8); } };
    wall(236, 282); wall(348, 520); const X = 283, Y = g.y(312) - 2; w.cut('#A98553', block(X - 3, Y, X + 4, Y + 42) + block(X + 58, Y, X + 65, Y + 42)); w.ink('#B9945F', 4.2, [8, 19, 30].map((v) => stroke([X + 4, Y + v], [X + 58, Y + v])).join('')); w.ink('#A98553', 3.4, stroke([X + 6, Y + 8], [X + 56, Y + 30]));
    sheep(s, t, r, 322, g.y(322) - 9, 0.94, 1); sheep(s, t, r, 372, g.y(372) - 3, 0.66, -1); sheep(s, t, r, 566, g.y(566) - 8, 0.9, -1); sheep(s, t, r, 902, g.y(902) - 6, 0.92, 1); sheep(s, t, r, 944, g.y(944) - 9, 0.68, 1);
    const q = new Heap(); q.ink('#98AE6C', 1.8, Array.from({ length: fine ? 34 : 14 }, () => ticks(r, r.in(0, TILE), r.in(20, 42), 3, 7, 5)).join('')); for (const [x, y, z, d] of [[250, 186, 1, 24], [330, 232, 0.86, -18], [532, 168, 1.05, 40], [610, 214, 0.9, -30], [900, 190, 1, 16], [960, 236, 0.8, -40]]) leafOfPaper(q, x, y, z, d);
    return [...round(...H.slice(0, 2).flatMap((h) => h.art()), ...H[2].art(), ...H[3].art(), ...H[4].art()), ...round(...w.art()), g.cut('#AFC382'), ...round(...s.art(), ...t.art(), ...q.art())];
  },
  near: (fine) => {
    const r = dice(714), g = ground(10, [[3, 3, 0]]), low = ground(-45, [[4, 2.4, 1], [7, 1.4, 0]]), up = ground(0, [[5, 1.6, 1]]), back = new Heap(), h = new Heap(), q = new Heap(), d = new Heap();
    back.cut('#8EA662', fringe(r, () => 14, 14, 38, fine ? 8 : 12)); back.cut('#9DB36F', fringe(r, () => 9, 10, 27, fine ? 7 : 11)); for (let i = 0; i < (fine ? 34 : 16); i++) { const x = ((i + r()) / (fine ? 34 : 16)) * TILE; ear(back, r, x, 10, r.in(52, 78), '#E5C873', '#B59A4B'); }
    const many: [number, number, string, 'daisy' | 'poppy' | 'bell' | 'rose'][] = [[36, 50, C.white, 'daisy'], [62, 66, C.orange, 'poppy'], [132, 46, '#7F9CA4', 'bell'], [160, 60, C.orange, 'poppy'], [330, 64, C.white, 'daisy'], [356, 78, C.orange, 'poppy'], [392, 52, C.orange, 'poppy'], [420, 62, '#7F9CA4', 'bell'], [520, 54, C.white, 'daisy'], [552, 70, C.orange, 'poppy'], [610, 48, C.mustard, 'daisy'], [700, 62, '#7F9CA4', 'bell'], [742, 74, C.orange, 'poppy'], [770, 52, C.white, 'daisy'], [880, 64, C.orange, 'poppy'], [912, 50, C.mustard, 'daisy'], [966, 72, C.white, 'daisy'], [1004, 56, C.orange, 'poppy'], [1072, 60, '#7F9CA4', 'bell']];
    for (const [x, t, f, kind] of many) bloom(h, r, x, 8, t, f, { kind, heart: kind === 'poppy' ? '#3E2A20' : '#B9761B', stem: '#6F8A4A', size: kind === 'poppy' ? 1 : 0.9 }); butterfly(q, 242, 88, 0.9, '#8E9FA5'); butterfly(q, 640, 92, 1, C.orange); butterfly(q, 1040, 96, 0.9, C.mustard);
    // The path: two ruts, and a green ridge where nobody treads.
    d.cut('#D0B983', Array.from({ length: fine ? 22 : 10 }, () => { const x = r.in(0, TILE); return blob(r, x, r.in(-40, -8), r.in(16, 44), r.in(1.4, 3), 5, 0.2); }).join('')); pebbles(d, r, fine ? 30 : 12, -41, -6, ['#BDA46C', '#D6C291', '#F1E3BC'], 6.4); d.cut('#A4B676', fringe(r, up.y, 3, 10, 10, 2.4)); d.cut('#A9BB7C', fringe(r, (x) => low.y(x) - 1, 3, 9, 11, 4));
    const e = new Heap(); grain(e, r, '#9DB36F', fine ? 44 : 18, -160, -58, 8, 1.9); if (fine) for (const [x, y, f] of [[80, -74, C.white], [214, -92, C.mustard], [372, -70, C.white], [500, -96, C.orange], [660, -76, C.white], [820, -90, C.mustard], [958, -70, C.white], [1080, -94, C.orange]] as const) bloom(e, r, x, y - 8, 12, f, { stem: '#7F9A55', size: 0.62 });
    return [g.cut('#A4B976'), ...round(...back.art(), ...h.art(), ...q.art()), road(up, low, '#DCC894'), low.cut('#B9C98F', -340), ...round(...d.art(), ...e.art())];
  },
  front: (fine) => {
    const r = dice(715), h = new Heap(), q = new Heap(); for (const [x, n] of [[40, 8], [250, 6], [470, 9], [730, 7], [940, 9]]) { h.cut('#86A05C', Array.from({ length: n }, (_, i) => leaf(x + i * 8 - n * 4, -120, r.in(34, 62), 7, r.in(-26, 26), r.off(8))).join('')); h.cut('#9DB36F', Array.from({ length: n - 3 }, (_, i) => leaf(x + 6 + i * 9 - n * 4, -120, r.in(26, 48), 6, r.in(-30, 30), r.off(7))).join('')); }
    for (const [x, t, f, k] of [[28, 62, C.orange, 'poppy'], [62, 46, C.white, 'daisy'], [462, 56, C.white, 'daisy'], [492, 70, C.orange, 'poppy'], [738, 52, C.mustard, 'daisy'], [930, 66, C.orange, 'poppy'], [968, 48, C.white, 'daisy']] as const) bloom(q, r, x, -116, t, f, { kind: k, heart: k === 'poppy' ? '#3E2A20' : '#B9761B', stem: '#6F8A4A', size: 1.35 });
    return fine ? round(...h.art(), ...q.art()) : [];
  },
};
