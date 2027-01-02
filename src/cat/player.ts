import { C } from '../theme.ts';
import type { CatId } from './cats.ts';
import { dot, fill, group, line, move, oval, seeded, silhouette, type Art } from './draw.ts';
import type { GiftId } from '../care/lore.ts';
import { GIFT_ART } from './items.ts';
import { HOME, blend, type BodyShape, type Pose } from './pose.ts';
import { PROP, drawProp, type PropState } from './props.ts';
import { drawCat, faceAt, standingHeight, type Item, type Look } from './puppet.ts';
import { underArch } from './scenery/canal.ts';
import { SCENES, type Cam, type Key, type Scene, type SceneId } from './scenes.ts';
import type { Weather } from './sets.ts';

export type Frame = { cat: Pose; pal: Pose | null; cam: Cam; props: Record<string, PropState> };

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const TAIL_KEYS = ['t0', 't1', 't2', 't3', 'tk', 'tag'] as const;

function mixProps(a: Record<string, PropState>, b: Record<string, PropState>, t: number) {
  const out: Record<string, PropState> = {};
  for (const name of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const from = a[name] ?? { ...b[name], o: 0 }, to = b[name] ?? { ...a[name], o: 0 };
    // A prop that was hidden starts where it will be seen, so nothing flies in.
    const start = from.o === 0 ? { ...to, o: 0 } : from, end = to.o === 0 ? { ...start, o: 0 } : to;
    if (start.o === 0 && end.o === 0) continue;
    const p = { ...PROP };
    for (const k of Object.keys(PROP) as (keyof PropState)[]) p[k] = k === 'z' || k === 'c' ? (t < 0.5 ? start : end)[k] : mix(start[k], end[k], t);
    out[name] = p;
  }
  return out;
}

export function mixFrames(a: Frame, b: Frame, t: number, tailT = t): Frame {
  const cat = blend(a.cat, b.cat, t);
  if (tailT !== t) { const late = blend(a.cat, b.cat, tailT); for (const k of TAIL_KEYS) cat[k] = late[k]; }
  return {
    cat, pal: a.pal && b.pal ? blend(a.pal, b.pal, t) : b.pal ?? (t < 1 ? a.pal : null),
    cam: { x: mix(a.cam.x, b.cam.x, t), y: mix(a.cam.y, b.cam.y, t), s: mix(a.cam.s, b.cam.s, t) },
    props: mixProps(a.props, b.props, t),
  };
}

/** The spec's six frames carry the scene; this draws the ones between. */
export function sample(scene: Scene, at: number, path: Key[] = scene.path): { frame: Frame; done: boolean } {
  const done = at >= scene.length, n = path.length, last = path[n - 1];
  if (done && scene.then === 'hold') {
    // Frames 5 and 6 breathe into each other until something else happens.
    const beat = Math.max(1.1, (last.t - path[n - 2].t) * 2), u = (Math.cos(((at - scene.length) / beat) * Math.PI) + 1) / 2;
    return { frame: n > 1 && samePlace(path[n - 2], last) ? mixFrames(path[n - 2], last, u) : last, done };
  }
  return { frame: between(path, done && scene.then === 'loop' ? at % scene.length : at), done };
}

/** The drawing at one moment on the way from pose to pose. */
export function between(path: Key[], t: number): Frame {
  const n = path.length;
  let i = 0;
  while (i < n - 1 && path[i + 1].t <= t) i++;
  if (i >= n - 1) return path[n - 1];
  const a = path[i], b = path[i + 1], gap = b.t - a.t;
  // Short gaps move the whole way. Long ones wait, then move: pose to pose.
  const move = Math.min(gap, Math.max(0.3, Math.min(0.85, gap * 0.62)));
  const u = (t - (b.t - move)) / move, lag = Math.min(0.14, move * 0.4) / move;
  return mixFrames(a, b, ease(Math.max(0, Math.min(1, u))), ease(Math.max(0, Math.min(1, u - lag * (1 - Math.max(0, u))))));
}

