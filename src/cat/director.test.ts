import { describe, expect, it } from 'vitest';
import { Director, homeFrame, rankOf } from './director';
import { sample } from './player';
import { SCENES, SCENE_IDS } from './scenes';

const run = (d: Director, from: number, to: number) => { for (let t = from; t <= to; t += 1 / 12) d.frame(t); };

describe('who wins', () => {
  it('follows the order in the animation direction', () => {
    const order = (['H1', 'S5', 'D2', 'W5', 'M3', 'M0'] as const).map(rankOf);
    expect(order).toEqual([...order].sort((a, b) => b - a));
  });

  it('lets touch interrupt a mood, and a mood never interrupt touch', () => {
    const d = new Director(homeFrame());
    d.frame(0);
    expect(d.play('M3')).toBe(true);
    run(d, 0, 0.5);
    expect(d.play('H1')).toBe(true);
    d.frame(0.6);
    expect(d.play('M4')).toBe(false);
    expect(d.scene).toBe('H1');
  });

  it('goes home after a touch and does not resume the mood', () => {
    const d = new Director(homeFrame(), false);
    d.frame(0); d.play('M3'); run(d, 0, 0.5); d.play('H1'); run(d, 0.5, 2.5);
    expect(d.scene).toBeNull();
  });

  it('keeps an app event waiting behind another and then plays it', () => {
    const d = new Director(homeFrame(), false);
    d.frame(0);
    d.play('D5', { hold: 0.5 });
    run(d, 0, 0.5);
    expect(d.play('G7', { hold: 0.5 })).toBe(false);
    run(d, 0.5, 3);
    expect(d.scene).toBe('G7');
  });

  it('starts a mood 0.3 seconds late, and only the newest one', () => {
    const d = new Director(homeFrame(), false);
    d.frame(0);
    d.play('M3', { delay: 0.3 });
    d.play('M4', { delay: 0.3 });
    d.frame(0.2);
    expect(d.scene).toBeNull();
    d.frame(0.35);
    expect(d.scene).toBe('M4');
  });

  it('returns to the base scene when something else ends', () => {
    const d = new Director(homeFrame());
    d.frame(0); d.setBase('S2'); run(d, 0, 1); d.play('H1'); run(d, 1, 3);
    expect(d.scene).toBe('S2');
  });
});

describe('the 89 scenes', () => {
  it('are all there, in order and within their length', () => {
    // X scenes are extra: her toys.
    expect(SCENE_IDS.filter((id) => id[0] !== 'X')).toHaveLength(89);
    for (const id of SCENE_IDS) {
      const s = SCENES[id];
      s.keys.forEach((k, i) => i && expect(k.t, id).toBeGreaterThan(s.keys[i - 1].t));
      expect(s.keys.at(-1)!.t, id).toBeLessThanOrEqual(s.length);
    }
  });

  it('only ever produce real numbers', () => {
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
