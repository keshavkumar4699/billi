import { C } from '../theme.ts';
import { CATS, type CatId, type CatSpec } from './cats.ts';
import {
  dot, fill, flatten, group, heartPath, line, move, oval, poly, seeded, spline, straight, toD, zigzag,
  type Art, type Curve, type Pt,
} from './draw.ts';
import { HOME, type Pose } from './pose.ts';

export type Item = 'scarf' | 'ribbon' | 'hat' | 'bobble' | 'raincoat' | 'jumper' | 'shades' | 'pack';
export type Look = {
  /** 0 kitten, 1 young, 2 grown. Fractions are used while she grows. */
  stage: number;
  wear?: Item[];
  /** Dark surroundings: whiskers turn pale so they don't vanish. */
  night?: boolean;
};

const BODY_H = [0.5, 0.76, 1];
const BODY_B = [0.86, 0.94, 1];
const SIZE = [0.86, 0.94, 1];
const at = (list: number[], stage: number) => {
  const i = Math.min(1, Math.floor(stage));
  return list[i] + (list[i + 1] - list[i]) * Math.min(1, stage - i);
};

/** Shared by every body shape. */
type Torso = {
  curve: Curve;
  /** The pin where the head hangs, and how big it is drawn. */
  neck: Pt; headScale: number; headRot: number;
  tail: Pt;
  belly: Pt;
  marks: Art;
  /** Legs behind and in front of the body. */
  back: Art; front: Art;
  collar: 'band' | 'tag' | 'none';
  n: number;
};

const grainCache = new Map<string, string>();
/** A few dozen flecks of paper, always in the same places. */
function grain(seed: number, w: number, h: number, count: number) {
  const key = `${seed}/${w}/${h}`;
  let d = grainCache.get(key);
  if (!d) {
    const r = seeded(seed);
    d = Array.from({ length: count }, () => `M${((r() * 2 - 1) * w).toFixed(1)} ${(-r() * h).toFixed(1)}l${(r() * 1.6 - 0.8).toFixed(1)} ${(0.4 + r()).toFixed(1)}`).join('');
    grainCache.set(key, d);
  }
  return d;
}

/* ---------------------------------------------------------------- markings */

function seatedMarks(cat: CatSpec, b: number, h: number, nx: number, lit: number): Art {
  // v runs from the floor (0) to the neck (1); k squeezes upright marks on a small cat.
  const y = (v: number) => -v * h;
  const k = h / cat.h, bx = b / cat.b;
  switch (cat.id) {
    case 'C1':
      return [
        ...[[0.911, 0.829], [0.763, 0.675], [0.596, 0.5], [0.431, 0.338]].map(([a, z]) =>
          fill(`M-60 ${y(a) + 2}Q0 ${y(a) - 3} 60 ${y(a) - 1}L60 ${y(z) - 1}Q0 ${y(z) - 1} -60 ${y(z) + 3}Z`, C.mustard)),
        fill(`M-60 0L-60 ${y(0.22)}L${-b} ${y(0.244)}C${-b * 0.42} ${y(0.25)} ${-b * 0.24} ${y(0.13)} ${-b * 0.26} 0Z`, C.mustard),
      ];
    case 'C2': {
      const at2: Pt[] = [[-5, 27], [8.2, 26], [1.6, 31], [-9, 40], [-2.8, 41], [6.2, 42.4], [12.8, 36.4], [-9.6, 51.6], [0.2, 51.8], [12, 51.6], [9, 58], [-5, 62.8], [3, 66.4]];
      return [line(at2.map(([x, d]) => `M${nx + x} ${-h + d * k}l${x > 4 ? 0.5 : -0.2} ${6.4 * Math.max(0.7, k)}`).join(''), lit > 0.5 ? C.amber[1] : '#F3E7CE', 1.9)];
    }
    case 'C3':
      return [
        dot(22.6 * bx, y(0.8), 25 * Math.sqrt(k), '#59646C'),
        dot(-35 * bx, y(0.41), 24 * Math.sqrt(k), '#59646C'),
        dot(40 * bx, y(0.35), 23.5 * Math.sqrt(k), '#59646C'),
      ];
    case 'C4':
      return ([[4.4, 0.871], [4, 0.768], [5.4, 0.665], [9.4, 0.561], [17.4, 0.465]] as Pt[]).map(([x, v]) =>
        fill(`M${x * bx} ${y(v)}Q${x * bx + 1} ${y(v) - 3 * k} ${x * bx + 12} ${y(v) - 6 * k}L60 ${y(v) - 13 * k}L60 ${y(v) + 1}Z`, '#5E2C16'));
    case 'C5':
      return ([[-9.6, 117, 3], [-3.6, 104, 3.6], [-13.4, 90, 4], [5.2, 91.6, 3.7], [-3.2, 74.6, 4.4], [-15.6, 59, 4.5], [10.4, 60, 4.5]] as const).map(([x, up, r]) =>
        fill(`M${x * bx} ${y(up / 140) - r}L${x * bx + r} ${y(up / 140) + r * 0.95}L${x * bx - r} ${y(up / 140) + r * 0.95}Z`, '#D6D2C8'));
    case 'C6':
      return [
        fill(`M${nx - cat.n - 3} ${-h - 4}C${nx - cat.n + 2} ${y(0.82)} ${nx - 4} ${y(0.62)} ${nx + 6} ${y(0.53)}C${nx + 7} ${y(0.7)} ${nx + 10} ${y(0.88)} ${nx + cat.n + 2} ${-h - 4}Z`, '#F5E3C2'),
        group([fill(heartPath(5.4), lit > 0.5 ? C.mustard : C.ink)], move(nx - 2.4, y(0.865) + 2, 0, Math.max(0.8, k))),
        line(([[-15.6, 82], [-10.2, 82.4], [-6.6, 76.4], [-18.8, 69], [-11.8, 69.2], [-6.4, 70.8], [-0.8, 67.6], [-15.6, 59], [-9, 55.6], [-3.6, 59.6]] as Pt[])
          .map(([x, up]) => `M${nx + x} ${y(up / 146) - 2}l0.2 ${5 * k}`).join(''), '#A5A198', 1.5),
        group([
          fill(`M${4 * bx} 2C${3 * bx} ${-32 * k} ${9 * bx} ${-56 * k} ${30 * bx} ${-59 * k}L60 ${-61 * k}L60 2Z`, '#F5E3C2'),
          fill(`M0 ${-39 * k}L60 ${-36 * k}L60 ${-24 * k}L0 ${-26.5 * k}Z`, '#211F1B'),
          fill(`M0 ${-12.5 * k}L60 ${-11 * k}L60 4L0 4Z`, '#211F1B'),
        ], undefined, { clip: `M${4 * bx} 2C${3 * bx} ${-32 * k} ${9 * bx} ${-56 * k} ${30 * bx} ${-59 * k}L60 ${-61 * k}L60 2Z` }),
      ];
  }
}

