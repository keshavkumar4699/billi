import { C } from '../../theme.ts';
import { dot, fill, group, line, move, oval, type Art, type Node, type Pt } from '../draw.ts';
import { Heap, at, blob, block, cloud, courses, dashes, dice, grass, halo, ivy, leaf, mix, rough, s1, shape, slab, smooth, step, steps, stroke, ticks } from './craft.ts';
import { lamps, street, type House } from './town.ts';

/**
 * A rainy evening by the canal. An old stone bridge, the houses on the far bank with their lamps lit, and wet stones that
 * give back the light. The mist under the arch is pale, so a black kitten stands out against it. Once she has a name, the
 * rain is over: the sky opens near the roofs, and the water lies still.
 */
const FAR = 2000;
/** Where the lines of the picture run together, the edge of the stones she sits on, and the arch. */
const EYE: Pt = [112, 84], EDGE = 24, ARCH = { x: 130, y: 20, r: 236 }, DEEP = 0.72, PIER = -338;
const inward = ([x, y]: Pt, k: number): Pt => [EYE[0] + (x - EYE[0]) * k, EYE[1] + (y - EYE[1]) * k];
const onArch = (a: number, r: number): Pt => [ARCH.x + Math.cos(a) * r, ARCH.y + Math.sin(a) * r];
/** The opening of the arch, or of its far end, down to the water. */
const mouth = (k: number, r = ARCH.r): string => {
  const [l, b] = inward([ARCH.x - r, 4], k), [e] = inward([ARCH.x + r, 4], k), [, s] = inward([0, ARCH.y], k), q = s1(r * k);
  return `M${at(l, b)}L${at(l, s)}A${q} ${q} 0 0 1 ${at(e, s)}L${at(e, b)}Z`;
};
/** The top of the bridge: a slow hump. */
const ridge = (x: number) => 392 + 104 * (1 - Math.exp(-Math.max(0, x - PIER) / 190)) + Math.max(0, x - 400) * 0.02;
const along = (x0: number, x1: number, up: number, by = 24): Pt[] => steps(x0, x1, by).map((x): Pt => [x, ridge(x) + up]);

const AIR = {
  rain: { bands: ['#7B8C94', '#84959C', '#8D9DA3', '#97A5A9', '#A3AEAE', '#AFB7B2'], cloud: '#74858D', lit: '#93A2A7', high: '#687A83', haze: '#93A2A7', mist: ['#C7D0CE', '#D5DAD2', '#E3E1D1'], water: '#4D5E67' },
  calm: { bands: ['#88A0AA', '#96ABB1', '#A7B7B7', '#BAC3B9', '#D2CDB4', '#E8D5AA'], cloud: '#8DA1A9', lit: '#DCCFB2', high: '#7D939D', haze: '#B1B8AC', mist: ['#D6DACD', '#E6E0C6', '#F4E3B8'], water: '#5C7078' },
} as const;
type Air = (typeof AIR)[keyof typeof AIR];

function sky(a: Air): Art {
  const r = dice(5), out: Art = [slab(-FAR, 40, FAR, 3200, a.bands[0])], lit = new Heap(), body = new Heap(), marks = new Heap();
  [1480, 1040, 790, 600, 450].forEach((y, i) => out.push(fill(`M${at(-FAR, 40)}L${smooth(steps(-FAR, FAR, 250).map((x): Pt => [x, y + Math.sin(x * 0.0042 + i * 2) * 24 + r.off(18)]), false).slice(1)}L${at(FAR, 40)}Z`, a.bands[i + 1])));
  for (const [x, y, w, t, high] of [[-60, 2260, 470, 120, 1], [-640, 2080, 360, 96, 1], [560, 1940, 420, 110, 1], [-250, 1760, 330, 86, 1], [300, 1560, 300, 76, 1], [-560, 1430, 320, 78, 0], [820, 1420, 330, 84, 1], [70, 1230, 270, 66, 0], [-900, 1180, 300, 74, 0], [510, 1080, 250, 58, 0], [-330, 1010, 220, 50, 0], [960, 960, 300, 64, 0], [-40, 880, 150, 32, 0], [-640, 850, 190, 42, 0], [330, 830, 140, 28, 0], [660, 790, 170, 34, 0]] as const) {
    const d = cloud(r, x, y, w, t, 7 + Math.round(w / 110)), tone = high ? a.high : a.cloud;
    lit.cut(mix(tone, a.lit, 0.62), cloud(r, x + w * 0.16, y + t * 0.34, w * 0.72, t * 0.94, 6)); body.cut(tone, d);
    marks.ink(mix(tone, a.lit, 0.5), 2.2, dashes(r, 4, x - w * 0.6, x + w * 0.6, y + t * 0.06, y + t * 0.5, [w * 0.06, w * 0.2])); marks.ink(mix(tone, '#4E5F68', 0.26), 2.2, dashes(r, 3, x - w * 0.66, x + w * 0.66, y - t * 0.06, y + t * 0.1, [w * 0.1, w * 0.26]));
  }
  return [...out, ...lit.art(), ...body.art(), ...marks.art()];
}

