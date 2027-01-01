import type { Owned } from '../state/types.ts';
import type { GiftId } from '../care/lore.ts';
import { C } from '../theme.ts';
import { dot, fill, group, line, oval, starPath, type Art } from './draw.ts';

/** Her belongings as small still objects, each in a box from -50 to 50. */
const INK = C.ink, RED = C.collar, DARK = '#CC8A10';
const shadow = (w = 30, y = 42) => oval(0, y, w, 4, INK, 0.1);

export const ITEM_ART: Record<Owned, Art> = {
  raincoat: [shadow(28), fill('M-15 -32Q0 -42 15 -32L34 -6L22 4L19 -3L22 38L-22 38L-19 -3L-22 4L-34 -6Z', C.mustard), fill('M-15 -32Q0 -20 15 -32Q12 -14 0 -14Q-12 -14 -15 -32Z', DARK), line('M0 -14L0 38', DARK, 2.4), dot(6, -4, 2.3, '#8A5A08'), dot(6, 9, 2.3, '#8A5A08'), dot(6, 22, 2.3, '#8A5A08'), line('M-16 16L-7 16', DARK, 2.6)],
  jumper: [shadow(28), fill('M-14 -32L14 -32L36 -14L27 2L20 -4L20 36L-20 36L-20 -4L-27 2L-36 -14Z', '#E8641C'), fill('M-14 -32L14 -32L11 -24Q0 -18 -11 -24Z', '#B94C10'), line('M-20 -2l5 -6l5 6l5 -6l5 6l5 -6l5 6l5 -6l5 6M-20 12l5 -6l5 6l5 -6l5 6l5 -6l5 6l5 -6l5 6', C.cream, 2.8), fill('M-20 29L20 29L20 36L-20 36Z', '#B94C10')],
  scarf: [shadow(30), fill('M-34 -14Q-30 -30 0 -28Q32 -28 34 -12Q34 4 0 4Q-34 4 -34 -14Z', C.orange), fill('M-18 -14Q-16 -20 0 -19Q16 -19 18 -13Q16 -7 0 -7Q-16 -7 -18 -14Z', '#B94C10'), fill('M8 -2L24 -4L30 32L12 35Z', C.orange), line('M14 10L27 8M15 20L29 18', C.cream, 3), line('M13 35L12 41M18 35L18 41M24 34L25 40M29 33L31 39', '#E25F12', 2.4)],
  ribbon: [shadow(22), fill('M-3 -4L-34 -22Q-40 -4 -34 14L-3 2Z', RED), fill('M3 -4L34 -22Q40 -4 34 14L3 2Z', RED), fill('M-4 2L-16 36L-6 32L2 38L6 2Z', '#74251A'), fill('M4 2L16 36L8 31L0 34Z', RED), dot(0, -1, 7, '#A63A2C'), line('M-12 -4L-26 -10M12 -4L26 -10', '#74251A', 2)],
  hat: [shadow(36, 26), oval(0, 14, 42, 11, '#E8BE6B'), fill('M-22 13Q-22 -24 0 -24Q22 -24 22 13Q0 20 -22 13Z', '#F2CF85'), fill('M-22 13Q-22 4 -21 1Q0 9 21 1Q22 4 22 13Q0 20 -22 13Z', C.orange), line('M-12 -14Q0 -19 12 -14M-16 -5Q0 1 16 -5M-34 15Q0 27 34 15', '#D3A24B', 1.8)],
  bobble: [shadow(28, 32), dot(0, -30, 11, C.cream), line('M-7 -33L-10 -38M6 -34L9 -39M0 -38L0 -42', C.cream, 3), fill('M-28 14Q-28 -24 0 -24Q28 -24 28 14Z', C.slate), line('M-26 -2l6 -6l6 6l6 -6l6 6l6 -6l6 6l6 -6l6 6', C.mustard, 3), fill('M-32 12Q-32 8 -28 8L28 8Q32 8 32 12L32 24Q32 28 28 28L-28 28Q-32 28 -32 24Z', '#465056'), line('M-22 12L-22 24M-11 12L-11 24M0 12L0 24M11 12L11 24M22 12L22 24', C.slate, 2.2)],
  shades: [shadow(30, 22), dot(-18, 0, 16, '#171612'), dot(18, 0, 16, '#171612'), line('M-4 -3Q0 -7 4 -3M-34 -3L-44 -8M34 -3L44 -8', '#171612', 4), line('M-25 5L-15 -8M11 5L21 -8', '#6B6A66', 3)],
  pack: [shadow(28), fill('M-26 34C-34 6 -26 -18 0 -20C26 -20 34 4 27 34Q0 40 -26 34Z', C.mustard), fill('M-28 2Q0 18 29 2C26 -14 16 -20 0 -20C-18 -20 -26 -12 -28 2Z', DARK), line('M-9 10L-9 20M9 10L9 20', C.cream, 4), fill('M-24 -18Q-32 -28 -24 -34L22 -36Q32 -30 26 -19Z', C.cream), line('M-14 -35L-15 -19M14 -36L15 -19', C.orange, 3.4), oval(25, -27, 5, 8, '#E8C98E')],
  mouse: [shadow(28, 26), line('M26 12Q42 16 38 0Q36 -8 44 -10', '#8A9297', 3), fill('M-34 16Q-24 -18 6 -16Q30 -12 28 16Q28 22 20 22L-26 22Q-36 22 -34 16Z', C.slate), dot(-4, -14, 9, '#465056'), dot(-4, -14, 5, C.orange), dot(-22, 7, 2.6, INK), dot(-34, 15, 2.8, C.orange), line('M8 2L16 2M10 10L20 10', '#7C868B', 2)],
  ball: [shadow(26, 32), dot(0, 2, 28, C.orange), line('M-24 -10Q0 8 26 -8M-27 2Q-2 20 26 6M-18 -19Q8 -12 18 24M-4 -26Q22 -8 10 28', '#FFA25E', 2.6), line('M14 27Q30 34 42 26Q50 20 40 16', C.orange, 3.4)],
  parasol: [shadow(18, 44), line('M0 -36L0 36Q0 43 7 43Q13 43 13 37', C.woodDark, 4), fill('M-42 2A42 38 0 0 1 42 2Q35 -4 28 2Q21 -4 14 2Q7 -4 0 2Q-7 -4 -14 2Q-21 -4 -28 2Q-35 -4 -42 2Z', C.orange), fill('M-14 2Q-13 -26 0 -36Q13 -26 14 2Q7 -4 0 2Q-7 -4 -14 2Z', C.cream), dot(0, -37, 3.4, C.woodDark)],
  cushion: [shadow(40, 24), fill('M-36 18Q-44 0 -32 -6Q0 -14 32 -6Q44 0 36 18Q0 26 -36 18Z', DARK), oval(0, -2, 37, 13, C.mustard), line('M-16 -3Q0 3 16 -3', DARK, 2.6), dot(0, -1, 3, '#B9790A')],
  blanket: [shadow(36, 30), fill('M-36 24L-36 -2Q-36 -8 -30 -8L30 -8Q36 -8 36 -2L36 24Q36 28 30 28L-30 28Q-36 28 -36 24Z', '#F6DDA9'), fill('M-36 8Q-36 -14 -28 -14L32 -14Q38 -14 36 8Q0 14 -36 8Z', '#FBEBC6'), line('M-34 1Q0 7 36 1M-35 18L36 18', C.mustard, 3), line('M-35 23L36 23', C.orange, 2.4)],
};

