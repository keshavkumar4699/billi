import { C } from '../theme.ts';
import type { CatId, CatSpec } from './cats.ts';
import { bend, bendCurve, fill, group, line, move, oval, poly, toD, zigzag, type Art, type Curve, type Pt } from './draw.ts';
import type { Pose } from './pose.ts';
import { TRACED } from './traced.ts';

/** Everything about one head, measured from the point where it meets her neck. */
export type Head = {
  curve: Curve; d: string;
  ears: { outer: string; inner: string; pivot: Pt; side: 1 | -1 }[];
  marks: [d: string, color: string][];
  nose: string; mouth: string; tip: Pt;
  /** Closed eyes: both ends, the top and underside of the middle, and the roundness of the ends. */
  arcs: number[][]; rounds: number[][]; whisk: number[][];
  /** The middle of her face, and how far it leans in the artwork. */
  mid: Pt; slope: number;
  /** The two corners where her head meets her neck. */
  chin: [Pt, Pt];
};

const heads = new Map<CatId, Head>();
export function headOf(id: CatId): Head {
  let h = heads.get(id);
  if (h) return h;
  const t = TRACED[id], nx = (t.neck[0][0] + t.neck[1][0]) / 2, ny = (t.neck[0][1] + t.neck[1][1]) / 2;
  const off = (x: number, y: number): Pt => [x - nx, y - ny], at = (d: string) => bend(d, off);
  const pts = (d: string): Pt[] => { const n = (d.match(/-?\d*\.?\d+/g) ?? []).map(Number); return n.flatMap((_, i) => (i % 2 ? [] : [off(n[i], n[i + 1])])); };
  const e = t.eyes, curve = bendCurve(t.head, off);
  const arcs = e.k === 'arc' ? e.at.map((a) => [...off(a[0], a[1]), ...off(a[2], a[3]), a[4] - ny, a[5] - ny, a[6]]) : [];
  const rounds = e.k === 'arc' ? [] : e.at.map((a) => [...off(a[0], a[1]), ...(e.k === 'ring' ? [a[2], a[3], a[4] - a[0], a[5] - a[1]] : a.slice(2))]);
  const eyes: Pt[] = e.k === 'arc' ? arcs.map((a) => [(a[0] + a[2]) / 2, (a[1] + a[3]) / 2]) : rounds.map((r) => [r[0], r[1]]);
  const nose = pts(t.nose), low = Math.max(...nose.map((p) => p[1]));
  h = {
    curve, d: toD(curve),
    ears: t.ears.map((ear, i) => {
      const [tip, out, inn] = [ear.tip, ear.out, ear.inn].map((p) => off(...p)), pivot: Pt = [(out[0] + inn[0]) / 2, (out[1] + inn[1]) / 2];
      // The ear runs on below the edge of the head, so no gap opens when it turns.
      const deep = (p: Pt): Pt => [p[0] + (pivot[0] - p[0]) * 0.25, p[1] + 7];
      return { outer: poly([tip, out, deep(out), deep(inn), inn]), inner: poly(ear.tri.map((p) => off(...p))), pivot, side: i ? 1 : -1 };
    }),
    marks: t.headMarks.map(([d, c]) => [at(d), c]), nose: at(t.nose), mouth: t.mouth && at(t.mouth),
    tip: [nose.reduce((s, p) => s + (p[1] > low - 1 ? p[0] : 0), 0) / nose.filter((p) => p[1] > low - 1).length, low],
    chin: [off(...t.neck[0]), off(...t.neck[1])], arcs, rounds, whisk: t.whisk.map((w) => [...off(w[0], w[1]), ...off(w[2], w[3])]),
    mid: [(eyes[0][0] + eyes[1][0]) / 2, (eyes[0][1] + eyes[1][1]) / 2], slope: (Math.atan2(eyes[1][1] - eyes[0][1], eyes[1][0] - eyes[0][0]) * 180) / Math.PI,
  };
  heads.set(id, h);
  return h;
}

const pinch = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Where the parts of her face go when she turns or nods. At rest nothing moves, so it is the artwork's face. */
function turned(cat: CatSpec, h: Head, p: Pose) {
  const k = Math.tanh((p.turn - 0.12) * 0.95) / 0.87, dx = k * cat.hw * 0.3, tight = 1 - 0.2 * Math.abs(k);
  return {
    k, dx, dy: p.nod,
    x: (x: number) => h.mid[0] + dx + (x - h.mid[0]) * tight,
    /** The eye further from us gets narrower. */
    narrow: (side: number) => 1 - Math.max(0, side * k) * 0.3 - Math.max(0, -side * k) * 0.03,
  };
}