/** The same markings on a cat who is lying, walking or curled. */
function lowMarks(cat: CatSpec, x0: number, x1: number, top: number, headSide: -1 | 1): Art {
  const w = x1 - x0;
  const X = (u: number) => (headSide < 0 ? x0 + u * w : x1 - u * w);
  switch (cat.id) {
    case 'C1':
      return [0.3, 0.48, 0.66, 0.84].map((u) =>
        fill(`M${X(u) - 5} ${-top - 6}Q${X(u) - 9} ${-top / 2} ${X(u) - 5} 4L${X(u) + 6} 4Q${X(u) + 2} ${-top / 2} ${X(u) + 6} ${-top - 6}Z`, C.mustard));
    case 'C2':
      return [];
    case 'C3':
      return [dot(X(0.42), -top * 0.98, top * 0.36, '#59646C'), dot(X(0.82), -top * 0.3, top * 0.38, '#59646C')];
    case 'C4':
      return [0.34, 0.47, 0.6, 0.73, 0.86].map((u) => fill(`M${X(u) - 5} ${-top - 8}L${X(u) + 5} ${-top - 8}L${X(u) + 1} ${-top * 0.42}Z`, '#5E2C16'));
    case 'C5':
      return ([[0.36, 0.66], [0.5, 0.4], [0.62, 0.7], [0.78, 0.46]] as Pt[]).map(([u, v]) =>
        fill(`M${X(u)} ${-top * v - 4}L${X(u) + 4.2} ${-top * v + 4}L${X(u) - 4.2} ${-top * v + 4}Z`, '#D6D2C8'));
    case 'C6': {
      const a = X(0), m = X(0.3), z = X(0.74), e = X(1.1);
      return [
        fill(`M${a} 6L${a} ${-top}Q${m} ${-top * 0.9} ${m} 6Z`, '#F5E3C2'),
        fill(`M${z} 6Q${z} ${-top * 0.8} ${X(0.9)} ${-top - 8}L${e} ${-top - 8}L${e} 6Z`, '#F5E3C2'),
        fill(`M${X(0.68)} ${-top * 0.66}L${e} ${-top * 0.7}L${e} ${-top * 0.42}L${X(0.68)} ${-top * 0.38}Z`, '#211F1B'),
        fill(`M${X(0.68)} ${-top * 0.14}L${e} ${-top * 0.16}L${e} 6L${X(0.68)} 6Z`, '#211F1B'),
      ];
    }
  }
}

/* ------------------------------------------------------------ body shapes */

