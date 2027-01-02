/**
 * Makes the logo files and the pictures in docs/BRANDING.md, from the app's own drawings, colours and letters.
 * Usage: npm run brand
 */
import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { CAT_IDS, catLabel, type CatId } from '../src/cat/cats.ts';
import { fill, group, move, outline, paw, type Art } from '../src/cat/draw.ts';
import { LANDS } from '../src/cat/lands.ts';
import { LOGO_RATIO, LOGO_VIEW, logoArt, logoShapes } from '../src/cat/logo.ts';
import { compose, sample } from '../src/cat/player.ts';
import { HOME, type Pose } from '../src/cat/pose.ts';
import { drawProp, PROP, type PropState } from '../src/cat/props.ts';
import { drawCat } from '../src/cat/puppet.ts';
import { SCENES, type SceneId } from '../src/cat/scenes.ts';
import { setArt, setSky, type Weather } from '../src/cat/sets.ts';
import { STICKERS, type StickerName } from '../src/cat/stickers.ts';
import { walking } from '../src/cat/walk.ts';
import { C } from '../src/theme.ts';
import { toSvg } from './render.ts';

const at = (p: string) => new URL(`../${p}`, import.meta.url);
const FONTS = ['FrauncesSoft_700Bold', 'Rubik_500Medium', 'Rubik_600SemiBold', 'Rubik_700Bold', 'Literata_400Regular', 'Literata_400Regular_Italic'].map((f) => fileURLToPath(at(`assets/fonts/${f}.ttf`)));
mkdirSync(at('docs/brand/store'), { recursive: true });
mkdirSync(at('docs/brand/posts'), { recursive: true });
const svg = (view: string, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}">${body}</svg>`;
const put = (file: string, data: string | Uint8Array) => { writeFileSync(at(`docs/brand/${file}`), data); console.log(file, `${Math.ceil(data.length / 1024)} KB`); };
const print = (view: string, body: string, width: number) => new Resvg(svg(view, body), { fitTo: { mode: 'width', value: width }, font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: 'Rubik' } }).render();
/** A picture 800 units wide, printed at twice that. */
const board = (file: string, height: number, body: string, color: string = C.white) => put(file, print(`0 0 800 ${height}`, `<rect width="800" height="${height}" fill="${color}"/>${body}`, 1600).asPng());

type Ink = { size?: number; weight?: number; color?: string; anchor?: 'start' | 'middle' | 'end'; family?: 'Rubik' | 'Fraunces' | 'Literata'; italic?: boolean };
const say = (x: number, y: number, t: string, { size = 15, family = 'Rubik', weight = family === 'Fraunces' ? 700 : family === 'Literata' ? 400 : 500, color = C.ink, anchor = 'start', italic }: Ink = {}) =>
  `<text x="${x}" y="${y}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}"${italic ? ' font-style="italic"' : ''}>${t.replace(/&/g, '&amp;')}</text>`;
