import { C } from '../theme.ts';
import { CATS, type CatId, type CatSpec } from './cats.ts';
import { bend, bendCurve, fill, line, poly, straight, toD, type Art, type Curve, type Pt } from './draw.ts';
import { floorShade, grain, GRAIN } from './grain.ts';
import type { Pose } from './pose.ts';
import { tailWay } from './tail.ts';
import { TRACED } from './traced.ts';

/*
 * Growing up: three sizes of every cat. The grown one is the artwork. A kitten has the same shape and the same full-size
 * head on a shorter, narrower body, so her head is nearly half her height.
 */
const TALL = [0.56, 0.78, 1];
const WIDE = [0.74, 0.88, 1];
const SIZE = [0.74, 0.88, 1];
const between = (list: number[], stage: number) => { const i = Math.min(1, Math.floor(stage)); return list[i] + (list[i + 1] - list[i]) * Math.min(1, stage - i); };
export const bodyTall = (stage: number) => between(TALL, stage);
export const bodySize = (stage: number) => between(SIZE, stage);
/** Offsets in a pose shrink with her, so one scene fits a kitten and a grown cat. */
export const reachOf = (p: Pose, stage: number) => (p.body === 'sit' ? bodyTall(stage) : bodySize(stage));

/** Shared by every body shape. */
export type Torso = {
  curve: Curve;
  /** The pin where the head hangs, how big it is drawn, and how far the neck slopes. */
  neck: Pt; headScale: number; headRot: number; slope: number;
  tail: { at: Pt; rest: boolean; way: 1 | -1 };
  belly: Pt;
  marks: Art; paper: Art;
  /** Stretches the paper's flecks with her. */
  stretch: string;
  /** Legs behind and in front of the body. */
  back: Art; front: Art;
  collar: 'band' | 'tag' | 'none';
  /** Half her neck's width. */
  n: number;
};

const r2 = (v: number) => Math.round(v * 100) / 100;

/* -------------------------------------------------- sitting: the artwork */

/** Marks only her front shows, by their place in the traced list. */
const FRONT: Partial<Record<CatId, number[]>> = { C2: [0], C5: [0], C6: [0, 1, 2] };
/** The middle of the tuxedo cat's printed heart. */
const HEART: Pt = [-11.4, -133];

function sitting(cat: CatSpec, p: Pose, stage: number): Torso {
  const t = TRACED[cat.id], H = bodyTall(stage) * p.h, wide = (p.w || 1 / Math.sqrt(Math.max(0.3, p.h))) * between(WIDE, stage), top = 0.5 + wide / 2;
  // Every point of the artwork goes through this. At rest it gives back exactly the artwork.
  const f = (x: number, y: number): Pt => { const v = Math.max(0, -y / cat.h); return [x * (wide + (top - wide) * Math.min(1.1, v)) + p.lean * v ** 1.5, y * H]; };
  const [l, r] = t.neck, neck = f(cat.nx, -cat.h), hide = p.behind ? FRONT[cat.id] ?? [] : [], lit = p.lit > 0.5;
  const beat = 1 + Math.max(0, p.eye - 1) * 0.5, hop = Math.max(0, p.eye - 1) * 6;
  const marks: Art = t.marks.map(([d, c], i) => {
    if (hide.includes(i)) return null;
    if (cat.id === 'C6' && i === 1) return fill(bend(d, (x, y) => f(HEART[0] + (x - HEART[0]) * beat, HEART[1] + (y - HEART[1]) * beat - hop)), lit ? C.mustard : c);
    return fill(bend(d, f), cat.id === 'C2' && lit ? C.amber[1] : c);
  });
  const step = p.step * 11, feet = [-Math.abs(step) + Math.min(0, step), Math.abs(step) + Math.max(0, step)];
  const g = GRAIN[cat.id];
  return {
    curve: bendCurve(t.body, f), neck, headScale: 1, headRot: 0, slope: (Math.atan2(r[1] - l[1], r[0] - l[0]) * 180) / Math.PI,
    tail: { at: p.tk < 0.001 ? f(...(t.tail.pts[0].slice(0, 2) as Pt)) : mixPt(f(...(t.tail.pts[0].slice(0, 2) as Pt)), [cat.b * 0.72 * wide * tailWay(cat.id), -6], p.tk), rest: true, way: tailWay(cat.id) },
    belly: f((cat.nx + 2) * 0.4, -cat.h * 0.28), marks: [...marks, ...t.lines.map(([d, c, w]) => line(bend(d, f), c, w))],
    paper: [...floorShade(cat.id), ...grain(`${cat.id}sit`, t.body, cat.grain, { ...g })], stretch: `scale(${r2((wide + top) / 2)} ${r2(H)})`,
    back: [], front: p.behind ? [] : t.legs.map((d, i) => fill(bend(d, (x, y) => { const q = f(x, y); return [q[0] + feet[i] * (1 - Math.min(1, -y / 48)), q[1]]; }), cat.legLine)),
    collar: 'band', n: cat.n * top,
  };
}
const mixPt = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/* ------------------------------------- lying, walking, stretching, curled */

