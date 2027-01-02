import type { Art, Node, Pt } from './draw.ts';

/**
 * Makes a still picture out of as few parts as possible. On a phone every shape is a view of its own, which takes time to
 * build, so a page with ten lands on it would open late. Here groups are worked out, shapes outside the picture are left
 * out, and shapes of one colour are cut in one go. The picture looks the same.
 */
type M = [number, number, number, number, number, number];
type Box = [number, number, number, number];
/** One contour: the first point, then curves. A straight edge is a curve with its two middle points on the ends. */
type Loop = { from: Pt; to: (Pt | [Pt, Pt, Pt])[]; shut: boolean };
type Bit = { node: Node; box: Box; style: string; loops: Loop[]; over: boolean };
type Run = { bits: Bit[]; box: Box };

const ONE: M = [1, 0, 0, 1, 0, 0];
const r2 = (v: number) => Math.round(v * 100) / 100;
const mul = (a: M, b: M): M => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const put = (m: M, [x, y]: Pt): Pt => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

/** Reads a transform. Only the three kinds that the drawings use. */
function matrix(t: string | undefined): M {
  let m = ONE;
  for (const [, what, inside] of (t ?? '').matchAll(/(\w+)\(([^)]*)\)/g)) {
    const [a, b] = inside.split(/[\s,]+/).filter(Boolean).map(Number);
    if (what === 'translate') m = mul(m, [1, 0, 0, 1, a, b ?? 0]);
    else if (what === 'scale') m = mul(m, [a, 0, 0, b ?? a, 0, 0]);
    else if (what === 'rotate') { const k = (a * Math.PI) / 180; m = mul(m, [Math.cos(k), Math.sin(k), -Math.sin(k), Math.cos(k), 0, 0]); } else throw new Error(`No ${what} in drawings`);
  }
  return m;
}

/** Part of an oval as curves: one for a small bow, and one for every quarter of a bigger turn. */
function bow(cx: number, cy: number, rx: number, ry: number, tilt: number, a0: number, turn: number): [Pt, Pt, Pt][] {
  const wide = Math.abs(turn), parts = wide < Math.PI * 0.75 ? 1 : Math.ceil(wide / (Math.PI / 2) - 1e-6), step = turn / parts, k = (4 / 3) * Math.tan(step / 4), c = Math.cos(tilt), s = Math.sin(tilt);
  const at = (x: number, y: number): Pt => [cx + c * x * rx - s * y * ry, cy + s * x * rx + c * y * ry];
  return Array.from({ length: parts }, (_, i) => {
    const a = a0 + step * i, b = a + step, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    return [at(ca - k * sa, sa + k * ca), at(cb + k * sb, sb - k * cb), at(cb, sb)];
  });
}

/** An arc the way a path writes it, by its two ends. */
function arc([x1, y1]: Pt, rx: number, ry: number, deg: number, large: number, sweep: number, [x2, y2]: Pt): (Pt | [Pt, Pt, Pt])[] {
  if (!rx || !ry || (x1 === x2 && y1 === y2)) return [[x2, y2]];
  const tilt = (deg * Math.PI) / 180, c = Math.cos(tilt), s = Math.sin(tilt), dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, x = c * dx + s * dy, y = c * dy - s * dx;
  const grow = Math.max(1, Math.sqrt((x / rx) ** 2 + (y / ry) ** 2)), a = rx * grow, b = ry * grow;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (a * a * b * b - a * a * y * y - b * b * x * x) / (a * a * y * y + b * b * x * x))), u = (k * a * y) / b, v = (-k * b * x) / a;
  const from = Math.atan2((y - v) / b, (x - u) / a), to = Math.atan2((-y - v) / b, (-x - u) / a);
  let turn = to - from;
  if (sweep && turn < 0) turn += 2 * Math.PI;
  if (!sweep && turn > 0) turn -= 2 * Math.PI;
  return bow(c * u - s * v + (x1 + x2) / 2, s * u + c * v + (y1 + y2) / 2, a, b, tilt, from, turn);
}

