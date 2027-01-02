import { C } from '../../theme.ts';
import type { SetLook } from '../sets.ts';
import { dot, fill, group, line, oval, type Art, type Pt } from '../draw.ts';
import { Heap, at, blob, block, bows, cloud, courses, dashes, dice, grass, halo, ivy, leaf, mix, rough, shape, smooth, steps, stroke, ticks, veins, type Dice } from './craft.ts';
import { pot } from './home.ts';
import { AIRS, petals, tree, type Air } from './outside.ts';

const INK = C.ink, WIDE = 720;
/** The edge of a hill or a bank of light, from one side of the picture to the other, closed along `low`. */
const ridge = (r: Dice, y: number, by: number, gap: number, low: number): string => `M${at(-2000, low)}L${at(-2000, y)}L${smooth(steps(-WIDE - 180, WIDE + 180, gap).map((x): Pt => [x + r.off(gap * 0.2), y + r.off(by)]), false).slice(1)}L${at(2000, y)}L${at(2000, low)}Z`;

/** Everything above the land: the light, the clouds, and what flies. */
function heavens(look: SetLook, a: Air): Art {
  const r = dice(201), w = look.weather, h = new Heap(), wet = w === 'rain', out: Art = [fill(block(-2000, -40, 2000, 1500), a.sky[0]), fill(ridge(r, 420, 16, 170, 0), a.sky[1]), fill(ridge(r, 290, 14, 190, 0), a.sky[2])];
  if (w === 'summer') {
    const [x, y] = [-132, 408];
    out.push(...halo(x, y, 128, C.amber[1], 0.2, 3), dot(x, -y, 58, C.mustard), line(Array.from({ length: 20 }, (_, i) => { const g = (i / 20) * Math.PI * 2, e = i % 2 ? 82 : 92; return stroke([x + Math.cos(g) * 69, y + Math.sin(g) * 69], [x + Math.cos(g) * e, y + Math.sin(g) * e]); }).join(''), C.mustard, 4.4), line(ticks(r, x - 18, y + 14, 3, 7, 7) + ticks(r, x + 16, y - 20, 3, 7, 7) + ticks(r, x + 20, y + 20, 2, 6, 7), '#F7C254', 2.2));
  }
  const many: [number, number, number, number][] = wet ? [[-210, 440, 150, 54], [30, 474, 170, 60], [-470, 470, 190, 66], [300, 500, 180, 60], [-90, 560, 210, 70], [190, 640, 200, 70], [-330, 660, 210, 76], [540, 560, 200, 66], [-640, 560, 190, 64], [20, 760, 260, 80]]
    : w === 'summer' ? [[36, 484, 74, 24], [-430, 500, 110, 34], [330, 560, 100, 30], [-20, 640, 96, 28]] : [[-190, 424, 84, 32], [44, 492, 74, 27], [-430, 470, 112, 40], [330, 540, 110, 38], [-120, 604, 100, 34], [120, 700, 110, 36], [-360, 720, 120, 40], [560, 640, 130, 42]];
  for (const [x, y, s, t] of many) {
    h.cut(a.cloud, cloud(r, x, y, s, t, 8)); h.cut(wet ? a.shade : mix(a.cloud, '#FFFFFF', 0.6), cloud(r, x + s * 0.14 * (wet ? 1 : -1), y + t * (wet ? 0.02 : 0.24), s * 0.6, t * 0.56, 6)); h.ink(a.shade, 2, dashes(r, 5, x - s * 0.66, x + s * 0.7, y + t * 0.04, y + t * 0.3, [12, 30], 1.4), wet ? 0.9 : 1);
  }
  out.push(...h.art());
  if (w === 'clear' || w === 'spring') out.push(line([[-64, 398, 1], [-34, 420, 0.8], [-10, 392, 0.7]].map(([x, y, s]) => `M${at(x - 9 * s, y + 4 * s)}Q${at(x - 4 * s, y + 8 * s)} ${at(x, y)}Q${at(x + 4 * s, y + 8 * s)} ${at(x + 9 * s, y + 4 * s)}`).join(''), C.slate, 2.4));
  return out;
}

/** The land beyond the fence: hills in layers, fields in rows, and a far village that nobody has to notice. */
function land(a: Air, w: SetLook['weather'], green: string[]): Art {
  const r = dice(205), far = new Heap(), mid = new Heap(), near = new Heap(), cold = w === 'winter', haze = mix(a.far, a.hill, 0.45);
  far.cut(a.far, ridge(r, 204, 18, 150, 0)); far.cut(haze, steps(-700, 700, 31).map((x) => bows(r, x + r.off(12), 203 + r.off(13), r.in(8, 17), r.in(6, 13), 7, 0.9, -0.3)).join(''));
  // Roofs, a tower and a little smoke.
  const wall = mix(a.far, a.sky[2], 0.55), roof = mix(a.far, a.roof, cold ? 0.5 : 0.42);
  for (const [x, y, s] of [[-142, 196, 1], [-116, 190, 1.2], [-86, 200, 0.9], [-470, 200, 1.1], [-500, 194, 0.9], [420, 198, 1]]) { far.cut(wall, block(x - 11 * s, y, x + 11 * s, y + 17 * s)); far.cut(roof, shape([[x - 14 * s, y + 16 * s], [x + 14 * s, y + 16 * s], [x + 5 * s, y + 29 * s], [x - 5 * s, y + 29 * s]])); far.cut(mix(a.far, a.hill, 0.9), block(x - 5 * s, y + 5 * s, x - 1 * s, y + 11 * s) + block(x + 4 * s, y + 5 * s, x + 7.6 * s, y + 11 * s)); }
  far.cut(wall, block(-104, 200, -92, 244)); far.cut(roof, shape([[-107, 243], [-89, 243], [-98, 264]])); far.cut(mix(a.far, a.hill, 0.9), block(-100.6, 226, -95.4, 234));
  mid.cut(a.hill, ridge(r, 156, 16, 176, 0)); mid.ink(mix(a.hill, a.field, 0.55), 2.2, [-620, -400, -210, 10, 240, 470].map((x) => [0, 1, 2, 3, 4].map((i) => `M${at(x + i * 20, 104)}Q${at(x + 24 + i * 17, 132)} ${at(x + 66 + i * 11, 152 - i * 2)}`).join('')).join(''), 0.8);
  mid.cut(mix(a.hill, green[1], 0.5), [-690, -560, -340, -262, -30, 24, 118, 330, 520].map((x) => bows(r, x, 152 + r.off(6), r.in(15, 24), r.in(14, 21), 8, 0.9, -0.4)).join('')); mid.ink(mix(a.hill, green[0], 0.55), 1.4, [-690, -560, -340, -262, -30, 24, 118, 330, 520].map((x) => ticks(r, x, 154, 4, 5, 6)).join(''), 0.8);
  near.cut(a.field, ridge(r, 106, 10, 140, 0)); near.ink(mix(a.field, a.blade, 0.5), 1.7, dashes(r, 44, -WIDE, WIDE, 66, 102, [10, 26], 1), 0.8);
  return [...far.art(), ...mid.art(), ...near.art()];
}

