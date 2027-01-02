import { C, WORLD } from '../../theme.ts';
import type { SetLook } from '../sets.ts';
import { dot, fill, group, line, oval, type Art } from '../draw.ts';
import { Books, armchair, basket, bigLeaves, boards, bookcase, braid, bridgePicture, drapes, framed, garland, hoop, indoors, lamp, mouseDoor, mug, pane, panelling, portrait, plain, pot, trailing, dusk, type Tone } from './home.ts';
import { Heap, at, block, dashes, dice, halo, leaf, mix, shape, steps, stroke } from './craft.ts';

const FLOOR = WORLD.cat.field;
export const wallOf = (look: SetLook) => indoors(look)(C.pale);

/** Striped paper with sprigs and paws, painted boards below it, and the floor. Every room in her house has them. */
function walls(look: SetLook, seed: number): Art {
  const t = indoors(look), r = dice(seed), paper = new Heap(), mark = new Heap(), base = t(C.pale), [stripe, edge, sprig] = ['#B0BDC0', '#C3CDCE', '#A5B4B8'].map(t), W = 42;
  paper.cut(stripe, steps(-20, 20, 1).map((i) => block(i * W * 2, 110, i * W * 2 + W, 1500)).join('')); paper.ink(edge, 1.5, steps(-20, 20, 1).flatMap((i) => [stroke([i * W * 2 + 3, 110], [i * W * 2 + 3, 1500]), stroke([i * W * 2 + W - 3, 110], [i * W * 2 + W - 3, 1500])]).join(''));
  for (let j = 0; j < 13; j++) for (let i = -9; i <= 8; i++) {
    const x = i * 84 + 63, y = 158 + j * 72 + (i % 2 ? 36 : 0);
    if ((i * 3 + j * 2 + 300) % 7 === 0) { mark.cut(sprig, `M${at(x, y + 6)}c5 0 8 4.4 7 7.6c-1 2.6 -4.2 1.6 -7 1.6c-2.8 0 -6 1 -7 -1.6c-1 -3.2 2 -7.6 7 -7.6Z${[[-7.8, 9.4], [-2.8, 13.2], [2.8, 13.2], [7.8, 9.4]].map(([u, v]) => `M${at(x + u - 2.1, y + v)}a2.1 2.9 0 1 0 4.2 0a2.1 2.9 0 1 0 -4.2 0Z`).join('')}`); continue; }
    mark.cut(sprig, [[0, -2, 14, 6.4, -50], [0, -2, 14, 6.4, 50], [0, 7, 13, 6, -40], [0, 7, 13, 6, 40], [0, 14, 14, 6.4, 0]].map(([u, v, l, w, g]) => leaf(x + u, y + v, l, w, g, r.off(1))).join('')); mark.ink(sprig, 1.4, stroke([x, y - 12], [x, y + 17]));
  }
  for (let i = 0; i < 90; i++) mark.ink(edge, 1.3, `M${at(r.in(-700, 700), r.in(130, 760))}l${(r.off(0.6)).toFixed(1)} ${r.in(2, 4.4).toFixed(1)}`, 0.7);
  return [
    fill(block(-2000, 20, 2000, 1500), base), ...paper.art(), ...mark.art(),
    ...panelling(seed + 4, 22, 110, -720, 720, ['#CDD6D5', '#D4DCDA', '#C6D0D0'].map(t), t('#A8B7BB'), t('#E3E7E0'), t('#F3F4EC')), ...boards(seed + 7, -720, 720, 22, -270, [FLOOR, mix(FLOOR, '#B47E4E', 0.16), mix(FLOOR, '#E7BC92', 0.2)].map(t), t('#AC7847'), t('#E0B68C')),
  ];
}