const TAKES: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, T: 2, A: 7, Z: 0 };
/** Reads a path into contours. */
function read(d: string): Loop[] {
  const all = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g) ?? [], loops: Loop[] = [];
  let i = 0, what = '', at: Pt = [0, 0], now: Loop | null = null, knob: Pt | null = null;
  while (i < all.length) {
    if (/[a-zA-Z]/.test(all[i])) what = all[i++];
    const up = what.toUpperCase(), near = what !== up, n = TAKES[up];
    if (n === undefined) throw new Error(`No ${what} in drawings`);
    if (up === 'Z') { if (now) { now.shut = true; at = now.from; } what = ''; continue; }
    const v = all.slice(i, i + n).map(Number), p = (k: number): Pt => (near ? [at[0] + v[k], at[1] + v[k + 1]] : [v[k], v[k + 1]]);
    i += n;
    // A T carries the last bend on: its middle point is the mirror of the one before.
    const q: Pt = up === 'Q' ? p(0) : knob ? [2 * at[0] - knob[0], 2 * at[1] - knob[1]] : at;
    knob = up === 'Q' || up === 'T' ? q : null;
    if (up === 'M') { at = p(0); now = { from: at, to: [], shut: false }; loops.push(now); what = near ? 'l' : 'L'; continue; }
    // After a closed contour, drawing goes on from where it began.
    if (!now || now.shut) { now = { from: at, to: [], shut: false }; loops.push(now); }
    if (up === 'L') now.to.push((at = p(0)));
    else if (up === 'H') now.to.push((at = [near ? at[0] + v[0] : v[0], at[1]]));
    else if (up === 'V') now.to.push((at = [at[0], near ? at[1] + v[0] : v[0]]));
    else if (up === 'C') { const c: [Pt, Pt, Pt] = [p(0), p(2), p(4)]; now.to.push(c); at = c[2]; } else if (up === 'Q' || up === 'T') {
      const e = p(up === 'Q' ? 2 : 0), to = (a: Pt): Pt => [a[0] + (2 / 3) * (q[0] - a[0]), a[1] + (2 / 3) * (q[1] - a[1])];
      now.to.push([to(at), to(e), e]); at = e;
    } else { const e = p(5); now.to.push(...arc(at, Math.abs(v[0]), Math.abs(v[1]), v[2], v[3], v[4], e)); at = e; }
  }
  return loops.filter((l) => l.to.length);
}

const known = new Map<string, Loop[]>();
/** The same few hundred shapes come back on every card and cover. */
const readOnce = (d: string) => { let l = known.get(d); if (!l) { if (known.size > 2000) known.clear(); known.set(d, (l = read(d))); } return l; };
const straight = (s: Pt | [Pt, Pt, Pt]): s is Pt => typeof s[0] === 'number';
const placed = (l: Loop, m: M): Loop => ({ from: put(m, l.from), to: l.to.map((s) => (straight(s) ? put(m, s) : [put(m, s[0]), put(m, s[1]), put(m, s[2])])), shut: l.shut });
const write = (l: Loop) => {
  let d = `M${r2(l.from[0])} ${r2(l.from[1])}`;
  for (const s of l.to) d += straight(s) ? `L${r2(s[0])} ${r2(s[1])}` : `C${r2(s[0][0])} ${r2(s[0][1])} ${r2(s[1][0])} ${r2(s[1][1])} ${r2(s[2][0])} ${r2(s[2][1])}`;
  return l.shut ? `${d}Z` : d;
};
function boxOf(loops: Loop[], fat: number): Box {
  let a = Infinity, b = Infinity, c = -Infinity, e = -Infinity;
  const see = ([x, y]: Pt) => { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > e) e = y; };
  for (const l of loops) { see(l.from); for (const s of l.to) if (straight(s)) see(s); else s.forEach(see); }
  return [a - fat, b - fat, c + fat, e + fat];
}
const meet = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const both = (a: Box, b: Box): Box => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];

/** Twice the area inside, with a sign that tells which way round it was drawn. */
const spin = (l: Loop) => {
  let sum = 0, [x, y] = l.from;
  const go = ([u, v]: Pt) => { sum += x * v - u * y; x = u; y = v; };
  for (const s of l.to) if (straight(s)) go(s); else s.forEach(go);
  go(l.from);
  return sum;
};
/** The same contour the other way round. */
const back = (l: Loop): Loop => {
  const ends = [l.from, ...l.to.map((s) => (straight(s) ? s : s[2]))], to: Loop['to'] = [];
  for (let i = l.to.length - 1; i >= 0; i--) { const s = l.to[i]; to.push(straight(s) ? ends[i] : [s[1], s[0], ends[i]]); }
  return { from: ends[ends.length - 1], to, shut: l.shut };
};

const solid = (c: string) => !/^rgba|^hsla|^#(.{4}|.{8})$/i.test(c);
const clear = (c: string | undefined) => !c || c === 'none';

