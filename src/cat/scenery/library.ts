import { C, WORLD } from '../../theme.ts';
import type { SetLook } from '../sets.ts';
import { dot, fill, group, line, oval, type Art } from '../draw.ts';
import { Books, bigLeaves, bookcase, boards, braid, dusk, indoors, mug, plain, pot, trailing, type Tone } from './home.ts';
import { Heap, at, blob, block, dashes, dice, halo, mix, rough, shape, steps, stroke } from './craft.ts';
import { outlook } from './outside.ts';

/** A globe on a brass foot. */
function globe(x: number, y: number, s: number, t: Tone): Art {
  const m = y + 30 * s, r = dice(71);
  return [line(`M${at(x - 12 * s, y + 1)}L${at(x + 12 * s, y + 1)}M${at(x, y + 1)}L${at(x, y + 8 * s)}M${at(x - 15 * s, m + 16 * s)}A${23 * s} ${23 * s} 0 0 0 ${at(x + 17 * s, m - 15 * s)}`, t(C.brass), 3.4 * s), dot(x, -m, 19 * s, t('#8FB0B2')), fill(`${blob(r, x - 6 * s, m + 6 * s, 9 * s, 7 * s, 8, 0.24)}${blob(r, x + 8 * s, m - 5 * s, 7 * s, 8 * s, 7, 0.24)}${blob(r, x - 9 * s, m - 9 * s, 4 * s, 4 * s, 6, 0.2)}`, t(C.leaf)), line(`M${at(x - 11 * s, m + 11 * s)}Q${at(x - 6 * s, m + 16 * s)} ${at(x, m + 16.6 * s)}`, t('#D5E4E2'), 2 * s)];
}
/** A small clock, always at reading time. */
const clock = (x: number, y: number, s: number, t: Tone): Art => [fill(shape([[x - 20 * s, y], [x + 20 * s, y], [x + 17 * s, y + 9 * s], [x - 17 * s, y + 9 * s]]), t(C.woodDark)), dot(x, -(y + 27 * s), 20 * s, t(C.woodDark)), dot(x, -(y + 27 * s), 16 * s, t('#FFFBEF')), line([0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((g) => { const a = (g * Math.PI) / 180; return stroke([x + Math.cos(a) * 12.6 * s, y + 27 * s + Math.sin(a) * 12.6 * s], [x + Math.cos(a) * 14 * s, y + 27 * s + Math.sin(a) * 14 * s]); }).join(''), t(C.slate), 1.3), line(`${stroke([x, y + 27 * s], [x, y + 37 * s])}${stroke([x, y + 27 * s], [x - 7 * s, y + 23 * s])}`, t(C.ink), 2 * s), dot(x, -(y + 27 * s), 1.8 * s, t(C.orange))];

/** Her library: books up to the ceiling, and a round window to sit in front of. Its floor runs on into the page below. */
export function library(look: SetLook): Art {
  const night = look.night, t = night ? dusk : indoors(look), T: Tone = night ? dusk : plain, r = dice(401), W = WORLD.inventory, wood = t('#B9793A'), lit = t('#D9A05C'), dark = t('#8A5426'), rows = steps(66, 804, 82), h = new Heap(), ring = new Heap(), seat = new Heap(), ladder = new Heap();
  const glass = `M${at(-98, 176)}A98 98 0 1 0 ${at(98, 176)}A98 98 0 1 0 ${at(-98, 176)}Z`;
  // The low cupboards, one door for each bay.
  for (const [a, b] of [[-566, -490], [-490, -416], [-416, -342], [-342, -268], [-268, -200], [-200, -132], [132, 200], [200, 268], [268, 342], [342, 416], [416, 490], [490, 566]]) { h.cut(wood, rough(r, a + 1, 20, b - 1, 57, 0.4)); h.cut(dark, block(a + 8, 26, b - 8, 51)); h.cut(mix(wood, lit, 0.35), block(a + 10, 28, b - 10, 49.4)); h.ink(dark, 1.2, dashes(r, 3, a + 12, b - 12, 30, 47, [12, 30], 0.8), 0.6); h.ink(t(C.brass), 4, stroke([b - 15, 39], [b - 14.9, 39])); }
  // A seat under the window, with cushions.
  seat.cut(dark, block(-132, 20, 132, 70)); for (const x of [-132, -66, 0, 66]) { seat.cut(wood, rough(r, x + 1, 21, x + 65, 60, 0.4)); seat.cut(dark, block(x + 9, 27, x + 57, 53)); seat.cut(mix(wood, lit, 0.35), block(x + 11, 29, x + 55, 51.4)); } seat.cut(lit, block(-136, 59, 136, 68)); seat.cut(wood, block(-136, 59, 136, 61.4));
  seat.cut(t('#CC8A10'), `M${at(-128, 68)}Q${at(-136, 76)} ${at(-126, 82)}Q${at(0, 87)} ${at(126, 82)}Q${at(136, 76)} ${at(128, 68)}Z`); seat.cut(t(C.mustard), `M${at(-127, 73)}Q${at(-133, 78)} ${at(-125, 82)}Q${at(0, 87)} ${at(125, 82)}Q${at(133, 78)} ${at(127, 73)}Q${at(0, 77)} ${at(-127, 73)}Z`); seat.ink(t('#CC8A10'), 1.5, steps(-102, 102, 34).map((x) => `M${at(x, 84)}Q${at(x + 1.4, 78)} ${at(x, 73)}`).join(''), 0.8);
  const pillow = (x: number, y: number, s: number, c: string, d: string, deg: number): Art => [group([fill('M-22 0Q-25 -18 -21 -36Q0 -32 21 -36Q25 -18 22 0Q0 -4 -22 0Z', t(c)), line('M-18 -6Q-20 -18 -17 -31M18 -6Q20 -18 17 -31', t(d), 1.5), line('M-8 -18L8 -18M0 -26L0 -10M-5.6 -23.6L5.6 -12.4M5.6 -23.6L-5.6 -12.4', t(d), 1.6)], `translate(${x} ${-y}) rotate(${deg}) scale(${s})`)];
  // The window: a carved ring, and a cross of thin bars.
  ring.cut(dark, `M${at(-122, 176)}A122 122 0 1 0 ${at(122, 176)}A122 122 0 1 0 ${at(-122, 176)}Z`); ring.cut(wood, `M${at(-118, 176)}A118 118 0 1 0 ${at(118, 176)}A118 118 0 1 0 ${at(-118, 176)}Z`); ring.cut(lit, `M${at(-104, 176)}A104 104 0 1 0 ${at(104, 176)}A104 104 0 1 0 ${at(-104, 176)}Z`); ring.cut(dark, `M${at(-100, 176)}A100 100 0 1 0 ${at(100, 176)}A100 100 0 1 0 ${at(-100, 176)}Z`);
  const carved = steps(0, 23, 1).map((i) => { const a = (i / 24) * Math.PI * 2 + 0.13; return stroke([Math.cos(a) * 108, 176 + Math.sin(a) * 108], [Math.cos(a) * 114, 176 + Math.sin(a) * 114]); }).join('');
  const bars: Art = [line(`${stroke([0, 274], [0, 78])}${stroke([-98, 176], [98, 176])}`, dark, 7), line(`${stroke([0, 274], [0, 78])}${stroke([-98, 176], [98, 176])}`, lit, 4.6), dot(0, -176, 8.6, dark), dot(0, -176, 7, lit)];
  ladder.ink(t('#B9803E'), 8, `${stroke([153, 306], [171, 8])}${stroke([213, 306], [231, 8])}`); ladder.ink(t('#E3AE66'), 3, `${stroke([151.6, 304], [169.4, 12])}${stroke([211.6, 304], [229.4, 12])}`); steps(0, 5, 1).forEach((i) => { const y = 262 - i * 45, x = 155.6 + i * 2.7; ladder.ink(t('#A26E33'), 7, stroke([x + 1, y - 1.4], [x + 60, y - 1.4])); ladder.ink(t('#DDA45A'), 4, stroke([x + 1, y], [x + 60, y])); });
  const case_ = (seed: number, x: number[], y: number[], skip?: (c: number, r: number) => boolean) => bookcase(seed, x, y, t, { skip, foot: 9, full: 0.86 });
  return [
    fill(block(-2000, 20, 2000, 1500), t('#6E4722')),
    ...case_(23, [-566, -416, -268, -141], rows, (c, j) => (c === 1 && j === 1) || (c === 2 && j === 3)), ...case_(29, [132, 259, 407, 557], rows, (c, j) => (c === 0 && j === 2) || (c === 1 && j === 1)), ...case_(37, [-132, -4, 123], rows.slice(3)), ...h.art(),
    // Things that live between the books.
    ...pot(-170, 312, 34, 26, t(C.white), t(C.orange)), ...bigLeaves(-170, 334, 0.5, t, [[-20, 22, 36, -46, 1], [20, 24, 36, 46, 0], [-3, 36, 38, -6, 2]]), ...globe(196, 230, 1.04, t), ...clock(-376, 148, 1, t), ...new Books(52, t).pile(-340, 148, 40, [8, 7, 7]).art(), ...pot(340, 148, 34, 24, t('#8FB0B2'), t(C.cream)), ...trailing(53, 342, 170, t, [[16, 46], [24, 70], [-15, 30]]),
    fill(block(-132, 60, 132, 314), t('#8A5426')), ...ring.art(), group([...outlook(-112, 64, 224, 224, look, night ? (c) => mix('#1F262B', c, 0.78) : plain), fill(`${shape([[-70, 200], [-50, 200], [-14, 274], [-34, 274]])}${shape([[20, 78], [44, 78], [86, 170], [62, 170]])}`, '#FFFFFF', night ? 0.06 : 0.16)], undefined, { clip: glass }), line(carved, dark, 2, { o: 0.8 }), ...bars,
    ...(night ? [...halo(-137, 352, 66, C.amber[1], 0.1, 3), ...halo(128, 352, 66, C.amber[1], 0.1, 3)] : []), ...[-137, 128].flatMap((x): Art => [line(`M${at(x, 332)}Q${at(x, 340)} ${at(x, 344)}`, t(C.brass), 4), fill(shape([[x - 9, 344], [x + 9, 344], [x + 13, 362], [x - 13, 362]]), night ? C.amber[2] : T('#FDE9C0')), fill(block(x - 10, 342, x + 10, 346), t(C.brass))]),
    ...seat.art(), ...pillow(-104, 82, 0.92, C.orange, '#B94C10', -7), ...pillow(-72, 82, 0.74, C.cream, '#C98A1C', 6), ...new Books(57, t).pile(78, 84, 44, [8, 7, 6], [C.slate, C.orange, C.cream]).art(), ...mug(100, 105, 0.8, t(C.white), t(C.leaf), t('#F4F2EA')),
    // A ladder on a brass rail.
    fill(block(-2000, 300, 2000, 306), t(C.brass)), fill(block(-2000, 304, 2000, 306), t('#E6C987')), line(steps(-540, 540, 90).filter((x) => Math.abs(x) > 130).map((x) => stroke([x, 303], [x + 0.1, 303])).join(''), t('#8A6A2C'), 8), oval(200, -12, 52, 4, C.ink, 0.14), ...ladder.art(),
    // The floor is the page.
    ...boards(407, -720, 720, 21, -220, [T(W.field), mix(T(W.field), T(W.bar), 0.34), mix(T(W.field), T('#FBD48E'), 0.34)], T('#D0943A'), T('#FBD79A')), fill(block(-2000, 14, 2000, 22), dark, 0.9),
    ...braid(61, 0, -14, 168, 23, [[T(C.collar), 1.2], [T(C.cream), 0.8], [T(C.collar), 1], [T(C.orange), 0.9], [T(C.cream), 0.8], [T(C.collar), 2]], T(C.cream)),
  ];
}