/** Light from the window, lying on the boards, with a bough in it. */
function daylight(x: number, w: number, look: SetLook): Art {
  if (look.night || look.weather === 'rain') return [];
  const f = look.weather === 'summer' ? '#F6CF8E' : look.weather === 'winter' ? '#E9DDC4' : '#EBC79B', p = (u: number, v: number): [number, number] => [x + u * w + v * 66, 20 - v * 92], r = dice(8);
  const panes = [[0, 0.46], [0.54, 1]].map(([a, b]) => shape([p(a, 0), p(b, 0), p(b + 0.1, 1), p(a + 0.02, 1)])).join('');
  return [fill(panes, f, 0.72), group([fill(steps(0.1, 0.9, 0.11).map((v, i) => leaf(...p(0.2 + 0.4 * v + (i % 2) * 0.16, v), 15, 7, 100 + r.off(50))).join(''), FLOOR, 0.85), line(`M${at(...p(-0.1, 0))}Q${at(...p(0.5, 0.3))} ${at(...p(0.62, 1))}`, FLOOR, 2, { o: 0.85 })], undefined, { clip: panes })];
}

/** The rug in the middle of everything. Mustard and slate, and a little cream. */
const rug = (t: Tone): Art => braid(14, 14, -12, 212, 29, [[t(C.slate), 1], [t(C.mustard), 1.1], [t(C.cream), 0.8], [t(C.slate), 1], [t('#C9622B'), 0.8], [t(C.cream), 1], [t(C.mustard), 1.8]], t(C.cream));

/** What stands at the sides. Only a wide screen ever shows it. */
function corners(look: SetLook): Art {
  const t = indoors(look);
  return [
    oval(476, -18, 120, 5, C.ink, 0.12), ...bookcase(31, [380, 463, 551], [36, 110, 184, 258, 330], t), ...new Books(6, t).pile(400, 330, 50, [9, 8, 9]).art(), ...pot(508, 330, 36, 26, t(C.white), t(C.orange)), ...bigLeaves(508, 354, 0.62, t, [[-20, 26, 40, -46, 1], [20, 30, 40, 44, 0], [-4, 46, 44, -8, 2], [14, 52, 36, 24, 1]]),
    oval(-424, -18, 56, 6, C.ink, 0.12), ...pot(-424, 14, 78, 66, t('#C9622B'), t('#E9A26F')), ...bigLeaves(-424, 84, 1.5, t, [[-30, 54, 62, -38, 1], [22, 58, 60, 40, 0], [-6, 88, 66, -10, 2], [-46, 20, 50, -72, 0], [38, 22, 46, 74, 1], [18, 100, 52, 22, 1], [-34, 96, 50, -26, 0]]),
    oval(-600, -18, 80, 5, C.ink, 0.12), ...bookcase(35, [-674, -598, -522], [36, 102, 168], t), ...framed(-598, 262, 74, 92, t(C.woodDark), t(C.cream), bridgePicture(t), 1.2),
    ...framed(654, 250, 54, 66, t(C.brass), t(C.cream), portrait(t), -1),
  ];
}

/** A low wooden shelf: books, wool in a basket, a lamp, a cup and a plant. */
function shelf(x: number, look: SetLook): Art {
  const t = indoors(look), night = look.night;
  return [
    oval(x + 95, -4, 104, 5, C.ink, 0.13), fill([x + 12, x + 172].map((u) => shape([[u - 4, 18], [u + 5, 18], [u + 2, 0], [u - 2, 0]])).join(''), t(C.woodDark)), ...bookcase(7, [x, x + 92, x + 181], [27, 106], t, { skip: (c) => c === 1, foot: 13 }), ...basket(4, x + 136, 27, 0.92, t),
    ...lamp(x + 32, 106, 0.98, night, t), ...new Books(15, t).pile(x + 66, 106, 50, [10.4, 9.6], [C.collar, C.slate]).art(), ...mug(x + 91, 126.4, 1, t(C.white), t(C.orange), t('#F4F2EA')), ...pot(x + 158, 106, 32, 24, t(C.white), t(C.orange)), ...trailing(8, x + 160, 128, t, [[18, 52], [25, 78], [-15, 24], [12, 40]]), ...bigLeaves(x + 158, 130, 0.5, t, [[-22, 20, 36, -50, 1], [20, 24, 36, 48, 0], [-4, 40, 42, -8, 2], [14, 42, 34, 26, 1]]),
  ];
}

