import { C } from '../../theme.ts';
import { dot, fill, group, line, move, oval, type Art, type Pt } from '../draw.ts';
import { dusk, lamp as tableLamp, plain, type Tone } from './home.ts';
import { Heap, at, blob, block, dashes, dice, mix, rough, shape, smooth, steps, stroke, ticks } from './craft.ts';

/**
 * Her things: what she sleeps on, hides in and plays with. Cut from the same paper as her rooms, in close tones with a few
 * drawn marks. Each is drawn once and kept, so a picture that moves twelve times a second has nothing to do over again.
 */
function once<T extends (string | number | boolean | undefined)[]>(f: (...a: T) => Art): (...a: T) => Art {
  const seen = new Map<string, Art>();
  return (...a) => { const k = a.join(); let v = seen.get(k); if (!v) seen.set(k, (v = f(...a))); return v; };
}
const light = (night?: boolean): Tone => (night ? dusk : plain);
const PAW = (x: number, y: number, s: number) => `M${at(x, y + 1.6 * s)}C${at(x + 6.4 * s, y + 1.6 * s)} ${at(x + 8.4 * s, y - 6 * s)} ${at(x + 3.6 * s, y - 6 * s)}Q${at(x, y - 4.6 * s)} ${at(x - 3.6 * s, y - 6 * s)}C${at(x - 8.4 * s, y - 6 * s)} ${at(x - 6.4 * s, y + 1.6 * s)} ${at(x, y + 1.6 * s)}Z${[[-8, 1.6], [-3.1, 5.6], [3.1, 5.6], [8, 1.6]].map(([u, v]) => `M${at(x + (u - 2.4) * s, y + v * s)}a${(2.4 * s).toFixed(2)} ${(3.1 * s).toFixed(2)} 0 1 0 ${(4.8 * s).toFixed(2)} 0a${(2.4 * s).toFixed(2)} ${(3.1 * s).toFixed(2)} 0 1 0 ${(-4.8 * s).toFixed(2)} 0Z`).join('')}`;

/* ------------------------------------------------------ to sleep on and in */

/** A round cushion with piping and gathers. `dent` is the hollow she left. */
export const cushion = once((dent: boolean, night?: boolean): Art => {
  const t = light(night), h = new Heap(), m = new Heap(), low = t('#CC8A10'), deep = t('#A96F0A'), top = t(C.mustard), lit = t('#F8C256'), cream = t(C.cream), seam = (u: number) => 11.4 + 6.4 * (u / 96) ** 2;
  h.cut(low, `M${at(-91, 0)}C${at(-101, 6)} ${at(-101, 16)} ${at(-95, 18)}Q${at(0, 5)} ${at(95, 18)}C${at(101, 16)} ${at(101, 6)} ${at(91, 0)}Q${at(0, -3)} ${at(-91, 0)}Z`);
  h.cut(top, `M${at(-96, 17)}C${at(-100, 25)} ${at(-88, 29)} ${at(-76, 30)}C${at(-30, 35)} ${at(30, 35)} ${at(76, 30)}C${at(88, 29)} ${at(100, 25)} ${at(96, 17)}Q${at(0, 5)} ${at(-96, 17)}Z`);
  h.cut(lit, `M${at(-88, 25)}C${at(-72, 30)} ${at(-30, 34)} ${at(20, 33.4)}Q${at(-36, 29)} ${at(-88, 25)}Z`);
  m.ink(deep, 1.5, steps(-84, 84, 10.5).map((u) => `M${at(u, seam(u) - 2.4)}Q${at(u * 1.015 + 1.6, seam(u) * 0.55)} ${at(u * 0.99, 1.6)}`).join(''), 0.75);
  m.ink(cream, 1.7, steps(-78, 78, 13).map((u) => `M${at(u - 3, seam(u) + 9)}L${at(u, seam(u) + 6)}L${at(u + 3, seam(u) + 9)}`).join(''), 0.8);
  m.ink(cream, 2.8, `M${at(-97, 17.4)}Q${at(0, 5.2)} ${at(97, 17.4)}`); m.ink(low, 1.1, steps(-90, 90, 6).map((u) => stroke([u, seam(u) + 1], [u + 1.6, seam(u) - 1])).join(''), 0.8);
  const ends = [-1, 1].map((k) => `M${at(k * 97, 16)}L${at(k * 106, 9)}M${at(k * 97, 16)}L${at(k * 107, 14)}M${at(k * 97, 16)}L${at(k * 103, 5)}`).join('');
  return [line(ends, cream, 2), ...h.art(), ...m.art(), fill(blob(dice(3), -97, 16.6, 3, 3, 7, 0), low), fill(blob(dice(3), 97, 16.6, 3, 3, 7, 0), low), ...(dent ? [
    fill(`M${at(-50, 31)}C${at(-40, 17)} ${at(32, 16.6)} ${at(48, 31)}C${at(22, 33.6)} ${at(-22, 33.6)} ${at(-50, 31)}Z`, low), fill(`M${at(-38, 30.6)}C${at(-28, 22)} ${at(22, 21.6)} ${at(36, 30.6)}C${at(16, 32.4)} ${at(-16, 32.4)} ${at(-38, 30.6)}Z`, deep, 0.55),
    line(`M${at(-52, 29)}Q${at(-62, 25)} ${at(-68, 26)}M${at(50, 29)}Q${at(60, 25)} ${at(67, 26)}M${at(-20, 21)}Q${at(-4, 19)} ${at(12, 20.6)}`, deep, 1.5, { o: 0.7 }),
  ] : [dot(0, -24, 3.6, low), dot(-0.8, -24.8, 1.5, cream)])];
});

/** A knitted blanket, folded flat. */
export const blanket = once((night?: boolean): Art => {
  const t = light(night), h = new Heap(), m = new Heap(), r = dice(611), edge = (u: number) => 10.4 + Math.sin(u / 21) * 0.9;
  m.ink(t('#F6DDA9'), 2, [...steps(-6, 2, 2).map((v) => stroke([-94, v + 3], [-103, v])), ...steps(-6, 2, 2).map((v) => stroke([94, v + 3], [103, v]))].join(''));
  h.cut(t('#E3C183'), `M${at(-94, -2)}L${at(93, -3)}Q${at(99, 2)} ${at(95, 6)}L${at(-96, 6)}Q${at(-99, 1)} ${at(-94, -2)}Z`); h.cut(t('#F8E3B8'), `M${at(-96, 4)}C${at(-95, 9)} ${at(-84, 11)} ${at(-60, 10.4)}L${at(70, 11)}C${at(90, 11)} ${at(98, 7)} ${at(95, 4)}Q${at(0, 1)} ${at(-96, 4)}Z`);
  for (const [a, c] of [[-82, C.orange], [-68, C.mustard], [62, C.mustard], [76, C.orange]] as const) h.cut(t(c), shape([[a, edge(a) - 0.4], [a + 9, edge(a + 9) - 0.4], [a + 10, -2], [a + 1, -2]]));
  const knit = (y: number) => steps(-54, 50, 6.5).map((u) => `M${at(u, y + 1.4)}L${at(u + 1.9, y - 0.8)}L${at(u + 3.8, y + 1.4)}`).join('');
  const k = new Heap(); k.ink(t(C.slate), 1.4, knit(6.4), 0.85); k.ink(t('#C98A1C'), 1.3, knit(1), 0.75); k.ink(t('#FFF3D6'), 1.2, dashes(r, 8, -56, 54, 8.6, 9.6, [6, 15], 0.3), 0.9);
  return [...m.art(), ...h.art(), ...k.art()];
});