/** Shapes, one after another as they lie, with every group worked into them. */
function bits(art: Art, m: M, see: Box | null, least: number, out: Bit[]): void {
  for (const n of art) {
    if (!n) continue;
    if (n.k === 'g') {
      const to = mul(m, matrix(n.t));
      // A see-through group is one sheet, and a cut-out has its own edge. Both stay groups.
      if (n.clip || (n.o !== undefined && n.o < 1)) {
        const edge = n.clip ? readOnce(n.clip).map((l) => placed(l, to)) : null, hole = edge && boxOf(edge, 0);
        if (hole && see && !meet(hole, see)) continue;
        const c = flatIn(n.c, to, hole ?? see, least);
        if (c.runs.length) out.push({ node: { k: 'g', o: n.o, clip: edge ? edge.map(write).join('') : undefined, c: c.runs.map(joined) }, box: hole ?? c.box, style: '', loops: [], over: false });
      } else bits(n.c, to, see, least, out);
      continue;
    }
    if (n.k === 't') {
      const wide = n.text.length * n.size, box = boxOf([placed({ from: [n.x - wide / 2, n.y - n.size], to: [[n.x + wide / 2, n.y - n.size], [n.x + wide / 2, n.y + n.size / 2], [n.x - wide / 2, n.y + n.size / 2]], shut: true }, m)], 0);
      if (!see || meet(box, see)) out.push({ node: { k: 'g', t: `matrix(${m.map((v) => Math.round(v * 1e4) / 1e4).join(' ')})`, c: [n] }, box, style: '', loops: [], over: false });
      continue;
    }
    const grow = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])), raw = n.k === 'p' ? readOnce(n.d) : [round(n.x, n.y, n.k === 'c' ? n.r : n.rx, n.k === 'c' ? n.r : n.ry)];
    let loops = raw.map((l) => placed(l, m));
    const f = clear(n.f) ? undefined : n.f, s = n.k === 'e' || clear(n.s) ? undefined : n.s, w = s ? (n as { w?: number }).w ?? 1 : 0, thick = r2(w * grow), dash = n.k === 'p' ? n.dash : undefined;
    // Hundreds of stones are one shape. Those outside the picture, or too small to be seen in it, are left out one by one.
    const fat = (w * grow) / 2;
    if (loops.length > 1 && !dash && (see || least)) loops = loops.filter((l) => { const b = boxOf([l], fat); return (!see || meet(b, see)) && (b[2] - b[0] >= least || b[3] - b[1] >= least); });
    const box = boxOf(loops, fat);
    if ((!f && !s) || !loops.length || (see && !meet(box, see))) continue;
    const op = n.o ?? 1, cap = n.k === 'p' ? n.cap : undefined;
    // Solid shapes of one colour may lie over each other. They have to go the same way round, or they would cut holes.
    const over = op === 1 && ((!!f && !s && solid(f) && loops.length === 1) || (!f && !!s && solid(s)));
    if (over && f) loops = spin(loops[0]) < 0 ? [back(loops[0])] : loops;
    const style = dash ? '' : `${f ?? ''}|${s ?? ''}|${thick}|${op}|${cap ?? ''}`;
    out.push({ node: { k: 'p', d: '', f, s, w: s ? thick : undefined, o: op === 1 ? undefined : op, cap, dash: dash?.split(/[\s,]+/).map((v) => r2(Number(v) * grow)).join(' ') }, box, style, loops, over });
  }
}
const round = (x: number, y: number, rx: number, ry: number): Loop => ({ from: [x + rx, y], to: bow(x, y, rx, ry, 0, 0, Math.PI * 2), shut: true });

const joined = ({ bits: [a, ...more] }: Run): Node => (a.node.k === 'p' ? { ...a.node, d: [a, ...more].map((b) => b.loops.map(write).join('')).join('') } : a.node);

/** Lays each shape into the last run of its own look, if nothing in between lies in the way. */
function flatIn(art: Art, m: M, see: Box | null, least: number): { runs: Run[]; box: Box } {
  const all: Bit[] = [], runs: Run[] = [];
  bits(art, m, see, least, all);
  for (const b of all) {
    let home: Run | null = null;
    for (let i = runs.length - 1; i >= 0 && b.style; i--) {
      const r = runs[i], near = meet(r.box, b.box), touch = near && r.bits.some((x) => meet(x.box, b.box));
      if (r.bits[0].style === b.style && (!touch || (b.over && r.bits.every((x) => x.over)))) { home = r; break; }
      if (touch) break;
    }
    if (home) { home.bits.push(b); home.box = both(home.box, b.box); } else runs.push({ bits: [b], box: b.box });
  }
  return { runs, box: all.reduce<Box>((x, b) => both(x, b.box), [Infinity, Infinity, -Infinity, -Infinity]) };
}

/** The same picture in fewer parts. With `view` (as an SVG writes it), what lies outside is left out, and with `least` what is smaller than that. */
export function flat(art: Art, view?: string, least = 0): Art {
  const v = view?.split(/[\s,]+/).map(Number), see: Box | null = v ? [v[0], v[1], v[0] + v[2], v[1] + v[3]] : null;
  return flatIn(art, ONE, see, least).runs.map(joined);
}
