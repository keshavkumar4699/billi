import { HOME, TAIL, type Pose } from './pose.ts';
import { PROP, type PropState } from './props.ts';

export type SetId = 'PAGE' | 'ROOM' | 'SHOP' | 'SHELTER' | 'DOORWAY' | 'YARD' | 'CANAL' | 'PLAIN' | 'SHELF';
export type Cam = { x: number; y: number; s: number };
export type Key = { t: number; cat: Pose; pal: Pose | null; cam: Cam; props: Record<string, PropState> };
export type Cue = [number, string];
export type Scene = {
  id: SceneId; set: SetId; length: number;
  /** The six drawings of the spec. */
  keys: Key[];
  /** The same, and for a loop the first one again at the end, so it closes without a jump. */
  path: Key[];
  /** What happens after the last frame: back home, hold frames 5 and 6, or start again. */
  then: 'home' | 'hold' | 'loop';
  sound: Cue[]; buzz: Cue[];
  /** Its sound and touch belong to every round of a loop, and not only to the first. */
  again: boolean;
  /** It plays in the evening, whatever the time of day: from which second on, and how late it is. */
  light?: Light;
};
export type Light = [from: number, hour: 'dusk' | 'night'];

type Change = Partial<Pose>;
type Things = { cam?: Partial<Cam>; pal?: Change; [prop: string]: Partial<PropState> | Partial<Cam> | Change | null | undefined };
type Row = [number, Change, Things?];
type Options = {
  then?: Scene['then']; sound?: Cue[]; buzz?: Cue[]; again?: boolean; light?: Light;
  /** The drawing a loop passes through on its way back to the first. */
  back?: number;
};

/** Props that stand behind her unless a scene says otherwise. */
const BEHIND = new Set(['cushion', 'page', 'upright', 'stack', 'pool', 'beam', 'sunpatch', 'ring', 'puddle', 'prints', 'shade', 'carrier', 'doorframe', 'crack', 'bars', 'sepia', 'basketBack', 'catShadow', 'hook', 'heap', 'cards', 'blanketFlat', 'badge', 'wrinkle']);

const DOWN = new Set<Pose['body']>(['lie', 'back', 'curl']);
/** A loop ends on the drawing it starts with. From the floor she gets up in two moves, not one. */
function round(keys: Key[], length: number, via?: number): Key[] {
  const first = keys[0], last = keys[keys.length - 1], t = (last.t + length) / 2, a = last.cat, b = first.cat;
  const way = via !== undefined ? { ...keys[via], t }
    : DOWN.has(a.body) && !DOWN.has(b.body) ? { ...first, t, cat: { ...b, ...sit, flip: a.flip, x: a.x + (b.x - a.x) * 0.4, y: a.y + (b.y - a.y) * 0.4, h: 0.6, hy: 12, nod: 4, turn: 0.1, eye: 0.5, joy: 0, paw: 0 } } : null;
  return [...keys, ...(way ? [way] : []), { ...first, t: length }];
}

/** Rows list only what changes; everything else carries on from the frame before. */
function build(id: SceneId, set: SetId, length: number, rows: Row[], o: Options = {}): Scene {
  let cat = HOME, pal: Pose | null = null, cam: Cam = { x: 0, y: 0, s: 1 };
  let props: Record<string, PropState> = {};
  const keys = rows.map(([t, change, things = {}]): Key => {
    // A tail set by hand follows those headings instead of its resting curve.
    cat = { ...cat, ...(change.t0 !== undefined && change.tk === undefined ? { tk: 1 } : {}), ...change };
    props = { ...props };
    for (const [name, p] of Object.entries(things)) {
      if (name === 'cam') cam = { ...cam, ...(p as Partial<Cam>) };
      else if (name === 'pal') pal = { ...(pal ?? HOME), ...(p as Change) };
      else if (p === null) props[name] = { ...props[name], o: 0 };
      else {
        const before = props[name] ?? { ...PROP, z: BEHIND.has(name.replace(/\d+$/, '')) ? -1 : 1 };
        props[name] = { ...before, ...(before.o === 0 ? { o: 1 } : {}), ...(p as Partial<PropState>) };
      }
    }
    return { t, cat, pal, cam, props };
  });
  return { id, set, length, keys, path: o.then === 'loop' ? round(keys, length, o.back) : keys, then: o.then ?? 'home', sound: o.sound ?? [], buzz: o.buzz ?? [], again: !!o.again, light: o.light };
}

// Faces.
const rest: Change = { eye: 1, pupil: 1, joy: 0, px: 0, py: 0 };
const wide: Change = { eye: 1.4, pupil: 1.5, joy: 0 };
const keen: Change = { eye: 1.3, pupil: 0.5, joy: 0 };
const soft: Change = { eye: 0.55, pupil: 1, joy: 0, px: 0, py: 0 };
const shut: Change = { eye: 0, joy: 0 };
const glad: Change = { eye: 0, joy: 1 };
// Ears.
const up: Change = { earL: -3, earR: -3 };
const level: Change = { earL: 0, earR: 0 };
const out: Change = { earL: 24, earR: 24 };
const vee: Change = { earL: 42, earR: 42 };
const flat: Change = { earL: 62, earR: 62 };
// Bodies.
const loaf: Change = { body: 'loaf', h: 1, w: 0, lean: 0, hx: 0, hy: 0, step: 0, turn: 0.12 };
const lie: Change = { body: 'lie', h: 1, w: 0, lean: 0, hx: 0, hy: 0, step: 0, turn: 0.12 };
const sit: Change = { body: 'sit', h: 1, w: 0, lean: 0, hx: 0, hy: 0, step: 0, rot: 0 };
const curl: Change = { body: 'curl', h: 1, w: 0, lean: 0, hx: 0, hy: 0, step: 0, turn: 0.12, ...TAIL.wrap };
const walk: Change = { body: 'walk', h: 1, w: 0, lean: 0, hx: 0, hy: 0, turn: 1.5, gait: 0 };
const run: Change = { ...walk, gait: 1, ...TAIL.stiff };
const coil: Change = { body: 'bow', h: 0.82, w: 0, lean: 0, hx: 0, hy: 0, step: 0, turn: 0.12 };
const onBack: Change = { body: 'back', h: 1, w: 0, lean: 0, hx: 0, hy: 0, step: 0, rot: 0 };

