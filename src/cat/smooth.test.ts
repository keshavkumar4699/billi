import { describe, expect, it } from 'vitest';
import { Director, homeFrame } from './director';
import { sample, type Frame } from './player';
import { widthOf } from './pose';
import { SCENES, SCENE_IDS } from './scenes';

const STEP = 1 / 12;
/** Every drawing of a little play, 12 a second. */
const film = (d: Director, to: number, acts: [number, () => void][] = []) => {
  const out: { t: number; f: Frame; id: string | null }[] = [], todo = [...acts];
  for (let t = 0; t <= to + 1e-9; t += STEP) { while (todo.length && todo[0][0] <= t + 1e-9) todo.shift()![1](); const f = d.frame(t); out.push({ t, f, id: d.scene }); }
  return out;
};

describe('15.8 She moves from drawing to drawing without a jump', () => {
  it('never turns her thin as a stick', () => {
    for (const id of SCENE_IDS) {
      const d = new Director(homeFrame(), false), around = () => { return Math.max(...SCENES[id].path.map((k) => widthOf(k.cat))); };
      const shots = film(d, SCENES[id].length + 1.5, [[STEP, () => d.play(id)]]), low = Math.min(...SCENES[id].keys.map((k) => widthOf(k.cat)), 1);
      for (const { t, f } of shots) { expect(widthOf(f.cat), `${id} at ${t.toFixed(2)}`).toBeGreaterThan(low * 0.97); expect(widthOf(f.cat), `${id} at ${t.toFixed(2)}`).toBeLessThan(Math.max(1, around()) * 1.03); }
    }
  });
  it('closes every loop on the drawing it started with', () => {
    const loops = SCENE_IDS.map((id) => SCENES[id]).filter((s) => s.then === 'loop');
    expect(loops.length).toBeGreaterThan(15);
    for (const s of loops) expect(sample(s, s.length - 1e-6).frame.cat.x, s.id).toBeCloseTo(s.keys[0].cat.x, 1);
  });
});