/** What looks over the bridge: roofs, a church with its clock, and trees with the last of their leaves. */
function beyond(a: Air): Art {
  const r = dice(9), b = new Heap(), near = mix('#6C7C84', a.haze, 0.3), c = new Heap(), houses: House[] = [
    { x: -322, w: 84, top: 470, wall: '#6E7F87', gable: 'bell', lit: [1] }, { x: -236, w: 98, top: 512, wall: '#85786B', gable: 'steps', lit: [0] }, { x: -138, w: 82, top: 556, wall: '#71828A', gable: 'roof', lit: [1] },
    { x: 24, w: 100, top: 548, wall: '#7B8A8C', gable: 'steps', lit: [1, 99] }, { x: 126, w: 84, top: 520, wall: '#85786B', gable: 'roof' }, { x: 210, w: 76, top: 560, wall: '#6E7F87', gable: 'bell', lit: [0] },
    { x: 420, w: 92, top: 566, wall: '#85786B', gable: 'bell', lit: [1] }, { x: 514, w: 104, top: 530, wall: '#71828A', gable: 'steps' }, { x: 620, w: 86, top: 580, wall: '#7B8A8C', gable: 'roof', lit: [0] }, { x: 708, w: 98, top: 544, wall: '#6E7F87', gable: 'bell' }, { x: 808, w: 90, top: 574, wall: '#85786B', gable: 'steps', lit: [1] }, { x: 900, w: 108, top: 540, wall: '#71828A', gable: 'roof' }, { x: 1010, w: 92, top: 570, wall: '#7B8A8C', gable: 'bell' }, { x: 1104, w: 110, top: 552, wall: '#85786B', gable: 'steps' },
  ];
  // The church.
  c.cut(mix('#77889A', a.haze, 0.5), `${block(292, 300, 358, 690)}${shape([[284, 690], [366, 690], [366, 699], [284, 699]])}${shape([[292, 699], [358, 699], [325, 858]])}`); c.cut(mix('#77889A', a.haze, 0.3), `${block(346, 300, 358, 690)}${shape([[330, 699], [358, 699], [325, 858]])}`);
  c.cut(mix('#4C5B63', a.haze, 0.45), `M${at(312, 590)}L${at(312, 622)}A13 13 0 0 1 ${at(338, 622)}L${at(338, 590)}Z`); c.ink(mix('#DDE2DC', a.haze, 0.5), 2, `${stroke([325, 858], [325, 884])}${stroke([317, 874], [333, 874])}${stroke([292, 640], [346, 640])}${stroke([292, 574], [346, 574])}${stroke([313, 598], [337, 598])}${stroke([313, 606], [337, 606])}${stroke([313, 614], [337, 614])}`);
  for (const [x, y, s] of [[-276, 470, 0.9], [392, 556, 1.2], [1000, 580, 1.3]] as const) {
    b.ink(near, 8 * s, stroke([x, y - 90 * s], [x + 2, y + 20 * s])); b.ink(near, 4 * s, [[-36, 74], [-16, 96], [8, 106], [30, 86], [46, 54], [-48, 42]].map(([u, v]) => `M${at(x + 1, y + 2 * s)}Q${at(x + u * 0.3 * s, y + v * 0.6 * s)} ${at(x + u * s, y + v * s)}`).join('')); b.ink(near, 2 * s, [[-36, 74, -52, 92], [-16, 96, -24, 120], [8, 106, 22, 124], [30, 86, 50, 104], [46, 54, 66, 62], [-26, 60, -12, 82], [20, 64, 18, 92]].map(([u, v, p, q]) => stroke([x + u * s, y + v * s], [x + p * s, y + q * s])).join(''));
    for (let i = 0; i < 74; i++) { const q = r.in(0, Math.PI * 2), d = Math.sqrt(r()) * 66 * s; b.cut(mix(r.one(['#B98A4A', '#A9793F', '#8E8B66', '#7F8C74']), a.haze, 0.38), leaf(x + Math.cos(q) * d * 1.05, y + 74 * s + Math.sin(q) * d * 0.8, 12 * s, 6.4 * s, r.in(0, 360))); }
  }
  return [...c.art(), dot(325, -664, 15, '#F3DFA9'), line(`${stroke([325, 664], [325, 674])}${stroke([325, 664], [332, 660])}`, '#6A7A82', 2.2), ...street(r, 266, houses, { trim: '#B3BBB5', deep: '#74858D', glass: '#5C6C75', haze: [a.haze, 0.5] }), ...b.art()];
}

function bank(a: Air): Art {
  const r = dice(14), q = new Heap();
  const row: House[] = [
    { x: -468, w: 118, top: 330, wall: '#70828A', gable: 'steps', lit: [1, 10, 99], door: '#7C3B25', blooms: true }, { x: -572, w: 104, top: 288, wall: '#8A7A6B', gable: 'bell', lit: [11, 50], door: '#4F6350', shutters: '#5C6E60' },
    { x: -682, w: 110, top: 350, wall: '#63757D', gable: 'roof', lit: [0, 12, 21], door: '#A65A2B', blooms: true }, { x: -786, w: 104, top: 306, wall: '#7D8D90', gable: 'steps', lit: [10], door: '#3F4F57' }, { x: -896, w: 110, top: 340, wall: '#8A7A6B', gable: 'bell', lit: [1, 22], door: '#7C3B25', shutters: '#55676F' },
    { x: -1008, w: 112, top: 296, wall: '#70828A', gable: 'roof', lit: [12, 50], door: '#4F6350' }, { x: -1126, w: 118, top: 348, wall: '#7D8D90', gable: 'steps', lit: [0, 11], door: '#A65A2B', blooms: true }, { x: -1238, w: 112, top: 308, wall: '#8A7A6B', gable: 'bell', lit: [10], door: '#3F4F57' }, { x: -1354, w: 116, top: 334, wall: '#63757D', gable: 'roof', lit: [1], door: '#7C3B25' },
  ];
  const houses = street(r, 98, row, { trim: '#B3BBB5', deep: '#4D5D65', glass: '#46555D', haze: [a.haze, 0.08] });
  // The quay they stand on, with a tree, two lamps and a bicycle.
  q.cut('#55666E', block(-FAR, 26, PIER, 98)); courses(r, -1200, PIER - 6, [30, 46, 62, 78, 91], [30, 58], (x0, y0, x1, y1) => q.cut(r.one(['#62737B', '#6A7B82', '#5C6D75']), rough(r, x0 + 1.8, y0 + 1.8, Math.min(x1, PIER) - 1, y1 - 1, 0.9), 1.6)); q.cut('#98A5A6', block(-FAR, 91, PIER, 99)); q.ink('#C5CDCA', 1.6, dashes(r, 24, -1200, PIER - 10, 96.5, 97.2, [18, 60])); q.cut('#46565E', block(-FAR, 26, PIER, 33));
  for (const x of [-632, -1090]) { const t = mix('#4E4A41', a.haze, 0.14); q.ink(t, 7, stroke([x, 98], [x + 1, 176])); q.ink(t, 3.4, [[-26, 226], [-8, 244], [14, 246], [30, 220], [40, 196], [-38, 196]].map(([u, v]) => `M${at(x + 1, 166)}Q${at(x + u * 0.3, 150 + (v - 150) * 0.6)} ${at(x + u, v)}`).join('')); for (let i = 0; i < 84; i++) { const k = r.in(0, Math.PI * 2), d = Math.sqrt(r()) * 52; q.cut(mix(r.one(['#B9802F', '#A9692C', '#8A8A55', '#C4973F']), a.haze, 0.12), leaf(x + Math.cos(k) * d, 220 + Math.sin(k) * d * 0.74, 10, 5.6, r.in(0, 360))); } }
  const bx = -428; q.ink('#33424A', 2.4, `M${at(bx + 13, 112)}A13 13 0 1 0 ${at(bx - 13, 112)}A13 13 0 1 0 ${at(bx + 13, 112)}M${at(bx + 53, 112)}A13 13 0 1 0 ${at(bx + 27, 112)}A13 13 0 1 0 ${at(bx + 53, 112)}`); q.ink('#8E2F23', 3, `${stroke([bx, 112], [bx + 11, 133], [bx + 32, 133], [bx + 18, 112], [bx, 112])}${stroke([bx + 40, 112], [bx + 31, 139])}${stroke([bx + 18, 112], [bx + 9, 137])}`); q.ink('#33424A', 2.6, `${stroke([bx + 31, 139], [bx + 38, 142])}${stroke([bx + 16, 110], [bx + 20, 114])}`); q.ink('#5A3A20', 4, stroke([bx + 4, 139], [bx + 14, 139])); q.cut('#B98049', block(bx + 34, 128, bx + 47, 138), 1.5); q.ink('#8A5C31', 1.2, `${stroke([bx + 35, 131.5], [bx + 46, 131.5])}${stroke([bx + 35, 134.8], [bx + 46, 134.8])}`);
  return [...houses, ...q.art(), ...halo(-516, 186, 46, C.amber[1], 0.12), ...halo(-858, 186, 46, C.amber[1], 0.12), ...lamps([[-516, 99, 74], [-858, 99, 74]])];
}

