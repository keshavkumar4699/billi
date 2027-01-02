import { C } from '../../theme.ts';
import type { SetLook } from '../sets.ts';
import { dot, fill, line, type Art, type Pt } from '../draw.ts';
import { Heap, at, block, bows, cloud, dashes, dice, grass, halo, leaf, mix, s1, shape, smooth, steps, stroke, ticks } from './craft.ts';

/** What the land looks like in each weather. Everything that shows a garden, a hill or a sky takes its colours from here. */
export type Air = { sky: [high: string, mid: string, low: string]; cloud: string; shade: string; far: string; hill: string; field: string; grass: string; blade: string; lit: string; leaf: [dark: string, mid: string, light: string]; bark: string; wood: string; path: string; stone: string; wall: string; brick: string; roof: string; tile: string };
export const AIRS: Record<SetLook['weather'], Air> = {
  clear: { sky: ['#BFD6DA', '#CFE0DE', '#E3EADB'], cloud: '#F7F6EA', shade: '#DDE6E2', far: '#AFC8BC', hill: '#9DBB95', field: '#8FAD76', grass: '#A3BC7E', blade: '#7F9D5E', lit: '#BCCF95', leaf: ['#5F7F48', '#7C9A5E', '#9DB87A'], bark: '#7D5229', wood: '#FBF5E4', path: '#E4D3A4', stone: '#CFC9B8', wall: '#F4DDAE', brick: '#E0C083', roof: '#F77726', tile: '#D9631A' },
  rain: { sky: ['#7C8D95', '#8A9AA1', '#9DAAAC'], cloud: '#72838B', shade: '#65767E', far: '#82938F', hill: '#748A7B', field: '#6A8068', grass: '#7F9470', blade: '#627856', lit: '#95A783', leaf: ['#4C6340', '#5F7850', '#778E63'], bark: '#634426', wood: '#D8D5C6', path: '#A69F83', stone: '#A9A797', wall: '#D3BD92', brick: '#B89E70', roof: '#B95A24', tile: '#9A4818' },
  summer: { sky: ['#FAD58C', '#FBE3AE', '#FDF0CF'], cloud: '#FFF6DC', shade: '#F7DDA0', far: '#DCCB8B', hill: '#C6C077', field: '#AFB765', grass: '#C3C77A', blade: '#99A251', lit: '#DADB9C', leaf: ['#7D8C3E', '#9AA651', '#B9BF70'], bark: '#85552A', wood: '#FFF8E6', path: '#F0DDAA', stone: '#DDD3B6', wall: '#FAE3B4', brick: '#E8C687', roof: '#F77726', tile: '#D9631A' },
  winter: { sky: ['#A3B7C0', '#B5C6CD', '#CFDADD'], cloud: '#E6ECEC', shade: '#CAD6DA', far: '#BFCED3', hill: '#D3DEE1', field: '#E4EBEC', grass: '#F4F7F6', blade: '#CFDBDF', lit: '#FFFFFF', leaf: ['#8A9BA0', '#A3B2B5', '#FFFFFF'], bark: '#5F4630', wood: '#EAF0F0', path: '#DCE6E8', stone: '#D5DDDD', wall: '#EFDDB6', brick: '#DABF8C', roof: '#F0F4F4', tile: '#C9D6DA' },
  spring: { sky: ['#C6DDD9', '#D6E7E0', '#EBF0DC'], cloud: '#FBFAF0', shade: '#E1EAE0', far: '#B7D0B6', hill: '#A6C492', field: '#9CBD7C', grass: '#B0CA86', blade: '#85A65F', lit: '#CBDDA3', leaf: ['#E08E6C', '#F2B79B', '#FBD9C6'], bark: '#7D5229', wood: '#FFF8EA', path: '#EADAB0', stone: '#D5CDB9', wall: '#F6E0B4', brick: '#E3C48A', roof: '#F77726', tile: '#D9631A' },
};