/** Her basket: the far rim and the cushion, behind her. */
export const basketBack = once((night?: boolean): Art => {
  const t = light(night), m = new Heap();
  m.ink(t('#8A5A2E'), 2.2, steps(-72, 72, 9).map((u) => stroke([u, 45 - (u / 84) ** 2 * 6], [u + 1, 52 - (u / 84) ** 2 * 11])).join(''), 0.9);
  return [oval(0, -40, 85, 15.6, t('#5E3D1E')), ...m.art(), line(`M${at(-83, 42)}Q${at(-60, 55.6)} ${at(0, 55.6)}T${at(83, 42)}`, t('#A8743F'), 5), line(steps(-76, 76, 8).map((u) => stroke([u, 53.4 - (u / 84) ** 2 * 11.4], [u + 4, 55.4 - (u / 84) ** 2 * 11.4])).join(''), t('#DDAE70'), 1.8),
    fill(`M${at(-72, 40)}C${at(-62, 53)} ${at(62, 53)} ${at(72, 40)}L${at(66, 32)}L${at(-66, 32)}Z`, t('#CC8A10')), fill(`M${at(-70, 42)}C${at(-54, 53)} ${at(54, 53)} ${at(70, 42)}Q${at(0, 34)} ${at(-70, 42)}Z`, t(C.mustard)), line(steps(-50, 50, 12.5).map((u) => `M${at(u - 2.6, 45.6)}L${at(u, 43.2)}L${at(u + 2.6, 45.6)}`).join(''), t(C.cream), 1.6, { o: 0.8 })];
});
/** The woven side, in front of her. */
export const basketFront = once((night?: boolean): Art => {
  const t = light(night), w = new Heap(), rim = (u: number) => 28.4 + 11.6 * (u / 84) ** 2, N = 6, tones = [['#C4894A', '#AE7439'], ['#B87D40', '#CF9758']].map((p) => p.map(t));
  w.cut(t('#8A5A2E'), `M${at(-84, 40)}Q${at(0, 17)} ${at(84, 40)}Q${at(82, 6)} ${at(58, 0)}L${at(-58, 0)}Q${at(-82, 6)} ${at(-84, 40)}Z`);
  for (let j = 0; j < N; j++) { const k = (j + 0.5) / N, e = 58 + 25 * (1 - (1 - k) ** 2); steps(-e + 4, e - 8, 11.4).forEach((u0, i) => { const u = u0 + (j % 2 ? 4 : 0), v = Math.min(u + 7.6, e - 2.4), y = (x: number) => 1.6 + k * (rim(x) - 3); if (v - u < 2) return; w.ink(tones[j % 2][i % 2], 4.5, `M${at(u, y(u))}Q${at((u + v) / 2, y((u + v) / 2) + 0.9)} ${at(v, y(v))}`); w.ink(t('#E3B87E'), 1, `M${at(u + 0.6, y(u) + 1.5)}L${at(v - 1, y(v) + 1.5)}`, 0.75); }); }
  w.ink(t('#8A5A2E'), 7.6, `M${at(-84, 40)}Q${at(0, 17)} ${at(84, 40)}`); w.ink(t('#C98F4E'), 5, `M${at(-84, 40.6)}Q${at(0, 17.6)} ${at(84, 40.6)}`); w.ink(t('#F0CB94'), 1.9, steps(-80, 77, 6.6).map((u) => stroke([u, rim(u) - 1.4], [u + 3.4, rim(u + 3.4) + 2])).join(''));
  // Two loops to carry it by, and a label with her paw.
  const loops = [-1, 1].map((s) => `M${at(s * 79, 31)}C${at(s * 97, 34)} ${at(s * 97, 14)} ${at(s * 76, 16)}`).join('');
  return [line(loops, t('#8A5A2E'), 6), line(loops, t('#CF9758'), 3), ...w.art(), fill(rough(dice(4), -14, 7, 14, 23, 0.6), t(C.cream), 1), line(dashes(dice(5), 4, -12, 12, 8.6, 8.8, [4, 5]) + dashes(dice(6), 4, -12, 12, 21.2, 21.4, [4, 5]), t('#C98A1C'), 1.1), fill(PAW(0, 16, 0.86), t(C.orange))];
});

/** A bag to dive into. v pushes its side out. */
export function bag(v: number, book: boolean, night?: boolean): Art {
  const t = light(night), side = `C${54 + v * 26} -58 ${64 + v * 24} -24 52 0`;
  return [
    ...(book ? peeking(!!night) : []),
    fill(`M-52 0C-66 -22 -52 -60 -40 -74Q0 -86 42 -74${side}Z`, t('#5F6E75')), fill(`M28 0C${36 + v * 15} -20 ${38 + v * 19} -54 26 -76Q36 -76 42 -74${side}Z`, t('#4A555B')), fill('M-52 0C-60 -13 -58 -32 -52 -48Q-54 -20 -40 0Z', t('#7A898F'), 0.8), ...bagMarks(!!night),
  ];
}
const peeking = once((night: boolean): Art => { const t = light(night); return [group([fill('M-16 0L-16 -46L15 -47L15 0Z', t('#CC8A10')), fill('M10 0L10 -44L17 -43L17 0Z', t('#FFFBEF')), fill('M-16 0L-16 -46L-12 -46L-12 0Z', t('#A96F0A')), fill('M-12 0L-12 -46L11 -47L11 0Z', t(C.mustard)), fill('M-7 -39L6 -39.4L6 -28L-7 -27.6Z', t(C.cream)), line('M-4 -35L3 -35.2M-4 -31.6L1 -31.8', t('#A96F0A'), 1.4), line('M12.4 -40L12.4 -4M14.6 -40L14.6 -4', t('#D9CBA4'), 0.8)], move(16, -62, 14))]; });
const bagMarks = once((night: boolean): Art => {
  const t = light(night), m = new Heap();
  m.ink(t('#3F4A50'), 1.9, `M${at(-44, 62)}Q${at(-52, 36)} ${at(-47, 8)}M${at(36, 60)}Q${at(44, 36)} ${at(40, 10)}M${at(28, 56)}Q${at(32, 46)} ${at(30, 34)}`, 0.8);
  return [
    oval(0, -75, 41, 9.5, t('#2E373C')), oval(0, -73.4, 35, 6.6, t('#1F2529')), ...m.art(), line('M-41 -75Q0 -60 42 -75', t('#39434A'), 8.4), line('M-41 -76Q0 -61 42 -76', t('#76858B'), 5.4), ...[-30, -16, 0, 17, 31].map((x) => dot(x, -(76 - 7.3 * (1 - (x / 42) ** 2)), 1.9, t('#2E373C'))),
    line([[-30, -16], [0, 17]].map(([a, b]) => `M${a} ${-(76 - 7.3 * (1 - (a / 42) ** 2))}Q${(a + b) / 2} ${-(70 - 7.3)} ${b} ${-(76 - 7.3 * (1 - (b / 42) ** 2))}`).join('') + 'M17 -70Q16 -58 10 -50M17 -70Q24 -60 22 -48', t(C.cream), 2.4), dot(10, -49, 2.9, t(C.orange)), dot(22, -47, 2.9, t(C.orange)),
    fill('M-36 -6L-35 -42L5 -43L6 -7Q-15 -1 -36 -6Z', t('#CC8A10')), fill('M-34 -8L-33 -40L3 -41L4 -9Q-15 -4 -34 -8Z', t(C.mustard)), fill('M-35 -42L5 -43L5.4 -33Q-15 -25 -35 -32Z', t('#DE9A14')), line('M-33 -31Q-15 -24 4 -32M-32 -11Q-15 -6.4 2 -11.6', t(C.cream), 1.4, { dash: '3.4 3' }), fill(PAW(-15, 14, 0.98), t('#A96F0A')), dot(-15, -31, 2.6, t(C.brass)),
  ];
});

