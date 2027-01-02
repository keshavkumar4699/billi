import { Resvg } from '@resvg/resvg-js';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { toSvg } from '../../scripts/render';
import { CATS, CAT_IDS, type CatId } from './cats';
import { HOME } from './pose';
import { drawCat } from './puppet';

/*
 * The six-cat artwork, read off it point by point: one letter for the colour of every third unit, a dot for paper and a
 * wave where her collar goes, because the artwork's cats don't wear one. The cats in the app have to match it.
 */
const ART = Object.fromEntries(readFileSync(new URL('./artwork.txt', import.meta.url), 'utf8').trim().split('# ').filter(Boolean).map((b) => { const [id, ...rows] = b.trim().split('\n'); return [id, rows]; })) as Record<CatId, string[]>;
const COLOR: Record<string, string> = { c: '#F9E1B5', w: '#F8EACE', m: '#F0A61C', d: '#E39A1C', t: '#E9A968', o: '#F77726', r: '#F2602C', e: '#EA501B', b: '#5B2D17', s: '#5A6368', g: '#767572', i: '#64605A', p: '#D9D5CC', k: '#1F1D17' };
const STEP = 3, LEFT = -72, TOP = -237, W = 180, H = 250;

/** How different two colours look (CIE Lab). 10 is a near match, 35 is orange against mustard. */
const lab = ([r, g, b]: number[]) => {
  const l = [r, g, b].map((v) => (v /= 255) > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92);
  const f = (v: number) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  const x = f((l[0] * 0.4124 + l[1] * 0.3576 + l[2] * 0.1805) / 0.9505), y = f(l[0] * 0.2126 + l[1] * 0.7152 + l[2] * 0.0722), z = f((l[0] * 0.0193 + l[1] * 0.1192 + l[2] * 0.9505) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const far = (a: number[], b: number[]) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

function compare(id: CatId) {
  // The black cat's and the tuxedo cat's tails are new: the document asks for them, and the artwork hides them.
  const art = drawCat(id, { ...HOME, tw: id === 'C2' || id === 'C6' ? 0 : 1 }, { stage: 2 });
  const png = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-W / 2} ${-H + 8} ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect x="-90" y="-250" width="180" height="270" fill="#00FF00"/>${toSvg(art)}</svg>`).render(), px = png.pixels;
  const at = (x: number, y: number) => { const i = (Math.round((y + H - 8) * 2) * png.width + Math.round((x + W / 2) * 2)) * 4; return [px[i], px[i + 1], px[i + 2]]; };
  let same = 0, either = 0, color = 0, both = 0;
  ART[id].forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '~') return;
    const x = LEFT + i * STEP, y = TOP + j * STEP, c = at(x, y), mine = !(c[1] > 200 && c[0] < 90 && c[2] < 90), theirs = ch !== '.';
    if (mine || theirs) either++;
    if (!mine || !theirs) return;
    same++; both++;
    // A point on the edge of a marking can fall either side, so the nearest neighbours count too.
    if ([[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].some(([dx, dy]) => far(at(x + dx, y + dy), hex(COLOR[ch])) < 24)) color++;
  }));
  return { shape: same / either, color: color / both };
}

describe('1.3 The six cats look like the artwork', () => {
  it.each(CAT_IDS)('%s has the same outline and the same colours in the same places', (id) => {
    const m = compare(id);
    expect(m.shape, `outline of ${id}`).toBeGreaterThan(0.95);
    expect(m.color, `colours of ${id}`).toBeGreaterThan(0.95);
  });

  it('has one drawing per cat, all about the same height', () => {
    expect(Object.keys(ART)).toEqual(CAT_IDS);
    for (const id of CAT_IDS) expect(CATS[id].h).toBeGreaterThan(150);
  });
});
