import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { toSvg } from '../../scripts/render';
import { readFileSync } from 'node:fs';
import { C, WORLD } from '../theme';
import { CATS, type CatId } from './cats';
import { Director, homeFrame } from './director';
import type { Art, Node } from './draw';
import { flat } from './flat';
import { ITEM_ART } from './items';
import { compose, sample } from './player';
import { PROP, PROPS, drawProp } from './props';
import { standingHeight } from './puppet';
import { QUIET, page } from './scenery/page';
import { SCENES, SCENE_IDS, type SceneId } from './scenes';
import { place, setArt, type SetLook } from './sets';

const WEATHERS = ['clear', 'rain', 'summer', 'winter', 'spring'] as const, LOOKS: SetLook[] = WEATHERS.flatMap((weather) => [false, true].map((night) => ({ weather, night })));
const light = (r: number, g: number, b: number) => [r, g, b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
const INK = light(0x1f, 0x1d, 0x17), contrast = (l: number) => (Math.max(l, INK) + 0.05) / (Math.min(l, INK) + 0.05);
/** The darkest spot of a drawing in a part of it, with a sheet of paper over it if asked. */
function darkest(art: Parameters<typeof flat>[0], [x, y, w, h]: number[], veil = 0): number {
  const view = `${x} ${y} ${w} ${h}`, px = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}">${toSvg(flat(art, view))}</svg>`, { fitTo: { mode: 'width', value: w / 2 } }).render().pixels;
  let low = 1;
  for (let i = 0; i < px.length; i += 4) low = Math.min(low, light(...([0, 1, 2].map((k) => px[i + k] * (1 - veil) + [0xfd, 0xfb, 0xef][k] * veil) as [number, number, number])));
  return low;
}

describe('the corner behind a page of reading', () => {
  it.each(LOOKS)('leaves the wall plain where words can come, in $weather weather, night: $night', (look) => {
    expect(contrast(darkest(page(look), [-700, -1400, 1400, 1400 - QUIET - 2]))).toBeGreaterThan(12);
  });
  it.each(LOOKS)('stays readable under the longest texts, in $weather weather, night: $night', (look) => {
    expect(contrast(darkest(page(look), [-280, -QUIET - 20, 560, QUIET + 60], 0.7))).toBeGreaterThan(7);
  });
  it('is drawn in the paper colour behind the words', () => expect(JSON.stringify(page(LOOKS[0]).slice(0, 1))).toContain(C.paper));
});

/* ------------------------------------------------------------- her places */

const SETS = ['ROOM', 'DOORWAY', 'YARD', 'CANAL', 'SHOP', 'SHELTER', 'SHELF', 'PAGE'] as const, DAY: SetLook = { weather: 'clear', night: false }, NIGHT: SetLook = { weather: 'clear', night: true }, IDS = Object.keys(CATS) as CatId[];
const every = (art: Art): Node[] => art.flatMap((n) => (!n ? [] : n.k === 'g' ? [n, ...every(n.c)] : [n]));
const size = (art: Art) => every(art).reduce((n, x) => n + ('d' in x ? x.d.length : 40), 0);
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** The colours of a part of a picture: x and y from its lower left corner, as her places are measured. */
function look(art: Art, [x, y, w, h]: number[], back = '') {
  const view = `${x} ${-y - h} ${w} ${h}`, { pixels } = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}">${back && `<rect x="${x}" y="${-y - h}" width="${w}" height="${h}" fill="${back}"/>`}${toSvg(flat(art, view))}</svg>`, { fitTo: { mode: 'width', value: Math.round(w / 2) } }).render(), n = pixels.length / 4, px = Array.from({ length: n }, (_, i) => [pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2], pixels[i * 4 + 3]]);
  return {
    /** How much of it has one of these colours, or one close to it. */
    share: (of: string[], near = 34) => px.filter((p) => of.some((c) => Math.hypot(...rgb(c).map((v, i) => v - p[i])) < near)).length / n,
    mean: [0, 1, 2].map((k) => px.reduce((a, p) => a + p[k], 0) / n), solid: px.every((p) => p[3] === 255),
  };
}
const far = (a: number[], c: string) => Math.hypot(...rgb(c).map((v, i) => v - a[i]));
const WOOD = ['#C08850', '#8A5A2E', '#A8743F', '#DDB07A', '#B9793A', '#D9A05C', C.wood, C.woodDark], GREEN = ['#5C7E4A', '#7C9A5E', '#9DB87A', '#4E6E40', '#8FB06E', '#B4CB92'];

