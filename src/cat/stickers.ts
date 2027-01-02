import { C } from '../theme.ts';
import { card, dot, fill, group, heartPath, line, move, oval, paw, poly, starPath, words, type Art, type Pt } from './draw.ts';

/** The app's signs, cut from the same paper as she is. Each fits a box from -50 to 50, and the app gives it a white edge. */
const INK = C.ink, W = C.white, LINE = '#CDBE9C', RUST = '#DB5F14', GOLD = '#CC8A10', WATER = '#8FB0B2', DEEP = '#465056';
const burst = (n: number, a: number, b: number): string => poly(Array.from({ length: n * 2 }, (_, i): Pt => { const q = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? b : a; return [Math.sin(q) * r, -Math.cos(q) * r]; }));
const head = (x: number, y: number, s: number, f: string, ear: string, face: string, rot = 0) => group([
  fill('M-21 -4L-24 -33L-9 -22Q0 -25 9 -22L24 -33L21 -4Q23 11 14 17Q0 25 -14 17Q-23 11 -21 -4Z', f), fill('M-19 -12L-20.5 -26L-12 -19Z', ear), fill('M19 -12L20.5 -26L12 -19Z', ear),
  line('M-14 -1Q-9 -7 -4 -1M4 -1Q9 -7 14 -1', face, 2.6), fill('M-3 5L3 5L0 9Z', face),
], move(x, y, rot, s));
const pencil = (x: number, y: number, rot: number) => group([card(-5.5, -34, 5.5, 16, 0, C.mustard), card(-5.5, -40, 5.5, -32, 2.5, C.orange), fill('M-5.5 16L5.5 16L0 30Z', C.cream), fill('M-2 25L2 25L0 30Z', INK), line('M0 -31L0 15', GOLD, 2)], move(x, y, rot));
const cloud = (f: string) => fill('M-26 10C-42 10 -46 -10 -31 -16C-30 -34 -6 -41 5 -28C18 -36 34 -25 31 -12C44 -9 42 10 27 10Z', f);
/** Not done yet: the same sign as an outline, in the colour it will have. */
const open = (d: string, f: string): Art => [{ k: 'p', d, f: W, s: f, w: 9 }];