function torso(cat: CatSpec, p: Pose, stage: number): Torso {
  const wide = p.w || 1 / Math.sqrt(Math.max(0.3, p.h));
  const h = cat.h * at(BODY_H, stage) * p.h;
  const b = cat.b * at(BODY_B, stage) * wide;
  const n = cat.n * (0.5 + wide / 2);
  const g = at(SIZE, stage);
  const leg = (x: number, a: number, len: number, far: boolean, w = 10.5) => {
    const r = (a * Math.PI) / 180;
    return line(`M${x} ${-len}L${x + Math.sin(r) * len} ${-len + Math.cos(r) * len - w / 2}`, far ? cat.shade : cat.body, w);
  };

  if (p.body === 'sit') {
    const nx = cat.nx * (h / cat.h) + p.lean;
    const curve: Curve = {
      m: [nx - n, -h],
      c: [
        [[nx - n - 0.5, -h * 0.7], [-b * 0.82 + p.lean * 0.35, -h * 0.47], [-b * 0.96, -h * 0.16]],
        [[-b, -h * 0.09], [-b, -h * 0.03], [-b, 0]],
        straight([-b, 0], [b * 0.97, 0]),
        [[b * 1.03, -h * 0.05], [b * 1.05, -h * 0.16], [b, -h * 0.27]],
        [[b * 0.92 + p.lean * 0.35, -h * 0.53], [nx + n + 1.5, -h * 0.74], [nx + n, -h]],
      ],
    };
    const lx = cat.legX * (b / cat.b), lh = Math.min(cat.legH * (0.35 + 0.65 * (h / cat.h)), h * 0.5);
    const spread = p.step * 11;
    return {
      curve, neck: [nx, -h], headScale: 1, headRot: 0, tail: [b * 0.72, -6], n,
      belly: [lx * 0.5, -h * 0.28],
      marks: seatedMarks(cat, b, h, nx, p.lit),
      back: [],
      front: p.behind ? [] : [
        line(`M${lx - 6} ${-lh}L${lx - 4.6 - Math.abs(spread) + Math.min(0, spread)} ${-1.4}M${lx + 6} ${-lh}L${lx + 4.6 + Math.abs(spread) + Math.max(0, spread)} ${-1.4}`, cat.legLine, 2.9),
      ],
      collar: 'band',
    };
  }

  // The low shapes are drawn once and scaled by her size and squash.
  const S = (pts: Pt): Pt => [pts[0] * g * wide, pts[1] * g * p.h];
  const shape = (m: Pt, segs: [Pt, Pt, Pt][]): Curve => ({ m: S(m), c: segs.map((s) => s.map(S) as [Pt, Pt, Pt]) });
  const low = (o: { curve: Curve; neck: Pt; tail: Pt; belly: Pt; x0: number; x1: number; top: number; head?: -1 | 1; headScale?: number; headRot?: number; back?: Art; front?: Art; collar?: Torso['collar'] }): Torso => ({
    curve: o.curve, neck: S(o.neck), headScale: (o.headScale ?? 1), headRot: o.headRot ?? 0, tail: S(o.tail), belly: S(o.belly), n: cat.n,
    marks: lowMarks(cat, o.x0 * g * wide, o.x1 * g * wide, o.top * g * p.h, o.head ?? -1),
    back: o.back ?? [], front: o.front ?? [], collar: o.collar ?? 'tag',
  });

  switch (p.body) {
    case 'loaf':
      return low({
        curve: shape([-46, 0], [[[-56, -10], [-54, -36], [-36, -46]], [[-16, -54], [20, -54], [38, -44]], [[54, -34], [58, -12], [50, 0]], straight([50, 0], [-46, 0])]),
        neck: [-15, -38], tail: [44, -6], belly: [-12, -17], x0: -50, x1: 54, top: 50,
        front: [fill(`M${-40 * g * wide} 0Q${-38 * g * wide} ${-9 * g} ${-25 * g * wide} ${-9 * g}Q${-12 * g * wide} ${-9 * g} ${-11 * g * wide} 0ZM${-8 * g * wide} 0Q${-6 * g * wide} ${-9 * g} ${6 * g * wide} ${-9 * g}Q${18 * g * wide} ${-9 * g} ${20 * g * wide} 0Z`, cat.shade)],
      });
    case 'lie':
      return low({
        curve: shape([-52, 0], [[[-62, -6], [-60, -22], [-42, -28]], [[-16, -36], [26, -38], [48, -28]], [[64, -20], [68, -6], [62, 0]], straight([62, 0], [-52, 0])]),
        neck: [-40, -5], tail: [56, -6], belly: [4, -14], x0: -56, x1: 64, top: 34,
        front: [line(`M${-20 * g * wide} ${-5.5 * g}L${-64 * g * wide} ${-5.5 * g}`, cat.shade, 10 * g)], collar: 'none',
      });
    case 'curl':
      return low({
        curve: shape([-46, -12], [[[-52, -42], [-24, -56], [4, -56]], [[36, -56], [56, -38], [54, -16]], [[52, -3], [34, 0], [4, 0]], [[-26, 0], [-44, -2], [-46, -12]]]),
        neck: [-19, -9], tail: [46, -8], belly: [6, -26], x0: -48, x1: 54, top: 54, headRot: -13, headScale: 0.94, collar: 'none',
      });
    case 'back': {
      const paws = (x: number, a: number, far: boolean) => {
        const len = 25 * g, r = (a * Math.PI) / 180, X = x * g * wide, Y = -33 * g * p.h;
        const e: Pt = [X + Math.sin(r) * len, Y - Math.cos(r) * len];
        return line(`M${X} ${Y}L${e[0]} ${e[1]}L${e[0] - 5 * g} ${e[1] + 3 * g}`, far ? cat.shade : cat.body, 10.5 * g);
      };
      const s = p.step * 16;
      return low({
        curve: shape([-34, 0], [[[-46, -8], [-44, -34], [-16, -40]], [[14, -46], [44, -40], [54, -18]], [[58, -6], [54, 0], [46, 0]], straight([46, 0], [-34, 0])]),
        neck: [-33, -43], tail: [52, -7], belly: [8, -26], x0: -40, x1: 54, top: 42, headRot: -134, headScale: 0.9, collar: 'none',
        back: [paws(-4, -6 - s, true), paws(38, 24 + s, true)], front: [paws(-16, -16 + s, false), paws(28, 14 - s, false)],
      });
    }
    case 'walk': {
      const run = p.gait > 0.5;
      const a = run ? p.step * 58 : p.step * 26, len = (run ? 24 : 30) * g * p.h, k = g * wide;
      const pair = (x: number, one: number, two: number): [Art, Art] => [[leg(x * k - 4, two, len, true)], [leg(x * k + 3, one, len, false)]];
      const [b1, f1] = pair(28, a, run ? a * 0.7 : -a), [b2, f2] = pair(-36, run ? -a : -a * 0.9, run ? -a * 0.7 : a * 0.9);
      const lift = run ? 12 : 0;
      return low({
        curve: shape([18, -62 - lift * 0], [[[30, -72], [46, -70], [47, -58]], [[49, -46], [46, -28], [38, -22]], [[16, -17], [-22, -17], [-40, -21]], [[-52, -27], [-54, -48], [-38, -54]], [[-18, -58], [4, -54], [18, -62]]]),
        neck: [35, -58], tail: [-44, -44], belly: [2, -32], x0: -50, x1: 48, top: 60, head: 1,
        back: [...b1, ...b2], front: [...f1, ...f2], collar: 'band',
      });
    }
    case 'arch':
      return low({
        curve: shape([-42, 0], [[[-44, -40], [-34, -92], [0, -94]], [[34, -92], [44, -42], [42, 0]], straight([42, 0], [29, 0]), [[28, -24], [20, -42], [0, -42]], [[-20, -42], [-28, -24], [-29, 0]], straight([-29, 0], [-42, 0])]),
        neck: [-34, -40], tail: [34, -52], belly: [0, -60], x0: -44, x1: 44, top: 92, headScale: 0.96,
      });
    case 'bow':
      return low({
        curve: shape([-64, 0], [[[-68, -11], [-52, -17], [-34, -17]], [[-6, -20], [14, -58], [38, -64]], [[58, -66], [62, -40], [58, 0]], straight([58, 0], [45, 0]), [[44, -10], [42, -18], [34, -18]], [[14, -14], [-10, -2], [-30, 0]], straight([-30, 0], [-64, 0])]),
        neck: [-38, -9], tail: [52, -56], belly: [12, -30], x0: -60, x1: 60, top: 62, collar: 'none',
      });
  }
}

/* ------------------------------------------------------------------- head */

function headPath(hw: number, hh: number, zig: number): string {
  const c: Curve = {
    m: [-0.97 * hw, -0.8 * hh],
    c: [
      [[-0.5 * hw, -1.02 * hh], [0.5 * hw, -1.04 * hh], [0.97 * hw, -0.82 * hh]],
      [[1.04 * hw, -0.62 * hh], [1.03 * hw, -0.45 * hh], [0.96 * hw, -0.34 * hh]],
      [[0.88 * hw, -0.16 * hh], [0.72 * hw, -0.04 * hh], [0.5 * hw, 0.045 * hh]],
      straight([0.5 * hw, 0.045 * hh], [-0.5 * hw, 0.045 * hh]),
      [[-0.72 * hw, -0.04 * hh], [-0.88 * hw, -0.16 * hh], [-0.96 * hw, -0.34 * hh]],
      [[-1.03 * hw, -0.45 * hh], [-1.04 * hw, -0.62 * hh], [-0.97 * hw, -0.8 * hh]],
    ],
  };
  return zig ? zigzag(c, 2.6 * zig) : toD(c);
}

