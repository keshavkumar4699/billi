import { C } from '../theme.ts';
import { CATS, type CatId } from './cats.ts';
import { dot, fill, group, heartPath, line, move, oval, seeded, starPath, words, type Art, type Node } from './draw.ts';
import * as things from './scenery/things.ts';

/** Everything in a scene that isn't a cat. Numbers only, so props blend like poses do. */
export type PropState = {
  /** y is height above the floor, as it is for her. */
  x: number; y: number; s: number; r: number; o: number;
  /** Each prop's own two dials, for example how far a book is open. */
  v: number; w: number;
  /** 1 draws in front of the cat, -1 behind. */
  z: number;
  /** Colour choice. */
  c: number;
  /** 1 measures x and y from the middle of her face, 0 from the floor. */
  h: number;
};
export const PROP: PropState = { x: 0, y: 0, s: 1, r: 0, o: 1, v: 0, w: 0, z: 1, c: 0, h: 0 };

export type PropContext = {
  t: number; cat: CatId; label?: string;
  /** Her height to the ear tips, for things measured against her. */
  tall?: number;
  /** How far the camera stands off: 1 at rest, less for a wide view. Rain and snow fill what it sees. */
  zoom?: number;
  /** Her big things stand in the evening light of the room. */
  night?: boolean;
};
type Draw = (p: PropState, c: PropContext) => Art;

const INK = C.ink;
const flat = (d: string, f: string, o?: number) => fill(d, f, o);
const between = (v: number, a: number, b: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));

const COVERS = [
  { cover: '#E9CF9C', edge: '#CFAF74', page: C.white },
  { cover: C.slate, edge: '#465056', page: C.white },
  { cover: C.mustard, edge: '#CC8A10', page: C.white },
  { cover: '#A8743F', edge: '#7D5229', page: '#F3D9A0' },
  { cover: '#8E2F23', edge: '#6C2219', page: C.white },
  { cover: C.leaf, edge: C.leafDark, page: C.white },
];
const cover = (c: number) => COVERS[Math.round(c) % COVERS.length];

const textLines = (x0: number, x1: number, y: number, n: number, gap: number, skew = 0) =>
  line(Array.from({ length: n }, (_, i) => `M${x0 + i * skew} ${y + i * gap}L${x1 + i * skew - (i % 3 === 2 ? 9 : 0)} ${y + i * gap}`).join(''), '#B8AE97', 1.4);

/** The crimped edge of a badge, and the notches round its number. */
const around = (n: number, f: (c: number, s: number, i: number) => string) => Array.from({ length: n }, (_, i) => f(Math.cos((i / n) * Math.PI * 2), Math.sin((i / n) * Math.PI * 2), i)).join('');
const SCALLOP = `${around(20, (c, s, i) => `${i ? 'A5.9 5.9 0 0 1' : 'M'}${(c * 33.6).toFixed(1)} ${(s * 33.6).toFixed(1)}`)}A5.9 5.9 0 0 1 33.6 0Z`, RAYS = around(40, (c, s) => `M${(c * 26.2).toFixed(1)} ${(s * 26.2).toFixed(1)}L${(c * 27.8).toFixed(1)} ${(s * 27.8).toFixed(1)}`);

const pick = (seed: number, n: number, f: (r: () => number, i: number) => Node | null): Art => {
  const r = seeded(seed);
  return Array.from({ length: n }, (_, i) => f(r, i));
};

