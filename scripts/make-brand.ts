/**
 * Makes the logo files and the pictures in docs/BRANDING.md, from the app's own drawings and colours.
 * Usage: npm run brand
 */
import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { CAT_IDS, catLabel } from '../src/cat/cats.ts';
import { group, type Art } from '../src/cat/draw.ts';
import { LOGO_RATIO, LOGO_VIEW, logoArt, logoShapes } from '../src/cat/logo.ts';
import { HOME, type Pose } from '../src/cat/pose.ts';
import { drawCat } from '../src/cat/puppet.ts';
import { C, WORLD } from '../src/theme.ts';
import { toSvg } from './render.ts';

const at = (p: string) => new URL(`../${p}`, import.meta.url), font = (p: string) => fileURLToPath(at(`node_modules/@expo-google-fonts/${p}`));
const FONTS = ['baloo-2/500Medium/Baloo2_500Medium.ttf', 'baloo-2/700Bold/Baloo2_700Bold.ttf', 'literata/400Regular/Literata_400Regular.ttf', 'literata/400Regular_Italic/Literata_400Regular_Italic.ttf'].map(font);
mkdirSync(at('docs/brand/store'), { recursive: true });
const svg = (view: string, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}">${body}</svg>`;
const put = (file: string, data: string | Uint8Array) => { writeFileSync(at(`docs/brand/${file}`), data); console.log(file, `${Math.ceil(data.length / 1024)} KB`); };
/** A picture 800 units wide, printed at twice that. */
const board = (file: string, height: number, body: string, color: string = C.paper) =>
  put(file, new Resvg(svg(`0 0 800 ${height}`, `<rect width="800" height="${height}" fill="${color}"/>${body}`), { fitTo: { mode: 'width', value: 1600 }, font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: 'Baloo 2' } }).render().asPng());

const esc = (s: string) => s.replace(/&/g, '&amp;');
type Ink = { size?: number; weight?: number; color?: string; anchor?: 'start' | 'middle' | 'end'; family?: string; italic?: boolean };
const say = (x: number, y: number, t: string, { size = 15, weight = 500, color = C.ink, anchor = 'start', family = 'Baloo 2', italic }: Ink = {}) =>
  `<text x="${x}" y="${y}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}"${italic ? ' font-style="italic"' : ''}>${esc(t)}</text>`;