describe('her places are vector drawings', () => {
  it.each(SETS)('%s is made of flat shapes in plain colours, in every weather, by day and by night', (set) => {
    for (const l of LOOKS) { const { back, front } = setArt(set, l); for (const n of every([...back, ...front])) { expect(['p', 'c', 'e', 'g']).toContain(n.k); for (const c of ['f' in n && n.f, 's' in n && n.s]) if (c) expect(c).toMatch(/^#[0-9A-Fa-f]{6}$/); } }
  });
  it.each(SETS)('%s has so much detail, and is still light enough for a phone', (set) => {
    for (const l of LOOKS) { const { back, front } = setArt(set, l), all = [...back, ...front], n = every(all).length; expect(n).toBeGreaterThan(60); expect(n).toBeLessThan(480); expect(size(all)).toBeGreaterThan(80_000); expect(size(all)).toBeLessThan(400_000); }
  });
  it.each(SETS)('%s is the same picture every time, and is drawn only once', (set) => { expect(setArt(set, DAY)).toEqual(setArt(set, DAY)); expect(place(set, DAY)).toBe(place(set, { ...DAY })); });
  it.each(SETS)('%s reaches both edges of a tablet held sideways, without a gap', (set) => { for (const l of [DAY, NIGHT, { weather: 'winter', night: false } as SetLook]) { const { back, front } = setArt(set, l); expect(look([...back, ...front], [-700, -200, 1400, 900]).solid).toBe(true); } });
});

describe('11 Her places hold what the document says', () => {
  const at = (set: (typeof SETS)[number], part: number[], l = DAY) => { const { back, front } = setArt(set, l); return look([...back, ...front], part); };
  it('ROOM: a pale slate wall, a warm brown floor and a round mustard and slate rug', () => {
    expect(far(at('ROOM', [-60, 330, 120, 90]).mean, C.pale)).toBeLessThan(24); expect(far(at('ROOM', [-240, -160, 480, 90]).mean, WORLD.cat.field)).toBeLessThan(24);
    const rug = at('ROOM', [-180, -32, 380, 40]); expect(rug.share([C.mustard])).toBeGreaterThan(0.12); expect(rug.share([C.slate])).toBeGreaterThan(0.12);
  });
  it('ROOM: a window on the left and a low wooden shelf on the right', () => {
    const glass = [-246, 148, 108, 150]; expect(at('ROOM', glass).share(['#C3D8DC', '#DCE6E4', '#E7EBDD', '#B5D0D8', '#CFE0DF'], 30)).toBeGreaterThan(0.25); expect(at('ROOM', glass, NIGHT).mean.every((v) => v < 110)).toBe(true);
    expect(at('ROOM', [134, 16, 186, 92]).share(WOOD)).toBeGreaterThan(0.25); expect(at('ROOM', [134, 130, 186, 30]).share(WOOD)).toBeLessThan(0.25);
  });
  it('DOORWAY: the same wall and floor, and the door in the middle', () => { expect(far(at('DOORWAY', [-120, 330, 120, 60]).mean, C.pale)).toBeLessThan(24); expect(far(at('DOORWAY', [-240, -160, 480, 90]).mean, WORLD.cat.field)).toBeLessThan(24); expect(at('DOORWAY', [44, 40, 96, 230]).share([C.cream, '#FDF0D2', '#FFF6DC', '#F8E6BE'], 44)).toBeGreaterThan(0.6); });
  it('YARD: one plant with a single large leaf on the left, and on the right the front door with a lit mustard window', () => {
    expect(at('YARD', [-150, 196, 90, 34]).share(GREEN, 44)).toBeGreaterThan(0.6); const door = at('YARD', [184, 30, 100, 220]); expect(door.share([C.orange, '#E2651A', '#DB5F14'])).toBeGreaterThan(0.5); expect(door.share([C.mustard, '#F7C254', '#FBDD9B', C.amber[0], C.amber[1]])).toBeGreaterThan(0.08);
  });
  it('SHOP: wooden shelves with a hat, a ribbon, a scarf, a parasol and a toy mouse, on pale slate', () => {
    const all = JSON.stringify(setArt('SHOP', DAY).back); for (const i of ['hat', 'ribbon', 'scarf', 'parasol', 'mouse'] as const) expect(all).toContain(JSON.stringify(ITEM_ART[i]));
    expect(far(at('SHOP', [-60, 120, 120, 50]).mean, C.pale)).toBeLessThan(30); expect(at('SHOP', [-240, 204, 480, 11]).share(WOOD)).toBeGreaterThan(0.6);
  });
  it('SHELTER: a plain slate-blue wall, and nothing of hers', () => { const wall = at('SHELTER', [-60, 160, 300, 60]).mean; expect(wall[2]).toBeGreaterThan(wall[0]); expect(far(wall, '#9FB0B7')).toBeLessThan(16); expect(at('SHELTER', [-280, -60, 560, 500]).share([C.mustard, C.orange])).toBeLessThan(0.002); });
  it('the floors run on into the page below them', () => { expect(far(at('ROOM', [-260, -200, 520, 20]).mean, WORLD.cat.field)).toBeLessThan(14); expect(far(at('SHELF', [-260, -200, 520, 20]).mean, WORLD.inventory.field)).toBeLessThan(18); expect(far(at('SHOP', [-260, -200, 520, 20]).mean, WORLD.shop.field)).toBeLessThan(14); });
});

/* -------------------------------------------------------------- her things */

describe('her things', () => {
  it.each(Object.keys(PROPS))('%s can be drawn for every cat, by day and by night, at every turn of its dials', (name) => {
    for (const cat of IDS) for (const night of [false, true]) for (const v of [0, 0.5, 1, 2]) for (const w of [0, 1]) {
      const n = drawProp(name, { ...PROP, v, w }, { t: 1.3, cat, night, label: '30', tall: 229 });
      if (n) { expect(every(flat([n])).length).toBeLessThan(90); expect(JSON.stringify(n)).not.toMatch(/NaN|undefined|Infinity/); }
    }
  });
  it('the big ones are drawn once, so a moving picture has nothing to do over again', () => { for (const name of ['cushion', 'basketFront', 'carrier', 'blanketFlat', 'drift', 'puddle', 'collar', 'hat']) { const draw = () => PROPS[name]({ ...PROP, v: 0 }, { t: 0, cat: 'C2' }); expect(draw()[3]).toBe(draw()[3]); } });
});

/* ----------------------------------------------------- scenes of the evening */

describe('11 Scenes that the document sets in the evening bring it with them', () => {
  const doc: Record<string, { set: string }> = JSON.parse(readFileSync(new URL('./samples/direction.json', import.meta.url), 'utf8'));
  const hourAt = (id: SceneId, t: number) => { const d = new Director(homeFrame()); d.frame(0); d.play(id); for (let s = 0; s <= t; s += 1 / 12) d.frame(s); return d.hour; };
  const late = Object.entries(doc).filter(([, s]) => /^ROOM.*(evening|dusk|night)/.test(s.set)).map(([id]) => id as SceneId);
  it('these are the ones', () => expect(late.sort()).toEqual(['D4', 'N10', 'P6', 'S8']));
  it.each(late)('%s is dark from its first picture on', (id) => expect(hourAt(id, 0.2)).toBe(/night/.test(doc[id].set) ? 'night' : 'dusk'));
  it('N2: the room goes dark when it dims, before the moon is in the window', () => { expect(hourAt('N2', 0.3)).toBeUndefined(); expect(hourAt('N2', 1.1)).toBe('night'); });
  it('K1: and so it does before she sleeps in the basket', () => { expect(hourAt('K1', 2)).toBeUndefined(); expect(hourAt('K1', 3.5)).toBe('night'); });
  it('all others play in the light of the day', () => { for (const id of SCENE_IDS) if (!late.includes(id) && id !== 'N2' && id !== 'K1') expect(SCENES[id].light, id).toBeUndefined(); });
  it('and when one is over, it is day again', () => { const d = new Director(homeFrame()); d.frame(0); d.play('K1', { hold: 0.2 }); for (let t = 0; t < 12; t += 1 / 12) d.frame(t); expect(d.scene).not.toBe('K1'); expect(d.hour).toBeUndefined(); });
});

describe('11 What the big things do in their scenes', () => {
  const shot = (id: SceneId, t: number, cat: CatId = 'C2', stage = 2) => compose(sample(SCENES[id], t).frame, { cat, stage, wear: [] }, t, id, { ground: true }).art;
  it('E4: three short pencil marks, all below the ears of a grown cat, and a new one exactly level with hers', () => {
    for (const cat of IDS) for (const stage of [0, 1, 2]) {
      const tall = standingHeight(cat, stage), lines = (t: number) => every(shot('E4', t, cat, stage)).flatMap((n) => (n.k === 'p' && n.s === '#6B5A40' ? [n.d] : [])).join('').match(/M-9 -[\d.]+/g) ?? [], made = (t: number) => every(shot('E4', t, cat, stage)).some((n) => n.k === 'p' && n.d === `M-11 ${-tall}L7 ${-tall}`);
      expect(lines(0)).toHaveLength(3); expect(lines(0).every((m) => Number(m.slice(4)) < tall)).toBe(true); expect(made(0.5)).toBe(false); expect(made(2.2)).toBe(true);
    }
  });
  it('S8: a long mustard bar of light lies across the floor, and the tiny light in the frame comes last', () => {
    const light = (t: number) => every(shot('S8', t)).filter((n) => n.k === 'c' && n.x === 44 && n.y === -266).length; expect(JSON.stringify(shot('S8', 0.5))).toContain('#EFAF3A'); expect(light(5)).toBe(0); expect(light(6.5)).toBe(0); expect(light(7.9)).toBeGreaterThan(0);
  });
  it('W9: while she is in the snow, only what has come out of it is drawn', () => { const cut = (t: number) => every(shot('W9', t)).some((n) => n.k === 'g' && !!n.clip?.startsWith('M-900 -1600')); expect(cut(0.2)).toBe(false); expect(cut(1.7)).toBe(true); });
  it('E3: the carrier stands open, and inside it is completely dark', () => { const all = JSON.stringify(shot('E3', 0.1)); expect(all).toContain('#12110E'); expect(look(shot('E3', 0.1), [-50, 40, 100, 60], C.pale).share(['#12110E'], 12)).toBeGreaterThan(0.95); });
  it('S4: the bar of light comes last, when the collar hangs still', () => { const lit = (t: number) => JSON.stringify(shot('S4', t)).includes('#FFF6DC'); expect(lit(2)).toBe(false); expect(lit(4.3)).toBe(true); });
});