type Low = { m: Pt; c: [Pt, Pt, Pt][]; neck: Pt; tail: Pt; belly: Pt; x: [rear: number, front: number]; top: number; rot?: number; size?: number; collar?: Torso['collar'] };

/** Drawn by hand to go with the artwork: the same paper, the same plain curves, standing on the same floor. */
const LOW: Record<Exclude<Pose['body'], 'sit'>, Low> = {
  loaf: {
    m: [-54, 0], c: [[[-64, -12], [-62, -44], [-40, -55]], [[-18, -65], [24, -64], [45, -52]], [[62, -40], [67, -14], [58, 0]], straight([58, 0], [-54, 0])],
    neck: [-17, -43], tail: [50, -7], belly: [-10, -20], x: [64, -60], top: 62, collar: 'tag',
  },
  lie: {
    m: [-60, 0], c: [[[-72, -7], [-70, -27], [-48, -34]], [[-18, -43], [30, -46], [56, -34]], [[74, -23], [79, -7], [72, 0]], straight([72, 0], [-60, 0])],
    neck: [-44, -4], tail: [64, -7], belly: [6, -17], x: [76, -66], top: 43, collar: 'none',
  },
  curl: {
    m: [-56, -14], c: [[[-62, -50], [-30, -67], [6, -67]], [[44, -67], [67, -45], [65, -19]], [[63, -3], [40, 0], [6, 0]], [[-32, 0], [-54, -2], [-56, -14]]],
    neck: [-21, -8], tail: [54, -9], belly: [8, -30], x: [66, -56], top: 66, rot: -13, size: 0.95, collar: 'none',
  },
  back: {
    m: [-40, 0], c: [[[-54, -9], [-52, -40], [-19, -47]], [[17, -54], [52, -47], [64, -21]], [[68, -7], [63, 0], [54, 0]], straight([54, 0], [-40, 0])],
    neck: [-38, -48], tail: [60, -8], belly: [10, -30], x: [64, -46], top: 50, rot: -134, size: 0.92, collar: 'none',
  },
  walk: {
    m: [24, -95], c: [[[22, -80], [13, -69], [-5, -67]], [[-24, -65], [-40, -70], [-51, -62]], [[-61, -54], [-61, -40], [-54, -31]], [[-40, -25], [0, -27], [24, -29]], [[42, -31], [51, -45], [53, -62]], [[54, -74], [56, -84], [57, -95]], straight([57, -95], [24, -95])],
    neck: [40.5, -92], tail: [-52, -54], belly: [0, -40], x: [-58, 54], top: 72, collar: 'band',
  },
  arch: {
    m: [-52, 0], c: [[[-54, -48], [-44, -108], [2, -110]], [[44, -108], [56, -52], [52, 0]], straight([52, 0], [36, 0]), [[35, -27], [25, -48], [0, -48]], [[-23, -48], [-35, -27], [-36, 0]], straight([-36, 0], [-52, 0])],
    neck: [-42, -52], tail: [42, -66], belly: [2, -74], x: [54, -54], top: 108, size: 0.97, collar: 'tag',
  },
  bow: {
    m: [-72, 0], c: [[[-78, -12], [-60, -21], [-39, -21]], [[-8, -25], [13, -68], [42, -76]], [[64, -78], [70, -47], [66, 0]], straight([66, 0], [51, 0]), [[50, -12], [47, -21], [39, -21]], [[16, -17], [-11, -2], [-35, 0]], straight([-35, 0], [-72, 0])],
    neck: [-44, -10], tail: [58, -66], belly: [14, -36], x: [68, -70], top: 74, collar: 'none',
  },
};