/** A pet carrier. Inside it is completely dark. v opens its little door. */
export const carrier = once((open: boolean, night?: boolean): Art => {
  const t = light(night), body = 'M-82 -2L-82 -76Q-80 -98 -56 -98L60 -98Q82 -96 82 -76L82 -2Q82 0 78 0L-78 0Q-82 0 -82 -2Z', door = new Heap(), q = (u: number, v: number): Pt => [-54 - u * 33, 6 + v * 71 + u * (v * 2 - 8) - u * 6 * v];
  door.ink(t('#39434A'), 5.4, `M${at(...q(0, 0))}L${at(...q(0, 1))}L${at(...q(1, 1))}L${at(...q(1, 0))}Z`); door.ink(t('#A9B5B8'), 3.2, `M${at(...q(0, 0))}L${at(...q(0, 1))}L${at(...q(1, 1))}L${at(...q(1, 0))}Z`);
  door.ink(t('#8B999E'), 2, [0.2, 0.4, 0.6, 0.8].map((u) => stroke(q(u, 0), q(u, 1))).join('') + [0.25, 0.5, 0.75].map((v) => stroke(q(0, v), q(1, v))).join('')); door.cut(t(C.mustard), shape([q(0.84, 0.46), q(1.1, 0.46), q(1.1, 0.56), q(0.84, 0.56)]));
  const shut = [-36, -18, 0, 18, 38].map((x) => stroke([x, 8], [x, 80])).join('') + [26, 46, 64].map((y) => stroke([-52, y], [54, y])).join('');
  return [
    line('M-27 -98C-24 -122 24 -122 27 -98', t('#39434A'), 10), line('M-26 -99C-22 -120 22 -120 26 -99', t('#7A898F'), 5), line('M-14 -114Q0 -117 12 -114.6', t('#A9B5B8'), 1.8), fill('M-36 -96L-35 -103L-18 -103L-17 -96ZM17 -96L18 -103L35 -103L36 -96Z', t('#39434A')), fill('M-74 2L-74 -3L-56 -3L-56 2ZM56 2L56 -3L74 -3L74 2Z', t('#2E373C')),
    fill(body, t(C.slate)), fill('M-82 -52L-82 -76Q-80 -98 -56 -98L60 -98Q82 -96 82 -76L82 -52Z', t('#6F7E85')), fill('M70 0L70 -52L82 -52L82 -2Q82 0 78 0Z', t('#4A555B')), fill('M68 -52Q71 -84 58 -98L60 -98Q82 -96 82 -76L82 -52Z', t('#5F6E75')), line('M-77 -58L-77 -76Q-76 -92 -58 -93L-30 -93', t('#93A2A7'), 2.4), line('M-82 -50L82 -50', t('#39434A'), 3), line('M-82 -52.6L82 -52.6', t('#8B999E'), 1.3),
    line([0, 1, 2].map((i) => `M64 ${-82 + i * 9}L73 ${-82 + i * 9}M-73 ${-82 + i * 9}L-64 ${-82 + i * 9}M64 ${-36 + i * 9}L75 ${-36 + i * 9}M-75 ${-36 + i * 9}L-64 ${-36 + i * 9}`).join(''), t('#2E373C'), 3.4),
    fill('M-60 -2L-60 -62Q-58 -88 -32 -88L36 -88Q62 -86 62 -62L62 -2Z', t('#39434A')), fill('M-54 -6L-54 -62Q-52 -82 -30 -82L34 -82Q56 -80 56 -62L56 -6Z', '#12110E'), line('M-57.6 -10L-57.6 -62Q-55 -85 -31 -85.4', t('#5F6E75'), 1.6),
    fill('M-78 -47L-66 -47L-66 -55L-78 -55ZM66 -47L78 -47L78 -55L66 -55Z', t(C.mustard)), line('M-75 -51L-69 -51M69 -51L75 -51', t('#A96F0A'), 1.6),
    // A name tag, still empty, and a blanket that hangs over the sill.
    fill('M-17 -89L17 -89L17 -99Q0 -102 -17 -99Z', t(C.cream)), fill(PAW(0, 95, 0.56), t(C.orange)),
    fill('M14 -12Q34 -15 50 -11L52 2Q34 6 13 3Z', t(C.mustard)), fill('M22 -13.4L29 -13.8L29 4.2L22 3.9ZM38 -13.4L45 -12.4L46 3.2L39 4.2Z', t(C.orange)), line([15, 20, 25, 30, 35, 40, 45, 50].map((x) => `M${x} 3.6L${x - 0.6} 8`).join(''), t(C.cream), 1.6), line('M13.6 -4Q32 -8 51 -4.6', t(C.cream), 1.3, { dash: '3 2.6' }),
    ...(open ? door.art() : [line(shut, t('#8B999E'), 2.2)]),
  ];
});

/** The lamp that stays on. v is how bright. */
export const lamp = (v: number, night?: boolean): Art => [v > 0.02 ? group([dot(0, -50, 78 * v, C.amber[1], 0.12), dot(0, -50, 54 * v, C.amber[2], 0.2), dot(0, -50, 32 * v, C.amber[2], 0.3)]) : null, ...foot(v > 0.5, !!night)];
const foot = once((lit: boolean, night: boolean): Art => tableLamp(0, -2, 0.86, lit, light(night)).slice(1));

/* -------------------------------------------------------- to eat and to play */

/** Her bowl, seen with what lies behind its near side. */
export const bowlBack = once((food: boolean, night?: boolean): Art => { const t = light(night), r = dice(631); return [oval(0, -19, 30, 6.8, t('#B94C10')), oval(0, -18.4, 25, 4.8, t('#8E3A0B')), ...(food ? [oval(0, -20, 23.5, 6.4, t('#7A4A26')), fill(steps(0, 12, 1).map((i) => blob(r, r.off(18), 20 + r.in(0, 6.4), 3.6, 3, 7, 0.14)).join(''), t('#A26436')), fill(steps(0, 7, 1).map((i) => blob(r, r.off(15), 21.6 + r.in(0, 6), 2.4, 1.9, 6, 0.14)).join(''), t('#C58650'))] : [])]; });
export const bowlFront = once((night?: boolean): Art => { const t = light(night); return [
  fill('M-31 -19Q0 -9.6 31 -19Q30 -7 23 0L-23 0Q-30 -7 -31 -19Z', t(C.orange)), fill('M12 -14.6Q23 -15.6 31 -19Q30 -7 23 0L13 0Q17 -7 12 -14.6Z', t('#DB5F14')), fill('M-25 -3.6L25 -3.6L23 0L-23 0Z', t('#B94C10')), line('M-30.6 -18.6Q0 -9 30.6 -18.6', t('#FBB98A'), 2), line('M-25 -13Q-24 -8 -21.4 -5.6', t('#FDC9A2'), 2), fill(PAW(-3, 9.4, 0.66), t(C.cream)),
]; });