function ears(cat: CatSpec, p: Pose): { outer: [string, string, string]; inner: [string, string, string] }[] {
  const { hw, hh } = cat;
  return ([[-1, cat.tipL, p.earL], [1, cat.tipR, p.earR]] as const).map(([side, tip, a]) => {
    const pivot: Pt = [side * 0.7 * hw, -0.82 * hh];
    const T = (x: number, y: number): Pt => [x * hw, y * hh];
    const outer = [T(side * 0.99, -0.72), T(tip[0], tip[1]), T(side * 0.34, -0.93)] as Pt[];
    const mid: Pt = [(outer[0][0] + outer[1][0] + outer[2][0]) / 3, (outer[0][1] + outer[1][1] + outer[2][1]) / 3];
    const inner = outer.map(([x, y]) => [mid[0] + (x - mid[0]) * 0.58, mid[1] + (y - mid[1]) * 0.58 + 1.5] as Pt);
    const turn = `rotate(${(side * a).toFixed(1)} ${pivot[0].toFixed(1)} ${pivot[1].toFixed(1)})`;
    return { outer: [poly(outer), cat.ear, turn], inner: [poly(inner), cat.earIn, turn] };
  });
}

function face(cat: CatSpec, p: Pose, night: boolean): Art {
  const { hw, hh } = cat;
  const profile = Math.abs(p.turn) > 1.3;
  const way = Math.sign(p.turn), dy = p.nod;
  const dx = profile ? way * hw * 0.3 : p.turn * hw * 0.27;
  const ex = profile ? hw * 0.13 : 0.48 * hw * (1 - Math.min(0.25, Math.abs(p.turn) * 0.12));
  const ey = -0.57 * hh + dy;
  const out: Art = [];
  const eyesAt: [number, number][] = [[-1, dx - ex], [1, dx + ex]];
  const shown = eyesAt.filter(([side]) => !profile || side === way);
  const e = Math.max(0, p.eye);

  if (cat.eyes === 'ring') {
    for (const [side, x] of shown) {
      const R = 9.3 * (1 + Math.max(0, e - 1) * 0.14), y = ey + (side < 0 ? 1.2 : -1);
      if (e < 0.12) {
        // Closed lids on a black face still need to be read.
        const s = p.joy > 0.5 ? -1 : 1;
        out.push(line(`M${x - 7.5} ${y}Q${x} ${y + 7.5 * s} ${x + 7.5} ${y}`, p.lit > 0.5 ? C.amber[1] : '#C98F22', 2.5));
        continue;
      }
      if (p.lit > 0.05) out.push(dot(x, y, R + 2.2 * p.lit, C.amber[2], p.lit));
      out.push(dot(x, y, R, p.lit > 0.5 ? '#FFC94D' : C.mustard));
      const r = Math.min(R - 1.3, 5.2 * p.pupil);
      const reach = R - r - 0.6;
      out.push(dot(x + Math.max(-1, Math.min(1, p.px)) * reach, y + Math.max(-1, Math.min(1, p.py)) * reach, r, C.ink));
      if (e < 0.97) {
        // The black lid slides down over the ring.
        const cut = -R + 2 * R * (1 - e), half = Math.sqrt(Math.max(0, (R + 1) ** 2 - cut * cut));
        out.push(fill(`M${x - half} ${y + cut}A${R + 1} ${R + 1} 0 ${cut > 0 ? 1 : 0} 1 ${x + half} ${y + cut}Z`, cat.head));
        out.push(line(`M${x - half + 1} ${y + cut}L${x + half - 1} ${y + cut}`, '#4A4436', 1.2));
      }
    }
  } else if (cat.eyes === 'arc') {
    for (const [side, x] of shown) {
      const wideUp = Math.max(0, e - 1), soft = Math.max(0, 1 - e);
      const r = 7.8, y = ey + 2 + (side < 0 ? 0.6 : -0.6) - wideUp * 7 + soft * 2.4;
      const depth = 8.6 - wideUp * 9 + soft * 3.2;
      out.push(line(`M${x - r} ${y + 2.5}Q${x} ${y + 2.5 - depth} ${x + r} ${y + 2.5}`, p.lit > 0.5 ? C.mustard : cat.arc!, 2.9));
    }
  } else if (cat.eyes === 'lids') {
    for (const [, x] of shown) {
      const R = 10, open = Math.min(1.5, e);
      // Half lidded at rest, three quarters at most.
      const lid = ey - 2.5 - Math.max(0, open - 1) * 9 + Math.max(0, 1 - open) * 9;
      const cy = ey - 2.5, cut = lid - cy, half = Math.sqrt(Math.max(0, R * R - cut * cut));
      if (open > 0.12) {
        const d = `M${x - half} ${lid}A${R} ${R} 0 ${cut < 0 ? 1 : 0} 0 ${x + half} ${lid}Z`;
        out.push(group([
          fill(d, '#FFF8E8'),
          dot(x + (0.38 + p.px * 0.62) * (R - 4), cy + 2 + p.py * 3, 5.4 * Math.min(1.25, p.pupil), C.ink),
        ], undefined, { clip: d }));
      }
      if (p.lit > 0.5) out.push(line(`M${x - half} ${lid + 2}L${x + half} ${lid + 2}`, C.amber[1], 2.4));
      const bar = Math.max(half, 7.5);
      out.push(line(open > 0.12 ? `M${x - bar - 0.5} ${lid}L${x + bar + 0.5} ${lid}` : `M${x - 8} ${lid - 3}Q${x} ${lid + (p.joy > 0.5 ? -8 : 3)} ${x + 8} ${lid - 3}`, '#26190F', 2.2));
    }
  } else {
    const slip = Math.max(0, e - 1) * 10 + Math.max(0, 1 - e) * 2.5, y = ey + slip;
    out.push(line(`M${dx - ex + 8} ${y - 2}Q${dx} ${y - 6} ${dx + ex - 8} ${y - 2.5}`, C.ink, 1.7));
    if (!profile) out.push(line(`M${dx - ex - 9} ${y - 2}L${-hw - 1} ${y - 4}M${dx + ex + 9} ${y}L${hw + 2} ${y + 1}`, C.ink, 1.5));
    for (const [, x] of shown) {
      out.push(dot(x, y, 9.7, '#171612'));
      if (p.lit > 0.05) out.push(fill(`M${x - 5} ${y + 5}L${x + 2} ${y - 7}L${x + 5} ${y - 6}L${x - 2} ${y + 7}Z`, C.amber[1], p.lit));
    }
  }

  // Nose and mouth.
  const nx = profile ? way * 0.83 * hw : dx * 1.18, ny = -0.43 * hh + dy;
  out.push(fill(`M${nx - 4} ${ny}Q${nx} ${ny - 1.3} ${nx + 4} ${ny}L${nx + 0.4} ${ny + 5.4}Z`, cat.nose));
  if (p.mouth > 0.05) {
    const m = p.mouth;
    out.push(fill(`M${nx - 5 * m} ${ny + 7.5}L${nx + 5 * m} ${ny + 7.5}L${nx} ${ny + 7.5 + 9 * m}Z`, C.orange));
  } else if (cat.eyes !== 'ring') {
    out.push(line(`M${nx + 0.3} ${ny + 5}L${nx - 1.9} ${ny + 8.6}M${nx + 0.3} ${ny + 5}L${nx + 2.5} ${ny + 8.4}`, cat.mouth, 1.3));
  }

  if (p.flush > 0.05) out.push(oval(dx - ex - 3, ny + 5, 5.4, 3.6, C.orange, p.flush * 0.85), oval(dx + ex + 3, ny + 4, 5.4, 3.6, C.orange, p.flush * 0.85));
  if (p.tear > 0.05) {
    const ty = ey + 9 + p.tear * 14;
    out.push(fill(`M${dx - ex} ${ty - 5}Q${dx - ex + 4.4} ${ty + 1} ${dx - ex} ${ty + 4}Q${dx - ex - 4.4} ${ty + 1} ${dx - ex} ${ty - 5}Z`, C.pale, Math.min(1, (1.05 - p.tear) * 5)));
  }

  // Whiskers: pale where they cross a dark face, or everywhere at night.
  const outer = night ? '#E9DFC6' : C.ink, w = p.whisk * 5;
  for (const side of [-1, 1]) {
    if (profile && side !== way) continue;
    const slide = profile ? 0 : dx;
    const x0 = side * 0.56 * hw + slide * 0.55, y0 = -0.3 * hh + dy * 0.7, x1 = side * (hw + 11) + slide * 0.5;
    const rows: [number, number, number][] = [[0, -3.2, -4.8 - w], [0.6, 0, 0.6 - w * 0.6], [1, 3, 7 - w * 0.2]];
    for (const [i, a, b] of rows) {
      const from: Pt = [x0 + side * i, y0 + a], to: Pt = [x1 - side * i * 2, y0 + b + (side > 0 ? -1 : 1)];
      out.push(line(`M${from[0]} ${from[1]}L${to[0]} ${to[1]}`, outer, 1.15));
      if (cat.whiskerIn && !night) {
        const t = Math.min(0.9, (hw * 0.93 - Math.abs(from[0])) / Math.abs(to[0] - from[0]));
        out.push(line(`M${from[0]} ${from[1]}L${from[0] + (to[0] - from[0]) * t} ${from[1] + (to[1] - from[1]) * t}`, cat.whiskerIn, 1.15));
      }
    }
  }
  return out;
}