/** Her markings on a long, low body. u runs from her chest (0) to her rump (1). */
function lowMarks(cat: CatSpec, b: Low): Art {
  const w = b.x[0] - b.x[1], X = (u: number) => b.x[1] + u * w, s = Math.sign(w), T = b.top, up = b === LOW.walk ? 30 : 0, M = T - up, Y = (v: number) => -(up + v * M);
  switch (cat.id) {
    case 'C1':
      // The same wide mustard bands, now running round her.
      return [0.27, 0.45, 0.63, 0.81].map((u) => fill(`M${X(u) - 6.4} ${Y(1.2)}C${X(u) - 9.5} ${Y(0.7)} ${X(u) - 9.5} ${Y(0.3)} ${X(u) - 6} ${Y(-0.2)}L${X(u) + 5.6} ${Y(-0.2)}C${X(u) + 2.5} ${Y(0.3)} ${X(u) + 2.5} ${Y(0.7)} ${X(u) + 6} ${Y(1.2)}Z`, C.mustard));
    case 'C2':
      return [fill([[0.2, 0.62], [0.235, 0.36], [0.27, 0.74], [0.29, 0.5], [0.33, 0.3], [0.345, 0.64], [0.385, 0.46]].map(([u, v]) => `M${r2(X(u) - 0.5)} ${r2(Y(v))}C${r2(X(u) + 0.8)} ${r2(Y(v) + 0.6)} ${r2(X(u) + 0.9)} ${r2(Y(v) + 6)} ${r2(X(u) - 0.3)} ${r2(Y(v) + 6.4)}C${r2(X(u) - 1)} ${r2(Y(v) + 5)} ${r2(X(u) - 1)} ${r2(Y(v) + 1.4)} ${r2(X(u) - 0.5)} ${r2(Y(v))}Z`).join(''), '#F3E7CE')];
    case 'C3':
      return [ring(X(b === LOW.loaf ? 0.58 : b === LOW.curl ? 0.5 : 0.4), Y(1.02), b === LOW.loaf ? 19 : 22), ring(X(0.86), Y(0.32), 23), ...(b === LOW.walk ? [ring(X(0.02), Y(0.3), 14)] : [])].map((d) => fill(d, '#5A6368'));
    case 'C4':
      // Thick at the edge of her back, pointed toward her belly.
      return [0.3, 0.43, 0.56, 0.69, 0.82].map((u) => fill(`M${X(u) - 5.4} ${Y(1.3)}L${X(u) + 5} ${Y(1.3)}C${X(u) + 4.4} ${Y(0.84)} ${X(u) + 2.6} ${Y(0.6)} ${X(u) + 1.4} ${Y(0.44)}C${X(u) + 0.4} ${Y(0.4)} ${X(u) - 0.6} ${Y(0.42)} ${X(u) - 1} ${Y(0.46)}C${X(u) - 3} ${Y(0.64)} ${X(u) - 5} ${Y(0.86)} ${X(u) - 5.4} ${Y(1.3)}Z`, '#5B2D17'));
    case 'C5':
      return [fill([[0.3, 0.72], [0.42, 0.42], [0.53, 0.76], [0.64, 0.44], [0.76, 0.7], [0.86, 0.38]].map(([u, v]) => `M${X(u)} ${Y(v) - 4.6}L${X(u) + 4.6} ${Y(v) + 4}L${X(u) - 4.6} ${Y(v) + 4}Z`).join(''), '#D9D5CC')];
    case 'C6': {
      // A cream chest, a flat heart, and her banded hindquarter.
      const z = X(0.7), e = X(1.12), rump = `M${z} ${Y(-0.2)}C${z - s * 1} ${Y(0.5)} ${X(0.8)} ${Y(0.9)} ${X(0.95)} ${Y(1.05)}L${e} ${Y(1.05)}L${e} ${Y(-0.2)}Z`;
      return [
        fill(`M${X(-0.06)} ${Y(-0.2)}L${X(-0.06)} ${Y(0.92)}C${X(0.12)} ${Y(0.8)} ${X(0.24)} ${Y(0.4)} ${X(0.27)} ${Y(-0.2)}Z`, '#F8E6C2'), fill(rump, '#F5E1B9'),
        fill(`M${z - s * 1} ${Y(0.5)}C${X(0.84)} ${Y(0.56)} ${X(0.96)} ${Y(0.58)} ${e} ${Y(0.58)}L${e} ${Y(0.34)}C${X(0.96)} ${Y(0.34)} ${X(0.84)} ${Y(0.32)} ${z - s * 2} ${Y(0.26)}Z`, '#1F1D17'),
      ];
    }
  }
}
const ring = (x: number, y: number, r: number) => `M${r2(x - r)} ${r2(y)}C${r2(x - r)} ${r2(y - r * 1.33)} ${r2(x + r)} ${r2(y - r * 1.33)} ${r2(x + r)} ${r2(y)}C${r2(x + r)} ${r2(y + r * 1.33)} ${r2(x - r)} ${r2(y + r * 1.33)} ${r2(x - r)} ${r2(y)}Z`;