const AMBER = C.amber[1];

/** Her eyes. `inside` is cut off at the edge of her head, `over` is not. */
function eyes(cat: CatSpec, h: Head, p: Pose): { inside: Art; over: Art } {
  const inside: Art = [], over: Art = [], t = turned(cat, h, p), e = Math.max(0, p.eye), wide = Math.max(0, e - 1), soft = Math.max(0, 1 - e), look = TRACED[cat.id].eyes;
  if (look.k === 'arc') {
    h.arcs.forEach(([ax, ay, bx, by, top, under, r], i) => {
      // Wide: the arcs jump up and flatten. Soft: they sink and curve deeper.
      const side = i ? 1 : -1, nw = t.narrow(side), cx = (ax + bx) / 2, mid = t.x(cx), base = (ay + by) / 2, depth = 1 - wide * 1.2 + soft * 0.34, drop = -wide * 9 + soft * (p.joy > 0.5 ? -1.2 : 2.8) + t.dy;
      const x0 = mid + (ax - cx) * nw, x1 = mid + (bx - cx) * nw, y0 = ay + drop, y1 = by + drop, in0 = x0 + (x1 - x0) * 0.2, in1 = x1 - (x1 - x0) * 0.2, lift = (v: number) => ((v - base) / 0.75) * depth;
      const c = p.lit > 0.5 ? C.mustard : look.c;
      inside.push({ k: 'p', d: `M${r2(x0)} ${r2(y0)}C${r2(in0)} ${r2(y0 + lift(top))} ${r2(in1)} ${r2(y1 + lift(top))} ${r2(x1)} ${r2(y1)}C${r2(in1)} ${r2(y1 + lift(under))} ${r2(in0)} ${r2(y0 + lift(under))} ${r2(x0)} ${r2(y0)}Z`, f: c, s: c, w: r2(r * 2) });
    });
  } else if (look.k === 'ring') {
    h.rounds.forEach(([x0, y0, R0, r0, ox, oy], i) => {
      const side = i ? 1 : -1, nw = t.narrow(side), x = t.x(x0), y = y0 + t.dy, R = R0 * (1 + wide * 0.16), rx = R * nw;
      if (e < 0.12) {
        // Closed lids on a black face still have to be read.
        const s = p.joy > 0.5 ? -1 : 1;
        inside.push(line(`M${r2(x - rx * 0.82)} ${r2(y)}Q${r2(x)} ${r2(y + 8.4 * s)} ${r2(x + rx * 0.82)} ${r2(y)}`, p.lit > 0.5 ? AMBER : '#C98F22', 2.5));
        return;
      }
      if (p.lit > 0.05) inside.push(oval(x, y, rx + 2.4 * p.lit, R + 2.4 * p.lit, C.amber[2], p.lit));
      inside.push(oval(x, y, rx, R, p.lit > 0.5 ? '#FFC94D' : C.mustard));
      const r = Math.min(R - 1.2, r0 * p.pupil), reach = R - r - 0.5;
      inside.push(oval(x + ox + pinch(p.px, -1, 1) * reach * nw, y + oy + pinch(p.py, -1, 1) * reach, r * nw, r, C.ink));
      if (e < 0.97) {
        // The black lid slides down over the ring.
        const cut = -R + 2 * R * (1 - e), half = Math.sqrt(Math.max(0, (R + 1) ** 2 - cut * cut)) * nw;
        inside.push(
          fill(`M${r2(x - half)} ${r2(y + cut)}A${r2((R + 1) * nw)} ${r2(R + 1)} 0 ${cut > 0 ? 1 : 0} 1 ${r2(x + half)} ${r2(y + cut)}Z`, cat.head),
          line(`M${r2(x - half + 1)} ${r2(y + cut)}L${r2(x + half - 1)} ${r2(y + cut)}`, '#4F4938', 1.2),
        );
      }
    });
  } else if (look.k === 'lids') {
    h.rounds.forEach(([x0, y0, half0, deep, ox, oy, r0], i) => {
      // Half lidded at rest, three quarters at most.
      const side = i ? 1 : -1, nw = t.narrow(side), x = t.x(x0), cy = y0 + t.dy, rx = half0 * nw, open = Math.min(1.5, e), cut = -Math.max(0, open - 1) * 11 + Math.max(0, 1 - open) * deep * 0.86;
      const ry = cut < 0 ? deep * 0.86 : deep, w = rx * Math.sqrt(Math.max(0, 1 - (cut / ry) ** 2)), lid = cy + cut;
      if (open > 0.12) {
        // Below the lid the eye is the artwork's half disc; above it, a flatter one shows as she opens up.
        const d = cut < 0
          ? `M${r2(x - w)} ${r2(lid)}A${r2(rx)} ${r2(ry)} 0 0 0 ${r2(x - rx)} ${r2(cy)}A${r2(rx)} ${r2(deep)} 0 0 0 ${r2(x + rx)} ${r2(cy)}A${r2(rx)} ${r2(ry)} 0 0 0 ${r2(x + w)} ${r2(lid)}Z`
          : `M${r2(x - w)} ${r2(lid)}A${r2(rx)} ${r2(deep)} 0 0 0 ${r2(x + w)} ${r2(lid)}Z`;
        inside.push(group([fill(d, '#FFF8E8'), oval(x + (ox + p.px * 6) * nw, cy + oy + p.py * 2.6 - wide * 2.2, r0 * Math.min(1.16, p.pupil) * nw, r0 * Math.min(1.16, p.pupil), C.ink)], undefined, { clip: d }));
      }
      if (p.lit > 0.5) inside.push(line(`M${r2(x - w)} ${r2(lid + 1.9)}L${r2(x + w)} ${r2(lid + 1.9)}`, AMBER, 2.2));
      const bar = Math.max(w, 8 * nw);
      inside.push(line(open > 0.12 ? `M${r2(x - bar)} ${r2(lid)}L${r2(x + bar)} ${r2(lid)}` : `M${r2(x - bar)} ${r2(lid - 3)}Q${r2(x)} ${r2(lid + (p.joy > 0.5 ? -9 : 3))} ${r2(x + bar)} ${r2(lid - 3)}`, '#2A1A10', 1.7));
    });
  } else {
    // The glasses slip down her nose, tilt forward when her eyes are soft, and never come off.
    const y = t.dy + wide * 9 + soft * 2.2, lens = h.rounds.map(([x0, y0, r], i) => {
      const side = i ? 1 : -1, nw = t.narrow(side), inner = t.x(x0 - side * r);
      return { x: inner + side * r * nw, y: y0 + y, rx: r * nw, r: r * (1 - soft * 0.08), side };
    });
    const [l, r] = lens, from = l.x + l.rx, to = r.x - r.rx, arms = look.arms.map((a) => a.map((v, j) => (j % 2 ? v + (h.rounds[0][1] - look.at[0][1]) : v + (h.rounds[0][0] - look.at[0][0]))));
    over.push(
      line(`M${r2(from - 0.6)} ${r2(l.y - 0.4)}C${r2(from + (to - from) * 0.28)} ${r2(l.y - 2.4)} ${r2(from + (to - from) * 0.72)} ${r2(r.y - 4.2)} ${r2(to + 0.6)} ${r2(r.y - 2.2)}`, '#171612', 1.6),
      line(`M${r2(arms[0][0])} ${r2(arms[0][1] + y * 0.4)}L${r2(l.x - l.rx + 0.6)} ${r2(l.y - 2)}M${r2(r.x + r.rx - 0.6)} ${r2(r.y + 0.3)}L${r2(arms[1][2])} ${r2(arms[1][3] + y * 0.4)}`, '#171612', 1.2),
      ...lens.flatMap((q): Art => [
        oval(q.x, q.y, q.rx, q.r, '#171612'),
        p.lit > 0.05 ? fill(`M${r2(q.x - q.rx * 0.5)} ${r2(q.y + 6)}L${r2(q.x + q.rx * 0.2)} ${r2(q.y - 8)}L${r2(q.x + q.rx * 0.5)} ${r2(q.y - 7)}L${r2(q.x - q.rx * 0.2)} ${r2(q.y + 8)}Z`, AMBER, p.lit) : null,
      ]),
    );
  }
  return { inside, over };
}

