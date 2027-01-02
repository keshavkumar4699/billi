/**
 * Photographs the app for the store pages and for docs/BRANDING.md.
 * Usage: npm run store-pictures (it builds the web version first, and photographs that)
 * It needs a browser once: npx playwright-core install chromium
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { chromium } from 'playwright-core';
import { outline } from '../src/cat/draw.ts';
import { STICKERS } from '../src/cat/stickers.ts';
import { C, WORLD } from '../src/theme.ts';
import { toSvg } from './render.ts';

const DIST = new URL('../dist/', import.meta.url).pathname, TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ico': 'image/x-icon' };
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  try { const body = readFileSync(join(DIST, path === '/' ? 'index.html' : path)); res.writeHead(200, { 'content-type': TYPE[extname(path) || '.html'] ?? 'application/octet-stream' }); res.end(body); } catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const APP = `http://127.0.0.1:${server.address().port}`, W = 430, H = 932, OUT = new URL('../docs/brand/', import.meta.url).pathname;
mkdirSync(`${OUT}store`, { recursive: true });

/* ------------------------------------------------- a reader of seven weeks, and her cat */

const day = (n = 0) => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, at = (n, h = 19) => { const d = new Date(Date.now() + n * 864e5); d.setHours(h, 12, 0, 0); return +d; };
const kept = (id, kind, chapter, beat, text, d, note) => ({ id, kind, book: 'alice', chapter, beat, text, at: at(d), ...(note ? { note } : {}) });
const read = (top, d, more = {}) => ({ chapter: 0, beat: 0, top, beats: top, ms: top * 9200, swipes: top + 9, started: at(d), last: at(d + 9), ...more });
const reader = ({ care, cat, books, ...more } = {}) => ({
  step: 'home', reader: { name: 'Asha', age: 24, child: false, goal: 20, genre: 'fantasy', hours: [21] }, cat: { id: 'C2', name: 'Miso', wear: [], met: day(-49), taste: { fantasy: 420, mystery: 250 }, shade: '', ...cat },
  care: { day: day(), beatsToday: 12, missed: 0, streak: 12, bestStreak: 16, place: 'home', shelterSince: null, childGoalDays: 0, shyUntil: null, sick: false, rainDebt: 0, indoors: false, sitter: { on: false, days: 2, extra: 0 }, totalBeats: 940, totalMs: 4.2 * 36e5, ...care },
  current: 'alice', force: 'clear', seen: ['swipe', 'word', 'hold', 'sky', 'guide', 'ai'], counted: { day: day(), keys: [] }, done: ['glass', 'innocence'],
  plan: { kind: 'reader', yearly: false, since: day(-20), until: day(10), month: day().slice(0, 7), used: 1 },
  books: { alice: read(440, -12, { chapter: 5, beat: 98, last: at(0, 9) }), persuasion: read(210, -20, { chapter: 2, beat: 20 }), glass: read(900, -40, { finished: at(-22) }), innocence: read(1200, -47, { finished: at(-30) }), ...books },
  log: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [day(-i), { beats: [12, 22, 20, 31, 20, 24, 20][i % 7], ms: 54e4 }])),
  owned: ['cushion', 'blanket', 'scarf', 'ball'], gifts: [{ id: 'leaf', at: at(-9), streak: 2 }, { id: 'shell', at: at(-3), streak: 5 }], badges: [{ days: 7, at: at(-30) }],
  kept: [
    kept('a', 'quote', 5, 93, '‘Oh, you’re sure to do that,’ said the Cat, ‘if you only walk long enough.’', 0), kept('b', 'note', 5, 98, '‘Oh, you can’t help that,’ said the Cat: ‘we’re all mad here. I’m mad. You’re mad.’', 0, 'Read this to Dad on the phone.'),
    kept('c', 'quote', 4, 22, '‘I’m afraid I am, sir,’ said Alice; ‘I can’t remember things as I used—and I don’t keep the same size for ten minutes together!’', -1), kept('d', 'like', 0, 2, '‘and what is the use of a book,’ thought Alice ‘without pictures or conversation?’', -11),
  ],
  ...more,
});

/** Opens the app as that reader left it, does what `go` says and takes a picture. */
async function photo(state, go, { hour = 16, size = [W, H], scale = 3, fill } = {}) {
  const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: scale, isMobile: true, hasTouch: true }), p = await ctx.newPage(), time = new Date();
  time.setHours(hour, 20, 0, 0); await p.clock.install({ time });
  await p.addInitScript((v) => { if (!localStorage.getItem('billi')) localStorage.setItem('billi', JSON.stringify({ state: v, version: 1 })); }, state);
  await p.goto(`${APP}/${fill ? '?fill' : ''}`); await p.waitForSelector('[role=tablist]', { timeout: 60000 }); await p.waitForTimeout(700); await go(p);
  const png = (await p.screenshot()).toString('base64'); await ctx.close();
  return png;
}
const tab = (p, name) => p.getByRole('tab', { name }).click();
const show = (name, wait = 2600) => async (p) => { await tab(p, name); await p.waitForTimeout(wait); };

/* ------------------------------------------------------------- what each one promises */

