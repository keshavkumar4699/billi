import { chromium, type Browser, type Locator, type Page } from 'playwright-core';
import { afterAll, beforeAll, expect, inject } from 'vitest';
import type { Care } from '../../src/care/engine';
import type { Data, Plan } from '../../src/state/types';

/** Every test happens on a Sunday, early in the afternoon, when nobody is eating and nobody is asleep. */
export const TODAY = '2027-01-10';
/** A day, counted from there. */
export const day = (n: number) => new Date(Date.parse(`${TODAY}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

type Cat = Partial<Data['cat']>; type Reader = Partial<Data['reader']>;
export type Saved = Partial<Omit<Data, 'cat' | 'reader' | 'care' | 'plan' | 'prefs'>> & { cat?: Cat; reader?: Reader; care?: Partial<Care>; plan?: Partial<Plan>; prefs?: Partial<Data['prefs']> };
/** A reader who has been here for eleven days. Nothing is wrong and nothing is waiting. */
export const home = ({ cat, reader, care, plan, prefs, ...more }: Saved = {}) => ({
  step: 'home', current: 'alice', force: 'clear', seen: ['swipe', 'word', 'hold', 'sky', 'guide', 'ai'], counted: { day: TODAY, keys: [] }, ...more,
  reader: { name: 'Asha', age: 24, child: false, goal: 20, genre: 'fantasy', hours: [], ...reader },
  cat: { id: 'C2', name: 'Miso', wear: [], met: day(-11), taste: { fantasy: 88, mystery: 32 }, shade: '', ...cat },
  care: { day: TODAY, beatsToday: 0, missed: 0, streak: 0, bestStreak: 0, place: 'home', shelterSince: null, childGoalDays: 0, shyUntil: null, sick: false, rainDebt: 0, indoors: false, sitter: { on: false, days: 2, extra: 0 }, totalBeats: 120, totalMs: 42 * 60_000, ...care },
  plan: { kind: 'reader', yearly: false, since: day(-8), until: day(22), month: TODAY.slice(0, 7), used: 1, ...plan },
  ...(prefs ? { prefs } : {}),
});

let browser: Browser;
beforeAll(async () => { browser = await chromium.launch(); });
afterAll(async () => { await browser?.close(); });

type Options = {
  /** What the phone remembers. Without it, the app is new. */
  state?: object; time?: string; size?: [width: number, height: number]; still?: boolean;
  /** Files, answers from other servers and the like, before the app opens. */
  before?: (page: Page) => Promise<unknown>;
};

/** The app on a phone, as a reader finds it. */
export async function open({ state, time = '13:00', size = [390, 844], still, before }: Options = {}) {
  const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, reducedMotion: still ? 'reduce' : 'no-preference', timezoneId: 'UTC', locale: 'en-GB', acceptDownloads: true });
  const page = await ctx.newPage(), errors: string[] = [], outside: string[] = [], finger = await ctx.newCDPSession(page), [w, h] = size, home_ = new URL(inject('app')).origin;
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/useNativeDriver/.test(m.text())) errors.push(m.text()); });
  page.on('request', (r) => { if (/^http/.test(r.url()) && !r.url().startsWith(home_)) outside.push(r.url()); });
  await page.clock.install({ time: new Date(`${TODAY}T${time}:00Z`) });
  await page.addInitScript((s) => {
    if (s && !localStorage.getItem('billi')) localStorage.setItem('billi', JSON.stringify({ state: s, version: 1 }));
    const heard: string[] = ((window as unknown as { heard: string[] }).heard = []);
    HTMLMediaElement.prototype.play = function play() { heard.push(/([\w-]+?)(\.[0-9a-f]{8,})?\.mp3/.exec(this.src)?.[1] ?? this.src); return Promise.resolve(); };
  }, state ?? null);
  await before?.(page);
  await page.goto(inject('app'));
  await page.waitForSelector('[role=tablist],input[aria-label="Your age"],[aria-modal=true]', { timeout: 30_000 });

  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) => finger.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const middle = async (at: Locator) => { const b = (await at.boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2] as const; };
  const app = {
    page, errors, outside, width: w, height: h,
    /** A button, tab, switch or choice, by the name a screen reader gives it. */
    button: (name: string | RegExp) => page.locator('button,[role=button],[role=tab],[role=radio],[role=switch],[role=checkbox]').and(page.getByLabel(name, { exact: typeof name === 'string' }).or(page.getByRole('button', { name, exact: typeof name === 'string' }))).filter({ visible: true }).last(),
    tap: async (name: string | RegExp) => { await app.button(name).click(); },
    tab: async (name: 'Reading' | 'Inventory' | 'Your cat' | 'Memory' | 'Profile') => { await page.getByRole('tab', { name }).click(); await app.later(500); },
    /** Lets time pass, without waiting for it. */
    later: async (ms: number) => { await page.clock.runFor(ms); },
    swipe: async (way: 'up' | 'down' | 'left' | 'right', far = 150, from: readonly [number, number] = [w * 0.5, h * 0.42]) => {
      const [x, y] = from, dx = way === 'left' ? -far : way === 'right' ? far : 0, dy = way === 'up' ? -far : way === 'down' ? far : 0;
      await touch('touchStart', x, y);
      for (let i = 1; i <= 6; i++) { await touch('touchMove', x + (dx * i) / 6, y + (dy * i) / 6); await app.later(16); }
      await touch('touchEnd');
    },
    hold: async (at: Locator, ms = 600) => { const [x, y] = await middle(at); await touch('touchStart', x, y); await app.later(ms); await touch('touchEnd'); },
    press: async (at: Locator) => { const [x, y] = await middle(at); await touch('touchStart', x, y); return () => touch('touchEnd'); },
    /** What the phone has written down. */
    state: () => page.evaluate(() => (JSON.parse(localStorage.getItem('billi')!) as { state: unknown }).state) as Promise<Data>,
    /** The scene she is playing on the screen in front, and the one she will go back to. */
    scene: () => page.evaluate(() => { const e = [...document.querySelectorAll<HTMLElement>('[data-scene]')].filter((x) => { const r = x.getBoundingClientRect(); return !x.closest('[aria-hidden=true]') && r.right > 1 && r.left < innerWidth - 1; }).at(-1); return e ? { id: e.dataset.scene!, under: e.dataset.under! } : null; }),
    /** Waits until she plays one of these, letting time pass. */
    plays: async (...ids: string[]) => { for (let i = 0; i < 60; i++) { const s = await app.scene(); if (s && ids.includes(s.id)) return s.id; await app.later(150); } throw new Error(`She never played ${ids.join(' or ')}. She is in ${(await app.scene())?.id}.`); },
    heard: () => page.evaluate(() => (window as unknown as { heard: string[] }).heard.splice(0)),
    /** Everything a reader can see right now, as text. */
    text: () => page.evaluate(() => {
      const out: string[] = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) { const e = n.parentElement!, r = e.getBoundingClientRect(); if (!n.textContent!.trim() || e.closest('[aria-hidden=true],script,style,noscript,svg') || r.width < 1 || r.right < 2 || r.left > innerWidth - 2) continue; out.push(n.textContent!); }
      return out.join(' ').replace(/\s+/g, ' ');
    }),
    sees: async (...words: (string | RegExp)[]) => {
      for (const x of words) for (let i = 0; ; i++) {
        const now = await app.text();
        if (typeof x === 'string' ? now.includes(x) : x.test(now)) break;
        if (i > 80) throw new Error(`The screen never showed ${x}. It says: ${now.slice(0, 600)}`);
        await page.waitForTimeout(60);
      }
    },
    /** Nothing may have gone wrong on the way, and nothing may have been sent to anyone the test didn't name. */
    close: async (...known: string[]) => { await ctx.close(); expect(errors).toEqual([]); expect(outside.filter((u) => !known.some((k) => u.startsWith(k)))).toEqual([]); },
  };
  await app.later(900);
  return app;
}
export type App = Awaited<ReturnType<typeof open>>;
