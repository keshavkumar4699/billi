import { C } from '../../theme.ts';
import type { Art, Pt } from '../draw.ts';
import { Heap, block, dashes, mix, shape, stroke, type Dice } from './craft.ts';

/** How a street looks: the trim, the shade, dark glass, and how much haze lies over all of it. */
export type Street = { trim: string; deep: string; glass: string; haze: [color: string, strength: number] };
export type House = { x: number; w: number; top: number; wall: string; gable: 'steps' | 'bell' | 'roof'; /** Windows with a light on, counted row by row from the top, and 99 for the attic. */ lit?: number[]; door?: string; shutters?: string; blooms?: boolean };

/**
 * Narrow houses by the canal, drawn to the last window bar. `g` is the street they stand on. They are laid down together,
 * layer by layer, so a row of ten costs no more than one.
 */
export function street(r: Dice, g: number, row: House[], look: Street): Art {
  const far = (c: string) => mix(c, ...look.haze), trim = far(look.trim), deep = far(look.deep), glass = far(look.glass), on = far(C.amber[1]), glow = far(C.amber[2]), pot = far('#9A5B3C'), tile = far('#8A5A45'), box = far('#7A4B2A'), green = far('#64795A');
  const [back, walls, roofs, lines, frames, panes, bars] = Array.from({ length: 7 }, () => new Heap());
  for (const h of row) {
    const { x, w, top } = h, wall = far(h.wall), m = x + w / 2, k = w / 2, lit = h.lit ?? [], roof = h.gable === 'roof';
    // The chimney stands behind the gable.
    const cx = x + w * 0.78; back.cut(pot, `${block(cx - 5, top + 84, cx, top + 96)}${block(cx + 1.6, top + 84, cx + 6, top + 93)}`); back.cut(deep, block(cx - 7, top, cx + 7, top + 84)); back.cut(trim, block(cx - 9, top + 82, cx + 9, top + 87));
    const crown: Pt[] = h.gable === 'steps' ? [0, 1, 2, 3].flatMap((i): Pt[] => [[x + k * i * 0.24, top + 2 + i * 19], [x + k * i * 0.24, top + 19 + i * 19]]) : h.gable === 'bell' ? [[x, top], [x + k * 0.16, top + 8], [x + k * 0.3, top + 30], [x + k * 0.4, top + 52], [m - k * 0.34, top + 66], [m - k * 0.3, top + 76]] : [[x - 5, top - 2], [m, top + 80]];
    const whole = roof ? [...crown, [x + w + 5, top - 2] as Pt] : [...crown, ...crown.map(([p, q]): Pt => [2 * m - p, q]).reverse()];
    walls.cut(wall, block(x, g, x + w, top + 1)); (roof ? roofs : walls).cut(roof ? tile : wall, shape(whole));
    if (roof) lines.ink(far('#A4705A'), 1.8, [0, 1, 2, 3, 4, 5].map((i) => { const y = top + 8 + i * 11, e = k * (1 - (y - top) / 82); return Array.from({ length: Math.floor((e * 2) / 9) }, (_, j) => stroke([m - e + 3 + j * 9 + (i % 2) * 4, y], [m - e + 7 + j * 9 + (i % 2) * 4, y])).join(''); }).join(''));
    lines.cut(deep, block(x + w - 6, g, x + w, top - 1)); lines.ink(trim, 3.4, `${stroke(...whole)}${stroke([x, top], [x + w, top])}`);
    const n = w > 96 ? 3 : 2, ww = 20, rows = Math.floor((top - g - 50) / 58) + 1;
    lines.ink(deep, 1.5, Array.from({ length: rows }, (_, i) => dashes(r, 4, x + 4, x + w - 10, top - 58 - i * 58, top - 52 - i * 58, [6, 12])).join('') + dashes(r, 4, x + 6, x + w - 12, g + 8, g + 52, [6, 11]) + dashes(r, 3, m - k * 0.5, m + k * 0.5, top + 6, top + 12, [6, 11]), 0.75);
    for (let i = 0; i < rows; i++) for (let c = 0; c < n; c++) {
      const y = top - 44 - i * 58, px = x + ((w - 6) * (c + 0.5)) / n - ww / 2 + 1, yes = lit.includes(i * 10 + c);
      if (y < g + 58) continue;
      if (h.shutters && i) for (const e of [px - 10, px + ww + 3]) { frames.cut(far(h.shutters), block(e, y - 1, e + 7, y + 33)); bars.ink(deep, 1.2, [6, 12, 20, 26].map((q) => stroke([e + 1.6, y + q], [e + 5.4, y + q])).join(''), 0.7); }
      frames.cut(trim, block(px - 2.6, y - 2.6, px + ww + 2.6, y + 35)); panes.cut(yes ? on : glass, block(px, y, px + ww, y + 32));
      if (yes) panes.cut(glow, block(px + 2, y + 2, px + ww - 2, y + 15)); else panes.ink(far('#6C7C84'), 1.5, stroke([px + 3, y + 20], [px + 8, y + 29]));
      bars.ink(trim, 1.7, `${stroke([px + ww / 2, y], [px + ww / 2, y + 32])}${stroke([px, y + 18], [px + ww, y + 18])}`); bars.cut(deep, block(px - 4, y - 6, px + ww + 4, y - 2.6));
      if (h.blooms && y - 58 < g + 58) { bars.cut(green, [0, 1, 2, 3, 4, 5].map((q) => { const u = px - 2 + (q * ww) / 5; return `M${(u - 1).toFixed(1)} ${(-(y - 2)).toFixed(1)}a3.6 3.8 0 1 1 7.2 0z`; }).join('')); bars.cut(box, block(px - 2, y - 9, px + ww + 2, y - 2)); for (let q = 0; q < 6; q++) { const u = px + 1.4 + (q * (ww - 2)) / 5, v = y + 1.4 + (q % 3); bars.ink(far(q % 2 ? C.orange : C.cream), 3.2, stroke([u, v], [u + 0.1, v])); } }
    }
    // A small window under the top, and a door up two steps.
    const ay = top + (roof ? 22 : 24); frames.cut(trim, block(m - 9.6, ay - 2.6, m + 9.6, ay + 22)); panes.cut(lit.includes(99) ? on : glass, block(m - 7, ay, m + 7, ay + 19)); bars.ink(trim, 1.7, `${stroke([m, ay], [m, ay + 19])}${stroke([m - 7, ay + 10], [m + 7, ay + 10])}`);
    if (!roof) bars.ink(deep, 2.4, stroke([m, ay + 27], [m, ay + 37]));
    const d = x + w * 0.25, panel = far(h.door ?? '#7C3B25'); frames.cut(trim, block(d - 13, g, d + 13, g + 54)); panes.cut(panel, block(d - 9.4, g, d + 9.4, g + 40)); panes.cut(on, block(d - 9.4, g + 43, d + 9.4, g + 50)); bars.ink(mix(panel, '#1F1D17', 0.35), 1.4, `${stroke([d - 5, g + 8], [d - 5, g + 32])}${stroke([d + 5, g + 8], [d + 5, g + 32])}`); bars.ink(on, 2.4, stroke([d + 6.6, g + 20], [d + 6.7, g + 20])); frames.cut(trim, `${block(d - 16, g, d + 16, g + 4)}${block(d - 20, g - 4, d + 20, g)}`);
    if (w > 90) { const e = x + w * 0.66, yes = lit.includes(50); frames.cut(trim, block(e - 22, g + 11, e + 22, g + 50)); panes.cut(yes ? on : glass, block(e - 19, g + 14, e + 19, g + 47)); bars.ink(trim, 1.7, `${stroke([e - 6.4, g + 14], [e - 6.4, g + 47])}${stroke([e + 6.4, g + 14], [e + 6.4, g + 47])}${stroke([e - 19, g + 36], [e + 19, g + 36])}`); if (yes) panes.cut(glow, block(e - 17, g + 16, e + 17, g + 24)); }
  }
  return [back, walls, roofs, lines, frames, panes, bars].flatMap((h) => h.art());
}

