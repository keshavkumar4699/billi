import type { CatId } from './cats.ts';
import { fill, flatten, line, seeded, type Art, type Curve, type Pt } from './draw.ts';

/** Is the point inside the shape? */
function inside(shape: Pt[], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [ax, ay] = shape[i], [bx, by] = shape[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

const kept = new Map<string, Art>();
/**
 * The paper's own flecks, light and dark, the way the artwork has them. They sit in the same places for ever, so they cost
 * nothing once drawn. `low` gathers more dark ones toward the floor, where the artwork's paper is darkest.
 */
export function grain(key: string, shape: Curve, colors: [light: string, dark: string], o: { light: number; dark: number; low?: number; seed?: number }): Art {
  let a = kept.get(key);
  if (!a) {
    const pts = flatten(shape, 6), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), r = seeded(o.seed ?? key.length * 7 + key.charCodeAt(1));
    const flecks = (n: number, low: number) => {
      let d = '';
      for (let i = 0, tries = 0; i < n && tries < n * 6; tries++) {
        const x = x0 + r() * (x1 - x0), y = low ? y1 - (y1 - y0) * r() ** (1 + low) : y0 + r() * (y1 - y0);
        if (!inside(pts, x, y)) continue;
        const a2 = r() * Math.PI, len = r() * r() * 1.5;
        d += `M${x.toFixed(1)} ${y.toFixed(1)}l${(Math.cos(a2) * len).toFixed(1)} ${(Math.sin(a2) * len).toFixed(1)}`;
        i++;
      }
      return d;
    };
    kept.set(key, (a = [line(flecks(o.dark, o.low ?? 0), colors[1], 0.7, { o: 0.42 }), line(flecks(o.light, 0), colors[0], 0.55, { o: 0.5 })]));
  }
  return a;
}

/** How many flecks each coat has. The fine grain comes from the sheet of paper laid over every picture (see ui/Grain). */
export const GRAIN: Record<CatId, { light: number; dark: number; low: number }> = {
  C1: { light: 26, dark: 150, low: 1.1 }, C2: { light: 90, dark: 20, low: 0 }, C3: { light: 30, dark: 170, low: 1.3 },
  C4: { light: 50, dark: 230, low: 2.2 }, C5: { light: 70, dark: 90, low: 0.5 }, C6: { light: 80, dark: 20, low: 0 },
};

/** The artwork's paper is darker near the floor. A few flat, uneven layers do the same without a gradient. */
const LOW: Partial<Record<CatId, [color: string, strength: number]>> = { C1: ['#C98F4A', 0.04], C3: ['#B08C58', 0.05], C4: ['#B93A08', 0.07], C5: ['#3E3D3A', 0.036] };
export const floorShade = (id: CatId): Art => {
  const low = LOW[id];
  return low ? [[74, 5], [60, -4], [46, 4], [33, -4], [21, 3], [10, -2]].map(([y, w], i) => fill(`M-80 ${-y + w}Q-58 ${-y - w} -36 ${-y}T4 ${-y - w * 0.4}T40 ${-y + w * 0.6}T80 ${-y - w}L80 6L-80 6Z`, low[0], low[1] * (1 + i * 0.16))) : [];
};
