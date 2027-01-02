import type { Land } from '../cat/lands';
import { C, type World } from '../theme';

const parts = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (p: number[]) => `#${p.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
/** Part of the way from one colour to another. */
export const mix = (a: string, b: string, k: number) => { const x = parts(a), y = parts(b); return hex(x.map((v, i) => v + (y[i] - v) * k)); };
const light = (c: string) => parts(c).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
/** From 1 (the same) to 21 (black on white). Small words need 4.5. */
export const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
/** The same colour, darker, until words in `on` can be read against it. */
const until = (c: string, on: string, need = 4.6) => { let k = 0; while (contrast(mix(c, C.ink, k), on) < need && k < 1) k += 0.04; return mix(c, C.ink, k); };

const made = new Map<Land, World>();
/** A land she walks through, as the colours of a page. */
export function worldOf(land: Land): World {
  const held = made.get(land);
  if (held) return held;
  const panel = until(land.edge, C.white), w: World = {
    field: land.field, edge: land.edge, card: C.white, text: C.ink, soft: until(land.edge, land.field), bar: mix(land.field, land.edge, 0.42), tab: mix(land.field, C.white, 0.4),
    panel, groove: mix(panel, C.ink, 0.25), tile: mix(land.field, C.white, 0.38), glyph: until(land.edge, mix(land.field, C.white, 0.38), 3.2), chip: mix(land.field, C.white, 0.45),
  };
  made.set(land, w);
  return w;
}