/** Under the arch: the vault, and at its end the canal running on into the mist. */
function under(a: Air): Art {
  const r = dice(21), v = new Heap(), rows = [1, 0.93, 0.86, 0.79, DEEP];
  for (let j = 0; j < 4; j++) for (let i = 0, n = 27; i < n; i++) {
    const s = (j % 2) * 0.5, a0 = (Math.PI * (i + s)) / n, a1 = (Math.PI * (i + 1 + s)) / n, p = (q: number, k: number) => inward(onArch(q, ARCH.r), k);
    if (a1 > Math.PI + 0.02) continue;
    v.cut(mix(r.one(['#404E56', '#45535B', '#4A5961']), a.mist[0], j * 0.085), shape([p(a0 + 0.008, rows[j]), p(a1 - 0.008, rows[j]), p(a1 - 0.008, rows[j + 1] + 0.006), p(a0 + 0.008, rows[j + 1] + 0.006)]), 1.4);
  }
  // Light thrown up from the water, in broken bows along the vault.
  const glint = Array.from({ length: 26 }, (_, i) => { const k = [0.96, 0.9, 0.83, 0.76][i % 4], b = (i % 2 ? 0.08 : 2.3) + r() * 0.72, l = r.in(0.06, 0.16), q = s1(ARCH.r * k); return `M${at(...inward(onArch(b, ARCH.r), k))}A${q} ${q} 0 0 0 ${at(...inward(onArch(b + l, ARCH.r), k))}`; }).join('');

  const w = 84, f = new Heap(), near = mix('#8FA0A4', a.mist[0], 0.4), back = mix('#8FA0A4', a.mist[1], 0.66), lights = new Heap();
  // The far bank: poplars, a row of roofs, another bridge. Each layer is closer to the colour of the mist.
  for (const [x, y, s] of [[24, 168, 1.1], [42, 184, 1.25], [60, 162, 1], [214, 176, 1.15], [232, 190, 1.3], [250, 170, 1.1]] as const) { f.cut(back, `M${at(x - 9 * s, w)}C${at(x - 13 * s, w + 30)} ${at(x - 9 * s, y - 12)} ${at(x, y)}C${at(x + 9 * s, y - 12)} ${at(x + 13 * s, w + 30)} ${at(x + 9 * s, w)}Z`); f.ink(mix(back, a.mist[2], 0.5), 1.4, `${ticks(r, x - 1, w + 34, 3, 8, 5)}${ticks(r, x, w + 54, 2, 7, 5)}`, 0.9); }
  for (const [x, d, y, e] of [[-42, 34, 128, 0], [-10, 28, 116, 1], [18, 30, 132, 0], [262, 30, 118, 1], [290, 34, 130, 0], [322, 30, 116, 0]] as const) {
    f.cut(near, `${block(x - d / 2, w, x + d / 2, y)}${e ? shape([[x - d / 2 - 2, y], [x, y + 20], [x + d / 2 + 2, y]]) : shape([[x - d / 2, y], [x - d / 2, y + 5], [x - d * 0.3, y + 5], [x - d * 0.3, y + 11], [x - d * 0.12, y + 11], [x - d * 0.12, y + 17], [x + d * 0.12, y + 17], [x + d * 0.12, y + 11], [x + d * 0.3, y + 11], [x + d * 0.3, y + 5], [x + d / 2, y + 5], [x + d / 2, y]])}${block(x + d * 0.24, y, x + d * 0.36, y + 22)}`);
    f.cut(mix(near, a.mist[2], 0.55), steps(w + 8, y - 12, 15).map((q) => [-0.26, 0.16].map((u) => block(x + u * d - 2, q, x + u * d + 3.4, q + 8)).join('')).join('')); f.cut(mix(near, '#5F7078', 0.35), block(x - 3, w, x + 3, w + 7));
  }
  lights.cut(C.amber[1], `${block(-15, 99, -10, 107)}${block(261, 99, 266, 107)}${block(13.2, 107, 18.6, 115)}`); lights.cut(C.amber[2], `${block(-14, 103, -11, 106)}${block(262, 103, 265, 106)}`);
  const far = `M${at(70, w)}L${at(74, 99)}Q${at(138, 130)} ${at(202, 99)}L${at(206, w)}L${at(184, w)}A46 32 0 0 0 ${at(92, w)}Z`, span = mix('#8798A0', a.mist[0], 0.25);
  const view: Art = [
    fill(mouth(DEEP), a.mist[0]), oval(150, -128, 178, 72, a.mist[1]), oval(156, -106, 132, 46, a.mist[2]),
    ...f.art(), fill(far, span), line(`${stroke([84, 106], [80, 99])}${[96, 112, 128, 144, 160, 176, 190].map((x) => stroke([x, 108 + 5 * (1 - ((x - 138) / 60) ** 2)], [x, 102 + 5 * (1 - ((x - 138) / 60) ** 2)])).join('')}`, mix(span, '#5F7078', 0.35), 1.6), line(`M${at(70, 101)}Q${at(138, 132)} ${at(206, 101)}`, mix(span, '#FFFFFF', 0.4), 2.6), ...lights.art(),
    // Mist, in long flat drifts.
    ...([[96, 92, 150, 7, 0.55], [214, 99, 104, 5, 0.5], [60, 122, 84, 5, 0.34], [214, 138, 70, 4.6, 0.34], [130, 152, 96, 4.4, 0.3]] as const).map(([x, y, u, b, o]) => oval(x, -y, u, b, mix(a.mist[1], '#FFFFFF', 0.3), o)),
    slab(-60, 82.6, 330, 85, mix(near, '#5F7078', 0.3)),
  ];
  return [fill(mouth(1), '#36434B'), ...v.art(), line(glint, mix('#B9C7C8', a.mist[2], 0.3), 2, { o: 0.42 }), group([...view, ...mirror(a)], undefined, { clip: mouth(DEEP) }), line(mouth(DEEP).replace(/Z$/, '').replace(/^M[^L]*L/, 'M'), mix('#9AABAE', a.mist[1], 0.3), 2.4, { o: 0.8 })];
}