const samePlace = (a: Frame, b: Frame) => a.cat.body === b.cat.body && Math.abs(a.cat.x - b.cat.x) < 12 && Math.abs(a.cat.y - b.cat.y) < 12 && Math.abs(a.cat.h - b.cat.h) < 0.16 && Math.abs(a.cat.s - b.cat.s) < 0.1;

/* ---------------------------------------------------------------- idling */

const roll = (slot: number, salt: number) => seeded(slot * 7 + salt * 131 + 1)();
/** Rises, holds and falls back inside one slot of time. */
const swell = (u: number) => (u < 0.2 ? ease(u / 0.2) : u > 0.7 ? ease(Math.max(0, (1 - u) / 0.3)) : 1);

/**
 * Four body moves, four head moves and three tail moves, each on its own
 * clock, so the mix doesn't repeat. `calm` is 1 when nothing else is playing.
 */
export function idle(pose: Pose, t: number, calm: number, seed = 0): Pose {
  const p = { ...pose };
  const breath = Math.sin((t / 3.6) * Math.PI * 2);
  p.h *= 1 + breath * 0.011;
  p.w = p.w ? p.w * (1 - breath * 0.005) : 0;
  if (p.eye > 0.3) {
    const slot = Math.floor(t / 4.1), when = 0.6 + roll(slot, 5 + seed) * 2.8, u = t - slot * 4.1 - when;
    if (u > 0 && u < 0.17) p.eye = 0;
  }
  const ear = Math.floor(t / 5.3), eu = t - ear * 5.3 - 1 - roll(ear, 7 + seed) * 3;
  if (eu > 0 && eu < 0.25) { if (roll(ear, 8 + seed) > 0.5) p.earL += 17; else p.earR += 17; }
  if (calm <= 0) { p.t3 += Math.sin(t * 1.3) * 3; return p; }

  const b = Math.floor(t / 6.1), body = Math.floor(roll(b, 1 + seed) * 4), bu = swell((t / 6.1) % 1) * calm;
  if (body === 1) p.lean += bu * 3.5; else if (body === 2) p.h *= 1 - bu * 0.025; else if (body === 3) p.lean -= bu * 4;
  const h = Math.floor(t / 4.7), head = Math.floor(roll(h, 2 + seed) * 4), hu = swell((t / 4.7) % 1) * calm;
  if (head === 1) p.tilt += hu * (roll(h, 3) > 0.5 ? 7 : -7);
  else if (head === 2) { p.nod -= hu * 4; p.py -= hu * 0.7; }
  else if (head === 3) { p.turn += hu * (roll(h, 4) > 0.5 ? 0.45 : -0.45); p.px += hu * (roll(h, 4) > 0.5 ? 0.5 : -0.5); }
  const k = Math.floor(t / 5.2), tail = Math.floor(roll(k, 6 + seed) * 3), tu = ((t / 5.2) % 1);
  if (tail === 1) { const s = Math.sin(tu * Math.PI * 2) * calm; p.t1 += s * 16; p.t2 += s * 20; p.t3 += s * 22; }
  else if (tail === 2) p.t3 += Math.max(0, Math.sin(tu * Math.PI * 4)) * 42 * calm;
  return p;
}

/* -------------------------------------------------------------- composing */

export type Cast = {
  cat: CatId; stage: number; wear: Item[];
  pal?: { cat: CatId; stage: number; wear: Item[] };
  night?: boolean; weather?: Weather;
  /** Printed on the badge. */
  label?: string;
  /** What she brings home when the streak grows. Left out, it is a leaf. */
  gift?: GiftId;
};

const HEAD: Item[] = ['hat', 'bobble', 'shades'];