const box = (x: number, y: number, w: number, h: number, color: string, r = 18, edge = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"${edge ? ` stroke="${edge}" stroke-width="1.5"` : ''}/>`;
const logo = (x: number, y: number, w: number, art: Art) => { const [vx, vy, vw] = LOGO_VIEW.split(' ').map(Number), k = w / vw; return toSvg([group(art, `translate(${x - vx * k} ${y - vy * k}) scale(${k})`)]); };
const cat = (id: (typeof CAT_IDS)[number], x: number, floor: number, s: number, more: Partial<Pose> = {}, stage = 2) => toSvg([group(drawCat(id, { ...HOME, ...more }, { stage, wear: [] }), `translate(${x} ${floor}) scale(${s})`)]);

/* The wordmark, as files to use anywhere. */
const ONE = (color: string) => { const { solid, holes } = logoShapes(); return `<mask id="m">${toSvg(solid)}${toSvg(holes)}</mask><rect x="0" y="0" width="1640" height="900" fill="${color}" mask="url(#m)"/>`; };
put('logo.svg', svg(LOGO_VIEW, toSvg(logoArt())));
put('logo-on-dark.svg', svg(LOGO_VIEW, toSvg(logoArt({ ink: C.white }))));
put('logo-one-colour.svg', svg(LOGO_VIEW, ONE(C.ink)));

const lh = 200 * LOGO_RATIO;
board('logo.png', 250, [
  box(24, 24, 240, 170, C.paper, 18, '#EADFC4'), box(280, 24, 240, 170, C.night), box(536, 24, 240, 170, C.cream),
  logo(44, 109 - lh / 2, 200, logoArt()), logo(300, 109 - lh / 2, 200, logoArt({ ink: C.white })),
  (() => { const [vx, vy, vw] = LOGO_VIEW.split(' ').map(Number), k = 200 / vw; return `<g transform="translate(${556 - vx * k} ${109 - lh / 2 - vy * k}) scale(${k})">${ONE(C.ink)}</g>`; })(),
  say(144, 222, 'On paper: logo.svg', { anchor: 'middle' }), say(400, 222, 'On dark: logo-on-dark.svg', { anchor: 'middle' }), say(656, 222, 'One colour: logo-one-colour.svg', { anchor: 'middle' }),
].join(''), '#FFFFFF');

/* Colours, each with the job it does. */
const dark = new Set<string>([C.ink, C.slate]);
const swatch = (i: number, color: string, name: string, job: string) => {
  const x = 24 + (i % 5) * 152, y = 24 + Math.floor(i / 5) * 150, on = dark.has(color) ? C.white : C.ink;
  return box(x, y, 144, 136, color, 18, color === C.paper || color === C.white ? '#EADFC4' : '') + say(x + 14, y + 30, name, { weight: 700, size: 17, color: on }) + say(x + 14, y + 52, color, { size: 14, color: on }) + job.split('|').map((l, n) => say(x + 14, y + 100 + n * 18, l, { size: 13, color: on })).join('');
};
board('colours.png', 324, ([
  [C.paper, 'Paper', 'The page, and|most backgrounds'], [C.ink, 'Ink', 'Words, and the|black cat'], [C.mustard, 'Mustard', 'Her light, and the|one thing to press'], [C.cream, 'Cream', 'Warm panels|and posters'], [C.orange, 'Orange', 'Small surprises:|ears, scarf, dots'],
  [C.amber[1], 'Amber', 'The ring of|her light'], [C.amber[2], 'Pale amber', 'The softest part|of her light'], [C.slate, 'Slate', 'Shade, cool|evenings'], [C.pale, 'Mist', 'Rain, the wall|of her room'], [C.leaf, 'Leaf', 'Places she|walks to'],
] as const).map(([c, n, j], i) => swatch(i, c, n, j)).join(''), '#FFFFFF');

/* The belly glow: empty, half full, full. */
const disc = (x: number, r: number, n: number) => [C.amber[0], C.amber[1], C.amber[2]].slice(0, n).map((_, i) => `<circle cx="${x}" cy="150" r="${r - i * r * 0.26}" fill="${[C.amber[2], C.amber[1], C.amber[0]][i]}"/>`).join('');
board('glow.png', 330, [
  ...[[130, 0, 'Before reading'], [310, 1.1, 'Half a goal'], [490, 3, 'The whole goal']].map(([x, glow, t]) => `${cat('C2', x as number, 270, 1.05, { glow: glow as number, eye: glow === 3 ? 0 : 1, joy: glow === 3 ? 1 : 0 })}${say(x as number, 306, t as string, { anchor: 'middle' })}`),
  disc(680, 88, 3), say(680, 306, 'On light: dark centre', { anchor: 'middle' }),
].join(''), C.cream);

/* The six cats. */
board('cats.png', 330, CAT_IDS.map((id, i) => { const x = 66 + i * 126; return `${cat(id, x, 268, 1.02)}${say(x + 2, 304, catLabel(id), { anchor: 'middle', weight: 700, size: 13.5 })}`; }).join(''), C.cream);

/* Two typefaces with two jobs. */
board('type.png', 268, [
  box(24, 24, 368, 220, C.white, 18, '#EADFC4'), box(408, 24, 368, 220, C.white, 18, '#EADFC4'),
  say(48, 62, 'Baloo 2', { size: 15, color: C.slate }), say(48, 112, 'She is full of it', { size: 38, weight: 700 }), say(48, 146, 'Everything the app says: titles, buttons, notes.', { size: 15.5 }),
  box(48, 176, 150, 46, '#C98712', 15), box(48, 173, 150, 46, C.mustard, 15), say(123, 202, 'Read to her', { weight: 700, size: 17, anchor: 'middle' }),
  say(432, 62, 'Literata', { size: 15, color: C.slate }),
  ...['“Would you tell me, please,', 'which way I ought to go', 'from here?”'].map((t, i) => say(432, 102 + i * 32, t, { family: 'Literata', size: 23 })), say(432, 216, 'Words to sit with: the book, her diary, her past.', { size: 15.5 }),
].join(''), '#FFFFFF');

/* Each tab is a place. */
board('places.png', 150, (['reading', 'inventory', 'cat', 'memory', 'profile'] as const).map((w, i) => {
  const x = 24 + i * 152, color = w === 'memory' ? '#B3C78E' : WORLD[w].field, names = { reading: 'Reading', inventory: 'Inventory', cat: 'Cat', memory: 'Memory', profile: 'Profile' };
  return `${box(x, 24, 144, 102, color, 18, w === 'reading' ? '#EADFC4' : '')}${say(x + 14, 54, names[w], { weight: 700, size: 17 })}${say(x + 14, 76, color, { size: 14 })}`;
}).join(''), '#FFFFFF');

/* Google Play also wants a wide banner and a square icon. */
/** Play refuses a banner that can be see-through, so this one is written without an alpha channel. */
function solid({ width, height, pixels }: { width: number; height: number; pixels: Buffer }): Buffer {
  const rows = Buffer.alloc((width * 3 + 1) * height), head = Buffer.alloc(13);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) pixels.copy(rows, y * (width * 3 + 1) + 1 + x * 3, (y * width + x) * 4, (y * width + x) * 4 + 3);
  head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head.set([8, 2, 0, 0, 0], 8);
  const chunk = (type: string, data: Buffer) => { const body = Buffer.concat([Buffer.from(type), data]), size = Buffer.alloc(4), sum = Buffer.alloc(4); size.writeUInt32BE(data.length); sum.writeUInt32BE(crc32(body)); return Buffer.concat([size, body, sum]); };
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
put('store/play-banner.png', solid(new Resvg(svg('0 0 1024 500', [
  `<rect width="1024" height="500" fill="${C.cream}"/>`,
  `<circle cx="786" cy="270" r="322" fill="${C.amber[2]}"/><circle cx="786" cy="270" r="246" fill="${C.amber[1]}"/><circle cx="786" cy="270" r="170" fill="${C.amber[0]}"/>`, cat('C2', 770, 470, 1.66, { glow: 3, eye: 0, joy: 1 }),
  logo(84, 120, 372, logoArt()), say(86, 382, 'Read a little. Feed a cat.', { size: 38, weight: 700 }),
].join('')), { font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: 'Baloo 2' } }).render()));
put('store/play-icon.png', new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><image href="data:image/png;base64,${readFileSync(at('assets/icon.png')).toString('base64')}" width="1024" height="1024"/></svg>`, { fitTo: { mode: 'width', value: 512 } }).render().asPng());
