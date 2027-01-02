import { C } from '../theme.ts';
import { bodySize, bodyTall, outline, reachOf, torso } from './bodies.ts';
import { CATS, type CatId } from './cats.ts';
import { coatArt, headWear, hood, neckWear, pack, type Item } from './clothes.ts';
import { bendCurve, dot, fill, flatten, group, line, move, outline as edgeOf, zigzag, type Art, type Pt } from './draw.ts';
import { ears, face, headOf, headPath } from './face.ts';
import { grain, GRAIN } from './grain.ts';
import { HOME, type Pose } from './pose.ts';
import { tailArt, tailLine, tailPath } from './tail.ts';
import { TRACED } from './traced.ts';

export { pack, type Item };
export type Look = {
  /** 0 kitten, 1 young, 2 grown. Fractions are used while she grows. */
  stage: number;
  wear?: Item[];
  /** Dark surroundings: whiskers turn pale so they don't vanish. */
  night?: boolean;
  /** Only her head, with the middle of her face at 0, 0. */
  head?: boolean;
};

const r2 = (v: number) => Math.round(v * 100) / 100;

/** Mixes a colour toward pale paper, for a weak cat. */
function wash(hex: string, t: number) {
  const a = parseInt(hex.slice(1), 16), b = 0xd9d8ce;
  const mix = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t);
  return `#${((1 << 24) | (mix(16) << 16) | (mix(8) << 8) | mix(0)).toString(16).slice(1)}`;
}
function washArt(art: Art, t: number): Art {
  return art.map((n) => {
    if (!n) return n;
    if (n.k === 'g') return { ...n, c: washArt(n.c, t) };
    const c = { ...n } as { f?: string; s?: string };
    if (c.f?.startsWith('#')) c.f = wash(c.f, t);
    if (c.s?.startsWith('#')) c.s = wash(c.s, t);
    return c as typeof n;
  });
}

/** The middle of her face in scene units, height above the floor, so props can follow it. */
export function faceAt(id: CatId, p: Pose, stage: number): Pt {
  const t = torso(CATS[id], p, stage), reach = reachOf(p, stage), m = headOf(id).mid, a = ((p.tilt + t.headRot) * Math.PI) / 180, s = t.headScale;
  const mx = m[0] * s, my = (m[1] + 2) * s;
  const x = (t.neck[0] + p.hx * reach + mx * Math.cos(a) - my * Math.sin(a)) * p.s * p.flip, y = (t.neck[1] + p.hy * reach + mx * Math.sin(a) + my * Math.cos(a)) * p.s;
  const r = (p.rot * Math.PI) / 180;
  return [p.x + x * Math.cos(r) - y * Math.sin(r), p.y - (x * Math.sin(r) + y * Math.cos(r))];
}

/** Her head as bare shapes, for marks printed in one colour. The eyes are the middle and size of each ring, and `mid` is the point `faceAt` gives. */
export function headShapes(id: CatId): { head: string; ears: [outer: string, inner: string][]; eyes: [x: number, y: number, r: number][]; mid: Pt } {
  const h = headOf(id), eyes = h.arcs.length ? h.arcs.map((a): [number, number, number] => [(a[0] + a[2]) / 2, (a[1] + a[3]) / 2, 9]) : h.rounds.map((r): [number, number, number] => [r[0], r[1], r[2]]);
  return { head: h.d, ears: h.ears.map((e) => [e.outer, e.inner]), eyes, mid: [h.mid[0], h.mid[1] + 2] };
}

/** Her height in this pose, floor to ear tips, before scaling. Useful for framing. */
export const standingHeight = (id: CatId, stage: number) => CATS[id].h * bodyTall(stage) - Math.min(...TRACED[id].ears.map((e) => e.tip[1])) - CATS[id].h;