function headMarks(cat: CatSpec): Art {
  const { hw, hh } = cat;
  if (cat.id === 'C3') return [fill(`M${0.24 * hw} ${-1.2 * hh}C${0.12 * hw} ${-0.72 * hh} ${-0.3 * hw} ${-0.4 * hh} ${-1.2 * hw} ${-0.38 * hh}L${-1.2 * hw} ${-1.2 * hh}Z`, '#59646C')];
  if (cat.id === 'C4') return [[-8, 10, -0.5], [0.6, 12.5, 0], [9, 10, 0.5]].map(([x, len, k]) => fill(`M${x - 2.9} ${-1.04 * hh}L${x + 2.9} ${-1.04 * hh}Q${x + 2.4 - k} ${-0.98 * hh + len * 0.5} ${x - k} ${-0.98 * hh + len}Q${x - 2.6 - k} ${-0.98 * hh + len * 0.5} ${x - 2.9} ${-1.04 * hh}Z`, '#5E2C16'));
  if (cat.id === 'C6') return [fill(`M1 ${-0.8 * hh}C${-0.1 * hw} ${-0.52 * hh} ${-0.42 * hw} ${-0.22 * hh} ${-1.1 * hw} ${-0.18 * hh}L${-1.1 * hw} ${0.2 * hh}L${1.1 * hw} ${0.2 * hh}L${1.1 * hw} ${-0.2 * hh}C${0.46 * hw} ${-0.22 * hh} ${0.14 * hw} ${-0.52 * hh} 1 ${-0.8 * hh}Z`, '#F5E3C2')];
  return [];
}

/* ----------------------------------------------------------------- clothes */

export const WEAR_COLOR: Record<Item, string> = {
  scarf: C.orange, ribbon: '#C8402C', hat: C.mustard, bobble: C.slate, raincoat: C.mustard, jumper: '#E8641C', shades: '#171612', pack: C.mustard,
};

export function headWear(items: Item[], hw: number, hh: number, tilt: number): Art {
  const out: Art = [];
  if (items.includes('hat')) {
    out.push(group([
      fill(`M${-0.52 * hw} 0C${-0.5 * hw} ${-0.52 * hh} ${0.5 * hw} ${-0.52 * hh} ${0.52 * hw} 0Z`, C.mustard),
      fill(`M${-0.53 * hw} ${-3.5}L${0.53 * hw} ${-3.5}L${0.53 * hw} 1L${-0.53 * hw} 1Z`, C.orange),
      oval(0, 1.5, 1.04 * hw, 4.4, '#D98F0E'),
    ], move(0, -0.98 * hh, -3 - tilt * 0.3)));
  }
  if (items.includes('bobble')) {
    out.push(group([
      dot(0, -0.56 * hh, 7, C.orange),
      fill(`M${-0.66 * hw} 2C${-0.66 * hw} ${-0.56 * hh} ${0.66 * hw} ${-0.56 * hh} ${0.66 * hw} 2Z`, C.slate),
      fill(`M${-0.7 * hw} -4Q0 -9.4 ${0.7 * hw} -4L${0.7 * hw} 4.4Q0 -1 ${-0.7 * hw} 4.4Z`, C.orange),
    ], move(0, -0.96 * hh, -2 - tilt * 0.3)));
  }
  if (items.includes('shades')) {
    out.push(
      line(`M${-hw} ${-0.62 * hh}L${hw} ${-0.62 * hh}`, '#171612', 1.6),
      fill(`M${-0.84 * hw} ${-0.72 * hh}L${-0.1 * hw} ${-0.72 * hh}Q${-0.12 * hw} ${-0.36 * hh} ${-0.47 * hw} ${-0.36 * hh}Q${-0.84 * hw} ${-0.36 * hh} ${-0.84 * hw} ${-0.72 * hh}Z`, '#171612'),
      fill(`M${0.84 * hw} ${-0.72 * hh}L${0.1 * hw} ${-0.72 * hh}Q${0.12 * hw} ${-0.36 * hh} ${0.47 * hw} ${-0.36 * hh}Q${0.84 * hw} ${-0.36 * hh} ${0.84 * hw} ${-0.72 * hh}Z`, '#171612'),
    );
  }
  return out;
}

