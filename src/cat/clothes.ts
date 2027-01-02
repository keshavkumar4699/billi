import { C } from '../theme.ts';
import { CATS, type CatId } from './cats.ts';
import { bendCurve, dot, fill, group, line, move, oval, toD, type Art, type Pt } from './draw.ts';
import type { Torso } from './bodies.ts';
import { headOf } from './face.ts';
import type { Pose } from './pose.ts';

export type Item = 'scarf' | 'ribbon' | 'hat' | 'bobble' | 'raincoat' | 'jumper' | 'shades' | 'pack';

export const WEAR_COLOR: Record<Item, string> = {
  scarf: C.orange, ribbon: '#C8402C', hat: C.mustard, bobble: C.slate, raincoat: C.mustard, jumper: '#E8641C', shades: '#171612', pack: C.mustard,
};
/** Orange wool disappears on the orange cat, so she gets slate blue. */
export const woolFor = (id: CatId) => (id === 'C4' ? { wool: C.slate, dark: '#465056' } : { wool: C.orange, dark: '#D9560F' });
const DEEP = '#C98A10', r2 = (v: number) => Math.round(v * 100) / 100;

/** Hats and sunglasses, in head units. They follow the lean her head has in the artwork. */
export function headWear(id: CatId, items: Item[], tilt: number): Art {
  const out: Art = [], h = headOf(id), { hw, hh } = CATS[id], up = (t: number): Pt => { const a = (h.slope * Math.PI) / 180, d = hh * t + h.mid[1]; return [h.mid[0] + Math.sin(a) * d, h.mid[1] - Math.cos(a) * d]; };
  const [x, y] = up(0.95), lean = h.slope - tilt * 0.25;
  if (items.includes('hat')) {
    out.push(group([
      oval(0, 1.6, hw * 1.06, 6.2, '#D98F0E'), oval(0, 0.2, hw * 1.06, 5.4, '#F2B136'),
      fill('M-18.5 1C-19 -27 -9 -30 0 -30C9 -30 19 -27 18.5 1C8 5.4 -8 5.4 -18.5 1Z', C.mustard), line('M-16.4 -13Q0 -8 16.4 -13M-14.4 -20Q0 -16 14.4 -20', DEEP, 0.9),
      fill('M-18.7 1C-18.9 -3 -18.9 -6 -18.5 -8C-8 -3.6 8 -3.6 18.5 -8C18.9 -6 18.9 -3 18.7 1C8 5.4 -8 5.4 -18.7 1Z', C.orange), fill('M10 1.8L16 -5L21 -1L17 3.6Z', '#D9560F'),
    ], move(x, y + 3, lean)));
  }
  if (items.includes('bobble')) {
    const w = hw * 0.66;
    out.push(group([
      dot(0, -27, 8, C.cream), line('M-5 -31L-7 -34M0 -33L0 -36.6M5 -31L7.4 -34M-7.4 -26L-10.6 -26.6M7.4 -26L10.6 -26.6', C.cream, 2.2),
      fill(`M${r2(-w)} 4C${r2(-w)} -27 ${r2(w)} -27 ${r2(w)} 4Z`, C.slate), line(`M${r2(-w * 0.86)} -7l4.4 -4.4l4.4 4.4l4.4 -4.4l4.4 4.4l4.4 -4.4l4.4 4.4l4.4 -4.4l4.4 4.4`, C.mustard, 2.1),
      fill(`M${r2(-w - 2)} 4C${r2(-w - 3)} -3 ${r2(-w)} -4 ${r2(-w + 2)} -4Q0 1 ${r2(w - 2)} -4C${r2(w)} -4 ${r2(w + 3)} -3 ${r2(w + 2)} 4Q0 9.6 ${r2(-w - 2)} 4Z`, C.orange),
      line(Array.from({ length: 9 }, (_, i) => { const u = -0.86 + i * 0.215, q = 1 - u * u; return `M${r2(u * w)} ${r2(-3 + q * 3)}L${r2(u * w)} ${r2(4.4 + q * 2)}`; }).join(''), '#D9560F', 1.1),
    ], move(x, y + 4, lean)));
  }
  if (items.includes('shades') && CATS[id].eyes !== 'glasses') {
    const e = h.arcs.length ? h.arcs.map((a): Pt => [(a[0] + a[2]) / 2, (a[1] + a[3]) / 2 - 2.5]) : h.rounds.map((r): Pt => [r[0], r[1] + (CATS[id].eyes === 'lids' ? 4 : 0)]), d = (e[1][0] - e[0][0]) / 2, mx = (e[0][0] + e[1][0]) / 2, my = (e[0][1] + e[1][1]) / 2;
    const lens = (s: number) => `M${r2(s * (d - 11.6))} -8.4L${r2(s * (d + 12))} -10C${r2(s * (d + 14))} 1 ${r2(s * (d + 9))} 10.6 ${r2(s * d)} 10.6C${r2(s * (d - 9))} 10.6 ${r2(s * (d - 12.6))} 1 ${r2(s * (d - 11.6))} -8.4Z`;
    const frame = id === 'C2' || id === 'C6' ? '#F3E3BF' : '#171612';
    out.push(group([line(`M${r2(-d - 11)} -8.6L${r2(-hw * 1.02 - h.mid[0] * 0)} -7.4M${r2(d + 11)} -8.6L${r2(hw * 1.02)} -7.4`, frame, 1.8), line(`M${r2(-d + 10)} -7Q0 -11.4 ${r2(d - 10)} -7`, frame, 2.6), line(lens(-1), frame, 2.6), line(lens(1), frame, 2.6), fill(lens(-1), '#171612'), fill(lens(1), '#171612'),
      line(`M${r2(-d - 6)} 2.6L${r2(-d + 1)} -5.4M${r2(d - 6)} 2.6L${r2(d + 1)} -5.4`, '#5E6B72', 2)], move(mx, my, h.slope)));
  }
  return out;
}