/** A felt mouse on wheels of nothing. */
export const mouse = once((night?: boolean): Art => { const t = light(night); return [
  line('M12 -5C24 0 30 -6 25 -13C23 -17 29 -20 32 -17', t('#8B979B'), 2), fill('M-21 -2Q-17 -19 2 -18Q17 -15 16 0L-17 0Z', t(C.slate)), fill('M16 0Q17 -12 7 -16.8Q11 -7 4 0Z', t('#465056')), dot(-3, -17, 5.6, t('#465056')), dot(-3, -17, 3.2, t(C.orange)), dot(-13, -8, 1.5, C.ink), dot(-20.6, -3, 1.9, t(C.orange)), line('M-16 -3L-25 -5M-16 -2L-25 -1.4', t('#A9B5B8'), 0.9), line('M2 -11L8 -11M3 -7.4L8 -7.4', t('#8B979B'), 1.3),
]; });
/** A ball of wool with a loose end. */
export const ball = once((night?: boolean): Art => { const t = light(night); return [
  line('M8 -2C16 2 20 -3 26 0Q31 3 36 -1', t(C.orange), 1.9), dot(0, -11, 11, t(C.orange)), fill('M4 -21.2A11 11 0 0 1 1 0A13 13 0 0 0 4 -21.2Z', t('#DB5F14')), line('M-10 -14Q0 -8 9 -17M-10.6 -9Q0 -3 10 -12M-8 -4Q0 0 8 -6', t('#B94C10'), 1.4), line('M-7 -18Q-4 -9 -6 -2M-2 -21Q2 -11 0 -1', t('#FBA066'), 1.4),
]; });

/* ---------------------------------------------------------------- to wear */

/** Straw, with a ribbon. */
export const hat: Art = [
  oval(0, 1.2, 30, 4.6, '#B4750A'), oval(0, 0.4, 30, 4.2, '#D98F0E'), line('M-27 0.8Q0 5.6 27 0.8M-22 -1.2Q0 1.6 22 -1.2', '#F8C256', 1, { o: 0.9 }), fill('M-18 0.6C-18 -25 18 -25 18 0.6Q0 4 -18 0.6Z', C.mustard), fill('M6 -18.4C15 -15 18 -8 18 0.6Q14 1.8 10 2Q12 -10 6 -18.4Z', '#DE9A14'), line('M-14 -9.6Q0 -6.4 14 -9.6M-11 -14Q0 -11.4 11 -14M-6 -17.4Q0 -16.2 6 -17.4', '#B4750A', 1.2, { o: 0.8 }),
  fill('M-18.2 -5.6Q0 -1.6 18.2 -5.6L18 1Q0 4.6 -18 1Z', C.orange), line('M-17.4 -3Q0 1 17.4 -3', '#FBA066', 1), fill('M11 -4L21 -8L19 -2L23 2L12 1Z', '#DB5F14'),
];
/** Folded on the floor. */
export const scarf = once((slate: boolean): Art => {
  const [wool, dark, lit] = slate ? [C.slate, '#465056', '#8B999E'] : [C.orange, '#D95F16', '#FBB07C'];
  return [line([26, 30, 34, 38].map((x, i) => `M${x} ${-2 + i}L${x + 5} ${4 + i * 0.5}`).join(''), C.cream, 1.7), fill('M-35 0Q-38 -9 -28 -10L30 -10Q37 -8 34 0Z', dark), fill('M-33 -8Q-36 -17 -26 -18L28 -19Q36 -18 33 -9Q0 -5 -33 -8Z', wool), fill('M20 -2L28 -17L45 -6L36 3Z', wool), fill('M24 -3L32 -11L41 -5L34 2Z', dark), line(steps(-26, 20, 5.6).map((x) => `M${x} ${-16.4}L${x + 1.4} ${-9.6}`).join(''), dark, 1.2), line('M-28 -14.6Q0 -12 26 -16', lit, 1.4, { dash: '4 3.4' }), line('M-30 -4L24 -5', wool, 1.4, { dash: '3 3' })];
});
/** Flying in a loop. */
export const scarfLoop = once((slate: boolean): Art => {
  const [wool, dark, lit] = slate ? [C.slate, '#465056', '#8B999E'] : [C.orange, '#D95F16', '#FBB07C'], d = 'M-44 18Q-60 -18 -10 -26Q44 -30 40 0Q34 22 -6 16';
  return [line('M-50 22L-54 30M-45 24L-47 32M-40 23L-40 31M-8 10L-16 9M-9 15L-17 15M-8 20L-15 22', C.cream, 1.8), line(d, dark, 13), line(d, wool, 10), line(d, lit, 1.6, { dash: '4 4' }), line(d, dark, 9, { dash: '1.6 5.4', cap: 'butt', o: 0.5 })];
});

/* ------------------------------------------------------------ out of doors */

const canopy = once((): Art => {
  const hem = 'Q80 -138 64 -130Q48 -138 32 -130Q16 -138 0 -130Q-16 -138 -32 -130Q-48 -138 -64 -130Q-80 -138 -96 -130';
  return [
    fill('M-88 -131Q0 -112 88 -131L60 -138L-60 -138Z', '#A8480E'), fill(`M-96 -130A96 84 0 0 1 96 -130${hem}Z`, C.orange), fill('M32 -130Q48 -138 64 -130Q80 -138 96 -130A96 84 0 0 0 14 -213Q30 -186 32 -130Z', '#E8641C'), fill('M64 -130Q80 -138 96 -130A96 84 0 0 0 30 -210Q62 -186 64 -130Z', '#DB5F14'), fill('M-32 -130Q-30 -190 0 -214Q30 -190 32 -130Q16 -138 0 -130Q-16 -138 -32 -130Z', C.cream), fill('M0 -130Q2 -184 0 -214Q30 -190 32 -130Q16 -138 0 -130Z', '#EFCF95'),
    line('M-64 -130Q-62 -184 0 -214M-32 -130Q-30 -190 0 -214M32 -130Q30 -190 0 -214M64 -130Q62 -184 0 -214', '#B94C10', 1.5, { o: 0.75 }), line('M-82 -147Q-70 -186 -30 -204', '#FDB98C', 2.6), line('M92 -135Q80 -142 66 -135Q48 -143 34 -135M-34 -135Q-48 -143 -62 -135Q-80 -143 -92 -135', C.cream, 1.7), line('M-28 -135Q-14 -142 -2 -135Q14 -142 28 -135', C.orange, 1.7), dot(0, -216, 4.8, C.woodDark), dot(-1.3, -217.4, 1.6, C.wood),
  ];
});
/** v opens it. */
export const parasol = (v: number): Art => [line('M0 6L0 -182', C.woodDark, 6), line('M-1.2 4L-1.2 -180', '#B9803E', 2),
  v < 0.1 ? group([fill('M-9 -84L0 -186L9 -84Q0 -78 -9 -84Z', C.orange), fill('M2 -81L0 -186L9 -84Q6 -81 2 -81Z', '#DB5F14'), line('M-6 -108Q0 -104 6.6 -108', C.cream, 3)]) : group(canopy(), move(0, -130 * (1 - v), 0, 0.2 + 0.8 * v, 0.6 + 0.4 * v))];

