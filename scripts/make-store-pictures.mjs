/**
 * Photographs the app for the store pages and for docs/BRANDING.md.
 * Usage: npm run store-pictures (it builds the web version first, and photographs that)
 * It needs Playwright once: npm install --no-save playwright && npx playwright install chromium
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';
const need = (m) => { for (const from of [import.meta.url, '/opt/node22/lib/node_modules/']) try { return createRequire(from)(m); } catch { /* try the next place */ } throw new Error(`Install ${m} first`); };
const { chromium } = need('playwright');
const DIST = new URL('../dist/', import.meta.url).pathname, TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ico': 'image/x-icon' };
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  try { const body = readFileSync(join(DIST, path === '/' ? 'index.html' : path)); res.writeHead(200, { 'content-type': TYPE[extname(path) || '.html'] ?? 'application/octet-stream' }); res.end(body); } catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const APP = `http://127.0.0.1:${server.address().port}`, W = 430, H = 932, OUT = new URL('../docs/brand/', import.meta.url).pathname;

const day = (n = 0) => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, at = (n, h = 19) => { const d = new Date(Date.now() + n * 864e5); d.setHours(h, 12, 0, 0); return +d; };
const care = (o = {}) => ({ day: day(), beatsToday: 12, missed: 0, streak: 12, bestStreak: 12, place: 'home', shelterSince: null, childGoalDays: 0, shyUntil: null, sick: false, rainDebt: 0, indoors: false, sitter: { on: false, days: 3, extra: 40 }, totalBeats: 940, totalMs: 4.2 * 36e5, ...o });
const kept = (id, kind, chapter, beat, text, d, note) => ({ id, kind, book: 'alice', chapter, beat, text, at: at(d), ...(note ? { note } : {}) });
const reader = (o = {}) => ({
  step: 'home', reader: { name: 'Asha', age: 24, child: false, goal: 20, genre: 'fantasy', hours: [21] }, cat: { id: 'C2', name: 'Miso', wear: [], met: day(-60), taste: { fantasy: 420, mystery: 250 }, shade: '', ...o.cat },
  care: care(o.care), current: 'alice', force: 'clear', seen: ['swipe', 'word', 'hold', 'sky', 'guide', 'ai'], counted: { day: day(), keys: [] }, done: ['glass'],
  plan: { kind: 'reader', yearly: false, since: day(-20), until: day(10), month: day().slice(0, 7), used: 1 },
  books: { alice: { chapter: 5, beat: o.beat ?? 86, top: 440, beats: 430, ms: 92 * 6e4, swipes: 440, started: at(-12), last: at(0, 9) }, glass: { chapter: 0, beat: 0, top: 250, beats: 250, ms: 71 * 6e4, swipes: 268, started: at(-26), last: at(-14), finished: at(-14) } },
  kept: [
    kept('a', 'quote', 5, 67, '‘Oh, you’re sure to do that,’ said the Cat, ‘if you only walk long enough.’', 0), kept('b', 'note', 5, 71, '‘Oh, you can’t help that,’ said the Cat: ‘we’re all mad here. I’m mad. You’re mad.’', 0, 'Read this to Dad on the phone.'),
    kept('c', 'quote', 4, 20, '‘I can’t remember things as I used—and I don’t keep the same size for ten minutes together!’', -1), kept('d', 'like', 5, 86, '‘I’ve often seen a cat without a grin,’ thought Alice; ‘but a grin without a cat!’', -2),
  ],
});

const button = (p, name) => p.getByRole('button', { name }).first(), tab = (p, name) => p.getByRole('tab', { name }).click();
/** Every picture makes one promise. The words are about the reader's evening, never about features. */
const SHOTS = [
  { name: 'reading', say: ['One small piece', 'at a time'], field: '#F9E1B5', state: reader(), go: async (p) => { await p.waitForTimeout(3200); } },
  { name: 'cat', say: ['She eats what', 'you read'], field: '#F7C254', state: reader({ care: { beatsToday: 20, streak: 48, bestStreak: 48 } }), go: async (p) => { await tab(p, 'Cat'); await p.waitForTimeout(2600); } },
  { name: 'memory', say: ['Every book is', 'a walk somewhere'], field: '#B4C78E', state: reader({ care: { beatsToday: 9 } }), go: async (p) => { await tab(p, 'Memory'); await p.waitForTimeout(2600); } },
  { name: 'keepsakes', say: ['Keep the lines', 'you love'], field: '#FDE0A0', state: reader(), go: async (p) => { await tab(p, 'Memory'); await p.waitForTimeout(800); await p.mouse.move(W / 2, H * 0.7); await p.mouse.wheel(0, 430); await p.waitForTimeout(400); await button(p, /^Keepsakes/).click(); await p.waitForTimeout(3200); } },
  { name: 'enough', say: ['Five beats is', 'enough for today'], field: '#8FA0A6', hour: 22, state: reader({ care: { beatsToday: 6, streak: 48, bestStreak: 48 } }), go: async (p) => { await tab(p, 'Cat'); await p.waitForTimeout(3600); } },
];