/** Draws her with the floor at y = 0 and her base centred on x = 0. */
export function drawCat(id: CatId, p: Pose, look: Look): Art {
  const cat = CATS[id], wear = look.wear ?? [], t = torso(cat, p, look.stage), g = bodySize(look.stage), sit = p.body === 'sit';
  const rough = p.zig ? 4.2 : p.wet > 0.3 ? 1.7 * p.wet : 0, bodyD = rough ? zigzag(t.curve, rough) : outline(t.curve);
  const hd = headPath(id, p.zig ? 1.2 : p.wet > 0.3 ? 0.6 : 0), reach = reachOf(p, look.stage);
  const hx = t.neck[0] + p.hx * reach, hy = t.neck[1] + p.hy * reach, mid = headOf(id).mid, headT = look.head ? move(-mid[0], -mid[1] - 2, p.tilt) : move(hx, hy, p.tilt + t.headRot, t.headScale);
  const earList = ears(cat, p), line1 = tailLine(id, p, { ...t.tail, size: g }), over = line1.front;
  const tail = tailArt(id, line1, !!p.zig, over && p.tk > 0.5 ? cat.shade : undefined);
  const coat = coatArt(id, wear, t, p, g), f = face(cat, p, !!look.night);

  // The fill rises through body and head like water in a glass.
  const total = -t.neck[1] + cat.hh * 1.4, level = p.fill * total;
  const water = (base: number) => p.fill > 0.01 ? fill(`M-90 ${r2(base - level)}Q-30 ${r2(base - level - 1.5)} 0 ${r2(base - level)}T90 ${r2(base - level)}L90 40L-90 40Z`, C.mustard, 0.94) : null;

  const rings: Art = p.glow > 0.02 ? [0, 1, 2].map((i) => {
    const r = [18, 12, 6.5][i] * Math.min(1, Math.max(0, p.glow - [1.2, 0.5, 0][i]) * [0.75, 1.1, 2][i]);
    return r > 0.4 ? dot(t.belly[0], t.belly[1], r * (0.6 + 0.4 * g), C.amber[i]) : null;
  }) : [];
  const edge = p.edge > 0.02 ? group([
    line(bodyD, C.amber[1], 8 * p.edge), fill(tailPath(line1, 4 * p.edge), C.amber[1]),
    group([line(hd, C.amber[1], 8 * p.edge), ...earList.map((e) => group([line(e.outer, C.amber[1], 8 * p.edge)], e.turn))], headT),
  ]) : null;
  const halo: Art = p.halo > 0.02 ? [2, 1, 0].map((i) => {
    const r = [52, 70, 88][i] * Math.min(1, Math.max(0, p.halo - i));
    return r > 1 ? dot(t.neck[0], t.neck[1] * 0.72, r, C.amber[2 - i], i === 2 ? 0.55 : i === 1 ? 0.75 : 0.95) : null;
  }) : [];

  const body: Art = [fill(bodyD, cat.body), group([water(0), ...t.marks, group(t.paper, t.stretch)], undefined, { clip: rough ? bodyD : outline(bendCurve(t.curve, (x, y) => [x * 1.01, y])) })];

  const collar: Art = [], neckAt = move(hx, hy, t.slope + p.tilt * 0.35);
  if (t.collar !== 'none' && !coat) {
    const w = t.n + 1.1, lift = t.collar === 'band' ? 0 : 3;
    collar.push(group([
      t.collar === 'band' && fill(`M${r2(-w)} -0.6C${r2(-w * 0.5)} 2.6 ${r2(w * 0.5)} 2.6 ${r2(w)} -0.6L${r2(w + 0.3)} 4.6C${r2(w * 0.5)} 8 ${r2(-w * 0.5)} 8 ${r2(-w - 0.3)} 4.6Z`, C.collar),
      !p.behind && group([
        { k: 'c', x: 0, y: 0.6, r: 1.7, s: '#8A6A2C', w: 0.9 },
        fill('M-3.9 2.9Q-3.9 1.8 -2.7 1.8L2.7 1.8Q3.9 1.8 3.9 2.9L3.9 8.2Q3.9 10.4 0 10.8Q-3.9 10.4 -3.9 8.2Z', C.brass), line('M-1.9 5.2L1.9 4.9M-1.9 7.4L1 7.2', '#94712B', 0.75),
      ], move(0.6, 5.4 - lift, p.tag - t.slope)),
    ], neckAt));
  }

  const head: Art = [group([
    ...f.under,
    coat && wear.includes('raincoat') ? group(hood(id)) : null,
    ...earList.map((e) => group([fill(e.outer, cat.ear), p.behind ? null : fill(e.inner, cat.earIn)], e.turn)),
    fill(hd, cat.head),
    group([p.fill > 0.01 ? water(-t.neck[1]) : null, p.behind ? (id === 'C3' || id === 'C4' ? group([f.marks], move(headOf(id).mid[0] * 2, 0, 0, -1, 1)) : null) : f.marks, group(grain(`${id}head`, headOf(id).curve, cat.grain, { light: Math.round(GRAIN[id].light * 0.3), dark: Math.round(GRAIN[id].dark * 0.22) })), ...(p.behind ? [] : f.inside)], undefined, { clip: hd }),
    ...(p.behind ? [] : f.over), ...headWear(id, wear, p.tilt),
  ], headT)];

  if (look.head) return head;

  const arm: Art = p.paw > 0.03 ? (() => {
    // High reaches start from the shoulder, low ones from the elbow.
    const high = Math.max(0, Math.min(1, ((-p.pawY * reach) / -t.neck[1] - 0.35) * 1.6)), side = Math.sign(p.pawX - t.belly[0]) || 1;
    const from: Pt = sit ? [t.belly[0] + side * (3 + high * 9), t.neck[1] * (0.4 + 0.22 * high)] : [t.neck[0] + 8, t.neck[1] * 0.5], rest: Pt = [from[0], -5];
    const to: Pt = [rest[0] + (p.pawX - rest[0]) * p.paw, rest[1] + (p.pawY * (sit ? reach : 1) - rest[1]) * p.paw], bend: Pt = [(from[0] + to[0]) / 2 + side * (high * 17 + 3), (from[1] + to[1]) / 2 + 5 + high * 12];
    const d = `M${r2(from[0])} ${r2(from[1])}Q${r2(bend[0])} ${r2(bend[1])} ${r2(to[0])} ${r2(to[1])}`, w = 11 * (0.72 + 0.28 * g);
    return [line(d, cat.shade, w + 2.4), dot(to[0], to[1], w * 0.6 + 1.2, cat.shade), line(d, coat?.color ?? cat.body, w), dot(to[0], to[1], w * 0.6, cat.body)];
  })() : [];

  const blanket: Art = p.blanket > 0.05 ? (() => {
    const box = flatten(t.curve, 4), x0 = Math.min(...box.map((q) => q[0])) - 7, x1 = Math.max(...box.map((q) => q[0])) + 7, top = t.neck[1] * (0.25 + 0.7 * Math.min(1, p.blanket)) - 2, cx = t.neck[0];
    const d = sit
      ? `M${r2(x0)} 0C${r2(x0 - 2)} ${r2(top * 0.4)} ${r2(cx - 26)} ${r2(top * 0.8)} ${r2(cx - 21)} ${r2(top)}Q${r2(cx)} ${r2(top + 9)} ${r2(cx + 21)} ${r2(top)}C${r2(cx + 30)} ${r2(top * 0.8)} ${r2(x1 + 2)} ${r2(top * 0.4)} ${r2(x1)} 0Z`
      : `M${r2(x0 + 14)} 0C${r2(x0 + 10)} ${r2(top * 0.9)} ${r2(cx - 2)} ${r2(top * 1.25 - 10)} ${r2(cx + 22)} ${r2(top * 1.2 - 12)}C${r2(x1 - 14)} ${r2(top * 1.1 - 16)} ${r2(x1 + 6)} ${r2(top * 0.6)} ${r2(x1 + 2)} 0Z`;
    // A cream cat gets slate-blue wool, so she doesn't vanish into it.
    const [wool, band, thin] = id === 'C1' || id === 'C3' ? ['#7C919A', C.cream, C.mustard] : ['#F6DDA9', C.mustard, C.orange];
    const knit = Array.from({ length: 5 }, (_, i) => `M${r2(x0)} ${r2(-32 - i * 15)}Q${r2(cx)} ${r2(-25 - i * 15)} ${r2(x1)} ${r2(-32 - i * 15)}`).join('');
    return [fill(d, wool), group([line(knit, thin, 1.2, { o: 0.5, dash: '5 5' }), line(`M${r2(x0)} -7L${r2(x1)} -7M${r2(x0)} -14L${r2(x1)} -14`, band, 2.8), line(`M${r2(x0)} -21L${r2(x1)} -21`, thin, 1.8)], undefined, { clip: d })];
  })() : [];

  const carried: Art = wear.includes('pack') && p.body === 'walk'
    ? [line(`M${r2(8 * g)} ${r2(-66 * g * p.h)}Q${r2(19 * g)} ${r2(-46 * g)} ${r2(6 * g)} ${r2(-28 * g)}`, id === 'C1' || id === 'C4' ? '#465056' : '#D08A10', 4 * g), group(pack(id), move(-16 * g, (-64 - Math.abs(p.step) * 1.5) * g * p.h, -4 + p.step * 2.5, g * 0.94))] : [];

  let all: Art = [
    ...halo, edge,
    ...(over ? [] : tail),
    ...t.back, ...body, ...t.front, ...(coat ? coat.art : []),
    ...carried, ...blanket, ...rings,
    ...(over ? tail : []),
    ...collar,
    group(neckWear(wear, t.n, p.tag * 0.5 + p.lean * 0.6, id, -hy), neckAt),
    ...(p.body === 'back' || p.pawY < hy ? [...arm, ...head] : [...head, ...arm]),
  ];
  if (p.paw > 0.03 && p.pawY < hy) all = [...all, ...arm];
  if (p.pale > 0.02) all = washArt(all, p.pale * 0.24);
  return [group(all, `${move(p.x, -p.y, p.rot, p.s * p.flip, p.s)}`, p.o < 1 ? { o: p.o } : {})];
}