/** A hedge, a fence made of single boards, and what grows along it. */
function fence(a: Air, w: SetLook['weather'], green: string[]): Art {
  const r = dice(211), cold = w === 'winter', hedge = new Heap(), back = new Heap(), h = new Heap(), snow = new Heap(), cap = new Heap(), dark = mix(a.wood, cold ? '#8FA3AC' : '#8C7A52', 0.3), side = mix(a.wood, cold ? '#A9BAC1' : '#B59F6E', 0.3);
  for (const x of steps(-720, 150, 41)) hedge.cut(green[0], bows(r, x + r.off(8), 64, r.in(28, 37), r.in(30, 50), 10, 0.9, -0.6));
  for (const x of steps(-700, 140, 38)) { const y = r.in(68, 88); hedge.cut(green[1], bows(r, x + r.off(9), y, r.in(15, 24), r.in(13, 21), 8)); hedge.cut(green[2], Array.from({ length: 3 }, () => leaf(x + r.off(17), y + r.in(-4, 18), 7.5, 4.2, r.in(-60, 60))).join('')); }
  if (w === 'clear' || w === 'summer') hedge.ink(w === 'summer' ? C.orange : '#C4512A', 4.4, Array.from({ length: 34 }, () => { const x = r.in(-700, 140), y = r.in(62, 100); return stroke([x, y], [x + 0.1, y]); }).join(''));
  back.cut(dark, `${rough(r, -760, 54, 152, 62, 0.8)}${rough(r, -760, 90, 152, 98, 0.8)}`); back.ink(mix(dark, INK, 0.2), 1.1, dashes(r, 30, -740, 140, 56, 60, [12, 30], 0.5) + dashes(r, 30, -740, 140, 92, 96, [12, 30], 0.5), 0.6);
  for (const x of steps(-748, 138, 23)) {
    const e = r.off(1.4), top = 114 + r.off(4), b = x + r.off(1);
    h.cut(a.wood, shape([[b, 22], [b + 14.6, 22], [b + 14.6 + e, top], [b + 7.4 + e, top + 12], [b + e, top]])); h.cut(side, shape([[b + 10.8, 22], [b + 14.6, 22], [b + 14.6 + e, top], [b + 7.4 + e, top + 12], [b + 10.8 + e, top - 1]]));
    h.ink(side, 1.2, `${stroke([b + 4, r.in(30, 44)], [b + 4 + r.off(0.6), r.in(54, 74)])}${r() > 0.5 ? stroke([b + 7.4, r.in(74, 82)], [b + 7.4 + r.off(0.6), r.in(94, 106)]) : ''}`, 0.9); h.ink(dark, 2, `${stroke([b + 6, 58], [b + 6.1, 58])}${stroke([b + 6, 94], [b + 6.1, 94])}`);
    if (cold) snow.cut('#FFFFFF', `M${at(b + e - 1.6, top - 1)}Q${at(b + e + 1, top + 11)} ${at(b + 7.4 + e, top + 15.6)}Q${at(b + 14 + e, top + 11)} ${at(b + 16.4 + e, top - 1)}Q${at(b + 11 + e, top + 5)} ${at(b + 7.4 + e, top + 3)}Q${at(b + 3.4 + e, top + 5)} ${at(b + e - 1.6, top - 1)}Z`);
  }
  if (cold) cap.cut('#FFFFFF', steps(-700, 130, 52).map((x) => `M${at(x - 22, 88)}Q${at(x - 10, 110 + r.off(5))} ${at(x + 2, 108)}Q${at(x + 16, 110)} ${at(x + 24, 88)}Q${at(x + 10, 97)} ${at(x, 94)}Q${at(x - 12, 97)} ${at(x - 22, 88)}Z`).join(''));
  return [...hedge.art(), ...cap.art(), ...back.art(), ...h.art(), ...snow.art()];
}