/** A tree cut from paper: a trunk with bark, and a crown in three tones, or bare boughs under snow. */
export function tree(r: ReturnType<typeof dice>, x: number, y: number, s: number, a: Air, kind: 'leaves' | 'bare' | 'blossom' = 'leaves'): Art {
  const h = new Heap(), top = new Heap(), dark = mix(a.bark, '#1F1D17', 0.28), p = (u: number, v: number): Pt => [x + u * s, y + v * s], w = (v: number) => Math.round(v * s * 2) / 2;
  h.cut(a.bark, `M${at(...p(-9, 0))}C${at(...p(-6, 20))} ${at(...p(-5, 44))} ${at(...p(-6, 74))}L${at(...p(6, 74))}C${at(...p(5, 44))} ${at(...p(6, 20))} ${at(...p(11, 0))}Q${at(...p(1, 4))} ${at(...p(-9, 0))}Z`);
  h.ink(a.bark, w(6), `M${at(...p(0, 56))}Q${at(...p(-12, 72))} ${at(...p(-24, 92))}M${at(...p(1, 62))}Q${at(...p(12, 78))} ${at(...p(25, 96))}M${at(...p(0, 66))}L${at(...p(1, 112))}`);
  h.ink(dark, w(1.6), [[-3, 12, 30], [1, 22, 48], [4, 8, 22], [-1, 46, 66], [3, 38, 58]].map(([u, v, e]) => `M${at(...p(u, v))}Q${at(...p(u + 1.4, (v + e) / 2))} ${at(...p(u - 0.4, e))}`).join(''));
  if (kind === 'bare') {
    h.ink(a.bark, w(3), [[-24, 92, -38, 110], [-24, 92, -20, 118], [25, 96, 40, 110], [25, 96, 22, 122], [1, 112, -8, 136], [1, 112, 12, 134], [-12, 74, -34, 78], [14, 80, 38, 82]].map(([u, v, e, f]) => stroke(p(u, v), p(e, f))).join('')); h.ink(a.bark, w(1.6), [[-38, 110, -50, 114], [-38, 110, -38, 124], [-20, 118, -28, 130], [40, 110, 50, 120], [22, 122, 30, 134], [-8, 136, -14, 148], [12, 134, 18, 146], [-34, 78, -44, 88], [38, 82, 50, 86]].map(([u, v, e, f]) => stroke(p(u, v), p(e, f))).join(''));
    top.ink('#FFFFFF', w(3.4), [[-37, 112, -27, 97], [41, 112, 29, 99], [-33, 80.6, -17, 77], [37, 84.6, 19, 82], [-19, 119, -22, 102], [11, 135, 4, 120]].map(([u, v, e, f]) => stroke(p(u, v), p(e, f))).join(''));
    return [...h.art(), ...top.art()];
  }
  const [d, m, l] = a.leaf; top.cut(d, bows(r, x + 4 * s, y + 104 * s, 54 * s, 44 * s, 12)); top.cut(m, bows(r, x - 5 * s, y + 111 * s, 47 * s, 37 * s, 11)); top.cut(l, bows(r, x - 15 * s, y + 121 * s, 28 * s, 21 * s, 8));
  const tone = [d, mix(d, '#1F1D17', 0.16), l, mix(l, '#FFFFFF', 0.3)];
  for (let i = 0; i < 46; i++) { const q = r.in(0, Math.PI * 2), k = Math.sqrt(r()), u = x - 2 * s + Math.cos(q) * k * 50 * s, v = y + 107 * s + Math.sin(q) * k * 39 * s, lit = u < x && v > y + 104 * s; top.cut(tone[lit ? 2 + (i % 2) : i % 2], leaf(u, v, 8.4 * s, 4.6 * s, r.in(-70, 70))); }
  if (kind === 'blossom') for (let i = 0; i < 26; i++) { const q = r.in(0, Math.PI * 2), k = Math.sqrt(r()), u = x - 2 * s + Math.cos(q) * k * 46 * s, v = y + 108 * s + Math.sin(q) * k * 36 * s; top.cut(i % 3 ? '#FFF3EA' : '#FBC9B2', petals(u, v, 4.4 * s, r.in(0, 72))); top.ink('#D9742C', w(2.4), stroke([u, v], [u + 0.1, v])); }
  return [...h.art(), ...top.art()];
}
/** Five round petals. */
export const petals = (x: number, y: number, r: number, turn = 0) => [0, 72, 144, 216, 288].map((g) => { const a = ((g + turn) * Math.PI) / 180, k = s1(r * 0.56); return `M${at(x + Math.sin(a) * r * 0.62 - r * 0.56, y + Math.cos(a) * r * 0.62)}a${k} ${k} 0 1 0 ${s1(r * 1.12)} 0a${k} ${k} 0 1 0 ${s1(-r * 1.12)} 0Z`; }).join('');

