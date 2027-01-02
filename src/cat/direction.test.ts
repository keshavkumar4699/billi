import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Art, Node } from './draw';
import { Director, homeFrame, rankOf, touched } from './director';
import { mealPath, bedPath } from './meal';
import { compose, idle, sample, type Frame } from './player';
import { HOME, type Pose } from './pose';
import { PROP, drawProp } from './props';
import { SCENES, SCENE_IDS, type SceneId } from './scenes';
import { LAB } from './cats';
import { OPENING, glint, inOpening, openings, waiting } from './shelf';

/** The table of the document's animation direction, one line for each scene. */
type Line = { name: string; seconds: number; loop: boolean; set: string; sound: string; vibration: string; next: string; times: number[] };
const DOC: Record<string, Line> = JSON.parse(readFileSync(new URL('./samples/direction.json', import.meta.url), 'utf8'));
const IDS = Object.keys(DOC) as SceneId[], STEP = 1 / 12;

/** The document's words for sounds and vibrations, and the cues that answer them. */
const SOUND: Record<string, string[]> = {
  'soft rain': ['rain'], 'rain, quieter': ['rainSoft'], 'bowl on stone': ['clink'], 'wind, paper rustle': ['wind', 'rustle'], 'paper rustle': ['rustle'], 'soft chime': ['chime'], 'small metal clink': ['clink'], 'low purr': ['purr'],
  'soft paw steps': ['steps'], 'cloth rustle': ['cloth'], 'page turn': ['page'], 'low whimper': ['whimper'], 'quiet whimper, rustle': ['rustle', 'whimper'], 'tiny sneeze': ['sneeze'], 'quiet mew': ['mew'], 'soft bell, fading': ['bell'], 'soft bell': ['bell'],
  'happy trill, then purr': ['trill', 'purr'], 'happy trill, purr': ['trill', 'purr'], 'happy trill': ['trill'], 'crunch and lap': ['crunch'], 'half a chime': ['note'], 'rustle, light tinkle': ['rustle', 'tinkle'], 'faint wind': ['wind'], 'one soft note': ['note'], rustle: ['cloth'],
  'light rain, small splash': ['rainSoft', 'splash'], 'rain, low whimper': ['rain', 'whimper'], 'soft chime, then purr': ['chime', 'purr'], 'paw steps, water drops': ['steps', 'splash'], 'faint insects': ['insects'], 'soft snow steps': ['snow', 'snow'], 'quick snow steps, chirp': ['snow', 'snow', 'chirp'],
  'light chirps, purr': ['chirp', 'purr'], 'two curious chirps': ['chirp', 'chirp'], 'quick paw steps, chirps': ['steps', 'chirp'], purr: ['purr'], 'two soft purrs': ['purrSoft', 'purrSoft'], 'paper rustle, very quiet': ['rustleSoft'], 'faint, echoing hum': ['hum'], 'gentle mew': ['mew'], 'light tinkle': ['tinkle'],
  'soft meow, then a chirp and trill for a tickle': ['meow', 'chirp', 'trill'], '': [],
};
const TOUCH: Record<string, string[]> = {
  'slow pulse': ['purr'], 'three short taps, once': ['mew'], 'gentle double tap': ['double'], 'one light tap': ['tap'], 'one slow, warm pulse': ['warm'], 'two soft taps': ['double'], 'one firm tap at frame 5': ['firm'], 'one long, low pulse': ['long'], 'three rising taps': ['rise'],
  'one light tap, then a quick pattern': ['tap', 'tickle'], 'slow, low pulse, strongest at frame 3': ['low', 'low', 'deep', 'low', 'low'], '': [],
};

/** Plays a director and returns every drawing, 12 a second. `acts` happen just before the drawing at their time. */
const film = (d: Director, to: number, acts: [number, () => void][] = [], from = 0) => {
  const out: { t: number; f: Frame; id: SceneId | null }[] = [], todo = [...acts];
  for (let t = from; t <= to + 1e-9; t += STEP) { while (todo.length && todo[0][0] <= t + 1e-9) todo.shift()![1](); const f = d.frame(t); out.push({ t, f, id: d.scene }); }
  return out;
};
const quiet = (x = 0) => new Director(homeFrame(x), false);
const nodes = (art: Art): NonNullable<Node>[] => art.flatMap((n) => (n ? [n, ...(n.k === 'g' ? nodes(n.c) : [])] : []));