export const GIFT_ART: Record<GiftId, Art> = {
  leaf: [shadow(20, 34), fill('M-26 26C-34 -12 -6 -36 30 -34C32 2 10 32 -26 26Z', C.leaf), line('M-34 35L14 -18M-12 11L-14 -8M2 -4L1 -20M-6 4L14 3', C.leafDark, 2.8)],
  feather: [fill('M-20 30C-28 0 0 -36 32 -40C34 -12 14 20 -20 30Z', C.slate), fill('M-10 20C-14 0 6 -22 32 -40C26 -18 12 8 -10 20Z', '#8A9499'), line('M-32 42L26 -32', C.cream, 2.4)],
  button: [shadow(22, 30), dot(0, 0, 27, '#A97F32'), dot(0, -2, 26, C.brass), dot(0, -2, 18, '#D9B566'), ...[[-5, -7], [5, -7], [-5, 3], [5, 3]].map(([x, y]) => dot(x, y, 2.8, '#7E5C1E'))],
  mouse: ITEM_ART.mouse,
  shell: [shadow(26, 30), fill('M0 28L-34 -2Q-34 -30 0 -32Q34 -30 34 -2Z', '#F6CDA2'), line('M0 26L-24 -14M0 26L-9 -28M0 26L9 -28M0 26L24 -14', '#DE9C62', 2.8), fill('M-10 24L10 24L7 32L-7 32Z', '#DE9C62')],
  acorn: [shadow(18, 38), fill('M-20 -4L20 -4Q20 24 0 36Q-20 24 -20 -4Z', '#C98A45'), fill('M-25 -4Q-25 -24 0 -24Q25 -24 25 -4Q0 3 -25 -4Z', C.woodDark), line('M0 -24Q0 -34 6 -38', C.woodDark, 5), line('M-16 -12L-8 -6M-4 -16L4 -6M9 -16L17 -8', C.wood, 2.2)],
  bell: [shadow(20, 36), dot(0, 28, 6, '#8A6A2C'), fill('M-26 26Q-20 20 -20 2Q-20 -22 0 -22Q20 -22 20 2Q20 20 26 26Z', C.brass), line('M-26 26L26 26', '#9C7630', 4), dot(0, -26, 5, '#9C7630'), line('M-10 -8Q-11 4 -11 14', '#E6C987', 3.4)],
  pebble: [shadow(30, 24), fill('M-32 16Q-36 -10 -8 -18Q26 -24 34 4Q36 20 14 22Q-24 24 -32 16Z', '#B7A98C'), fill('M-20 -4Q-10 -14 8 -14Q-2 -8 -12 2Z', '#D4C8AE'), line('M-4 10Q10 4 24 8', '#9C8E71', 2.4)],
  key: [{ k: 'c', x: -18, y: -12, r: 13, s: C.brass, w: 7 }, line('M-8 -2L28 30M14 18L23 9M22 25L30 17', C.brass, 7), line('M-7 -4L26 25', '#E6C987', 1.8)],
  string: [line('M-34 20Q-20 -20 0 -4Q16 10 2 20Q-16 28 -12 4Q-6 -28 22 -20Q40 -14 30 6Q22 20 38 28', C.orange, 4.4), line('M-34 20L-40 26M38 28L44 24', C.orange, 4)],
  stamp: [fill('M-27 -33L-22 -33A4 4 0 0 0 -14 -33L-11 -33A4 4 0 0 0 -3 -33L1 -33A4 4 0 0 0 9 -33L12 -33A4 4 0 0 0 20 -33L27 -33L27 33L-27 33Z', C.white), fill('M-20 -25L20 -25L20 25L-20 25Z', '#8FB0B2'), dot(8, -12, 7, C.mustard), fill('M-20 25L-20 8L-6 -6L8 12L14 6L20 14L20 25Z', C.slate), line('M-30 36L30 36', '#E3D5B4', 2)],
  petal: [fill('M-4 32C-34 14 -24 -26 6 -34C26 -14 26 18 -4 32Z', '#F58B55'), fill('M-4 32C-18 12 -12 -14 6 -34C12 -10 8 16 -4 32Z', '#F9B184'), line('M-4 32Q-2 4 5 -24', '#E2661C', 2)],
};

export const starArt = (f: string): Art => [fill(starPath(30, 0.42), f)];
export const boxed = (a: Art, s = 1): Art => [group(a, `scale(${s})`)];
