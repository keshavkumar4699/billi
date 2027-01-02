/**
 * Drawings are plain data. The app turns them into react-native-svg elements
 * (see Paper.tsx) and scripts turn the same data into PNG files, so the icon,
 * the notification picture and the cat on screen are one cat.
 */
export type Node =
  | { k: 'p'; d: string; f?: string; s?: string; w?: number; o?: number; cap?: 'round' | 'butt'; dash?: string; off?: number }
  | { k: 'c'; x: number; y: number; r: number; f?: string; s?: string; w?: number; o?: number }
  | { k: 'e'; x: number; y: number; rx: number; ry: number; f?: string; o?: number }
  | { k: 't'; x: number; y: number; size: number; text: string; f: string }
  | { k: 'g'; t?: string; o?: number; clip?: string; c: Art };
export type Art = (Node | null | false | undefined)[];

export type Pt = [number, number];
export type Curve = { m: Pt; c: [Pt, Pt, Pt][] };

const n = (v: number) => Math.round(v * 100) / 100;
const xy = (p: Pt) => `${n(p[0])} ${n(p[1])}`;

export const fill = (d: string, f: string, o?: number): Node => ({ k: 'p', d, f, o });
export const line = (d: string, s: string, w: number, more: Partial<Extract<Node, { k: 'p' }>> = {}): Node =>
  ({ k: 'p', d, s, w, cap: 'round', ...more });
export const dot = (x: number, y: number, r: number, f: string, o?: number): Node => ({ k: 'c', x: n(x), y: n(y), r: n(r), f, o });
export const oval = (x: number, y: number, rx: number, ry: number, f: string, o?: number): Node => ({ k: 'e', x: n(x), y: n(y), rx: n(rx), ry: n(ry), f, o });
export const words = (x: number, y: number, size: number, text: string, f: string): Node => ({ k: 't', x, y, size, text, f });
export const group = (c: Art, t?: string, more: { o?: number; clip?: string } = {}): Node => ({ k: 'g', t, c, ...more });
export const move = (x: number, y: number, rot = 0, sx = 1, sy = sx) =>
  `translate(${n(x)} ${n(y)})${rot ? ` rotate(${n(rot)})` : ''}${sx !== 1 || sy !== 1 ? ` scale(${n(sx)} ${n(sy)})` : ''}`;

/** The same drawing in other colours. */
export const recolor = (art: Art, f: (color: string) => string): Art => art.map((n) => {
  if (!n) return n;
  if (n.k === 'g') return { ...n, c: recolor(n.c, f) };
  const out = { ...n } as { f?: string; s?: string };
  if (out.f) out.f = f(out.f);
  if (out.s) out.s = f(out.s);
  return out as Node;
});

export const poly = (pts: Pt[], close = true) => `M${pts.map(xy).join('L')}${close ? 'Z' : ''}`;
export const toD = (c: Curve) => `M${xy(c.m)}${c.c.map(([a, b, e]) => `C${xy(a)} ${xy(b)} ${xy(e)}`).join('')}Z`;

/** A straight edge inside a curve. */
export const straight = (from: Pt, to: Pt): [Pt, Pt, Pt] => [from, to, to];

export function flatten(c: Curve, steps = 9): Pt[] {
  const out: Pt[] = [c.m];
  let p = c.m;
  for (const [a, b, e] of c.c) {
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, u = 1 - t;
      out.push([0, 1].map((k) => u * u * u * p[k] + 3 * u * u * t * a[k] + 3 * u * t * t * b[k] + t * t * t * e[k]) as Pt);
    }
    p = e;
  }
  return out;
}

/** Swaps a smooth paper edge for a torn, zigzag one. The floor edge stays flat. */
export function zigzag(c: Curve, size: number): string {
  const pts = flatten(c, 7);
  return poly(pts.map((p, i) => {
    if (p[1] > -2) return p;
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const k = i % 2 ? size : -size * 0.35;
    return [p[0] + (dy / len) * k, p[1] - (dx / len) * k];
  }));
}

const parsed = new Map<string, (string | number)[]>();
/** Moves every point of a path, so one traced shape can stretch and lean. Only for paths of absolute M, L, C, Q and Z. */
export function bend(d: string, f: (x: number, y: number) => Pt): string {
  let p = parsed.get(d);
  if (!p) parsed.set(d, (p = (d.match(/[MLCQZ]|-?\d*\.?\d+/g) ?? []).map((v) => (v >= 'A' ? v : Number(v)))));
  let out = '';
  for (let i = 0; i < p.length; i++) {
    const v = p[i];
    if (typeof v === 'string') { out += v; continue; }
    out += (typeof p[i - 1] === 'number' ? ' ' : '') + xy(f(v, p[++i] as number));
  }
  return out;
}
export const bendCurve = (c: Curve, f: (x: number, y: number) => Pt): Curve => ({ m: f(...c.m), c: c.c.map((s) => s.map((p) => f(...p)) as [Pt, Pt, Pt]) });