/** Orange wool disappears on the orange cat, so she gets slate blue. */
export const woolFor = (id: CatId) => (id === 'C4' ? { wool: C.slate, dark: '#465056' } : { wool: C.orange, dark: '#E25F12' });

/** `room` is how far the scarf can hang before it meets the floor. */
export function neckWear(items: Item[], n: number, lag: number, id: CatId = 'C2', room = 99): Art {
  const out: Art = [];
  const { wool, dark } = woolFor(id);
  const w = Math.max(15, n + 2.5);
  if (items.includes('scarf')) {
    out.push(
      group([fill('M-6 0L7 0L9 34L-4 36Z', dark), line('M-4 29L9 27M-4.2 24L8.6 22', C.cream, 2), line('M-3 36l0 4M1 36l0 4M5 35l0 4', dark, 2)], move(w * 0.5, 7, -8 - lag, 1, Math.max(0.3, Math.min(1, (room - 6) / 41)))),
      fill(`M${-w} 1Q0 8 ${w} 0Q${w + 3} 8 ${w} 14Q0 21 ${-w} 15Q${-w - 3} 8 ${-w} 1Z`, wool),
      line(`M${-w + 2} 8Q0 15 ${w - 2} 7`, dark, 2.2),
    );
  }
  if (items.includes('ribbon')) {
    out.push(group([
      fill('M0 2L-7 17L-1 15L2 5ZM0 2L8 16L2 15L-1 5Z', '#A93322'),
      fill('M0 0C-5 -9 -16 -10 -16 -1C-16 8 -6 6 0 1ZM0 0C5 -9 16 -10 16 -1C16 8 6 6 0 1Z', '#C8402C'),
      dot(0, 0, 3.6, '#A93322'),
    ], move(0, 8, lag * 0.6)));
  }
  return out;
}

/* --------------------------------------------------------------- whole cat */

/** Mixes a colour toward pale paper, for a weak cat. */
function wash(hex: string, t: number) {
  const a = parseInt(hex.slice(1), 16), b = 0xd9d8ce;
  const mix = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t);
  return `#${((1 << 24) | (mix(16) << 16) | (mix(8) << 8) | mix(0)).toString(16).slice(1)}`;
}
function washArt(art: Art, t: number): Art {
  return art.map((n) => {
    if (!n) return n;
    if (n.k === 'g') return { ...n, c: washArt(n.c, t) };
    const c = { ...n } as { f?: string; s?: string };
    if (c.f?.startsWith('#')) c.f = wash(c.f, t);
    if (c.s?.startsWith('#')) c.s = wash(c.s, t);
    return c as typeof n;
  });
}

/** The middle of her face in scene units, height above the floor, so props can follow it. */
export function faceAt(id: CatId, p: Pose, stage: number): Pt {
  const cat = CATS[id], t = torso(cat, p, stage), reach = at(p.body === 'sit' ? BODY_H : SIZE, stage);
  const a = ((cat.tilt + p.tilt + t.headRot) * Math.PI) / 180, up = cat.hh * 0.5 * t.headScale;
  const x = (t.neck[0] + p.hx * reach + Math.sin(a) * up) * p.s * p.flip, y = (t.neck[1] + p.hy * reach - Math.cos(a) * up) * p.s;
  const r = (p.rot * Math.PI) / 180;
  return [p.x + x * Math.cos(r) - y * Math.sin(r), p.y - (x * Math.sin(r) + y * Math.cos(r))];
}

/** Her head as bare shapes, for marks printed in one colour. The eyes are the middle and size of each ring. */
export function headShapes(id: CatId): { head: string; ears: [outer: string, inner: string][]; eyes: [x: number, y: number, r: number][] } {
  const cat = CATS[id], x = 0.48 * cat.hw, y = -0.57 * cat.hh;
  return { head: headPath(cat.hw, cat.hh, 0), ears: ears(cat, HOME).map((e) => [e.outer[0], e.inner[0]]), eyes: [[-x, y + 1.2, 9.3], [x, y - 1, 9.3]] };
}

/** Her height in this pose, floor to ear tips, before scaling. Useful for framing. */
export const standingHeight = (id: CatId, stage: number) => CATS[id].h * at(BODY_H, stage) + CATS[id].hh * 1.5;

/** What she carries on the road: a cloth pack, a rolled blanket and a book. */
export function pack(id: CatId): Art {
  const plain = id === 'C1' || id === 'C4', cloth = plain ? C.slate : C.mustard, dark = plain ? '#465056' : '#D08A10';
  return [
    group([fill('M-7 0L-7 -26L10 -28L10 0Z', '#7C9A5E'), fill('M7 -1L7 -26.4L10 -26.8L10 -1Z', C.paper), line('M-3 -20L3 -20.6', C.cream, 2)], 'translate(-13 -14) rotate(-14)'),
    fill('M-25 3C-31 -14 -25 -27 -8 -28C12 -30 26 -22 25 -8C25 0 20 4 16 4L-20 5C-23 5 -24 4 -25 3Z', cloth), fill('M-24 -12C-10 -5 12 -5 25 -11C24 -24 10 -29 -8 -28C-18 -27 -23 -21 -24 -12Z', dark), line('M-3 -12L-3 -5M5 -12L5 -5', C.cream, 2.6),
    fill('M-22 -27Q-27 -35 -20 -40L16 -42Q24 -37 20 -29Z', C.cream), line('M-13 -40L-15 -28M10 -42L10 -29', C.orange, 2.8), oval(18, -35.5, 4.4, 6.6, '#E8C98E'),
  ];
}