/** The water under the arch gives the far bank back, broken by ripples that widen as they come nearer. */
function mirror(a: Air): Art {
  const r = dice(58), h = new Heap(), near = mix('#8FA0A4', a.mist[0], 0.5), down = (d: string) => h.cut(mix(near, a.water, 0.1), d);
  h.cut(mix(a.mist[0], a.water, 0.16), block(-60, 20, 330, 84)); h.cut(mix(a.mist[0], a.water, 0.3), smooth([[-70, 20], [-70, 50], [-10, 47], [60, 52], [130, 48], [210, 53], [280, 48], [340, 52], [340, 20]])); h.cut(mix(a.mist[0], a.water, 0.42), smooth([[-70, 14], [-70, 34], [0, 32], [80, 36], [150, 32], [230, 36], [340, 33], [340, 14]]));
  // Each thing on the bank hangs upside down in the water, its edges pulled sideways.
  for (const [x, d, l] of [[-42, 30, 34], [-10, 26, 27], [18, 26, 36], [262, 26, 27], [290, 30, 35], [322, 26, 26]] as const) down(smooth([[x - d / 2, 84], [x - d / 2 - 2, 84 - l * 0.4], [x - d / 2 + 3, 84 - l * 0.7], [x - d * 0.2, 84 - l], [x + d * 0.24, 84 - l * 0.92], [x + d / 2 - 2, 84 - l * 0.66], [x + d / 2 + 2, 84 - l * 0.34], [x + d / 2, 84]]));
  down(`M${at(70, 84)}Q${at(82, 64)} ${at(138, 56)}Q${at(194, 64)} ${at(206, 84)}L${at(184, 84)}Q${at(138, 60)} ${at(92, 84)}Z`);
  const wave = (y: number, spread: number, n: number, f: string, w: number, x = 138) => h.ink(f, w, Array.from({ length: n }, () => { const l = r.in(0.12, 0.42) * spread, m = x + r.off(spread * 0.5); return stroke([m - l / 2, y + r.off(1.6)], [m + l / 2, y + r.off(1.6) * 0]); }).join(''));
  steps(24, 80, 3.5).forEach((y, i) => { const k = (84 - y) / 60; wave(y, 46 + 120 * k, 3, mix(a.mist[2], '#FFFFFF', 0.25), 2.4); if (i % 2) wave(y + 1.6, 380, 3, mix(a.mist[0], a.water, 0.5), 1.8); if (i % 3 === 0) wave(y, 400, 3, mix(a.mist[1], '#FFFFFF', 0.3), 1.6); });
  for (const x of [-12, 16, 263]) h.ink(C.amber[1], 2.2, [78, 72, 66, 59, 51, 43].map((y, i) => stroke([x - 3.6 - i * 0.5 + r.off(1.4), y], [x + 3.6 + i * 0.5 + r.off(1.4), y])).join(''), 0.85);
  return h.art();
}

