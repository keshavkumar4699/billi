import { C } from '../../theme.ts';
import type { SetLook } from '../sets.ts';
import { dot, fill, group, line, oval, type Art } from '../draw.ts';
import { Books, basket, bigLeaves, blades, boards, braid, drapes, framed, lamp, mug, pane, panelling, pot, sunlight, towards, trailing, wallpaper } from './home.ts';
import { at, block, halo, steps, stroke } from './craft.ts';

/** Nothing but plain wall stands higher than this, in units above the floor. Her ears are about here, and no word comes lower. */
export const QUIET = 238;

/**
 * Where she listens: a corner with a window, a low bookcase and a rug. It fills the whole page behind the words. The wall
 * above is all but plain. What stands below is a step paler than it would be, so the words stay the clearest thing there.
 */
export function page(look: SetLook): Art {
  const night = look.night, wet = look.weather === 'rain', paper = C.paper, pale = night ? '#E4E6DC' : '#F6F2E4', t = towards(pale, night ? 0.36 : 0.34), soft = towards(pale, night ? 0.5 : 0.46);
  const slate = night ? ['#BECACC', '#C6D1D2', '#B7C4C7'] : ['#D3DDDC', '#DBE3E0', '#CCD7D7'], dark = night ? '#9EADB2' : '#B4C2C4', rail = night ? '#CFD8D7' : '#E6EBE5';
  const books = new Books(19, t), wood = t(night ? '#96683B' : '#B98049'), edge = t(C.woodDark), back = t('#6E4722'), lit = t('#D3A26A');
  /** The top of the bookcase, and the two boards its books stand on. */
  const top = 164, one = 34, two = 98, [glass, tall] = [112, 100];
  const shelf = (x0: number, x1: number): Art => [fill(block(x0, one - 12, x1, top - 2), back), fill(`${block(x0 + 8, two - 16, x1 - 8, two - 8)}${block(x0 + 8, top - 20, x1 - 8, top - 11)}`, '#1F1D17', 0.16)];
  const front = (x0: number, x1: number, posts: number[]): Art => [
    fill(`${block(x0 - 5, top - 12, x1 + 5, top)}${block(x0, two - 9, x1, two)}${block(x0, one - 14, x1, one)}${posts.map((x) => block(x, one - 14, x + 9, top - 10)).join('')}`, wood),
    line(`${stroke([x0 - 3, top - 2], [x1 + 3, top - 2])}${stroke([x0 + 2, two - 1.4], [x1 - 2, two - 1.4])}${posts.map((x) => stroke([x + 1.6, one + 2], [x + 1.6, top - 14])).join('')}`, lit, 1.5), fill(`${block(x0 - 5, top - 12, x1 + 5, top - 9.6)}${block(x0, two - 9, x1, two - 7.2)}${block(x0, one - 14, x1, one - 12)}`, edge, 0.7),
    line(steps(x0 + 16, x1 - 40, 47).map((x, i) => `M${at(x, top - 6 - (i % 2))}q18 ${i % 2 ? 1.4 : -1.4} 34 0M${at(x + 6, one - 7)}q12 ${i % 2 ? -1.4 : 1.4} 26 0`).join(''), edge, 1, { o: 0.45 }),
  ];
  for (const [a, b] of [[107, 192], [201, 288], [297, 392], [401, 486], [-632, -546], [-537, -452]] as const) for (const [y, h] of [[one, 50], [two, 49]] as const) books.row(a + 1, b - 2, y, h);
  return [
    fill(block(-2000, -400, 2000, 1700), paper),
    // The sun through the window, or the lamp, and the paper on the wall.
    ...(night || wet ? [] : sunlight(-22, 274, 292, 350, -150, look.weather === 'summer' ? '#FCEDC6' : '#FCF4DA', '#FAF3E0')), ...(night ? halo(170, 214, 250, '#FBE3A4', 0.11, 3) : []),
    ...wallpaper(-720, 720, 144, 1420, night ? '#F1EDDE' : '#F8F2E0', 1, [92, 82]),
    // Painted boards along the foot of the wall, and the floor.
    ...panelling(4, 22, 82, -720, 720, slate, dark, rail, night ? '#DDE4E1' : '#F4F5EE'), ...boards(11, -720, 720, 22, -150, night ? ['#B4C2C5', '#ADBCC0', '#BBC8CA'] : ['#C6D1D2', '#BECBCD', '#CDD7D6'], night ? '#95A5AB' : '#A6B5B9', night ? '#C9D4D4' : '#DCE4E1'),
    // The window she looks out of, with things on its sill.
    ...pane(-226, glass, 120, tall, look, soft), ...drapes(-226, glass, 120, tall, t(night ? '#C96A2B' : C.orange), t(night ? '#A9541E' : '#DB5F14'), t('#FBD9A8'), t(C.cream), t(C.woodDark), t(C.brass)),
    ...pot(-206, glass - 8, 24, 17, t(C.cream), t(C.orange)), ...blades(6, -206, glass + 11, 46, t), ...new Books(5, t).pile(-152, glass - 8, 42, [6.6, 6, 7], [C.slate, C.mustard, C.collar]).art(), ...mug(-132, glass + 11.6, 0.68, t('#8FB0B2'), t(C.paper), t('#FFFFFF')),
    // Books on the floor, and a plant that likes the light.
    oval(-262, -25, 40, 4, C.ink, 0.1), ...pot(-264, 24, 52, 40, t('#C9622B'), t('#E9A26F')), ...bigLeaves(-264, 66, 1, t, [[-30, 48, 60, -38, 1], [22, 50, 58, 42, 0], [-6, 82, 64, -10, 2], [-46, 16, 48, -72, 0], [36, 18, 44, 76, 1], [18, 86, 50, 22, 1], [-34, 86, 48, -26, 0]]),
    oval(-128, -24, 42, 3.4, C.ink, 0.1), ...new Books(8, t).pile(-166, 24, 76, [10, 9, 11, 8.6], [C.collar, C.mustard, C.slate, C.orange]).art(), ...mug(-122, 62.6, 0.86, t(C.white), t(C.orange), t(night ? '#F4EFDF' : '#FFFFFF')),
    // The low bookcases.
    oval(300, -22, 212, 4, C.ink, 0.12), ...shelf(98, 495), ...shelf(-641, -443), ...books.art(), ...front(98, 495, [98, 192, 288, 392, 486]), ...front(-641, -443, [-641, -546, -452]),
    ...lamp(171, top, 0.93, night, t), ...trailing(3, 119, top + 15, t, [[-15, 50], [-6, 72], [9, 42], [17, 60]]), ...pot(119, top, 27, 18, t(C.white), t(C.mustard)), ...new Books(31, t).pile(214, top, 38, [7, 6.4, 6], [C.leaf, C.orange, C.cream]).art(),
    group([dot(0, -38, 20, t('#8FB0B2')), fill('M-13 -46Q-4 -56 4 -50Q5 -42 -3 -39Q-6 -32 -12 -34Q-17 -40 -13 -46ZM4 -34Q13 -41 17 -33Q14 -24 7 -24Q1 -28 4 -34Z', t(C.leaf)), line('M-20 -52A24 24 0 0 0 14 -18M0 -14L0 -6M-11 -2L11 -2', t(C.brass), 2.6)], `translate(304 ${-top})`),
    ...framed(354, top + 30, 42, 46, t(C.woodDark), t(C.cream), [dot(4, -4, 8, t(C.orange)), fill('M-30 30L-30 6Q-12 -6 2 8Q14 -2 30 6L30 30Z', t(C.slate))]), ...new Books(37, t).row(388, 470, top, 54).art(),
    // The rug, and wool for later.
    ...braid(12, 0, -9, 206, 30, [[t(C.slate), 1], [t(C.mustard), 1.1], [t(C.cream), 1], [t(C.slate), 1], [t('#C9622B'), 0.9], [t(C.cream), 1], [t(C.mustard), 1.6]], t(C.cream)), ...basket(9, 138, 8, 0.76, t),
  ].filter((n) => n) as Art;
}