/** Draws her with the floor at y = 0 and her base centred on x = 0. */
export function drawCat(id: CatId, p: Pose, look: Look): Art {
  const cat = CATS[id], wear = look.wear ?? [];
  const t = torso(cat, p, look.stage);
  const rough = p.zig ? 4.2 : p.wet > 0.3 ? 1.7 * p.wet : 0;
  const bodyD = rough ? zigzag(t.curve, rough) : toD(t.curve);
  const hd = headPath(cat.hw, cat.hh, p.zig ? 1.2 : p.wet > 0.3 ? 0.6 : 0);
  // Head offsets shrink with her, so one scene fits a kitten and a grown cat.
  const reach = p.body === 'sit' ? at(BODY_H, look.stage) : at(SIZE, look.stage);
  const hx = t.neck[0] + p.hx * reach, hy = t.neck[1] + p.hy * reach;
  const headT = move(hx, hy, cat.tilt + p.tilt + t.headRot, t.headScale);
  const earList = ears(cat, p);

  // Tail.
  const k = at(SIZE, look.stage), seg = [23, 22, 20, 17].map((l) => l * k);
  const pts: Pt[] = [t.tail];
  const mirrored = p.body === 'walk';
  [p.t0, p.t1, p.t2, p.t3].forEach((a, i) => {
    const r = ((mirrored ? 180 - a : a) * Math.PI) / 180, [x, y] = pts[i];
    pts.push([x + Math.cos(r) * seg[i], Math.min(-cat.tail.width / 2, y - Math.sin(r) * seg[i])]);
  });
  const inFront = Math.cos((p.t0 * Math.PI) / 180) < -0.95 && !mirrored && p.body !== 'back';
  const tailD = spline(pts), tw = cat.tail.width * p.tw * (0.55 + 0.45 * k);
  const tail: Art = [
    p.zig ? zigTail(pts, tw, cat.tail.color) : line(tailD, cat.tail.color, tw),
    cat.tail.band ? line(tailD, cat.tail.band, tw, { cap: 'butt', dash: cat.tail.dash }) : null,
    inFront && !cat.tail.band ? line(tailD, cat.shade, 1.4, { o: 0.9 }) : null,
  ];

  // The fill rises through body and head like water in a glass.
  const total = -t.neck[1] + cat.hh * 1.4, level = p.fill * total;
  const water = (base: number) => p.fill > 0.01 ? fill(`M-90 ${base - level}Q-30 ${base - level - 1.5} 0 ${base - level}T90 ${base - level}L90 40L-90 40Z`, C.mustard, 0.94) : null;

  const rings: Art = p.glow > 0.02 ? [0, 1, 2].map((i) => {
    const r = Math.max(0, Math.min(1, p.glow - (2 - i))) * 0 + [18, 12, 6.5][i] * Math.min(1, Math.max(0, p.glow - [1.2, 0.5, 0][i]) * [0.75, 1.1, 2][i]);
    return r > 0.4 ? dot(t.belly[0], t.belly[1], r * (0.6 + 0.4 * k), C.amber[i]) : null;
  }) : [];

  const edge = p.edge > 0.02 ? group([
    line(bodyD, C.amber[1], 8 * p.edge), line(tailD, C.amber[1], tw + 8 * p.edge),
    group([line(hd, C.amber[1], 8 * p.edge), ...earList.map((e) => group([line(e.outer[0], C.amber[1], 8 * p.edge)], e.outer[2]))], headT),
  ]) : null;
  const halo: Art = p.halo > 0.02 ? [2, 1, 0].map((i) => {
    const r = [52, 70, 88][i] * Math.min(1, Math.max(0, p.halo - i));
    return r > 1 ? dot(t.neck[0], t.neck[1] * 0.72, r, C.amber[2 - i], i === 2 ? 0.55 : i === 1 ? 0.75 : 0.95) : null;
  }) : [];

  const coat = wear.includes('raincoat') ? C.mustard : wear.includes('jumper') ? (id === 'C4' ? C.slate : '#E8641C') : null;
  const bodyArt: Art = [
    fill(bodyD, p.behind ? cat.body : cat.body),
    group([
      water(0),
      ...(p.behind ? [] : t.marks),
      line(grain(3, 66, 170, 90), cat.grain, 0.9, { o: 0.34 }),
    ], undefined, { clip: bodyD }),
  ];
  const coatTop = p.body === 'sit' ? t.neck[1] - 6 : -130;
  const coatArt: Art = coat ? [
    group([
      // Seated, the coat hangs from her neck. Lying down or walking, it covers her back.
      fill(`M-90 ${coatTop}L90 ${coatTop}L90 ${p.body === 'sit' ? -12 : -5}L-90 ${p.body === 'sit' ? -12 : -5}Z`, coat),
      wear.includes('raincoat')
        ? p.body === 'sit' && line(`M${t.neck[0]} ${t.neck[1] - 4}L${t.belly[0]} 0`, '#CF8A0F', 1.8)
        : line((p.body === 'sit' ? [0.8, 0.55] : [0.9, 0.5]).map((v) => `M-60 ${(p.body === 'sit' ? t.neck[1] : t.belly[1] * 2) * v}${Array.from({ length: 12 }, (_, i) => `l5 ${i % 2 ? 6 : -6}l5 ${i % 2 ? -6 : 6}`).join('')}`).join(''), C.cream, 2.4),
      wear.includes('raincoat') && p.body === 'sit' ? group([dot(t.neck[0] + 5, t.neck[1] * 0.78, 1.9, '#8A5A08'), dot(t.neck[0] + 5, t.neck[1] * 0.6, 1.9, '#8A5A08')]) : null,
      line(grain(5, 66, 170, 70), '#7A4A05', 0.9, { o: 0.2 }),
    ], undefined, { clip: bodyD }),
  ] : [];

  const collar: Art = [];
  const neckAt = move(hx, hy, (cat.tilt + p.tilt) * 0.35);
  if (t.collar !== 'none' && !coat) {
    const w = t.n + 1.6, lift = p.body === 'sit' || p.body === 'walk' ? 0 : 3;
    collar.push(group([
      t.collar === 'band' && fill(`M${-w} ${0.5}Q0 ${6} ${w} ${0.5}L${w} ${5.5}Q0 ${11.5} ${-w} ${5.5}Z`, C.collar),
      !p.behind && group([
        line('M0 0L0 3', '#8A6A2C', 1.2),
        fill('M-4.1 3.4Q-4.1 2 -2.6 2L2.6 2Q4.1 2 4.1 3.4L4.1 9.4Q4.1 12.2 0 12.6Q-4.1 12.2 -4.1 9.4Z', C.brass),
        line('M-1.8 6.4L1.8 6.1M-1.8 8.6L1 8.4', '#9C7630', 0.8),
      ], move(1, 7.6 - lift, p.tag)),
    ], neckAt));
  }

  const head: Art = [
    group([
      ...earList.flatMap((e): Art => [
        group([fill(e.outer[0], e.outer[1])], e.outer[2]),
        p.behind ? null : group([fill(e.inner[0], e.inner[1])], e.inner[2]),
      ]),
      coat && wear.includes('raincoat') ? fill(hoodPath(cat.hw, cat.hh), C.mustard) : null,
      fill(hd, cat.head),
      group([
        p.fill > 0.01 ? water(-t.neck[1]) : null,
        ...(p.behind ? [] : headMarks(cat)),
        line(grain(7, 36, 52, 30), cat.grain, 0.9, { o: 0.34 }),
      ], undefined, { clip: hd }),
      ...(p.behind ? [] : [group(face(cat, p, !!look.night))]),
      ...headWear(wear, cat.hw, cat.hh, p.tilt),
    ], headT),
  ];

  const arm: Art = p.paw > 0.03 ? (() => {
    // High reaches start from the shoulder, low ones from the elbow.
    const high = Math.max(0, Math.min(1, ((-p.pawY * reach) / -t.neck[1] - 0.35) * 1.6));
    const side = Math.sign(p.pawX - t.belly[0]) || 1;
    const from: Pt = p.body === 'sit' ? [t.belly[0] + side * (3 + high * 9), t.neck[1] * (0.4 + 0.22 * high)] : [t.neck[0] + 8, t.neck[1] * 0.5];
    const rest: Pt = [from[0], -5];
    const to: Pt = [rest[0] + (p.pawX - rest[0]) * p.paw, rest[1] + (p.pawY * (p.body === 'sit' ? reach : 1) - rest[1]) * p.paw];
    const bend: Pt = [(from[0] + to[0]) / 2 + side * (high * 17 + 3), (from[1] + to[1]) / 2 + 5 + high * 12];
    const d = `M${from[0]} ${from[1]}Q${bend[0]} ${bend[1]} ${to[0]} ${to[1]}`, w = 11.5 * (0.72 + 0.28 * k);
    return [
      line(d, cat.shade, w + 2.6), dot(to[0], to[1], w * 0.62 + 1.3, cat.shade),
      line(d, coat ?? cat.body, w), dot(to[0], to[1], w * 0.62, cat.body),
    ];
  })() : [];

  const blanket: Art = p.blanket > 0.05 ? (() => {
    const box = flatten(t.curve, 4), x0 = Math.min(...box.map((q) => q[0])) - 7, x1 = Math.max(...box.map((q) => q[0])) + 7;
    const top = t.neck[1] * (0.25 + 0.7 * Math.min(1, p.blanket)) - 2, cx = t.neck[0];
    const d = p.body === 'sit'
      ? `M${x0} 0C${x0 - 2} ${top * 0.4} ${cx - 26} ${top * 0.8} ${cx - 21} ${top}Q${cx} ${top + 9} ${cx + 21} ${top}C${cx + 30} ${top * 0.8} ${x1 + 2} ${top * 0.4} ${x1} 0Z`
      : `M${x0 + 14} 0C${x0 + 10} ${top * 0.9} ${cx - 2} ${top * 1.25 - 10} ${cx + 22} ${top * 1.2 - 12}C${x1 - 14} ${top * 1.1 - 16} ${x1 + 6} ${top * 0.6} ${x1 + 2} 0Z`;
    return [fill(d, '#F6DDA9'), group([line(`M${x0} -7L${x1} -7M${x0} -13L${x1} -13`, C.mustard, 2.6), line(grain(9, 70, 100, 40), '#B98A3C', 0.9, { o: 0.3 })], undefined, { clip: d })];
  })() : [];

  const carried: Art = wear.includes('pack') && p.body === 'walk'
    ? [line(`M${4 * k} ${-52 * k * p.h}Q${13 * k} ${-36 * k} ${3 * k} ${-19 * k}`, id === 'C1' || id === 'C4' ? '#465056' : '#D08A10', 4 * k), group(pack(id), move(-13 * k, (-51 - Math.abs(p.step) * 1.5) * k * p.h, -4 + p.step * 2.5, k * 0.94))] : [];

  let all: Art = [
    ...halo, edge,
    ...(inFront ? [] : tail),
    ...t.back, ...bodyArt, ...t.front, ...coatArt,
    ...carried,
    ...blanket,
    ...rings,
    ...(inFront ? tail : []),
    ...collar,
    group(neckWear(wear, t.n, p.tag * 0.5 + p.lean * 0.6, id, -hy), neckAt),
    ...(p.body === 'back' || p.pawY < hy ? [...arm, ...head] : [...head, ...arm]),
  ];
  if (p.paw > 0.03 && p.pawY < hy) all = [...all, ...arm];
  if (p.pale > 0.02) all = washArt(all, p.pale * 0.24);
  return [group(all, `${move(p.x, -p.y, p.rot, p.s * p.flip, p.s)}`, p.o < 1 ? { o: p.o } : {})];
}