const STONE = ['#56666E', '#5C6C74', '#62737A', '#687980', '#516169'], JOINT = '#424F57';
/** The bridge itself, stone by stone. */
function bridge(a: Air): Art {
  const r = dice(33), h = new Heap(), marks = new Heap(), hole = (x: number, y: number) => Math.hypot(x - ARCH.x, Math.max(0, y - ARCH.y)) < ARCH.r + 22;
  const face = `M${at(PIER, 20)}L${smooth(along(PIER, 1360, 0, 60), false).slice(1)}L${at(FAR, 530)}L${at(FAR, 20)}Z`;
  courses(r, PIER + 34, 1300, [24, ...steps(50, 560, 30)], [44, 88], (x0, y0, c, y1, row) => {
    const x = Math.max(x0, PIER + 34), m = (x + c) / 2, tl = Math.min(y1, ridge(x) - 38), tr = Math.min(y1, ridge(c) - 38), top = Math.min(tl, tr);
    if (c - x < 12 || Math.max(tl, tr) < y0 + 7 || hole(m, (y0 + y1) / 2)) return;
    const low = y0 < 80, tone = low ? mix(r.one(STONE), '#3A4A4A', 0.3) : step(r.one(STONE), mix(a.haze, '#62737A', 0.4), (y0 - 200) / 900, 4);
    h.cut(tone, shape([[x + 2.4 + r.off(1.2), y0 + 2.4 + r.off(1.2)], [c - 1.6 + r.off(1.2), y0 + 2.4 + r.off(1.2)], [c - 1.6 + r.off(1.2), Math.max(y0 + 3, tr - 1.6 + r.off(1.2))], [x + 2.4 + r.off(1.2), Math.max(y0 + 3, tl - 1.6 + r.off(1.2))]]), 3);
    if (c - x < 26 || top - y0 < 18) return;
    const k = r();
    if (k < 0.42) marks.ink('#8A9BA1', 1.6, stroke([x + 7, top - 4.4], [Math.max(x + 16, x + (c - x) * r.in(0.35, 0.8)), top - 4.4]), 0.6);
    if (k > 0.3 && k < 0.5) marks.ink('#3F4D55', 1.7, ticks(r, r.in(x + 14, c - 14), y0 + 9, r() > 0.5 ? 3 : 4, 6.5, 5));
    if (k > 0.8) marks.ink('#8A9BA1', 1.5, ticks(r, r.in(x + 14, c - 14), y0 + 9, 3, 5.5, 5), 0.7);
    if (k > 0.52 && k < 0.6) { const q = r.in(x + 10, c - 10); marks.ink('#3F4D55', 1.5, stroke([q, top - 2], [q + 3, top - 9], [q - 1, top - 14], [q + 2, top - 20])); }
  });
  // The pier at its end: long and short corner stones, a cap, and a stone ball.
  const top = 438; h.cut('#4A5961', block(PIER - 12, 20, PIER + 32, top)); steps(22, top - 30, 30).forEach((y, i) => { const e = i % 2 ? 0 : 6; h.cut(r.one(['#74858C', '#7C8D93', '#6D7E86']), rough(r, PIER - 11 - e, y + 1.6, PIER + 31 + e, y + 28.6, 0.9), 2.6); marks.ink('#A9B5B6', 1.7, stroke([PIER - 5 - e, y + 25], [PIER + r.in(4, 22), y + 25]), 0.75); if (i % 3 === 1) marks.ink('#4A5961', 1.7, ticks(r, PIER + r.in(2, 18), y + 8, 3, 6, 5)); });
  // Wedge stones round the arch, and the one that holds them, with a paw cut in it.
  const ring = new Heap(), lit = new Heap(), n = 27;
  for (let i = 0; i < n; i++) {
    const a0 = (Math.PI * i) / n + 0.007, a1 = (Math.PI * (i + 1)) / n - 0.007, key = i === (n - 1) / 2, out = ARCH.r + (key ? 62 : i % 2 ? 46 : 39), low = i < 2 || i > n - 3, tone = key ? '#8C9BA0' : low ? r.one(['#5F7077', '#66777E']) : r.one(['#6F8087', '#77888F', '#7F9096']);
    ring.cut(tone, shape([onArch(a0, ARCH.r + 1.5), onArch(a1, ARCH.r + 1.5), onArch(a1, out), onArch(a0, out)]), 2.6);
    ring.cut('#5B6B73', shape([onArch(a0 + 0.004, ARCH.r + 1.5), onArch(a1 - 0.004, ARCH.r + 1.5), onArch(a1 - 0.004, ARCH.r + 7), onArch(a0 + 0.004, ARCH.r + 7)]), 0, 0.7);
    lit.ink('#B4C0C0', 1.8, stroke(onArch(a0 + 0.018, out - 4), onArch(a0 + (a1 - a0) * r.in(0.5, 0.86), out - 4)), low ? 0.4 : 0.85);
    if (!key && i % 2 === 0) { const p = onArch((a0 + a1) / 2, ARCH.r + 20); lit.ink('#4B5A62', 1.7, ticks(r, p[0], p[1] - 3, 3, 5.4, 4.6)); }
  }
  const [kx, ky] = onArch(Math.PI / 2, ARCH.r + 30), pad = '#5B6B73';
  // A band under the wall at the top, the wall, and its flat cap stones.
  const cap = new Heap(), band = (lo: number, hi: number) => `M${at(PIER + 30, ridge(PIER + 30) + lo)}L${smooth(along(PIER + 30, 1360, lo, 60), false).slice(1)}L${smooth(along(PIER + 30, 1360, hi, 60).reverse(), false).slice(1)}Z`;
  cap.cut('#3F4D55', band(-37, -30)); cap.cut('#7F9096', band(-31, -21)); cap.cut('#53636B', band(-21, 1));
  for (let x = PIER + 32; x < 1300;) { const w = r.in(24, 40); cap.cut(r.one(['#63747B', '#5D6E76', '#697A81']), shape([[x + 1.2, ridge(x) - 19], [x + w - 1.2, ridge(x + w) - 19], [x + w - 1.2, ridge(x + w) - 1], [x + 1.2, ridge(x) - 1]]), 2); x += w; }
  for (let x = PIER + 30; x < 1300;) { const w = r.in(54, 84); cap.cut(r.one(['#8D9CA1', '#96A4A8', '#86969C']), shape([[x + 1.4, ridge(x) + 1], [x + w - 1.4, ridge(x + w) + 1], [x + w - 1.4, ridge(x + w) + 15], [x + 1.4, ridge(x) + 15]]), 2.4); cap.ink('#C9D1CE', 1.9, stroke([x + 6, ridge(x + 6) + 12.6], [x + w * r.in(0.4, 0.9), ridge(x + w * 0.7) + 12.6]), 0.85); x += w; }
  cap.cut('#8D9CA1', `${block(PIER - 20, top, PIER + 40, top + 12)}`, 2.4); cap.cut('#77888F', shape([[PIER - 12, top + 13], [PIER + 32, top + 13], [PIER + 20, top + 22], [PIER, top + 22]]), 2); cap.ink('#C9D1CE', 1.9, stroke([PIER - 14, top + 9.4], [PIER + 20, top + 9.4]));
  return [
    { k: 'p', d: face, f: JOINT }, ...h.art(), ...marks.art(), ...under(a), ...ring.art(), ...lit.art(),
    group([fill('M0 -2C5 -2 8 2.4 7 5.4C6.2 8 2.8 7 0 7C-2.8 7 -6.2 8 -7 5.4C-8 2.4 -5 -2 0 -2Z', pad), oval(-8, -3.6, 2.5, 3.3, pad), oval(-3, -7.6, 2.6, 3.6, pad), oval(3, -7.6, 2.6, 3.6, pad), oval(8, -3.6, 2.5, 3.3, pad)], move(kx, -ky, 0, 1.15)), ...cap.art(),
    dot(PIER + 10, -(top + 38), 17, '#84949A'), fill(`M${at(PIER + 10, top + 21)}A17 17 0 0 0 ${at(PIER + 18, top + 53)}A22 22 0 0 1 ${at(PIER + 10, top + 21)}Z`, '#66777E'), line(`M${at(PIER - 1, top + 41)}Q${at(PIER, top + 48)} ${at(PIER + 7, top + 50)}`, '#C9D1CE', 2.2),
    // An iron ring to tie a boat to, and the plates that hold the wall together.
    line(`M${at(-214, 92)}m-9 7a9 9 0 1 0 18 0a9 9 0 1 0 -18 0`, '#2F3B42', 3), dot(-214, -94, 3.6, '#2F3B42'), line([[-196, 320], [-70, 352]].map(([x, y]) => `${stroke([x - 8, y - 11], [x + 8, y + 11])}${stroke([x + 8, y - 11], [x - 8, y + 11])}`).join(''), '#36434B', 3.4),
  ];
}

