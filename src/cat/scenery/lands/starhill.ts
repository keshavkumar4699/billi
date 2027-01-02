import { C } from '../../../theme.ts';
import { dot, fill, group, line, move, oval, type Art, type Pt } from '../../draw.ts';
import { Heap, at, blob, block, bows, courses, dashes, dice, grass, leaf, mix, rough, s1, shape, smooth, steps, stroke, ticks, type Dice } from '../craft.ts';
import { Books } from '../home.ts';
import { TILE, bands, boulder, bush, fir, fringe, grain, ground, lanterns, pebbles, road, round, spot, stack, stars, type Layers, type Tones } from '../wayside.ts';

/** Star Hill, for science: domes that look up, dishes that listen, and one apple on its way down. */
const LIT = C.amber[1], GLOW = C.amber[2], MOON = '#F5E3BC', PINE: Tones = ['#33474D', '#435A5F', '#5C7476'], BRASS: Tones = ['#9C6F22', '#C9973F', '#F3D08A'];

/** A dish on its stand, turned to the sky. */
function dish(H: Heap[], x: number, y: number, s: number, flip: number, [dark, mid, light]: Tones, fine = true): void {
  const p = (u: number, v: number): Pt => [x + u * s * flip, y + v * s], q = (u: number, v: number) => at(...p(u, v));
  H[0].ink(dark, 3.4 * s, stroke(p(-14, 0), p(-2, 44)) + stroke(p(14, 0), p(2, 44)) + stroke(p(0, 0), p(0, 44))); if (fine) H[0].ink(dark, 1.8 * s, [[-11.4, 9, 8.8, 17], [11.4, 9, -8.8, 17], [-8, 21, 5.4, 30], [8, 21, -5.4, 30]].map(([a, b, c, d]) => stroke(p(a, b), p(c, d))).join('')); H[0].cut(dark, block(...p(-7, 41), ...p(7, 50)));
  H[1].cut(dark, `M${q(-34, 62)}C${q(-26, 40)} ${q(4, 36)} ${q(28, 84)}Z`); H[1].cut(mid, `M${q(-34, 62)}C${q(-22, 46)} ${q(6, 44)} ${q(28, 84)}C${q(18, 94)} ${q(-30, 78)} ${q(-34, 62)}Z`); H[2].cut(light, `M${q(-31, 65)}C${q(-22, 62)} ${q(14, 70)} ${q(25, 84)}C${q(14, 89)} ${q(-26, 76)} ${q(-31, 65)}Z`);
  H[2].ink(dark, 1.6 * s, `${stroke(p(-16, 71), p(-14, 96))}${stroke(p(12, 78), p(-14, 96))}${stroke(p(-2, 70), p(-14, 96))}`); H[2].cut(dark, blob(dice(3), ...p(-14, 97), 3.6 * s, 3.6 * s, 7, 0.02)); if (fine) H[2].ink(mid, 1.2 * s, `M${q(-20, 68.6)}Q${q(0, 68)} ${q(16, 84.4)}M${q(-8, 66)}Q${q(-2, 74)} ${q(0, 82)}`);
}
/** An observatory. The dome stands open, and somebody is at work inside. */
function observatory(H: Heap[], x: number, y: number, s: number, [dark, mid, light]: Tones, fine = true): void {
  const p = (u: number, v: number): Pt => [x + u * s, y + v * s], q = (u: number, v: number) => at(...p(u, v)), edge = mix(dark, '#22303A', 0.4);
  H[0].cut(mid, block(...p(-62, -8), ...p(62, 44))); H[0].cut(dark, block(...p(36, -8), ...p(62, 44))); H[1].cut(light, block(...p(-66, 42), ...p(66, 50))); H[1].cut(dark, block(...p(-64, 38), ...p(64, 42)));
  H[0].cut(light, `M${q(-64, 50)}C${q(-64, 128)} ${q(64, 128)} ${q(64, 50)}Z`); H[1].cut(mid, `M${q(20, 50)}C${q(34, 80)} ${q(26, 104)} ${q(4, 108.4)}C${q(50, 104)} ${q(64, 84)} ${q(64, 50)}Z`);
  // The slit, the light in it, and the barrel that looks out.
  H[2].cut('#5B4A2C', `M${q(-2, 50)}C${q(8, 74)} ${q(6, 98)} ${q(-4, 108.4)}C${q(12, 109)} ${q(24, 104)} ${q(28, 100)}C${q(36, 84)} ${q(32, 62)} ${q(28, 50)}Z`); H[2].cut(LIT, `M${q(3, 50)}C${q(12, 74)} ${q(10, 98)} ${q(2, 108.4)}C${q(12, 108)} ${q(20, 104)} ${q(24, 101)}C${q(31, 84)} ${q(28, 62)} ${q(24, 50)}Z`);
  H[3].cut('#E6EBEA', shape([p(6, 74), p(18, 62), p(66, 118), p(56, 127)])); H[3].cut('#B9C7C8', shape([p(13, 67), p(18, 62), p(66, 118), p(62, 122)])); H[3].cut('#8FA1A6', shape([p(51, 125), p(68, 110), p(73, 116), p(57, 131)])); H[3].cut(edge, shape([p(1, 70), p(14, 57), p(18, 62), p(6, 74)]));
  if (fine) {
    H[1].ink(mid, 1.6 * s, [-48, -30, -12].map((u) => `M${q(u, 51)}Q${q(u * 0.9, 82)} ${q(u * 0.42, 105 + u * 0.06)}`).join('') + `M${q(-61, 70)}Q${q(-30, 75)} ${q(0, 74)}M${q(-52, 88)}Q${q(-26, 94)} ${q(4, 93)}`); H[1].ink(dark, 1.3 * s, [-40, -16, 10].map((u) => stroke(p(u, 30), p(u + 12, 30)) + stroke(p(u - 6, 6), p(u + 4, 6))).join(''));
    H[1].cut(edge, [-48, -28].map((u) => block(...p(u - 7, 12), ...p(u + 7, 32))).join('') + block(...p(-11, -8), ...p(11, 30))); H[4].ink(edge, 1.5 * s, [-48, -28].map((u) => stroke(p(u, 13), p(u, 31)) + stroke(p(u - 6, 22), p(u + 6, 22))).join(''));
  }
  H[2].cut(LIT, [-48, -28].map((u) => block(...p(u - 5, 14), ...p(u + 5, 30))).join('')); H[2].cut('#8A4A26', block(...p(-8, -8), ...p(8, 27))); H[2].cut(light, `${block(...p(-16, -9), ...p(16, -4))}${block(...p(-20, -14), ...p(20, -9))}`);
}
/** Brass rings that show how the sky turns. */
function sphere(h: Heap, x: number, y: number, s: number): Art {
  const o = (rx: number, ry: number, deg: number, f: string, w: number) => group([line(`M${-rx} 0A${rx} ${ry} 0 1 0 ${rx} 0A${rx} ${ry} 0 1 0 ${-rx} 0Z`, f, w)], move(x, -(y + 50 * s), deg, s));
  h.cut(BRASS[0], shape([[x - 15 * s, y], [x + 15 * s, y], [x + 10 * s, y + 6 * s], [x - 10 * s, y + 6 * s]])); h.cut(BRASS[1], `${block(x - 2.4 * s, y + 5 * s, x + 2.4 * s, y + 20 * s)}${blob(dice(4), x, y + 15 * s, 5 * s, 4 * s, 8, 0.02)}`);
  return [line(`M${at(x - 30 * s, y + 50 * s)}A${s1(30 * s)} ${s1(30 * s)} 0 0 0 ${at(x + 30 * s, y + 50 * s)}`, BRASS[0], 4 * s), o(29, 8, 24, BRASS[1], 4), o(27, 10, -38, BRASS[0], 3), o(25, 25, 0, BRASS[1], 3.4), o(8, 25, 24, BRASS[2], 2.4), dot(x, -(y + 50 * s), 6.4 * s, C.orange), dot(x - 2 * s, -(y + 52 * s), 2.4 * s, LIT)];
}