/** What is in flower along the fence. */
function border(a: Air, w: SetLook['weather'], green: string[]): Art {
  const r = dice(216), stem = new Heap(), f = new Heap(), eye = new Heap();
  if (w === 'winter') { stem.cut('#FFFFFF', ridge(r, 34, 5, 58, 0)); stem.ink('#CFDBDF', 2, dashes(r, 26, -WIDE, 150, 14, 30, [12, 30], 2)); stem.ink(a.bark, 1.6, [-640, -470, -300, -214, 30, 96].map((x) => `${stroke([x, 26], [x - 5, 52])}${stroke([x + 2, 26], [x + 5, 58])}${stroke([x + 4, 42], [x + 12, 52])}${stroke([x - 2.4, 38], [x - 10, 46])}`).join('')); return stem.art(); }
  stem.cut(green[1], steps(-716, 146, 17).map((x) => grass(r, x + r.off(5), 16, r.in(17, 34), 5, 1.1)).join('')); stem.cut(green[0], steps(-708, 146, 29).map((x) => grass(r, x + r.off(8), 15, r.in(14, 26), 4, 1.1)).join(''));
  const petal = w === 'rain' ? ['#D5D2C4', '#C98A5C', '#B98A35', '#8FA3A6'] : ['#FFFBF0', C.orange, C.mustard, '#8FB0B2'];
  steps(-700, 148, 21).forEach((x, i) => {
    const u = x + r.off(8), k = i % 5, t = r.in(38, 60);
    if (k === 1 && w !== 'spring') {
      // Spires.
      stem.ink(green[0], 1.8, stroke([u, 16], [u + 1, t + 14])); f.cut(petal[3], steps(0, 5, 1).map((n) => { const y = t - 14 + n * 6, e = 5.4 - n * 0.66; return `${blob(r, u - e * 0.6, y, e, 3.4, 6, 0.1)}${blob(r, u + 1 + e * 0.6, y + 2, e, 3.2, 6, 0.1)}`; }).join('')); eye.ink(mix(petal[3], '#FFFFFF', 0.45), 1.2, steps(0, 4, 1).map((n) => stroke([u - 2, t - 13 + n * 6], [u - 1, t - 11 + n * 6])).join(''));
    } else if (k === 3 || (w === 'summer' && k === 0)) { stem.ink(green[0], 1.8, `M${at(u, 16)}Q${at(u + r.off(4), t * 0.6)} ${at(u, t - 8)}`); f.cut(petal[0], petals(u, t - 6, 7.4, r.in(0, 70))); eye.ink(w === 'rain' ? '#B98A35' : C.mustard, 5, stroke([u, t - 6], [u + 0.1, t - 6])); }
    else if (k === 0 || k === 2) { stem.ink(green[0], 1.8, `M${at(u, 16)}Q${at(u + r.off(4), t * 0.5)} ${at(u, t - 16)}`); f.cut(petal[k ? 2 : 1], w === 'spring' ? `M${at(u - 6, t - 10)}Q${at(u - 7, t - 22)} ${at(u, t - 24)}Q${at(u + 7, t - 22)} ${at(u + 6, t - 10)}L${at(u + 2.4, t - 5)}L${at(u, t - 10)}L${at(u - 2.4, t - 5)}Z` : petals(u, t - 14, 6.4, r.in(0, 70))); if (w !== 'spring') eye.ink('#8A3E14', 4, stroke([u, t - 14], [u + 0.1, t - 14])); }
  });
  if (w === 'summer') for (const [x, y, s] of [[118, 132, 1], [138, 104, 0.78], [-252, 128, 1], [-232, 96, 0.72], [-560, 130, 1]]) {
    // Sunflowers look over the fence.
    stem.ink(green[0], 4 * s, `M${at(x - 4, 16)}Q${at(x - 8, y * 0.6)} ${at(x, y)}`); stem.cut(green[1], leaf(x - 6, y * 0.4, 26 * s, 14 * s, -64, -3) + leaf(x - 6, y * 0.56, 26 * s, 14 * s, 62, 3)); f.cut('#DB8A0E', Array.from({ length: 14 }, (_, i) => leaf(x, y, 21 * s, 8 * s, i * 25.7 + 12)).join('')); f.cut(C.mustard, Array.from({ length: 14 }, (_, i) => leaf(x, y, 20 * s, 7.4 * s, i * 25.7)).join('')); eye.cut('#6A3E1C', blob(r, x, y, 9.4 * s, 9.4 * s, 9, 0.05)); eye.ink('#9A6A3A', 1.5, [[-3, 2], [2, 4], [4, -1], [-1, -3], [0, 0.6], [-5, -2]].map(([u, v]) => stroke([x + u * s, y + v * s], [x + u * s + 0.1, y + v * s])).join(''));
  }
  return [...stem.art(), ...f.art(), ...eye.art()];
}

/** A lit window in the wall: curtains drawn back, and a box of flowers. */
function lit(r: Dice, x: number, y: number, w: number, h: number, a: Air, wt: SetLook['weather'], green: string[]): Art {
  const g = new Heap(), f = new Heap(), frame = mix(a.wood, '#FFFFFF', 0.3), cold = wt === 'winter', shut = mix('#66838B', a.wall, wt === 'rain' ? 0.06 : 0.14);
  g.cut(mix(a.brick, INK, 0.16), block(x - 9, y - 10, x + w + 9, y + h + 9)); g.cut(frame, block(x - 7, y - 7, x + w + 7, y + h + 7)); g.cut(C.amber[1], block(x, y, x + w, y + h)); g.cut(C.amber[2], shape([[x, y + h], [x + w, y + h], [x + w, y + h * 0.4], [x, y + h * 0.1]])); g.cut('#FFF6DD', `M${at(x, y + h)}L${at(x + w * 0.34, y + h)}Q${at(x + w * 0.3, y + h * 0.5)} ${at(x, y + h * 0.3)}ZM${at(x + w, y + h)}L${at(x + w * 0.66, y + h)}Q${at(x + w * 0.7, y + h * 0.5)} ${at(x + w, y + h * 0.3)}Z`); g.cut(frame, `${block(x + w / 2 - 2, y, x + w / 2 + 2, y + h)}${block(x, y + h * 0.56, x + w, y + h * 0.56 + 4)}`);
  for (const s of [-1, 1]) { const e = s < 0 ? x - 11 : x + w + 11, b = e + s * w * 0.42; g.cut(shut, shape([[e, y - 6], [b, y - 6], [b, y + h + 6], [e, y + h + 6]])); g.ink(mix(shut, INK, 0.24), 1.6, steps(y + 2, y + h, 8).map((v) => stroke([e + s * 5, v], [b - s * 5, v])).join('')); }
  f.cut(mix(a.bark, C.orange, 0.2), rough(r, x - 8, y - 25, x + w + 8, y - 9, 0.8)); f.ink(mix(a.bark, INK, 0.24), 1.3, dashes(r, 6, x - 4, x + w + 4, y - 22, y - 12, [10, 20], 0.6));
  if (cold) f.cut('#FFFFFF', `M${at(x - 10, y - 12)}Q${at(x + w * 0.2, y + 3)} ${at(x + w * 0.5, y - 3)}Q${at(x + w * 0.84, y + 4)} ${at(x + w + 10, y - 12)}Z`); else { f.cut(green[0], steps(x - 4, x + w + 4, 9).map((u) => bows(r, u, y - 6, 8, 8, 6)).join('')); f.cut(green[2], steps(x - 4, x + w + 4, 7).map((u) => leaf(u + r.off(3), y - 9 + r.off(4), 8, 4.4, r.in(-60, 60))).join('')); steps(x, x + w, 11).forEach((u, i) => f.cut(wt === 'rain' ? ['#C98A5C', '#D5D2C4'][i % 2] : [C.orange, '#FFFBF0', C.mustard][i % 3], petals(u, y - 2 + r.off(4), 5, r.in(0, 70)))); }
  return [...g.art(), ...f.art()];
}