const table = {
  /* ------------------------------------------------------------ 1. the canal */
  O1: ['CANAL', 6, [
    [0, { x: 110, h: 0.74, hy: 18, nod: 5, ...shut, ...out, turn: 0 }, { cam: { s: 0.44, x: -60 }, rain: { v: 0.55 } }],
    [1, { h: 0.64, hy: 22, ...TAIL.wrap }, { rain: { v: 1 } }],
    [2, { lean: -9, tilt: -5, hy: 16, ...vee }, { rain: { v: 1.25 } }],
    [2.6, { lean: 9, tilt: 5 }, { drops: { x: 190, v: 0.9, s: 1.3 } }],
    [4.4, { lean: 0, tilt: 0, h: 0.84, hy: 8, nod: 0, ...up }, { rain: { v: 0.35 }, drops: null, beam: { v: 1, x: 0 } }],
    [5.2, { h: 0.98, hy: 0, ...rest, eye: 1.2, turn: -0.7, px: -0.5 }, { rain: { v: 0.12 }, cam: { s: 0.5, x: -40 } }],
  ], { then: 'hold', sound: [[0, 'rain']] }],
  O2: ['CANAL', 3, [
    [0, { x: 80, turn: -0.8, px: -0.5, ...up, ...TAIL.rest }, { cam: { s: 1, x: 0 }, beam: { x: 40, v: 1 }, rain: { v: 0.2 } }],
    [0.4, { h: 1.14, ...wide }, { hand: { x: -165 } }],
    [0.9, { lean: 18, h: 1.02, ...vee, turn: -0.9 }, { hand: { x: -140 } }],
    [1.3, { x: 100, lean: 27, step: 0.8, ...TAIL.stiff }],
    [2.2, { lean: 8, step: 0, ...keen, earL: 0, earR: 40 }, { hand: { x: -130 } }],
    [2.7, { ...shut, ...up }],
  ], { then: 'hold', sound: [[0, 'rainSoft']] }],
  O3: ['CANAL', 4, [
    [0, { x: 70, turn: -0.5, px: -0.6, py: 0.3 }, { cam: { s: 1, x: 0 }, hand: { x: -52, y: 30 }, bowl: { x: -28, v: 0, w: 1 }, rain: { v: 0.15 } }],
    [0.7, { px: -0.7, py: 1 }, { hand: { x: -240, y: 20, o: 0 } }],
    [1.5, { turn: 0.9, eye: 0.5, px: 0.2, py: 0 }],
    [2.2, { turn: 1.5, lean: 8, ...TAIL.stiff }],
    [3, { turn: 0, lean: 0, behind: 1, ...level, ...TAIL.rest }],
    [3.6, { ...TAIL.wrap }],
  ], { then: 'hold', sound: [[0, 'clink']] }],
  O4: ['CANAL', 3.5, [
    [0, { x: 70, behind: 1, turn: 0, ...TAIL.wrap }, { cam: { s: 1.25, x: 10 }, book: { x: -62, y: 120, r: -28, v: 0 }, leaf: { x: -130, y: 90, r: 40, s: 0.6 }, leaf2: { x: -20, y: 170, r: -70, s: 0.5 } }],
    [0.4, {}, { book: { y: 0, r: 0, v: 0.35 }, leaf: { x: 120, y: 60, r: 160 }, leaf2: { x: 190, y: 120, r: 90 } }],
    [1, { ...up }, { book: { v: 1, w: 0.5 }, leaf: null, leaf2: null }],
    [1.6, { earL: 30, behind: 1 }, { cam: { s: 1.5, x: 30, y: 30 } }],
    [2.5, { behind: 0, turn: -1, tilt: -15, ...wide, px: -0.6, py: 0.7, earL: 0 }, { book: { w: 0 }, cam: { s: 1.15, x: 5, y: 0 } }],
    [3.1, { tilt: -12, ...TAIL.rest }],
  ], { then: 'hold', sound: [[0, 'wind'], [0.35, 'rustle']] }],
  O5: ['CANAL', 3, [
    [0, { x: 90, turn: -1, lean: 8, h: 0.96, px: -0.6, py: 0.4 }, { cam: { s: 1.05, x: 0 }, book: { x: -62, v: 1 } }],
    [0.4, { ...walk, flip: -1, x: 74, hy: 10, step: 0.3, ...TAIL.stiff }],
    [0.9, { x: 46, rot: 0, hy: 26, hx: 8, step: 0.7, tilt: 10, ...wide }],
    [1.3, { x: 38, hy: 34, eye: 0.2, whisk: 1, tilt: 14, pupil: 1 }],
    [2.2, { ...sit, flip: 1, x: 52, h: 0.9, turn: -0.9, tilt: -9, nod: 5, ...rest, px: -1, py: 0.8, whisk: 0, ...TAIL.rest }],
    [2.7, { px: 0.4, t3: 110 }],
  ], { then: 'hold', sound: [[0.1, 'rustle']] }],
  O6: ['CANAL', 5, [
    [0, { x: 52, h: 0.94, turn: -0.5, nod: 3, py: 0.6 }, { cam: { s: 1.9, x: 40, y: 20 }, book: { x: -62, v: 1 } }],
    [0.9, { glow: 0.55, hy: 4, nod: 7, py: 1, turn: -0.1 }],
    [2, { glow: 1.6 }, { book: { w: 0.55 } }],
    [2.8, { glow: 3, lit: 0.6 }, { book: { w: 1 } }],
    [4, { h: 1.12, hy: 0, nod: -2, edge: 1, lit: 1, ...rest, turn: 0.1, ...up }, { book: { w: 0 }, cam: { s: 0.95, x: 10, y: 0 }, pool: { x: 30, v: 1 } }],
    [4.7, { eye: 0.55, ...level }],
  ], { then: 'hold', sound: [[0.8, 'chime']] }],
  O7: ['CANAL', 3, [
    [0, { x: 52, h: 1.02, glow: 0, ...rest, turn: 0 }, { cam: { s: 1.9, x: 30, y: 30 }, sparkle: { x: 3, y: -36, h: 1, s: 0.5 } }],
    [0.6, { px: -0.9, py: 0.6 }, { hand: { x: -6, y: 78, v: 1, s: 0.8 }, sparkle: null }],
    [0.9, { lean: 16, h: 0.9, ...flat, ...keen, tag: 62 }, { hand: { x: -26 } }],
    [1.3, { tag: -44 }, { hand: { x: -110, o: 0.9 } }],
    [1.9, { lean: 8, tag: 5, nod: 6, py: 1, px: 0, pupil: 1, ...out }, { hand: { x: -240, o: 0 }, sparkle: { x: 1, y: -36, s: 0.55, r: 30 } }],
    [2.6, { tag: 0, turn: 0.9, eye: 0.5, nod: 3 }, { sparkle: null }],
  ], { then: 'hold', sound: [[0.9, 'clink']] }],
  O8: ['CANAL', 2.5, [
    [0, { x: 30, behind: 1, turn: 0 }, { cam: { s: 1, x: 20 } }],
    [0.4, { earR: 26 }],
    [0.8, { behind: 0, turn: 1.45, nod: 5, hy: 5, earR: 4 }],
    [1.4, { turn: 0.5, nod: 0, hy: 0, ...rest, ...up }],
    [1.8, { ...shut }],
    [2.2, { eye: 0.6, t3: 110, t2: 60 }],
  ], { then: 'hold' }],
  O9: ['CANAL', 1.5, [
    [0, { x: 52, ...TAIL.flat }, { cam: { s: 1, x: 0 }, book: { x: -62, v: 1 } }],
    [0.2, { h: 0.82, ...out }],
    [0.4, { h: 1.16, ...wide, ...up }],
    [0.7, { h: 1, ...TAIL.ess }],
    [1, { h: 1.05, eye: 0.75, pupil: 1.1, ...TAIL.hook }],
    [1.3, { ...TAIL.hookBack }],
  ], { then: 'hold' }],
  O10: ['CANAL', 4, [
    [0, { x: 30, ...up, turn: -0.1, nod: -2 }, { cam: { s: 1.05, x: 0 }, book: { x: 0, v: 1, s: 1.35, z: -1 } }],
    [0.6, { nod: 6, py: 1, step: 0.7, turn: -0.4 }],
    [1.2, { h: 0.66, hy: 6 }],
    [1.9, { ...loaf, x: 6, py: 0, ...soft, nod: 3 }],
    [2.8, { ...shut, joy: 1, glow: 3, ...TAIL.rest }],
    [3.6, { glow: 0.9, h: 0.97 }],
  ], { then: 'hold', sound: [[2.2, 'purr']], buzz: [[2.4, 'purr']] }],

  /* ------------------------------------------------------- 2. tabs and moods */
  T1: ['PAGE', 1, [
    [0, { ...coil, flip: 1, x: 150, turn: -0.3, ...up }, { book: { x: -14, v: 1 } }],
    [0.15, { ...walk, flip: -1, x: 128, step: 0.3, rot: -3 }],
    [0.3, { x: 112, step: 1, rot: -5 }],
    [0.5, { x: 98, step: -1, rot: 4 }],
    [0.7, { ...sit, flip: 1, x: 96, h: 0.9, turn: -0.6, ...TAIL.ess }],
    [0.85, { h: 1, turn: -0.5, px: -0.5, py: 0.6, ...TAIL.rest }],
  ], { sound: [[0.1, 'steps']] }],
  T2: ['SHOP', 0.9, [
    [0, { x: 60, y: -190, o: 1 }],
    [0.15, { x: 0, y: -176 }],
    [0.3, { y: -140 }],
    [0.5, { y: -104, ...wide, ...up }, { paws: { x: 4, y: 60, z: 2 } }],
    [0.65, { px: 1, tilt: 9, pupil: 1.2 }],
    [0.8, { px: 0, earR: 26 }],
  ], { then: 'hold' }],
  T3: ['ROOM', 0.9, [
    [0, { x: -52, turn: 0.9, px: 0.6, py: 0.3 }, { bag: { x: 62 } }],
    [0.15, { lean: 26, hx: 20, hy: 24, tilt: 16 }],
    [0.3, { ...walk, x: -26, hx: 24, hy: 20, rot: 10, tilt: 46, ...TAIL.flag }],
    [0.45, {}, { bag: { v: 1 } }],
    [0.65, { ...sit, x: -50, turn: 0.5, tilt: 0, whisk: 1, h: 1.06, ...wide }, { bag: { v: 0, w: 1 } }],
    [0.8, { h: 1, whisk: 0, turn: 0.1, ...rest, ...TAIL.ess }],
  ], { sound: [[0.1, 'cloth']] }],
  T4: ['ROOM', 1, [
    [0, { x: 20, y: 24, lean: 7, ...soft }, { cushion: { x: 20 } }],
    [0.2, { nod: -6, ...shut, whisk: 0.8 }],
    [0.4, { nod: -11, mouth: 1, ...flat, h: 1.04 }],
    [0.55, { nod: 5, mouth: 0, h: 0.94, whisk: 0 }],
    [0.75, { ...coil, h: 1, x: 6, ...TAIL.flag, ...out, nod: 0 }],
    [0.9, { ...sit, x: 20, ...rest, ...level, ...TAIL.rest }],
  ]],
  T5: ['ROOM', 0.9, [
    [0, { ...lie, flip: -1, x: 20, y: 24, ...shut }, { cushion: { x: 20 } }],
    [0.15, { earR: 34 }],
    [0.3, { hy: -16, ...soft, turn: 0.3, earR: 0 }],
    [0.5, { hy: -24, ...wide, ...up }],
    [0.65, { ...loaf, ...soft, ...TAIL.flag }],
    [0.8, { ...TAIL.flat }],
  ]],
  T6: ['ROOM', 1, [
    [0, { x: 6, turn: 0, py: 0.7 }, { scrap: { x: 0, y: -18, s: 1.35 } }],
    [0.2, { h: 0.86, nod: 6, py: 1, paw: 1, pawX: 40, pawY: -14 }],
    [0.35, { h: 1, lean: -10, paw: 0.4 }, { scrap: { v: 0.5 } }],
    [0.5, { h: 0.84, lean: 0, hy: 10, paw: 0, ...up }, { scrap: { v: 1 } }],
    [0.75, { ...loaf, hx: 14, hy: 16, x: 6, ...soft }],
    [0.9, { paw: 1, pawX: 40, pawY: 2 }],
  ], { then: 'hold', sound: [[0.3, 'page']] }],

  M0: ['PAGE', 12, [
    [0, { x: 96 }],
    [1.5, { h: 1.03 }],
    [4, { h: 0.94, hy: 8, paw: 1, pawX: 16, pawY: -146, nod: 6, tilt: 7, ...shut }],
    [5.5, { pawX: 30, pawY: -186, earR: 76, tilt: 15, hx: 5 }],
    [8, { h: 1, hx: 0, hy: 0, paw: 0, nod: -6, tilt: 0, earR: 14, ...rest, py: -1, px: -0.4, turn: -0.3 }],
    [10.5, { nod: 0, ...rest, ...level, turn: 0.12 }],
  ]],
  M1: ['PAGE', 3, [
    [0, { x: 96, ...out }],
    [0.5, { h: 0.66 }],
    [1.1, { ...loaf, ...soft }],
    [1.7, { h: 0.94, nod: 4, hy: 3 }],
    [2.4, { ...shut, joy: 1, ...TAIL.wrap }],
    [2.8, { h: 1.03 }],
  ], { then: 'hold' }],
  M2: ['PAGE', 2, [
    [0, { x: 96, earL: -8, earR: 16 }],
    [0.3, { h: 1.06, nod: -5, py: -0.9, ...up }],
    [0.6, { tilt: -19, earL: -10, earR: 12 }],
    [0.9, { tilt: 19, ...wide, py: -0.6, earL: 12, earR: -10 }],
    [1.3, { h: 1.14, lean: -14, tilt: 6, nod: -7, ...up, ...TAIL.hook }],
    [1.7, { whisk: 1, ...TAIL.hookBack }],
  ], { then: 'hold' }],
  M3: ['PAGE', 2.5, [
    [0, { x: 96, ...soft, ...TAIL.ess }],
    [0.4, { tilt: 9, lean: 6, step: 0.5, rot: 3, h: 1.03 }],
    [0.65, { tilt: -9, lean: -6, step: -0.5, rot: -3 }],
    [1.2, { y: 24, rot: 0, lean: 0, tilt: 0, step: 0, h: 1.12, ...glad, ...up }],
    [1.7, { y: 0, h: 1.05, ...level, ...TAIL.flag }],
    [2.1, { t3: 50 }],
  ], { then: 'hold' }],
  M4: ['PAGE', 4, [
    [0, { x: 96, ...out }],
    [0.8, { h: 0.8, hy: 9, nod: 4, ...flat, earL: 72, earR: 72, ...soft, ...TAIL.flat }],
    [1.6, { t0: 30, t1: 20, t2: 8, t3: -4 }],
    [2.2, { ...TAIL.flat, eye: 0.25 }],
    [3, { lean: -14, hx: -6, hy: 16, tilt: -7, ...shut, tear: 0.25 }],
    [3.6, { tear: 0.85 }],
  ], { then: 'hold', sound: [[0.8, 'whimper']] }],
  M5: ['PAGE', 1.5, [
    [0, { x: 96, ...up }],
    [0.35, { py: -1, px: -0.4 }],
    [0.6, { h: 1.08, ...out, pupil: 0.8, eye: 1.2 }],
    [0.8, { body: 'arch', h: 1, ...vee, ...TAIL.flag, ...keen }],
    [1, { zig: 1 }],
    [1.25, { x: 98 }],
  ], { then: 'hold' }],
  M6: ['PAGE', 1.8, [
    [0, { x: 90, y: 42, h: 1.22, w: 0.76, ...keen, eye: 1.5, ...up, ...TAIL.flag }],
    [0.2, { y: 0, h: 0.52, w: 0, zig: 1, ...flat, hy: 8 }],
    [0.5, { body: 'bow', h: 0.7, x: 120, hy: 0 }],
    [0.8, { ...sit, zig: 1, h: 0.7, x: 166, turn: -0.6, ...vee }, { upright: { x: 142, z: 1, c: 1 } }],
    [1.3, { h: 0.42, x: 146, hy: 6, pupil: 0.8 }],
    [1.6, { h: 0.6, zig: 0, hy: 0, earL: 20, earR: 20, eye: 1.3, py: -0.7 }],
  ], { then: 'hold', sound: [[0, 'rustle'], [0.5, 'whimper']] }],
  M7: ['PAGE', 2.5, [
    [0, { x: 96, py: -0.6 }],
    [0.4, { h: 1.05, nod: -3, glow: 0.6 }],
    [0.9, { h: 1.1, glow: 1.7, lit: 0.4 }],
    [1.4, { halo: 0.9, lit: 0.8, glow: 2.4 }],
    [1.9, { h: 1.13, nod: -6, halo: 3, lit: 1, ...up, glow: 3 }],
    [2.3, { halo: 2.8 }],
  ], { then: 'hold', sound: [[0.4, 'chime']] }],
  M8: ['PAGE', 4, [
    [0, { x: 96, eye: 0.4 }],
    [0.8, { ...shut, nod: 8, hy: 12, h: 0.96 }],
    [1.2, { nod: 2, hy: 3, eye: 0.7, earL: -4, earR: 30 }],
    [2, { h: 0.68, hy: 14, tilt: -12, ...shut }],
    [3, { ...lie, tilt: 0, nod: 2, ...out, ...TAIL.flat }],
    [3.6, { h: 1.07 }],
  ], { then: 'hold' }],

  /* ------------------------------------------------------ 3. books and peaks */
  G1: ['PAGE', 2.2, [
    [0, { ...lie, x: 150, ...up, px: -1, py: 0.2, hy: -14 }, { page: { x: -24 } }],
    [0.4, { whisk: 1, tilt: -4, eye: 0.7 }],
    [0.7, { ...coil, h: 0.55, x: 112, tilt: 0, whisk: 0, ...TAIL.stiff }],
    [1.1, { ...lie, x: 104, hy: -8 }],
    [1.5, { x: 88, hy: 0, tilt: -14, py: 1 }, { page: { v: 1 } }],
    [1.9, { hy: -10, tilt: 0, turn: 0.2, eye: 0.5, px: 0, py: 0 }],
  ], { then: 'home' }],
  G2: ['PAGE', 4, [
    [0, { x: 60, ...soft, turn: 0 }],
    [0.6, { rot: -4, tilt: 4, ...TAIL.rest }],
    [1, { rot: -8, tilt: -5, ...TAIL.stiff }],
    [2, { rot: 0, tilt: 0, h: 0.95, ...shut, ...TAIL.rest }],
    [3, { rot: 8, tilt: 5, h: 1, t0: 130, t1: 150, t2: 160, t3: 170 }],
    [3.6, { rot: 4, tilt: -3 }],
  ], { then: 'loop' }],
  G3: ['PAGE', 2, [
    [0, { x: 60, turn: 0 }, { cam: { s: 1.55, x: 60, y: 40 } }],
    [0.4, { eye: 1.15, nod: -2 }],
    [0.7, { ...wide, pupil: 1.3 }, { constellation: { x: 1, y: 4, h: 1, v: 0.15 } }],
    [1, {}, { constellation: { v: 0.6 } }],
    [1.4, { lit: 1 }, { constellation: { v: 1 } }],
    [1.7, { lit: 0.6, eye: 0.8, pupil: 1, earR: 18 }, { constellation: { o: 0.25 } }],
  ]],
  G4: ['PAGE', 2.4, [
    [0, { x: 96, turn: 0, h: 1.02 }],
    [0.6, { wet: 0.6 }],
    [0.8, { zig: 1, ...out }],
    [1, { turn: 1.5, lean: 8, ...keen, ...flat }],
    [1.4, { paw: 0.5, pawX: -42, pawY: -60 }],
    [2, { zig: 0, wet: 0, paw: 0, turn: 0, lean: 0, hy: 14, nod: 7, ...level, eye: 0.7, pupil: 1, px: 0.8 }, { lick: { x: 1, y: -15, h: 1 } }],
  ]],
  G5: ['PAGE', 2.5, [
    [0, { x: 90, lean: 12, tilt: 12, ...glad }, { page: { x: -30 } }],
    [0.2, { x: 102, lean: -10 }],
    [0.5, { lean: 0, rot: 34, step: 1, ...TAIL.flag, x: 96 }],
    [0.9, { ...onBack, x: 84, ...wide, ...TAIL.rest }],
    [1.5, { paw: 1, pawX: -66, pawY: -62, ...rest }, { page: { v: 0.25 } }],
    [2, { pawX: -88, pawY: -34, ...glad, step: 0.5 }, { page: { v: 0.5 } }],
  ], { then: 'hold' }],
  G6: ['PAGE', 4, [
    [0, { ...lie, x: 146, ...soft }, { hand: { x: -28, y: 16, v: 2 }, book: { x: -56, v: 1, s: 1.15, z: -1 } }],
    [0.7, { hy: -20, ...rest, px: -0.8 }],
    [1.3, { ...walk, flip: -1, x: 96, hy: 16, step: 0.8 }],
    [2, { x: 60, hy: 26, step: 0, tilt: 8, ...shut }],
    [2.8, { ...sit, flip: 1, x: 30, h: 0.9, lean: -12, hx: -4, hy: 10, tilt: -14, turn: -0.4, ...TAIL.wrap }],
    [3.5, { h: 0.88 }, { hand: { w: 1 } }],
  ], { then: 'hold' }],
  G7: ['PAGE', 1.5, [
    [0, { x: 96, nod: -6, py: -1 }, { sparkle: { x: -24, y: 120, h: 1 } }],
    [0.25, { nod: -3, py: -0.7 }, { sparkle: { y: 52, r: 45, x: -24 } }],
    [0.5, { nod: 0, py: 0.1, px: -0.7 }, { sparkle: { y: -4, r: 90, x: -25, s: 0.8 } }],
    [0.8, { h: 0.86, nod: 7, hy: 8, py: 1, px: -0.4, paw: 0.8, pawX: -34, pawY: -40 }, { sparkle: { x: 58, y: 14, h: 0, r: 180, s: 1 } }],
    [1, { h: 1.04, hy: 0, nod: 2, paw: 1, pawX: -38, pawY: -9 }],
    [1.3, { nod: 0, ...rest, ...glad, ...TAIL.wrap }],
  ], { then: 'hold', sound: [[0.1, 'chime']] }],
  G8: ['PAGE', 2.5, [
    [0, { x: 70, turn: 1.1, nod: -6, ...soft, earL: 30 }, { page: { x: 10 } }],
    [0.5, { earL: 34, earR: -12 }],
    [0.9, { lean: -22, tilt: -14, nod: 0, turn: 0.3, ...level, ...shut }],
    [1.4, { ...rest, px: -1, py: -0.3 }, { heart: { x: -52, y: 6, h: 1, s: 1.1 } }],
    [1.8, { lean: 0, tilt: 0, turn: 0, h: 1.05, ...wide, px: 0, py: 0, paw: 1, pawX: -50, pawY: -9 }, { heart: { x: 20, y: 9, h: 0, s: 1.5, r: 20 } }],
    [2.2, { turn: 0.9, ...soft, px: 1, nod: -4 }],
  ]],
  G9: ['PAGE', 2.2, [
    [0, { ...coil, flip: -1, x: -80, ...up, ...TAIL.ess }, { book: { x: 120, v: 0, c: 1, s: 2.1, z: -1 } }],
    [0.4, { h: 0.62, ...wide, ...TAIL.stiff }],
    [0.65, { ...run, flip: 1, x: 20, y: 96, step: -1, rot: -8 }],
    [0.9, { ...walk, x: 112, y: 32, rot: 14, step: 0.6, ...TAIL.flag }],
    [1.4, { ...walk, rot: 0, step: 0, earL: 30, earR: 26, nod: -4, ...rest, t0: 30, t1: 10, t2: 6, t3: 14 }],
    [1.8, { paw: 1, pawX: 66, pawY: -96 }],
  ]],
  G10: ['PAGE', 3, [
    [0, { x: 84, turn: -0.5, py: 0.5 }, { book: { x: -40, v: 1 }, star: { x: -36, y: 46, s: 1.4 } }],
    [0.5, { nod: -6, py: -1, turn: -0.2 }, { star: { x: -56, y: 66, h: 1 } }],
    [1, { ...wide, py: -1 }, { star: { x: 0, y: 88 }, moon: { x: 82, y: 6, h: 1, s: 1.5 }, leaf: { x: 30, y: -88, h: 1, s: 0.7, z: -1 }, dragon: { x: -86, y: 4, h: 1, s: 1.3 } }],
    [1.6, { turn: -0.9, nod: 0 }, { star: { x: 84, y: 18 }, moon: { x: 66, y: -72 }, leaf: { x: -84, y: -22 }, dragon: { x: 4, y: 92 } }],
    [2.2, { turn: 0, py: -0.3, ...TAIL.hook }, { star: { x: 64, y: 70 }, moon: { x: 172, y: 50, h: 0 }, leaf: { x: -64, y: 62 }, dragon: { x: -84, y: -34 } }],
    [2.7, { turn: 1.1, px: 1, py: 0.7, pupil: 1.1 }],
  ], { then: 'hold', sound: [[0.2, 'chime']] }],
  G11: ['PAGE', 2.8, [
    [0, { x: 74, h: 0.78, hy: 14, nod: 7, turn: -0.5, py: 0.9 }, { book: { x: -18, v: 1, c: 3, s: 1.2 } }],
    [0.4, { ...shut }, { dust: { x: 20, y: 30, v: 0.6 } }],
    [0.8, { h: 1.04, hy: 0, nod: -12, mouth: 0.8, ...out }, { dust: { v: 0.66, y: 50 } }],
    [0.95, { h: 0.7, hy: 20, nod: 10, mouth: 0, earL: -24, earR: -24 }, { dust: { v: 0.8 } }],
    [1.7, { h: 1.1, hy: 0, nod: -2, turn: -1.5, ...rest, ...level, ...TAIL.flat }, { dust: null }],
    [2.4, {}, { scraps: { v: 0 } }],
  ], { then: 'hold', sound: [[0.9, 'sneeze']] }],
  G12: ['PAGE', 3.5, [
    [0, { x: -60, turn: 0.6, nod: -6, py: -1, px: 0.5 }, { stack: { x: 96 } }],
    [0.6, { x: 34, y: 62, h: 1.25, w: 0.8, turn: 0.9, step: 0.6, ...wide, ...TAIL.flat }, { pawOut: { x: 48, y: 136, r: -20 } }],
    [1.1, { y: 0, x: 4, h: 0.66, w: 0, step: 1, earL: 50, earR: 10, tilt: 9, ...soft }, { stack: { v: 1 }, pawOut: null }],
    [1.7, { h: 1.05, step: 0, tilt: -6, ...keen, pupil: 0.8, ...up, py: -0.8 }, { stack: { v: 0.8 } }],
    [2.6, { x: 100, y: 133, turn: 0, tilt: 0, rot: 2, h: 1.04, ...rest, ...TAIL.flag }, { stack: { v: 0.3 }, cam: { s: 0.9, x: 24 } }],
    [3.1, { ...glad, edge: 0.6, rot: 0 }],
  ], { then: 'hold' }],

  /* ------------------------------------------------------------ 4. her days */
  S1: ['ROOM', 6, [
    [0, { ...walk, flip: -1, x: 190, step: 1, ...TAIL.flag, ...soft }, { sunpatch: { x: 30, y: -4, s: 1.35 }, mouse: { x: -70 } }],
    [1.2, { x: 40, step: -1, hy: 6, ...rest }],
    [2.2, { ...coil, flip: 1, x: 26, ...wide, ...up, ...TAIL.ess }],
    [2.7, { ...lie, x: 8, hy: -12 }, { mouse: { x: -176, v: 1 } }],
    [4.3, { ...lie, w: 1.3, h: 0.86, x: 26, ...shut, joy: 1, ...out, ...TAIL.flat }, { mouse: { v: 0 } }],
    [5.4, { ...onBack, step: 0.3, x: 24, ...glad }],
  ], { then: 'loop', sound: [[0.2, 'steps']] }],
  S2: ['ROOM', 4, [
    [0, { x: 50, w: 0.9, h: 0.98, turn: 0 }, { book: { x: -46, v: 0, s: 1.3, c: 1 } }],
    [0.8, { turn: -0.5, nod: 5, px: -0.5, py: 1, ...out }],
    [1.5, { paw: 1, pawX: -84, pawY: -24, ...TAIL.flat }],
    [2.3, { h: 0.78, hy: 14, lean: -14, eye: 0.5, tilt: -6 }],
    [3, { turn: 0, tilt: 0, nod: 3, ...wide, px: 0, py: -0.6, mouth: 0.5 }],
    [3.6, { mouth: 0, earR: -4, earL: 26 }],
  ], { then: 'loop', sound: [[2.9, 'mew']], buzz: [[2.9, 'mew']] }],
  S3: ['ROOM', 6, [
    [0, { ...walk, flip: -1, x: 60, hy: 22, pale: 1, eye: 0.5, ...out, ...TAIL.flat }, { book: { x: -96, v: 0, s: 1.3, c: 1 }, blanketFlat: { x: 50, s: 1.1 } }],
    [0.8, { ...sit, flip: 1, h: 0.62, hy: 10, nod: 4, turn: -0.3 }],
    [1.5, { ...lie, x: 52, y: 6, ...soft, eye: 0.35, earL: 50, earR: 50, ...TAIL.flat }],
    [3, { h: 1.07 }],
    [4.6, { h: 1, eye: 0.18, earL: -6 }],
    [5.4, { ...shut }],
  ], { then: 'loop', back: 1 }],
  S4: ['SHELTER', 5, [
    [0, { o: 0 }, { cushion: { x: -40, v: 1, s: 1.2, c: 1 }, hook: { x: 110, y: 250 }, collar: { x: 110, y: 244, r: 42 } }],
    [0.7, {}, { collar: { r: -38 } }],
    [1.6, {}, { collar: { r: 20 } }],
    [2.8, {}, { collar: { r: -8 } }],
    [4, {}, { collar: { r: 0 }, sunpatch: { c: 1, z: 1 } }],
    [4.7, {}, { sunpatch: { o: 0.5 } }],
  ], { then: 'hold', sound: [[0, 'bell']] }],
  S5: ['DOORWAY', 4, [
    [0, { ...walk, flip: -1, x: 92, h: 0.84, hy: 10, ...vee, ...keen, pupil: 0.8, ...TAIL.flat }, { door: { v: 1 } }],
    [0.8, { x: 62, step: 0.8 }, { hand: { x: -104, y: 12 } }],
    [1.5, { x: 34, hx: 12, step: 0, ...out, paw: 0.6, pawX: 46, pawY: -28 }],
    [2.2, { x: 4, hx: 14, hy: 24, paw: 0, earL: 20, earR: 20, ...soft }],
    [3, { x: -26, rot: -6, hy: 30, tilt: 14, ...glad }],
    [3.6, { ...sit, flip: 1, x: -44, h: 0.92, lean: -8, tilt: -9, turn: -0.3, ...soft, ...TAIL.wrap }],
  ], { then: 'hold', sound: [[2.2, 'trill'], [3, 'purr']] }],
  S6: ['ROOM', 5, [
    [0, { x: 10, nod: -5, py: -1, turn: 0 }, { bowl: { x: 6, y: -18, v: 0, s: 1.35 }, scraps: { x: 6, v: 1 } }],
    [0.8, { nod: 3, ...wide, py: 1, ...TAIL.flag }, { bowl: { v: 1 } }],
    [1.5, { h: 0.5, hy: 30, nod: 10, ...out, ...shut }, { scraps: null }],
    [2.5, { h: 1, hy: 0, nod: 0, ...rest, ...level }, { bowl: { v: 0.5 }, strip: { x: 10, y: -12, h: 1, s: 0.5, r: 16 } }],
    [4, { ...glad, glow: 2.4, nod: -2 }, { bowl: { v: 0 }, strip: null, lick: { x: 2, y: -15, h: 1, s: 0.9 } }],
    [4.6, { paw: 1, pawX: 4, pawY: -52, ...soft, ...TAIL.rest }, { lick: null }],
  ], { then: 'hold', sound: [[1.4, 'crunch']] }],
  S7: ['ROOM', 5, [
    [0, { x: 90, lean: 12, turn: -0.7, px: -0.6 }, { book: { x: -70, v: 1, s: 1.2 }, sitter: { x: -110, y: 22 } }],
    [0.9, { lean: -18, hx: -14, hy: 20, whisk: 1 }],
    [1.8, { lean: 0, hx: 0, hy: 0, whisk: 0, ...rest, turn: -0.5, ...TAIL.wrap }, { sitter: { x: -130 } }],
    [2.8, { py: 0.5, px: -0.7 }, { book: { w: 0.6 }, sitter: { x: -64, y: 52, v: 1 } }],
    [3.6, { ...soft, glow: 0.7 }, { book: { w: 0 }, sitter: { x: -130, y: 22, v: 0 } }],
    [4.4, { turn: 1.1, ...rest, earR: -8 }],
  ], { then: 'loop', sound: [[2.6, 'page']] }],
  S8: ['ROOM', 8, [
    [0, { o: 0 }, { dim: { z: -1, o: 0.3 }, cushion: { x: 30, v: 1 }, sunpatch: { x: 24, y: -10, s: 1.9, o: 0.55, c: 2 } }],
    [1.8, {}, { disc: { x: 28, y: 60, s: 1.4 } }],
    [3.2, {}, { disc: { x: -158, y: 196, s: 1.1 } }],
    [4.6, {}, { disc: { x: -186, y: 262, s: 0.42 }, glint: { x: -186, y: 160, z: -1 } }],
    [6.2, {}, { disc: { o: 0 }, glint: null, memorial: { z: 1 } }],
    [7.4, {}, { memorial: { v: 1 } }],
  ], { then: 'hold', light: [0, 'dusk'] }],

  D1: ['PAGE', 2, [
    [0, { x: 96, glow: 0.5 }, { book: { x: -14, v: 1 } }],
    [0.3, { glow: 0, fill: 0.1 }],
    [0.7, { fill: 0.33, py: 1 }],
    [1, { fill: 0.52, rot: 2 }],
    [1.4, { fill: 0.5, rot: 0, nod: 7, hy: 5, py: 1 }],
    [1.7, { nod: 2, hy: 0, turn: -0.7, px: -0.8, earL: -8 }],
  ], { then: 'hold', sound: [[0.2, 'note']] }],
  D2: ['PAGE', 4, [
    [0, { x: 96, fill: 0.5, nod: -5, py: -1 }, { book: { x: -14, v: 1, s: 1.2, z: -1 } }],
    [0.5, { fill: 0.74, ...wide }],
    [0.9, { fill: 1.05, lit: 1, h: 1.06 }],
    [1.3, { fill: 0, edge: 1.4, h: 1.1 }, { ring: { x: 96, y: 110, v: 0.5 } }],
    [2.4, { ...lie, w: 1.2, h: 0.9, x: 26, y: 8, ...glad, edge: 1, lit: 0 }, { ring: { v: 1, o: 0 } }],
    [3.4, { ...loaf, x: 20, y: 8, edge: 0.45, ...glad }],
  ], { then: 'hold', sound: [[0.3, 'chime']] }],
  D3: ['DOORWAY', 3.5, [
    [0, { x: 60, s: 0.8, behind: 1, ...TAIL.flag }, { door: { v: 1 } }],
    [0.6, { x: 150, s: 0.7, o: 0 }],
    [1.3, { behind: 0, o: 1, x: 96, s: 0.8, ...up, nod: -3, ...soft }, { leaf: { x: -10, y: -14, h: 1, s: 0.7, r: 80 } }],
    [2, { x: 14, s: 1, h: 0.82, hy: 12, nod: 8, py: 1 }, { leaf: { x: 6, y: 20, h: 0, s: 0.9 } }],
    [2.6, { h: 1.06, hy: 0, nod: -3, ...rest }, { leaf: { x: 0, y: -6, s: 1, r: 78 } }],
    [3.1, { paw: 1, pawX: -18, pawY: -6, ...glad }, { leaf: { x: -14, y: -14 } }],
  ], { then: 'hold', sound: [[0.1, 'rustle'], [2.5, 'tinkle']], buzz: [[2.5, 'double']] }],
  D4: ['ROOM', 5, [
    [0, { ...walk, flip: -1, x: 60, hy: 12, step: 0.8, ...TAIL.flat }, { dim: { z: -1, o: 0.14 } }],
    [1.2, { ...sit, flip: 1, x: -130, y: 40, h: 1.1, turn: -0.9, ...TAIL.flat }],
    [2, { x: -192, y: 138, s: 0.62, h: 0.96, behind: 1, turn: 0 }],
    [3, { t0: -40, t1: -78, t2: -86, t3: -60 }],
    [3.8, { ...TAIL.wrap }, { disc: { x: -148, y: 177, s: 0.3, z: -1 } }],
    [4.5, { earR: 28 }],
  ], { then: 'loop', back: 1, sound: [[0, 'wind']], light: [0, 'dusk'] }],
  D5: ['PAGE', 1.8, [
    [0, { x: 96, h: 0.94, ...out }],
    [0.3, { glow: 0.3 }],
    [0.6, { ...up, py: 1 }],
    [0.9, { h: 1.07, glow: 0.7 }],
    [1.2, { h: 1, ...soft, paw: 1, pawX: 2, pawY: -32 }],
    [1.5, { t3: 110 }],
  ], { then: 'hold', sound: [[0.3, 'note']], buzz: [[0.3, 'tap']] }],

  /* -------------------------------------------------- 5. clothes and seasons */
  W1: ['ROOM', 3, [
    [0, { x: 76, lean: 16, turn: -0.8, ...wide, px: -0.6, py: 0.7 }, { scarf: { x: -50, v: 0 } }],
    [0.5, { ...walk, flip: -1, x: 44, hy: 30, hx: 8, whisk: 1 }],
    [1, { ...sit, flip: 1, x: 30, h: 0.96, turn: -0.5, whisk: 0, ...rest }, { scarf: { x: -22, y: -48, h: 1, r: 64 } }],
    [1.5, { h: 1.05, nod: -6, ...shut, turn: 0 }, { scarf: { x: 2, y: -34, v: 1, r: 12 } }],
    [2.2, { turn: 0.6, nod: -4, eye: 0.5, h: 1.06 }, { scarf: null }],
    [2.7, { px: -1, eye: 0.75 }],
  ], { then: 'hold', sound: [[0.9, 'cloth']] }],
  W2: ['ROOM', 1.8, [
    [0, { x: 20, turn: 0, nod: 7, py: 1 }],
    [0.35, { nod: 2, t0: 150, t1: 160, t2: 168, t3: 172 }],
    [0.6, { ...TAIL.stiff, tag: 16 }],
    [0.9, { turn: -1.5, tag: -10, nod: 0, ...rest }],
    [1.2, { nod: -5, px: 1, tag: 4 }],
    [1.5, { turn: 0, nod: 0, ...soft, tag: 7, ...TAIL.rest }],
  ], { then: 'home' }],
  W3: ['ROOM', 2.2, [
    [0, { x: 20, turn: 0, nod: -7, py: -1 }, { hat: { x: 2, y: 150, h: 1, s: 1.15 } }],
    [0.25, { h: 0.9, nod: 2, ...flat, ...wide }, { hat: { x: 0, y: 20, r: -8 } }],
    [0.6, { h: 1, tilt: -16, earR: 20 }, { hat: { x: 12, y: 19, r: 14 } }],
    [0.95, { tilt: 16, earL: 20, earR: 62 }, { hat: { x: -12, y: 19, r: -14 } }],
    [1.5, { tilt: 0, h: 1.06, earL: 62, earR: -3, py: 0 }, { hat: { x: 1, y: 22, r: 0 } }],
    [1.9, { py: -1, pupil: 0.9 }],
  ], { then: 'home' }],
  W4: ['YARD', 4, [
    [0, { x: 70, ...rest, turn: -0.3 }, { puddle: { x: -40 }, rain: { v: 0.35 } }],
    [0.8, { step: 1, turn: -0.6, py: 1, px: -0.5 }],
    [1.2, { x: 44, ...wide, step: 0.6 }, { puddle: { v: 0.8 } }],
    [1.9, { x: -20, y: 84, h: 1.1, w: 1.15, step: 1, ...glad, turn: 0 }, { puddle: { v: 0 } }],
    [2.5, { x: -40, y: 0, h: 0.84, w: 0, step: 0 }, { drops: { x: -40, v: 0.6, s: 1.9 }, puddle: { v: 1 } }],
    [3.4, { h: 1, ...rest }, { drops: { v: 1 } }],
  ], { then: 'hold', sound: [[0, 'rainSoft'], [2.4, 'splash']] }],
  W5: ['YARD', 4, [
    [0, { x: 10, nod: -6, py: -1, wet: 0.2 }, { rain: { v: 0.5 }, drops: { x: 0, y: 26, h: 1, v: 0.3, s: 0.6 } }],
    [0.7, { nod: 2, py: 0, w: 0.88, wet: 1, ...out }, { rain: { v: 1.2 }, drops: null }],
    [1.3, { lean: -12, h: 0.86, ...flat, ...shut }],
    [1.6, { lean: 12 }],
    [2.6, { x: -126, lean: 0, h: 0.66, hy: 8, turn: 0.8, ...rest, px: 1, ...vee, ...TAIL.wrap }, { drops: { x: -116, y: 206, h: 0, v: 0.5, s: 0.9 } }],
    [3.4, { turn: 0.1, px: 0 }],
  ], { then: 'loop', sound: [[0, 'rain'], [1.2, 'whimper']] }],
  W6: ['YARD', 5, [
    [0, { x: 20, h: 0.9, eye: 0.4, ...out }],
    [1, { rot: 9, tilt: 6, eye: 0.15 }],
    [1.6, { rot: 2, step: 0.9, eye: 0.6, tilt: 0 }],
    [2.4, { h: 0.52, rot: 0, hy: 8, step: 0.4, ...shut }],
    [3.4, { ...lie, h: 0.82, w: 1.25, ...out, earL: 50, earR: 50, ...TAIL.flat }],
    [4.4, { h: 0.9 }, { butterfly: { x: 44, y: 40, c: 1 } }],
  ], { then: 'loop', back: 3, sound: [[0, 'insects']] }],
  W7: ['DOORWAY', 2.5, [
    [0, { ...walk, flip: -1, x: 106, wet: 1, h: 0.94, ...out }, { door: { v: 0.35 }, rain: { v: 0.1, x: 260, o: 0 } }],
    [0.4, { x: 40, step: 1, ...soft }, { door: { v: 1 }, prints: { x: 110, y: -10, v: 3, c: 1 } }],
    [0.9, { ...sit, flip: 1, x: 0, tilt: -22, ...flat, ...shut }, { prints: { v: 4 } }],
    [1.2, { tilt: 14, lean: 12, rot: 3 }, { drops: { x: 0, y: 60, v: 0.6, s: 1.6 } }],
    [1.6, { tilt: 0, lean: 0, rot: 0, zig: 1, wet: 0, w: 1.14, step: 0.7, ...level, ...wide }, { drops: null, door: { v: 0 } }],
    [2.1, { zig: 0, wet: 0.5, w: 1.06, step: 0, ...soft }],
  ], { then: 'home', sound: [[0.3, 'steps'], [1.1, 'splash']] }],
  W8: ['YARD', 3.5, [
    [0, { x: 84, w: 1.14, turn: -0.3, py: 0.5 }, { snow: { v: 1 } }],
    [0.8, { x: 60, step: 0.8, ...wide, py: 1 }, { prints: { x: 30, y: -10, v: 1 } }],
    [1.4, { x: 0, step: -0.7, y: 6, ...rest }, { prints: { x: 76, v: 4 } }],
    [2, { step: 0, y: 0, nod: -6, py: -1 }, { flake: { x: -4, y: 96, h: 1, s: 1.5 } }],
    [2.4, { nod: 0, py: -0.2, ...wide, pupil: 0.9 }, { flake: { x: 2, y: 2, h: 1, s: 1.2 } }],
    [3, { ...coil, flip: 1, x: 10, ...wide, ...TAIL.ess }, { flake: null }],
  ], { then: 'hold', sound: [[0.7, 'snow'], [1.3, 'snow']] }],
  W9: ['YARD', 3, [
    [0, { ...coil, flip: -1, x: -120, ...wide, ...TAIL.hook }, { snow: { v: 0.8 } }],
    [0.3, { ...run, flip: 1, x: -10, y: 18, step: 1 }, { fan: { x: -60, v: 0.5 } }],
    [0.6, { x: 70, y: 14, step: -1 }, { fan: { x: 10, v: 0.9 } }],
    [1.1, { ...walk, x: 136, y: 0, rot: -14, step: 0.9 }, { fan: { x: 150, v: 0.7 } }],
    [1.6, { ...run, flip: 1, x: 10, y: 118, step: 1, rot: -6, ...glad }, { fan: null, drift: { x: -20, y: -8, s: 1.3 } }],
    [2.4, { ...sit, flip: 1, y: -96, turn: 0, ...wide, x: -20, ...up, ...TAIL.rest }],
  ], { then: 'loop', back: 4, sound: [[0.3, 'snow'], [0.6, 'snow'], [1.5, 'chirp']] }],
  W10: ['ROOM', 4, [
    [0, { x: 24, y: 24, h: 0.84, blanket: 1, flush: 1, ...soft, ...vee }, { cushion: { x: 24 }, book: { x: -118, v: 0, c: 1 } }],
    [0.8, { nod: -9, mouth: 0.8, ...shut }],
    [1, { nod: 8, hy: 12, mouth: 0, earL: -22, earR: -22 }, { dust: { x: -14, y: 90, v: 0.95, s: 0.6 } }],
    [1.8, { nod: 2, hy: 14, h: 0.8, ...vee, ...soft }, { dust: null }],
    [2.8, { turn: -0.9, px: -1, py: 0.6 }],
    [3.5, { paw: 1, pawX: -86, pawY: 8 }],
  ], { then: 'loop', sound: [[0.9, 'sneeze']] }],
  W11: ['ROOM', 4, [
    [0, { x: 24, y: 24, h: 0.84, blanket: 1, flush: 1, ...soft, ...vee }, { cushion: { x: 24 }, book: { x: -118, v: 1 } }],
    [0.7, { glow: 0.5, ...out }],
    [1.4, { glow: 3, flush: 0, ...rest, ...level }],
    [2, { h: 1, blanket: 0.2, edge: 1, glow: 2 }],
    [2.7, { h: 1.08, blanket: 0, ...glad, ...TAIL.flag, edge: 0.7, glow: 1.4 }, { hearts: { x: 0, y: 44, h: 1, v: 1 }, warmth: { x: 24, y: 120, z: -2 } }],
    [3.5, { edge: 0.5 }, { sunpatch: { x: -60, y: 0 } }],
  ], { then: 'hold', sound: [[0.7, 'chime'], [2.6, 'purr']], buzz: [[1.2, 'warm']] }],
  W12: ['YARD', 5, [
    [0, { ...walk, flip: -1, x: 110, ...glad, hy: -5, ...TAIL.flag }, { hearts: { x: 0, y: 100, v: 0 } }],
    [0.8, { x: 50, y: 18, step: 1 }],
    [1.6, { x: 6, y: 0, step: 0.3, hy: 34, hx: 6 }, { bloom: { x: -54, y: 26 } }],
    [2.2, { ...sit, flip: 1, x: 6, ...wide, turn: -0.3 }, { butterfly: { x: -50, y: 190, s: 1.2, c: 1 } }],
    [3.2, { ...onBack, x: 20, step: 0.6, ...glad, ...TAIL.rest }, { hearts: { x: 10, y: 96, v: 1 }, butterfly: { x: -90, y: 150 } }],
    [4.2, { ...lie, ...soft, hy: -14, ...TAIL.ess }, { bloom: { x: -19, y: 24, h: 1, s: 0.9 }, butterfly: { x: 128, y: 64 }, hearts: null }],
  ], { then: 'loop', sound: [[0.3, 'chirp'], [3, 'purr']] }],
  W13: ['YARD', 3.5, [
    [0, { x: 10, h: 0.9, eye: 0.35, ...out }, { parasol: { x: 64, z: -1 } }],
    [0.6, { ...wide, ...up, h: 1.04 }, { parasol: { v: 1, x: 30 } }],
    [1.1, { py: 1, nod: 6, h: 1 }, { shade: { x: 20, v: 1 } }],
    [1.7, { ...walk, flip: -1, x: 24, step: 0.7, nod: 0 }],
    [2.4, { ...lie, flip: 1, x: 14, ...soft, ...TAIL.flat }],
    [3.1, { ...shut, joy: 1, w: 1.06 }],
  ], { then: 'hold' }],

  /* ------------------------------------------------- 6. friends, child mode */
  P1: ['DOORWAY', 3, [
    [0, { x: -90, flip: -1, behind: 1, earL: 20 }, { door: { v: 0 }, pal: { x: 110, flip: -1, o: 0 } }],
    [0.5, { behind: 0, turn: -0.9, ...up }, { door: { v: 1 }, catShadow: { x: 92 } }],
    [1.1, { h: 1.1, ...wide }, { pal: { o: 1, x: 104, turn: 0.5, paw: 0.5, pawX: -30, pawY: -30, flip: 1 }, catShadow: null }],
    [1.7, { ...walk, flip: 1, x: -50, hy: 20, step: 0.6, ...TAIL.flat }],
    [2.3, { hx: 10, x: -72, step: 0 }, { pal: { ...walk, flip: -1, x: 104, paw: 0, hx: 10, hy: 14, ...TAIL.flat } }],
    [2.7, {}, { pal: { ...TAIL.flag } }],
  ], { then: 'hold' }],
  P2: ['ROOM', 3.5, [
    [0, { x: -84, turn: 1.5, ...TAIL.flat }, { pal: { x: 84, flip: -1, turn: 1.5, ...TAIL.flat } }],
    [0.8, { lean: 20 }, { pal: { lean: -18, earL: 20 } }],
    [1.4, { lean: -18, earL: 46 }, { pal: { lean: 20, earL: 0 } }],
    [2, { lean: 30, x: -76, ...wide, ...level }, { pal: { lean: 30, x: 76, ...wide } }],
    [2.4, { ...glad, t0: 10, t1: 66, t2: 104, t3: 62 }, { pal: { ...glad, t0: 10, t1: 66, t2: 104, t3: 62 } }],
    [3.1, { t0: 16, t1: 96, t2: 62, t3: -44 }, { pal: { t0: 16, t1: 96, t2: 62, t3: -44 } }],
  ], { then: 'hold', sound: [[0.7, 'chirp'], [1.4, 'chirp']], buzz: [[2.4, 'double']] }],
  P3: ['ROOM', 3, [
    [0, { ...coil, flip: -1, x: -110, ...wide, ...TAIL.hook }, { pal: { x: 90, turn: 0.9 } }],
    [0.4, { ...run, flip: 1, x: -60, step: 1, y: 10 }, { pal: { ...run, flip: 1, x: 120, y: 30, step: -1, ...wide } }],
    [0.9, { x: 30, step: -1, y: 4 }, { pal: { x: 176, step: 1, y: 8 } }],
    [1.4, { flip: -1, x: -96, step: 1 }, { pal: { flip: -1, x: 30, step: -1 } }],
    [2, { ...onBack, flip: 1, x: -22, y: 0, step: 1, ...glad }, { pal: { ...onBack, flip: -1, x: 26, y: 14, step: -1, ...glad } }],
    [2.6, { ...loaf, x: -52, tilt: -8 }, { pal: { ...loaf, flip: 1, x: 44, y: 0, tilt: 9 } }],
  ], { then: 'hold', sound: [[0.3, 'steps'], [2, 'chirp']] }],
  P4: ['ROOM', 4, [
    [0, { x: -56, flip: -1, lean: -14, ...soft, turn: 0 }, { pal: { x: 56, lean: -14, ...soft, turn: 0 } }],
    [0.8, { turn: -1.2, tilt: -12, hx: -6, hy: -6 }, { pal: { h: 0.9 }, tongue: { x: 24, y: -8, h: 1, r: 30 } }],
    [1.3, { hy: -14 }, { pal: { h: 0.86, hy: 6 }, tongue: { o: 0 } }],
    [2.1, { hy: -4 }, { pal: { h: 0.8, ...shut } }],
    [3, { hy: 2, tilt: -8, turn: -0.6 }, { pal: { h: 0.62, hx: -14, x: 62, tilt: -14, ...glad } }],
    [3.6, { ...glad }],
  ], { then: 'loop', sound: [[1.5, 'purr']] }],
  P5: ['DOORWAY', 5, [
    [0, { x: 20, turn: 0.2, ...soft }, { door: { v: 0 }, ball: { x: -40 } }],
    [1, { paw: 1, pawX: -46, pawY: -14, turn: -0.5, py: 1 }, { ball: { x: -78, r: -120 } }],
    [1.8, { paw: 0, turn: 1.2, ...wide, ...up, py: 0 }],
    [2.3, { ...walk, x: 66, ...TAIL.ess, hy: 8 }],
    [3.3, { ...sit, x: 54, h: 0.9, hy: 6, turn: 0.9, ...rest, ...out, ...TAIL.rest }],
    [4.3, { ...lie, flip: -1, x: 16, ...soft, px: 0.5, ...TAIL.flat }, { ball: { x: -62 } }],
  ], { then: 'loop' }],
  P6: ['ROOM', 6, [
    [0, { ...curl, x: -6, ...soft }, { dim: { z: -1, o: 0.16 }, blanketFlat: { x: 6, s: 1.5 }, pal: { o: 0, ...walk, x: 130, flip: 1 } }],
    [1, {}, { pal: { o: 1, flip: -1, x: 84, y: 14, step: 0.6, hy: 14 } }],
    [1.8, { eye: 0.3 }, { pal: { ...lie, flip: 1, x: 62, y: 20, ...soft, ...TAIL.flat } }],
    [2.8, { ...shut }, { pal: { ...curl, flip: -1, x: 44, y: 12, ...shut } }],
    [4, { h: 1.06 }, { pal: { h: 0.97 } }],
    [5.2, { h: 0.97 }, { pal: { h: 1.06 } }],
  ], { then: 'loop', back: 2, sound: [[2.8, 'purrSoft'], [4.4, 'purrSoft']], light: [0, 'dusk'] }],
  K1: ['ROOM', 5, [
    [0, { ...walk, flip: -1, x: 160, step: 0.8, ...TAIL.ess }, { basketBack: { x: -20 }, basketFront: { x: -20 } }],
    [0.9, { ...sit, flip: 1, x: 40, h: 1.04, y: 10, turn: -0.6, nod: 5, py: 1 }],
    [1.7, { x: -18, y: 26, turn: 0.9, h: 0.9 }],
    [2.5, { ...loaf, x: -14, y: 24, ...soft, turn: 0 }, { dim: { o: 0.1, z: -1 } }],
    [3.5, { ...curl, x: -22, y: 22, ...shut, joy: 1, earR: -4 }, { dim: { o: 0.3 } }],
    [4.4, { h: 1.06 }],
  ], { then: 'hold', sound: [[0, 'bell']], light: [2.6, 'night'] }],
  K2: ['DOORWAY', 2.5, [
    [0, { x: 96, s: 0.74, ...up, ...wide, ...TAIL.flag }, { door: { v: 1 } }],
    [0.35, { ...run, flip: -1, x: 40, s: 0.86, y: 14, step: 1 }],
    [0.7, { ...curl, flip: 1, x: 14, rot: -70, y: 50, s: 0.96 }],
    [1, { ...onBack, x: 6, y: 0, s: 1, step: 1, ...glad }],
    [1.5, { ...sit, x: -6, s: 1.28, earL: 26, earR: -3, ...glad, ...TAIL.ess, turn: 0 }, { hearts: { x: 0, y: 54, h: 1, v: 1, s: 1.1 } }],
    [2.1, { paw: 1, pawX: -44, pawY: -84 }],
  ], { then: 'hold', sound: [[0.1, 'trill'], [1.5, 'purr']] }],

  /* ------------------------------------------- 7. app, milestones and touch */
  N1: ['ROOM', 3, [
    [0, { x: 46, turn: -1.5, py: 0.5 }, { book: { x: -62, v: 0, s: 1.5, c: 1 } }],
    [0.6, { py: 0, ...up }],
    [1.1, { turn: -0.6 }],
    [1.5, { turn: 0, paw: 1, pawX: -94, pawY: -28 }],
    [2, { tilt: -13, ...wide }, { cam: { s: 1.3, x: 0 } }],
    [2.6, { t0: 30, t1: 60, t2: 96, t3: 130 }],
  ], { then: 'hold' }],
  N2: ['ROOM', 1.5, [
    [0, { x: 24, y: 24, behind: 0, turn: 0.9 }, { cushion: { x: 24 } }],
    [0.25, { turn: 0, nod: -10, mouth: 1, ...shut, ...out }],
    [0.5, { h: 0.66, nod: 0, mouth: 0, ...level }],
    [0.8, { ...curl, hy: -12, ...soft }, { dim: { o: 0.14, z: -1 } }],
    [1.1, { hy: 0, ...shut }, { dim: { o: 0.5 } }],
    [1.35, { joy: 1, t3: 150 }],
  ], { then: 'hold', light: [0.6, 'night'] }],
  N3: ['ROOM', 2, [
    [0, { ...curl, x: 120, y: 24, ...shut, earL: -4 }, { cushion: { x: 120 }, book: { x: -96, v: 1 } }],
    [0.2, { hy: -26, ...wide, ...up }],
    [0.5, { ...run, flip: -1, x: 20, y: 16, step: 1 }],
    [0.9, { ...walk, x: -126, y: 0, rot: 12, step: -1, ...flat }, { wrinkle: { x: -60, y: -12 } }],
    [1.3, { flip: 1, x: -60, rot: 0, step: 0.7, nod: -5, ...soft, ...level, ...TAIL.flag }, { wrinkle: null }],
    [1.7, { ...sit, x: -14, turn: -0.2, nod: -3, eye: 0.5, ...TAIL.wrap }],
  ], { then: 'hold', sound: [[0.2, 'trill']] }],
  N4: ['ROOM', 2.5, [
    [0, { ...loaf, x: 56, nod: 5, py: 1, px: -0.5, turn: -0.5 }, { book: { x: -46, v: 1, s: 1.2 } }],
    [0.5, { nod: 0, ...rest, turn: 0 }],
    [0.9, { nod: 5, py: 1, px: -0.5, turn: -0.5 }],
    [1.2, { paw: 1, pawX: -74, pawY: -14 }],
    [1.7, { ...sit, x: 40, lean: -10, paw: 1, pawX: -74, pawY: -12, ...soft, turn: 0.1 }],
    [2.2, { t3: 112, t2: 56 }],
  ], { then: 'hold' }],
  N5: ['DOORWAY', 3, [
    [0, { x: 92, o: 0 }, { door: { v: 0 }, crack: { x: 92, y: 20 }, hook: { x: 0, y: 200 }, collar: { x: 0, y: 194, z: -1 } }],
    [0.6, {}, { door: { v: 0.25 }, crack: null, collar: null }],
    [1.1, { o: 1, x: 92, s: 0.86 }, { door: { v: 1 }, shadowCat: { v: 1 } }],
    [1.6, { step: 0.9 }],
    [2.2, { x: 70, s: 0.94, step: 0, ...vee, ...rest }, { shadowCat: { v: 0 } }],
    [2.7, { x: 52, s: 1 }],
  ], { then: 'hold', buzz: [[2.2, 'firm']] }],
  N6: ['PLAIN', 3, [
    [0, { x: 0, ...TAIL.flat }],
    [0.5, { t2: 30, t3: 70 }],
    [1, { ...TAIL.flat }, { dashes: { x: 118, y: 4 } }],
    [1.5, { t2: 30, t3: 70, py: -1 }, { dashes: null }],
    [2, { ...TAIL.flat, py: 0 }, { dashes: { o: 1 } }],
    [2.5, { ...shut }, { dashes: null }],
  ], { then: 'loop' }],
  N7: ['ROOM', 4, [
    [0, { x: -60, turn: -0.4, py: 1, px: -0.4 }, { heap: { x: -110, v: 1 }, cards: { x: 96, v: 4 } }],
    [0.6, { paw: 1, pawX: -34, pawY: -150, py: -0.3, nod: -2 }, { strip: { x: -40, y: 4, h: 1 } }],
    [1.2, { turn: 0.4, pawX: 46, pawY: -14, py: 1, px: 0.5, nod: 4 }, { strip: { x: 0, y: 6, h: 0 }, strip2: { x: 2, y: 14, r: 4 }, strip3: { x: -2, y: 22, r: -5 } }],
    [1.9, { h: 0.94 }, { strip: null, strip2: null, strip3: null, cards2: { x: 4, v: 1 } }],
    [2.7, { x: -44, lean: 12, pawX: 62 }, { cards2: { x: 72 }, heap: { v: 0.82 } }],
    [3.4, { x: -60, lean: 0, turn: -0.5, px: -0.5, pawX: -44, pawY: -30 }, { cards2: { o: 0 }, cards: { v: 5 } }],
  ], { then: 'loop', sound: [[0.5, 'rustleSoft']] }],
  N8: ['ROOM', 1.8, [
    [0, { x: 70, turn: -0.6, paw: 1, pawX: -60, pawY: -30 }, { cards: { x: -70, v: 5 } }],
    [0.3, { paw: 0, x: 84, ...wide }, { cards: { w: 1, x: -26 } }],
    [0.6, { px: -0.6, py: 0.7 }, { cards: null, book: { x: -20, v: 0, c: 2, s: 1.7 }, sparkle: { x: 28, y: 42, s: 0.8 } }],
    [0.9, { ...coil, x: 62, ...TAIL.flag }, { sparkle: null }],
    [1.3, { ...sit, x: 20, ...wide, turn: 0, h: 1.05 }, { book: { x: 0, y: -22, s: 2.1 } }],
    [1.6, { py: 1, nod: 4 }],
  ], { then: 'hold', sound: [[0.5, 'chime']] }],
  N9: ['ROOM', 2.5, [
    [0, { x: -40, nod: -5, py: -1, ...wide }, { burst: { x: -40, v: 1 } }],
    [0.4, { nod: 0, py: 0, ...level }, { burst: null, wraps: { x: -40, v: 5 } }],
    [0.9, { ...rest, turn: 0, eye: 0.8 }, { strip: { x: 2, y: 24, h: 1, r: -8, s: 1.5 } }],
    [1.4, { lean: 5 }, { wraps: { v: 1 }, heap: { x: -44, v: 0.25, z: 1, y: -8 } }],
    [1.8, { lean: 0, paw: 1, pawX: 92, pawY: -12 }, { wraps: null }],
    [2.2, { tilt: 5 }, { strip: { x: 44, y: -60, r: 60, o: 0 } }],
  ], { then: 'hold' }],
  N10: ['ROOM', 5, [
    [0, { ...curl, x: 20, y: 24, ...soft }, { dim: { z: -2, o: 0.4 }, cushion: { x: 20 }, lamp: { x: -110, v: 0 } }],
    [0.8, { blanket: 0.9, eye: 0.3 }],
    [1.6, { ...shut, joy: 1 }, { lamp: { v: 1 } }],
    [2.8, { h: 1.06 }],
    [3.8, { h: 1 }, { book: { x: 138, v: 0 }, leaf: { x: 168, y: 10, s: 0.5, r: 80 } }],
    [4.6, { earL: 22 }],
  ], { then: 'loop', light: [0, 'night'] }],

  E1: ['ROOM', 3.5, [
    [0, { x: 60, paw: 1, pawX: -50, pawY: -12, turn: -0.5, py: 1 }, { book: { x: -14, v: 1, c: 2, s: 1.5, z: -1 } }],
    [0.6, { h: 0.84, lean: -14, pawX: -70 }, { book: { v: 0.4 } }],
    [1.1, { paw: 0, h: 1, lean: -8, step: 0.9, x: 48 }, { book: { v: 0, s: 2.4, x: 0 } }],
    [1.6, { x: 2, y: 36, h: 0.86, lean: 0, step: 0, turn: 0, ...rest }],
    [2.3, { h: 1.12, nod: -5, ...up }, { pool: { x: 2, y: 37, v: 0.45, z: 1 } }],
    [3, { ...glad }, { pool: { v: 0.68 } }],
  ], { then: 'hold', sound: [[1.9, 'chime']] }],
  E2: ['ROOM', 5, [
    [0, { ...walk, x: 0, step: 0.8, earL: 34 }],
    [0.8, { step: 0.4, ...wide }, { sepia: { o: 0.5 } }],
    [1.6, { ...sit, turn: 0, s: 0.84 }, { sepia: { o: 1 }, bars: { o: 1 } }],
    [2.4, { s: 0.7, py: -0.4 }, { shades: { v: 1 } }],
    [3.2, { nod: -7, py: -1, turn: 0.5 }, { shades: { v: 1, w: 1 } }],
    [4.3, { s: 1, nod: 0, turn: 0, ...wide, py: 0, glow: 1.2 }, { sepia: null, bars: null, shades: null }],
  ], { then: 'hold', sound: [[0.4, 'hum']], buzz: [[0.8, 'long']] }],
  E3: ['ROOM', 4, [
    [0, { o: 0, x: 0, s: 0.7 }, { carrier: { x: 0, v: 1, s: 1.5 } }],
    [0.8, {}, { eyes: { x: 2, y: 66, s: 1.1 } }],
    [1.5, {}, { pawOut: { x: 20, y: -6, r: 24, s: 1.1 } }],
    [2.1, { o: 1, h: 0.56, s: 0.9, y: 0, ...vee, ...rest }, { eyes: { o: 0 }, pawOut: null }],
    [2.9, { s: 1, h: 1.06, y: -14, ...up, step: 0.5 }],
    [3.5, { h: 1, step: 0, tilt: -12, tag: 16, ...level }],
  ], { then: 'hold', sound: [[1, 'mew']], buzz: [[1.4, 'rise']] }],
  E4: ['ROOM', 3, [
    [0, { x: 42, turn: 0, ...rest }, { doorframe: { x: 0, v: 0 } }],
    [0.5, { h: 1.08, py: -1, nod: -4 }],
    [0.9, { h: 1, py: 0, nod: 0 }, { doorframe: { v: 0.4 } }],
    [1.4, { h: 1.02 }, { doorframe: { v: 0.9 } }],
    [2, { h: 1.05, ...up, nod: -3 }, { doorframe: { v: 1, w: 1 } }],
    [2.6, { turn: -0.9, px: -0.7, py: -0.6, paw: 1, pawX: -44, pawY: -96 }],
  ], { then: 'hold', sound: [[1.2, 'chime']] }],
  E5: ['ROOM', 2.5, [
    [0, { x: 0, earL: -8, turn: -0.5 }],
    [0.4, { px: -1, py: 0.6 }, { badge: { x: -160, y: 34, r: -160 } }],
    [0.8, { turn: 0.3, lean: 8, px: 0.2, py: 1 }, { badge: { x: 0, r: 0 } }],
    [1.2, { turn: 0.8, lean: 4, px: 0.8, paw: 1, pawX: 84, pawY: -96 }, { badge: { x: 94, r: 120, z: 1 } }],
    [1.6, { turn: 0.1, lean: 0, h: 1.05, pawX: 82, pawY: -70, ...soft }, { badge: { x: 92, r: 360, v: 1 } }],
    [2.1, { ...glad }, { badge: { v: 2 } }],
  ], { then: 'hold', sound: [[1.5, 'tinkle']] }],
  /** Five cats at once, so their poses are in shelf.ts. */
  E6: ['SHOP', 6, [[0, { o: 0 }], [1.2, {}], [2.2, {}], [3.2, {}], [4.2, {}], [5.2, {}]], { then: 'loop' }],
  H1: ['PAGE', 1.2, [
    [0, { x: 96, earR: 26, w: 0.96 }, { finger: { x: 138, y: 78, r: 180 } }],
    [0.15, { turn: 1.1, ...wide, px: 0.8, py: 0.8 }],
    [0.35, { lean: -28, turn: 0.4, tilt: -10, paw: 0.8, pawX: 34, pawY: -96, ...glad }, { finger: { x: 132 } }],
    [0.55, { rot: -46, step: 1, x: 84, paw: 0 }],
    [0.8, { ...onBack, x: 90, step: 0.5, ...glad, ...out, ...TAIL.rest }, { finger: { x: 104, y: 84, r: 220 } }],
    [1.05, { step: -0.4, paw: 1, pawX: 6, pawY: -74 }, { finger: { x: 100, y: 78 } }],
  ], { then: 'home', sound: [[0, 'meow'], [0.4, 'chirp'], [0.75, 'trill']], buzz: [[0, 'tap'], [0.4, 'tickle']] }],
  H2: ['PAGE', 3, [
    [0, { ...loaf, x: 90, ...soft, glow: 0.5 }],
    [0.6, { w: 1.04, glow: 1.6 }],
    [1.2, { w: 1.08, glow: 3, ...glad }],
    [1.8, { w: 1.04, glow: 1.6 }],
    [2.3, { w: 1, glow: 0.5 }],
    [2.8, { t3: 104 }],
  ], { then: 'loop', again: true, sound: [[0, 'purr']], buzz: [[0, 'low'], [0.6, 'low'], [1.2, 'deep'], [1.8, 'low'], [2.3, 'low']] }],
  /* ------------------------------------------------ 12. play, from the Cat tab */
  X1: ['ROOM', 5.2, [
    [0, { x: 74, turn: -0.5, ...wide, ...up, py: 1 }, { ball: { x: -34, s: 1.5 } }],
    [0.7, { ...coil, flip: 1, x: 74, ...keen, ...TAIL.ess }],
    [1.15, { ...walk, flip: -1, x: 8, y: 34, rot: -8, step: 1, ...wide, ...TAIL.stiff }, { ball: { x: -96, y: 26, r: -190 } }],
    [1.6, { ...lie, flip: 1, x: -24, y: 0, rot: 0, hy: -8, ...glad, ...TAIL.hook }, { ball: { x: -176, y: 0, r: -420 } }],
    [2.5, { ...walk, flip: -1, x: -96, step: -0.8, ...keen, ...TAIL.flag }, { ball: { x: -196, r: -470 } }],
    [3.2, { ...lie, flip: 1, x: -84, hy: -4, ...glad }, { ball: { x: -164, r: -400 } }],
    [4.1, { ...onBack, flip: 1, x: -70, step: 0.3, ...glad }, { ball: { x: -104, y: 92, r: -240 } }],
    [4.8, { step: -0.2 }, { ball: { x: -112, y: 78, r: -200 } }],
  ], { sound: [[1.1, 'rustle'], [1.6, 'chirp'], [4, 'trill']], buzz: [[1.6, 'tap']] }],
  X2: ['ROOM', 5, [
    [0, { x: 70, turn: -0.6, ...keen, ...up, py: 0.8 }, { mouse: { x: -92 } }],
    [0.6, { ...coil, flip: 1, x: 74, ...keen, ...TAIL.ess }],
    [1, { ...coil, flip: 1, x: 78, h: 0.78, ...TAIL.hook }],
    [1.35, { ...lie, flip: 1, x: -12, hy: -12, ...wide, ...TAIL.stiff }, { mouse: { x: -176, v: 1 } }],
    [2, { ...sit, flip: 1, x: -44, turn: -0.9, tilt: -9, ...rest, ...TAIL.rest }, { mouse: { x: -176, v: 0 } }],
    [2.7, { paw: 1, pawX: -96, pawY: -12, turn: -0.7, py: 1 }, { mouse: { x: -160 } }],
    [3.1, { paw: 1, pawX: -84, pawY: -10 }, { mouse: { x: -122 } }],
    [3.8, { ...lie, flip: 1, x: -22, paw: 0, tilt: 0, ...glad, ...TAIL.flag }, { mouse: { x: -112 } }],
  ], { sound: [[1.3, 'chirp'], [2.7, 'cloth']], buzz: [[1.35, 'tap']] }],
  X3: ['ROOM', 4.4, [
    [0, { x: 60, turn: -0.4, ...soft }, { cushion: { x: 0, v: 0.4, s: 1.35 } }],
    [0.9, { ...sit, x: 0, y: 12, turn: 0, h: 0.94, hy: 5, ...soft }, { cushion: { v: 1 } }],
    [1.7, { eye: 1, mouth: 1, nod: -7, ...out }],
    [2.3, { ...loaf, y: 12, mouth: 0, nod: 0, eye: 0.35, ...level }],
    [3.3, { ...curl, y: 10, ...shut, joy: 1 }],
    [4.1, { h: 1.02 }],
  ], { then: 'hold', sound: [[2.4, 'purr']], buzz: [[3.3, 'purr']] }],
  /** She hears her name, or her reader comes at their usual hour. */
  X4: ['ROOM', 2.2, [
    [0, { turn: -0.5, ...rest, earR: 34 }],
    [0.25, { turn: 0.1, ...wide, ...up, h: 1.06, nod: -4 }],
    [0.6, { tilt: 11, mouth: 0.6, ...TAIL.flag }],
    [0.95, { tilt: -6, mouth: 0, h: 1.02, ...rest }],
    [1.35, { ...glad, tilt: 0, nod: 2 }],
    [1.9, { ...soft, nod: 0, h: 1, ...TAIL.hook }],
  ]],
} satisfies Record<string, [SetId, number, Row[], Options?]>;

export type SceneId = keyof typeof table;
export const SCENES = Object.fromEntries(
  (Object.entries(table) as [SceneId, [SetId, number, Row[], Options?]][]).map(([id, [set, length, rows, o]]) => [id, build(id, set, length, rows, o)]),
) as Record<SceneId, Scene>;
export const SCENE_IDS = Object.keys(table) as SceneId[];
