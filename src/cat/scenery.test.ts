import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { toSvg } from '../../scripts/render';
import { C } from '../theme';
import { flat } from './flat';
import { QUIET, page } from './scenery/page';
import type { SetLook } from './sets';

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