/** The wall at the right with her front door in it, its roof, and what climbs up the corner. */
function house(look: SetLook, a: Air, green: string[]): Art {
  const r = dice(221), w = look.weather, wet = w === 'rain', cold = w === 'winter', wall = new Heap(), tiles = new Heap(), low = new Heap(), tones = [a.brick, mix(a.brick, C.orange, 0.16), mix(a.brick, '#8C7A52', 0.18)], deep = mix(a.wall, '#8C6A3A', 0.24);
  wall.cut(a.wall, block(152, 22, 2000, 476));
  // Plaster that has come off here and there, with the bricks behind it.
  for (const [x, y, n, m] of [[176, 318, 3, 4], [300, 386, 4, 3], [306, 84, 3, 5], [470, 190, 4, 4], [610, 330, 4, 4], [520, 70, 3, 3]] as const) { wall.cut(mix(a.brick, a.wall, 0.45), blob(r, x + n * 11, y + m * 6, n * 14, m * 8, 9, 0.14)); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const u = x + i * 22 - (j % 2) * 10 + r.off(2); if (r() > 0.14) wall.cut(r.one(tones), rough(r, u, y + j * 12, u + 20, y + j * 12 + 10, 0.7)); } }
  wall.ink(deep, 1.6, Array.from({ length: 46 }, () => ticks(r, r.in(180, 700), r.in(70, 430), 2, 4, 5)).join(''), 0.5);
  // Long and short stones up the corner, and a foot of rounder ones.
  steps(0, 17, 1).forEach((i) => { const y = 56 + i * 23; wall.cut(r.one([a.stone, mix(a.stone, '#FFFFFF', 0.25), mix(a.stone, a.brick, 0.3)]), rough(r, 147, y + 1, i % 2 ? 168 : 181, y + 21.6, 0.8)); });
  low.cut(mix(a.stone, '#6E6656', 0.5), block(147, 20, 2000, 56)); courses(r, 148, 720, [21, 38, 56], [19, 34], (x0, y0, x1, y1) => low.cut(r.one([a.stone, mix(a.stone, '#FFFFFF', 0.22), mix(a.stone, '#8C8470', 0.18), mix(a.stone, a.brick, 0.34)]), rough(r, Math.max(148, x0) + 1, y0 + 1, x1 - 1, y1 - 1, 1.3), 2)); low.ink(mix(a.stone, '#6E6656', 0.34), 1.4, Array.from({ length: 30 }, () => ticks(r, r.in(154, 700), r.in(26, 46), 2, 4, 4)).join(''), 0.8);
  // The roof, tile by tile.
  const edge = (y: number) => 126 + (y - 476) * 0.4675, dark = mix(a.tile, INK, cold ? 0.1 : 0.16);
  const roof: Art = [fill(shape([[126, 474], [2000, 474], [2000, 1500], [edge(1500), 1500]]), cold ? a.roof : dark)];
  for (let j = 0; j < 30; j++) {
    const y = 478 + j * 26, from = edge(y + 24);
    for (let x = Math.floor(from / 24) * 24 - (j % 2 ? 12 : 0); x < 700; x += 24) {
      const u = Math.max(from, x), e = x + 23.4, k = Math.min(1, (e - u) / 22);
      if (e - u < 5) continue;
      if (cold) { if (r() > 0.45) tiles.ink(a.tile, 1.8, `M${at(u + 2, y + 9)}Q${at(u + 3, y)} ${at((u + e) / 2, y - 1)}Q${at(e - 2, y)} ${at(e - 1, y + 9)}`); continue; }
      tiles.cut(step3(r, a), `M${at(u + 0.6, y + 22)}L${at(u + 0.6, y + 8)}Q${at(u + 1.4, y - 1)} ${at(u + 11.4 * k, y - 1.6)}Q${at(e - 1, y - 1)} ${at(e - 0.2, y + 8)}L${at(e - 0.2, y + 22)}Z`);
    }
  }
  tiles.ink(cold ? '#FFFFFF' : mix(a.roof, '#FFFFFF', wet ? 0.14 : 0.3), 1.5, Array.from({ length: 60 }, () => { const y = 482 + Math.floor(r.in(0, 26)) * 26, x = r.in(edge(y) + 4, 690); return ticks(r, x, y + 4, 2, 6, 6, 0); }).join(''), 0.7);
  roof.push(...tiles.art(), fill(shape([[118, 470], [132, 470], [edge(1500) + 6, 1500], [edge(1500) - 10, 1500]]), cold ? '#FFFFFF' : mix(a.tile, a.roof, 0.3)), line(steps(486, 1100, 30).map((y) => stroke([edge(y) - 7, y], [edge(y) + 5, y - 4])).join(''), cold ? '#DDE6E8' : dark, 2));
  // Gutter and rafters, with their shade on the wall.
  const eaves: Art = [fill(block(152, 424, 2000, 448), INK, 0.1), fill(steps(166, 700, 44).map((x) => shape([[x, 436], [x + 8, 430], [x + 10, 450], [x, 450]])).join(''), mix(a.bark, a.brick, 0.2)), fill(block(112, 448, 2000, 462), mix(C.slate, a.wall, 0.16)), fill(block(112, 458, 2000, 462), mix(C.slate, a.wall, 0.4)), fill(block(108, 462, 2000, 476), mix(a.tile, INK, cold ? 0.04 : 0.1)), line(steps(140, 700, 64).map((x) => stroke([x, 449], [x, 461])).join(''), mix(C.slate, INK, 0.2), 2)];
  if (cold) eaves.push(fill(`M${at(106, 462)}Q${at(104, 484)} ${at(124, 490)}${steps(160, 700, 44).map((x) => `Q${at(x - 30, 500 + r.off(5))} ${at(x, 486 + r.off(4))}`).join('')}L${at(2000, 488)}L${at(2000, 464)}L${at(700, 464)}${steps(0, 13, 1).map((i) => { const x = 690 - i * 44; return `Q${at(x + 14, 452 + r.off(3))} ${at(x, 464)}`; }).join('')}Z`, '#FFFFFF'), fill([124, 150, 171, 206, 233, 262, 318, 350, 402, 440, 500].map((x) => shape([[x - 3.4, 454], [x + 3.4, 454], [x, 432 - r.in(0, 12)]])).join(''), '#E9F1F2'));
  if (wet) eaves.push(line([128, 168, 214, 250, 330, 372, 450, 520].map((x) => stroke([x, 444 - r.in(0, 20)], [x, 420 - r.in(0, 30)])).join(''), '#C3CFD0', 2, { o: 0.8 }));
  return [...wall.art(), ...low.art(), ...roof, ...eaves, ...lit(r, 212, 346, 44, 58, a, w, green), ...lit(r, 366, 150, 78, 100, a, w, green), ...lit(r, 560, 150, 78, 100, a, w, green), ...front(look, a), ...climber(look, a, green)];
}
const step3 = (r: Dice, a: Air) => r.one([a.roof, mix(a.roof, a.tile, 0.4), mix(a.roof, a.tile, 0.75), mix(a.roof, '#FFC27A', 0.16)]);