/** Still water with the sky in it, and grass at its edge. */
export const puddle = once((): Art => {
  const r = dice(651), g = new Heap();
  for (const [x, y] of [[-58, 1], [-40, -7], [50, 2], [60, -4], [28, -9]]) g.ink('#5F7A4C', 1.9, [-4, -1, 2, 5].map((u, i) => `M${at(x + u, y - 1)}Q${at(x + u * 1.2, y + 4)} ${at(x + u * 1.9 - 1, y + 7 + (i % 2) * 3)}`).join(''));
  return [fill(blob(r, 0, -3.6, 66, 12.6, 14, 0.04), '#5B6A57', 0.9), fill(blob(r, 0, -3, 61, 10.6, 14, 0.04), '#61727A'), fill(smooth([[-50, -2], [-26, 4.4], [8, 5.6], [40, 2.6], [20, -0.6], [-16, -1.4]]), '#83949A'), fill(smooth([[-40, 0], [-22, 3.2], [-4, 3], [-14, 0.4]]), '#AEBBBE'), line(`M${at(8, -7)}Q${at(20, -5.8)} ${at(34, -7)}M${at(-30, -8.6)}Q${at(-18, -7.6)} ${at(-8, -8.6)}M${at(24, 0.6)}Q${at(32, 1.4)} ${at(40, 0.4)}`, '#AEBBBE', 1.5), ...g.art()];
});

/** The heap of snow she jumps out of. */
export const drift = once((): Art => {
  const r = dice(661);
  return [
    fill(smooth([[-112, -9], [-92, 6], [-70, 24], [-40, 37], [-8, 35], [16, 41], [48, 35], [76, 18], [96, 4], [114, -9], [60, -16], [0, -18], [-60, -16]]), '#DCE6E9'), fill(smooth([[-104, -6], [-88, 8], [-66, 25], [-38, 38], [-8, 36], [16, 42], [46, 36], [60, 26], [34, 22], [8, 26], [-16, 17], [-44, 18], [-70, 6]]), '#FFFFFF'),
    fill(smooth([[-34, 36], [-8, 29], [18, 31], [42, 36], [16, 42], [-8, 37]]), '#C9D8DD'), fill(smooth([[4, 20], [30, 15], [62, 17], [84, 4], [52, 4], [22, 8]]), '#CBDADF', 0.8), line(`M${at(-78, 6)}Q${at(-62, 13)} ${at(-46, 12)}M${at(-30, 4)}Q${at(-14, 9)} ${at(2, 6)}M${at(56, 9)}Q${at(68, 9)} ${at(76, 4)}`, '#B9CBD1', 1.8), line(ticks(r, -50, 24, 3, 4, 7) + ticks(r, 30, 30, 2, 4, 7), '#D6E2E6', 1.6),
    fill([[-96, 12], [-58, 36], [70, 30], [100, 10], [-24, 46], [44, 46]].map(([x, y]) => blob(r, x, y, 3.2, 2.9, 7, 0.1)).join(''), '#FFFFFF'),
  ];
});

/* ------------------------------------------------------------------- hands */

/** A finger, an arm: a curved line that gets thinner and ends round. */
function limb(a: Pt, b: Pt, c: Pt, w0: number, w1: number): string {
  const n = 7, one: string[] = [], two: string[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, x = u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], y = u * u * a[1] + 2 * u * t * b[1] + t * t * c[1], dx = u * (b[0] - a[0]) + t * (c[0] - b[0]), dy = u * (b[1] - a[1]) + t * (c[1] - b[1]), l = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * t) / 2; one.push(at(x - (dy / l) * w, y + (dx / l) * w)); two.unshift(at(x + (dy / l) * w, y - (dx / l) * w)); }
  return `M${one.join('L')}A${(w1 / 2).toFixed(1)} ${(w1 / 2).toFixed(1)} 0 0 1 ${two.join('L')}Z`;
}
/** Any human hand is one flat shape in the document's slate blue, so it can be anybody's. What makes it a hand is its outline: an arm, a cuff, and fingers with air between them. */
const HAND = C.slate;
type Limb = [a: Pt, b: Pt, c: Pt, from: number, to: number];
const hands = (...parts: Limb[]) => parts.map((p) => limb(...p)).join('');
/** An arm from beyond the picture. Its cuff stands out a little at the wrist (x, y), and it rises by this much. */
function arm(x: number, y: number, rise: number, w = 25): string {
  const p = (u: number, v: number) => at(x + u, y + u * rise + v);
  return `M${p(-250, w * 1.05)}L${p(-20, w * 0.66)}L${p(-20, -w * 0.66)}L${p(-250, -w * 1.12)}ZM${p(-20, w * 0.84)}Q${p(-9, w * 0.9)} ${p(-3, w * 0.72)}L${p(-2, -w * 0.72)}Q${p(-9, -w * 0.92)} ${p(-20, -w * 0.86)}ZM${p(-6, w * 0.48)}L${p(12, w * 0.5)}L${p(12, -w * 0.5)}L${p(-6, -w * 0.48)}Z`;
}
const PALM = `M${at(-92, 12)}C${at(-80, 16)} ${at(-66, 17)} ${at(-50, 17)}C${at(-43, 12)} ${at(-43, -2)} ${at(-50, -7)}C${at(-64, -13)} ${at(-80, -13)} ${at(-91, -12)}Z`;
const OPEN = PALM + hands([[-54, -2], [-32, -7], [-6, -1.6], 11, 7], [[-54, 4], [-30, 1], [1, 9.4], 11, 7.4], [[-54, 9.6], [-32, 9.4], [-6, 20], 10.6, 7], [[-55, 12.6], [-38, 15.4], [-18, 29.4], 9.6, 6.4]);
const open = (up: number) => OPEN + hands([[-77, 9], [-69, 23 + up * 3], [-52, 36 + up * 7], 13.5, 8]);
const FIST = `M${at(-88, 12)}C${at(-76, 17)} ${at(-62, 20)} ${at(-50, 19.4)}C${at(-40, 17)} ${at(-37, 6)} ${at(-42, -5)}C${at(-52, -12)} ${at(-72, -15)} ${at(-87, -12)}Z`;
/** One finger out, and the others curled in below it. */
const POINT = arm(-88, 0, 0.2) + FIST + hands([[-54, 13], [-26, 16.4], [0, 14], 12, 7.6], [[-50, 5], [-36, 6.6], [-29.4, 3.6], 11, 9], [[-52, -2], [-40, -1.4], [-33, -5], 10.4, 8.4], [[-54, -8], [-46, -8.6], [-39.4, -11.6], 9.4, 7.4], [[-74, 13], [-60, 26], [-41, 27.4], 12.5, 7.8]);
const BACK = `M${at(-102, 37)}C${at(-88, 37)} ${at(-72, 34)} ${at(-58, 28)}C${at(-50, 22)} ${at(-50, 10)} ${at(-57, 5)}C${at(-70, 3)} ${at(-88, 7)} ${at(-99, 12.6)}Z`;
const REST = arm(-101, 25, -0.255) + BACK + hands([[-62, 10], [-38, 5.6], [-13, 1.8], 10.6, 6.8], [[-62, 15], [-34, 12.4], [-4, 7.6], 11, 7.4], [[-62, 20.6], [-34, 21], [-6, 16.8], 10.8, 7.2], [[-64, 25], [-42, 28.4], [-17, 26.4], 9.8, 6.4]);
/** The reader's hand. v 0 open palm, 1 one finger out, 2 resting palm down. w lifts the thumb. */
export const hand = (v: number, w: number): Art => [fill(v > 1.5 ? REST + hands([[-80, 28], [-68, 41 + w * 5], [-49, 42 + w * 12], 13.5, 8]) : v > 0.5 ? POINT : arm(-92, 0, 0.215) + open(w), HAND)];
/** The sitter: a stranger's hand in a mustard sleeve, with a turned-up cuff. */
export const sitter = (v: number): Art => [fill(open(v), HAND), ...SLEEVE()];
const SLEEVE = once((): Art => {
  const p = (u: number, v: number): Pt => [-88 + u, u * 0.215 + v], path = (...u: [number, number][]) => shape(u.map((q) => p(...q)));
  return [
    fill(path([-260, 32], [-12, 20], [-12, -20], [-260, -36]), C.mustard), fill(path([-260, -12], [-12, -9], [-12, -20], [-260, -36]), '#DB950F'), line(`M${at(...p(-46, 19))}Q${at(...p(-38, 8))} ${at(...p(-46, -2))}M${at(...p(-78, 22))}Q${at(...p(-68, 12))} ${at(...p(-74, 3))}M${at(...p(-124, 24))}Q${at(...p(-112, 14))} ${at(...p(-120, 4))}`, '#CC8A10', 2.2),
    fill(`M${at(...p(-17, 23))}Q${at(...p(-3, 24))} ${at(...p(-1, 19))}L${at(...p(0, -19))}Q${at(...p(-3, -25))} ${at(...p(-17, -24))}Z`, '#F7C254'), line(steps(-16, 17, 6.4).map((v) => stroke(p(-14.6, v), p(-3.4, v * 0.94))).join(''), '#DB950F', 1.7), line(stroke(p(-17, 22), p(-17, -23)), '#CC8A10', 1.8),
  ];
});
/** One finger, close to the page. */
export const finger = once((): Art => [fill(`M${at(-250, -82)}L${at(-128, -32)}L${at(-112, -72)}L${at(-250, -136)}Z` + `M${at(-134, -28)}C${at(-118, -18)} ${at(-98, -16)} ${at(-84, -20)}C${at(-66, -32)} ${at(-70, -56)} ${at(-84, -66)}C${at(-96, -76)} ${at(-106, -78)} ${at(-116, -76)}Z` + hands([[-96, -32], [-50, -18], [-6, -1.4], 23, 14.6], [[-86, -46], [-66, -42], [-55, -42], 20, 16], [[-88, -58], [-72, -55], [-62, -56], 18, 14.6]), HAND)]);

