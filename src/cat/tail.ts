import type { CatId } from './cats.ts';
import { fill, group, poly, type Art, type Pt } from './draw.ts';
import type { Pose } from './pose.ts';
import { TRACED } from './traced.ts';

/** The four headings the traced curve stands for. */
const REST = [6, 14, 38, 74];
const STEPS = 2;

type Line = { way: 1 | -1; turn: number[]; len: number[]; r: number[] };
const lines = new Map<CatId, Line>();

/** The artwork's tail as headings and lengths, as if it always lay to her right. */
function lineOf(id: CatId): Line {
  let l = lines.get(id);
  if (!l) {
    const pts = TRACED[id].tail.pts, way = pts[3][0] < pts[0][0] ? -1 : 1, turn: number[] = [], len: number[] = [];
    for (let i = 1; i < pts.length; i++) {
      const dx = (pts[i][0] - pts[i - 1][0]) * way, dy = pts[i - 1][1] - pts[i][1];
      let a = (Math.atan2(dy, dx) * 180) / Math.PI;
      const before = turn[i - 2];
      while (before !== undefined && a - before > 180) a -= 360;
      while (before !== undefined && before - a > 180) a += 360;
      turn.push(a); len.push(Math.hypot(dx, dy));
    }
    lines.set(id, (l = { way, turn, len, r: pts.map((p) => p[2]) }));
  }
  return l;
}

export const tailWay = (id: CatId) => lineOf(id).way;

const lerp = (list: number[], u: number) => { const i = Math.min(list.length - 2, Math.floor(u)); return list[i] + (list[i + 1] - list[i]) * (u - i); };

export type Tail = { mid: Pt[]; r: number[]; front: boolean };

/**
 * Her tail as a line with a thickness at every point. At rest it is the artwork's own curve, and the pose only sways it.
 * As `tk` rises it follows the pose's headings instead.
 */
export function tailLine(id: CatId, p: Pose, o: { at: Pt; rest: boolean; way: 1 | -1; size: number }): Tail {
  const l = lineOf(id), k = o.rest ? p.tk : 1, T = [p.t0, p.t1, p.t2, p.t3], n = l.turn.length;
  const thin = (0.58 + 0.42 * o.size) * p.tw, nodes: Pt[] = [o.at], r = l.r.map((v) => v * thin);
  for (let i = 0; i < n; i++) {
    const u = (i / (n - 1)) * 3, aim = lerp(T, u), sway = aim - lerp(REST, u), a = ((l.turn[i] + sway) * (1 - k) + aim * k) * (Math.PI / 180), len = l.len[i] * o.size * (1 - 0.22 * k);
    const [x, y] = nodes[i];
    nodes.push([x + Math.cos(a) * len * o.way, Math.min(-r[i + 1], y - Math.sin(a) * len)]);
  }
  const mid: Pt[] = [], thick: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = nodes[Math.max(0, i - 1)], b = nodes[i], c = nodes[i + 1], e = nodes[Math.min(n, i + 2)];
    for (let j = 0; j < STEPS; j++) {
      const t = j / STEPS, t2 = t * t, t3 = t2 * t;
      mid.push([0, 1].map((m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - e[m]) * t2 + (3 * b[m] - a[m] - 3 * c[m] + e[m]) * t3)) as Pt);
      thick.push(r[i] + (r[i + 1] - r[i]) * t);
    }
  }
  mid.push(nodes[n]); thick.push(r[n]);
  const across = k > 0.5 && o.way * Math.cos((p.t0 * Math.PI) / 180) * o.way < -0.95;
  return { mid, r: thick, front: p.body !== 'back' && p.body !== 'walk' && (across || (o.rest && k <= 0.5 && TRACED[id].tail.front)) };
}

const edgeOf = (t: Tail, i: number, side: number, more = 0): Pt => {
  const a = t.mid[Math.max(0, i - 1)], b = t.mid[Math.min(t.mid.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, r = (t.r[i] + more) * side;
  return [t.mid[i][0] - (dy / len) * r, t.mid[i][1] + (dx / len) * r];
};

/** The tail's outline with a round tip. `more` makes it that much fatter all round. */
export function tailPath(t: Tail, more = 0): string {
  const n = t.mid.length, l: Pt[] = [], r: Pt[] = [], cap: Pt[] = [], end = t.mid[n - 1], R = t.r[n - 1] + more, b = t.mid[n - 2];
  for (let i = 0; i < n; i++) { l.push(edgeOf(t, i, 1, more)); r.push(edgeOf(t, i, -1, more)); }
  const a = Math.atan2(end[1] - b[1], end[0] - b[0]);
  for (let i = 1; i < 8; i++) { const q = a + Math.PI / 2 - (i / 8) * Math.PI; cap.push([end[0] + Math.cos(q) * R, end[1] + Math.sin(q) * R]); }
  return poly([...l, ...cap, ...r.reverse()]);
}

/** One band, from one share of the length to another. `more` makes it wider than her tail, for when it is cut to a torn edge. */
function band(t: Tail, from: number, to: number, more = 0.12): string {
  const n = t.mid.length, sum = [0];
  for (let i = 1; i < n; i++) sum.push(sum[i - 1] + Math.hypot(t.mid[i][0] - t.mid[i - 1][0], t.mid[i][1] - t.mid[i - 1][1]));
  const total = sum[n - 1], at = (share: number, side: number): Pt => {
    const s = share * total; let i = 0;
    while (i < n - 2 && sum[i + 1] < s) i++;
    const u = (s - sum[i]) / (sum[i + 1] - sum[i] || 1), a = edgeOf(t, i, side, more), b = edgeOf(t, i + 1, side, more);
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  };
  const hi = Math.min(1, to), L: Pt[] = [at(from, 1)], R: Pt[] = [at(from, -1)];
  for (let i = 0; i < n; i++) if (sum[i] > from * total && sum[i] < hi * total) { L.push(edgeOf(t, i, 1, more)); R.push(edgeOf(t, i, -1, more)); }
  L.push(at(hi, 1)); R.push(at(hi, -1));
  const cap: Pt[] = [];
  if (to > 1) {
    const end = t.mid[n - 1], b = t.mid[n - 2], a = Math.atan2(end[1] - b[1], end[0] - b[0]), r = t.r[n - 1] + more;
    for (let i = 1; i < 8; i++) { const q = a + Math.PI / 2 - (i / 8) * Math.PI; cap.push([end[0] + Math.cos(q) * r, end[1] + Math.sin(q) * r]); }
  }
  return poly([...L, ...cap, ...R.reverse()]);
}

/** Bristling: twice as wide, with a torn edge. */
function zigTail(t: Tail): string {
  const side = (s: number) => t.mid.map((_, i) => edgeOf(t, i, s, t.r[i] * ((i % 2 ? 1.5 : 0.25) * Math.sin(Math.PI * Math.min(0.94, 0.3 + (i / t.mid.length) * 0.66))))).map(([x, y]): Pt => [x, Math.min(0, y)]);
  return poly([...side(1), ...side(-1).reverse()]);
}

export function tailArt(id: CatId, t: Tail, zig: boolean, edge?: string): Art {
  const look = TRACED[id].tail;
  if (zig) { const d = zigTail(t); return [fill(d, look.color), look.bands.length ? group(look.bands.map(([a, b, c]) => fill(band(t, a, b, 9), c)), undefined, { clip: d }) : null]; }
  return [edge ? fill(tailPath(t, 1), edge) : null, fill(tailPath(t), look.color), ...look.bands.map(([a, b, c]) => fill(band(t, a, b), c))];
}