describe('16.1 89 scenes of six drawings each', () => {
  it('are the scenes of the document, 534 drawings in all', () => {
    expect(IDS).toHaveLength(89);
    expect(SCENE_IDS.filter((id) => id[0] !== 'X').sort()).toEqual([...IDS].sort());
    expect(IDS.reduce((n, id) => n + SCENES[id].keys.length, 0)).toBe(534);
  });
  it('are grouped as the document groups them', () => {
    const count = (letters: string) => IDS.filter((id) => letters.includes(id[0])).length;
    expect([count('O'), count('TM'), count('G'), count('SD'), count('W'), count('PK'), count('NEH')]).toEqual([10, 15, 12, 13, 13, 8, 18]);
  });
});

describe('16.2 Every scene has the document’s length, place, timing, sound and touch', () => {
  /** Where the app differs on purpose. */
  const PLACE: Partial<Record<SceneId, string>> = { T1: 'PAGE', H1: 'PAGE', H2: 'PAGE', N6: 'PLAIN' };
  it.each(IDS)('%s', (id) => {
    const doc = DOC[id], s = SCENES[id], set = /\b(PAGE|ROOM|SHOP|SHELTER|DOORWAY|YARD)\b/.exec(doc.set)?.[1];
    expect(s.length, 'seconds').toBe(doc.seconds);
    expect(s.keys.map((k) => k.t), 'the six moments').toEqual(doc.times);
    expect(s.set, 'place').toBe(PLACE[id] ?? set ?? (id[0] === 'O' ? 'CANAL' : 'PAGE'));
    expect(s.sound.map(([, name]) => name), 'sound').toEqual(SOUND[doc.sound]);
    expect(s.buzz.map(([, name]) => name), 'vibration').toEqual(TOUCH[doc.vibration]);
    for (const [at] of [...s.sound, ...s.buzz]) expect(at, 'a cue inside the scene').toBeLessThan(s.length);
    // O1 and O10 go on by holding their last drawings. M0 is her idle life, mixed by chance.
    if (doc.loop && !['O1', 'O10', 'M0'].includes(id)) expect(s.then, 'a loop').toBe('loop');
    if (!doc.loop) expect(s.then).not.toBe('loop');
  });
  it('and the vibration falls on the drawing it belongs to', () => {
    expect(SCENES.N5.buzz[0][0]).toBe(SCENES.N5.keys[4].t);
    expect(SCENES.H2.buzz.map(([at]) => at)).toEqual(SCENES.H2.keys.slice(0, 5).map((k) => k.t));
  });
});

describe('15.1 She answers a tap on the very next drawing', () => {
  const ears = (f: Frame) => f.cat.earR;
  it('wherever she is and whatever she does', () => {
    for (const id of ['M3', 'S1', 'S2', 'W5', 'D2', 'X1', null] as const) {
      const d = quiet();
      film(d, 1, id ? [[0, () => void d.play(id, { asked: true })]] : []);
      const before = d.frame(1.05);
      d.tap();
      expect(Math.abs(ears(d.frame(1.05 + STEP)) - ears(before)), String(id)).toBeGreaterThan(8);
      expect(d.scene).toBe('H1');
    }
  });
});

