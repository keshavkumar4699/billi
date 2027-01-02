import type { Genre } from '../books/types.ts';
import { C } from '../theme.ts';
import { dot, fill, group, line, move, oval, poly, recolor, seeded, spline, type Art, type Node, type Pt } from './draw.ts';

/**
 * The lands she walks through in Memory, one for each kind of book.
 * Layers repeat every TILE units, so they can slide past for ever.
 */
export const TILE = 1120;
/** Enough drawn to cover the widest screen at the end of a tile. */
const SPAN = TILE + 760;

export type Land = {
  name: string;
  /** The ground carries on down the page behind the cards. */
  field: string; panel: string; edge: string;
  sky: string;
  dark?: boolean;
  still: () => Art;
  far: () => Art; mid: () => Art; near: () => Art; front: () => Art;
};

type Wave = [times: number, height: number, shift: number];
const wave = (x: number, waves: Wave[]) => waves.reduce((y, [k, h, s]) => y + Math.sin(((x * k) / TILE) * Math.PI * 2 + s) * h, 0);

/** Rolling ground whose ends meet. */
function hills(base: number, waves: Wave[], f: string, down = 260): Node {
  const pts: Pt[] = [];
  for (let x = -40; x <= SPAN; x += 40) pts.push([x, -base - wave(x, waves)]);
  return fill(`${spline(pts)}L${SPAN} ${down}L-40 ${down}Z`, f);
}
const flat = (y0: number, y1: number, f: string, o?: number) => fill(`M-40 ${-y0}L${SPAN} ${-y0}L${SPAN} ${-y1}L-40 ${-y1}Z`, f, o);
const box = (x0: number, y0: number, x1: number, y1: number, f: string, o?: number) => fill(`M${x0} ${-y0}L${x1} ${-y0}L${x1} ${-y1}L${x0} ${-y1}Z`, f, o);

/** Places things once, and again where the next tile begins. */
function put(items: [x: number, y: number, art: Art, scale?: number][]): Art {
  return items.flatMap(([x, y, art, s = 1]) => [x, x + TILE].filter((X) => X < SPAN + 60).map((X) => group(art, move(X, -y, 0, s))));
}
function flecks(seed: number, n: number, y0: number, y1: number, f: string, w = 1.5): Node {
  const r = seeded(seed), at = Array.from({ length: n }, () => [r() * TILE, y0 + r() * (y1 - y0), r()]);
  return line(at.flatMap(([x, y, a]) => [x, x + TILE].filter((X) => X < SPAN).map((X) => `M${X.toFixed(0)} ${(-y).toFixed(0)}l${(a * 5 - 2.5).toFixed(1)} ${(a * 2 - 4).toFixed(1)}`)).join(''), f, w, { o: 0.8 });
}
const cloud = (x: number, y: number, s: number, f: string): Node => group([oval(0, 0, 58, 12, f), oval(-18, -9, 28, 11, f), oval(20, -6, 24, 9, f)], move(x, -y, 0, s));
const birds = (x: number, y: number, f: string): Node => line(`M${x} ${-y}q7 -7 12 0q6 -7 12 0M${x + 40} ${-y - 18}q5 -5 9 0q5 -5 9 0M${x + 66} ${-y + 2}q4 -4 7 0q4 -4 7 0`, f, 2.4);

/* ---------------------------------------------------------------- things */