/* ------------------------------------------------------------ books of hers */

type Cover = { cover: string; edge: string; page: string };
/** Lying shut. Its back is rounded, and a ribbon hangs out. */
export const shutBook = once((cover: string, edge: string, page: string): Art => [
  fill('M-41 0L-38 -14L38 -14L43 0Z', edge), fill('M-34 -2.6L-33 -11L40.6 -11L41.6 -2.6Z', page), line('M-31 -4.8L40 -4.8M-31 -7L39 -7M-31 -9.2L39 -9.2', '#D8CBA8', 0.8), fill('M-41 -11.4L-38 -16L40 -16L41 -11.8L-36 -11.8Z', cover), fill('M-41 0L-41 -3L43 -3L43 0Z', cover), fill('M-41 0Q-45 -8 -40 -15.6L-35 -15.6Q-39 -8 -35 0Z', cover), line('M-41.6 -4.6L-37 -4.6M-41.4 -11L-36.6 -11', mix(cover, '#FFF3D6', 0.55), 1.3), line('M-30 -14.4L30 -14.4', mix(cover, '#FFFFFF', 0.28), 1.2), fill('M24 -3L29 -3L29.4 4L26.6 2L24 4Z', C.orange),
]);
/** The spread of an open book: words on the left, a little picture on the right. */
export const spread = once((): Art => [
  line([0, 1, 2, 3, 4].map((i) => `M${-45 - i * 2} ${-15.4 + i * 3}L${-10 - i * 0.6 - (i === 4 ? 14 : 0)} ${-15.8 + i * 3.2}`).join(''), '#B8AE97', 1.3), fill('M13 -17L40 -17.6L44 -8.4L13.6 -7.4Z', '#F4D9A0'), fill('M13.4 -10Q22 -14.4 29 -11T43 -11.4L44 -8.4L13.6 -7.4Z', '#8FB0B2'), dot(33, -14.4, 2, C.orange), line('M14 -4.6L45 -5.6M14 -1.8L37 -2.6', '#B8AE97', 1.3), line('M0 -14.6L0 1.6', '#CDBF9C', 1.8), line('M-3.4 -14.4Q-2.6 -6 -3 1M3.4 -14.4Q2.6 -6 3 1', '#E6DAB9', 1.6), fill('M-2 2L2.6 2L3.4 10L0.8 7.6L-1.6 10Z', C.orange),
]);
/** Standing up, with a picture on its cover. */
export const standing = once((cover: string, edge: string, page: string): Art => {
  const gilt = cover === C.mustard || cover === '#E9CF9C' ? '#A8741C' : '#F3D9A0', m = new Heap();
  m.ink(gilt, 1.6, 'M-28 -92L33 -94L33 -8L-28 -7Z'); m.ink(gilt, 1.2, 'M-24 -87L29 -89L29 -13L-24 -12Z', 0.8);
  return [
    fill('M40 -101L46 -97.6L46 -1L40 0Z', page), line('M42 -97L42 -2M44.2 -96L44.2 -2', '#D8CBA8', 0.8), fill('M-44 0L-44 -98L40 -101L40 0Z', cover), fill('M-44 0L-44 -98L-33 -98.5L-33 0Z', edge), line('M-43 -88L-34 -88.4M-43 -84L-34 -84.4M-43 -14L-34 -14M-43 -10L-34 -10', gilt, 1.6), ...m.art(),
    fill('M-17 -81L22 -82.2L22 -62L-17 -61Z', C.cream), line('M-11 -74L16 -75M-8 -68L12 -68.8', edge === '#CFAF74' ? '#8A6A2C' : edge, 2.2), dot(3, -42, 12.6, gilt, 0.95), dot(-1.6, -44, 10.6, cover), fill('M-19 -20Q-10 -31 -1 -24Q8 -34 16 -26T24 -24L24 -17.6L-19 -17Z', gilt), dot(16, -50, 1.6, gilt), dot(10, -56, 1.2, gilt), dot(-13, -50, 1.4, gilt), fill('M30 0L36 0L36 7L33 4.6L30 7Z', C.orange),
  ];
});
/** One thick book of the pile. Every other one shows its back. */
export const thick = once((i: number, cover: string, edge: string, page: string): Art => {
  const r = dice(671 + i), lit = mix(cover, '#FFF3D6', 0.5);
  if (i % 2) return [fill('M-54 0L-54 -26L54 -26L54 0Z', cover), fill('M-54 0Q-58 -13 -54 -26L-46 -26Q-50 -13 -46 0Z', edge), fill('M54 0Q58 -13 54 -26L46 -26Q50 -13 46 0Z', edge), fill('M-54 0L-54 -4.4L54 -4.4L54 0Z', edge, 0.7), line('M-38 -25L-38 -1M-34 -25L-34 -1M34 -25L34 -1M38 -25L38 -1', lit, 1.5), fill('M-20 -20.4L20 -20.8L20 -8.4L-20 -8Z', lit), line('M-14 -16L14 -16.2M-9 -12L9 -12.2', edge, 1.7), line('M-50 -23.6L50 -23.8', lit, 1.2, { o: 0.7 })];
  return [fill('M-50 -3L-50 -23L56 -23L56 -3Z', page), line([-19.6, -16.4, -13, -9.8, -6.4].map((y) => `M${-44 + r.in(0, 6)} ${y}L${55 - r.in(0, 9)} ${y + r.off(0.3)}`).join(''), '#D8CBA8', 0.9), fill('M-54 0L-54 -4.6L55 -4.6L55 0ZM-54 -21.6L-54 -26L55 -26L55 -21.6Z', cover), fill('M-54 0Q-59 -13 -54 -26L-44 -26Q-49 -13 -44 0Z', edge), line('M-54 -19L-48.4 -19M-54.6 -7L-48.4 -7', lit, 1.5), line('M-42 -24.6L50 -24.8', lit, 1.2, { o: 0.7 }), fill('M30 -4L36 -4L36.6 7L33.4 4L30.4 7Z', i === 2 ? C.mustard : C.orange)];
});

