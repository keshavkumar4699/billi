import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { toSvg } from '../../scripts/render';
import type { Genre } from '../books/types';
import { dot, fill, group, line, outline, oval, words, type Art } from './draw';
import { flat } from './flat';
import { GIFT_ART, ITEM_ART } from './items';
import { LANDS, TILE, atNight } from './lands';
import { setArt, type SetLook } from './sets';
import { STICKERS } from './stickers';

const parts = (a: Art): number => a.reduce((n, x) => n + (!x ? 0 : x.k === 'g' ? 1 + parts(x.c) : 1), 0);
/** Where a picture is drawn before it's cut to size. The drawing tool can't take a see-through group that lies outside its sheet. */
type Sheet = { at: [number, number, number, number]; k: number };
const LAND: Sheet = { at: [-320, -700, 2080, 900], k: 0.5 }, SET: Sheet = { at: [-1000, -760, 2000, 1000], k: 0.5 }, SMALL: Sheet = { at: [-240, -240, 480, 480], k: 1 };
function look(art: Art, view: string, { at, k }: Sheet): Uint8Array {
  const [x, y, w, h] = view.split(' ').map((v) => Number(v) * k), l = x - at[0] * k, t = y - at[1] * k, wide = at[2] * k;
  const from = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${at.join(' ')}">${toSvg(art)}</svg>`, { fitTo: { mode: 'width', value: wide }, font: { loadSystemFonts: false }, background: '#8899aa' }).render().pixels, out = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) out.set(from.subarray(((t + j) * wide + l) * 4, ((t + j) * wide + l + w) * 4), j * w * 4);
  return out;
}
/** How much of the picture looks different, out of a thousand points. The rim of a shape may be a shade off. */
function off(a: Art, b: Art, view: string, sheet: Sheet): number {
  const p = look(a, view, sheet), q = look(b, view, sheet); let n = 0;
  for (let i = 0; i < p.length; i += 4) if (Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])) > 40) n++;
  return (n / (p.length / 4)) * 1000;
}
const same = (a: Art, view: string, sheet = SMALL, cut?: string) => expect(off(a, flat(a, cut), view, sheet)).toBeLessThan(0.4);

describe('15.4 A still picture is built from as few parts as possible, so a page opens quickly', () => {
  const genres = Object.keys(LANDS) as Genre[];

  it.each(genres)('the card for %s looks the same with far fewer parts', (g) => {
    const l = LANDS[g], view = '0 -190 470 236', card = [group(l.still(), 'translate(235 40)'), ...[l.far(), l.mid(), l.near()].map((a) => group(a, 'translate(0 0)'))];
    same(card, view, LAND, view); expect(parts(flat(card, view))).toBeLessThan(60);
  });

  it('ten cards on one page take less than a seventh of the parts', () => {
    const all = genres.map((g) => { const l = LANDS[g]; return [group(l.still(), 'translate(235 40)'), ...[l.far(), l.mid(), l.near()].map((a) => group(a))]; });
    expect(all.reduce((n, a) => n + parts(flat(a, '0 -190 470 236')), 0) * 7).toBeLessThan(all.reduce((n, a) => n + parts(a), 0));
  });

  it.each(genres)('the strips that slide past in %s look the same, by day and by night', (g) => {
    for (const l of [LANDS[g], atNight(LANDS[g])]) for (const a of [l.far(), l.mid(), l.near(), l.front()]) if (a.length) same(a, `0 -560 ${TILE + 560} 680`, LAND);
  });

  it.each(['ROOM', 'SHOP', 'SHELTER', 'DOORWAY', 'YARD', 'CANAL'] as const)('%s looks the same', (id) => {
    for (const l of [{ weather: 'clear', night: false }, { weather: 'rain', night: true }, { weather: 'spring', night: false }] as SetLook[]) { const a = setArt(id, l); for (const x of [a.back, a.front]) if (x.length) same(x, '-420 -560 840 700', SET); }
  });

  it('so do the signs and her things', () => {
    for (const a of [...Object.values(STICKERS).map((s) => [...outline(s, '#FFFEF8', 7), ...s]), ...Object.values(ITEM_ART), ...Object.values(GIFT_ART)] as Art[]) { const big = [group(a, 'scale(4)')]; same(big, '-230 -230 460 460', SMALL, '-230 -230 460 460'); }
  });

  it('leaves out what can’t be seen', () => expect(flat([dot(0, 0, 5, '#111111'), dot(90, 0, 5, '#111111')], '-10 -10 20 20')).toHaveLength(1));
  it('joins shapes of one colour, even where they overlap', () => {
    const a: Art = [oval(0, 0, 30, 20, '#7C9A5E'), fill('M0 -30L0 30L40 30L40 -30Z', '#7C9A5E'), group([dot(10, 0, 25, '#7C9A5E')], 'scale(-1 1)'), line('M-60 0L60 0', '#111111', 4), line('M0 -60L0 60', '#111111', 4)];
    expect(flat(a)).toHaveLength(2); same(a, '-80 -80 160 160');
  });
  it('keeps the order in which shapes lie over each other', () => {
    const a: Art = [dot(0, 0, 30, '#F77726'), dot(10, 0, 20, '#FFFEF8'), dot(20, 0, 10, '#F77726')];
    expect(flat(a)).toHaveLength(3); same(a, '-80 -80 160 160');
    // The third lies clear of the white one, so it can join the first.
    expect(flat([a[0], a[1], dot(60, 0, 10, '#F77726')])).toHaveLength(2);
  });
  it('doesn’t let see-through shapes that overlap become one', () => {
    const a: Art = [dot(0, 0, 30, '#111111', 0.3), dot(20, 0, 30, '#111111', 0.3), dot(-70, 0, 9, '#111111', 0.3)];
    expect(flat(a)).toHaveLength(2); same(a, '-80 -80 160 160');
  });
  it('works out every kind of shape and turn', () => {
    const odd = ['M0 0h20v20h-20z', 'M-40 0Q-30 -7 -20 2T0 2T20 2', 'm-50 -50l20 0 0 20zm0 40l10 0 0 10z', 'M0 0A20 12 30 0 1 30 10A20 12 30 1 0 0 0Z', 'M-30 40a10 10 0 0 1 20 0', 'M0 -40C10 -60 30 -60 40 -40c-10 20 -30 20 -40 0Z'];
    const a: Art = [group(odd.map((d, i) => (i % 2 ? line(d, '#8E2F23', 3) : fill(d, '#5A6368'))), 'translate(5 8) rotate(24) scale(1.3)'), group([oval(10, 10, 20, 8, '#F0A61C')], 'rotate(-40) scale(-1 1)'), group([dot(0, 0, 9, '#F7C254')], 'translate(-50 50)', { o: 0.5 }), group([dot(0, 0, 30, '#7C9A5E')], 'translate(50 -50) rotate(10)', { clip: 'M-10 -30L10 -30L10 30L-10 30Z' })];
    same(a, '-100 -100 200 200');
  });
  it('words stay words', () => expect(flat([group([words(0, 0, 9, '30', '#111111')], 'translate(4 5)')])).toEqual([{ k: 'g', t: 'matrix(1 0 0 1 4 5)', c: [words(0, 0, 9, '30', '#111111')] }]));
  it('says so when a drawing uses something it can’t read', () => { expect(() => flat([fill('M0 0S1 1 2 2', '#111111')])).toThrow('No S in drawings'); expect(() => flat([group([dot(0, 0, 1, '#111111')], 'skewX(4)')])).toThrow('No skewX in drawings'); });
});