/** Her room: a window on the left, a low wooden shelf on the right, and the rug between them. */
export function room(look: SetLook): Art {
  const t = indoors(look);
  if (look.plain) return [...walls(look, 1), ...rug(t)];
  return [
    ...walls(look, 1), ...garland(470, 38, t, look.night),
    ...(look.bare ? [] : [...framed(180, 262, 62, 80, t(C.woodDark), t(C.cream), bridgePicture(t), -1.4), ...hoop(254, 304, 25, t), ...framed(254, 238, 34, 44, t(C.brass), t(C.cream), portrait(t), 2)]),
    ...pane(-246, 148, 108, 150, look, outside(look), t(C.paper)), ...drapes(-246, 148, 108, 150, t(C.orange), t('#D95F16'), t('#FBC79A'), t(C.cream), t(C.woodDark), t(C.brass)),
    ...daylight(-214, 110, look), ...mouseDoor(-98, 22, t, look.night), ...corners(look), ...armchair(-212, t), ...shelf(132, look), ...rug(t),
  ];
}
/** The night outside is a little deeper than the one on a page of reading. */
const deep: Tone = (c) => mix('#1F262B', c, 0.78), outside = (look: SetLook): Tone => (look.night && !look.dusk ? deep : plain);

/** The same room, seen toward the front door. */
export function doorway(look: SetLook): Art {
  const t = indoors(look), r = dice(5), wood = t(C.wood), h = new Heap();
  h.cut(t('#D9D2BE'), block(20, 20, 164, 308)); h.cut(t('#F1EBDA'), `${block(22, 22, 162, 304)}${block(14, 300, 170, 310)}`); h.cut(t('#DDD5C0'), `${block(36, 22, 148, 292)}`); h.ink(t('#FFFDF4'), 1.6, `${stroke([25, 24], [25, 298])}${stroke([16, 308], [168, 308])}`); h.ink(t('#C9BFA4'), 1.4, `${stroke([30, 24], [30, 294], [154, 294], [154, 24])}`, 0.8);
  return [
    ...walls(look, 2), ...garland(470, 38, t, look.night), ...pane(-236, 158, 84, 120, look, outside(look), t(C.paper)), ...drapes(-236, 158, 84, 120, t(C.orange), t('#D95F16'), t('#FBC79A'), t(C.cream), t(C.woodDark), t(C.brass)), ...daylight(-208, 86, look),
    // A bench with her boots under it, and a board with hooks for her coat.
    oval(-196, -18, 74, 5, C.ink, 0.13), fill(`${shape([[-253, 14], [-246, 14], [-248, 62], [-256, 62]])}${shape([[-147, 14], [-140, 14], [-138, 62], [-146, 62]])}${block(-250, 30, -143, 35)}`, t(C.woodDark)), fill(block(-262, 60, -132, 70), wood), line(`${stroke([-260, 68.6], [-134, 68.6])}${dashes(r, 5, -256, -140, 62, 67, [18, 36], 1)}`, t('#D3A26A'), 1.2),
    fill(`${shape([[-234, 35], [-211, 35], [-210, 41], [-220, 44], [-220, 58], [-234, 58]])}${shape([[-206, 35], [-183, 35], [-182, 41], [-192, 44], [-192, 58], [-206, 58]])}`, t(C.mustard)), fill(`${block(-234, 35, -210, 37.6)}${block(-206, 35, -182, 37.6)}${block(-235, 54, -219, 58)}${block(-207, 54, -191, 58)}`, t('#C07F0C')), ...new Books(41, t).pile(-178, 35, 30, [6, 5.4, 6]).art(), ...basket(13, -232, 70, 0.56, t),
    fill(block(-82, 190, 16, 207), '#1F1D17', 0.1), fill(block(-84, 192, 14, 209), wood), line(`${stroke([-82, 207], [12, 207])}${dashes(r, 5, -80, 8, 195, 204, [14, 26], 0.8)}`, t('#D3A26A'), 1.2), line(stroke([-80, 193.4], [12, 193.4]), t(C.woodDark), 1.2, { o: 0.6 }), ...[-70, -35, 0].flatMap((x) => peg(x, 200, t)),
    // An umbrella, a tall plant and a picture on the other side of the door.
    oval(226, -16, 40, 4, C.ink, 0.13), ...pot(226, 14, 50, 44, t('#8FB0B2'), t(C.cream)), ...bigLeaves(226, 60, 1.12, t, [[-26, 50, 54, -40, 1], [22, 56, 54, 42, 0], [-4, 84, 58, -8, 2], [36, 22, 42, 76, 1], [16, 96, 46, 24, 1], [-30, 90, 44, -28, 0]]), ...framed(226, 262, 52, 64, t(C.woodDark), t(C.cream), portrait(t), 1.4),
    // The frame around the door, and the mat.
    ...h.art(), ...mat(t),
    ...(look.night ? halo(92, 330, 90, C.amber[1], 0.1, 3) : []), line(stroke([92, 352], [92, 336]), t(C.slate), 3), fill(`M${at(78, 318)}L${at(106, 318)}L${at(100, 338)}L${at(84, 338)}Z`, look.night ? C.amber[2] : t('#FDE9C0')), fill(`${block(75, 314, 109, 319)}${shape([[80, 337], [104, 337], [97, 345], [87, 345]])}`, t(C.slate)), dot(92, -326, 3, look.night ? '#FFFFFF' : t(C.amber[1])),
  ];
}
/** A brass hook, with room for a coat or a collar. */
const peg = (x: number, y: number, t: Tone): Art => [line(`M${at(x, y - 1)}Q${at(x - 0.4, y - 11)} ${at(x + 4, y - 11.6)}Q${at(x + 7.4, y - 11.4)} ${at(x + 7.6, y - 7)}`, t('#8A6A2C'), 4.6), line(`M${at(x, y - 1)}Q${at(x - 0.4, y - 10.6)} ${at(x + 4, y - 11)}Q${at(x + 7, y - 11)} ${at(x + 7.2, y - 7)}`, t(C.brass), 3.2), dot(x, -y, 5.4, t('#8A6A2C')), dot(x - 0.3, -y - 0.4, 4.4, t(C.brass)), dot(x - 1.6, -y - 1.8, 1.3, t('#F4DFA8'))];
/** A bristly mat that says what she would say. */
const mat = (t: Tone): Art => { const r = dice(66); return [oval(94, 9, 62, 7, C.ink, 0.1), fill(shape([[46, -1], [140, -1], [150, -15], [36, -15]]), t('#9A6A3A')), line(steps(40, 146, 4.6).map((x) => stroke([x + r.off(0.6), -14], [93 + (x - 93) * 0.91, -2])).join(''), t('#B98751'), 1.3), line(shape([[50, -2.6], [136, -2.6], [143, -13.4], [43, -13.4]]), t(C.woodDark), 1.3, { o: 0.55 }), fill(`M${at(93, -12)}c9 0 14 1.6 12.6 3.2c-1.8 1.4 -7.6 .8 -12.6 .8c-5 0 -10.8 .6 -12.6 -.8c-1.4 -1.6 3.6 -3.2 12.6 -3.2Z${[[-15, -7.2], [-5.4, -5], [5.4, -5], [15, -7.2]].map(([u, v]) => `M${at(93 + u - 3.6, v)}a3.6 1.5 0 1 0 7.2 0a3.6 1.5 0 1 0 -7.2 0Z`).join('')}`, t('#5F3D1E'), 0.85)]; };