/** Street lamps with a lit flame: first the posts, then the lanterns. */
export function lamps(of: [x: number, y: number, tall: number][], iron = '#35424A'): Art {
  const rest = new Heap(), light = new Heap(), frame = new Heap();
  for (const [x, y, tall] of of) {
    const s = tall / 122, p = (u: number, v: number): Pt => [x + u * s, y + v * s], w = (v: number) => Math.round(v * s * 2) / 2;
    rest.ink(iron, w(6), stroke(p(0, 0), p(0, 122))); rest.ink(iron, w(4.4), `${stroke(p(-10, 2), p(10, 2))}${stroke(p(-7, 11), p(7, 11))}${stroke(p(-15, 110), p(15, 110))}${stroke(p(-5, 74), p(5, 74))}`); rest.ink(iron, w(2.2), `${stroke(p(-15, 110), p(-18, 114), p(-16, 120))}${stroke(p(15, 110), p(18, 114), p(16, 120))}`);
    light.cut(C.amber[1], shape([p(-10, 124), p(10, 124), p(17, 162), p(-17, 162)])); light.cut(C.amber[2], shape([p(-6.6, 127), p(6.6, 127), p(11, 157), p(-11, 157)])); light.cut('#FFFBEA', shape([p(-2.6, 130), p(2.6, 130), p(4.6, 139), p(0, 152), p(-4.6, 139)]), w(2));
    frame.ink(iron, w(2.5), `${stroke(p(-10, 124), p(-17, 162))}${stroke(p(10, 124), p(17, 162))}${stroke(p(-12, 124), p(12, 124))}`); frame.ink(iron, w(1.6), `${stroke(p(-5.4, 126), p(-8.6, 160))}${stroke(p(5.4, 126), p(8.6, 160))}`); frame.cut(iron, `${shape([p(-22, 161), p(22, 161), p(9, 178), p(-9, 178)])}${shape([p(-5, 178), p(5, 178), p(3.4, 185), p(-3.4, 185)])}`); frame.ink('#71828A', w(1.7), stroke(p(-15, 164), p(11, 164)));
  }
  return [...rest.art(), ...light.art(), ...frame.art()];
}