export const starhill: Layers = {
  still: (fine) => {
    const r = dice(721), h = new Heap(), joined = (all: Pt[], more: [number, number][] = []) => [line(stroke(...all) + more.map(([a, b]) => stroke(all[a], all[b])).join(''), '#8FA4AA', 1.5), line(all.map(([x, y]) => spot(x, y)).join(''), LIT, 7.5), line(all.map(([x, y]) => spot(x, y)).join(''), '#FFF6DC', 3)];
    // A river of stars from one side of the sky to the other.
    const way = (w: number, by: number) => { const edge = (e: number) => steps(-640, 640, 80).map((u): Pt => [u - e * w * 0.5, 430 + u * 0.44 + e * (w + r.off(by))]); return smooth([...edge(1), ...edge(-1).reverse()]); };
    for (let i = 0; i < (fine ? 90 : 34); i++) { const u = r.in(-560, 560), v = 434 + u * 0.44 + r.off(46); h.ink(r() > 0.5 ? '#C9D5D3' : '#9FB3B8', r.in(1.2, 2.4) > 1.8 ? 2.2 : 1.5, spot(u, v)); }
    const P: Pt = [176, 306];
    return [fill(block(-1100, -60, 1100, 1700), '#34454F'), ...bands(r, [330, '#3C505A'], [230, '#486069'], [150, '#587177']), fill(way(66, 15), '#4A626C', 0.42), fill(way(38, 13), '#56707A', 0.42), fill(way(16, 9), '#6B868E', 0.3), ...h.art(), ...stars(r, 90, 200, 900, '#F5E3BC'),
      // Two pictures in the stars: a cat, and an open book.
      ...joined([[-236, 236], [-244, 286], [-236, 330], [-208, 306], [-182, 304], [-156, 326], [-146, 282], [-156, 234], [-196, 214], [-236, 236]]), line(spot(-212, 268) + spot(-178, 266), MOON, 4.4), ...(fine ? joined([[64, 396], [104, 410], [140, 392], [176, 412], [218, 396], [218, 432], [176, 448], [140, 428], [104, 446], [64, 432], [64, 396]], [[2, 7]]) : []),
      dot(P[0], -P[1], 50, GLOW, 0.07), dot(P[0], -P[1], 40, GLOW, 0.08), group([line('M-50 0A50 12 0 0 1 50 0', '#C9A062', 5)], move(P[0], -P[1], -14)), dot(P[0], -P[1], 27, '#E2B877'), fill(`M${at(P[0] - 24, P[1] + 12)}Q${at(P[0] + 4, P[1] + 19)} ${at(P[0] + 24.6, P[1] + 11)}L${at(P[0] + 27, P[1] + 2)}Q${at(P[0], P[1] + 9)} ${at(P[0] - 27, P[1] + 3)}ZM${at(P[0] - 26, P[1] - 7)}Q${at(P[0], P[1] - 1)} ${at(P[0] + 26, P[1] - 7)}L${at(P[0] + 22, P[1] - 15)}Q${at(P[0], P[1] - 9)} ${at(P[0] - 22, P[1] - 15)}Z`, '#F3D6A0'), fill(`M${at(P[0] + 11, P[1] + 24.6)}A27 27 0 0 1 ${at(P[0] - 3, P[1] - 26.8)}A32 32 0 0 0 ${at(P[0] + 11, P[1] + 24.6)}Z`, '#B98C50', 0.7), group([line('M-50 0A50 12 0 0 0 50 0', '#F0CF94', 5), line('M-44 2A44 9 0 0 0 44 2', '#C9974F', 1.6)], move(P[0], -P[1], -14)), line(stroke([-60, 372], [-112, 346]), '#F5E3BC', 2.2, { o: 0.6 }), line(stroke([-60, 372], [-84, 360]), '#FFF6DC', 3)];
  },
  far: (fine) => {
    const r = dice(722), a = ground(122, [[1, 26, 1], [3, 11, 0]]), b = ground(78, [[2, 18, 0], [3, 6, 2]]), H = stack(5), h = new Heap(), t = new Heap();
    h.cut('#4A5F68', [40, 196, 268, 560, 700, 760, 980, 1080].map((x) => shape([[x - 11, a.y(x) - 6], [x + 11, a.y(x) - 6], [x, a.y(x) + 30]]) + shape([[x + 5, a.y(x + 14) - 6], [x + 23, a.y(x + 14) - 6], [x + 14, a.y(x + 14) + 22]])).join(''));
    for (const [x, s] of [[330, 0.5], [396, 0.6], [470, 0.7]] as const) dish(H, x, a.y(x) - 3, s, 1, ['#6D838A', '#9DB0B3', '#C4D1D1'], false); observatory(H, 880, a.y(880) - 4, 0.5, ['#6A7F87', '#8FA3A8', '#B5C4C5'], false);
    t.cut('#56707A', fringe(r, b.y, 3, 9, 10, 4)); t.ink('#4F666E', 2, dashes(r, fine ? 36 : 14, 0, TILE, 44, 74, [14, 34], 2)); for (const x of [90, 150, 600, 646, 1020]) fir(t, r, x, b.y(x) - 5, r.in(40, 60), ['#4B626A', '#587079', '#6C858C'], '#4B626A', false);
    return [a.cut('#4C6069'), ...round(...h.art(), ...H.art()), b.cut('#5F757C'), ...round(...t.art())];
  },
  mid: (fine) => {
    const r = dice(723), g = ground(46, [[2, 11, 1], [4, 5, 0]]), H = stack(5), b = new Heap(), f = new Heap(), q = new Heap();
    for (const [x, t] of [[30, 150], [230, 128], [590, 158], [646, 118], [860, 140], [1096, 120]]) fir(b, r, x, g.y(x) - 6, t, [mix(PINE[0], '#5F757C', 0.25), mix(PINE[1], '#5F757C', 0.25), mix(PINE[2], '#5F757C', 0.25)], '#3A3A36', fine); for (const [x, t] of [[70, 196], [192, 176], [620, 206], [828, 186], [1060, 170]]) fir(f, r, x, g.y(x) - 9, t, PINE, '#3F3830', fine);
    observatory(H, 408, g.y(408) - 2, 1.12, ['#93A7A9', '#C3CFCD', '#E6EBE6'], fine); dish(H, 956, g.y(956) - 4, 1.28, -1, ['#6F868B', '#AFC0C0', '#DFE7E3'], fine); dish(H, 740, g.y(740) - 4, 0.9, 1, ['#6F868B', '#A3B5B6', '#D0DAD7'], fine);
    q.cut('#7C938F', fringe(r, g.y, 4, 13, 11, 5)); q.ink('#778E8A', 1.9, Array.from({ length: fine ? 30 : 12 }, () => ticks(r, r.in(0, TILE), r.in(18, 40), 3, 7, 5)).join('')); q.cut('#B7C6C0', `M${at(396, g.y(408) - 14)}L${at(420, g.y(408) - 14)}Q${at(428, 34)} ${at(452, 6)}L${at(390, 6)}Q${at(404, 34)} ${at(396, g.y(408) - 14)}Z`);
    return [...round(...b.art(), ...f.art()), g.cut('#869C98'), ...round(...q.art(), ...H.art())];
  },
  near: (fine) => {
    const r = dice(724), g = ground(11, [[3, 3, 1]]), up = ground(-1, [[4, 1.8, 0]]), low = ground(-45, [[3, 2.6, 2], [7, 1.4, 0]]), back = new Heap(), h = new Heap(), q = new Heap(), d = new Heap(), e = new Heap();
    back.cut('#8BA19B', fringe(r, () => 12, 9, 26, fine ? 8 : 12)); back.cut('#9AAFA8', fringe(r, () => 8, 6, 18, fine ? 7 : 11));
    // A brass telescope, pointing at the cat in the stars.
    const X = 128, Y = 4, p = (u: number, v: number): Pt => [X + u, Y + 92 + v], a = 0.56, t = (u: number, v: number): Pt => p(-u * Math.cos(a) + v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a));
    h.ink(C.woodDark, 5, stroke([X, Y + 86], [X - 27, Y - 2]) + stroke([X, Y + 86], [X + 25, Y - 2]) + stroke([X, Y + 86], [X + 2, Y + 4])); h.ink('#B58247', 1.5, stroke([X - 2, Y + 78], [X - 25, Y + 4]) + stroke([X + 4, Y + 74], [X + 23, Y + 4])); h.ink(C.woodDark, 2.6, stroke([X - 14, Y + 38], [X + 14, Y + 38])); h.cut(BRASS[0], blob(r, X, Y + 89, 7, 7, 8, 0.02));
    h.cut(BRASS[1], shape([t(-34, -6), t(20, -8), t(20, 8), t(-34, 6)]) + shape([t(20, -10), t(54, -11), t(54, 11), t(20, 10)])); h.cut(BRASS[2], shape([t(-34, 2), t(20, 3), t(20, 6), t(-34, 4.6)]) + shape([t(20, 4), t(54, 4.6), t(54, 8.6), t(20, 7.4)])); h.cut(BRASS[0], shape([t(50, -12.4), t(57, -12.8), t(57, 12.8), t(50, 12.4)]) + shape([t(17, -10.4), t(22, -10.6), t(22, 10.6), t(17, 10.4)]) + shape([t(-44, -3.6), t(-34, -4), t(-34, 4), t(-44, 3.6)]));
    const rings = sphere(h, 476, 4, 1), rings2 = sphere(h, 1010, 4, 0.84);
    // The apple tree that started a thought, and a place to think another.
    const T: Pt = [716, 4]; q.cut('#6B4A30', `M${at(T[0] - 9, T[1] - 2)}Q${at(T[0] - 3, T[1] + 30)} ${at(T[0] - 6, T[1] + 66)}L${at(T[0] + 6, T[1] + 66)}Q${at(T[0] + 3, T[1] + 30)} ${at(T[0] + 11, T[1] - 2)}Z`); q.ink('#6B4A30', 4.4, stroke([T[0], T[1] + 48], [T[0] - 20, T[1] + 74]) + stroke([T[0] + 1, T[1] + 52], [T[0] + 22, T[1] + 80])); bush(q, r, T[0] + 2, T[1] + 62, 46, 36, ['#4C6B5A', '#64846B', '#86A384'], fine);
    for (const [x, y] of [[-26, 96], [-8, 122], [16, 90], [30, 110], [-36, 76], [6, 104], [38, 84], [26, 46]]) { q.cut('#D2502A', blob(r, T[0] + x, T[1] + y, 4.6, 4.4, 7, 0.03)); if (fine) { q.ink('#F3B08A', 1.5, spot(T[0] + x - 1.5, T[1] + y + 1.4)); q.ink('#4A3526', 1.2, stroke([T[0] + x, T[1] + y + 4], [T[0] + x + 1.4, T[1] + y + 7])); } } if (fine) q.ink('#D5DEDA', 1.3, stroke([T[0] + 22, T[1] + 54], [T[0] + 22, T[1] + 62]) + stroke([T[0] + 30, T[1] + 54], [T[0] + 30, T[1] + 60]));
    const B = new Books(725); B.pile(786, 3, 44, [8, 7, 9], ['#3E5A5E', C.mustard, '#8E3F23']); boulder(q, r, 300, 2, 27, 20, ['#6F8583', '#8DA29E', '#B5C4BE'], fine); boulder(q, r, 334, 1, 15, 11, ['#6F8583', '#8DA29E', '#B5C4BE'], fine); if (fine) q.ink('#C6D2CC', 1.9, `M${at(300, 9)}a3 3 0 1 1 3.4 3.2a6 6 0 1 1 3.4 -6.4`); boulder(q, r, 916, 2, 22, 15, ['#6F8583', '#8DA29E', '#B5C4BE'], fine);
    d.cut('#AEBDB6', Array.from({ length: fine ? 20 : 8 }, () => blob(r, r.in(0, TILE), r.in(-40, -8), r.in(16, 40), r.in(1.4, 3), 5, 0.2)).join('')); pebbles(d, r, fine ? 34 : 14, -41, -6, ['#9BADA7', '#C3CFC9', '#DFE7E1'], 6.4); d.cut('#95AAA3', fringe(r, (x) => low.y(x) - 1, 3, 9, 11, 4));
    grain(e, r, '#8FA59E', fine ? 42 : 16, -160, -60, 8, 1.9); if (fine) for (let i = 0; i < 15; i++) { const x = ((i + r()) / 15) * TILE, y = r.in(-112, -62); e.ink('#7F968F', 1.5, stroke([x, y - 8], [x, y])); e.cut(i % 3 ? '#F3EDD8' : '#C9DCE0', shape([[x, y + 5], [x + 1.4, y + 1.4], [x + 5, y], [x + 1.4, y - 1.4], [x, y - 5], [x - 1.4, y - 1.4], [x - 5, y], [x - 1.4, y + 1.4]])); }
    const low2 = lanterns([[250, 2, 0.72], [606, 2, 0.72], [870, 2, 0.72]], { frame: '#2F3E46', far: 40 });
    return [g.cut('#98ADA6'), ...round(...back.art(), ...q.art(), ...h.art(), ...rings, ...rings2, ...B.spine.art(), ...B.mark.art()), road(up, low, '#C0CCC6'), low.cut('#A8B9B4', -340), ...round(...d.art(), ...e.art(), ...low2)];
  },
  front: (fine) => {
    if (!fine) return []; const r = dice(726), h = new Heap(), q = new Heap(); for (const x of [60, 330, 560, 850, 1010]) { h.cut('#708883', Array.from({ length: 7 }, (_, i) => leaf(x + i * 8 - 28, -120, r.in(32, 58), 7, r.in(-26, 26), r.off(8))).join('')); h.cut('#8AA09B', Array.from({ length: 5 }, (_, i) => leaf(x + 4 + i * 9 - 22, -120, r.in(24, 44), 6, r.in(-30, 30), r.off(7))).join('')); } boulder(q, r, 196, -116, 36, 30, ['#6F8583', '#8DA29E', '#AEBDB7']); boulder(q, r, 704, -118, 44, 34, ['#6F8583', '#8DA29E', '#AEBDB7']);
    return round(...h.art(), ...q.art());
  },
};