const r2 = (v: number) => Math.round(v * 100) / 100;

function whiskers(cat: CatSpec, h: Head, p: Pose): string {
  const t = turned(cat, h, p), lift = p.whisk * 5;
  return h.whisk.map(([x0, y0, x1, y1], i) => {
    // Each one is rooted in her cheek and points outward.
    const side = x0 + x1 < 2 * h.mid[0] ? -1 : 1, [ax, ay, bx, by] = side < 0 ? [x1, y1, x0, y0] : [x0, y0, x1, y1], row = i % 3, far = side * t.k > 0 ? side * t.k : 0;
    const x = ax + t.dx * (0.9 - far * 0.35), y = ay + t.dy * 0.8, reach = 1 - far * 0.22;
    return `M${r2(x)} ${r2(y)}L${r2(x + (bx - ax) * reach - t.dx * 0.12)} ${r2(y + (by - ay) - [1, 0.55, 0.2][row] * lift)}`;
  }).join('');
}

/** Bare shapes of her face that sit over the head: nose, mouth, blush, tears. */
function middle(cat: CatSpec, h: Head, p: Pose): Art {
  const t = turned(cat, h, p), dx = t.dx * 1.16, dy = t.dy * 1.1, f = (x: number, y: number): Pt => [x + dx, y + dy], out: Art = [];
  const [tx, ty] = f(...h.tip), look = TRACED[cat.id], eyeY = h.mid[1] + t.dy;
  out.push(fill(bend(h.nose, f), cat.id === 'C2' ? look.color.leg : cat.id === 'C4' ? '#5B2D17' : C.ink));
  if (p.mouth > 0.05) { const m = p.mouth; out.push(fill(`M${r2(tx - 5.4 * m)} ${r2(ty + 1.6)}L${r2(tx + 5.4 * m)} ${r2(ty + 1.6)}L${r2(tx)} ${r2(ty + 1.6 + 9.4 * m)}Z`, C.orange)); }
  else if (h.mouth) out.push(line(bend(h.mouth, f), cat.id === 'C4' ? '#5B2D17' : C.ink, 0.85));
  const ex = Math.abs((h.arcs[1] ?? h.rounds[1])[0] - (h.arcs[0] ?? h.rounds[0])[0]) / 2;
  if (p.flush > 0.05) out.push(oval(h.mid[0] + t.dx - ex - 4, ty - 0.5, 5.6, 3.8, C.orange, p.flush * 0.85), oval(h.mid[0] + t.dx + ex + 4, ty - 1.5, 5.6, 3.8, C.orange, p.flush * 0.85));
  if (p.tear > 0.05) {
    const x = h.mid[0] + t.dx - ex, y = eyeY + 11 + p.tear * 14;
    out.push(fill(`M${r2(x)} ${r2(y - 5)}Q${r2(x + 4.4)} ${r2(y + 1)} ${r2(x)} ${r2(y + 4)}Q${r2(x - 4.4)} ${r2(y + 1)} ${r2(x)} ${r2(y - 5)}Z`, C.pale, Math.min(1, (1.05 - p.tear) * 5)));
  }
  return out;
}