export const STICKERS = {
  /* ---- the five tabs ---- */
  read: [fill('M-44 -19Q-22 -33 0 -21Q22 -33 44 -19L44 29Q22 16 0 31Q-22 16 -44 29Z', C.collar), fill('M-39 -23Q-19 -35 0 -23L0 23Q-19 11 -39 22Z', W), fill('M39 -23Q19 -35 0 -23L0 23Q19 11 39 22Z', '#F5E6C6'), line('M-31 -14Q-18 -20 -8 -15M-31 -4Q-18 -10 -8 -5M-31 6Q-18 0 -8 5', LINE, 3.2), line('M8 -5Q18 -10 31 -4M8 5Q18 0 31 6', LINE, 3.2), fill('M14 -31L26 -32L26 -2L20 -9L14 -2Z', C.orange)],
  bag: [group([card(-9, -28, 9, 20, 2, C.leaf), line('M-4 -19L4 -19', '#B4C78E', 2.6)], move(-15, -14, -9)), group([card(-8, -32, 8, 20, 2, C.orange), line('M-3 -23L3 -23', C.cream, 2.6)], move(4, -12, 3)), group([card(-7, -24, 7, 20, 2, C.slate)], move(20, -11, 12)), fill('M-34 -10L34 -10L39 33Q39 41 31 41L-31 41Q-39 41 -39 33Z', C.cream), fill('M-34 -10L34 -10L35 -2L-35 -2Z', '#E9C68A'), line('M-19 -6Q-19 14 0 14Q19 14 19 -6', '#A8743F', 4.6), paw(0, 27, 0.95, C.orange)],
  map: [fill('M-43 -24L-15 -33L-15 28L-43 37Z', '#9DB673'), fill('M-15 -33L15 -24L15 37L-15 28Z', '#C6D79E'), fill('M15 -24L43 -33L43 28L15 37Z', '#9DB673'), fill('M-43 -2Q-28 -12 -15 -4L-15 8Q-28 0 -43 10Z', WATER), fill('M-15 -4Q0 6 15 0L15 11Q0 17 -15 8Z', '#A9C6C6'), line('M-32 26L-31 25.9M-20 19L-19 18.9M-6 23L-5 22.9M7 25L8 24.9M19 19L20 18.9', W, 5.4), fill('M27 14C15 -3 11 -10 11 -18A16 16 0 0 1 43 -18C43 -10 39 -3 27 14Z', C.orange), dot(27, -18, 6.6, W)],
  card: [card(-43, -25, 43, 36, 8, W), fill('M-43 20L43 20L43 28Q43 36 35 36L-35 36Q-43 36 -43 28Z', C.amber[1]), card(-34, -14, -7, 15, 5, C.cream), group([head(0, 0, 0.5, INK, C.orange, C.mustard)], move(-20.5, 4)), line('M3 -9L33 -9', '#8C8371', 5.6), line('M3 3L25 3M3 13L33 13', LINE, 4.4), card(-12, -37, 12, -19, 4, C.wood), line('M-5 -28L5 -28', '#D9B07C', 2.6)],

  /* ---- reading ---- */
  heart: [fill(heartPath(34), '#DE4B34'), line('M-24 -11Q-24 -20 -15 -21', '#F4A493', 5)],
  heartOff: open(heartPath(31), '#DE4B34'),
  mark: [fill('M-21 -40L21 -40L21 39L0 23L-21 39Z', C.orange), fill('M-21 -40L21 -40L21 -29L-21 -29Z', RUST), paw(0, -3, 1.15, C.cream)],
  markOff: open('M-18 -37L18 -37L18 33L0 18L-18 33Z', C.orange),
  note: [card(-34, -36, 22, 37, 5, W), line('M-23 -20L10 -20M-23 -6L8 -6M-23 8L2 8M-23 22L-6 22', LINE, 4), pencil(22, 8, 34)],
  share: [fill('M-43 -3L43 -35L16 37L1 11Z', '#F7C254'), fill('M-43 -3L43 -35L1 11Z', C.mustard), fill('M1 11L43 -35L-9 33Z', GOLD)],
  more: [dot(0, 0, 36, C.cream), dot(-16, 0, 5.4, INK), dot(0, 0, 5.4, INK), dot(16, 0, 5.4, INK)],
  quote: [card(-42, -35, 42, 20, 15, C.slate), fill('M-20 16L-25 39L6 18Z', C.slate), fill('M-25 6C-29 -9 -22 -21 -8 -23L-6 -16C-12 -14 -15 -10 -14.5 -6L-5 -6L-5 6ZM5 6C1 -9 8 -21 22 -23L24 -16C18 -14 15 -10 15.5 -6L25 -6L25 6Z', C.cream)],
  pin: [group([line('M0 2L0 38', DEEP, 5), fill('M-15 -38L15 -38L10 -16L20 -5L20 3L-20 3L-20 -5L-10 -16Z', C.orange), fill('M-15 -38L15 -38L13.6 -31L-13.6 -31Z', RUST), line('M-5 -28L-4 -14', '#FFB37D', 4)], move(2, 0, 24))],
  marker: [line('M-38 37L14 37', C.amber[1], 8), group([card(-12, -38, 12, 12, 4, C.leaf), card(-12, -24, 12, -16, 0, C.leafDark), fill('M-12 12L12 12L7 25L-7 25Z', DEEP), fill('M-6 25L6 25L5 36L-6 31Z', C.amber[1])], move(8, -6, 32))],
  page: [fill('M-25 -41L16 -41L36 -21L36 35L-25 35Z', GOLD), fill('M-34 -35L9 -35L27 -17L27 41L-34 41Z', C.amber[1]), fill('M9 -35L27 -17L9 -17Z', RUST), line('M-23 -19L-2 -19M-23 -5L16 -5M-23 9L16 9M-23 23L5 23', '#8A5A08', 4.6)],
  words: [group([card(-20, -25, 20, 25, 6, C.leaf), words(0, 13, 38, 'A', W)], move(-15, -7, -9)), group([card(-20, -25, 20, 25, 6, C.cream), words(0, 11, 38, 'z', C.collar)], move(17, 9, 8))],

  /* ---- her things ---- */
  shop: [card(-34, -12, 34, 41, 3, C.cream), fill('M5 41L5 13Q5 4 15 4Q25 4 25 13L25 41Z', C.woodDark), dot(20.5, 24, 2.2, C.amber[1]), card(-27, 6, -3, 27, 3, WATER), line('M-15 6L-15 27', C.cream, 2.6), ...[0, 1, 2, 3, 4].map((i) => { const t = -36 + 14.4 * i, b = -45 + 18 * i; return fill(`M${t} -37L${t + 14.4} -37L${b + 18} -12A9 9 0 0 1 ${b} -12Z`, i % 2 ? W : C.orange); }), card(-39, -43, 39, -35, 3, C.collar)],
  hanger: [line('M0 -24L0 -31Q9 -33 8 -39Q6 -46 -3 -43', C.slate, 4.6), fill('M-13 -25L13 -25L41 -6L30 10L21 4L24 41L-24 41L-21 4L-30 10L-41 -6Z', C.mustard), fill('M-13 -25L13 -25L0 -9Z', GOLD), line('M0 -9L0 39', GOLD, 3), dot(7, 2, 2.8, '#8A5A08'), dot(7, 15, 2.8, '#8A5A08'), dot(7, 28, 2.8, '#8A5A08'), line('M-17 20L-8 20', GOLD, 3.4)],
  bowl: [fill('M-36 -2Q-28 -27 -6 -24Q14 -34 26 -16Q34 -14 36 -2Z', C.amber[1]), group([card(-8, -8, 8, 8, 2, W), line('M-4 -3L4 -3M-4 2L2 2', LINE, 2)], move(-14, -15, -14)), group([card(-8, -8, 8, 8, 2, W), line('M-4 -3L4 -3M-4 2L2 2', LINE, 2)], move(10, -19, 16)), fill('M-43 -5L43 -5Q40 31 22 36L-22 36Q-40 31 -43 -5Z', C.orange), card(-45, -9, 45, 1, 5, RUST), paw(0, 18, 0.95, C.cream)],
  bowlEmpty: [oval(0, -4, 42, 8, '#8A3D12'), fill('M-43 -5Q0 9 43 -5Q40 31 22 36L-22 36Q-40 31 -43 -5Z', C.orange), paw(0, 18, 0.95, C.cream)],
  ball: [dot(-3, 0, 34, C.orange), line('M-31 -14Q-4 8 30 -11M-35 2Q-6 26 29 11M-24 -26Q8 -16 18 27M-5 -34Q24 -12 11 31', '#FFA25E', 4), line('M14 29Q33 38 44 27', C.orange, 5)],
  gift: [card(-35, -8, 35, 40, 4, C.leaf), card(-41, -20, 41, -4, 4, C.leafDark), card(-7, -20, 7, 40, 0, C.cream), fill('M0 -19Q-10 -44 -25 -38Q-34 -30 -22 -22Q-12 -18 0 -19Z', C.cream), fill('M0 -19Q10 -44 25 -38Q34 -30 22 -22Q12 -18 0 -19Z', '#EBCB91'), dot(0, -20, 6, W)],
  friends: [head(-17, -4, 1, INK, C.orange, C.cream, -8), head(18, 8, 0.96, C.cream, C.orange, INK, 7)],
  sitter: [{ k: 'c', x: -16, y: -18, r: 15, s: C.brass, w: 9 }, line('M-5 -7L30 29M15 14L25 4M23 23L32 14', C.brass, 9), group([fill(heartPath(13), C.orange)], move(-22, 24, -10)), line('M-20 -3L-21 12', C.collar, 3)],
  door: [card(-32, -42, 32, 41, 3, C.woodDark), fill('M-25 41L-25 -18Q-25 -36 0 -36Q25 -36 25 -18L25 41Z', C.orange), fill('M-14 -10Q-14 -24 0 -24Q14 -24 14 -10L14 2L-14 2Z', C.amber[2]), line('M0 -24L0 2M-14 -10L14 -10', RUST, 3), dot(16, 16, 3.6, C.amber[1]), card(-40, 36, 40, 43, 2, '#CFC9B8')],
  tag: [{ k: 'c', x: 0, y: -29, r: 9, s: '#9C7630', w: 5 }, card(-25, -20, 25, 41, 11, C.brass), card(-19, -14, 19, 35, 7, '#D9B566'), line('M-10 -1L10 -1M-10 10L6 10M-10 21L10 21', '#8A6A2C', 4)],
  lab: [fill('M-10 -37L10 -37L10 -11L35 29Q38 40 27 40L-27 40Q-38 40 -35 29L-10 -11Z', '#DDE6E4'), fill('M-22 9Q-10 3 0 9T22 9L35 29Q38 40 27 40L-27 40Q-38 40 -35 29Z', C.mustard), dot(-9, 24, 5, C.amber[2]), dot(9, 29, 3.6, C.amber[2]), dot(3, 16, 2.8, C.amber[2]), card(-15, -43, 15, -34, 4, C.slate)],
  star: [dot(0, 0, 40, C.night), fill(starPath(27, 0.36), C.amber[2]), dot(-24, -17, 2.6, C.cream), dot(22, -23, 2, C.cream), dot(25, 16, 2.6, C.cream)],
  diary: [card(-31, -40, 31, 40, 5, C.collar), card(-31, -40, -20, 40, 4, '#6C2219'), card(-11, -25, 23, -1, 3, C.cream), paw(6, -12, 0.8, C.collar), line('M20 -40L20 40', C.mustard, 5)],
  books: [card(-38, 17, 38, 36, 4, C.slate), card(-30, 21, 38, 32, 2, W), card(-32, -2, 40, 17, 4, C.orange), card(-32, 2, 32, 13, 2, W), card(-38, -21, 30, -2, 4, C.leaf), card(-30, -17, 30, -6, 2, W), fill('M-8 -21Q-20 -40 2 -44Q8 -30 -8 -21Z', C.mustard)],
  add: [card(-34, -39, 24, 39, 5, C.orange), card(-34, -39, -24, 39, 4, RUST), card(-14, -25, 14, -8, 3, C.cream), dot(21, 22, 19, C.done), line('M21 12L21 32M11 22L31 22', W, 6)],
  sun: [fill(burst(14, 44, 36), C.amber[1]), dot(0, 0, 29, C.mustard), line('M-12 1L-3 10L13 -9', W, 7.4)],
  sunOff: [fill(burst(14, 44, 36), '#DCD2BA'), dot(0, 0, 29, '#C9BEA3'), line('M-12 1L-3 10L13 -9', W, 7.4)],
  rosette: [fill('M-20 8L-30 42L-13 34L-4 44L4 12Z', C.orange), fill('M20 8L30 42L13 34L4 44L-4 12Z', RUST), fill(burst(12, 32, 26), C.amber[1]), dot(0, -3, 20, W)],

  /* ---- weather and time ---- */
  sunny: [line('M0 -43L0 -35M0 35L0 43M-43 0L-35 0M35 0L43 0M-30 -30L-25 -25M25 25L30 30M30 -30L25 -25M-25 25L-30 30', C.orange, 7), dot(0, 0, 25, C.mustard), dot(-7, -7, 7, C.amber[1])],
  rain: [cloud('#D5DFDF'), line('M-20 21L-25 35M1 21L-4 37M22 21L17 35', '#5F8798', 6.4)],
  snow: [cloud('#D5DFDF'), dot(-19, 25, 5, '#8FB0B2'), dot(2, 33, 5, '#8FB0B2'), dot(21, 24, 5, '#8FB0B2')],
  blossom: [...[0, 72, 144, 216, 288].map((a) => group([oval(0, -23, 14, 17, '#F4A07C'), line('M0 -14L0 -23', '#DE7B52', 2.6)], `rotate(${a})`)), dot(0, 0, 9.4, C.mustard)],
  moon: [fill('M10 -38C-22 -38 -40 -14 -34 12C-28 36 4 46 30 24C6 26 -10 10 -10 -10C-10 -22 -2 -32 10 -38Z', C.amber[1]), group([fill(starPath(13, 0.34), C.mustard)], move(24, -14))],
  clock: [dot(0, 0, 41, C.slate), dot(0, 0, 32, W), line('M0 -20L0 1L14 10', INK, 5.6), dot(0, 0, 4, C.orange), line('M0 -27L0 -25M27 0L25 0M0 27L0 25M-27 0L-25 0', LINE, 4)],

  /* ---- settings ---- */
  bell: [dot(0, 31, 8, '#9C6A0C'), fill('M-34 27Q-25 17 -25 -3Q-25 -33 0 -33Q25 -33 25 -3Q25 17 34 27Q0 35 -34 27Z', C.mustard), dot(0, -35, 6, GOLD), line('M-13 -12Q-15 0 -14 12', C.amber[2], 5)],
  gear: [...[0, 45, 90, 135].map((a) => group([card(-8.5, -42, 8.5, 42, 4, C.slate)], `rotate(${a})`)), dot(0, 0, 31, C.slate), dot(0, 0, 13, C.cream)],
  sound: [line('M-31 8Q-35 -33 0 -33Q35 -33 31 8', C.slate, 9), card(-41, 1, -21, 36, 8, C.orange), card(21, 1, 41, 36, 8, C.orange), card(-27, 1, -19, 36, 4, DEEP), card(19, 1, 27, 36, 4, DEEP)],
  buzz: [card(-18, -39, 18, 39, 7, C.slate), card(-12, -30, 12, 27, 2, '#D5DFDF'), paw(0, -1, 0.9, C.orange), line('M-30 -14Q-25 0 -30 14M30 -14Q25 0 30 14', C.mustard, 5.6)],
  child: [group([fill('M0 -40L27 -6L0 30L-27 -6Z', C.orange), fill('M0 -40L27 -6L0 -6Z', C.cream), fill('M-27 -6L0 -6L0 30Z', C.mustard)], move(6, -6, 14)), line('M-2 23Q-22 28 -14 38T-32 42', C.slate, 3.6), fill('M-21 26L-11 30L-20 35Z', C.orange)],
  box: [fill('M-38 -12L38 -12L33 40L-33 40Z', '#C98F57'), fill('M-38 -12L-16 -27L16 -27L38 -12Z', '#8F5F31'), fill('M-38 -12L-47 -25L-22 -34L-16 -27Z', '#DDA76C'), fill('M38 -12L47 -25L22 -34L16 -27Z', '#DDA76C'), line('M0 -3L0 25M-11 15L0 26L11 15', W, 6)],
  out: [fill('M-38 -12L38 -12L33 40L-33 40Z', '#C98F57'), fill('M-38 -12L-16 -27L16 -27L38 -12Z', '#8F5F31'), fill('M-38 -12L-47 -25L-22 -34L-16 -27Z', '#DDA76C'), fill('M38 -12L47 -25L22 -34L16 -27Z', '#DDA76C'), line('M0 28L0 0M-11 10L0 -1L11 10', W, 6)],
  trash: [fill('M-29 -18L29 -18L24 40L-24 40Z', C.slate), card(-36, -28, 36, -17, 4, DEEP), card(-11, -38, 11, -27, 4, DEEP), line('M-11 -5L-9 27M11 -5L9 27M0 -5L0 27', '#8D989D', 4.4)],
  help: [card(-40, -38, 40, 22, 18, C.leaf), fill('M-22 18L-26 41L4 20Z', C.leaf), line('M-11 -16Q-10 -27 1 -27Q12 -26 12 -16Q12 -9 1 -4L1 1', W, 6.6), dot(1, 11, 4.2, W)],
  plan: [fill('M-43 -26L43 -26L43 -8A9 9 0 0 0 43 10L43 28L-43 28L-43 10A9 9 0 0 0 -43 -8Z', C.orange), line('M18 -20L18 23', C.cream, 3.4, { dash: '1 8' }), group([fill(starPath(18, 0.4), C.cream)], move(-13, 1))],
  lock: [line('M-17 -6L-17 -20Q-17 -37 0 -37Q17 -37 17 -20L17 -6', C.slate, 8), card(-29, -9, 29, 38, 8, C.mustard), dot(0, 9, 6, '#8A5A08'), line('M0 11L0 23', '#8A5A08', 5)],
  globe: [dot(0, -4, 34, WATER), fill('M-26 -24Q-10 -34 0 -28Q6 -18 -6 -12Q-12 0 -22 0Q-34 -6 -26 -24Z', C.leaf), fill('M8 2Q22 -10 30 2Q28 20 14 24Q4 16 8 2Z', C.leaf), line('M-22 34L22 34M0 30L0 38', C.wood, 7)],
  film: [card(-38, -18, 38, 38, 5, C.slate), group([card(-38, -13, 38, 0, 2, C.cream), fill('M-28 -13L-14 -13L-22 0L-36 0ZM0 -13L14 -13L6 0L-8 0ZM28 -13L38 -13L34 0L20 0Z', INK)], move(0, -18, -9)), fill('M-9 -1L15 12L-9 25Z', C.amber[1])],
} satisfies Record<string, Art>;
export type StickerName = keyof typeof STICKERS;

/** One paw print on a path. */
export const pawArt = (f: string): Art => [paw(0, 0, 3.4, f)];