/** Her own light, thrown up on the underside of the bridge. */
export function underArch(v: number): Art {
  if (v < 0.05) return [];
  const bow = (from: number, to: number, out: number, deep: number) => { const a = onArch(from, ARCH.r * out), b = onArch(to, ARCH.r * out), c = inward(onArch(to, ARCH.r), deep), d = inward(onArch(from, ARCH.r), deep), q = s1(ARCH.r * out), k = s1(ARCH.r * deep); return `M${at(...a)}A${q} ${q} 0 0 0 ${at(...b)}L${at(...c)}A${k} ${k} 0 0 1 ${at(...d)}Z`; };
  return [fill(bow(0.1, 3.04, 1, DEEP + 0.01), C.amber[1], Math.round(v * 20) / 100), fill(bow(0.62, 2.72, 0.985, 0.79), C.amber[1], Math.round(v * 24) / 100), fill(bow(1.06, 2.4, 0.97, 0.84), C.amber[2], Math.round(v * 26) / 100)];
}

/** What grows on old stone. */
function green(): Art {
  const r = dice(47), h = new Heap(), dark = new Heap(), tones = ['#44593F', '#52694A', '#617B54', '#768F62'];
  const trail = (x: number, top: number, long: number, sway: number) => { const pts = steps(0, 1, 0.125).map((u): Pt => [x + Math.sin(u * 4 + x) * sway * u, top - long * u]); dark.ink('#37463A', 2, smooth(pts, false)); for (let i = 0; i < long / 6.4; i++) { const u = (i + r()) / (long / 6.4), p = pts[Math.min(8, Math.floor(u * 8))], s = 8.8 * (1 - u * 0.48) * r.in(0.78, 1.15), q: Pt = [p[0] + r.off(9), top - long * u + r.off(4)], deg = r.off(40); dark.cut('#37463A', ivy(q[0] + 1.6, q[1] - 2.2, s, deg), 0.8, 0.5); h.cut(tones[Math.min(3, Math.floor(r() * 3 + u * 1.2))], ivy(...q, s, deg), 0.8); } };
  for (const [x, l, s] of [[258, 62, 9], [274, 104, 11], [290, 138, 12], [306, 96, 9], [322, 118, 11], [338, 164, 14], [356, 96, 10], [374, 134, 12], [394, 80, 8], [414, 112, 11], [436, 72, 8], [458, 92, 10], [480, 54, 8], [500, 40, 6], [PIER - 8, 128, 9], [PIER + 6, 92, 8], [PIER + 22, 142, 10], [PIER + 40, 70, 8], [PIER + 58, 40, 6]] as const) trail(x, (x < 0 ? Math.max(ridge(x) + 10, 434) : ridge(x) + 10), l, s);
  for (let i = 0; i < 120; i++) { const x = i < 84 ? r.in(244, 512) : r.in(PIER - 16, PIER + 66), y = (i < 84 ? ridge(x) : x < PIER + 42 ? 438 : ridge(x)) + r.in(-8, 22), s = r.in(7, 11.5), g = r.off(60); dark.cut('#37463A', ivy(x + 1.6, y - 2.4, s, g), 0.8, 0.5); h.cut(r.one(tones), ivy(x, y, s, g), 0.8); }
  h.ink('#A9BC8E', 1.2, Array.from({ length: 40 }, () => { const x = r() > 0.25 ? r.in(250, 500) : r.in(PIER - 8, PIER + 50), y = (x < 0 ? 440 : ridge(x)) + r.in(-50, 16); return stroke([x, y + 3], [x + r.off(1.5), y - 3.4]); }).join(''), 0.75);
  // Moss low on the wall, and ferns where the arch meets the water.
  for (const [x, y, w] of [[-290, 26, 22], [-236, 28, 16], [-176, 25, 24], [-146, 27, 14], [392, 27, 20], [440, 25, 24], [508, 27, 18]] as const) { h.cut('#4D6149', blob(r, x, y, w, 7, 9, 0.24)); h.ink('#6E875C', 1.5, ticks(r, x, y - 1, Math.round(w / 4), 4, 5)); }
  for (const [x, y, e] of [[-118, 27, 1], [-134, 26, 1], [378, 27, -1], [394, 26, -1]] as const) for (const g of [-62, -38, -14, 10, 34, 58]) { const l = r.in(18, 32), k = g + e * 8, c = r.off(3), q = (k * Math.PI) / 180; h.cut(r.one(tones.slice(1)), leaf(x, y, l, 6.4, k, c)); h.ink('#9DB184', 0.9, stroke([x + Math.sin(q) * 4, y + Math.cos(q) * 4], [x + Math.sin(q) * l * 0.8, y + Math.cos(q) * l * 0.8])); }
  return [...dark.art(), ...h.art()];
}

