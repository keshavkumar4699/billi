import { describe, expect, it } from 'vitest';
import { Director, homeFrame } from './director';
import { sample } from './player';
import { SCENES, SCENE_IDS } from './scenes';

const run = (d: Director, from: number, to: number) => { for (let t = from; t <= to; t += 1 / 12) d.frame(t); };

describe('15.5 An app event waits behind another', () => {
  it('and then plays', () => {
    const d = new Director(homeFrame(), false);
    d.frame(0);
    d.play('D5', { hold: 0.5 });
    run(d, 0, 0.5);
    expect(d.play('G7', { hold: 0.5 })).toBe(false);
    run(d, 0.5, 3);
    expect(d.scene).toBe('G7');
  });
});

describe('15.6 After a touch she goes back to how she was', () => {
  it('hungry, if she was hungry', () => {
    const d = new Director(homeFrame());
    d.frame(0); d.setBase('S2'); run(d, 0, 1); d.play('H1'); run(d, 1, 3);
    expect(d.scene).toBe('S2');
  });
});

describe('16.1 Every scene can be drawn from start to end', () => {
  it('its six drawings come in order, within its length', () => {
    for (const id of SCENE_IDS) {
      const s = SCENES[id];
      // Her own toys and naps, which the document doesn’t list, may have more.
      if (id[0] !== 'X') expect(s.keys, id).toHaveLength(6);
      s.keys.forEach((k, i) => i && expect(k.t, id).toBeGreaterThan(s.keys[i - 1].t));
      expect(s.keys.at(-1)!.t, id).toBeLessThanOrEqual(s.length);
    }
  });

  it('only ever with real numbers', () => {
    for (const id of SCENE_IDS) {
      for (let t = 0; t < SCENES[id].length + 3; t += 0.21) {
        const { frame } = sample(SCENES[id], t);
        for (const v of [...Object.values(frame.cat), ...Object.values(frame.cam), ...Object.values(frame.props).flatMap((p) => Object.values(p))]) {
          if (typeof v === 'number') expect(Number.isFinite(v), `${id} at ${t}`).toBe(true);
        }
      }
    }
  });
});
