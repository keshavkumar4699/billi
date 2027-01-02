import { SCENES, type Key } from './scenes.ts';

const placed = <P extends { x: number }>(p: P, by: number): P => ({ ...p, x: p.x + by });
/** One look for each of the six drawings with nothing in the bowl. */
const EMPTY = [{}, { nod: 5, py: 1, eye: 1.2, pupil: 1.3 }, { nod: 9, hy: 9, py: 1, tilt: -6 }, { nod: 9, hy: 9, py: 1, tilt: 8, earL: 16, earR: 16 }, { nod: -2, eye: 1.2, pupil: 1.2 }, { nod: -2, tilt: -9, earR: 20 }];

/**
 * Mealtime, S6, with what was really read today. There are as many paper scraps as beats, and the light in her belly is
 * as large as her share of the goal. With nothing read, she looks into an empty bowl, and then at us.
 */
export function mealPath({ beats, share, x }: { beats: number; share: number; x?: number }): Key[] {
  const { path, keys } = SCENES.S6, by = (x ?? keys[0].cat.x) - keys[0].cat.x, full = Math.min(1, Math.max(0, share)), shine = Math.max(...keys.map((k) => k.cat.glow));
  return path.map((k, i): Key => {
    if (!beats) return { ...k, cat: { ...placed(keys[0].cat, by), ...EMPTY[Math.min(i, 5)], glow: 0 }, props: { bowl: placed({ ...k.props.bowl, v: 0 }, by) } };
    const props = Object.fromEntries(Object.entries(k.props).map(([n, p]) => [n, placed(p, by)]));
    if (props.scraps) props.scraps.v = beats / 12;
    props.bowl.v *= 0.3 + 0.7 * full;
    return { ...k, cat: { ...placed(k.cat, by), glow: (k.cat.glow / shine) * 3 * full }, props };
  });
}

/** N2, the reader leaves. On a page there is no window, so only she and her cushion are drawn. */
export const bedPath = (x?: number): Key[] | undefined => (x === undefined ? undefined : SCENES.N2.path.map((k) => {
  const by = x - SCENES.N2.keys[0].cat.x;
  return { ...k, cat: placed(k.cat, by), props: { cushion: placed(k.props.cushion, by) } };
}));
