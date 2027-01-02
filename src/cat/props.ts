import { C } from '../theme.ts';
import { CATS, type CatId } from './cats.ts';
import { dot, fill, group, heartPath, line, move, oval, seeded, starPath, words, type Art, type Node } from './draw.ts';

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
};
type Draw = (p: PropState, c: PropContext) => Art;

const INK = C.ink;
/** One flat shape in the document's slate blue, so it can be anybody's hand. */
const HAND = C.slate;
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

const pick = (seed: number, n: number, f: (r: () => number, i: number) => Node | null): Art => {
  const r = seeded(seed);
  return Array.from({ length: n }, (_, i) => f(r, i));
};

export const PROPS: Record<string, Draw> = {
  /* ---- hands ---- */
  /** The reader's hand. v 0 open palm, 1 one finger out, 2 resting palm down. w lifts the thumb. */
  hand: ({ v, w }) => {
    const c = HAND;
    if (v > 1.5) return [
      line('M-230 -60L-96 -26', c, 34), line('M-100 -24L-54 -15', c, 27),
      line('M-58 -23L-14 -12M-56 -16L-6 -7M-58 -9L-14 -3', c, 9), line(`M-70 -28L-40 ${-34 - w * 12}`, c, 10),
    ];
    if (v > 0.5) return [
      line('M-230 26L-76 -4', c, 34), line('M-78 -6L-52 -8', c, 28), line('M-48 -12L0 -14', c, 9.5),
      line('M-50 -2L-34 -2M-52 4L-38 5', c, 9), line('M-62 -16L-40 -24', c, 9),
    ];
    return [
      line('M-230 34L-84 2', c, 34), line('M-86 0L-52 -7', c, 26),
      line('M-54 -13L-10 -17M-52 -8L0 -10M-54 -2L-9 -3', c, 9), line('M-66 -14L-44 -30', c, 10),
    ];
  },
  /** The sitter: a stranger's hand in a mustard sleeve. */
  sitter: ({ v }) => [
    line('M-58 -14L-12 -16M-58 -8L-4 -9M-60 -2L-12 -3', '#B9774A', 9), line('M-90 -3L-56 -8', '#B9774A', 24), line(`M-70 -16L-48 ${-26 - v * 6}`, '#B9774A', 9),
    line('M-240 26L-104 0', C.mustard, 40), line('M-104 -20L-96 16', '#CC8A10', 7),
  ],
  finger: () => [line('M-120 40L-14 3', HAND, 30), line('M-50 15L0 0', HAND, 17)],

  /* ---- books and paper ---- */
  /** On the floor. v opens it, w lifts one page. */
  book: ({ v, w, c }) => {
    const k = cover(c);
    if (v < 0.25) return [
      flat('M-40 0L-37 -13L39 -13L42 0Z', k.edge), flat('M-34 -2.5L-33 -10.5L40 -10.5L41 -2.5Z', k.page),
      line('M-32 -5L40 -5M-32 -8L40 -8', '#D8CFBA', 0.8), flat('M-40 -11L-37 -16L40 -16L40 -12Z', k.cover), flat('M-40 0L-40 -3L42 -3L42 0Z', k.cover),
    ];
    const u = between(v, 0.25, 0.9), lift = (1 - u) * 46;
    return [
      flat(`M-66 2L${-56 + lift * 0.5} ${-16 - lift}L0 -12L${56 - lift * 0.5} ${-16 - lift}L66 2L0 5Z`, k.cover),
      flat(`M-61 0L${-51 + lift * 0.5} ${-17 - lift}Q-26 ${-25 - lift * 0.6} 0 -15L0 2Q-28 -8 -61 0Z`, k.page),
      flat(`M61 0L${51 - lift * 0.5} ${-17 - lift}Q26 ${-25 - lift * 0.6} 0 -15L0 2Q28 -8 61 0Z`, '#F6EFDC'),
      u > 0.8 ? group([textLines(-47, -10, -15, 4, 3.4, -2), textLines(12, 46, -15.5, 4, 3.4, 1.6)]) : null,
      w > 0.03 ? flat(`M0 -14L0 1L${44 * Math.cos(w * 2.2)} ${-8 - 52 * Math.sin(Math.min(1.57, w * 1.9))}L${42 * Math.cos(w * 2.2)} ${-22 - 50 * Math.sin(Math.min(1.57, w * 1.9))}Z`, C.white) : null,
      w > 0.03 ? line(`M0 -14L${42 * Math.cos(w * 2.2)} ${-22 - 50 * Math.sin(Math.min(1.57, w * 1.9))}`, '#D8CFBA', 1.2) : null,
    ];
  },
  /** Standing up, big enough to hide behind. */
  upright: ({ c }) => {
    const k = cover(c);
    return [
      flat('M-44 0L-44 -98L40 -101L40 0Z', k.cover), flat('M-44 0L-44 -98L-34 -98.5L-34 0Z', k.edge), flat('M40 -101L45 -98L45 0L40 0Z', k.page),
      flat('M-20 -80L26 -81L26 -58L-20 -57Z', C.cream), line('M-12 -71L18 -72M-12 -65L8 -65.5', k.edge, 2.2),
    ];
  },
  /** A page whose bottom corner can be peeled up (v). */
  page: ({ v }) => [
    flat('M-150 -96L-2 -96L-2 0L-150 0Z', C.cream), group([textLines(-136, -18, -80, 4, 12)]),
    v > 0.02 ? group([flat(`M0 0L0 ${-52 * v}L${-56 * v} 0Z`, C.paper), flat(`M${-56 * v} 0L0 ${-52 * v}L${-46 * v} ${-44 * v}Z`, '#E3BF7E')]) : null,
  ],
  stack: ({ v, w }) => [0, 1, 2, 3, 4].map((i) => {
    const k = COVERS[[1, 2, 4, 5, 0][i]], dx = [0, 5, -5, 3, -2][i] + (i === 4 ? v * 16 : 0);
    return group([
      flat('M-54 0L-54 -26L54 -26L54 0Z', k.cover), flat('M-50 -4L-50 -22L56 -22L56 -4Z', k.page), line('M-48 -10L55 -10M-48 -16L55 -16', '#D8CFBA', 1),
      flat('M-54 0L-54 -26L-44 -26Q-49 -13 -44 0Z', k.edge),
    ], move(dx, -i * 27, i === 4 ? v * 7 + w : 0));
  }),
  /** The scrapbook in Memory. v turns the cover from closed to open. */
  scrap: ({ v }) => {
    const a = between(v, 0, 1) * Math.PI, tip: [number, number] = [Math.cos(a) * 82, -10 - Math.sin(a) * 74];
    return [
      flat('M-4 2L-4 -12L86 -12L92 2Z', '#465056'), flat('M0 -3L0 -12L82 -12L86 -3Z', C.white),
      v > 0.55 ? group([textLines(14, 40, -9, 2, 3), leaf(58, -8, 0.62, 24)]) : null,
      v > 0.9 ? flat('M-94 2L-88 -12L-2 -12L-2 2Z', '#465056') : null,
      v > 0.9 ? group([flat('M-88 -3L-84 -12L-2 -12L-2 -3Z', C.white), pawPrint(-44, -7, 0.55, '#B98A3C')]) :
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
  bowl: ({ v, w }) => [
    oval(0, -19, 29, 6.5, '#C9551A'),
    w > 0.5 ? group([oval(0, -20, 23, 7, '#7A4A26'), dot(-8, -23, 4, '#8E5A30'), dot(5, -24, 4.5, '#8E5A30')]) : null,
    ...pick(4, Math.round(v * 20), (r) => {
      const a = r() * 2 - 1;
      return group([flat('M-6 -2.6L6 -3L5 3L-6 2.4Z', r() > 0.4 ? C.white : C.cream)], move(a * 21, -19 - r() * 16 * (1 - a * a) * (0.4 + v), r() * 90));
    }),
    flat('M-31 -19Q0 -10 31 -19L22 0L-22 0Z', C.orange), flat('M-24 -6L24 -6L22 0L-22 0Z', '#DB5F14'),
  ],
  /** Paper scraps falling from above, v of them. */
  scraps: ({ v }, { t }) => pick(13, Math.round(v * 12), (r) => {
    const f = (r() + t * (0.5 + r() * 0.3)) % 1;
    return group([flat('M-6 -2.6L6 -3L5 3L-6 2.4Z', r() > 0.4 ? '#F3DDAE' : C.cream)], move((r() * 2 - 1) * 24, -210 + f * 190, r() * 360 + t * 90));
  }),
  mouse: ({ v }) => [
    v > 0.05 ? line(`M30 -8L${44 + v * 8} -8M30 -15L${40 + v * 8} -16`, '#8B979B', 2) : null,
    line('M13 -4Q26 -2 24 -12', '#465056', 2), flat('M-20 -2Q-16 -18 2 -17Q16 -15 15 0L-16 0Z', C.slate), dot(-3, -16, 5, '#7C888D'), dot(-13, -7, 1.4, INK),
  ],
  ball: () => [dot(0, -11, 11, C.orange), line('M-9 -15Q0 -9 10 -15M-10 -7Q0 -1 9 -6', '#DB5F14', 1.8)],
  leaf: () => [leaf(0, 0, 1, 0)],
  heart: ({ c }) => [flat(heartPath(8), c ? '#C8402C' : C.orange)],
  /** Three small hearts rising, v from 0 to 1. */
  hearts: ({ v }, { t }) => [-22, 2, 24].map((x, i) => {
    const u = Math.max(0, Math.min(1, v * 1.6 - i * 0.25));
    return u > 0.02 ? group([flat(heartPath(7 + i), C.orange)], move(x + Math.sin(t * 2 + i) * 2, -u * (22 + i * 9), (i - 1) * 9, u)) : null;
  }),

  /* ---- light ---- */
  sparkle: ({ v }) => [flat(starPath(17 + v * 5), C.amber[0]), flat(starPath(10 + v * 3), C.amber[2])],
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
  sunpatch: () => [flat('M-128 20L-52 -16L96 -16L44 20Z', '#FFF6DC', 0.95), flat('M-50 20L2 -16L10 -16L-40 20Z', '#E7C48B', 0.6)],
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
    oval(0, 3, 62, 11, '#66747B'), oval(-10, 1, 30, 4, '#8B979B'),
    v > 0.02 ? { k: 'p', d: `M${-52 * v} 3A${52 * v} ${8.6 * v} 0 1 0 ${52 * v} 3A${52 * v} ${8.6 * v} 0 1 0 ${-52 * v} 3Z`, s: C.cream, w: 1.6, o: 1 - v * 0.6 } : null,
  ],
  prints: ({ v, c }) => Array.from({ length: Math.round(v) }, (_, i) => pawPrint(-i * 27, (i % 2) * 6, 0.62, c ? '#9FB0B6' : '#8B979B')),
  drift: ({ c }) => [flat('M-92 8C-80 -26 -46 -40 -12 -38C26 -44 66 -30 92 8Z', c ? '#E7EEF0' : C.white), flat('M-92 8C-66 -6 -30 -12 -6 -2C26 -14 60 -6 92 8Z', '#DDE6E8'), flat('M-110 7L110 7L110 260L-110 260Z', '#FBFCFA')],
  /** Snow or grass thrown up in a fan. */
  fan: ({ v }) => pick(5, 9, (r, i) => dot(-i * 9 * v - 4, -Math.sin((i / 9) * 2.6) * 34 * v - r() * 8, 3 + r() * 4, C.white, 1 - between(v, 0.75, 1))),
  parasol: ({ v }) => [
    line('M0 6L0 -182', C.woodDark, 5),
    v < 0.1 ? flat('M-8 -84L0 -186L8 -84Q0 -78 -8 -84Z', C.orange) : group([
      flat('M-96 -130A96 84 0 0 1 96 -130Q80 -138 64 -130Q48 -138 32 -130Q16 -138 0 -130Q-16 -138 -32 -130Q-48 -138 -64 -130Q-80 -138 -96 -130Z', C.orange),
      flat('M-32 -130Q-30 -190 0 -214Q30 -190 32 -130Q16 -138 0 -130Q-16 -138 -32 -130Z', C.cream), dot(0, -215, 4.4, C.woodDark),
    ], move(0, -130 * (1 - v), 0, 0.2 + 0.8 * v, 0.6 + 0.4 * v)),
  ],
  shade: ({ v }) => [oval(0, 6, 108 * v, 20 * v, '#5F7A4C', 0.75)],
  butterfly: ({ c }, { t }) => {
    const f = 0.35 + 0.65 * Math.abs(Math.sin(t * 9));
    const k = c ? C.orange : C.cream;
    return [flat(`M0 0L${-13 * f} -11L${-11 * f} 2ZM0 0L${13 * f} -11L${11 * f} 2Z`, k), flat(`M0 0L${-9 * f} 9L${-3 * f} 7ZM0 0L${9 * f} 9L${3 * f} 7Z`, '#E7B65C'), line('M0 -5L0 5', INK, 1.8)];
  },
  flowers: ({ c }) => pick(40 + Math.round(c), 9, (r, i) => {
    const x = -150 + i * 37 + r() * 14, h = 16 + r() * 18, k = [C.orange, C.cream, '#F7C254'][i % 3];
    return group([line(`M0 2Q${r() * 6 - 3} ${-h / 2} 0 ${-h}`, C.leafDark, 2.4), ...[0, 72, 144, 216, 288].map((a) => dot(Math.sin(a / 57.3) * 5, -h - Math.cos(a / 57.3) * 5, 4.2, k)), dot(0, -h, 2.8, '#8A5A08')], move(x, 4));
  }),
  bloom: () => [...[0, 72, 144, 216, 288].map((a) => dot(Math.sin(a / 57.3) * 7, -Math.cos(a / 57.3) * 7, 6, C.orange)), dot(0, 0, 4, '#8A5A08')],
  dust: ({ v }) => v < 0.02 ? [] : pick(8, 9, (r) => dot((r() * 2 - 1) * 44 * v, -r() * 40 * v, (v < 0.7 ? 14 : 3.4) * (0.6 + r() * 0.5), '#EFD9AE', v < 0.7 ? 0.95 : 1 - between(v, 0.85, 1.05))),

  /* ---- furniture and things ---- */
  cushion: ({ v }) => [
    flat('M-92 0C-102 -10 -98 -26 -76 -28C-30 -33 30 -33 76 -28C98 -26 102 -10 92 0Z', C.mustard), flat('M-92 0C-98 -6 -98 -12 -94 -15C-40 -6 40 -6 94 -15C98 -12 98 -6 92 0Z', '#CC8A10'),
    v > 0.5 ? flat('M-46 -29.5C-38 -18 30 -18 44 -29.5C20 -31.4 -20 -31.4 -46 -29.5Z', '#CC8A10') : null,
  ],
  blanketFlat: () => [flat('M-94 2C-96 -8 -80 -11 -60 -10L70 -11C90 -11 98 -4 92 3Z', '#F6DDA9'), line('M-84 -1L84 -2', C.mustard, 2.4)],
  bag: ({ v, w }) => [
    w > 0.5 ? group([flat('M-16 0L-16 -44L16 -44L16 0Z', C.mustard), flat('M10 0L10 -40L16 -40L16 0Z', C.white)], move(16, -62, 14)) : null,
    flat(`M-52 0C-66 -22 -52 -60 -40 -74Q0 -86 42 -74C${54 + v * 26} -58 ${64 + v * 24} -24 52 0Z`, C.slate), oval(0, -75, 41, 9.5, '#39434A'),
    line('M-38 -66Q0 -54 40 -66', '#465056', 3), line('M-30 -40Q-22 -20 -30 -6M26 -44Q22 -24 30 -8', '#465056', 2.4),
  ],
  hat: () => [flat('M-18 0C-17 -24 17 -24 18 0Z', C.mustard), flat('M-18.4 -4L18.4 -4L18.4 1L-18.4 1Z', C.orange), oval(0, 1.5, 29, 3.8, '#D98F0E')],
  /** v: folded on the floor, or 1 flying in a loop. */
  scarf: ({ v }, { cat }) => {
    const wool = cat === 'C4' ? C.slate : C.orange, dark = cat === 'C4' ? '#465056' : '#E25F12';
    return v < 0.5
      ? [flat('M-34 0Q-36 -14 -28 -15L28 -17Q36 -16 34 0Z', wool), line('M-30 -8L32 -9', dark, 2), flat('M22 0L30 -14L44 -6L36 2Z', dark)]
      : [line('M-44 18Q-60 -18 -10 -26Q44 -30 40 0Q34 22 -6 16', wool, 11)];
  },
  lamp: ({ v }) => [
    v > 0.02 ? group([dot(0, -52, 46 * v, C.amber[2], 0.5), dot(0, -52, 30 * v, C.amber[2], 0.7)]) : null,
    flat('M-3 0L-3 -36L3 -36L3 0ZM-17 2L17 2L12 -4L-12 -4Z', C.woodDark), flat('M-22 -34L-13 -66L13 -66L22 -34Z', v > 0.5 ? '#FBD58A' : C.cream),
  ],
  collar: () => [
    line('M0 -2C-26 6 -25 46 0 48C25 46 26 6 0 -2', C.collar, 7.5), line('M0 49L0 54', '#8A6A2C', 1.6),
    flat('M-6 54Q-6 52 -4 52L4 52Q6 52 6 54L6 64Q6 68 0 69Q-6 68 -6 64Z', C.brass), line('M-3 58L3 57.6M-3 62L1.4 61.8', '#9C7630', 1),
  ],
  hook: () => [dot(0, 0, 7, C.woodDark), line('M0 0Q3 9 -4 10', C.woodDark, 3)],
  badge: ({ v }, { label }) => [
    dot(0, 0, 33, '#CC8A10'), dot(0, 0, 30, C.mustard), { k: 'c', x: 0, y: 0, r: 23.5, s: '#FBD58A', w: 2.4 },
    v > 0.5 && label ? words(0, label.length > 2 ? 8 : 9, label.length > 2 ? 22 : 27, label, '#5E3A06') : null,
    v > 1.5 ? flat('M-20 12L8 -22L15 -18L-13 18Z', '#FFF3D0', 0.75) : null,
  ],
  carrier: ({ v }) => [
    line('M-26 -98Q0 -122 26 -98', '#465056', 8), flat('M-82 0L-82 -76Q-80 -98 -56 -98L60 -98Q82 -96 82 -76L82 0Z', C.slate),
    flat('M-54 -6L-54 -62Q-52 -82 -30 -82L34 -82Q56 -80 56 -62L56 -6Z', '#171612'), line('M66 -70L74 -70M66 -60L74 -60M66 -50L74 -50M-74 -70L-66 -70M-74 -60L-66 -60M-74 -50L-66 -50', '#465056', 3),
    flat('M-54 -6L-54 -76L-86 -62L-86 2Z', '#7C888D', v), line('M-80 -4L-80 -58M-72 -5L-72 -62M-64 -6L-64 -66', '#465056', v ? 3 : 0),
  ],
  /** A pair of eyes in the dark. */
  eyes: (_, { cat }) => cat === 'C2'
    ? [-16, 16].map((x) => ({ k: 'c', x, y: 0, r: 7.4, s: C.mustard, w: 4 } as Node))
    : [line(cat === 'C4' ? 'M-25 -3L-7 -3M7 -3L25 -3M-20 0L-13 0M13 0L20 0' : 'M-24 3Q-16 -6 -8 3M8 3Q16 -6 24 3', '#FBD58A', 3)],
  pawOut: (_, { cat }) => [line('M-34 -12L0 -6', CATS[cat].shade, 12), dot(2, -6, 6.6, CATS[cat].shade)],
  /** Two paws hooked over an edge. */
  paws: (_, { cat }) => [-37, 37].flatMap((x) => [
    flat(`M${x - 8} 12Q${x - 9} -7 ${x} -7Q${x + 9} -7 ${x + 8} 12Q${x} 16 ${x - 8} 12Z`, CATS[cat].body), line(`M${x - 2.6} 6L${x - 2.6} 12M${x + 2.6} 6L${x + 2.6} 12`, CATS[cat].legLine, 1.5),
  ]),
  basketBack: () => [oval(0, -40, 84, 15, C.woodDark), flat('M-70 -42Q0 -62 70 -42L66 -34L-66 -34Z', C.mustard)],
  basketFront: () => [
    flat('M-84 -40Q0 -16 84 -40Q82 -6 58 0L-58 0Q-82 -6 -84 -40Z', C.wood), line('M-80 -24Q0 -2 80 -24M-70 -11Q0 8 70 -11', C.woodDark, 2.4),
    line(Array.from({ length: 11 }, (_, i) => `M${-62 + i * 12.4} ${-29 + Math.abs(i - 5) * -1}l0 -5M${-56 + i * 11.4} ${-15}l0 7`).join(''), C.woodDark, 2), line('M-84 -40Q0 -16 84 -40', '#C18C52', 6),
  ],
  doorframe: ({ v, w }, { tall = 232 }) => [
    flat('M-18 0L-18 -330L18 -330L18 0Z', C.cream), flat('M12 0L12 -330L18 -330L18 0Z', '#E3C48C'),
    line([0.42, 0.54, 0.63].map((k) => `M-12 ${-tall * k}L-1 ${-tall * k}`).join(''), '#8B7A58', 2),
    v > 0.01 ? line(`M-15 0L-15 ${-tall * v}`, C.amber[0], 5) : null, w > 0.5 ? line(`M-14 ${-tall}L4 ${-tall}`, INK, 2.4) : null,
  ],
  crack: () => [line('M-48 0L48 0', C.amber[2], 4)],
  /** The other cats' world: bars of shadow, never a cage. */
  bars: () => [0, 1, 2, 3, 4, 5].map((i) => flat(`M${-270 + i * 104} -460L${-238 + i * 104} -460L${-150 + i * 104} 60L${-182 + i * 104} 60Z`, '#5B3E22', 0.34)),
  sepia: () => [flat('M-700 -900L700 -900L700 200L-700 200Z', '#E9D2A4'), flat('M-700 0L700 0L700 200L-700 200Z', '#D6B57C')],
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
  const draw = PROPS[name.replace(/\d+$/, '')];
  return group(draw(p, c), move(p.x, -p.y, p.r, p.s), p.o < 1 ? { o: p.o } : {});
}
