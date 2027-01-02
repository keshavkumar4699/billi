/**
 * Makes every picture the phone shows outside the app: icons, splash, favicon.
 * They are drawn by the same code as the cat, so a change to her shows up here.
 * Usage: npm run icons
 */
import { Resvg } from '@resvg/resvg-js';
import { writeFileSync } from 'node:fs';
import { dot, fill, group, recolor, type Art } from '../src/cat/draw.ts';
import { LOGO_RATIO, LOGO_VIEW, logoArt } from '../src/cat/logo.ts';
import { HOME } from '../src/cat/pose.ts';
import { drawCat, faceAt, headShapes } from '../src/cat/puppet.ts';
import { C } from '../src/theme.ts';
import { toSvg } from './render.ts';

const SIZE = 1024, MID = SIZE / 2;
const save = (file: string, body: string, width = SIZE, view = `0 0 ${SIZE} ${SIZE}`) => {
  const png = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}">${body}</svg>`, { fitTo: { mode: 'width', value: width } }).render().asPng();
  writeFileSync(new URL(`../assets/${file}`, import.meta.url), png);
  console.log(file, `${width} px, ${Math.round(png.length / 1024)} KB`);
};
const all = (color: string) => fill(`M0 0H${SIZE}V${SIZE}H0Z`, color);

/* The light in her belly, as big as the icon. */
const glow = (k: number): Art => [dot(MID, MID, 560 * k, C.amber[1]), dot(MID, MID, 403 * k, C.amber[2])];

const LOOK = { ...HOME, turn: 0, eye: 1, pupil: 0.8 }, [fx, fy] = faceAt('C2', LOOK, 2);
/** The black cat, with the middle of her face at the given point. */
const cat = (s: number, x: number, y: number) => group(drawCat('C2', LOOK, { stage: 2, wear: [] }), `translate(${x - fx * s} ${y + fy * s}) scale(${s})`);

/* An open book, seen from the reader's side. Its cover runs on past the edges, so a round icon never shows where it ends. */
const top = (y: number) => `M-900 ${y - 10}H-20C120 ${y - 100} 380 ${y - 100} ${MID} ${y + 10}C644 ${y - 100} 904 ${y - 100} 1044 ${y - 10}H1924`;
const left = `M-900 856H-20C130 780 380 780 ${MID} 898V1900H-900Z`, right = `M1924 856H1044C894 780 644 780 ${MID} 898V1900H1924Z`;
const book: Art = [fill(`${top(860)}V1900H-900Z`, C.orange), fill(left, C.white), fill(right, '#F6EBD0')];

const scene: Art = [cat(7.6, MID, 500), ...book];
save('icon.png', toSvg([all(C.amber[0]), ...glow(1), ...scene]));

/* Android crops its icon to a circle, a square or a drop, and moves the layers apart. The middle two thirds always show. */
const SAFE = 0.68, near = (art: Art) => group(art, `translate(${MID * (1 - SAFE)} ${MID * (1 - SAFE)}) scale(${SAFE})`);
save('android-icon-background.png', toSvg([all(C.amber[0]), ...glow(SAFE)]));
save('android-icon-foreground.png', toSvg([near(scene)]));

/** Her head in white, with holes where the colours were. */
const holes = (gap: number): { white: Art; black: Art } => {
  const { head, ears, eyes } = headShapes('C2');
  return {
    white: [fill(head, '#fff'), ...ears.map(([outer]) => fill(outer, '#fff'))],
    black: [...ears.map(([, inner]) => fill(inner, '#000')), ...eyes.map(([x, y, r]) => dot(x, y, r + gap, '#000')), ...eyes.map(([x, y, r]) => dot(x, y, r * 0.46, '#fff'))],
  };
};
const masked = (id: string, art: Art, span = SIZE) => `<mask id="${id}" maskUnits="userSpaceOnUse" x="${-span}" y="${-span}" width="${span * 3}" height="${span * 3}">${toSvg(art)}</mask><rect x="${-span}" y="${-span}" width="${span * 3}" height="${span * 3}" fill="#fff" mask="url(#${id})"/>`;

/* One colour, for Android's themed icons. The phone paints it. Her collar is a gap, as in the one-colour wordmark. */
const face = holes(0), [mx, my] = headShapes('C2').mid, at = `translate(${MID - mx * 7.6} ${500 - my * 7.6}) scale(7.6)`, white = recolor([cat(7.6, MID, 500)], (c) => (c === C.collar ? '#000' : '#fff'));
save('android-icon-monochrome.png', masked('m', [near([
  ...white, group([...face.white, ...face.black], at),
  fill(`${top(820)}V1900H-900Z`, '#000'), fill(left, '#fff'), fill(right, '#fff'), fill(`M${MID - 12} 880H${MID + 12}V1900H${MID - 12}Z`, '#000'),
])]));

/* Notices: a small white head with solid ears, and nothing thin. */
const small = holes(1);
save('notification-icon.png', masked('n', [group([...small.white, ...small.black.slice(2)], 'translate(50 92) scale(1.2)')], 100), 96, '0 0 100 100');

/* The browser tab: her head fills the circle. */
save('favicon.png', toSvg([dot(MID, MID, MID, C.amber[1]), group([cat(11.6, MID, 590)], undefined, { clip: `M${MID} 0A${MID} ${MID} 0 1 1 ${MID - 0.1} 0Z` })]), 96);

/* The opening screen: the wordmark. Android shows it through a circle, so it keeps away from the corners. */
const w = 800, [vx, vy, vw] = LOGO_VIEW.split(' ').map(Number), k = w / vw;
save('splash-icon.png', toSvg([group(logoArt(), `translate(${MID - w / 2 - vx * k} ${MID - (w * LOGO_RATIO) / 2 - vy * k}) scale(${k})`)]));