/** The lamp on the bridge, and two pigeons who have seen everything. */
function lamp(): Art {
  const x = -52, y = ridge(x) + 15, bird = (bx: number, e: 1 | -1): Node => group([line('M0 6L0 12M4 6L4 12M-2 12L2 12M2 12L6 12', '#B0694A', 1.5), fill('M-13 2C-10 -10 2 -12 9 -6C12 -4 13 -1 12 2C6 7 -6 7 -13 2Z', '#7E8E95'), dot(10.5, -9.5, 4.8, '#66767E'), fill('M6 -7Q11 -3 14 -6L13 -3Q9 0 6 -3Z', '#8FA889'), fill('M15 -10L20 -8.4L15 -7.4Z', C.mustard), fill('M-13 2L-24 5.4L-11 6Z', '#5B6B73'), fill('M-11 0Q-3 -8 6 -2Q0 5 -11 3Z', '#94A3A8'), line('M-7 2L2 2.4M-4 -0.6L4 0', '#5B6B73', 1.3), dot(11.6, -10.4, 1.1, C.ink)], move(bx, -ridge(bx) - 27, 0, e * 1.1, 1.1));
  return [...halo(x, y + 142, 118, C.amber[1], 0.085, 3), ...lamps([[x, y, 122]]), bird(-196, 1), bird(-154, -1)];
}

/** The canal on the near side: dark, with the lit windows drawn out into broken stripes. */
function water(a: Air): Art {
  const r = dice(52), h = new Heap();
  h.cut(a.water, block(-FAR, -40, FAR, 48)); h.cut(mix(a.water, '#22313A', 0.3), block(PIER - 12, 20, FAR, 48)); h.ink(mix(a.water, a.mist[0], 0.16), 3, dashes(r, 46, -1200, PIER, 24, 46, [20, 90])); h.ink(mix(a.water, '#22313A', 0.3), 2.6, dashes(r, 30, -1200, PIER, 22, 46, [16, 70])); h.ink(mix(a.water, a.mist[1], 0.55), 1.8, dashes(r, 22, -1100, PIER, 25, 45, [10, 40]));
  h.ink(mix(a.water, a.mist[0], 0.2), 2.2, dashes(r, 16, PIER, -110, 25, 40, [12, 46]));
  for (const [x, w] of [[-516, 12], [-446, 16], [-410, 16], [-640, 12], [-662, 15], [-858, 12], [-742, 14], [-968, 14], [-1090, 15]] as const) h.ink(C.amber[1], 2.6, [44, 39, 34, 29].map((y, i) => stroke([x - w / 2 + r.off(3) + i, y], [x + w / 2 + r.off(3) - i * 0.6, y])).join(''), 0.85);
  return h.art();
}

/** A page from a book, folded into a boat. It has come a long way. */
const boat = (x: number, y: number): Node => group([
  line('M-34 4L-20 4M22 4.4L40 4.4M-26 7L6 7', '#8FA0A6', 1.7), fill('M-25 -11L25 -11L15 3L-15 3Z', '#F6ECD2'), fill('M-25 -11L0 -9L-15 3Z', '#DFD0AC'), fill('M25 -11L0 -9L15 3Z', '#E9DCBC'), fill('M0 -9L-13 -11L0 -31L13 -11Z', '#FBF4E0'), fill('M0 -31L13 -11L0 -9Z', '#E3D5B2'), line('M-6 -14L-1 -14.6M-5 -17.6L-1 -18M-3.4 -21L-1 -21.2M-12 -5.4L-5 -5M-10 -2L-4 -1.7M6 -5L13 -5.6', '#A79B7E', 1.1),
], move(x, -y, -3, 0.95));

