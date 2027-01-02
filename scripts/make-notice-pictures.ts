/**
 * Makes the pictures on the phone's notices: each cat at each age, waiting beside your book with a paw on the cover.
 * It is the fifth drawing of scene N1, close up, so it still reads at the size of a thumbnail.
 * Usage: npm run notices
 */
import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { CAT_IDS } from '../src/cat/cats.ts';
import { compose, sample } from '../src/cat/player.ts';
import { SCENES } from '../src/cat/scenes.ts';
import { toSvg } from './render.ts';

const SIZE = 360, out = new URL('../assets/notices/', import.meta.url), { keys } = SCENES.N1;
/** How near we stand. A kitten is small, so we kneel. */
const NEAR = [200, 236, 262];
mkdirSync(out, { recursive: true });
let kb = 0;
for (const cat of CAT_IDS) for (const stage of [0, 1, 2]) {
  const { frame } = sample(SCENES.N1, keys[4].t), side = NEAR[stage], { art } = compose({ ...frame, cam: { x: 0, y: 0, s: 1 } }, { cat, stage, wear: [] }, 0, 'N1');
  const view = `${12 - side / 2} ${16 - side} ${side} ${side}`, [x, y] = view.split(' ');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}"><rect x="${x}" y="${y}" width="${side}" height="${side}" fill="#A9BCC4"/><rect x="${x}" y="-14" width="${side}" height="60" fill="#B98A5E"/>${toSvg(art)}</svg>`;
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: SIZE } }).render().asPng();
  writeFileSync(new URL(`${cat.toLowerCase()}-${stage}.png`, out), png);
  kb += png.length / 1024;
}
console.log(`18 pictures, ${Math.round(kb)} KB`);