/** A smooth line through points, for tails. */
export function spline(pts: Pt[]): string {
  let d = `M${xy(pts[0])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], e = pts[Math.min(pts.length - 1, i + 2)];
    d += `C${xy([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${xy([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${xy(c)}`;
  }
  return d;
}

export const heartPath = (s: number) =>
  `M0 ${n(s * 0.95)}C${n(-s * 1.5)} ${n(-s * 0.1)} ${n(-s * 0.9)} ${n(-s * 1.1)} 0 ${n(-s * 0.35)}C${n(s * 0.9)} ${n(-s * 1.1)} ${n(s * 1.5)} ${n(-s * 0.1)} 0 ${n(s * 0.95)}Z`;
export const starPath = (r: number, pinch = 0.24) => {
  const k = r * pinch;
  return `M0 ${n(-r)}Q${n(k * 0.5)} ${n(-k * 0.5)} ${n(r)} 0Q${n(k * 0.5)} ${n(k * 0.5)} 0 ${n(r)}Q${n(-k * 0.5)} ${n(k * 0.5)} ${n(-r)} 0Q${n(-k * 0.5)} ${n(-k * 0.5)} 0 ${n(-r)}Z`;
};

/** A repeatable random number, so paper grain and idle life never flicker. */
export function seeded(seed: number) {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PARTS = { p: ['d', 'f', 's', 'w', 'o', 'cap', 'dash', 'off'], c: ['x', 'y', 'r', 'f', 's', 'w', 'o'], e: ['x', 'y', 'rx', 'ry', 'f', 'o'], t: ['x', 'y', 'size', 'text', 'f'] } as const;
const keepNode = (was: Art[number], n: Art[number]): Art[number] => {
  if (!was || !n) return was || n ? n : was;
  if (was.k !== n.k) return n;
  if (n.k === 'g') { const g = was as typeof n, c = keep(g.c, n.c); return c === g.c && g.t === n.t && g.o === n.o && g.clip === n.clip ? g : { ...n, c }; }
  const a = was as Record<string, unknown>, b = n as Record<string, unknown>;
  return PARTS[n.k].every((k) => a[k] === b[k]) ? was : n;
};
/**
 * The new drawing, but every part that looks the same as before is the old part itself. Two thirds of her don't move from
 * one picture to the next, so the phone only redraws the rest. Returns `before` when nothing moved at all.
 */
export function keep(before: Art, now: Art): Art {
  const out = now.map((n, i) => keepNode(before[i], n));
  return before.length === out.length && out.every((n, i) => n === before[i]) ? before : out;
}

/** Repaints a whole drawing in one flat colour. */
export const silhouette = (art: Art, color: string): Art => art.map((n) => {
  if (!n) return n;
  if (n.k === 'g') return { ...n, c: silhouette(n.c, color) };
  const c = { ...n } as { f?: string; s?: string };
  if (c.f) c.f = color;
  if (c.s) c.s = color;
  return c as typeof n;
});

/** The white edge of a sticker: the whole drawing again, in one colour and `w` fatter all round, to lie underneath it. Shadows are left out. */
export const outline = (art: Art, color: string, w: number): Art => art.map((n): Art[number] => {
  if (!n || n.k === 't' || (n.k !== 'g' && n.o !== undefined && n.o < 0.3)) return null;
  switch (n.k) {
    case 'g': return n.clip ? group([{ k: 'p', d: n.clip, f: color, s: color, w: w * 2 }], n.t) : group(outline(n.c, color, w), n.t);
    case 'p': return { k: 'p', d: n.d, f: n.f ? color : undefined, s: color, w: (n.s ? n.w ?? 0 : 0) + w * 2, cap: n.cap };
    case 'c': return { k: 'c', x: n.x, y: n.y, r: n.r + (n.s ? (n.w ?? 0) / 2 : 0) + w, f: color };
    case 'e': return { k: 'e', x: n.x, y: n.y, rx: n.rx + w, ry: n.ry + w, f: color };
  }
});
/** A rectangle with round corners. */
export const card = (x0: number, y0: number, x1: number, y1: number, r: number, f: string, o?: number): Node =>
  fill(`M${n(x0 + r)} ${n(y0)}L${n(x1 - r)} ${n(y0)}Q${n(x1)} ${n(y0)} ${n(x1)} ${n(y0 + r)}L${n(x1)} ${n(y1 - r)}Q${n(x1)} ${n(y1)} ${n(x1 - r)} ${n(y1)}L${n(x0 + r)} ${n(y1)}Q${n(x0)} ${n(y1)} ${n(x0)} ${n(y1 - r)}L${n(x0)} ${n(y0 + r)}Q${n(x0)} ${n(y0)} ${n(x0 + r)} ${n(y0)}Z`, f, o);
/** One paw print, about 24 units wide. */
export const paw = (x: number, y: number, s: number, f: string, rot = 0, o?: number): Node =>
  group([fill('M0 -1C6 -1 9.4 4 8.4 7.4C7.4 10.6 3.4 9.4 0 9.4C-3.4 9.4 -7.4 10.6 -8.4 7.4C-9.4 4 -6 -1 0 -1Z', f), oval(-9.4, -2.6, 2.9, 3.8, f), oval(-3.6, -7.6, 3, 4.2, f), oval(3.6, -7.6, 3, 4.2, f), oval(9.4, -2.6, 2.9, 3.8, f)], move(x, y, rot, s), { o });