/** The stones she sits on. They are wet, so they shine where the light comes through the arch. */
function stones(a: Air): Art {
  const r = dice(64), h = new Heap(), marks = new Heap(), grow = 1.22, row = (j: number) => EYE[1] - 60 * grow ** j, wide = 64;
  const wet = (x: number, y: number) => { const s = (EYE[1] - y) / 60, u = (x - EYE[0]) / s; return Math.exp(-(((u - 14) / 128) ** 2)); };
  for (let j = 0; j < 17; j++) {
    const t = row(j), b = row(j + 1), st = (EYE[1] - t) / 60, sb = (EYE[1] - b) / 60;
    for (let u = -1300 / st - r.in(0, wide); u < 1300 / st;) {
      const w = wide * (j === 0 ? 1.7 : 1) * r.in(0.62, 1.34), g = 1.9 / st, x = (k: number, s: number) => EYE[0] + k * s, p: Pt[] = [[x(u + g, sb), b + 1.5 + r.off(0.8)], [x(u + w - g, sb), b + 1.5 + r.off(0.8)], [x(u + w - g, st), t - 1.4 + r.off(0.7)], [x(u + g, st), t - 1.4 + r.off(0.7)]], m = x(u + w / 2, (st + sb) / 2), k = wet(m, (t + b) / 2);
      u += w;
      if (p[1][0] < -1250 || p[0][0] > 1250) continue;
      const tone = j === 0 ? step(r.one(['#9DABAE', '#A6B3B4']), a.mist[1], k * 0.6, 4) : step(step(r.one(['#6A7B82', '#72838A', '#7A8B91']), '#47555D', Math.min(0.5, j * 0.035), 8), a.mist[0], k * r.in(0.3, 0.6), 6);
      h.cut(tone, shape(p), Math.round(Math.min(7, 2.4 + st * 1.2)));
      if (j > 9) continue;
      const lw = Math.round(Math.min(3, 1.4 + st * 0.22) * 2) / 2, q = r(), from = r.in(0.1, 0.3), to = r.in(0.45, 0.9), yy = t - 3.2 - st * 0.5;
      if (q < 0.6) marks.ink(mix(a.mist[1], '#FFFFFF', 0.2), lw, stroke([p[3][0] + (p[2][0] - p[3][0]) * from, yy], [p[3][0] + (p[2][0] - p[3][0]) * to, yy]), k > 0.5 ? 0.75 : 0.34);
      if (q > 0.5 && j > 0) marks.ink('#4A5961', lw, ticks(r, m, b + (t - b) * 0.34, q > 0.8 ? 4 : 3, 4 + st * 1.5, 5 + st * 1.2), 0.62);
      if (q > 0.34 && q < 0.44 && j > 1) marks.ink('#4A5961', lw, stroke([m - st * 6, t - 2], [m - st * 3, t - (t - b) * 0.3], [m - st * 5, t - (t - b) * 0.52], [m, t - (t - b) * 0.8]), 0.6);
    }
  }
  const pool = (x: number, y: number, u: number, v: number): Art => [fill(blob(r, x, y, u, v, 10, 0.12), '#7C8D94'), fill(blob(r, x + u * 0.05, y + v * 0.05, u * 0.89, v * 0.78, 10, 0.1), mix(a.mist[0], a.water, 0.14)), fill(blob(r, x + u * 0.2, y + v * 0.08, u * 0.5, v * 0.46, 8, 0.12), a.mist[1]), line(`M${at(x - u * 0.5, y - v * 0.1)}a${s1(u * 0.16)} ${s1(v * 0.2)} 0 1 0 ${s1(u * 0.32)} 0a${s1(u * 0.16)} ${s1(v * 0.2)} 0 1 0 ${s1(-u * 0.32)} 0${dashes(r, 4, x - u * 0.3, x + u * 0.66, y - v * 0.5, y + v * 0.5, [u * 0.14, u * 0.34])}`, '#F3F1E4', 1.7, { o: 0.9 })];
  const things = new Heap();
  // Moss and grass in the joints, and a few leaves the wind has left.
  for (const [x, y, t] of [[-232, 11, 15], [-150, 8, 11], [-24, 9, 9], [174, 9, 12], [236, 8, 15], [300, 10, 12], [-262, -28, 20], [268, -32, 18], [-96, -52, 16], [330, -60, 22], [-310, 9, 13], [70, 11, 8]] as const) { things.cut('#4B5E47', blob(r, x + 1, y - 0.6, t * 0.86, 2.8, 8)); things.cut('#5F7A55', grass(r, x, y, t, 7, 0.9)); things.cut('#82996D', grass(r, x + 4, y - 1, t * 0.74, 4, 0.8)); }
  const fallen: Art = ([[-196, -14, 14, C.orange, 64], [-112, 3, 11, C.mustard, -40], [150, -16, 13, '#D9742C', 110], [208, -44, 17, C.mustard, 30], [-236, -62, 20, '#C9622B', -74], [22, -60, 18, C.orange, 84], [284, 2, 11, '#D9742C', -60], [-28, -118, 24, C.mustard, 20], [-168, -40, 15, '#B98A3A', 20], [104, -96, 20, '#C9622B', -30]] as const).flatMap(([x, y, l, f, g]) => { const q = g / 57.3, sx = Math.sin(q), sy = Math.cos(q); return [oval(x + 2, -y + 2.6, l * 0.5, l * 0.12, '#36434B', 0.3), fill(leaf(x - sx * l * 0.5, y - sy * l * 0.2, l, l * 0.52, g, l * 0.1), f), line(stroke([x - sx * l * 0.6, y - sy * l * 0.28], [x + sx * l * 0.34, y + sy * l * 0.5]), mix(f, '#5A2A10', 0.45), 1.3)]; });
  return [slab(-FAR, -1600, FAR, EDGE, '#46545C'), ...h.art(), slab(-FAR, EDGE - 0.6, FAR, EDGE + 1.8, mix(a.mist[1], '#FFFFFF', 0.2), 0.6), ...marks.art(), ...pool(-64, -34, 66, 10), ...pool(212, -76, 62, 11), ...pool(-214, -98, 80, 14), ...things.art(), ...fallen];
}
/** An iron post with a rope round it, for boats. */
const bollard = (x: number, y: number): Node => group([
  oval(4, 2, 30, 5, '#2F3B42', 0.45), fill('M-15 0C-15 -8 -11 -12 -11 -24L11 -24C11 -12 15 -8 15 0Q0 5 -15 0Z', '#3B484F'), fill('M4 1.6Q10 1.4 15 0C15 -8 11 -12 11 -24L5 -24C5 -12 7 -6 4 1.6Z', '#2F3B42'), fill('M-17 -24C-20 -32 -14 -40 0 -40C14 -40 20 -32 17 -24Q0 -18 -17 -24Z', '#47555D'), line('M-11 -33Q-4 -38 6 -37', '#8596A0', 2.4), line('M-8 -3L-7 -6M-7.4 -18L-7.2 -21', '#6B7B83', 2.2),
  line('M-12 -13Q0 -8 12 -13M-12.6 -8.4Q0 -3.4 12.6 -8.4', '#C9AE7C', 4), line('M-9 -12.4l3 1.6M-2 -10.8l3 .8M5 -11l3 -.6M-9 -7.6l3 1.6M-1 -5.8l3 .4M6 -6.6l3 -.8', '#8F7748', 1.3), line('M-13 -9Q-34 -2 -46 -16T-92 -24', '#C9AE7C', 3.4), line('M-20 -6l3 -2M-30 -5l2 -3M-42 -12l3 0M-54 -19l3 1M-68 -21l3 1M-80 -23l3 1', '#8F7748', 1.2),
], move(x, -y));

export const canal = (calm = false): Art => { const a = AIR[calm ? 'calm' : 'rain']; return [...sky(a), ...beyond(a), ...bank(a), ...water(a), ...bridge(a), ...green(), ...lamp(), boat(-196, 34), ...stones(a), bollard(-252, 2)]; };