export const PROPS: Record<string, Draw> = {
  /* ---- hands ---- */
  /** The reader's hand. v 0 open palm, 1 one finger out, 2 resting palm down. w lifts the thumb. */
  hand: ({ v, w }) => things.hand(v, w),
  /** The sitter: a stranger's hand in a mustard sleeve. */
  sitter: ({ v }) => things.sitter(v),
  finger: () => things.finger(),

  /* ---- books and paper ---- */
  /** On the floor. v opens it, w lifts one page. */
  book: ({ v, w, c }) => {
    const k = cover(c);
    if (v < 0.25) return things.shutBook(k.cover, k.edge, k.page);
    const u = between(v, 0.25, 0.9), lift = (1 - u) * 46;
    return [
      flat(`M-66 2L${-56 + lift * 0.5} ${-16 - lift}L0 -12L${56 - lift * 0.5} ${-16 - lift}L66 2L0 5Z`, k.cover),
      flat(`M-61 0L${-51 + lift * 0.5} ${-17 - lift}Q-26 ${-25 - lift * 0.6} 0 -15L0 2Q-28 -8 -61 0Z`, k.page),
      flat(`M61 0L${51 - lift * 0.5} ${-17 - lift}Q26 ${-25 - lift * 0.6} 0 -15L0 2Q28 -8 61 0Z`, '#F6EFDC'),
      u > 0.8 ? group(things.spread()) : line('M0 -14.6L0 1.6', '#CDBF9C', 1.8),
      w > 0.03 ? flat(`M0 -14L0 1L${44 * Math.cos(w * 2.2)} ${-8 - 52 * Math.sin(Math.min(1.57, w * 1.9))}L${42 * Math.cos(w * 2.2)} ${-22 - 50 * Math.sin(Math.min(1.57, w * 1.9))}Z`, C.white) : null,
      w > 0.03 ? line(`M0 -14L${42 * Math.cos(w * 2.2)} ${-22 - 50 * Math.sin(Math.min(1.57, w * 1.9))}`, '#D8CFBA', 1.2) : null,
    ];
  },
  /** Standing up, big enough to hide behind. */
  upright: ({ c }) => { const k = cover(c); return things.standing(k.cover, k.edge, k.page); },
  /** A page whose bottom corner can be peeled up (v). */
  page: ({ v }) => [
    flat('M-150 -96L-2 -96L-2 0L-150 0Z', C.cream), group([textLines(-136, -18, -80, 4, 12)]),
    v > 0.02 ? group([flat(`M0 0L0 ${-52 * v}L${-56 * v} 0Z`, C.paper), flat(`M${-56 * v} 0L0 ${-52 * v}L${-46 * v} ${-44 * v}Z`, '#E3BF7E')]) : null,
  ],
  stack: ({ v, w }) => [0, 1, 2, 3, 4].map((i) => {
    const k = COVERS[[1, 2, 4, 5, 0][i]], dx = [0, 5, -5, 3, -2][i] + (i === 4 ? v * 16 : 0);
    return group(things.thick(i, k.cover, k.edge, k.page), move(dx, -i * 27, i === 4 ? v * 7 + w : 0));
  }),
  /** The scrapbook in Memory. v turns the cover from closed to open. */
  scrap: ({ v }) => {
    const a = between(v, 0, 1) * Math.PI, tip: [number, number] = [Math.cos(a) * 82, -10 - Math.sin(a) * 74];
    return [
      flat('M-4 2L-4 -12L86 -12L92 2Z', '#465056'), flat('M0 -3L0 -12L82 -12L86 -3Z', C.white),
      v > 0.55 ? group([flat('M8 -11.4L30 -11.4L32 -4.6L8.6 -4.6Z', '#8FB0B2'), flat('M8.3 -7.4Q16 -10 22 -7.6T31.4 -7.4L32 -4.6L8.6 -4.6Z', C.leaf), flat('M5 -12.6L12 -12.6L12.4 -10.4L5.4 -10.4ZM27 -12.6L33 -12.6L33.6 -10.4L27.6 -10.4Z', '#F7C254', 0.9), textLines(38, 54, -10, 2, 3), leaf(66, -8, 0.6, 24)]) : null,
      v > 0.9 ? flat('M-94 2L-88 -12L-2 -12L-2 2Z', '#465056') : null,
      v > 0.9 ? group([flat('M-88 -3L-84 -12L-2 -12L-2 -3Z', C.white), pawPrint(-58, -7, 0.5, '#B98A3C'), pawPrint(-40, -7.6, 0.5, '#B98A3C'), textLines(-28, -8, -10, 2, 3), line('M-2 -12L-2 1', '#39434A', 2)]) :
        flat(`M-2 -10L${tip[0]} ${tip[1]}L${tip[0] + 4} ${tip[1] + 7}L-2 -3Z`, C.slate),
      v < 0.1 ? flat('M-4 -11L0 -17L86 -17L86 -12Z', C.slate) : null,
    ];
  },
  /** Loose strips. v is the size of the heap. */
  heap: ({ v }) => pick(21, Math.round(6 + v * 34), (r) => {
    const a = (r() * 2 - 1), x = a * 56 * (0.5 + v * 0.5), y = -r() * 74 * v * (1 - a * a) - 2;
    return group([flat('M-17 -3.4L17 -4L16 3L-17 3.4Z', r() > 0.45 ? C.white : C.cream), line('M-13 -0.4L10 -0.6', '#CFC5AC', 1)], move(x, y, r() * 70 - 35));
  }),
  strip: () => [flat('M-19 -4L19 -4.6L18 3.4L-19 4Z', C.white), line('M-14 -0.4L10 -0.8', '#CFC5AC', 1.2)],
  /** Finished cards in a row (v of them). w leans them together into a book. */
  cards: ({ v, w }) => Array.from({ length: Math.round(v) }, (_, i) => group([
    flat('M-13 0L-13 -38L13 -38L13 0Z', i % 2 ? C.cream : C.white), line('M-8 -29L8 -29M-8 -23L8 -23M-8 -17L4 -17', '#CFC5AC', 1.5),
  ], move(i * 24 * (1 - w * 0.86), 0, (1 - w) * 5 - 2))),
  /** Strips flying apart (v). */
  burst: ({ v }, { t }) => pick(9, 15, (r, i) => {
    const a = (i / 15) * Math.PI * 2 + r(), d = 34 + v * (60 + r() * 50);
    return group([flat('M-17 -3.6L17 -4L16 3.2L-17 3.6Z', i % 3 ? C.white : C.cream), line('M-12 0L10 -0.4', '#CFC5AC', 1)],
      move(Math.cos(a) * d, -70 + Math.sin(a) * d * 0.8, r() * 180 + t * 40));
  }),
  /** Strips wrapped round her, v of them. */
  wraps: ({ v }) => Array.from({ length: Math.round(v) }, (_, i) =>
    group([flat('M-36 -5L36 -8L36 0L-36 4Z', i % 2 ? C.cream : C.white), line('M-26 -1.6L22 -3.6', '#CFC5AC', 1.2)], move((i % 2) * 4 - 2, -20 - i * 24, i % 2 ? 9 : -9, 0.72 + (5 - i) * 0.07, 1))),

  /* ---- food and toys ---- */
  /** v: how full of paper, for food made of pages. w: with real food in it. */
  bowl: ({ v, w }, { night }) => [
    ...things.bowlBack(w > 0.5, night),
    ...pick(4, Math.round(v * 20), (r) => {
      const a = r() * 2 - 1;
      return group([flat('M-6 -2.6L6 -3L5 3L-6 2.4Z', r() > 0.4 ? C.white : C.cream), line('M-3.4 -0.2L3 -0.4', '#CFC5AC', 0.9)], move(a * 21, -19 - r() * 16 * (1 - a * a) * (0.4 + v), r() * 90));
    }),
    ...things.bowlFront(night),
  ],
  /** Paper scraps falling from above, v of them. */
  scraps: ({ v }, { t }) => pick(13, Math.round(v * 12), (r) => {
    const f = (r() + t * (0.5 + r() * 0.3)) % 1;
    return group([flat('M-6 -2.6L6 -3L5 3L-6 2.4Z', r() > 0.4 ? '#F3DDAE' : C.cream)], move((r() * 2 - 1) * 24, -210 + f * 190, r() * 360 + t * 90));
  }),
  mouse: ({ v }, { night }) => [v > 0.05 ? line(`M36 -8L${50 + v * 8} -8M36 -15L${46 + v * 8} -16`, '#8B979B', 2) : null, ...things.mouse(night)],
  ball: (_, { night }) => things.ball(night),
  leaf: () => [leaf(0, 0, 1, 0)],
  heart: ({ c }) => [flat(heartPath(8), c ? '#C8402C' : C.orange)],
  /** Three small hearts rising, v from 0 to 1. */
  hearts: ({ v }, { t }) => [-22, 2, 24].map((x, i) => {
    const u = Math.max(0, Math.min(1, v * 1.6 - i * 0.25));
    return u > 0.02 ? group([flat(heartPath(7 + i), C.orange)], move(x + Math.sin(t * 2 + i) * 2, -u * (22 + i * 9), (i - 1) * 9, u)) : null;
  }),

  /* ---- light ---- */
  sparkle: ({ v }) => [flat(starPath(17 + v * 5), C.amber[0]), flat(starPath(10 + v * 3), C.amber[2])],
  /** Its light on dark water, far outside. */
  glint: () => [line('M-4.4 0L4.4 0M-3.2 4L3.2 4M-2.2 8L2.2 8M-1 12L1 12', C.amber[1], 1.7)],
  disc: () => [dot(0, 0, 11, C.amber[0]), dot(0, 0, 7, C.amber[1]), dot(0, 0, 3.6, C.amber[2])],
  /** A flat pool of light on the floor, v wide. With c it is pale and soft, for a room. */
  pool: ({ v, c }) => c ? [oval(0, 0, 150 * v, 17 * v, '#FBE9C4', 0.95), oval(6, 1, 112 * v, 11.6 * v, '#FEF4DC', 0.8)]
    : [oval(0, 4, 196 * v, 27 * v, C.amber[1], 0.26), oval(0, 3, 150 * v, 18 * v, C.amber[1], 0.4), oval(0, 2, 98 * v, 11 * v, C.amber[2], 0.6), line([[-152, 9, 40], [-96, 20, 54], [34, 22, 62], [112, 12, 44], [-30, 27, 34]].map(([x, y, l]) => `M${(x * v).toFixed(1)} ${(y * v).toFixed(1)}l${(l * v).toFixed(1)} 0`).join(''), C.amber[2], 2, { o: 0.9 })],
  /** The wall behind her, turned warm. */
  warmth: () => [dot(0, 0, 176, '#F3E1B8', 0.5), dot(0, 0, 126, '#F8EBCB', 0.7)],
  /** A wedge of light from the left, v long. */
  beam: ({ v }) => {
    const far = -420 + 430 * v, from = -1300, cut = (top: number, low: number, tip: number) => `M${from} ${-58 + top * 3}L${far - tip} ${3 + top}L${far - tip - 30} ${27 - low}L${from} ${150 - low * 5}Z`;
    return [flat(cut(-4, -7, -22), '#F5E3BC', 0.3), flat(cut(0, 0, 0), '#F5E3BC', 0.72), flat(cut(4, 7, 26), '#FDF3DA', 0.72), line([[-34, 9], [-96, 20], [-150, 8], [-214, 27], [-262, 14], [-330, 33]].map(([x, y]) => `M${(far + x * v).toFixed(1)} ${y}l${(-30 * v).toFixed(1)} ${(0.6 * v).toFixed(1)}`).join(''), C.white, 2, { o: 0.85 })];
  },
  /**
   * Sun from a window, lying on the floor. With c 1 it falls from the high window of the shelter, across what stands there.
   * With c 2 it is the last of an evening.
   */
  sunpatch: ({ c }) => {
    if (c === 1) return [flat('M-166 -22L-148 -22L-142 -40L-100 -44L-90 58L-188 58ZM-90 -45L-26 -46L2 -18L24 58L-76 58Z', '#FFF6DC', 0.58)];
    const [f, bar] = c === 2 ? ['#EFAF3A', '#B07B2C'] : ['#FFF3D2', '#E7C48B'];
    return [flat('M-128 20L-52 -16L96 -16L44 20Z', f, c === 2 ? 0.9 : 0.74), flat('M-50 20L2 -16L10 -16L-40 20ZM-94 4L-90 1.4L71 1.4L67 4Z', bar, 0.55)];
  },
  ring: ({ v }) => [{ k: 'c', x: 0, y: 0, r: 40 + v * 150, s: C.amber[1], w: 10 * (1 - v) + 2, o: 1 - v }],
  /** Dots and lines across her eyes, v of seven. */
  constellation: ({ v }) => {
    const pts = [[-26, 2], [-17, -7], [-9, 3], [0, -6], [9, 2], [18, -8], [27, 0]], n = Math.ceil(v * 7);
    return [n > 1 ? line(`M${pts.slice(0, n).map((q) => q.join(' ')).join('L')}`, '#FFF8E4', 1) : null, ...pts.slice(0, n).map(([x, y]) => dot(x, y, 2.1, '#FFF8E4'))];
  },
  star: () => [flat('M0 -10L3 -3.4L10 -3L4.6 1.6L6.4 8.6L0 4.8L-6.4 8.6L-4.6 1.6L-10 -3L-3 -3.4Z', C.mustard)],
  moon: () => [flat('M4 -11A11 11 0 1 0 10 6A9 9 0 1 1 4 -11Z', '#EBCB8D')],
  dragon: () => [
    flat('M-20 4L-9 -2Q-6 -11 3 -9L1 -18L9 -9Q16 -11 18 -15L21 -9L26 -7L19 -3Q12 4 4 3Q-4 9 -20 4Z', C.slate), flat('M-3 -7L-10 -20L4 -9Z', '#7C888D'), dot(18, -9, 1.2, C.cream),
  ],

  /* ---- weather ---- */
  /** Slanted paper rain across the whole picture, far and near, and the rings it makes on the ground. v is how heavy. */
  rain: ({ v }, { t, zoom = 1 }) => {
    if (v < 0.02) return [];
    const k = 1 / zoom, wide = 760 * k, high = 1330 * k, w = Math.sqrt(k), rings = seeded(91);
    return [
      ...([[92, 13, 1.4, 0.5, 0.62], [58, 21, 2.1, 0.68, 0.9], [18, 40, 3, 0.6, 1.3]] as const).map(([n, long, thick, o, speed], i): Node => {
        const r = seeded(77 + i);
        return line(Array.from({ length: Math.round(n * v * Math.min(2.4, k)) }, () => { const u = (r() + t * speed * (0.85 + r() * 0.3)) % 1, x = (r() - 0.43) * wide - u * 110 * k, y = 40 - (1 - u) * high, l = long * w * (0.75 + r() * 0.5); return `M${x.toFixed(0)} ${y.toFixed(0)}l${(-l * 0.2).toFixed(1)} ${l.toFixed(1)}`; }).join(''), C.cream, Math.round(thick * w * 10) / 10, { o });
      }),
      line(Array.from({ length: Math.round(13 * v) }, (_, i) => { const u = (rings() + t * (0.8 + rings() * 0.5)) % 1, n = Math.floor(t * 1.1 + i * 0.37), at = seeded(n * 31 + i * 7 + 5), x = (at() - 0.5) * 560 * k, y = 2 + at() * 74, a = 3 + u * (9 + y * 0.12); return `M${(x - a).toFixed(1)} ${y.toFixed(1)}a${a.toFixed(1)} ${(a * 0.26).toFixed(1)} 0 1 0 ${(a * 2).toFixed(1)} 0a${a.toFixed(1)} ${(a * 0.26).toFixed(1)} 0 1 0 ${(-a * 2).toFixed(1)} 0`; }).join(''), C.cream, 1.3, { o: 0.42 }),
    ];
  },
  /** Flakes at three depths, each swaying on its own way down. */
  snow: ({ v }, { t, zoom = 1 }) => {
    const k = 1 / zoom;
    return ([[70, 1.7, 0.75, 0.05], [40, 2.9, 1, 0.08], [12, 4.8, 0.9, 0.13]] as const).map(([n, size, o, fall], i): Node => {
      const r = seeded(31 + i);
      return flat(Array.from({ length: Math.round(n * v) }, () => { const u = (r() + t * fall * (0.8 + r() * 0.4)) % 1, a = size * (0.75 + r() * 0.5), x = (r() - 0.5) * 760 * k + Math.sin(t + r() * 9) * 11, y = 30 - (1 - u) * 760 * k; return `M${(x - a).toFixed(1)} ${y.toFixed(1)}a${a.toFixed(1)} ${a.toFixed(1)} 0 1 0 ${(a * 2).toFixed(1)} 0a${a.toFixed(1)} ${a.toFixed(1)} 0 1 0 ${(-a * 2).toFixed(1)} 0Z`; }).join(''), C.white, o);
    });
  },
  flake: ({ v }) => [line('M-7 0L7 0M-3.5 -6L3.5 6M3.5 -6L-3.5 6', C.white, 2.2), v ? dot(0, 0, 2, C.white) : null],
  drops: ({ v }) => pick(17, 12, (r, i) => {
    const a = Math.PI * (i / 11), d = (26 + r() * 20) * v * 2.2;
    return v > 0.03 ? oval(Math.cos(a) * d * 1.3, -Math.sin(a) * d * 0.8 - 2, 2.6, 3.8, C.cream, 1 - between(v, 0.7, 1)) : null;
  }),
  puddle: ({ v }) => [
    ...things.puddle(),
    v > 0.02 ? { k: 'p', d: `M${-52 * v} 3A${52 * v} ${8.6 * v} 0 1 0 ${52 * v} 3A${52 * v} ${8.6 * v} 0 1 0 ${-52 * v} 3ZM${-30 * v} 3A${30 * v} ${5 * v} 0 1 0 ${30 * v} 3A${30 * v} ${5 * v} 0 1 0 ${-30 * v} 3Z`, s: C.cream, w: 1.5, o: 1 - v * 0.6 } : null,
  ],
  prints: ({ v, c }) => Array.from({ length: Math.round(v) }, (_, i) => pawPrint(-i * 27, (i % 2) * 6, 0.62, c ? '#9FB0B6' : '#8B979B')),
  /** She comes out of it. What is still below the snow isn't drawn (see `compose`). */
  drift: () => things.drift(),
  /** Snow or grass thrown up in a fan. */
  fan: ({ v }) => pick(5, 9, (r, i) => dot(-i * 9 * v - 4, -Math.sin((i / 9) * 2.6) * 34 * v - r() * 8, 3 + r() * 4, C.white, 1 - between(v, 0.75, 1))),
  parasol: ({ v }) => things.parasol(v),
  shade: ({ v }) => [oval(0, 6, 108 * v, 20 * v, '#5F7A4C', 0.75)],
  butterfly: ({ c }, { t }) => {
    const f = 0.35 + 0.65 * Math.abs(Math.sin(t * 9));
    const k = c ? C.orange : C.cream;
    return [flat(`M0 0L${-13 * f} -11L${-11 * f} 2ZM0 0L${13 * f} -11L${11 * f} 2Z`, k), flat(`M0 0L${-9 * f} 9L${-3 * f} 7ZM0 0L${9 * f} 9L${3 * f} 7Z`, '#E7B65C'), line('M0 -5L0 5', INK, 1.8)];
  },
  bloom: () => [...[0, 72, 144, 216, 288].map((a) => dot(Math.sin(a / 57.3) * 7, -Math.cos(a / 57.3) * 7, 6, C.orange)), dot(0, 0, 4, '#8A5A08')],
  dust: ({ v }) => v < 0.02 ? [] : pick(8, 9, (r) => dot((r() * 2 - 1) * 44 * v, -r() * 40 * v, (v < 0.7 ? 14 : 3.4) * (0.6 + r() * 0.5), '#EFD9AE', v < 0.7 ? 0.95 : 1 - between(v, 0.85, 1.05))),

  /* ---- furniture and things ---- */
  cushion: ({ v }, { night }) => things.cushion(v > 0.5, night),
  blanketFlat: (_, { night }) => things.blanket(night),
  /** v pushes its side out, w shows a book in it. */
  bag: ({ v, w }, { night }) => things.bag(v, w > 0.5, night),
  hat: () => things.hat,
  /** v: folded on the floor, or 1 flying in a loop. */
  scarf: ({ v }, { cat }) => (v < 0.5 ? things.scarf : things.scarfLoop)(cat === 'C4'),
  lamp: ({ v }, { night }) => things.lamp(v, night),
  collar: () => things.collar,
  hook: () => things.hook,
  badge: ({ v }, { label }) => [
    flat(SCALLOP, '#A96F0A'), dot(0, 0, 32.4, '#CC8A10'), dot(0, 0, 29.6, C.mustard), { k: 'c', x: 0, y: 0, r: 23.5, s: '#FBD58A', w: 2.2 }, line(RAYS, '#CC8A10', 1.6),
    v > 0.5 && label ? words(0, label.length > 2 ? 8 : 9, label.length > 2 ? 22 : 27, label, '#5E3A06') : null,
    v > 1.5 ? flat('M-20 12L8 -22L15 -18L-13 18Z', '#FFF3D0', 0.75) : null,
  ],
  carrier: ({ v }, { night }) => things.carrier(v > 0.5, night),
  /** A pair of eyes in the dark. */
  eyes: (_, { cat }) => cat === 'C2'
    ? [-16, 16].map((x) => ({ k: 'c', x, y: 0, r: 7.4, s: C.mustard, w: 4 } as Node))
    : [line(cat === 'C4' ? 'M-25 -3L-7 -3M7 -3L25 -3M-20 0L-13 0M13 0L20 0' : 'M-24 3Q-16 -6 -8 3M8 3Q16 -6 24 3', '#FBD58A', 3)],
  pawOut: (_, { cat }) => [line('M-34 -12L0 -6', CATS[cat].shade, 12), dot(2, -6, 6.6, CATS[cat].shade)],
  /** Two paws hooked over an edge. */
  paws: (_, { cat }) => [-37, 37].flatMap((x) => [
    flat(`M${x - 8} 12Q${x - 9} -7 ${x} -7Q${x + 9} -7 ${x + 8} 12Q${x} 16 ${x - 8} 12Z`, CATS[cat].body), line(`M${x - 2.6} 6L${x - 2.6} 12M${x + 2.6} 6L${x + 2.6} 12`, CATS[cat].legLine, 1.5),
  ]),
  basketBack: (_, { night }) => things.basketBack(night),
  basketFront: (_, { night }) => things.basketFront(night),
  /** The frame she is measured by. v is how far the amber line has climbed, w makes the new mark. */
  doorframe: ({ v, w }, { tall = 232, night }) => [
    ...things.doorframe(night), line([0.42, 0.54, 0.63].map((k) => `M-9 ${-tall * k}L3 ${-tall * k}M6 ${-tall * k}l3 0`).join(''), '#6B5A40', 2),
    v > 0.01 ? line(`M-12 -22L-12 ${-22 - (tall - 22) * v}`, C.amber[0], 5) : null, w > 0.5 ? line(`M-11 ${-tall}L7 ${-tall}`, INK, 2.6) : null,
  ],
  crack: () => [line('M-48 0L48 0', C.amber[2], 4)],
  /** The other cats' world: bars of shadow, never a cage. */
  bars: () => things.bars(),
  sepia: () => things.sepia(),
  /** Lowers the light in the whole picture. */
  dim: () => [flat('M-700 -1100L700 -1100L700 300L-700 300Z', '#26323A', 0.55)],
  dashes: () => [line('M22 -10L29 -14M24 -3L32 -3', '#8B979B', 2)],
  quiver: () => [line('M-7 0Q-3 -4 0 0T7 0', '#8B979B', 1.8)],
  tongue: () => [oval(0, 0, 4.6, 6.4, C.orange)],
  lick: () => [line('M-6 2Q0 6 6 2', C.orange, 3.6)],
  /** The long shadow of someone at the door. */
  catShadow: () => [flat('M-10 0L-120 26L-196 28L-214 20L-186 21L-190 12L-166 17L-118 12L-34 -8L4 -6Z', '#8B979B', 0.8)],
  smallBird: () => [flat('M-12 0L0 -5L12 -1L2 3ZM-2 -4L-8 -14L6 -4Z', C.white)],
  wrinkle: () => [line('M-40 2Q-30 -7 -20 2T0 2T20 2', '#D8A860', 3)],
};

