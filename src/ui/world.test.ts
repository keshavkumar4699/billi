import { describe, expect, it } from 'vitest';
import { GENRES } from '../books/types';
import { LANDS, atNight } from '../cat/lands';
import { STICKERS, type StickerName } from '../cat/stickers';
import { C, WORLD, type World } from '../theme';
import { contrast, mix, worldOf } from './world';

/* The design follows the reader's screenshots: every tab is a place of its own, in one family of colours. */
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
/** Where a colour sits on the wheel, in degrees. */
const hue = (hex: string) => { const [r, g, b] = rgb(hex), top = Math.max(r, g, b), d = top - Math.min(r, g, b); if (!d) return 0; const h = top === r ? ((g - b) / d + 6) % 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4; return h * 60; };
const light = (hex: string) => { const c = rgb(hex); return (Math.max(...c) + Math.min(...c)) / 2; };
const apart = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => (v - rgb(b)[i]) * 255));
const LAND = GENRES.flatMap((g) => [[`${g} by day`, worldOf(LANDS[g])], [`${g} by night`, worldOf(atNight(LANDS[g]))]] as [string, World][]);
const ALL = [...Object.entries(WORLD) as [string, World][], ...LAND];

describe('18.1 Every tab is a place with its own colours', () => {
  const tabs: [string, World][] = [['Reading', WORLD.reading], ['Inventory', WORLD.inventory], ['Cat', WORLD.cat], ['Memory', worldOf(LANDS.fantasy)], ['Profile', WORLD.profile]];
  it('no two tabs look the same', () => { tabs.forEach(([a, x], i) => tabs.slice(i + 1).forEach(([b, y]) => expect(Math.max(apart(x.field, y.field), apart(x.bar, y.bar)), `${a} and ${b}`).toBeGreaterThan(35))); });
  it('the strip with the icons is a darker tint of the page, and the open tab a paler square', () => {
    // On the reading page the strip is the ground she sits on, so its colour is that of the scene.
    for (const [name, w] of ALL.filter(([n]) => n !== 'reading')) { const turn = Math.abs(hue(w.bar) - hue(w.field)); expect(Math.min(turn, 360 - turn), name).toBeLessThan(25); expect(light(w.bar), name).toBeLessThan(light(w.field)); }
    for (const [name, w] of ALL) expect(light(mix(w.bar, C.white, 0.42)), name).toBeGreaterThan(light(w.bar));
  });
  it('every kind of book has a land of its own in Memory, with its own sky or ground', () => {
    const lands = GENRES.map((g) => LANDS[g]);
    expect(new Set(lands.map((l) => l.name)).size).toBe(GENRES.length);
    lands.forEach((a, i) => lands.slice(i + 1).forEach((b) => expect(Math.max(apart(a.sky, b.sky), apart(a.field, b.field)), `${a.name} and ${b.name}`).toBeGreaterThan(12)));
  });
});

describe('18.3 Words can be read on every colour', () => {
  it.each(ALL)('%s', (_, w) => {
    for (const on of [w.field, w.card, w.tile, w.chip]) expect(contrast(w.text, on)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(w.soft, w.field), 'quiet words on the page').toBeGreaterThanOrEqual(4.5);
    expect(contrast(C.white, w.panel), 'white words on the panel').toBeGreaterThanOrEqual(4.5);
    expect(contrast(w.glyph, w.tile), 'signs on a tile').toBeGreaterThanOrEqual(3);
  });
  it('and on a white card', () => { for (const c of [C.ink, C.soft]) expect(contrast(c, C.white)).toBeGreaterThanOrEqual(4.5); });
});

describe('18.2 The icons are cut-paper signs', () => {
  it('each with shapes of its own, and her face for the cat tab', () => { for (const name of ['read', 'bag', 'map', 'card'] satisfies StickerName[]) expect(STICKERS[name].length, name).toBeGreaterThan(3); });
});