function hoodPath(hw: number, hh: number) {
  return `M${-1.14 * hw} ${-0.1 * hh}C${-1.3 * hw} ${-0.8 * hh} ${-1.16 * hw} ${-1.1 * hh} ${-0.96 * hw} ${-1.5 * hh}Q${-0.8 * hw} ${-1.62 * hh} ${-0.6 * hw} ${-1.24 * hh}Q0 ${-1.34 * hh} ${0.5 * hw} ${-1.26 * hh}Q${0.7 * hw} ${-1.66 * hh} ${0.9 * hw} ${-1.52 * hh}C${1.14 * hw} ${-1.1 * hh} ${1.3 * hw} ${-0.8 * hh} ${1.14 * hw} ${-0.1 * hh}Q0 ${0.3 * hh} ${-1.14 * hw} ${-0.1 * hh}Z`;
}

/** A bristling tail: twice as wide, with a torn edge. */
function zigTail(pts: Pt[], w: number, color: string) {
  const mid: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < 3; j++) mid.push([0, 1].map((k) => pts[i][k] + ((pts[i + 1][k] - pts[i][k]) * j) / 3) as Pt);
  mid.push(pts[pts.length - 1]);
  const side = (s: number) => mid.map((p, i): Pt => {
    const a = mid[Math.max(0, i - 1)], b = mid[Math.min(mid.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const r = (w * (i % 2 ? 1.25 : 0.72)) * Math.sin(Math.PI * Math.min(0.94, 0.3 + (i / mid.length) * 0.66));
    return [p[0] - (dy / len) * r * s, Math.min(0, p[1] + (dx / len) * r * s)];
  });
  return fill(poly([...side(1), ...side(-1).reverse()]), color);
}