describe('15.2 One tap is a look, more taps tip her over', () => {
  const end = SCENES.H1.keys.map((k) => k.t);
  it('plays drawings 1 and 2 for one tap and goes home', () => {
    const d = quiet(), shots = film(d, 1.5, [[STEP, () => d.tap()]]);
    expect(Math.max(...shots.filter((s) => s.id === 'H1').map((s) => s.t)) - STEP).toBeLessThanOrEqual(end[2] + 0.01);
    expect(shots.every((s) => s.f.cat.body === 'sit')).toBe(true);
    expect(shots.at(-1)!.id).toBeNull();
  });
  it('carries on to her back for more taps, and every extra one rolls her again', () => {
    const taps = (n: number) => { const d = quiet(); return film(d, 4, Array.from({ length: n }, (_, i): [number, () => void] => [STEP + i * 0.16, () => d.tap()])); };
    const back = (shots: ReturnType<typeof film>) => shots.filter((s, i) => s.f.cat.body === 'back' && shots[i - 1]?.f.cat.body !== 'back').length;
    expect(taps(2).some((s) => s.f.cat.body === 'back')).toBe(true);
    expect(back(taps(2))).toBe(1);
    expect(back(taps(4))).toBeGreaterThan(1);
  });
  it('never turns her further with every tap', () => {
    const d = quiet(); d.feel = 'poorly';
    const shots = film(d, 2, Array.from({ length: 6 }, (_, i): [number, () => void] => [STEP + i * 0.2, () => d.tap()]));
    expect(Math.max(...shots.map((s) => s.f.cat.earR))).toBeLessThan(HOME.earR + 46);
  });
  it('makes a poorly cat look up, and lets a sleeping one sleep', () => {
    for (const feel of ['poorly', 'asleep'] as const) {
      const d = quiet(); d.feel = feel; d.setBase(feel === 'asleep' ? 'M8' : 'S3');
      const shots = film(d, 4, [[2, () => d.tap()], [2.2, () => d.tap()], [2.4, () => d.tap()]]).filter((s) => s.id === 'H1');
      expect(shots.length).toBeGreaterThan(3);
      expect(shots.every((s) => s.f.cat.body !== 'back')).toBe(true);
      if (feel === 'asleep') expect(Math.max(...shots.map((s) => s.f.cat.eye))).toBeLessThan(0.35);
    }
  });
  it('purrs for as long as a finger rests on her, with one, two, three, two, one rings', () => {
    const d = quiet(), shots = film(d, 9, [[STEP, () => d.hold()], [7, () => d.lift()]]);
    expect(shots.filter((s) => s.id === 'H2').length).toBeGreaterThan(80);
    expect(shots.at(-1)!.id).toBeNull();
    const glow = SCENES.H2.keys.map((k) => k.cat.glow), most = Math.max(...glow);
    expect(glow.indexOf(most)).toBe(2);
    expect(glow[1]).toBeGreaterThan(glow[0]); expect(glow[3]).toBe(glow[1]); expect(glow[4]).toBe(glow[0]);
  });
  it('happens where she sits, with her things around her', () => {
    const here = homeFrame(120, { book: { ...PROP, x: 60, z: 1 } });
    for (const k of touched('H1', here)) { expect(Math.abs(k.cat.x - 120)).toBeLessThan(40); expect(k.props.book).toBeDefined(); }
  });
});

describe('15.3 She is never frozen', () => {
  it('breathes, blinks and flicks an ear while she waits', () => {
    const shots = Array.from({ length: 12 * 30 }, (_, i) => idle(HOME, i / 12, 1));
    for (let i = 12; i < shots.length; i += 12) expect(shots.slice(i - 12, i).some((p) => Math.abs(p.h - shots[i].h) > 1e-4)).toBe(true);
    expect(shots.some((p) => p.eye === 0)).toBe(true);
    expect(shots.some((p) => p.earL > HOME.earL + 10 || p.earR > HOME.earR + 10)).toBe(true);
  });
  it('mixes 4 body moves, 4 head moves and 3 tail moves into 48', () => {
    // The direction counts 4 × 4 × 3.
    const seen = new Set<string>(), near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
    for (let t = 0; t < 12000; t += 0.9) {
      const p = idle(HOME, t, 1), breath = Math.sin((t / 3.6) * Math.PI * 2), h = HOME.h * (1 + breath * 0.011);
      const body = p.lean > HOME.lean + 0.5 ? 'shift' : p.lean < HOME.lean - 0.5 ? 'lean' : p.h < h - 0.008 ? 'settle' : near(p.lean, HOME.lean) && near(p.h, h) ? 'breathe' : '';
      const head = Math.abs(p.tilt - HOME.tilt) > 1 ? 'tilt' : HOME.nod - p.nod > 0.6 ? 'up' : Math.abs(p.turn - HOME.turn) > 0.07 ? 'aside' : near(p.tilt, HOME.tilt) && near(p.nod, HOME.nod) && near(p.turn, HOME.turn) ? 'level' : '';
      const tail = Math.abs(p.t1 - HOME.t1) > 1 ? 'sweep' : p.t3 - HOME.t3 > 1 ? 'flick' : near(p.t1, HOME.t1) && near(p.t3, HOME.t3) ? 'rest' : '';
      if (body && head && tail) seen.add(`${body} ${head} ${tail}`);
    }
    expect(seen.size).toBe(4 * 4 * 3);
  });
});