/**
 * What a window looks out on, `w` wide. By day it is the garden and the hills, in the weather of the day. At dusk and by
 * night it is the canal where she was found: a dark bridge, and one small light in a house far outside.
 */
export function outlook(x: number, y: number, w: number, h: number, look: SetLook, tone: (c: string) => string = (c) => c): Art {
  const k = w / 120, r = dice(61), p = (u: number, v: number): Pt => [x + u * k, y + v * k], wave = (pts: [number, number][]) => `M${at(...p(-6, -4))}L${smooth(pts.map(([u, v]) => p(u, v)), false).slice(1)}L${at(...p(126, -4))}Z`, H = h / k, c = new Heap(), q = (v: number) => Math.round(v * k * 10) / 10;
  if (look.night) {
    // At dusk the sky still holds the last of the light, and everything below it is a dark shape.
    const [sky, land, far, glass, water, rim, rail, ripple] = look.dusk ? [['#7E949E', '#A6B4B1', '#E4CDA4'], '#3A4850', '#5D6C73', '#4B5A62', '#4A5A63', '#8C9A9E', '#6B7A81', '#7D8E94'] as const : [['#35424B', '#3F4D56', '#4C5B64'], '#2B363D', '#353F47', '#3A474F', '#303C44', '#5E6E77', '#46555D', '#4A5962'] as const, moon = tone('#F5E3BC');
    return [
      fill(block(x, y, x + w, y + h), tone(sky[0])), fill(wave([[-6, 78], [30, 84], [70, 76], [126, 82]]), tone(sky[1])), fill(wave([[-6, 52], [40, 56], [84, 50], [126, 54]]), tone(sky[2])),
      ...(look.dusk ? [fill(`${cloud(r, ...p(28, H * 0.66), 46 * k, 9 * k)}${cloud(r, ...p(92, H * 0.56), 38 * k, 7 * k)}`, tone('#C3C6B9'), 0.8), line(stroke(p(100, H * 0.84), p(100.1, H * 0.84)) + stroke(p(70, H * 0.9), p(70.1, H * 0.9)), '#FFF6DD', q(2.2))] : [
        ...halo(...p(84, H * 0.74), 21 * k, moon, 0.09, 3), dot(p(84, 0)[0], -p(84, H * 0.74)[1], 9.4 * k, moon), fill(`M${at(...p(80, H * 0.74 + 3))}a${q(2)} ${q(2)} 0 1 0 ${q(0.1)} 0ZM${at(...p(87, H * 0.74 - 3))}a${q(1.5)} ${q(1.5)} 0 1 0 ${q(0.1)} 0Z`, tone('#DDC694')),
        line(Array.from({ length: 22 }, () => { const u = r.in(4, 116), v = r.in(64, H - 4); return stroke(p(u, v), p(u + 0.1, v)); }).join(''), moon, q(1.7), { o: 0.85 }), line([[22, H * 0.8], [52, H * 0.9], [104, H * 0.55]].map(([u, v]) => `${stroke(p(u - 2.4, v), p(u + 2.4, v))}${stroke(p(u, v - 2.4), p(u, v + 2.4))}`).join(''), moon, q(0.9)),
      ]),
      ...c.cut(tone(far), [[6, 15, 44, 1], [22, 14, 40, 0], [37, 15, 47, 1], [92, 16, 42, 0], [109, 17, 49, 1]].map(([u, e, v, g]) => `${shape([p(u - e / 2, 22), p(u - e / 2, v), ...(g ? [p(u, v + 9)] : [p(u - e / 2, v + 3), p(u - e / 4, v + 3), p(u - e / 4, v + 7), p(u + e / 4, v + 7), p(u + e / 4, v + 3), p(u + e / 2, v + 3)]), p(u + e / 2, v), p(u + e / 2, 22)])}${shape([p(u + 2, v), p(u + 2, v + 11), p(u + 5, v + 11), p(u + 5, v)])}`).join('')).cut(tone(glass), [[3, 34], [20, 30], [34, 36], [40, 28], [90, 32], [106, 38], [112, 30]].map(([u, v]) => block(...p(u - 1.7, v), ...p(u + 1.7, v + 5))).join('')).cut(C.amber[1], look.dusk ? '' : block(...p(20.4, 29.6), ...p(24, 35))).art(),
      // The canal, flat and dark, with the bridge over it and the light drawn out on the water.
      fill(block(...p(-2, -2), ...p(122, 23)), tone(water)), fill(`M${at(...p(46, 12))}L${at(...p(46, 27))}Q${at(...p(66, 41))} ${at(...p(88, 27))}L${at(...p(88, 12))}L${at(...p(80, 12))}A13 13 0 0 0 ${at(...p(54, 12))}Z`.replace('A13 13', `A${q(13)} ${q(13)}`), tone(land)), line(`M${at(...p(45, 28.6))}Q${at(...p(66, 42.6))} ${at(...p(89, 28.6))}`, tone(rim), q(1.8)), line([52, 59, 66, 73, 81].map((u) => stroke(p(u, 30 + 5 * (1 - ((u - 66) / 21) ** 2)), p(u, 26 + 5 * (1 - ((u - 66) / 21) ** 2)))).join(''), tone(rail), q(1)),
      line(dashes(r, 16, x, x + w, p(0, 1)[1], p(0, 21)[1], [6 * k, 20 * k]), tone(ripple), q(1.1)), look.dusk ? null : line([18, 14, 10, 5.4].map((v, i) => stroke(p(22 - 2.4 - i * 0.6, v), p(22 + 2.4 + i * 0.6, v))).join(''), C.amber[1], q(1.5), { o: 0.85 }), line([17, 12, 7, 2].map((v, i) => stroke(p(83 - i, v), p(88 + i * 1.3, v))).join(''), look.dusk ? tone('#E4CDA4') : moon, q(1.1), { o: 0.55 }),
    ];
  }
  const a = AIRS[look.weather], wet = look.weather === 'rain', cold = look.weather === 'winter', hot = look.weather === 'summer', bloom = look.weather === 'spring', out: Art = [fill(block(x, y, x + w, y + h), tone(a.sky[0])), fill(wave([[-6, H * 0.74], [30, H * 0.78], [80, H * 0.71], [126, H * 0.76]]), tone(a.sky[1])), fill(wave([[-6, H * 0.5], [40, H * 0.46], [84, H * 0.52], [126, H * 0.47]]), tone(a.sky[2]))];
  if (hot) out.push(...halo(...p(80, H * 0.68), 27 * k, tone(C.amber[1]), 0.3, 2), dot(p(80, 0)[0], -p(0, H * 0.68)[1], 14 * k, tone(C.mustard)), line([0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((g) => { const b = (g * Math.PI) / 180; return stroke(p(80 + Math.cos(b) * 18, H * 0.68 + Math.sin(b) * 18), p(80 + Math.cos(b) * (g % 60 ? 21 : 23.6), H * 0.68 + Math.sin(b) * (g % 60 ? 21 : 23.6))); }).join(''), tone(C.mustard), q(1.7)));
  const sky = new Heap();
  for (const [u, v, e, t] of wet ? [[24, 0.86, 30, 17], [92, 0.9, 34, 19], [58, 0.72, 26, 12]] : hot ? [[24, 0.84, 17, 8]] : [[28, 0.83, 21, 11], [96, 0.7, 17, 8.4]]) { sky.cut(tone(a.shade), cloud(r, ...p(u + 2, H * v + 1.4), e * k, t * k, 6)); sky.cut(tone(a.cloud), cloud(r, ...p(u, H * v), e * 0.94 * k, t * k, 6)); sky.ink(tone(a.shade), q(1.1), dashes(r, 3, ...[p(u - e * 0.5, 0)[0], p(u + e * 0.6, 0)[0], p(0, H * v + 1)[1], p(0, H * v + t * 0.42)[1]] as [number, number, number, number], [e * 0.2 * k, e * 0.42 * k])); }
  out.push(...sky.art());
  if (!wet && !cold) out.push(line([[52, 0.62], [60, 0.66], [47, 0.69]].map(([u, v]) => `M${at(...p(u - 3.4, H * v + 1))}Q${at(...p(u - 1.6, H * v + 2.8))} ${at(...p(u, H * v))}Q${at(...p(u + 1.8, H * v + 2.8))} ${at(...p(u + 3.6, H * v + 1))}`).join(''), tone(C.slate), q(1.2)));
  // Hills behind hills, with a hedge on one and a house on another.
  c.cut(tone(a.far), wave([[-6, 46], [20, 54], [48, 47], [78, 56], [104, 49], [126, 54]])); c.cut(tone(mix(a.far, a.hill, 0.5)), steps(2, 118, 8).map((u) => bows(r, ...p(u, 46 + Math.sin(u * 0.1) * 4), 5.4 * k, 4.6 * k, 7)).join('')); c.cut(tone(a.hill), wave([[-6, 34], [30, 44], [66, 38], [96, 33], [126, 40]]));
  c.ink(tone(mix(a.hill, a.leaf[0], 0.3)), q(1), [0, 1, 2, 3].map((i) => `M${at(...p(4 + i * 9, 30 + i * 1.6))}Q${at(...p(16 + i * 9, 36 + i))} ${at(...p(34 + i * 9, 37))}`).join(''), 0.7);
  c.cut(tone(a.wall), shape([p(84, 32), p(84, 44), p(91, 51), p(98, 44), p(98, 32)])); c.cut(tone(cold ? '#FFFFFF' : a.roof), shape([p(81.6, 43), p(91, 52.6), p(100.4, 43), p(98, 42.6), p(91, 49), p(84, 42.6)])); c.cut(tone(a.brick), shape([p(94.6, 48), p(94.6, 54), p(97, 54), p(97, 46)])); c.cut(tone(wet || cold ? C.amber[1] : C.slate), block(...p(86.4, 37), ...p(90, 41.6))); c.cut(tone('#7C3B25'), block(...p(92.6, 32), ...p(96, 39)));
  c.cut(tone(a.field), wave([[-6, 26], [24, 29], [60, 24], [92, 30], [126, 25]])); c.cut(tone(a.path), `M${at(...p(91, 32))}L${at(...p(94, 32))}Q${at(...p(92, 24))} ${at(...p(80, 18))}T${at(...p(70, -3))}L${at(...p(50, -3))}Q${at(...p(62, 14))} ${at(...p(76, 21))}T${at(...p(91, 32))}Z`);
  c.ink(tone(mix(a.field, a.leaf[0], 0.34)), q(1.2), Array.from({ length: 9 }, () => ticks(r, ...p(r.in(6, 114), r.in(12, 22)), 3, 2.6 * k, 2.2 * k)).join(''));
  out.push(...c.art(), ...tree(r, ...p(22, 10), 0.5 * k, { ...a, leaf: a.leaf.map(tone) as Air['leaf'], bark: tone(a.bark) }, cold ? 'bare' : bloom ? 'blossom' : 'leaves'));
  // The fence at the end of the garden, and what grows by it.
  const g = new Heap(); g.cut(tone(mix(a.leaf[0], a.field, 0.4)), steps(-2, 124, 9).map((u) => bows(r, ...p(u, 8 + Math.sin(u) * 1.6), 7 * k, 6.6 * k, 8)).join('')); g.ink(tone(a.wood), q(2), `${stroke(p(-4, 6), p(124, 6))}${stroke(p(-4, 12), p(124, 12))}`); g.cut(tone(a.wood), steps(1, 119, 9.4).map((u) => shape([p(u - 1.8, -4), p(u - 1.8, 14.6), p(u, 17.4), p(u + 1.8, 14.6), p(u + 1.8, -4)])).join(''));
  if (cold) g.cut('#FFFFFF', steps(1, 119, 9.4).map((u) => `M${at(...p(u - 2.6, 14.4))}Q${at(...p(u - 2, 19))} ${at(...p(u, 19))}T${at(...p(u + 2.6, 14.4))}Z`).join('')); else { g.cut(tone(a.leaf[1]), steps(4, 118, 12).map((u) => grass(r, ...p(u, -2), 11 * k, 5, 0.7 * k)).join('')); const tones = hot ? [C.mustard, C.orange, C.mustard] : bloom ? [C.orange, C.white, '#F2B79B'] : [C.orange, C.cream, '#E59C7C']; steps(5, 116, 8.6).forEach((u, i) => { const v = r.in(7, 12); g.ink(tone(a.leaf[0] === '#E08E6C' ? '#7C9A5E' : a.leaf[0]), q(1), stroke(p(u, -2), p(u, v))); g.cut(tone(tones[i % 3]), petals(...p(u, v + 1), (hot ? 3.6 : 2.6) * k, i * 20)); g.ink(tone(hot ? '#6B3E17' : C.mustard), q(hot ? 2.8 : 1.7), stroke(p(u, v + 1), p(u + 0.1, v + 1))); }); }
  out.push(...g.art());
  if (bloom) { const b = new Heap(), bough = tone(a.bark); b.ink(bough, q(2.6), `M${at(...p(126, H - 10))}Q${at(...p(96, H - 12))} ${at(...p(70, H - 30))}`); b.ink(bough, q(1.5), `${stroke(p(98, H - 14.6), p(88, H - 4))}${stroke(p(86, H - 20), p(86, H - 34))}${stroke(p(108, H - 12), p(102, H - 26))}`); for (const [u, v] of [[72, -29], [80, -23], [88, -4], [86, -35], [94, -17], [102, -27], [110, -10], [78, -33], [99, -8], [92, -28]]) { b.cut(tone('#FBD9C6'), petals(...p(u, H + v), 4.2 * k, u * 7)); b.ink(tone(C.orange), q(1.8), stroke(p(u, H + v), p(u + 0.1, H + v))); } b.cut(tone('#FBD9C6'), [[40, 0.5], [64, 0.42], [30, 0.3], [52, 0.66], [74, 0.24]].map(([u, v]) => leaf(...p(u, H * v), 3.6 * k, 2.4 * k, u * 9)).join('')); out.push(...b.art()); }
  if (cold) out.push(line(Array.from({ length: 34 }, () => { const u = r.in(2, 118), v = r.in(14, H - 2); return stroke(p(u, v), p(u + 0.1, v)); }).join(''), '#FFFFFF', q(2.1)));
  if (wet) out.push(line(Array.from({ length: 30 }, () => { const u = r.in(2, 120), v = r.in(10, H - 6); return stroke(p(u, v), p(u - 1.4, v - 7)); }).join(''), tone('#C9D2D2'), q(0.9), { o: 0.6 }));
  return out;
}