const round = (h: number, leaf: string, lit: string, trunk: string): Art => [
  line(`M0 4L0 ${-h * 0.6}M0 ${-h * 0.34}L${h * 0.14} ${-h * 0.5}`, trunk, h * 0.06), dot(0, -h * 0.72, h * 0.28, leaf), dot(-h * 0.17, -h * 0.58, h * 0.18, leaf), dot(h * 0.18, -h * 0.6, h * 0.17, leaf), dot(-h * 0.07, -h * 0.79, h * 0.13, lit),
];
const pine = (h: number, f: string, lit: string, trunk: string = C.woodDark): Art => [
  line(`M0 4L0 ${-h * 0.2}`, trunk, h * 0.06), ...[[0.12, 0.3, 0.5], [0.34, 0.24, 0.74], [0.56, 0.17, 1]].map(([b, w, t]) => fill(`M${-h * w} ${-h * b}Q0 ${-h * b - 5} ${h * w} ${-h * b}L0 ${-h * t}Z`, f)),
  fill(`M${-h * 0.17} ${-h * 0.56}L0 ${-h}L0 ${-h * 0.56}Z`, lit),
];
const birch = (h: number, leaf: string): Art => [
  line(`M0 4Q-5 ${-h * 0.5} 3 ${-h}M0 ${-h * 0.54}L24 ${-h * 0.78}M-1 ${-h * 0.66}L-22 ${-h * 0.86}`, '#F6EAD0', 7), line(`M-3 ${-h * 0.2}l5 1M-4 ${-h * 0.34}l6 -1M0 ${-h * 0.48}l5 1M-3 ${-h * 0.62}l5 0`, '#6B6658', 2.2),
  ...[[2, 1.02, 22], [26, 0.82, 17], [-24, 0.9, 16], [12, 0.9, 18]].map(([x, v, r]) => oval(x, -h * v, r, r * 1.25, leaf)),
];
const grass = (n: number, h: number, f: string, seed: number): Node => {
  const r = seeded(seed);
  return line(Array.from({ length: n }, (_, i) => `M${i * 5 - n * 2.5} 3q${r() * 8 - 4} ${-h * 0.6} ${r() * 14 - 7} ${-h * (0.6 + r() * 0.5)}`).join(''), f, 2.6);
};
const bloom = (h: number, f: string, heart: string = '#8A5A08', stem: string = C.leafDark): Art => [
  line(`M0 3Q4 ${-h / 2} 0 ${-h}`, stem, 2.6), fill(`M1 ${-h * 0.4}q14 -12 20 -2q-10 8 -20 2Z`, stem), ...[0, 72, 144, 216, 288].map((a) => dot(Math.sin(a / 57.3) * 7, -h - Math.cos(a / 57.3) * 7, 5.8, f)), dot(0, -h, 4, heart),
];
const lit = (x: number, y: number, w: number, h: number): Node => box(x, y, x + w, y + h, C.amber[1]);
const house = (w: number, h: number, f: string, roof: string, seed: number, tall = 0.42): Art => {
  const r = seeded(seed), cols = Math.max(1, Math.round(w / 34)), rows = Math.max(1, Math.round(h / 44));
  const panes: Art = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) if (r() > 0.45) panes.push(lit(-w / 2 + (i + 0.5) * (w / cols) - 6, 14 + j * (h / rows), 12, 17));
  return [box(-w / 2, -6, w / 2, h, f), fill(poly([[-w / 2 - 7, -h], [0, -h - w * tall], [w / 2 + 7, -h]]), roof), box(w * 0.16, h + w * tall * 0.3, w * 0.28, h + w * tall * 1.02, f), ...panes];
};
const lamp = (h: number): Art => [
  dot(0, -h - 8, 40, C.amber[2], 0.28), dot(0, -h - 8, 24, C.amber[2], 0.5), line(`M0 2L0 ${-h}M-9 2L9 2M-10 ${-h * 0.82}L10 ${-h * 0.82}`, '#2B343A', 4.6),
  fill(`M-9 ${-h}L9 ${-h}L12 ${-h - 19}L-12 ${-h - 19}Z`, C.amber[1]), fill(`M-15 ${-h - 18}L15 ${-h - 18}L0 ${-h - 31}Z`, '#2B343A'),
];
const bare = (h: number, f: string, flip = 1): Art => [
  line(`M0 4Q${6 * flip} ${-h * 0.3} ${-4 * flip} ${-h * 0.56}Q${-10 * flip} ${-h * 0.78} ${6 * flip} ${-h}`, f, 9), line(`M${-2 * flip} ${-h * 0.5}Q${26 * flip} ${-h * 0.62} ${38 * flip} ${-h * 0.9}M${20 * flip} ${-h * 0.64}L${44 * flip} ${-h * 0.66}M${-6 * flip} ${-h * 0.66}Q${-32 * flip} ${-h * 0.74} ${-40 * flip} ${-h * 0.98}M${-24 * flip} ${-h * 0.78}L${-46 * flip} ${-h * 0.76}M${-2 * flip} ${-h * 0.84}L${18 * flip} ${-h * 1.04}`, f, 4.6),
];
const shroom = (h: number, w: number, cap: string, rim: string, spots: string): Art => [
  fill(`M${-h * 0.09} 5Q${-h * 0.05} ${-h * 0.5} ${-h * 0.07} ${-h * 0.7}L${h * 0.07} ${-h * 0.7}Q${h * 0.05} ${-h * 0.4} ${h * 0.11} 5Z`, '#F8E8C6'), fill(`M${-h * 0.09} 5Q${-h * 0.05} ${-h * 0.5} ${-h * 0.07} ${-h * 0.7}L${-h * 0.01} ${-h * 0.7}Q${-h * 0.02} ${-h * 0.4} ${-h * 0.03} 5Z`, '#EBD3A2'),
  oval(0, -h * 0.68, w * 0.44, h * 0.05, '#EBD3A2'), fill(`M${-w / 2} ${-h * 0.66}C${-w * 0.5} ${-h * 1.06} ${w * 0.5} ${-h * 1.06} ${w / 2} ${-h * 0.66}Q0 ${-h * 0.76} ${-w / 2} ${-h * 0.66}Z`, cap), line(`M${-w / 2} ${-h * 0.66}Q0 ${-h * 0.76} ${w / 2} ${-h * 0.66}`, rim, 4),
  ...[[-0.27, 0.8, 0.055], [-0.05, 0.89, 0.07], [0.2, 0.8, 0.06], [0.03, 0.78, 0.035]].map(([x, y, r]) => oval(x * w, -h * y, r * w, r * w * 0.72, spots)),
];
const curl = (h: number, f: string, flip = 1): Art => [line(`M0 4C${-10 * flip} ${-h * 0.5} ${-4 * flip} ${-h} ${18 * flip} ${-h}C${36 * flip} ${-h} ${36 * flip} ${-h * 0.74} ${20 * flip} ${-h * 0.74}C${10 * flip} ${-h * 0.74} ${10 * flip} ${-h * 0.88} ${20 * flip} ${-h * 0.88}`, f, 6), line(`M${-4 * flip} ${-h * 0.3}l${-15 * flip} -9M${-5 * flip} ${-h * 0.46}l${-15 * flip} -10M${-3 * flip} ${-h * 0.62}l${-12 * flip} -12`, f, 4.4)];
const column = (h: number, broken: boolean): Art => [
  box(-20, -4, 20, 9, '#D9AE6C'), box(-14, 9, 14, h, '#EFCF98'), line(`M-7 -12L-7 ${-h + 6}M0 -12L0 ${-h + 6}M7 -12L7 ${-h + 6}`, '#D9AE6C', 2), broken ? fill(`M-14 ${-h}L-14 ${-h - 13}L-4 ${-h - 5}L4 ${-h - 16}L14 ${-h - 3}L14 ${-h}Z`, '#EFCF98') : group([box(-21, h, 21, h + 11, '#E2BC7E'), box(-25, h + 11, 25, h + 19, '#EFCF98')]),
];
const tent = (w: number, h: number, a: string, b: string): Art => {
  const stripe = (i: number, n: number, y0: number, y1: number, x0: (u: number) => number, x1: (u: number) => number) => fill(poly([[x0(i / n), -y0], [x0((i + 1) / n), -y0], [x1((i + 1) / n), -y1], [x1(i / n), -y1]]), i % 2 ? a : b);
  const wall = (u: number) => -w / 2 + u * w, eave = (u: number) => (-w / 2 - 9) + u * (w + 18), tip = (u: number) => -6 + u * 12;
  return [...Array.from({ length: 8 }, (_, i) => stripe(i, 8, -5, h * 0.5, wall, wall)), ...Array.from({ length: 8 }, (_, i) => stripe(i, 8, h * 0.48, h * 0.94, eave, tip)),
    line(`M${-w / 2 - 9} ${-h * 0.48}${Array.from({ length: 8 }, () => `q${(w + 18) / 16} 12 ${(w + 18) / 8} 0`).join('')}`, a, 3), fill(`M-15 5L-15 ${-h * 0.3}Q0 ${-h * 0.42} 15 ${-h * 0.3}L15 5Z`, '#5B2A1E'), line(`M0 ${-h * 0.94}L0 ${-h * 1.16}`, C.woodDark, 3), fill(`M0 ${-h * 1.16}L24 ${-h * 1.09}L0 ${-h * 1.02}Z`, C.mustard)];
};
const balloon = (a: string, b: string): Art => [
  fill('M-34 -70C-34 -116 34 -116 34 -70C34 -46 12 -34 8 -22L-8 -22C-12 -34 -34 -46 -34 -70Z', a), fill('M-12 -103.6C-22 -84 -16 -42 -5 -22L5 -22C16 -42 22 -84 12 -103.6C5 -105 -5 -105 -12 -103.6Z', b), line('M-7 -22L-6 -10M7 -22L6 -10', C.woodDark, 1.6), box(-8, -2, 8, 11, C.wood),
];
const ship = (f: string): Art => [fill('M-34 -2L34 -4L24 11L-26 11Z', C.wood), line('M0 -2L0 -58', C.woodDark, 3), fill('M4 -54Q30 -36 26 -12L4 -10Z', f), fill('M-4 -48Q-24 -30 -22 -12L-4 -10Z', f)];
const mount = (w: number, h: number, f: string, shadeF: string, snow: string): Art => [
  fill(`M${-w / 2} 20L${-w * 0.08} ${-h}L${w * 0.06} ${-h * 0.94}L${w / 2} 20Z`, f), fill(`M${-w * 0.02} ${-h * 0.97}L${w * 0.06} ${-h * 0.94}L${w / 2} 20L${w * 0.1} 20L${-w * 0.03} ${-h * 0.5}Z`, shadeF),
  fill(`M${-w * 0.08} ${-h}L${w * 0.06} ${-h * 0.94}L${w * 0.15} ${-h * 0.75}L${w * 0.08} ${-h * 0.79}L${w * 0.02} ${-h * 0.69}L${-w * 0.06} ${-h * 0.77}L${-w * 0.12} ${-h * 0.69}L${-w * 0.19} ${-h * 0.74}Z`, snow),
];
const dome = (w: number, f: string, edgeF: string): Art => [
  box(-w / 2, -8, w / 2, w * 0.3, f), fill(`M${-w / 2 - 4} ${-w * 0.3}C${-w / 2} ${-w * 0.98} ${w / 2} ${-w * 0.98} ${w / 2 + 4} ${-w * 0.3}Z`, edgeF), fill(`M${w * 0.02} ${-w * 0.8}L${w * 0.18} ${-w * 0.74}L${w * 0.3} ${-w * 0.3}L${w * 0.1} ${-w * 0.3}Z`, C.amber[1]), line(`M${w * 0.13} ${-w * 0.56}L${w * 0.5} ${-w * 1.02}`, '#E6EBEA', w * 0.075), box(-w * 0.3, 4, -w * 0.16, w * 0.17, C.amber[1]),
];
const arch = (h: number, leaf: string, a: string, b: string): Art => {
  const r = seeded(77), rim = (u: number): Pt => { const t = Math.PI * u; return [-Math.cos(t) * h * 0.36, u < 0.02 || u > 0.98 ? 0 : -h * 0.52 - Math.sin(t) * h * 0.4]; };
  return [line(`M${-h * 0.36} 4L${-h * 0.36} ${-h * 0.52}A${h * 0.36} ${h * 0.4} 0 0 1 ${h * 0.36} ${-h * 0.52}L${h * 0.36} 4`, '#F8EBCB', 7), line(`M${-h * 0.36} -2L${-h * 0.36} ${-h * 0.52}A${h * 0.36} ${h * 0.4} 0 0 1 ${h * 0.36} ${-h * 0.52}L${h * 0.36} -2`, leaf, 15, { dash: '9 11' }),
    ...Array.from({ length: 13 }, (_, i) => { const u = (i + 0.5) / 13, [x, y] = rim(u); return group([dot(0, 0, 8, i % 3 ? a : b), line('M-3 1a3.4 3.4 0 1 1 4 2', i % 3 ? '#8E2F23' : '#E2BC7E', 1.6)], move(x + r() * 8 - 4, y + r() * 8 - 4, r() * 90)); }),
    ...[0.16, 0.34].flatMap((v) => [-1, 1].map((s) => dot(s * h * 0.36, -h * v, 7.4, s > 0 ? a : b)))];
};
const fence = (n: number, f: string, lean = 0): Art => [line(Array.from({ length: n }, (_, i) => `M${i * 22} 4l${lean ? Math.sin(i * 2.3) * lean : 0} -44`).join(''), f, 6), line(`M-8 -30L${n * 22 - 12} -26M-8 -14L${n * 22 - 12} -15`, f, 4)];
const starsAt = (seed: number, n: number, y0: number, y1: number): Node => { const r = seeded(seed); return group(Array.from({ length: n }, () => dot(r() * 900 - 450, -(y0 + r() * (y1 - y0)), 1 + r() * 1.6, '#F5E3BC', 0.5 + r() * 0.5))); };
const stones = (seed: number, n: number, y: number, f: string): Art => { const r = seeded(seed); return put(Array.from({ length: n }, (_, i) => [((i + r() * 0.7) * TILE) / n + 20, y - r() * 26, [oval(0, 0, 7 + r() * 11, 3.4 + r() * 2.6, f)]])); };