/** The front door from outside. It is the same one that the room has: orange, with a lit pane. */
function front(look: SetLook, a: Air): Art {
  const r = dice(227), wet = look.weather === 'rain', cold = look.weather === 'winter', frame = mix(a.wood, '#FFFFFF', 0.2), shade = mix(frame, '#8C7A52', 0.3), [f, d, l] = wet ? ['#DE6A22', '#BE5516', '#EC8A4E'] : [C.orange, '#D95F16', '#FBA066'], p = (u: number, q: number): Pt => [186 + u * 94, 30 + q * 220], quad = (u0: number, q0: number, u1: number, q1: number) => shape([p(u0, q0), p(u1, q0), p(u1, q1), p(u0, q1)]);
  const arch = (u0: number, u1: number, q0: number, q1: number) => { const m = (u0 + u1) / 2, k = (u1 - u0) / 2, e = (k * 94) / 220; return shape([p(u0, q0), p(u1, q0), ...steps(0, 1, 0.0625).map((i) => p(m + k * Math.cos(i * Math.PI), q1 - e + e * Math.sin(i * Math.PI)))]); };
  const h = new Heap(), m = new Heap(), bar = new Heap(), k = p(0.9, 0.46);
  h.cut(mix(a.wall, '#8C6A3A', 0.24), block(172, 28, 295, 268)); h.cut(frame, block(175, 28, 291, 264)); h.cut(shade, block(182, 28, 284, 254)); h.cut(f, quad(0, 0, 1, 1)); h.cut(d, `${quad(0, 0, 0.05, 1)}${quad(0.16, 0.06, 0.84, 0.2)}${quad(0.16, 0.25, 0.84, 0.42)}${arch(0.15, 0.85, 0.5, 0.945)}`);
  m.cut(f, `${quad(0.22, 0.083, 0.78, 0.177)}${quad(0.22, 0.273, 0.78, 0.397)}`); m.cut(C.amber[1], arch(0.22, 0.78, 0.53, 0.92)); m.cut(C.amber[2], arch(0.36, 0.78, 0.53, 0.92)); m.ink(l, 1.4, `${stroke(p(0.22, 0.177), p(0.78, 0.177))}${stroke(p(0.22, 0.397), p(0.78, 0.397))}${stroke(p(0.03, 0.02), p(0.03, 0.98))}${stroke(p(0.08, 0.985), p(0.96, 0.985))}`);
  bar.cut(d, `${quad(0.475, 0.53, 0.525, 0.915)}${quad(0.22, 0.69, 0.78, 0.708)}`); bar.ink(d, 1.2, [[0.1, 0.1, 0.24], [0.9, 0.3, 0.44], [0.12, 0.6, 0.78], [0.92, 0.72, 0.84]].map(([u, x, y]) => stroke(p(u, x), p(u, y))).join(''), 0.7); bar.cut(C.brass, quad(0.36, 0.45, 0.64, 0.474)); bar.cut('#8A6A2C', quad(0.4, 0.458, 0.6, 0.466));
  // A little roof over the door, on two brackets.
  const hood: Art = [line([180, 286].map((x) => `M${at(x, 246)}Q${at(x, 268)} ${at(x + (x < 200 ? -10 : 12), 276)}`).join(''), shade, 5), fill(block(160, 272, 308, 280), frame), fill(block(160, 272, 308, 274.6), shade), fill(shape([[156, 280], [312, 280], [296, 306], [172, 306]]), cold ? '#FFFFFF' : mix(a.tile, INK, 0.14)), ...(cold ? [fill(`M${at(152, 278)}Q${at(160, 318)} ${at(200, 312)}Q${at(240, 320)} ${at(276, 312)}Q${at(312, 314)} ${at(316, 278)}Q${at(296, 288)} ${at(274, 281)}Q${at(246, 290)} ${at(222, 281)}Q${at(190, 290)} ${at(152, 278)}Z`, '#FFFFFF')] : [fill([0, 1].flatMap((j) => steps(0, 6 - j, 1).map((i) => { const x = 158 + j * 9 + i * (j ? 23 : 22), y = 280 + j * 13; return `M${at(x + 1, y + 11)}L${at(x + 1, y + 5)}Q${at(x + 2, y)} ${at(x + 11, y)}Q${at(x + 20, y)} ${at(x + 21, y + 5)}L${at(x + 21, y + 11)}Z`; })).join(''), a.roof)])];
  return [...h.art(), ...m.art(), ...bar.art(), dot(k[0], -k[1], 6, '#8A6A2C'), dot(k[0] - 0.6, -k[1] - 0.8, 4.8, '#E2B54E'), dot(k[0] - 2, -k[1] - 2.4, 1.3, '#FFFFFF', 0.7), fill(block(175, 236, 291, 264), INK, 0.08), ...hood,
    // Her number, and a lamp that hangs out over the garden.
    ...(wet || look.night ? halo(120, 214, 74, C.amber[1], 0.13, 3) : []), line(`M${at(152, 262)}L${at(120, 262)}M${at(150, 240)}Q${at(146, 258)} ${at(128, 262)}M${at(120, 262)}L${at(120, 244)}`, '#434C50', 3.6), fill(`${shape([[108, 232], [132, 232], [126, 244], [114, 244]])}${block(109, 200, 131, 204)}`, '#434C50'), fill(shape([[110, 232], [130, 232], [127, 204], [113, 204]]), wet ? C.amber[2] : '#FDE9C0'), line(stroke([120, 232], [120, 204]), '#434C50', 1.6), dot(120, -215, 3.6, wet ? '#FFFFFF' : C.amber[1]),
  ];
}

