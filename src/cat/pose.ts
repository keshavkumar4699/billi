export type BodyShape = 'sit' | 'loaf' | 'lie' | 'curl' | 'back' | 'walk' | 'arch' | 'bow';

/** One drawing of her. Every number can be blended; the body shape is swapped. */
export type Pose = {
  body: BodyShape;
  /** Where she is, jump height, size, rotation, and which way she faces (1 or -1). */
  x: number; y: number; s: number; rot: number; flip: number;
  /** Height and width. Paper doesn't shrink: leave w at 0 to keep her volume. */
  h: number; w: number; lean: number;
  /** Head offset, tilt, turn (-1 left to 1 right, beyond 1.3 is profile) and nod. */
  hx: number; hy: number; tilt: number; turn: number; nod: number;
  /** Ears in degrees: 0 upright, 60 flat to the side, negative pricks inward. */
  earL: number; earR: number;
  /** Eyes: 0 closed, 1 at rest, up to 1.5 wide. Pupils from -1 to 1. Joy curves closed eyes upward. */
  eye: number; px: number; py: number; pupil: number; joy: number;
  mouth: number; whisk: number;
  /** Tail: four headings in degrees, 0 is right along the floor, 90 is up. */
  t0: number; t1: number; t2: number; t3: number; tw: number;
  /** How far the tail has left the curve it has in the artwork: 0 keeps that curve and only sways it, 1 follows the headings. */
  tk: number;
  /** Legs: open like a pair of compasses. Gait 1 is a full run. */
  step: number; gait: number;
  /** One raised paw and the point it reaches for. */
  paw: number; pawX: number; pawY: number;
  zig: number; wet: number;
  /** Light: belly rings 0 to 3, edge, fill level 0 to 1, half-rings behind, lit eyes. */
  glow: number; edge: number; fill: number; halo: number; lit: number;
  /** 1 hides her face: seen from behind. */
  behind: number;
  pale: number; tear: number; flush: number; blanket: number;
  /** The brass tag's swing in degrees. */
  tag: number;
  o: number;
};

export const HOME: Pose = {
  body: 'sit', x: 0, y: 0, s: 1, rot: 0, flip: 1,
  h: 1, w: 0, lean: 0,
  hx: 0, hy: 0, tilt: 0, turn: 0.12, nod: 0,
  earL: 0, earR: 0,
  eye: 1, px: 0, py: 0, pupil: 1, joy: 0,
  mouth: 0, whisk: 0,
  t0: 6, t1: 14, t2: 38, t3: 74, tw: 1, tk: 0,
  step: 0, gait: 0,
  paw: 0, pawX: 0, pawY: 0,
  zig: 0, wet: 0,
  glow: 0, edge: 0, fill: 0, halo: 0, lit: 0,
  behind: 0, pale: 0, tear: 0, flush: 0, blanket: 0,
  tag: 0, o: 1,
};

/** Tail shapes the scenes reuse. */
export const TAIL = {
  rest: { t0: 6, t1: 14, t2: 38, t3: 74, tk: 0 },
  flat: { t0: 2, t1: 2, t2: 4, t3: 8, tk: 1 },
  flag: { t0: 16, t1: 74, t2: 92, t3: 95, tk: 1 },
  hook: { t0: 14, t1: 76, t2: 84, t3: -12, tk: 1 },
  hookBack: { t0: 14, t1: 74, t2: 104, t3: 200, tk: 1 },
  stiff: { t0: 20, t1: 34, t2: 42, t3: 44, tk: 1 },
  ess: { t0: 8, t1: 58, t2: 108, t3: 60, tk: 1 },
  wrap: { t0: 186, t1: 182, t2: 180, t3: 172, tk: 1 },
};

const DISCRETE = new Set<keyof Pose>(['body', 'flip', 'behind', 'gait', 'zig']);

/** Left at 0, her width follows her height: shorter is wider. */
export const widthOf = (p: Pose): number => p.w || 1 / Math.sqrt(Math.max(0.3, p.h));

export function blend(a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a;
  if (t >= 1) return b;
  // Blended as plain numbers, a width of 0 would make her thin as a stick on the way.
  if (a.w || b.w) { a = { ...a, w: widthOf(a) }; b = { ...b, w: widthOf(b) }; }
  const out = { ...b } as Record<string, unknown>;
  for (const k of Object.keys(b) as (keyof Pose)[]) {
    if (DISCRETE.has(k)) out[k] = t < 0.35 ? a[k] : b[k];
    else out[k] = (a[k] as number) + ((b[k] as number) - (a[k] as number)) * t;
  }
  return out as Pose;
}