/** A scarf or a bow. `room` is how far the scarf can hang before it meets the floor. */
export function neckWear(items: Item[], n: number, lag: number, id: CatId = 'C2', room = 99): Art {
  const out: Art = [], { wool, dark } = woolFor(id), w = Math.max(16, n + 3);
  if (items.includes('scarf')) {
    out.push(
      group([
        fill('M-7 0L7 0L10 37L-6 38.6Z', dark), fill('M-6.6 9L8 7.6L8.5 13L-6.4 14.6ZM-6.2 21L9 19.4L9.4 24.8L-6 26.4Z', C.cream),
        line('M-4.6 38L-5 43M-1 38L-1.2 43.4M2.8 37.6L3 43M6.4 37.2L7 42.4', dark, 1.9),
      ], move(w * 0.46, 8, -9 - lag, 1, Math.max(0.3, Math.min(1, (room - 6) / 44)))),
      fill(`M${r2(-w - 1)} 2C${r2(-w * 0.5)} 7 ${r2(w * 0.5)} 7 ${r2(w + 1)} 1C${r2(w + 5)} 5 ${r2(w + 4)} 13 ${r2(w)} 15C${r2(w * 0.5)} 21.4 ${r2(-w * 0.5)} 21.4 ${r2(-w)} 16C${r2(-w - 4)} 14 ${r2(-w - 5)} 6 ${r2(-w - 1)} 2Z`, wool),
      line(`M${r2(-w * 0.62)} 5.4L${r2(-w * 0.72)} 18.6M${r2(-w * 0.14)} 6.6L${r2(-w * 0.2)} 20.2M${r2(w * 0.36)} 6L${r2(w * 0.34)} 19.6`, C.cream, 3.4),
      line(`M${r2(-w + 1)} 9.6Q0 16.4 ${r2(w - 1)} 8.8`, dark, 1.5),
    );
  }
  if (items.includes('ribbon')) {
    out.push(group([
      fill('M-1 2L-10 20L-5.6 18.6L-3.4 22.4L2 6ZM1 2L10 19L5.6 18.2L3.8 22L-1 6Z', '#A2301F'),
      fill('M0 1C-6 -11 -20 -13 -20.6 -1C-21 11 -7 8 0 1ZM0 1C6 -11 20 -13 20.6 -1C21 11 7 8 0 1Z', '#CC4630'), line('M-5 0.4L-14 -3.4M5 0.4L14 -3.4', '#A2301F', 1.5), fill('M-4.4 -3.6Q0 -5.4 4.4 -3.6L4 5Q0 6.6 -4 5Z', '#A2301F'),
    ], move(0, 8.6, lag * 0.6)));
  }
  return out;
}