/** Half the width of what touches the floor, for her and for the things that stand on it. */
const STANDS: Record<BodyShape, number> = { sit: 52, loaf: 76, lie: 94, curl: 78, back: 84, walk: 74, arch: 64, bow: 76 };
const THINGS: Record<string, number> = { bowl: 32, book: 58, cushion: 92, bag: 54, ball: 11, mouse: 22, basketFront: 72, carrier: 104, parasol: 12, cards: 30, lamp: 26, stack: 46, blanketFlat: 92, hat: 26, scrap: 16, upright: 34 };
/** Two flat layers of dark paper where something stands. They shrink as it leaves the ground. */
function shadow(x: number, y: number, half: number, o = 1): Art {
  const near = y < -8 ? 0 : Math.max(0, 1 - y / 130) * o, wide = half * (1 - Math.min(0.35, Math.max(0, y) / 400));
  return near < 0.05 ? [] : [oval(x + 5, 4, wide * 1.14, 7.5, '#1F1D17', Math.round(near * 11) / 100), oval(x + 4, 3, wide * 0.96, 5, '#1F1D17', Math.round(near * 15) / 100)];
}

/**
 * Everything that moves, in cat units: the floor is y = 0 and up is negative.
 * `top` goes in front of the set's own foreground, such as the shop counter. With `ground`, everything that stands in the
 * picture has a shadow.
 */
export function compose(f: Frame, cast: Cast, t: number, scene?: SceneId, o: { ground?: boolean } = {}): { art: Art; top: Art } {
  const tall = standingHeight(cast.cat, cast.stage);
  const at = { t, cat: cast.cat, label: cast.label, tall, zoom: f.cam.s };
  let wear = cast.wear;
  // While an item is being put on, it is a prop, not yet hers.
  if (scene === 'W3') wear = wear.filter((i) => !HEAD.includes(i));
  if (scene === 'W1' && (f.props.scarf?.o ?? 0) > 0.05) wear = wear.filter((i) => HEAD.includes(i));
  const look: Look = { stage: cast.stage, wear, night: cast.night };
  // A kitten climbs on something to see over the counter.
  const pose = scene === 'T2' ? { ...f.cat, y: f.cat.y + (229 - tall) * 0.92 } : f.cat;
  let cat = drawCat(cast.cat, pose, look);
  const shade = f.props.shadowCat;
  if (shade && shade.v > 0.5) cat = silhouette(cat, '#2A2824');
  const back: Art = [], front: Art = [], top: Art = [], low: Art = o.ground ? shadow(f.cat.x, f.cat.y, STANDS[f.cat.body] * f.cat.s * (0.55 + 0.45 * (tall / 229)), f.cat.o) : [];
  if (o.ground && f.pal) low.push(...shadow(f.pal.x, f.pal.y, STANDS[f.pal.body] * f.pal.s, f.pal.o));
  const face = faceAt(cast.cat, f.cat, cast.stage);
  for (const [name, raw] of Object.entries(f.props).sort((a, b) => a[1].z - b[1].z)) {
    if (name === 'shadowCat') continue;
    const p = raw.h ? { ...raw, x: raw.x + face[0] * raw.h, y: raw.y + face[1] * raw.h } : { ...raw };
    // A kitten hides behind a smaller book.
    if (name === 'upright') p.s *= 0.28 + 0.72 * (tall / 229);
    const art = name === 'door' ? group(door(p.v)) : name === 'shades' ? group(elders(cast, p), undefined, { o: p.o }) : name === 'memorial' ? group(memorial(cast), undefined, { o: p.o })
      : name === 'leaf' && scene === 'D3' && cast.gift && cast.gift !== 'leaf' ? group(GIFT_ART[cast.gift], move(p.x - 44 * (1 - raw.h), -p.y - 14 - 22 * (1 - raw.h), 0, p.s * (0.5 + 0.34 * (1 - raw.h))), { o: p.o }) : drawProp(name, p, at);
    const half = o.ground && !raw.h && THINGS[name.replace(/\d+$/, '')];
    if (half) low.push(...shadow(p.x, p.y, half * p.s, p.o));
    if (name === 'pool' && scene === 'O6') back.push(...underArch(p.v * p.o));
    (p.z > 1 ? top : p.z < 0 || name === 'door' || name === 'shades' ? back : front).push(art);
  }
  const pal = f.pal && cast.pal ? drawCat(cast.pal.cat, f.pal, { ...cast.pal, night: cast.night }) : [];
  return { art: [...low, ...back, ...pal, ...cat, ...front], top };
}