/** Two steps, worn in the middle. */
function stairs(a: Air, cold: boolean): Art {
  const r = dice(229), stone = new Heap(), dark = mix(a.stone, '#6E6656', 0.42), lit = mix(a.stone, '#FFFFFF', cold ? 0.8 : 0.24);
  stone.cut(INK, blob(r, 236, -5, 90, 5, 10, 0.05), 0, 0.12); stone.cut(dark, `${rough(r, 168, 10, 302, 30, 1)}${rough(r, 156, -8, 314, 12, 1)}`); stone.cut(lit, `${rough(r, 166, 19, 304, 30, 1)}${rough(r, 154, 2, 316, 13, 1)}`);
  stone.ink(dark, 1.4, dashes(r, 6, 174, 296, 21, 27, [10, 26], 0.6) + dashes(r, 6, 162, 308, 4, 10, [10, 26], 0.6), 0.7); stone.ink(mix(a.stone, '#6E6656', 0.62), 1.3, dashes(r, 5, 174, 296, 13, 17, [6, 18], 0.4) + dashes(r, 5, 162, 308, -6, 0, [6, 18], 0.4), 0.8);
  return stone.art();
}

/** What climbs up the corner of the house. */
function climber(look: SetLook, a: Air, green: string[]): Art {
  const r = dice(233), w = look.weather, cold = w === 'winter', vine = new Heap(), low = new Heap(), top = new Heap(), way = (t: number): Pt => [158 + Math.sin(t * 9) * 9 + (t > 0.72 ? (t - 0.72) * 190 : 0), 26 + t * 384 - (t > 0.72 ? (t - 0.72) * 250 : 0)];
  vine.ink(a.bark, 3.4, smooth(steps(0, 1, 0.1).map(way), false)); vine.ink(a.bark, 2.2, smooth(steps(0, 0.7, 0.1).map((t): Pt => { const [x, y] = way(t); return [x - 8 + Math.cos(t * 13) * 7, y + 8]; }), false));
  if (cold) { vine.ink('#FFFFFF', 2.4, steps(0.1, 0.96, 0.08).map((t) => { const [x, y] = way(t); return `M${at(x - 7, y + 3)}Q${at(x, y + 7)} ${at(x + 8, y + 3)}`; }).join('')); return vine.art(); }
  for (let i = 0; i < 92; i++) { const t = r(), [x, y] = way(t), k = r.in(6.6, 11), u = x + r.off(17), v = y + r.off(12); (i % 3 ? low : top).cut(green[i % 3], ivy(u, v, k, r.in(-40, 40))); if (i % 3 === 2) top.ink(green[0], 1, `${stroke([u, v + k * 0.3], [u, v - k * 0.7])}`, 0.7); }
  const bud = w === 'rain' ? '#C98A5C' : w === 'spring' ? '#F7B79A' : '#C4512A';
  for (let i = 0; i < 13; i++) { const [x, y] = way(0.12 + i * 0.066), u = x + r.off(14), v = y + r.off(8); top.cut(bud, blob(r, u, v, 6.4, 6, 8, 0.08)); top.ink(mix(bud, '#FFFFFF', 0.45), 1.5, `M${at(u - 3, v + 0.4)}Q${at(u - 1, v + 4)} ${at(u + 2.4, v + 1.6)}`); }
  return [...vine.art(), ...low.art(), ...top.art()];
}

/** Grass in two lengths, a path of flat stones to the door, and what lies about. */
function ground(look: SetLook, a: Air, green: string[]): Art {
  const r = dice(241), w = look.weather, cold = w === 'winter', wet = w === 'rain', base = new Heap(), path = new Heap(), stone = new Heap(), blades = new Heap(), small = new Heap(), soil = mix(a.grass, a.blade, 0.4);
  base.cut(a.grass, `${block(-2000, -500, 2000, 18)}${cold ? ridge(r, 22, 4, 44, 0) : steps(-WIDE, WIDE, 9).map((x) => grass(r, x + r.off(3), 14, r.in(8, 15), 3, 1.3)).join('')}`);
  base.cut(mix(a.grass, a.lit, 0.55), [[-90, -34, 210, 15], [110, -86, 260, 17], [-430, -56, 220, 16], [460, -50, 200, 14], [-250, -128, 300, 20], [300, -160, 320, 22]].map(([x, y, u, v]) => blob(r, x, y, u, v, 12, 0.16)).join('')); base.cut(mix(a.grass, a.blade, cold ? 0.3 : 0.22), [[-210, -8, 120, 7], [-330, -84, 200, 11], [20, -62, 120, 7], [560, -96, 210, 12], [60, -140, 260, 13], [-20, -230, 420, 22]].map(([x, y, u, v]) => blob(r, x, y, u, v, 11, 0.18)).join(''));
  // The path: wider the nearer it comes.
  const mid = (t: number): [x: number, y: number, half: number] => [236 - 190 * t ** 1.25 - 60 * t * t, 4 - 150 * t ** 1.5, 62 + 46 * t], sides = steps(0, 1.5, 0.1);
  path.cut(cold ? a.path : mix(a.path, a.grass, 0.2), smooth([...sides.map((t): Pt => { const [x, y, k] = mid(t); return [x - k + r.off(4), y]; }), ...sides.slice().reverse().map((t): Pt => { const [x, y, k] = mid(t); return [x + k + r.off(4), y + 2]; })]));
  for (const t of [0.06, 0.2, 0.33, 0.46, 0.59, 0.73, 0.88, 1.04, 1.2, 1.36]) { const [x, y, k] = mid(t), n = 3 + (Math.round(t * 100) % 2), tall = 4.6 + t * 6.4; for (let i = 0; i < n; i++) { const u = x - k * 0.84 + ((i + 0.5) / n) * k * 1.68 + r.off(4), e = (k * 0.76) / n + r.off(2), v = y + r.off(2.2); stone.cut(mix(a.stone, '#6E6656', cold ? 0.12 : 0.34), blob(r, u, v - 2.4, e, tall, 9, 0.1)); } }
  const r2 = dice(241 + 1), face = new Heap();
  for (const t of [0.06, 0.2, 0.33, 0.46, 0.59, 0.73, 0.88, 1.04, 1.2, 1.36]) { const [x, y, k] = mid(t), n = 3 + (Math.round(t * 100) % 2), tall = 4.6 + t * 6.4; for (let i = 0; i < n; i++) { const u = x - k * 0.84 + ((i + 0.5) / n) * k * 1.68 + r2.off(3), e = (k * 0.74) / n; face.cut(r2.one([a.stone, mix(a.stone, '#FFFFFF', 0.24), mix(a.stone, a.path, 0.5)]), blob(r2, u, y, e, tall, 9, 0.1)); if (r2() > 0.4) face.ink(mix(a.stone, '#6E6656', cold ? 0.1 : 0.26), 1.3, dashes(r2, 2, u - e * 0.6, u + e * 0.6, y - tall * 0.3, y + tall * 0.4, [5, 12], 0.5)); } }
  if (wet) face.ink('#DDE3DD', 1.6, dashes(r, 16, -10, 250, -120, 4, [10, 26], 0.4), 0.75);
  const free = (x: number, y: number) => { const t = Math.max(0, (4 - y) / 150) ** (1 / 1.5), [m, , k] = mid(t); return Math.abs(x - m) > k + 6; };
  if (cold) {
    small.ink('#D3DFE3', 2.2, dashes(r, 40, -WIDE, WIDE, -210, 10, [14, 44], 2)); small.ink(mix(green[0], a.bark, 0.3), 1.6, [[-262, -20], [-94, -52], [66, -30], [-420, -40], [-176, -92], [330, -66]].map(([x, y]) => `${stroke([x, y], [x - 4, y + 12])}${stroke([x + 2, y], [x + 3, y + 15])}${stroke([x + 4, y], [x + 9, y + 10])}`).join('')); small.cut('#FFFFFF', [[-262, -23], [-94, -55], [66, -33], [-420, -43], [-176, -95], [330, -69]].map(([x, y]) => blob(r, x + 2, y, 15, 4.4, 9, 0.14)).join('')); small.ink('#FFFFFF', 2.4, Array.from({ length: 40 }, () => { const x = r.in(-WIDE, WIDE), y = r.in(-190, 10); return stroke([x, y], [x + 0.1, y]); }).join(''));
  } else {
    for (let i = 0; i < 74; i++) { const y = 12 - 210 * (i / 74) ** 1.2, x = r.in(-WIDE, WIDE), k = 1 + (12 - y) / 150; if (!free(x, y)) continue; blades.cut(i % 3 ? a.blade : a.lit, grass(r, x, y, r.in(10, 15) * k, 4 + (i % 3), 1.1 * k)); }
    blades.ink(soil, 1.6, dashes(r, 60, -WIDE, WIDE, -200, 10, [5, 13], 1.4), 0.9);
    // Daisies, clover and, after rain, leaves that have come down.
    for (let i = 0; i < (wet ? 12 : 34); i++) { const x = r.in(-WIDE, WIDE), y = r.in(-180, 4); if (!free(x, y)) continue; const k = 0.8 + (4 - y) / 260; if (wet) { small.cut(i % 2 ? '#C98A35' : '#B9601F', leaf(x, y, 12 * k, 7 * k, r.in(40, 140), 1)); continue; } small.ink(a.blade, 1.4, stroke([x, y - 4 * k], [x, y + 3 * k])); small.cut(w === 'spring' ? ['#FFF6EA', C.orange, '#FBD9C6'][i % 3] : i % 4 ? '#FFFBF0' : '#F7C254', petals(x, y + 5 * k, 4.6 * k, r.in(0, 70))); small.ink(i % 4 || w === 'spring' ? '#E39A12' : '#B9601F', 2.4 * k, stroke([x, y + 5 * k], [x + 0.1, y + 5 * k])); }
    if (w === 'spring') { small.cut('#FBC9B2', Array.from({ length: 30 }, () => { const x = r.in(-WIDE, WIDE), y = r.in(-150, 14); return blob(r, x, y, 3.4, 1.7, 6, 0.1); }).join('')); small.cut('#9DBB62', Array.from({ length: 16 }, () => { const x = r.in(-280, 130), y = r.in(-90, 8); return leaf(x, y, 13, 5, -16) + leaf(x + 1, y, 11, 5, 24); }).join('')); }
  }
  return [...base.art(), ...path.art(), ...stone.art(), ...face.art(), ...blades.art(), ...small.art()];
}