/** The front door from inside, shut at 0 and wide open at 1, with the light that comes in. It hangs on its right side. */
export function door(v: number, night = false): Art {
  const t = night ? dusk : plain, w = 104 * (1 - v * 0.82), p = (u: number, q: number): [number, number] => [144 - w * u, 22 - 9 * v * u + q * (264 + 18 * v * u)], quad = (u0: number, q0: number, u1: number, q1: number) => shape([p(u0, q0), p(u1, q0), p(u1, q1), p(u0, q1)]);
  /** A pane with a round top. */
  const arch = (u0: number, u1: number, q0: number, q1: number) => { const m = (u0 + u1) / 2, k = (u1 - u0) / 2, e = (k * 104) / 264; return shape([p(u0, q0), p(u1, q0), ...steps(0, 1, 0.0625).map((i) => p(m + k * Math.cos(i * Math.PI), q1 - e + e * Math.sin(i * Math.PI)))]); };
  const h = new Heap(), m = new Heap(), [f, d, l] = [C.orange, '#D95F16', '#FBA066'].map(t);
  h.cut(f, quad(0, 0, 1, 1)); h.cut(d, quad(0, 0, 0.07, 1)); h.cut(d, `${quad(0.16, 0.06, 0.84, 0.2)}${quad(0.16, 0.25, 0.84, 0.42)}${arch(0.16, 0.84, 0.5, 0.94)}`);
  m.cut(f, `${quad(0.22, 0.083, 0.78, 0.177)}${quad(0.22, 0.273, 0.78, 0.397)}`); m.cut(v > 0.5 ? '#FDF0CF' : night ? C.amber[1] : '#FBE3A4', arch(0.23, 0.77, 0.53, 0.915)); m.cut(v > 0.5 ? '#FFFBEF' : night ? C.amber[2] : '#FFF3CF', arch(0.5, 0.77, 0.53, 0.915));
  m.ink(l, 1.4, `${stroke(p(0.79, 0.084), p(0.79, 0.176))}${stroke(p(0.79, 0.274), p(0.79, 0.396))}${stroke(p(0.985, 0.01), p(0.985, 0.99))}${stroke(p(0.1, 0.988), p(0.97, 0.988))}`);
  const bar = new Heap(); bar.cut(d, `${quad(0.475, 0.53, 0.525, 0.91)}${quad(0.23, 0.69, 0.77, 0.705)}`); bar.ink(d, 1.2, [[0.1, 0.1, 0.24], [0.9, 0.3, 0.44], [0.12, 0.6, 0.78], [0.9, 0.72, 0.84]].map(([u, a, b]) => stroke(p(u, a), p(u, b))).join(''), 0.7); bar.cut(t(C.brass), quad(0.36, 0.45, 0.64, 0.472)); bar.cut(t('#8A6A2C'), quad(0.4, 0.457, 0.6, 0.465));
  const k = p(0.9, 0.46), hinge = [0.14, 0.5, 0.86].map((q) => quad(0, q - 0.02, 0.035, q + 0.02)).join('');
  return [
    fill(block(40, 22, 144, 286), '#FDF0CF'), fill(shape([[40, 22], [144, 22], [144, 120], [40, 60]]), '#FFFBEF', 0.7),
    v > 0.05 ? fill(shape([[40, 22], [144, 22], [144 - 60 * v, -64], [40 - 130 * v, -64]]), '#FBE9C4', night ? 0.5 : 0.62) : null, v > 0.05 ? fill(shape([[62, 22], [134, 22], [134 - 50 * v, -64], [62 - 92 * v, -64]]), '#FFF6DD', night ? 0.36 : 0.6) : null,
    ...h.art(), ...m.art(), ...bar.art(), v > 0.3 ? fill(shape([p(1, 0), [p(1, 0)[0] - 7 * v, p(1, 0)[1] + 1], [p(1, 1)[0] - 7 * v, p(1, 1)[1] - 1], p(1, 1)]), t('#C2520F')) : null,
    fill(hinge, t('#8A6A2C')), dot(k[0], -k[1], 6.2 * (1 - v * 0.3), t('#8A6A2C')), dot(k[0] - 0.6, -k[1] - 0.8, 5 * (1 - v * 0.3), t('#E2B54E')), dot(k[0] - 2, -k[1] - 2.4, 1.4, '#FFFFFF', 0.7),
  ];
}