/** The parts of her face in drawing order. Everything is relative to her neck. */
export function face(cat: CatSpec, p: Pose, night: boolean): { under: Art; marks: Art[number]; inside: Art; over: Art } {
  const h = headOf(cat.id), w = whiskers(cat, h, p), outer = night ? '#E9DFC6' : C.ink, e = eyes(cat, h, p), dark = !!cat.whiskerIn, t = turned(cat, h, p);
  return {
    // On a dark face whiskers go pale, so the black part is drawn behind the head.
    under: dark ? [line(w, outer, 0.85)] : [],
    marks: h.marks.length ? group(h.marks.map(([d, c]) => fill(d, c)), t.dx || t.dy ? move(t.dx * (cat.id === 'C6' ? 1.1 : 0.7), t.dy * (cat.id === 'C6' ? 1.05 : 0.5)) : undefined) : null,
    inside: [
      dark ? line(w, cat.whiskerIn!, 0.85) : null, ...e.inside,
    ],
    // The tuxedo cat's chin runs straight on into her chest.
    over: [cat.id === 'C6' ? line(`M${r2(h.chin[0][0] + 1)} ${r2(h.chin[0][1])}L${r2(h.chin[1][0] - 1)} ${r2(h.chin[1][1])}`, '#F8E6C2', 2.4) : null, ...middle(cat, h, p), dark ? null : line(w, outer, 0.85), ...e.over],
  };
}

export function ears(cat: CatSpec, p: Pose): { outer: string; inner: string; turn: string }[] {
  const h = headOf(cat.id), k = turned(cat, h, p).k;
  return h.ears.map((e) => ({
    outer: e.outer, inner: e.inner,
    turn: `${k ? `translate(${r2(-k * 1.6)} 0) ` : ''}rotate(${r2(e.side * (e.side < 0 ? p.earL : p.earR))} ${r2(e.pivot[0])} ${r2(e.pivot[1])})`,
  }));
}

export const headPath = (id: CatId, zig: number) => (zig ? zigzag(headOf(id).curve, 2.6 * zig) : headOf(id).d);