/** The front door, from shut (0) to wide open (1). */
function door(v: number): Art {
  const w = 104 * (1 - v * 0.82), x = 144;
  return [
    fill('M40 -22L40 -286L144 -286L144 -22Z', '#FDF0CF'),
    v > 0.05 ? fill(`M40 -22L144 -22L${144 - 60 * v} 64L${40 - 130 * v} 64Z`, '#FBE9C4', 0.85) : null,
    fill(`M${x} -22L${x} -286L${x - w} ${-286 - v * 9}L${x - w} ${-22 + v * 9}Z`, C.orange), fill(`M${x - w * 0.14} -34L${x - w * 0.14} -272L${x - w * 0.86} ${-272 - v * 6}L${x - w * 0.86} ${-34 + v * 6}Z`, '#DB5F14'),
    dot(x - w * 0.86, -146, 5 * (1 - v * 0.3), C.mustard),
  ];
}

/** Two older cats, only shapes. Never a person, a needle or a table. */
function elders(cast: Cast, p: PropState): Art {
  const big = (x: number, flip: number, bow: number) => silhouette(drawCat(cast.cat, { ...HOME, x, s: 1.25, flip, tilt: 9 + bow * 8, hy: 10 + bow * 34, lean: 14 + bow * 16, h: 1.06 }, { stage: 2 }), '#6B4A2A');
  return [...big(-118, 1, 0.2), ...big(122, -1, p.w)];
}

/** Her portrait, her collar and the last book she heard. */
function memorial(cast: Cast): Art {
  return [
    fill('M-760 -1400L760 -1400L760 400L-760 400Z', '#54636A'), fill('M-230 -60L230 -60L230 -42L-230 -42Z', C.wood), fill('M-230 -42L230 -42L230 -34L-230 -34Z', C.woodDark),
    fill('M-96 -60L-96 -286L64 -286L64 -60Z', C.woodDark), fill('M-84 -72L-84 -274L52 -274L52 -72Z', C.cream),
    group(drawCat(cast.cat, HOME, { stage: cast.stage, wear: [] }), move(-22, -74, 0, 0.72)), dot(40, -262, 4.6, C.amber[1]), dot(40, -262, 9, C.amber[2], 0.5),
    group([drawProp('collar', { ...PROP, x: 0, y: 0 }, { t: 0, cat: cast.cat })], move(112, -126, 0, 0.9)),
    group([drawProp('book', { ...PROP, v: 1 }, { t: 0, cat: cast.cat })], move(168, -60, 0, 0.72)),
  ];
}

/** Drops running down the room's window while it rains outside. */
export function windowRain(t: number, x = -246, y = 148, w = 108, h = 150): Art {
  const r = seeded(51);
  return Array.from({ length: 11 }, () => {
    const u = (r() + t * (0.16 + r() * 0.2)) % 1, px = x + 6 + r() * (w - 12);
    return oval(px, -y - h + u * h, 1.9, 4.6, '#E6EBEA', 0.9);
  });
}

export const smallShadow = (x: number, w: number): Art => [oval(x, 2, w, 5, '#1F1D17', 0.1)];
export const floorLine = (): Art => [line('M-270 0L270 0', '#EADFC4', 2)];
export const stillFrame = (id: SceneId): Frame => {
  const keys = SCENES[id].keys;
  return keys[Math.min(4, keys.length - 1)];
};