/** The words are about the reader's evening, never about features. The colours are the tab's own. */
const SHOTS = [
  { name: 'reading', say: ['One small piece', 'at a time'], sky: '#F9E1B5', ground: '#F3CF8E', signs: ['mark', 'read'], state: reader(), go: (p) => p.waitForTimeout(3200) },
  { name: 'cat', say: ['She eats what', 'you read'], sky: '#F7C254', ground: '#EDAF35', signs: ['bowl', 'heart'], state: reader({ care: { beatsToday: 20, streak: 13 } }), go: show('Your cat') },
  { name: 'memory', say: ['Every book is', 'a walk somewhere'], sky: '#C3D3A1', ground: '#A6BD80', signs: ['map', 'star'], state: reader({ care: { beatsToday: 9 } }), go: show('Memory') },
  { name: 'library', say: ['Your own books,', 'or old favourites'], sky: '#F2BA5E', ground: '#E3A442', signs: ['bag', 'add'], state: reader(), go: show('Inventory') },
  { name: 'keepsakes', say: ['Keep the lines', 'you love'], sky: '#F7C9A8', ground: '#EFB188', signs: ['quote', 'heart'], state: reader(), go: async (p) => { await show('Memory', 900)(p); await p.getByLabel('Keepsakes', { exact: true }).last().click(); await p.waitForTimeout(3200); } },
  { name: 'enough', say: ['Five beats is', 'enough for today'], sky: '#9FB0B5', ground: '#869A9F', signs: ['moon', 'bowl'], hour: 21, state: reader({ care: { beatsToday: 5 } }), go: show('Your cat', 3400) },
];

const font = (f) => `data:font/ttf;base64,${readFileSync(new URL(`../assets/fonts/${f}.ttf`, import.meta.url)).toString('base64')}`;
const style = `<style>@font-face{font-family:T;src:url(${font('FrauncesSoft_700Bold')})}@font-face{font-family:U;src:url(${font('Rubik_600SemiBold')})}*{margin:0;box-sizing:border-box}body{color:#1F1D17;font-family:U}</style>`;
const sign = (name, size, css) => `<svg width="${size}" height="${size}" viewBox="-57 -57 114 114" style="position:absolute;${css}">${toSvg([...outline(STICKERS[name], C.white, 7), ...STICKERS[name]])}</svg>`;
const phone = (png, w) => `<div style="position:relative;width:${w * 1.044}px;height:${(w * H) / W + w * 0.044}px;border:${w * 0.022}px solid #1F1D17;border-radius:${w * 0.13}px;overflow:hidden;background:#1F1D17"><img src="data:image/png;base64,${png}" style="width:100%;display:block;border-radius:${w * 0.108}px"></div>`;
/** Ground with an edge cut by hand. */
const cut = (w, h, color) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;left:0;bottom:0"><path d="M0 12${[7, 13, 9, 6, 12, 9, 14, 8, 11].map((y, i) => `L${((i + 1) * w) / 9} ${y}`).join('')}V${h}H0Z" fill="${color}"/></svg>`;

const browser = await chromium.launch(), raw = [], sheets = [];
const draw = async (file, html, w, h, scale) => { const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale }); await p.setContent(`${style}${html}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150); const png = await p.screenshot({ path: `${OUT}${file}` }); await p.close(); return png.toString('base64'); };

// 1290 by 2796 is one of the sizes Apple takes for its largest phones, and Google Play takes it too.
await Promise.all(SHOTS.map(async (s, i) => {
  raw[i] = await photo(s.state, s.go, s);
  sheets[i] = await draw(`store/${i + 1}-${s.name}.png`, `<body style="position:relative;background:${s.sky};height:${H}px;overflow:hidden">${cut(W, 560, s.ground)}
    <div style="position:relative;font:47px/52px T;text-align:center;padding-top:54px;height:192px">${s.say.join('<br>')}</div>
    <div style="position:absolute;top:196px;left:${(W - 344 * 1.044) / 2}px">${phone(raw[i], 344)}</div>
    ${sign(s.signs[0], 92, 'right:4px;top:158px;transform:rotate(9deg)')}${sign(s.signs[1], 76, 'left:2px;top:690px;transform:rotate(-9deg)')}</body>`, W, H, 3);
}));
await draw('store.png', `<body style="background:#FFFEF8;display:flex;gap:10px;padding:12px">${sheets.map((png) => `<img src="data:image/png;base64,${png}" style="width:122px;border-radius:12px">`).join('')}</body>`, 806, 288, 2);

// Each tab is a place: the top of every screen, with the colour that carries on under it.
const TABS = [['Reading', 'Reading', WORLD.reading.field], ['Inventory', 'Inventory', WORLD.inventory.field], ['Your cat', 'Cat', WORLD.cat.field], ['Memory', 'Memory', '#B3C78E'], ['Profile', 'Profile', WORLD.profile.field]];
const places = await Promise.all(TABS.map(([name]) => photo(reader(), show(name, 1800), { scale: 2 })));
await draw('places.png', `<body style="background:#FFFEF8;display:flex;gap:10px;padding:16px 15px">${TABS.map(([, name, color], i) => `<div style="width:146px"><div style="width:146px;height:292px;border-radius:16px;overflow:hidden;border:1.5px solid #E3D8BC"><img src="data:image/png;base64,${places[i]}" style="width:100%"></div><div style="font-size:15px;padding-top:9px">${name}</div><div style="font-size:12.5px;color:#6B655A;padding-top:2px">${color}</div></div>`).join('')}</body>`, 800, 370, 2);

// Google Play asks for three pictures from an open foldable as well, from April 2027. These are plain, straight from the app.
await Promise.all([['reading', 'Reading'], ['cat', 'Your cat'], ['memory', 'Memory']].map(async ([name, label], i) => {
  writeFileSync(`${OUT}store/foldable-${i + 1}-${name}.png`, Buffer.from(await photo(reader(), show(label), { size: [720, 720], fill: true }), 'base64'));
}));
await browser.close(); server.close();
console.log(`${SHOTS.length} phone pictures and 3 foldable ones in docs/brand/store, and docs/brand/places.png`);