/* ----------------------------------------------------------------- lands */

export const LANDS: Record<Genre, Land> = {
  mystery: {
    name: 'Lamplight Town', sky: '#5F6F78', field: '#A9B5B8', panel: '#8C9BA0', edge: '#76868C', dark: true,
    still: () => [dot(150, -404, 40, '#F5E3BC'), dot(164, -412, 35, '#5F6F78'), starsAt(3, 22, 300, 620), cloud(-120, 430, 1.2, '#697A83'), cloud(200, 350, 0.9, '#697A83')],
    far: () => [...put([[70, 60, house(96, 150, '#6D7D86', '#64747D', 2)], [190, 60, house(70, 210, '#6D7D86', '#64747D', 5, 0.9)], [330, 60, house(120, 120, '#6D7D86', '#64747D', 8)], [470, 60, house(84, 176, '#6D7D86', '#64747D', 4)], [640, 60, house(130, 138, '#6D7D86', '#64747D', 9)], [790, 60, house(60, 240, '#6D7D86', '#64747D', 6, 1.1)], [920, 60, house(110, 150, '#6D7D86', '#64747D', 1)], [1040, 60, house(76, 190, '#6D7D86', '#64747D', 7)]]), flat(-40, 74, '#9DABB0')],
    mid: () => [...put([[90, 24, house(150, 140, '#46555E', '#39474F', 12)], [290, 24, house(110, 210, '#4D5C65', '#39474F', 15, 0.6)], [520, 24, house(170, 126, '#46555E', '#39474F', 21)], [720, 24, house(104, 176, '#4D5C65', '#39474F', 19, 0.7)], [960, 24, house(150, 158, '#46555E', '#39474F', 23)]]), hills(30, [[2, 8, 0], [5, 4, 1]], '#B7C2C4')],
    near: () => [...put([[180, 6, lamp(150)], [620, 6, lamp(150)], [880, 4, fence(7, '#4A5860')], [340, 4, fence(5, '#4A5860')]]), flat(-300, 10, '#A9B5B8'), flat(4, 12, '#C4CDCE'), ...stones(5, 15, -18, '#98A6AB')],
    front: () => put([[240, -96, [grass(9, 40, '#7C8B90', 3)]], [700, -100, [grass(12, 34, '#7C8B90', 6)]], [1000, -92, [grass(7, 44, '#7C8B90', 9)]]]),
  },
  poetry: {
    name: 'The Long Meadow', sky: '#FAE3B4', field: '#B9C98F', panel: '#9FB574', edge: '#86A05C',
    still: () => [dot(-90, -300, 84, '#FFF4D6'), dot(-90, -300, 62, '#FFFBEC'), cloud(140, 430, 1.2, '#FFF3D9'), cloud(-160, 480, 0.8, '#FFF3D9'), birds(60, 360, '#8B7A52')],
    far: () => [hills(112, [[1, 26, 0], [3, 10, 2]], '#DCDCA6'), hills(84, [[2, 18, 1], [3, 8, 0]], '#CBD49A')],
    mid: () => [...put([[140, 62, birch(190, '#DDBE58')], [196, 60, birch(150, '#E8CC6C')], [700, 62, birch(210, '#DDBE58')], [764, 58, birch(160, '#E8CC6C')], [820, 62, birch(180, '#D3B048')]]), hills(56, [[2, 14, 2], [5, 4, 0]], '#AFC382')],
    near: () => [...put([[60, 22, [grass(16, 58, '#86A05C', 2)]], [330, 22, [grass(20, 66, '#8FA965', 4)]], [560, 22, [grass(14, 52, '#86A05C', 7)]], [930, 22, [grass(22, 62, '#8FA965', 8)]], [360, 20, bloom(78, C.orange)], [400, 20, bloom(60, C.white)], [110, 20, bloom(64, C.white)], [600, 20, bloom(72, C.orange)], [970, 20, bloom(84, C.orange)], [1010, 20, bloom(58, C.white)]]), hills(22, [[3, 5, 0]], '#B9C98F', 320), flecks(8, 60, -150, 6, '#9FB574')],
    front: () => put([[150, -104, bloom(70, C.orange)], [190, -112, bloom(54, C.white)], [660, -108, bloom(64, '#F7C254')], [700, -116, [grass(12, 50, '#86A05C', 5)]], [960, -110, bloom(74, C.orange)]]),
  },
  science: {
    name: 'Star Hill', sky: '#34454F', field: '#A8B9B4', panel: '#8AA09B', edge: '#708883', dark: true,
    still: () => [starsAt(9, 60, 200, 660), ...[[[44, 404], [94, 442], [148, 420], [192, 454], [236, 412]], [[-226, 196], [-176, 240], [-120, 222], [-92, 262]]].flatMap((stars) => [line(stars.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${-y}`).join(''), '#9DB0B4', 1.6), ...stars.map(([x, y]) => dot(x, -y, 4, C.amber[1]))]), dot(168, -306, 34, '#E9C98A'), group([oval(0, 0, 60, 10, '#C9A25C')], 'translate(168 -306) rotate(-16)'), fill('M135 -298A34 34 0 0 1 201 -316L134 -312Z', '#E9C98A')],
    far: () => [hills(118, [[1, 30, 1], [3, 12, 0]], '#4C6069'), ...put([[240, 142, dome(70, '#7D9198', '#93A6AB')], [860, 150, dome(54, '#7D9198', '#93A6AB')]]), hills(84, [[2, 18, 0], [3, 6, 2]], '#5F757C')],
    mid: () => [...put([[420, 70, dome(132, '#C6D0CE', '#E3E8E3')], [90, 60, pine(110, '#3F545A', '#4D646A')], [140, 58, pine(84, '#3F545A', '#4D646A')], [640, 60, pine(120, '#3F545A', '#4D646A')], [960, 62, pine(96, '#3F545A', '#4D646A')], [1010, 60, pine(128, '#3F545A', '#4D646A')]]), hills(56, [[2, 12, 1], [4, 5, 0]], '#869C98')],
    near: () => [...put([[220, 18, [line('M0 4L0 -92M-26 4L0 -50L26 4', C.woodDark, 5), group([box(-46, -9, 40, 9, C.mustard), box(36, -12, 52, 12, '#CC8A10'), box(-58, -6, -46, 6, '#2B343A')], 'translate(0 -98) rotate(-28)')]], [860, 18, [line('M0 4L0 -104', '#3F545A', 5), line('M-38 -126A40 40 0 0 0 30 -84Z', '#C9973F', 7), fill('M-38 -126A40 40 0 0 0 30 -84Z', '#F3C979'), line('M-4 -105L18 -132', '#3F545A', 3.4), dot(19, -133, 5, C.orange)]], [480, 18, [grass(12, 34, '#708883', 4)]], [1000, 18, [grass(14, 38, '#708883', 7)]]]), hills(18, [[3, 4, 2]], '#A8B9B4', 320), flecks(11, 46, -150, 2, '#8AA09B')],
    front: () => put([[120, -100, [grass(10, 42, '#708883', 2)]], [560, -112, [grass(14, 36, '#708883', 8)]], [900, -98, [grass(9, 46, '#708883', 5)]]]),
  },
  horror: {
    name: 'Crookwood', sky: '#5B535F', field: '#B5ABB0', panel: '#988D94', edge: '#7F747C', dark: true,
    still: () => [dot(150, -372, 70, '#F5E3BC'), dot(131, -390, 12, '#E8D2A2'), dot(175, -353, 16, '#E8D2A2'), dot(163, -403, 7, '#E8D2A2'), cloud(60, 322, 1.4, '#6A616E'), cloud(232, 412, 0.9, '#6A616E'), line('M-120 -420q10 -12 18 0q8 -12 18 0M-80 -446q7 -9 13 0q7 -9 13 0', '#2F2B33', 3)],
    far: () => [hills(104, [[1, 24, 2], [3, 14, 0]], '#726876'), ...put([[250, 128, [box(-30, -4, 30, 90, '#5E5563'), fill('M-38 -90L0 -138L38 -90Z', '#4F4754'), box(-46, -4, -22, 130, '#5E5563'), fill('M-52 -130L-34 -176L-16 -130Z', '#4F4754'), lit(-40, 92, 10, 16), lit(8, 34, 12, 18)]]]), hills(80, [[2, 14, 1]], '#857A86')],
    mid: () => [...put([[60, 50, bare(230, '#4A424E')], [300, 46, bare(190, '#4A424E', -1)], [520, 50, bare(250, '#4A424E')], [800, 48, bare(210, '#4A424E', -1)], [1010, 50, bare(236, '#4A424E')]]), flat(-40, 62, '#A59AA2'), hills(54, [[3, 7, 0], [5, 4, 2]], '#A59AA2')],
    near: () => [...put([[140, 12, fence(8, '#5A515D', 7)], [690, 12, fence(6, '#5A515D', 9)], [460, 10, [oval(0, -16, 27, 20, C.orange), oval(-9, -16, 11, 20, '#E2661C'), oval(9, -16, 11, 20, '#E2661C'), line('M0 -35Q2 -46 10 -46', C.leafDark, 5), fill('M-13 -20L-5 -20L-9 -28ZM5 -20L13 -20L9 -28ZM-13 -11Q0 -2 13 -11Q0 -7 -13 -11Z', C.amber[2])]], [980, 10, bare(120, '#5A515D')]]), hills(14, [[3, 4, 0]], '#B5ABB0', 320), flecks(14, 40, -150, 0, '#988D94')],
    front: () => put([[210, -100, [grass(9, 46, '#7F747C', 2)]], [640, -108, bare(90, '#7F747C', -1)], [940, -100, [grass(11, 42, '#7F747C', 4)]]]),
  },
  humour: {
    name: 'The Silly Fair', sky: '#CBE2DA', field: '#F1D28B', panel: '#E2B960', edge: '#CB9F43',
    still: () => [cloud(-150, 470, 1.1, '#E4F0EA'), cloud(130, 520, 0.9, '#E4F0EA'), group(balloon(C.orange, C.cream), move(150, -330, 0, 1.25)), group(balloon(C.slate, C.mustard), move(-170, -360, 0, 0.8))],
    far: () => [hills(96, [[1, 20, 0], [2, 12, 1]], '#B9CFA6'), ...put([[200, 110, tent(90, 96, '#D98A4A', '#F3DDB0')], [520, 116, [line(Array.from({ length: 8 }, (_, i) => `M0 -84L${(Math.cos((i * Math.PI) / 4) * 66).toFixed(1)} ${(-84 - Math.sin((i * Math.PI) / 4) * 66).toFixed(1)}`).join(''), '#8CA39B', 3), { k: 'c', x: 0, y: -84, r: 66, s: '#8CA39B', w: 4 }, line('M0 -84L-30 4M0 -84L30 4', '#8CA39B', 5), ...Array.from({ length: 8 }, (_, i) => dot(Math.cos((i * Math.PI) / 4) * 66, -84 - Math.sin((i * Math.PI) / 4) * 66, 9, [C.orange, C.mustard, C.slate, C.cream][i % 4]))]], [880, 108, tent(80, 84, '#8CA39B', '#F3DDB0')]]), hills(78, [[2, 12, 2], [4, 4, 0]], '#A5C08A')],
    mid: () => [...put([[130, 46, tent(150, 156, C.orange, C.cream)], [430, 50, round(120, '#7FA063', '#97B47A', C.wood)], [660, 46, tent(132, 130, '#8E2F23', C.cream)], [940, 48, round(140, '#7FA063', '#97B47A', C.wood)]]), hills(48, [[2, 7, 0], [5, 3, 1]], '#D9CC7C')],
    near: () => [...put([[270, 8, [line('M0 4L0 -130M250 4L250 -130', C.wood, 6), line('M0 -126Q125 -74 250 -126', C.woodDark, 2.4), ...Array.from({ length: 9 }, (_, i) => { const u = (i + 0.7) / 9.4, x = u * 250, y = -126 + Math.sin(u * Math.PI) * 26; return fill(`M${x - 11} ${y}L${x + 11} ${y}L${x} ${y + 22}Z`, [C.orange, C.cream, C.slate, C.mustard][i % 4]); })]], [780, 8, [box(-56, -4, 56, 46, '#B96A2C'), box(-64, 46, 64, 54, C.wood), line('M-56 -54L-56 -120M56 -54L56 -120', C.wood, 5), ...Array.from({ length: 6 }, (_, i) => fill(`M${-66 + i * 22} -118L${-44 + i * 22} -118L${-44 + i * 22} -96Q${-55 + i * 22} -84 ${-66 + i * 22} -96Z`, i % 2 ? C.cream : C.orange)), dot(-26, -64, 10, C.mustard), dot(0, -64, 10, '#8E2F23'), dot(26, -64, 10, C.leaf)]], [1010, 8, bloom(50, C.orange)], [70, 8, bloom(44, C.white)]]), hills(12, [[3, 4, 1]], '#F1D28B', 320), flecks(17, 46, -150, 0, '#DDB65E')],
    front: () => put([[180, -104, bloom(58, C.orange)], [600, -108, bloom(50, C.white)], [640, -116, bloom(62, '#8E2F23', C.amber[1])], [980, -104, [grass(10, 36, '#CB9F43', 3)]]]),
  },
  romance: {
    name: 'The Rose Walk', sky: '#FBD8BC', field: '#F4DDB4', panel: '#E6C48C', edge: '#CFA768',
    still: () => [dot(110, -350, 66, '#FFEBD2'), cloud(-130, 440, 1.2, '#FFE6D0'), cloud(170, 480, 0.8, '#FFE6D0'), birds(-150, 380, '#A8684A')],
    far: () => [hills(110, [[1, 22, 1], [3, 8, 2]], '#E9C6A0'), ...put([[360, 126, [box(-58, -4, 58, 70, '#F3DDBE'), fill('M-68 -70L0 -112L68 -70Z', '#D7966C'), box(-12, -4, 12, 34, '#C07A50'), lit(-42, 30, 16, 20), lit(26, 30, 16, 20)]], [900, 118, round(90, '#C9BE86', '#D9CF9C', '#B98A5E')]]), hills(84, [[2, 14, 0]], '#CDC68E')],
    mid: () => [...put([[90, 50, round(150, '#8FA668', '#A7BC80', C.wood)], [330, 46, [fill('M-90 4L-90 -56Q-80 -76 -60 -66Q-40 -84 -20 -68Q0 -86 20 -68Q42 -84 60 -66Q84 -76 90 -56L90 4Z', '#7C9A5E'), ...[[-66, 40], [-30, 52], [4, 34], [38, 50], [70, 38]].map(([x, y]) => dot(x, -y, 7, C.orange))]], [620, 50, round(170, '#8FA668', '#A7BC80', C.wood)], [880, 46, [fill('M-90 4L-90 -56Q-80 -76 -60 -66Q-40 -84 -20 -68Q0 -86 20 -68Q42 -84 60 -66Q84 -76 90 -56L90 4Z', '#7C9A5E'), ...[[-60, 46], [-24, 32], [10, 52], [44, 36], [72, 50]].map(([x, y]) => dot(x, -y, 7, '#C8402C'))]]]), hills(46, [[2, 7, 0], [4, 4, 1]], '#B7C48F')],
    near: () => [...put([[240, 8, arch(214, '#6E8C50', '#C8402C', '#F9E1B5')], [760, 8, arch(214, '#6E8C50', C.orange, '#FFF3DC')], [500, 8, [line('M0 4L0 -76', C.woodDark, 5), dot(0, -92, 30, C.amber[2], 0.45), box(-10, 78, 10, 104, C.amber[1]), fill('M-15 -104L15 -104L0 -118Z', C.woodDark), line('M-12 -78L12 -78', C.woodDark, 4)]], [1030, 8, bloom(58, '#C8402C', C.amber[1])], [60, 8, bloom(52, C.orange)]]), hills(12, [[3, 4, 1]], '#F4DDB4', 320), ...stones(21, 14, -22, '#E3C793')],
    front: () => put([[140, -104, bloom(60, '#C8402C', C.amber[1])], [180, -114, bloom(48, C.orange)], [640, -106, bloom(64, '#FFF3DC')], [960, -108, bloom(58, '#C8402C', C.amber[1])]]),
  },
  adventure: {
    name: 'Gull Cliffs', sky: '#D3E6E4', field: '#DDCB92', panel: '#C6AF6C', edge: '#AC944F',
    still: () => [cloud(-140, 460, 1.3, '#EBF4F1'), cloud(150, 400, 1, '#EBF4F1'), dot(-60, -380, 36, '#FFF1CC'), birds(70, 470, '#5A6368'), birds(-190, 350, '#5A6368')],
    far: () => [flat(-60, 150, '#7FB0B2'), flat(140, 150, '#A4CACA'), line(Array.from({ length: 30 }, (_, i) => `M${i * 70 - 20} ${-118 + (i % 3) * 17}q10 -6 20 0q10 6 20 0`).join(''), '#9CC4C4', 2.6), ...put([[170, 128, ship(C.paper)], [610, 138, ship('#F7D9A8'), 0.66], [900, 122, ship(C.orange), 0.9]])],
    mid: () => [...put([[120, 0, [fill('M-130 40L-112 -120L-40 -176L36 -168L92 -116L118 40Z', '#D9BC82'), fill('M-112 -120L-40 -176L36 -168L92 -116L70 -112L30 -132L-36 -138L-90 -104Z', '#8FA872'), line('M-62 -110L-70 -40M-10 -124L-18 -30M44 -118L52 -46', '#C4A467', 5)]], [470, 0, [fill('M-90 40L-70 -84L-10 -118L52 -96L84 40Z', '#E2C78F'), fill('M-70 -84L-10 -118L52 -96L40 -84L-10 -98L-56 -70Z', '#9DB57A')]], [810, 0, [fill('M-150 40L-126 -138L-60 -214L20 -206L96 -140L140 40Z', '#D9BC82'), fill('M-126 -138L-60 -214L20 -206L96 -140L72 -138L14 -172L-54 -178L-104 -124Z', '#8FA872'), line('M-76 -140L-86 -50M-16 -160L-26 -40M48 -146L58 -50', '#C4A467', 5), group([box(-13, -2, 13, 66, C.paper), box(-13, 20, 13, 34, '#C8402C'), box(-10, 66, 10, 80, C.amber[1]), fill('M-15 -80L15 -80L0 -94Z', '#C8402C')], move(-22, -204))]]]), hills(40, [[2, 9, 0], [5, 4, 1]], '#C3C485')],
    near: () => [...put([[280, 12, [line('M0 4L0 -96', C.wood, 6), fill('M-4 -92L62 -92L78 -79L62 -66L-4 -66Z', C.cream), line('M10 -79L50 -79', C.woodDark, 2.6), fill('M4 -60L-52 -60L-64 -49L-52 -38L4 -38Z', '#F0C98A'), line('M-6 -49L-42 -49', C.woodDark, 2.6)]], [560, 10, [grass(18, 46, '#A9A860', 5)]], [720, 12, [oval(0, -10, 34, 17, '#B9AD93'), oval(-8, -15, 18, 9, '#CDC2A8')]], [980, 10, pine(150, '#6E8C50', '#86A466')], [60, 10, [grass(14, 40, '#A9A860', 2)]]]), hills(12, [[3, 5, 1]], '#DDCB92', 320), ...stones(31, 12, -26, '#C9B67B')],
    front: () => put([[200, -106, [grass(12, 44, '#AC944F', 3)]], [620, -100, [oval(0, -8, 44, 20, '#C3B48A'), oval(-10, -14, 24, 10, '#D5C8A1')]], [940, -106, [grass(10, 40, '#AC944F', 6)]]]),
  },
  fantasy: {
    name: 'Mushroom Deep', sky: '#E4E6CB', field: '#B3C78E', panel: '#98B072', edge: '#7F9959',
    still: () => [dot(40, -360, 110, '#EFF0D8'), ...[[-180, 440, 7], [-60, 500, 5], [130, 470, 8], [200, 350, 5], [-210, 320, 5], [60, 560, 6]].flatMap(([x, y, r]) => [dot(x, -y, r * 2.1, C.amber[2], 0.5), dot(x, -y, r, C.amber[1])])],
    far: () => [hills(116, [[1, 22, 0], [3, 10, 1]], '#CFD8AE'), ...put([[120, 110, shroom(150, 130, '#DDBB8C', '#CFA871', '#EFDDBB')], [420, 116, shroom(200, 150, '#D5C39A', '#C2AC7C', '#EBE0C2')], [720, 110, shroom(140, 120, '#DDBB8C', '#CFA871', '#EFDDBB')], [980, 114, shroom(180, 140, '#D5C39A', '#C2AC7C', '#EBE0C2')]]), hills(84, [[2, 16, 1], [5, 4, 0]], '#BECC99')],
    mid: () => [...put([[210, 48, shroom(250, 230, C.orange, '#DB5F14', C.cream)], [60, 50, curl(150, '#7C9A5E')], [470, 48, curl(190, '#6E8C50', -1)], [650, 48, shroom(190, 190, C.mustard, '#CC8A10', C.cream)], [860, 50, curl(160, '#7C9A5E')], [960, 48, shroom(230, 210, '#8E2F23', '#6F2219', C.cream)]]), hills(50, [[2, 8, 2], [4, 4, 0]], '#A5BC7E')],
    near: () => [...put([[340, 14, shroom(70, 66, C.orange, '#DB5F14', C.cream)], [376, 14, shroom(46, 48, C.orange, '#DB5F14', C.cream)], [110, 14, curl(84, '#6E8C50')], [560, 14, [grass(16, 40, '#86A05C', 3)]], [800, 14, shroom(80, 78, C.cream, '#E2BC7E', C.orange)], [1030, 14, curl(96, '#6E8C50', -1)], [500, 14, [fill('M-34 4L-34 -78Q0 -104 34 -78L34 4Z', C.wood), fill('M-26 4L-26 -72Q0 -92 26 -72L26 4Z', '#8E5E30'), dot(16, -36, 4, C.mustard), fill('M-44 -74Q0 -124 44 -74Q0 -98 -44 -74Z', C.leafDark)]]]), hills(14, [[3, 5, 1]], '#B3C78E', 320), flecks(12, 54, -150, 2, '#98B072')],
    front: () => put([[160, -102, shroom(64, 62, C.mustard, '#CC8A10', C.cream)], [600, -106, curl(76, '#7F9959')], [650, -112, [grass(12, 40, '#7F9959', 5)]], [980, -100, shroom(72, 74, C.orange, '#DB5F14', C.cream)]]),
  },
  history: {
    name: 'The Old Stones', sky: '#FAE0AC', field: '#F0D6A1', panel: '#DDB873', edge: '#C69C52',
    still: () => [dot(-110, -360, 54, '#FFF1CF'), cloud(120, 470, 1.1, '#FDEDCB'), birds(40, 400, '#9A7A42')],
    far: () => [...put([[230, 90, [fill('M-150 20L0 -136L150 20Z', '#EBC58A'), fill('M0 -136L150 20L44 20Z', '#DDB173')]], [470, 90, [fill('M-90 20L0 -76L90 20Z', '#EBC58A'), fill('M0 -76L90 20L26 20Z', '#DDB173')]], [860, 90, [box(-110, -10, 110, 60, '#E6BE82'), ...[-80, -40, 0, 40, 80].map((x) => fill(`M${x - 13} 10L${x - 13} -28Q${x} -48 ${x + 13} -28L${x + 13} 10Z`, '#FAE0AC')), box(-118, 60, 118, 72, '#DDB173')]]]), hills(88, [[1, 14, 0], [3, 8, 1]], '#E9CB92')],
    mid: () => [...put([[90, 44, pine(170, '#6E8C50', '#86A466')], [300, 44, column(170, false)], [380, 44, column(170, false)], [460, 44, column(110, true)], [340, 232, [box(-72, -2, 72, 16, '#E2BC7E'), fill('M-80 -16L0 -48L80 -16Z', '#EFCF98')]], [700, 44, pine(200, '#6E8C50', '#86A466')], [750, 44, pine(150, '#7C9A5E', '#94AF74')], [950, 44, column(130, true)]]), hills(46, [[2, 8, 1], [5, 3, 0]], '#E4C58A')],
    near: () => [...put([[200, 10, [box(-46, -4, 46, 30, '#E2BC7E'), box(-34, 30, 40, 52, '#EFCF98'), line('M-20 -12L-4 -12M10 -18L30 -18M-14 -42L6 -42', '#C69C52', 3)]], [560, 10, column(84, true)], [620, 8, [oval(-4, -12, 30, 15, '#E2BC7E'), line('M-20 -14L8 -14', '#C69C52', 3)]], [860, 10, [line('M0 4Q6 -30 0 -58', C.leafDark, 5), ...[-50, -18, 14, 46].map((a) => group([fill('M0 0Q16 -14 44 -6Q18 6 0 0Z', '#7C9A5E')], `translate(0 -58) rotate(${-a - 60})`))]], [1030, 10, [grass(12, 34, '#C69C52', 4)]]]), hills(12, [[3, 5, 1]], '#F0D6A1', 320), ...stones(41, 14, -24, '#DFBE82')],
    front: () => put([[130, -104, [box(-30, -10, 30, 22, '#DDB873'), line('M-16 -8L10 -8', '#C69C52', 3)]], [600, -106, [grass(11, 38, '#C69C52', 5)]], [940, -104, [oval(0, -10, 34, 18, '#DDB873')]]]),
  },
  motivation: {
    name: 'Morning Peaks', sky: '#FCDCA6', field: '#C2CE97', panel: '#A7B87A', edge: '#8DA062',
    still: () => [...Array.from({ length: 9 }, (_, i) => fill(poly([[0, -190], [Math.cos((Math.PI * (i + 0.28)) / 9) * -900, -190 - Math.sin((Math.PI * (i + 0.28)) / 9) * 900], [Math.cos((Math.PI * (i + 0.72)) / 9) * -900, -190 - Math.sin((Math.PI * (i + 0.72)) / 9) * 900]]), '#FFE9C0', 0.75)), dot(0, -190, 120, '#FFF0CC'), dot(0, -190, 92, '#FBC65C')],
    far: () => [...put([[140, 70, mount(330, 250, '#A9B8BA', '#96A7AA', C.white)], [420, 70, mount(300, 190, '#B5C2C2', '#A2B2B3', C.white)], [700, 70, mount(360, 290, '#A9B8BA', '#96A7AA', C.white)], [980, 70, mount(300, 210, '#B5C2C2', '#A2B2B3', C.white)]]), hills(90, [[2, 14, 1]], '#B5C3A4')],
    mid: () => [...put([[60, 52, pine(130, '#6E8C6A', '#84A180')], [110, 50, pine(170, '#65835F', '#7B9975')], [330, 52, pine(120, '#6E8C6A', '#84A180')], [560, 50, pine(180, '#65835F', '#7B9975')], [620, 52, pine(130, '#6E8C6A', '#84A180')], [900, 50, pine(160, '#65835F', '#7B9975')], [1020, 52, pine(120, '#6E8C6A', '#84A180')]]), hills(50, [[2, 10, 0], [5, 4, 1]], '#AFBF86')],
    near: () => [...put([[250, 12, [line('M0 4L0 -128', C.wood, 6), fill('M3 -126Q34 -138 64 -120Q40 -106 66 -92Q32 -88 3 -96Z', C.orange)]], [480, 12, [oval(0, -14, 38, 20, '#A9A896'), oval(-9, -20, 20, 10, '#BEBDAB'), oval(36, -7, 18, 10, '#9C9B89')]], [760, 12, [...[0, 1, 2, 3].map((i) => oval([0, -3, 2, 0][i], -8 - i * 16, 24 - i * 4.4, 9, ['#9C9B89', '#A9A896', '#BEBDAB', '#CFCEBC'][i]))]], [960, 10, [grass(14, 38, '#8DA062', 6)]], [90, 10, bloom(44, '#F7C254')]]), hills(14, [[3, 5, 1]], '#C2CE97', 320), flecks(19, 50, -150, 2, '#A7B87A')],
    front: () => put([[170, -104, [grass(12, 42, '#8DA062', 3)]], [620, -106, bloom(54, '#F7C254')], [660, -114, bloom(44, C.white)], [970, -104, [grass(10, 44, '#8DA062', 7)]]]),
  },
};

/* ----------------------------------------------------------------- night */

const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const hex = (v: number[]) => `#${v.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`;
const MOON = '#F5E3BC', LIT = new Set<string>([C.amber[1], C.amber[2], MOON]), DEEP = rgb('#2F4C5E'), TINT = [0.38, 0.5, 0.64];
/** A colour by moonlight. `k` is how deep the night is. Lamps, windows and glow-worms stay lit. */
export const dark = (c: string, k = 1): string => (LIT.has(c) || c[0] !== '#' ? c : hex(rgb(c).map((v, i) => { const lit = v * TINT[i]; return v + (lit + (DEEP[i] - lit) * 0.34 - v) * k; })));

/** The far parts sink into the night. The path she walks on stays pale enough to see her. */
const night = (art: Art, k: number): Art => recolor(art, (c) => dark(c, k));
function nightSky(art: Art): Art {
  const suns = art.filter((n): n is Extract<Node, { k: 'c' }> => !!n && n.k === 'c' && n.r >= 30), small = suns.reduce((a, b) => (b.r < a.r ? b : a), suns[0]);
  const moon = small && (small.r > 90 ? dot(small.x, small.y, 46, MOON) : { ...small, f: MOON });
  const halo = (n: Art[number]): Art[number] => (n && n.k === 'c' && n.r >= 30 ? { ...n, f: '#56748A', o: 0.55 } : n);
  return [starsAt(31, 46, 210, 660), ...night(art.filter((n) => n !== small), 1).map(halo), small && small.r > 90 && halo(small), moon];
}
const after = new Map<Land, Land>();
/** The same land after eight in the evening. Three of them are always dark. */
export function atNight(land: Land): Land {
  if (land.dark) return land;
  const held = after.get(land);
  if (held) return held;
  const made: Land = { ...land, dark: true, sky: dark(land.sky), still: () => nightSky(land.still()), far: () => night(land.far(), 0.9), mid: () => night(land.mid(), 0.76), near: () => night(land.near(), 0.5), front: () => night(land.front(), 0.55) };
  after.set(land, made);
  return made;
}