/* ------------------------------------------------- the frame she is measured by */

/** A doorway to sit in. Its left post carries the pencil marks. */
export const doorframe = once((night?: boolean): Art => {
  const t = light(night), r = dice(681), wood = t('#E4C796'), lit = t('#F5E4C2'), dark = t('#B38A52'), g = new Heap(), hall = t('#8FA2AA'), low = t('#7D919A');
  g.ink(dark, 1.3, steps(0, 13, 1).map((i) => { const x = r.in(-14, 13), y = r.in(30, 250), l = r.in(20, 54); return `M${at(x, y)}Q${at(x + r.off(2), y + l / 2)} ${at(x + r.off(1), y + l)}`; }).join(''), 0.45);
  g.ink(dark, 1.3, steps(0, 7, 1).map(() => { const x = r.in(116, 128), y = r.in(30, 250), l = r.in(20, 54); return `M${at(x, y)}Q${at(x + r.off(1.6), y + l / 2)} ${at(x + r.off(1), y + l)}`; }).join('') + dashes(r, 9, -28, 136, 306, 324, [18, 44], 1.4), 0.45);
  return [
    // The next room, in the shade.
    fill(block(16, 18, 114, 302), hall), fill(block(16, 18, 114, 96), low), fill(block(16, 94, 114, 99), t('#A9B8BD')), fill(steps(20, 108, 14.5).map((x) => block(x, 30, x + 12.4, 90)).join(''), t('#879BA3')), fill(block(16, 18, 114, 27), t('#A9B8BD')), fill(block(44, 168, 92, 228), dark), fill(block(47, 171, 89, 225), t(C.cream)), fill(`M${at(50, 186)}Q${at(62, 200)} ${at(72, 190)}T${at(86, 192)}L${at(86, 174)}L${at(50, 174)}Z`, t('#7C9A5E')), dot(76, -210, 5.4, t(C.orange)), fill(block(16, 18, 28, 302), t('#6E828B'), 0.55), fill(block(16, 288, 114, 302), t('#6E828B'), 0.55), fill(shape([[16, 20], [114, 20], [114, 12], [16, 12]]), t('#A97646')),
    // Two posts and a beam.
    fill(block(110, 10, 131, 306), wood), fill(block(110, 10, 114, 302), dark), fill(block(126, 10, 131, 306), lit), fill(block(-18, 10, 18, 306), wood), fill(block(13, 10, 18, 302), dark), fill(block(-18, 10, -14.6, 306), lit), fill(block(-30, 302, 142, 330), wood), fill(block(-30, 302, 142, 306.4), dark), fill(block(-36, 328, 148, 337), lit), fill(block(-36, 328, 148, 330.6), dark), fill(block(-22, 8, 22, 26) + block(106, 8, 135, 26), wood), fill(block(-22, 23, 22, 26.6) + block(106, 23, 135, 26.6), lit), fill(block(-22, 8, 22, 10.6) + block(106, 8, 135, 10.6), dark), ...g.art(), line(stroke([-22, 316], [-21.9, 316]) + stroke([134, 316], [134.1, 316]), dark, 3),
  ];
});

/* -------------------------------------------------------- what was long ago */

/** A plain room in brown and cream, with nothing in it. */
export const sepia = once((): Art => {
  const r = dice(691), h = new Heap(), m = new Heap();
  for (let y = 24, j = 0; y < 900; y += 46, j++) for (let x = -720; x < 720; x += 46) if (r() > 0.28) h.cut(r.one(['#ECD7AC', '#E6CD9C', '#EAD3A5']), rough(r, x + 1, y + 1, x + 45, y + 45, 0.5), 1.4);
  for (let y = 0, d = 15, w = 92; y > -240; y -= d, d *= 1.5, w *= 1.2) steps(-760, 760, w).forEach((x) => h.cut(r.one(['#D8B880', '#D2B076', '#D5B47B']), rough(r, x + 1, y - d + 0.8, x + w - 1, y - 0.8, 0.7), 1.2));
  m.ink('#D2B27C', 1.5, Array.from({ length: 34 }, () => ticks(r, r.in(-500, 500), r.in(60, 700), 2, 5, 5)).join(''), 0.7); m.ink('#BF9A60', 1.4, dashes(r, 18, -500, 500, -150, -8, [18, 54], 0.8), 0.6);
  return [fill(block(-760, 0, 760, 1000), '#E2C893'), fill(block(-760, -320, 760, 0), '#C9A76B'), ...h.art(), fill(block(-760, 0, 760, 22), '#CDAE78'), fill(block(-760, 19, 760, 22), '#DFC491'), ...m.art()];
});
/** Long shadows of bars: down the wall, and away over the floor. Never a cage. */
export const bars = once((): Art => [
  fill(steps(0, 6, 1).map((i) => { const x = -330 + i * 104, slant = 120; return shape([[x, 620], [x + 30, 620], [x + 30 + slant, 0], [x + slant, 0]]); }).join(''), '#5B3E22', 0.26), fill(steps(0, 6, 1).map((i) => { const x = -210 + i * 104; return shape([[x, 0], [x + 30, 0], [x + 30 + 118, -240], [x + 74, -240]]); }).join(''), '#5B3E22', 0.34), fill(shape([[-760, 438], [760, 438], [760, 462], [-760, 462]]), '#5B3E22', 0.14),
]);