const font = (f) => `data:font/ttf;base64,${readFileSync(new URL(`../node_modules/@expo-google-fonts/baloo-2/${f}`, import.meta.url)).toString('base64')}`;
const b = await chromium.launch(), raw = [];
mkdirSync(`${OUT}store`, { recursive: true });
await Promise.all(SHOTS.map(async (s, i) => {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }), p = await ctx.newPage();
  const time = new Date(); time.setHours(s.hour ?? 16, 20, 0, 0); await p.clock.install({ time });
  await p.addInitScript((v) => { if (!localStorage.getItem('billi')) localStorage.setItem('billi', JSON.stringify({ state: v, version: 1 })); }, s.state);
  await p.goto(APP); await p.waitForSelector('[role=tablist]', { timeout: 60000 }); await p.waitForTimeout(700); await s.go(p);
  raw[i] = (await p.screenshot()).toString('base64'); await ctx.close();
}));
const phone = (src, w) => `<div style="width:${w}px;height:${(w * H) / W}px;box-sizing:content-box;border:${w * 0.022}px solid #1F1D17;border-radius:${w * 0.13}px;overflow:hidden;background:#1F1D17"><img src="data:image/png;base64,${src}" style="width:100%;display:block;border-radius:${w * 0.108}px"></div>`;
const style = `<style>@font-face{font-family:B;src:url(${font('700Bold/Baloo2_700Bold.ttf')})}*{margin:0}body{font-family:B;color:#1F1D17}</style>`;
// 1290 by 2796 is one of the sizes Apple takes for its largest phones, and Google Play takes it too.
await Promise.all(SHOTS.map(async (s, i) => {
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 3 });
  await p.setContent(`${style}<body style="background:${s.field};height:${H}px;overflow:hidden;display:flex;flex-direction:column;align-items:center"><div style="font-size:49px;line-height:52px;text-align:center;padding:58px 0 34px">${s.say.join('<br>')}</div>${phone(raw[i], 344)}</body>`);
  await p.screenshot({ path: `${OUT}store/${i + 1}-${s.name}.png` }); await p.close();
}));
const sheet = async (file, html, w, h) => { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); await p.setContent(`${style}<body style="background:#fff">${html}</body>`); await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}${file}` }); await p.close(); };
const { default: fs } = await import('node:fs');
// Google Play asks for three pictures from an open foldable as well, from April 2027. These are plain, straight from the app.
await Promise.all([['reading', 'Reading'], ['cat', 'Cat'], ['memory', 'Memory']].map(async ([name, label], i) => {
  const ctx = await b.newContext({ viewport: { width: 720, height: 720 }, deviceScaleFactor: 3 }), p = await ctx.newPage(), time = new Date();
  time.setHours(16, 20, 0, 0); await p.clock.install({ time });
  await p.addInitScript((v) => { if (!localStorage.getItem('billi')) localStorage.setItem('billi', JSON.stringify({ state: v, version: 1 })); }, reader({ care: { streak: 48, bestStreak: 48, totalMs: 7 * 36e5 } }));
  await p.goto(`${APP}/?fill`); await p.waitForSelector('[role=tablist]', { timeout: 60000 }); await p.waitForTimeout(700); await tab(p, label); await p.waitForTimeout(2600);
  await p.screenshot({ path: `${OUT}store/foldable-${i + 1}-${name}.png` }); await ctx.close();
}));
await sheet('store.png', `<div style="display:flex;gap:12px;padding:12px">${SHOTS.map((s, i) => `<img src="data:image/png;base64,${fs.readFileSync(`${OUT}store/${i + 1}-${s.name}.png`).toString('base64')}" style="width:146px;border-radius:12px">`).join('')}</div>`, 802, 341);
await b.close(); server.close();
console.log(`${SHOTS.length} phone pictures and 3 foldable ones in docs/brand/store`);