/** Her at rest, for anything that needs one still picture. */
export const portrait = (id: CatId, stage = 2, wear: Item[] = []): Art => drawCat(id, HOME, { stage, wear });

/** Her face as a sticker with a white edge, for a tab, a path or a note from her. It fits a box from -50 to 50. */
export function headSticker(id: CatId, look: Look, p: Partial<Pose> = {}, edge: string | null = C.white): Art {
  const h = headShapes(id), m = headOf(id).mid, all = [h.head, ...h.ears.map((e) => e[0])];
  // How far she reaches around the middle of her face, ears and chin included.
  const at = all.flatMap((d) => [...d.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map((q): Pt => [Number(q[1]) - m[0], Number(q[2]) - m[1] - 2])), top = Math.min(...at.map((q) => q[1])), foot = Math.max(...at.map((q) => q[1])), half = Math.max(...at.map((q) => Math.abs(q[0])));
  // A hood would hide the edge. A hat needs room above her ears.
  const wear = (look.wear ?? []).filter((w) => w === 'hat' || w === 'bobble' || w === 'shades'), tall = wear.includes('bobble') ? 0.82 : wear.includes('hat') ? 0.92 : 1, s = Math.min(86 / (foot - top), 46 / half) * tall;
  const art = drawCat(id, { ...HOME, turn: 0, ...p }, { ...look, wear, head: true }), w = 6.5 / s;
  return [group([edge ? group([...all.map((d) => fill(d, edge)), ...all.map((d) => line(d, edge, w * 2)), ...edgeOf(headWear(id, wear, 0), edge, w)], move(-m[0], -m[1] - 2)) : null, ...art], move(0, (-(top + foot) / 2) * s + (1 - tall) * 44, 0, s))];
}