describe('15.4 What hangs from her follows two drawings late', () => {
  it('swings her tag back when she starts to move', () => {
    const d = quiet(), shots = film(d, 1.2, [[STEP, () => void d.play('T5')]]), from = shots.find((s, i) => i && Math.abs(s.f.cat.x - shots[i - 1].f.cat.x) > 4)!;
    expect(Math.max(...shots.filter((s) => s.t >= from.t && s.t < from.t + 4 * STEP).map((s) => Math.abs(s.f.cat.tag)))).toBeGreaterThan(4);
  });
});

describe('15.5 Who wins when two things happen', () => {
  const order: SceneId[][] = [['H1', 'H2'], ['O1', 'S4', 'S8', 'S5', 'E3', 'E2', 'K1', 'K2'], ['N8', 'G7', 'D2', 'E5', 'N9'], ['W5', 'W8', 'S2', 'S3'], ['M1', 'M5', 'G1', 'G9'], ['M0', 'S1']];
  it('touch, then her big moments, app events, weather and hunger, moods, and her quiet life last', () => {
    const ranks = order.map((row) => row.map(rankOf));
    for (const row of ranks) expect(new Set(row).size).toBe(1);
    expect(ranks.map((r) => r[0])).toEqual([6, 5, 4, 3, 2, 1]);
  });
  it('a higher one interrupts a lower one, and never the other way round', () => {
    for (let a = 0; a < order.length; a++) for (let b = 0; b < order.length; b++) {
      if (a === b) continue;
      const d = quiet(); d.frame(0); d.play(order[b][0]); d.frame(0.1);
      expect(d.play(order[a][0]), `${order[a][0]} over ${order[b][0]}`).toBe(a < b);
      expect(d.scene).toBe(a < b ? order[a][0] : order[b][0]);
    }
  });
  it('hunger and weather keep moods away even while she only waits', () => {
    for (const base of ['S2', 'S3', 'W5', 'W10'] as const) {
      const d = quiet(); d.setBase(base); film(d, 1);
      expect(d.play('M3'), base).toBe(false);
      d.play('M3', { delay: 0.3 }); film(d, 2, [], 1);
      expect(d.scene).toBe(base);
      expect(d.play('D5')).toBe(true);
    }
  });
});

describe('15.6 An interrupted scene doesn’t resume', () => {
  it('goes home after a touch, and carries on', () => {
    const d = quiet();
    film(d, 3, [[0, () => void d.play('M3')], [0.5, () => d.tap()]]);
    expect(d.scene).toBeNull();
  });
});

describe('15.7 Moods wait for the reader', () => {
  it('start 0.3 seconds late, and only the newest one plays', () => {
    const d = quiet();
    d.frame(0); d.play('M3', { delay: 0.3 }); d.play('M4', { delay: 0.3 });
    d.frame(0.29); expect(d.scene).toBeNull();
    d.frame(0.3); expect(d.scene).toBe('M4');
  });
});

