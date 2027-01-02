import { C } from '../theme.ts';
import { CATS, type CatId } from './cats.ts';
import { card, dot, fill, group, line, move, oval, type Art } from './draw.ts';
import { between, idle } from './player.ts';
import { HOME, type Pose } from './pose.ts';
import { PROP, drawProp } from './props.ts';
import { drawCat } from './puppet.ts';
import { SCENES } from './scenes.ts';

/** Five square openings in a row, in drawing units. */
export const OPENING = { step: 112, size: 100, scale: 0.43 };
const TIMES = SCENES.E6.keys.map((k) => k.t), LENGTH = SCENES.E6.length;

/**
 * E6, the cats waiting in the Shop. What each of them does at the scene's six drawings: the first leans out, the second
 * tilts her head, the third looks away, the fourth lets her glasses slip, the fifth sits up. Then all of them look at us.
 */
const AT_US: Partial<Pose> = { turn: 0, px: 0, py: 0, tilt: 0, earL: -7, earR: -7, eye: 1.15, h: 1.02 };
const DO: Partial<Record<CatId, Partial<Pose>[]>> = {
  C1: [{}, { lean: 13, hx: 7, hy: 16, nod: 3, eye: 1.15 }, { lean: 13, hx: 7, hy: 16, nod: 3 }, { lean: 12, hx: 6, hy: 15, nod: 2, earR: 18 }, { ...AT_US, lean: 9, hx: 5, hy: 10 }, { ...AT_US, lean: 9, hx: 5, hy: 10 }],
  C3: [{}, {}, { tilt: 15 }, { tilt: 15, eye: 0.8 }, AT_US, { ...AT_US, tilt: 5 }],
  C4: [{}, {}, { px: 1, turn: 0.45 }, { px: 1, turn: 0.45, eye: 0.8 }, AT_US, { px: -1, turn: -0.5, tilt: -3 }],
  C5: [{}, {}, {}, { eye: 1.6, nod: 5 }, { ...AT_US, eye: 1.1 }, AT_US],
  C6: [{}, {}, {}, { h: 1.07, nod: -4, earL: -5, earR: -5 }, { ...AT_US, h: 1.06 }, { ...AT_US, h: 1.05 }],
};
const SIT: Pose = { ...HOME, turn: 0 };

/** How one of them sits at a moment of the loop. Any other cat that has ever lived here does as the tuxedo cat does. */
export function waiting(id: CatId, at: number): Pose {
  const moves = DO[id] ?? DO.C6!, keys = [...moves, moves[0]].map((m, i) => ({ ...SCENES.E6.keys[0], t: TIMES[i] ?? LENGTH, cat: { ...SIT, ...m } }));
  return between(keys, at % LENGTH).cat;
}
/** The glint on every tag, strongest while all of them look at us. */
export const glint = (at: number) => { const t = at % LENGTH, [, , , , on, off] = TIMES; return Math.max(0, Math.min(1, (t - on + 0.3) / 0.3, (off - t) / 0.35)); };

/** The wooden shelf itself, without anybody in it. */
export function openings(n = 5, picked = -1): Art {
  const { step, size } = OPENING, half = (n * step) / 2 + 8;
  return [
    fill(`M${-half} 12L${-half} ${-size - 20}L${half} ${-size - 20}L${half} 12Z`, C.wood), fill(`M${-half} 12L${-half} 4L${half} 4L${half} 12Z`, C.woodDark), line(`M${-half} ${-size - 18}L${half} ${-size - 18}`, '#C79A63', 4),
    ...Array.from({ length: n }, (_, i): Art => {
      const x = (i - (n - 1) / 2) * step, on = i === picked;
      return [
        card(x - size / 2 - 5, -size - 7, x + size / 2 + 5, 3, 7, on ? C.amber[0] : C.woodDark), card(x - size / 2, -size - 2, x + size / 2, 0, 4, on ? '#C9D6D6' : '#AEBCBE'),
        fill(`M${x - size / 2} ${-size - 2}L${x + size / 2} ${-size - 2}L${x + size / 2} ${-size + 9}L${x - size / 2} ${-size + 13}Z`, '#7F9094', 0.55), oval(x, -3, 33, 4, C.ink, 0.13),
      ];
    }).flat(),
  ];
}

/** One of them in her opening, with her floor at y = 0. */
export function inOpening(id: CatId, t: number, i: number, still = false): Art {
  const at = still ? TIMES[4] : t, held = waiting(id, at), pose = still ? held : idle(held, t, 0, i * 3), s = OPENING.scale, shine = glint(at), { nx, h } = CATS[id];
  const out = id === 'C1' ? Math.max(0, Math.min(1, pose.lean / 9)) : 0;
  return [
    group(drawCat(id, pose, { stage: 2 }), move(0, 0, 0, s)),
    out > 0.1 ? group([drawProp('paws', { ...PROP, x: 6, y: 0 }, { t, cat: id })], move(0, 1, 0, s), { o: out }) : null,
    shine > 0.02 ? group([dot(0, 0, 8.5, C.amber[2], 0.5), fill('M0 -10L2.2 -2.2L10 0L2.2 2.2L0 10L-2.2 2.2L-10 0L-2.2 -2.2Z', C.amber[1])], move((nx + pose.hx + pose.lean * 0.4 + 3) * s, (-h * pose.h + pose.hy + 12) * s, 0, 0.62), { o: shine }) : null,
  ];
}