/** What she wears over her body. It is cut from her own outline, a little larger, so it always fits. */
export function coatArt(id: CatId, items: Item[], t: Torso, p: Pose, g: number): { art: Art; color: string } | null {
  const rain = items.includes('raincoat'), knit = items.includes('jumper');
  if (!rain && !knit) return null;
  const color = rain ? C.mustard : id === 'C4' ? C.slate : '#E8641C', deep = rain ? DEEP : id === 'C4' ? '#465056' : '#B94C10', sit = p.body === 'sit', d = toD(t.curve);
  const top = sit ? t.neck[1] - 3 : -240, hem = sit ? -21 * g * p.h : -7 * g, wool = C.cream, wave = (y: number, k = 1) => `M-90 ${r2(y)}${Array.from({ length: 16 }, (_, i) => `l${5.6 * k} ${(i % 2 ? 5.6 : -5.6) * k}l${5.6 * k} ${(i % 2 ? -5.6 : 5.6) * k}`).join('')}`;
  // The cloth is a little larger than she is. Seams, pockets and knitting stay inside it.
  const cloth = toD(bendCurve(t.curve, (x, y) => [x + Math.sign(x) * 2.5, y - (sit ? 0 : 2.5)])), body: Art = [line(`M-90 ${r2(hem - 2.6)}L90 ${r2(hem - 2.6)}`, deep, 5.4)];
  if (rain && sit) {
    const x = (v: number) => t.neck[0] + (t.belly[0] - t.neck[0]) * v, y = (v: number) => t.neck[1] * (1 - v);
    body.push(
      line(`M${r2(x(0) + 4)} ${r2(y(0))}L${r2(x(1) + 4)} ${r2(y(1))}`, deep, 1.7), ...[0.17, 0.35, 0.53].map((v) => dot(x(v) + 8.6, y(v), 2.3, '#8A5A08')),
      fill(`M${r2(t.belly[0] - 27 * g)} ${r2(y(0.62))}l${r2(15 * g)} 0l${r2(-0.8 * g)} ${r2(5 * g)}l${r2(-13.6 * g)} 0ZM${r2(t.belly[0] + 15 * g)} ${r2(y(0.62))}l${r2(15 * g)} 0l${r2(-0.8 * g)} ${r2(5 * g)}l${r2(-13.6 * g)} 0Z`, deep),
    );
  } else if (knit) {
    const from = sit ? t.neck[1] * 0.8 : t.belly[1] * 1.9, gap = sit ? t.neck[1] * -0.27 : 22 * g;
    body.push(line(wave(from), wool, 2.3), line(wave(from + gap), wool, 2.3), sit ? line(wave(from + gap * 2), wool, 2.3) : null, line(Array.from({ length: 34 }, (_, i) => `M${-85 + i * 5} ${r2(hem - 4.6)}l0 4`).join(''), color, 1.2));
  }
  // The hem stops short of the floor, so her feet show.
  return { art: [group([fill(d, color), line(d, color, 5), group(body, undefined, { clip: cloth })], undefined, { clip: `M-130 ${r2(top)}L130 ${r2(top)}L130 ${r2(hem)}L-130 ${r2(hem)}Z` })], color };
}

/** The raincoat's hood, behind her head, with two points for her ears. */
export function hood(id: CatId): Art {
  const { hw, hh } = CATS[id], h = headOf(id);
  return [group([fill(`M${r2(-1.16 * hw)} ${r2(-0.06 * hh)}C${r2(-1.3 * hw)} ${r2(-0.7 * hh)} ${r2(-1.2 * hw)} ${r2(-1.1 * hh)} ${r2(-1 * hw)} ${r2(-1.5 * hh)}Q${r2(-0.84 * hw)} ${r2(-1.72 * hh)} ${r2(-0.62 * hw)} ${r2(-1.3 * hh)}Q0 ${r2(-1.36 * hh)} ${r2(0.58 * hw)} ${r2(-1.3 * hh)}Q${r2(0.8 * hw)} ${r2(-1.72 * hh)} ${r2(0.98 * hw)} ${r2(-1.5 * hh)}C${r2(1.2 * hw)} ${r2(-1.1 * hh)} ${r2(1.3 * hw)} ${r2(-0.7 * hh)} ${r2(1.16 * hw)} ${r2(-0.06 * hh)}Q0 ${r2(0.34 * hh)} ${r2(-1.16 * hw)} ${r2(-0.06 * hh)}Z`, C.mustard)], move(h.mid[0], 0, h.slope * 0.7))];
}

/** What she carries on the road: a cloth pack, a rolled blanket and a book. */
export function pack(id: CatId): Art {
  const plain = id === 'C1' || id === 'C4', cloth = plain ? C.slate : C.mustard, dark = plain ? '#465056' : '#D08A10';
  return [
    group([fill('M-8 0L-8 -29L11 -31L11 0Z', C.leaf), fill('M8 -1L8 -29.4L11 -29.8L11 -1Z', C.paper), line('M-4 -22L4 -22.8M-4 -18L2 -18.6', C.cream, 1.8)], 'translate(-14 -15) rotate(-14)'),
    fill('M-28 4C-34 -16 -28 -30 -9 -31C14 -33 29 -25 28 -9C28 1 22 5 18 5L-22 6C-26 6 -27 5 -28 4Z', cloth), fill('M-27 -13C-11 -5 13 -5 28 -12C27 -27 11 -32 -9 -31C-20 -30 -26 -24 -27 -13Z', dark), line('M-3 -13L-3 -5M6 -13L6 -5', C.cream, 2.8), fill('M-20 -2L-8 -1L-9 4L-20 4Z', dark),
    fill('M-25 -30Q-30 -39 -23 -44L18 -46.6Q27 -41 22 -32Z', C.cream), line('M-15 -44L-17 -31M11 -46L11 -32.6', C.orange, 3), oval(20, -39, 4.8, 7.2, '#E8C98E'), line('M18.4 -39Q20 -42 21.6 -39T20 -36', '#C9A263', 1),
  ];
}
