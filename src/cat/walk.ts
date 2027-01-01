import { C } from '../theme.ts';
import type { CatId } from './cats.ts';
import { dot, fill, group, line, move, oval, type Art } from './draw.ts';
import { HOME, TAIL, blend, type Pose } from './pose.ts';
import { idle } from './player.ts';
import { pack } from './puppet.ts';

const swell = (u: number) => Math.sin(Math.max(0, Math.min(1, u)) * Math.PI) ** 0.7;

/** Strides a second. The ground moves to match, so her feet don't slide. */
export const STRIDE = 1.05;

/** Her travelling step: a nod, a swinging tag, and now and then a look back at you. */
export function walking(t: number): Pose {
  const a = t * STRIDE * Math.PI * 2, look = swell((t % 11 - 6.4) / 2.2);
  const p: Pose = {
    ...HOME, ...TAIL.flag, body: 'walk', turn: 1.5,
    step: Math.sin(a) * 0.86, y: Math.abs(Math.sin(a)) * -1.6 + 1.6, rot: Math.sin(a * 2) * 0.9,
    hy: Math.sin(a * 2 + 0.6) * 1.3, tilt: Math.sin(a) * 1.2, tag: Math.sin(a + 0.7) * 12,
    t2: 92 + Math.sin(a * 0.5) * 7, t3: 96 + Math.sin(a * 0.5 - 0.7) * 16,
  };
  return idle(look > 0.02 ? blend(p, { ...p, turn: 0.55, eye: 0, joy: 1, tilt: -6 }, look > 0.4 ? 1 : look) : p, t, 0);
}

/** At camp: folded up beside the fire, until tomorrow. */
export const camping = (t: number): Pose => idle({ ...HOME, ...TAIL.rest, body: 'loaf', x: 62, turn: -0.35, eye: 0.6, px: -0.4, py: 0.3 }, t, 0.6, 3);

/** The fire, a log and her things. Drawn behind her. */
export function camp(t: number, id: CatId): Art {
  const f = (k: number) => 1 + Math.sin(t * 7.3 + k) * 0.08 + Math.sin(t * 11.1 + k * 2) * 0.06, lean = Math.sin(t * 5.2) * 2.4;
  const flame = (w: number, h: number, c: string) => fill(`M${-w} 0Q${-w * 1.15} ${-h * 0.45} ${lean * 0.5} ${-h}Q${w * 1.15} ${-h * 0.4} ${w} 0Q0 ${w * 0.5} ${-w} 0Z`, c);
  return [
    dot(-34, -16, 78 * f(0), C.amber[2], 0.32), dot(-34, -16, 54 * f(1), C.amber[2], 0.4),
    group(pack(id), move(152, 0, 7, 1.05)),
    group([
      oval(0, 2, 44, 7, '#1F1D17', 0.14), line('M-30 0L28 -9M-28 -9L30 0', C.woodDark, 9), line('M-30 0L28 -9', C.wood, 5),
      group([flame(17, 52 * f(2), C.orange), flame(11.5, 35 * f(3), C.amber[0]), flame(6, 19 * f(4), C.amber[2])], 'translate(0 -6)'),
      ...[0, 1, 2].map((i) => { const u = (t * 0.45 + i / 3) % 1; return dot(Math.sin(i * 5 + t * 1.7) * 9 * u, -52 - u * 62, 2.1 * (1 - u), C.amber[1], 1 - u); }),
    ], 'translate(-34 0)'),
  ];
}