/** One plant with one large leaf. In the rain there is room for her under it. */
function bigLeaf(a: Air, w: SetLook['weather']): Art {
  const r = dice(251), wet = w === 'rain', cold = w === 'winter', [d, m, l] = wet ? ['#4C6340', '#64804F', '#83A069'] : cold ? ['#5B7561', '#74907A', '#93AC97'] : w === 'summer' ? ['#62803F', '#7F9F50', '#A3BE6D'] : ['#56743F', '#7C9A5E', '#9DBB77'], stem = new Heap(), h = new Heap(), t = new Heap();
  stem.ink(d, 8, `M${at(-196, -6)}Q${at(-207, 120)} ${at(-170, 197)}`); stem.ink(l, 2, `M${at(-198.4, 10)}Q${at(-207, 110)} ${at(-175, 184)}`, 0.8); stem.ink(d, 5, `M${at(-198, 60)}Q${at(-196, 86)} ${at(-190, 97)}M${at(-194, 0)}Q${at(-176, 20)} ${at(-164, 46)}`);
  // The dark side first, then the face in two halves along the middle line.
  h.cut(d, `M${at(-176, 194)}C${at(-154, 242)} ${at(-66, 246)} ${at(-34, 172)}C${at(-60, 182)} ${at(-84, 182)} ${at(-104, 184)}C${at(-130, 184)} ${at(-156, 184)} ${at(-176, 194)}Z`); h.cut(m, `M${at(-172, 197)}C${at(-150, 238)} ${at(-72, 240)} ${at(-40, 178)}Q${at(-106, 208)} ${at(-172, 197)}Z`); h.cut(l, `M${at(-168, 201)}C${at(-146, 236)} ${at(-84, 238)} ${at(-50, 191)}Q${at(-108, 216)} ${at(-168, 201)}Z`);
  h.cut(m, `M${at(-172, 197)}Q${at(-106, 208)} ${at(-40, 178)}Q${at(-62, 186)} ${at(-84, 187)}T${at(-112, 189)}T${at(-144, 190)}T${at(-172, 197)}Z`);
  h.cut(d, `M${at(-188, 96)}C${at(-218, 136)} ${at(-254, 122)} ${at(-268, 82)}C${at(-240, 94)} ${at(-212, 90)} ${at(-188, 96)}ZM${at(-166, 44)}C${at(-150, 74)} ${at(-120, 76)} ${at(-106, 48)}C${at(-126, 54)} ${at(-146, 46)} ${at(-166, 44)}Z`); h.cut(m, `M${at(-190, 98)}C${at(-218, 131)} ${at(-248, 118)} ${at(-262, 87)}C${at(-238, 104)} ${at(-212, 100)} ${at(-190, 98)}ZM${at(-163, 47)}C${at(-148, 72)} ${at(-123, 73)} ${at(-111, 52)}C${at(-128, 60)} ${at(-146, 52)} ${at(-163, 47)}Z`);
  h.cut(l, `M${at(-196, 105)}C${at(-218, 128)} ${at(-242, 118)} ${at(-256, 94)}C${at(-236, 109)} ${at(-216, 108)} ${at(-196, 105)}Z`);
  t.ink(d, 2.4, `M${at(-171, 197)}Q${at(-106, 211)} ${at(-44, 181)}`); t.ink(d, 1.5, `M${at(-150, 202)}Q${at(-146, 212)} ${at(-136, 222)}M${at(-130, 204.6)}Q${at(-124, 216)} ${at(-114, 226)}M${at(-108, 205)}Q${at(-100, 216)} ${at(-90, 222)}M${at(-86, 201)}Q${at(-78, 208)} ${at(-69, 211)}M${at(-142, 202)}Q${at(-134, 197)} ${at(-128, 190)}M${at(-118, 205)}Q${at(-108, 198)} ${at(-102, 190)}M${at(-94, 202.6)}Q${at(-84, 196)} ${at(-79, 188)}M${at(-194, 99)}Q${at(-224, 110)} ${at(-256, 91)}M${at(-164, 46)}Q${at(-138, 66)} ${at(-112, 51)}`, 0.75);
  t.ink(mix(l, '#FFFFFF', 0.4), 1.7, [[-140, 215], [-112, 220], [-84, 213], [-224, 112]].map(([x, y]) => ticks(r, x, y, 3, 4.4, 5, 0.5)).join(''), 0.85);
  const more: Art = cold ? [fill(`M${at(-166, 204)}C${at(-148, 250)} ${at(-80, 252)} ${at(-46, 192)}Q${at(-70, 214)} ${at(-92, 211)}T${at(-128, 216)}T${at(-166, 204)}Z`, '#FFFFFF'), line(`M${at(-140, 226)}Q${at(-120, 236)} ${at(-98, 234)}`, '#DDE6E8', 2.4), fill(`M${at(-200, 108)}C${at(-218, 136)} ${at(-244, 124)} ${at(-256, 98)}Q${at(-238, 114)} ${at(-226, 110)}T${at(-200, 108)}Z`, '#FFFFFF')]
    : wet ? [fill([[-140, 214, 4.4], [-116, 222, 3.4], [-94, 214, 4], [-72, 204, 3], [-128, 206, 2.6], [-232, 108, 3]].map(([x, y, s]) => `M${at(x - s, y)}a${s} ${s * 0.8} 0 1 0 ${s * 2} 0a${s} ${s * 0.8} 0 1 0 ${-s * 2} 0Z`).join(''), '#C9D8D2', 0.9), fill([[-44, 176], [-100, 183], [-160, 187]].map(([x, y]) => `M${at(x, y)}C${at(x - 4, y - 7)} ${at(x - 3, y - 12)} ${at(x, y - 12)}C${at(x + 3, y - 12)} ${at(x + 4, y - 7)} ${at(x, y)}Z`).join(''), '#DCE6E2')] : [];
  return [oval(-186, 5, 44, 5, INK, 0.12), ...stem.art(), ...h.art(), ...t.art(), ...more];
}