const lines = (x: number, y: number, step: number, text: string[], ink: Ink) => text.map((t, i) => say(x, y + i * step, t, ink)).join('');
const box = (x: number, y: number, w: number, h: number, color: string, r = 20, edge = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"${edge ? ` stroke="${edge}" stroke-width="1.5"` : ''}/>`;
/** A card as the app has them: a sheet of paper with a darker edge under it. */
const sheet = (x: number, y: number, w: number, h: number, color: string = C.white, edge = '#E3D8BC', r = 20) => box(x, y + 5, w, h, edge, r) + box(x, y, w, h, color, r, color === C.white || color === C.paper ? '#EFE6D0' : '');
const part = (art: Art, x: number, y: number, s: number, rot = 0) => toSvg([group(art, move(x, y, rot, s))]);
const logo = (x: number, y: number, w: number, art: Art) => { const [vx, vy, vw] = LOGO_VIEW.split(' ').map(Number), k = w / vw; return toSvg([group(art, `translate(${x - vx * k} ${y - vy * k}) scale(${k})`)]); };
const cat = (id: CatId, x: number, floor: number, s: number, more: Partial<Pose> = {}) => part(drawCat(id, { ...HOME, ...more }, { stage: 2, wear: [] }), x, floor, s);
const sign = (name: StickerName, x: number, y: number, size: number, tilt = 0) => part([...outline(STICKERS[name], C.white, 7), ...STICKERS[name]], x, y, size / 114, tilt);
const prop = (name: string, more: Partial<PropState>, x: number, y: number, s: number) => part([drawProp(name, { ...PROP, ...more }, { t: 0, cat: 'C2', tall: 200 })], x, y, s);
/** A line cut by hand, with colour under it. */
const cut = (y: number, w: number, down: number, color: string, h = 22) => fill(`M0 ${y + h * 0.5}${[0.34, 0.6, 0.42, 0.28, 0.56, 0.4, 0.62, 0.36, 0.5].map((v, i) => `L${((i + 1) * w) / 9} ${y + h * v}`).join('')}V${down}H0Z`, color);
/** The sheet of paper the app lays over its scenes. */
const grain = (w: number, h: number, size = 220) => `<defs><pattern id="grain" width="${size}" height="${size}" patternUnits="userSpaceOnUse"><image href="data:image/png;base64,${readFileSync(at('assets/paper/grain.png')).toString('base64')}" width="${size}" height="${size}"/></pattern></defs><rect width="${w}" height="${h}" fill="url(#grain)"/>`;
const FULL: Partial<Pose> = { edge: 1, eye: 0, joy: 1, turn: 0 };

/* ------------------------------------------------------------ the wordmark */

const ONE = (color: string) => { const { solid, holes } = logoShapes(); return `<mask id="m">${toSvg(solid)}${toSvg(holes)}</mask><rect x="0" y="0" width="1640" height="900" fill="${color}" mask="url(#m)"/>`; };
put('logo.svg', svg(LOGO_VIEW, toSvg(logoArt())));
put('logo-on-dark.svg', svg(LOGO_VIEW, toSvg(logoArt({ ink: C.white }))));
put('logo-one-colour.svg', svg(LOGO_VIEW, ONE(C.ink)));

const lh = 196 * LOGO_RATIO;
board('logo.png', 250, [
  sheet(24, 24, 240, 168, C.paper), sheet(280, 24, 240, 168, C.night, C.nightDeep), sheet(536, 24, 240, 168, C.mustard, '#C98712'),
  logo(46, 108 - lh / 2, 196, logoArt()), logo(302, 108 - lh / 2, 196, logoArt({ ink: C.white })),
  (() => { const [vx, vy, vw] = LOGO_VIEW.split(' ').map(Number), k = 196 / vw; return `<g transform="translate(${558 - vx * k} ${108 - lh / 2 - vy * k}) scale(${k})">${ONE(C.ink)}</g>`; })(),
  say(144, 226, 'On paper: logo.svg', { anchor: 'middle', size: 14 }), say(400, 226, 'On dark: logo-on-dark.svg', { anchor: 'middle', size: 14 }), say(656, 226, 'One colour: logo-one-colour.svg', { anchor: 'middle', size: 14 }),
].join(''));

/* ------------------------------------------------- colours, each with its job */

const pale = new Set<string>([C.ink, C.slate, C.collar]);
board('colours.png', 322, ([
  [C.paper, 'Paper', 'The page|you read'], [C.ink, 'Ink', 'Words, and the|black cat'], [C.mustard, 'Mustard', 'Her light, and|what to press'], [C.cream, 'Cream', 'Warm panels|and posters'], [C.orange, 'Orange', 'Small surprises:|ears, curtains'], [C.collar, 'Collar red', 'Her collar,|and ribbons'],
  [C.amber[1], 'Amber', 'The ring of|her light'], [C.amber[2], 'Pale amber', 'The softest part|of her light'], [C.slate, 'Slate', 'Shade, and|cool evenings'], [C.pale, 'Mist', 'Rain, and the|walls of her room'], [C.leaf, 'Leaf', 'Places she|walks to'], [C.brass, 'Brass', 'The tag on|her collar'],
] as const).map(([color, name, job], i) => {
  const x = 24 + (i % 6) * 127, y = 22 + Math.floor(i / 6) * 146, on = pale.has(color) ? C.white : C.ink;
  return sheet(x, y, 117, 126, color, color === C.paper ? '#E3D8BC' : '#00000022', 16) + say(x + 12, y + 28, name, { family: 'Fraunces', size: 17, color: on }) + say(x + 12, y + 48, color, { size: 12.5, color: on }) + lines(x + 12, y + 96, 15, job.split('|'), { size: 11.5, color: on });
}).join(''));

/* --------------------------------------------- her light: it rises, then shines */

board('glow.png', 350, [
  ...([[84, {}, 'Before reading'], [222, { fill: 0.27 }, 'A few beats in'], [360, { fill: 0.5 }, 'Half a goal'], [543, FULL, 'The whole goal']] as [number, Partial<Pose>, string][]).map(([x, p, t], i) =>
    `${i === 3 ? `<circle cx="${x}" cy="184" r="104" fill="none" stroke="${C.amber[1]}" stroke-width="5"/>` : ''}${cat('C2', x, 284, 1.02, { ...p, turn: 0.1 })}${say(x, 320, t, { anchor: 'middle', weight: 600 })}`),
  ...[[C.amber[2], 62], [C.amber[1], 46], [C.amber[0], 29]].map(([f, r]) => `<circle cx="724" cy="196" r="${r}" fill="${f}"/>`), say(724, 320, 'By itself', { anchor: 'middle', weight: 600 }),
].join(''), C.cream);

/* -------------------------------------------------------------- the six cats */

board('cats.png', 330, CAT_IDS.map((id, i) => { const x = 66 + i * 131; return `${cat(id, x, 272, 1.02)}${say(x + 2, 308, catLabel(id), { anchor: 'middle', weight: 600, size: 12.5 })}`; }).join(''), C.cream);

/* ----------------------------------------------------- three typefaces, three jobs */

board('type.png', 268, [
  ...[24, 280, 536].map((x) => sheet(x, 20, 240, 222)),
  say(44, 54, 'Fraunces', { size: 13, color: C.soft }), lines(44, 104, 42, ['Miso', 'is full'], { family: 'Fraunces', size: 42 }), lines(44, 200, 19, ['Titles, big numbers', 'and nothing longer'], { size: 14 }),
  say(300, 54, 'Rubik', { size: 13, color: C.soft }), box(300, 77, 150, 48, '#C98712', 15), box(300, 72, 150, 48, C.mustard, 15), say(375, 102, 'Read to Miso', { weight: 700, size: 17, anchor: 'middle' }), say(300, 154, '12 of 20 beats today', { weight: 600, size: 15 }), lines(300, 200, 19, ['Buttons, labels and', 'what the app says'], { size: 14 }),
  say(556, 54, 'Literata', { size: 13, color: C.soft }), lines(556, 90, 31, ['‘Curiouser and', 'curiouser!’', 'cried Alice'], { family: 'Literata', size: 22 }), lines(556, 200, 19, ['The author’s words,', 'and hers'], { size: 14 }),
].join(''));

/* ------------------------------------------------------------ made of paper */

const SIGNS: [StickerName, number][] = [['read', -5], ['bag', 4], ['map', -3], ['card', 4], ['heart', -6], ['mark', 3], ['bowl', -4], ['ball', 5], ['gift', -3], ['shop', 4]];
const print1 = (x: number, y: number, rot: number, f: string) => paw(x, y, 0.62, f, rot);
board('paper.png', 372, [
  ...SIGNS.map(([name, tilt], i) => sign(name, 62 + i * 75.2, 84, 62, tilt)), say(400, 148, 'Signs are cut out with a white edge, and never hang quite straight', { anchor: 'middle', weight: 600, size: 14 }),
  toSvg([cut(178, 800, 372, '#B3C78E', 26)]),
  prop('book', { v: 0.9 }, 104, 282, 0.86), toSvg(Array.from({ length: 11 }, (_, i) => print1(182 + i * 23, 270 + (i % 2 ? 7 : -7), 90, '#6F8A4C'))), sign('bowl', 474, 266, 62, 3),
  say(284, 332, 'A trail of paws leads from the book to her bowl', { anchor: 'middle', weight: 600, size: 14 }),
  `<g transform="rotate(-2.4 664 262)">${box(576, 232, 176, 58, '#A9741A', 5)}${box(576, 229, 176, 58, C.amber[1], 5)}<rect x="582" y="235" width="164" height="46" rx="3" fill="none" stroke="#B77A12" stroke-width="1.8" stroke-dasharray="6 5"/>${say(664, 268, 'Miso', { family: 'Fraunces', size: 29, anchor: 'middle' })}</g>`,
  say(664, 332, 'Names are sewn on', { anchor: 'middle', weight: 600, size: 14 }),
].join(''), '#F2BA5E');

/* --------------------------------------------------- the store's banner and icon */

/** A land behind her, as in Memory. `unit` is how many points one of its units takes. */
function land(genre: keyof typeof LANDS, w: number, h: number, floor: number, unit: number, { from = 320, sun = [0, 0] as [number, number] } = {}) {
  const l = LANDS[genre], put2 = (a: Art) => group(a, `translate(${w / 2} ${h - floor}) scale(${unit}) translate(${-from} 0)`);
  return { back: `<rect width="${w}" height="${h}" fill="${l.sky}"/>${toSvg([group(l.still(), `translate(${w / 2 + sun[0]} ${h - floor + sun[1]}) scale(${unit})`), put2(l.far()), put2(l.mid()), put2(l.near())])}`, front: toSvg([put2(l.front())]) };
}
/** Play refuses a banner that can be see-through, so this one is written without an alpha channel. */
function solid({ width, height, pixels }: { width: number; height: number; pixels: Buffer }): Buffer {
  const rows = Buffer.alloc((width * 3 + 1) * height), head = Buffer.alloc(13);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) pixels.copy(rows, y * (width * 3 + 1) + 1 + x * 3, (y * width + x) * 4, (y * width + x) * 4 + 3);
  head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head.set([8, 2, 0, 0, 0], 8);
  const chunk = (type: string, data: Buffer) => { const body = Buffer.concat([Buffer.from(type), data]), size = Buffer.alloc(4), sum = Buffer.alloc(4); size.writeUInt32BE(data.length); sum.writeUInt32BE(crc32(body)); return Buffer.concat([size, body, sum]); };
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const meadow = land('poetry', 1024, 500, 62, 0.92, { from: 716, sun: [92, 0] });
put('store/play-banner.png', solid(print('0 0 1024 500', [
  meadow.back, `<circle cx="808" cy="258" r="186" fill="none" stroke="${C.amber[1]}" stroke-width="8"/>`, prop('book', { v: 0.9 }, 640, 462, 1.66), cat('C2', 808, 456, 1.72, FULL), meadow.front, grain(1024, 500),
  logo(66, 62, 372, logoArt()), say(68, 318, 'Read a little. Feed a cat.', { family: 'Fraunces', size: 35 }),
].join(''), 1024)));
put('store/play-icon.png', new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><image href="data:image/png;base64,${readFileSync(at('assets/icon.png')).toString('base64')}" width="1024" height="1024"/></svg>`, { fitTo: { mode: 'width', value: 512 } }).render().asPng());

/* ------------------------------------------------------ three posts to start from */

const PW = 1080, PH = 1350;
/** One moment of a scene, in its own place, filling the lower part of a post. */
function moment(id: SceneId, t: number, floor: number, unit: number, x: number, weather: Weather = 'clear') {
  const look = { weather, night: false, bare: true }, set = setArt(SCENES[id].set, look), { art, top } = compose(sample(SCENES[id], t).frame, { cat: 'C2', stage: 2, wear: [] }, t, id);
  return { sky: setSky(SCENES[id].set, look), art: toSvg([group([...set.back, ...art, ...set.front, ...top], `translate(${x} ${floor}) scale(${unit})`)]) };
}
const POSTS: [file: string, body: string][] = [];
const post = (file: string, color: string, body: string) => { POSTS.push([file, `<rect width="${PW}" height="${PH}" fill="${color}"/>${body}`]); };

const grin = moment('M3', 1.7, 1246, 2.3, 500);
post('1-line.png', C.paper, [
  lines(90, 196, 88, ['‘Well! I’ve often seen a cat', 'without a grin,’ thought Alice;', '‘but a grin without a cat!', 'It’s the most curious thing', 'I ever saw in my life!’'], { family: 'Literata', size: 63 }),
  say(92, 640, 'Lewis Carroll, Alice’s Adventures in Wonderland', { weight: 600, size: 27, color: C.soft }), grin.art, grain(PW, PH, 300), logo(90, 1180, 210, logoArt()),
].join(''));

const wet = moment('W5', 2.6, 1180, 2.9, 590, 'rain');
post('2-diary.png', wet.sky, [
  wet.art, grain(PW, PH, 300), `<g transform="rotate(-1.4 540 300)">${box(484, 40, 112, 70, C.collar, 12)}${box(90, 92, 900, 400, '#00000026', 30)}${box(90, 82, 900, 400, C.white, 30)}${say(150, 168, 'Miso’s diary', { family: 'Fraunces', size: 42 })}${lines(150, 258, 76, ['It rained on me. I would like', 'it written down that it', 'rained on me.'], { family: 'Literata', size: 56 })}</g>`, logo(820, 1216, 190, logoArt({ ink: C.white })),
].join(''));

const deep = land('fantasy', PW, PH, 250, 1.95, { from: 330 });
post('3-land.png', LANDS.fantasy.sky, [
  deep.back, part(drawCat('C2', walking(0.25), { stage: 2, wear: ['pack'] }), 470, PH - 210, 2.3), deep.front, grain(PW, PH, 300),
  lines(90, 190, 122, ['We’re in', 'Mushroom Deep', 'this week'], { family: 'Fraunces', size: 116 }), say(94, 508, 'The book is Alice’s Adventures in Wonderland.', { weight: 600, size: 34 }), logo(820, 1216, 190, logoArt()),
].join(''));
for (const [file, body] of POSTS) put(`posts/${file}`, print(`0 0 ${PW} ${PH}`, body, PW).asPng());
board('posts.png', 342, POSTS.map(([file], i) => `<svg x="${24 + i * 256}" y="20" width="240" height="300" viewBox="0 0 ${PW} ${PH}"><image href="data:image/png;base64,${readFileSync(at(`docs/brand/posts/${file}`)).toString('base64')}" width="${PW}" height="${PH}"/></svg>`).join(''));