/** A leg cut from a strip: wider at the hip, flat at the foot. */
function strip(x: number, y: number, a: number, len: number, color: string, top = 15, foot = 10.5): Art[number] {
  const r = (a * Math.PI) / 180, fx = x + Math.sin(r) * len, fy = Math.min(0, y + Math.cos(r) * len), turn = Math.cos(r);
  // Nearly upright legs stand flat. In a stride the foot follows the leg.
  const flat = Math.abs(a) < 34, px = flat ? foot / 2 : (foot / 2) * turn, py = flat ? 0 : (foot / 2) * Math.sin(r);
  return fill(poly([[x - top / 2, y], [x + top / 2, y], [fx + px, fy - py], [fx - px, fy + py]]), color);
}

function low(cat: CatSpec, p: Pose, stage: number): Torso {
  const b = LOW[p.body as keyof typeof LOW], g = bodySize(stage), wide = p.w || 1 / Math.sqrt(Math.max(0.3, p.h)), sx = g * wide, sy = g * p.h;
  const f = (x: number, y: number): Pt => [x * sx, y * sy], curve: Curve = { m: b.m, c: b.c };
  const back: Art = [], front: Art = [], own = CATS[cat.id];
  if (p.body === 'walk') {
    const run = p.gait > 0.5, a = p.step * (run ? 58 : 25), len = (run ? 30 : 37) * sy, hip = (run ? -34 : -37) * sy;
    back.push(strip(-46 * sx, hip, run ? -a * 0.7 : a * 0.9, len, own.shade, 14 * sx, 9.5 * sx), strip(27 * sx, hip, run ? a * 0.7 : -a, len, own.shade, 14 * sx, 9.5 * sx));
    front.push(strip(-38 * sx, hip, run ? -a : -a * 0.9, len, own.body, 17 * sx, 10.5 * sx), strip(38 * sx, hip, a, len, own.body, 15 * sx, 10.5 * sx));
    // The tuxedo cat's socks and the striped cat's bands stay with the body; her feet are plain.
  } else if (p.body === 'loaf') {
    front.push(...[-34, -4].map((x) => fill(bend(`M${x - 13} 0C${x - 13} -11 ${x + 13} -11 ${x + 13} 0Z`, f), own.shade)));
  } else if (p.body === 'lie') {
    front.push(line(bend('M-24 -6L-72 -6', f), own.shade, 11 * g));
  } else if (p.body === 'back') {
    const s = p.step * 16, paw = (x: number, a: number, far: boolean) => {
      const len = 29 * g, r = (a * Math.PI) / 180, [X, Y] = f(x, -37), e: Pt = [X + Math.sin(r) * len, Y - Math.cos(r) * len];
      return line(`M${r2(X)} ${r2(Y)}L${r2(e[0])} ${r2(e[1])}L${r2(e[0] - 6 * g)} ${r2(e[1] + 3.4 * g)}`, far ? own.shade : own.body, 12 * g);
    };
    back.push(paw(-5, -6 - s, true), paw(44, 24 + s, true)); front.push(paw(-19, -16 + s, false), paw(32, 14 - s, false));
  }
  return {
    curve: bendCurve(curve, f), neck: f(...b.neck), headScale: b.size ?? 1, headRot: b.rot ?? 0, slope: 0, tail: { at: f(...b.tail), rest: false, way: p.body === 'walk' ? -1 : 1 }, belly: f(...b.belly),
    marks: lowMarks(cat, b).map((m) => (m && m.k === 'p' ? { ...m, d: bend(m.d, f) } : m)),
    paper: grain(`${cat.id}${p.body}`, curve, cat.grain, { light: Math.round(GRAIN[cat.id].light * 0.66), dark: Math.round(GRAIN[cat.id].dark * 0.66), low: GRAIN[cat.id].low }), stretch: `scale(${r2(sx)} ${r2(sy)})`,
    back, front, collar: b.collar ?? 'none', n: cat.n * (p.body === 'walk' ? 0.94 * sx : g),
  };
}

export const torso = (cat: CatSpec, p: Pose, stage: number): Torso => (p.body === 'sit' ? sitting(cat, p, stage) : low(cat, p, stage));
export const outline = toD;