describe('15.8 Scenes blend in over 0.2 seconds and out over 0.3', () => {
  const far = (a: Pose, b: Pose) => Math.abs(a.lean - b.lean) + Math.abs(a.tilt - b.tilt) + Math.abs(a.h - b.h) * 40 + Math.abs(a.turn - b.turn) * 20;
  it('coming in', () => {
    const d = quiet(); d.frame(0); d.play('M7');
    const target = SCENES.M7.keys[0].cat;
    expect(far(d.frame(0.02).cat, HOME)).toBeLessThan(far(target, HOME) * 0.2 + 0.6);
    expect(far(d.frame(0.2).cat, sample(SCENES.M7, 0.2).frame.cat)).toBeLessThan(0.6);
  });
  it('going home', () => {
    const d = quiet(); d.frame(0); d.play('M3', { hold: 0 }); film(d, 2.5);
    d.rest();
    const start = d.frame(2.55).cat; void start;
    expect(far(d.frame(2.5 + 0.34).cat, idle(HOME, 2.84, 1))).toBeLessThan(0.8);
  });
});

describe('15.9 A mood holds its last two drawings as a slow loop', () => {
  it('until the mood changes', () => {
    for (const id of ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8'] as const) expect(SCENES[id].then, id).toBe('hold');
    const d = quiet(); d.frame(0); d.play('M1');
    film(d, 20); expect(d.scene).toBe('M1');
    d.play('M7'); d.frame(20.2); expect(d.scene).toBe('M7');
  });
});

describe('15.10 Cut paper: flat shapes, no outlines and no shading', () => {
  it('has no gradients, and her light is three flat amber shapes', () => {
    const glowing = nodes(compose({ ...sample(SCENES.H2, 1.2).frame }, { cat: 'C2', stage: 2, wear: [] }, 0).art);
    for (const n of glowing) if ('f' in n && n.f) expect(n.f).toMatch(/^#[\da-f]{3,8}$|^none$/i);
    const without = nodes(compose({ ...sample(SCENES.H2, 1.2).frame, cat: { ...sample(SCENES.H2, 1.2).frame.cat, glow: 0 } }, { cat: 'C2', stage: 2, wear: [] }, 0).art);
    expect(glowing.length - without.length).toBeGreaterThanOrEqual(3);
  });
  it('shows the reader’s hand as one flat slate shape', () => {
    for (const [name, v] of [['hand', 0], ['hand', 1], ['hand', 2], ['finger', 1]] as const) {
      const colours = new Set(nodes([drawProp(name, { ...PROP, v }, { t: 0, cat: 'C2' })]).flatMap((n) => ('f' in n && n.f && n.f !== 'none' ? [n.f] : []).concat('s' in n && n.s ? [n.s as string] : [])));
      expect([...colours], `${name} ${v}`).toEqual(['#5A6368']);
    }
  });
  it('and the sitter’s too, in a mustard sleeve', () => {
    for (const v of [0, 1]) { const [skin, ...sleeve] = nodes([drawProp('sitter', { ...PROP, v }, { t: 0, cat: 'C2' })]).flatMap((n) => ('f' in n && n.f && n.f !== 'none' ? [n.f] : [])); expect(skin).toBe('#5A6368'); expect(sleeve[0]).toBe('#F0A61C'); expect(sleeve).not.toContain('#5A6368'); }
  });
});

describe('15.11 With reduced motion she holds the fifth drawing', () => {
  it('and nothing moves', () => {
    for (const id of ['M3', 'D2', 'W5', 'E4'] as const) {
      const d = quiet(); d.still = true; d.frame(0); d.play(id);
      const a = d.frame(0.1).cat, b = d.frame(1).cat;
      expect(a, id).toEqual(SCENES[id].keys[4].cat); expect(b).toEqual(a);
    }
  });
});

describe('15.12 Sound and vibration play only with their drawing', () => {
  const heard = (id: SceneId, to: number, acts: (d: Director) => [number, () => void][] = () => []) => { const d = quiet(), log: string[] = []; let now = 0; d.onCue = (kind, name) => log.push(`${kind} ${name} ${now.toFixed(1)}`); const todo = acts(d); d.frame(0); d.play(id, { asked: true }); for (now = 0; now <= to; now += STEP) { while (todo.length && todo[0][0] <= now) todo.shift()![1](); d.frame(now); } return log; };
  it('at their moment in the scene, once', () => {
    expect(heard('D3', 8)).toEqual(['sound rustle 0.2', 'sound tinkle 2.5', 'buzz double 2.5']);
    expect(heard('S2', 11).filter((x) => x.includes('mew'))).toHaveLength(2);
  });
  it('a purr goes round with its drawing, and stops with it', () => {
    const log = heard('H2', 9, (d) => [[6.5, () => d.lift()]]);
    expect(log.filter((x) => x.startsWith('sound purr'))).toHaveLength(3);
    expect(log.at(-1)).toMatch(/^hush purr 6\.[56]/);
  });
  it('a scene that is interrupted takes its sound with it', () => {
    const log = heard('E1', 4, (d) => [[2.5, () => d.tap()]]);
    expect(log.find((x) => x.startsWith('hush chime'))).toBeDefined();
  });
});

describe('16.4 Mealtime shows what was really read', () => {
  const scraps = (path: ReturnType<typeof mealPath>) => path[0].props.scraps?.v ?? 0;
  it('has as many paper scraps as beats, and a light as large as her share of the goal', () => {
    for (const beats of [1, 5, 9, 12]) expect(Math.round(scraps(mealPath({ beats, share: beats / 20 })) * 12)).toBe(beats);
    const glow = (share: number) => Math.max(...mealPath({ beats: 9, share }).map((k) => k.cat.glow));
    expect(glow(0.5)).toBeCloseTo(glow(1) / 2);
  });
  it('with nothing read, she looks into an empty bowl and then at us, with no light', () => {
    const path = mealPath({ beats: 0, share: 0 });
    for (const k of path) { expect(k.cat.glow).toBe(0); expect(k.props.scraps).toBeUndefined(); expect(k.props.bowl.v).toBe(0); }
    expect(path[2].cat.nod).toBeGreaterThan(5); expect(path[4].cat.nod).toBeLessThan(0);
  });
  it('happens where she sits', () => { expect(mealPath({ beats: 3, share: 0.2, x: 96 })[0].cat.x).toBe(96); });
});

describe('16.5 Leaving the app shows her going to bed', () => {
  it('in a second and a half, and every drawing is a good last picture', () => {
    expect(SCENES.N2.length).toBe(1.5);
    for (const k of bedPath(20)!) { expect(Object.keys(k.props)).toEqual(['cushion']); expect(k.cat.o).toBe(1); }
    expect(SCENES.N2.keys[5].cat.body).toBe('curl'); expect(SCENES.N2.keys[5].cat.eye).toBeLessThan(0.1);
  });
});

describe('16.6 Five cats, five tempos, five tags', () => {
  it('wait in five square openings in a row', () => {
    expect(LAB).toEqual(['C1', 'C3', 'C4', 'C5', 'C6']);
    expect(OPENING.step).toBeGreaterThan(OPENING.size);
    expect(nodes(openings(5)).length).toBeGreaterThan(20);
  });
  it('each do their own thing at their own moment, then all look at us with a glint on every tag', () => {
    const at = DOC.E6.times;
    expect(waiting('C1', at[1]).lean).toBeGreaterThan(8);
    expect(waiting('C3', at[2]).tilt).toBeGreaterThan(10);
    expect(waiting('C4', at[2]).px).toBeGreaterThan(0.5);
    expect(waiting('C6', at[3]).h).toBeGreaterThan(1.05);
    for (const id of LAB) { expect(Math.abs(waiting(id, at[4]).turn)).toBeLessThan(0.02); expect(waiting(id, at[4]).earL).toBeLessThan(0); }
    expect(glint(at[4])).toBe(1); expect(glint(at[1])).toBe(0);
    expect(waiting('C4', at[5]).px).toBeLessThan(-0.5);
    for (const [i, id] of LAB.entries()) expect(inOpening(id, at[4], i).filter(Boolean).length).toBeGreaterThanOrEqual(2);
  });
});