/** A shelf at evening with what she left behind: her place for the portrait is x -84..52, y 72..274. */
export const keepsakes = once((): Art => {
  const t = dusk, r = dice(701), wall = new Heap(), m = new Heap(), wood = '#8E6133', lit = '#B98A54', dark = '#5A3C1E';
  steps(-20, 20, 1).forEach((i) => { wall.cut('#58676E', block(i * 84, -400, i * 84 + 42, 1400)); m.ink('#64747B', 1.5, stroke([i * 84 + 3, -400], [i * 84 + 3, 1400]) + stroke([i * 84 + 39, -400], [i * 84 + 39, 1400])); });
  for (let j = -4; j < 14; j++) for (let i = -9; i <= 9; i++) { const x = i * 84 + 63, y = 20 + j * 72 + (i % 2 ? 36 : 0); m.ink('#4D5B62', 1.8, `M${at(x, y - 11)}L${at(x, y + 12)}M${at(x, y)}Q${at(x - 9, y + 3)} ${at(x - 10, y + 10)}M${at(x, y)}Q${at(x + 9, y + 3)} ${at(x + 10, y + 10)}M${at(x, y - 6)}Q${at(x - 7, y - 4)} ${at(x - 8, y + 1)}M${at(x, y - 6)}Q${at(x + 7, y - 4)} ${at(x + 8, y + 1)}`, 0.8); }
  return [
    fill(block(-760, -400, 760, 1400), '#54636A'), ...wall.art(), ...m.art(),
    // A warm round of light over everything that stands here.
    dot(-16, -170, 330, C.amber[1], 0.05), dot(-16, -170, 250, C.amber[1], 0.07), dot(-16, -170, 176, C.amber[2], 0.08),
    fill(block(-242, 20, 242, 34), C.ink, 0.16), ...[-176, 176].flatMap((x): Art => [fill(`M${at(x - 6, 40)}L${at(x + 6, 40)}L${at(x + 6, -14)}Q${at(x, -18)} ${at(x - 6, -12)}Z`, dark), fill(`M${at(x + (x < 0 ? 6 : -6), 38)}L${at(x + (x < 0 ? 44 : -44), 38)}Q${at(x + (x < 0 ? 14 : -14), 28)} ${at(x + (x < 0 ? 6 : -6), 0)}Z`, wood)]),
    fill(block(-240, 36, 240, 60), wood), fill(block(-240, 36, 240, 42), dark), fill(block(-240, 55, 240, 60), lit), line(dashes(r, 22, -232, 232, 45, 53, [18, 50], 1.1), dark, 1.5, { o: 0.55 }),
    // Flowers from the yard, and a small lamp that has gone on burning.
    oval(-168, -60, 24, 4, C.ink, 0.2), line(`M${at(-170, 92)}Q${at(-178, 122)} ${at(-190, 138)}M${at(-166, 92)}Q${at(-164, 128)} ${at(-166, 152)}M${at(-162, 92)}Q${at(-154, 116)} ${at(-142, 130)}`, t(C.leafDark), 2.6), ...[[-191, 141, '#E3BE86'], [-166, 156, '#C9622B'], [-141, 133, '#D99A2B']].flatMap(([x, y, c]): Art => [fill([0, 72, 144, 216, 288].map((a) => blob(r, Number(x) + Math.sin(a / 57.3) * 7, Number(y) + Math.cos(a / 57.3) * 7, 5.6, 5.6, 8, 0.05)).join(''), c as string), dot(Number(x), -Number(y), 3.8, '#5E4210')]), fill(`M${at(-180, 60)}Q${at(-190, 78)} ${at(-176, 92)}L${at(-174, 98)}L${at(-158, 98)}L${at(-156, 92)}Q${at(-142, 78)} ${at(-152, 60)}Z`, '#6E8A92'), fill(`M${at(-160, 60)}Q${at(-152, 78)} ${at(-162, 92)}L${at(-162, 98)}L${at(-158, 98)}L${at(-156, 92)}Q${at(-142, 78)} ${at(-152, 60)}Z`, '#566F77'), line(`M${at(-180, 80)}Q${at(-176, 88)} ${at(-172, 91)}`, '#9DB6BC', 2.4),
    oval(-20, -60, 92, 5, C.ink, 0.2), fill(rough(r, -102, 60, 70, 290, 1), dark), fill(rough(r, -99, 63, 67, 287, 0.8), wood), fill(block(-91, 67, 59, 279), dark), fill(block(-84, 72, 52, 274), '#F3DDB0'), line(`${stroke([-97, 285], [65, 285])}${stroke([-97, 66], [-97, 285])}`, lit, 2), line(dashes(r, 8, -96, 64, 64, 65.6, [12, 30], 0.3) + dashes(r, 8, -96, 64, 281, 284, [12, 30], 0.3), dark, 1.3, { o: 0.6 }), ...[[-95, 67], [63, 67], [-95, 283], [63, 283]].map(([x, y]) => dot(x, -y, 3, C.brass)), fill(shape([[-84, 72], [52, 72], [52, 104], [-84, 104]]), '#E6C88F'),
  ];
});

/* -------------------------------------------------------------- small metal */

/** Her collar, hanging, with its buckle and its tag. */
export const collar: Art = [
  line('M0 -2C-26 6 -25 46 0 48C25 46 26 6 0 -2', '#6C2219', 8.6), line('M0 -2.6C-26 5 -25 45 0 47C25 45 26 5 0 -2.6', C.collar, 6.6), line('M-17.4 12Q-21 22 -17 34M17.4 12Q21 22 17 34', '#C25A49', 1.3, { dash: '3 2.8' }), fill('M-6.4 42.6L6.4 42.6L6.4 51.4L-6.4 51.4Z', '#8A6A2C'), fill('M-5 43.8L5 43.8L5 50.2L-5 50.2Z', C.brass), fill('M-2.4 45.4L2.4 45.4L2.4 48.6L-2.4 48.6Z', C.collar), line('M0 51L0 55', '#8A6A2C', 1.8),
  fill('M-7 55.4Q-7 53 -4.6 53L4.6 53Q7 53 7 55.4L7 65.4Q7 70 0 71Q-7 70 -7 65.4Z', '#8A6A2C'), fill('M-5.9 55.8Q-5.9 54 -4.2 54L4.2 54Q5.9 54 5.9 55.8L5.9 65Q5.9 69 0 69.8Q-5.9 69 -5.9 65Z', C.brass), line('M-3 60L3 59.6M-3 64L1.4 63.8', '#8A6A2C', 1.1), line('M-4 56.4L-4 63', '#F0D9A0', 1.1),
];
/** A brass hook on its plate. */
export const hook: Art = [fill('M-7 -10Q0 -14 7 -10L7 8Q0 12 -7 8Z', '#8A6A2C'), fill('M-5.6 -9.4Q0 -12.4 5.6 -9.4L5.6 7Q0 10.4 -5.6 7Z', C.brass), dot(0, -7, 1.3, '#8A6A2C'), line('M0 -2C0 8 -8 10 -8 3', '#8A6A2C', 4.4), line('M0 -3C0 6.4 -7.4 8.6 -7.6 2.6', '#E6C987', 2)];