const leaf = (x: number, y: number, s: number, r: number): Node => group([
  flat('M0 2C-16 -6 -15 -24 2 -34C18 -24 16 -6 0 2Z', C.leaf), line('M0 7L1 -26M0.5 -8L-7 -14M0.6 -14L8 -20', C.leafDark, 1.8),
], move(x, y, r, s));

export const pawPrint = (x: number, y: number, s: number, f: string): Node => group([
  oval(0, 0, 7, 5.6, f), dot(-8, -6, 2.8, f), dot(-3, -9.4, 2.9, f), dot(3.2, -9.4, 2.9, f), dot(8, -6, 2.8, f),
], move(x, y, 0, s));

/** Draws one prop. Two of a kind are told apart with a number: book, book2. */
export function drawProp(name: string, p: PropState, c: PropContext): Node | null {
  if (p.o <= 0.01) return null;
  const art = PROPS[name.replace(/\d+$/, '')](p, c), one = (art.length === 1 && art[0]) || null;
  // A single shape takes the see-through on itself. A group needs a picture of its own for that, which costs a phone time.
  if (p.o < 1 && one && one.k === 'p') return group([{ ...one, o: Math.round((one.o ?? 1) * p.o * 1000) / 1000 }], move(p.x, -p.y, p.r, p.s));
  return group(art, move(p.x, -p.y, p.r, p.s), p.o < 1 ? { o: p.o } : {});
}