/** What stands at the door: pots, and a watering can. */
function things(a: Air, w: SetLook['weather'], green: string[]): Art {
  const r = dice(257), cold = w === 'winter', clay = w === 'rain' ? '#A9562A' : '#C9622B', h = new Heap(), f = new Heap(), can = mix('#8FB0B2', a.sky[0], 0.2);
  h.cut(green[1], cold ? '' : Array.from({ length: 11 }, (_, i) => leaf(146 + (i - 5) * 1.4, 30, r.in(22, 34), 8, (i - 5) * 14, r.off(2))).join('')); if (cold) h.ink(a.bark, 2.4, `${stroke([146, 30], [146, 60])}${stroke([146, 44], [137, 56])}${stroke([146, 40], [156, 54])}`);
  if (!cold) for (const [x, y, k] of [[134, 56, 0], [147, 66, 1], [160, 55, 2], [141, 46, 2], [154, 47, 1]]) { f.cut(w === 'spring' ? ['#FFF6EA', C.orange, '#FBD9C6'][k] : w === 'rain' ? ['#D5D2C4', '#C98A5C', '#B98A35'][k] : ['#FFFBF0', C.orange, C.mustard][k], petals(x, y, 8, r.in(0, 70))); f.ink('#8A3E14', 4.4, stroke([x, y], [x + 0.1, y])); }
  return [oval(150, -1, 26, 4, INK, 0.14), ...pot(146, 4, 36, 28, clay, mix(clay, '#FFFFFF', 0.3)), ...h.art(), ...f.art(), ...(cold ? [fill(blob(r, 146, 32, 17, 5, 9, 0.12), '#FFFFFF')] : []),
    oval(-292, 14, 30, 4.4, INK, 0.12), fill(`${shape([[-312, -14], [-276, -14], [-279, 18], [-309, 18]])}`, can), line(`M${at(-278, -6)}L${at(-258, 20)}M${at(-309, 12)}C${at(-328, 14)} ${at(-328, -8)} ${at(-311, -8)}M${at(-306, 18)}Q${at(-294, 38)} ${at(-281, 18)}`, mix(can, INK, 0.16), 4.4), fill(shape([[-264, 20], [-254, 26], [-250, 20], [-258, 13]]), mix(can, INK, 0.16)), line(`${stroke([-310, 8], [-278, 8])}${stroke([-311, -4], [-277, -4])}`, mix(can, INK, 0.22), 1.6),
  ];
}

/** Her yard: flat ground, one plant with a large leaf on the left, and the front door on the right with a light in it. */
export function yard(look: SetLook): Art {
  const w = look.weather, a = AIRS[w], r = dice(261), green = w === 'spring' ? ['#6B8F4E', '#87A965', '#AECB88'] : a.leaf, kind = w === 'winter' ? 'bare' as const : w === 'spring' ? 'blossom' as const : 'leaves' as const;
  return [
    ...heavens(look, a), ...land(a, w, green), ...tree(r, -378, 56, 1.9, a, kind), ...tree(r, 66, 62, 1.14, a, kind), ...tree(r, -610, 60, 1.5, a, kind), ...fence(a, w, green), ...border(a, w, green), ...house(look, a, green), ...ground(look, a, green), ...stairs(a, w === 'winter'), ...things(a, w, green), ...bigLeaf(a, w),
  ];
}
