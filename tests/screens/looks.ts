import type { App } from './app';

export const SIZES = { small: [360, 640], usual: [390, 844], tablet: [820, 1180] } as const;
export type Size = keyof typeof SIZES;

/** Everything on the screen that a reader couldn't read or couldn't hit, in words. */
export const faults = (a: App) => a.page.evaluate(() => {
  const W = innerWidth, out = new Set<string>(), hidden = (e: Element) => !!e.closest('[aria-hidden=true],[inert],svg,script,style,noscript,[data-words]'), name = (e: Element) => (e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 48);
  /** Each of these is asked about every element on the way up, so the answers are kept. */
  const kept = <T>(top: T, f: (e: Element, up: T) => T) => { const m = new Map<Element, T>(), g = (e: Element | null): T => { if (!e) return top; let v = m.get(e); if (v === undefined) { v = f(e, g(e.parentElement)); m.set(e, v); } return v; }; return g; };
  const opacity = kept(1, (e, up) => up * +getComputedStyle(e).opacity), clear = (e: Element) => opacity(e) < 0.06;
  /** Strips of chips and tabs that are meant to run off the side. */
  const runs = kept(false, (e, up) => up || (/auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1));
  /** The part of the screen that the lists around it leave free. */
  type Box = { left: number; right: number; top: number; bottom: number };
  const view = kept<Box>({ left: -1e6, right: 1e6, top: -1e6, bottom: 1e6 }, (e, up) => { if (!/auto|scroll/.test(getComputedStyle(e).overflowY)) return up; const q = e.getBoundingClientRect(); return { left: Math.max(up.left, q.left), right: Math.min(up.right, q.right), top: Math.max(up.top, q.top), bottom: Math.min(up.bottom, q.bottom) }; });
  const within = (e: Element, r: DOMRect) => { const q = view(e.parentElement), left = Math.max(r.left, q.left), right = Math.min(r.right, q.right), top = Math.max(r.top, q.top), bottom = Math.min(r.bottom, q.bottom); return right > left && bottom > top ? new DOMRect(left, top, right - left, bottom - top) : null; };
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), lines: { e: Element; t: string; r: DOMRect }[] = [];
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const e = n.parentElement!, t = n.textContent!.trim(); if (!t || hidden(e) || clear(e)) continue;
    const range = document.createRange(), fs = parseFloat(getComputedStyle(e).fontSize); range.selectNodeContents(n);
    // A line is taller than its letters, so only the letters count.
    const all = [...range.getClientRects()].filter((r) => r.width > 1).map((r) => { const mid = (r.top + r.bottom) / 2; return new DOMRect(r.left, mid - fs * 0.4, r.width, fs * 0.76); }); if (!all.length || all.every((r) => r.right <= 1 || r.left >= W - 1)) continue;
    for (const r of all) { const q = within(e, r); if (q) lines.push({ e, t, r: q }); }
    // A long title may end in dots where its button says it in full.
    const whole = !!e.closest('[aria-label]')?.getAttribute('aria-label')?.includes(t); const side = all.find((r) => r.left < -1 || r.right > W + 1);
    if (side && !runs(e)) out.add(`“${t.slice(0, 48)}” runs off the side`);
    if (!whole && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && /hidden|clip/.test(getComputedStyle(e).overflowX)) out.add(`“${t.slice(0, 48)}” is cut short`);
    // A card or a button that is too small for its words.
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p); if (/auto|scroll/.test(s.overflowY) || /auto|scroll/.test(s.overflowX)) break; if (!/hidden|clip/.test(s.overflowY)) continue; const q = p.getBoundingClientRect(); if (q.width < 1) break;
      if (all.some((r) => r.top < q.top - 3 || r.bottom > q.bottom + 3 || r.left < q.left - 2 || r.right > q.right + 2)) { out.add(`“${t.slice(0, 48)}” is cut off by its card`); break; }
    }
  }
  for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
    const a = lines[i], b = lines[j]; if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue; const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (x > 2 && y > 2) out.add(`“${a.t.slice(0, 30)}” lies over “${b.t.slice(0, 30)}”`);
  }
  for (const e of document.querySelectorAll('button,[role=button],[role=tab],[role=radio],[role=switch],[role=checkbox]')) {
    if (hidden(e) || clear(e)) continue; let { left, right, top, bottom } = e.getBoundingClientRect(); if (right - left < 1 || right <= 1 || left >= W - 1) continue;
    // A child that reaches past its button is the extra room around it where a finger also counts.
    for (const c of e.children) { const s = getComputedStyle(c); if (s.position !== 'absolute' || +s.zIndex !== -1) continue; const r = c.getBoundingClientRect(); left = Math.min(left, r.left); right = Math.max(right, r.right); top = Math.min(top, r.top); bottom = Math.max(bottom, r.bottom); }
    if (right - left < 43.5 || bottom - top < 43.5) out.add(`“${name(e)}” is only ${Math.round(right - left)} by ${Math.round(bottom - top)}`);
  }
  return [...out];
});

/** The same screen on a small phone, a usual one and a tablet. */
export async function onEverySize(a: App, what: string, sizes: Size[] = ['small', 'usual', 'tablet']): Promise<string[]> {
  const found: string[] = [];
  for (const s of sizes) { const [width, height] = SIZES[s]; await a.page.setViewportSize({ width, height }); await a.page.waitForTimeout(40); await a.later(500);
    // The page needs a moment to take its new shape. What is still wrong after that is wrong.
    let now = await faults(a); for (let i = 0; now.length && i < 4; i++) { await a.page.waitForTimeout(60); await a.later(300); const then = await faults(a); if (then.join() === now.join() && i > 1) break; now = then; }
    for (const f of now) found.push(`${what}, ${s}: ${f}`);
  }
  return found;
}
