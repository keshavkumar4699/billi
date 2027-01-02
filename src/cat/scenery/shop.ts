import { C, WORLD } from '../../theme.ts';
import { dot, fill, group, line, oval, type Art } from '../draw.ts';
import { ITEM_ART } from '../items.ts';
import { Books, bigLeaves, plain, pot, trailing } from './home.ts';
import { Heap, at, blob, block, dashes, dice, mix, rough, shape, smooth, steps, stroke, ticks } from './craft.ts';

const INK = C.ink, WOOD = '#C08850', DARK = C.woodDark, LIT = '#DDB07A', BOARDS = [344, 216];
/** A ware on a board, with its shadow. `low` is how far it reaches below its own middle. */
const ware = (art: Art, x: number, y: number, s: number, low = 42): Art => [oval(x + 2, -y - 1, 26 * s, 3.4, INK, 0.16), group(art, `translate(${x} ${(-y - low * s).toFixed(1)}) scale(${s})`)];
/** A turned wooden stand, for what would only lie in a heap. */
const stand = (x: number, y: number, h: number): Art => [line(stroke([x, y + 3], [x, y + h]), DARK, 5), line(stroke([x - 1.2, y + 3], [x - 1.2, y + h]), WOOD, 1.8), dot(x, -(y + h + 3), 5, DARK), dot(x - 1.4, -(y + h + 4.4), 1.8, LIT), fill(`M${at(x - 17, y)}L${at(x + 17, y)}Q${at(x + 13, y + 6)} ${at(x + 4, y + 6.4)}L${at(x - 4, y + 6.4)}Q${at(x - 13, y + 6)} ${at(x - 17, y)}Z`, DARK)];
/** A glass jar with a lid, and what is in it. */
function jar(seed: number, x: number, y: number, w: number, h: number, inside: string[], lid: string): Art {
  const r = dice(seed), b = new Heap(), l = x - w / 2, e = x + w / 2;
  b.cut('#DCE6E4', `M${at(l, y + 3)}Q${at(l, y)} ${at(l + 4, y)}L${at(e - 4, y)}Q${at(e, y)} ${at(e, y + 3)}L${at(e, y + h * 0.78)}Q${at(e, y + h * 0.9)} ${at(e - w * 0.18, y + h * 0.9)}L${at(l + w * 0.18, y + h * 0.9)}Q${at(l, y + h * 0.9)} ${at(l, y + h * 0.78)}Z`);
  for (let i = 0; i < 20; i++) { const v = y + 4.4 + Math.floor(i / 4) * 6.2, u = l + 5 + (i % 4) * ((w - 10) / 3) + r.off(1.4); if (v > y + h * 0.62) break; b.cut(inside[(i * 3 + Math.floor(i / 4)) % inside.length], blob(r, u, v, 3.9, 3.5, 7, 0.1)); }
  b.cut(lid, `${block(l + w * 0.12, y + h * 0.88, e - w * 0.12, y + h)}${block(x - 3.4, y + h, x + 3.4, y + h + 4)}`); b.ink('#FFFFFF', 2, stroke([l + 4, y + h * 0.3], [l + 4, y + h * 0.72]), 0.75);
  return [oval(x + 2, -y - 1, w * 0.62, 3, INK, 0.16), ...b.art()];
}
/** A little card on a string that says what something costs. */
const tag = (h: Heap, x: number, y: number, deg = 0) => { const a = (deg * Math.PI) / 180, p = (u: number, v: number): [number, number] => [x + u * Math.cos(a) + v * Math.sin(a), y - 9 - u * Math.sin(a) + v * Math.cos(a)]; h.ink(DARK, 1, stroke([x, y], p(0, 0))); h.cut('#FFFBEF', shape([p(-9, -15), p(9, -15), p(9, -3), p(5, 1), p(-5, 1), p(-9, -3)])); h.ink('#C9622B', 1.5, `${stroke(p(-5, -7), p(5, -7))}${stroke(p(-5, -11), p(2, -11))}`); };

/** Her shop: low wooden shelves with a hat, a ribbon, a scarf, a parasol and a toy mouse. */
export function shop(): Art {
  const r = dice(501), wall = new Heap(), mark = new Heap(), shelf = new Heap(), grain = new Heap(), tags = new Heap(), cloth = new Heap(), pegs = new Heap();
  // Pale slate boards with balls of wool on them, no louder than a whisper.
  steps(-720, 720, 48).forEach((x, i) => { wall.cut(['#BCC7C9', '#B4C0C3', '#B9C4C6'][i % 3], block(x + 0.9, 60, x + 47.1, 1500)); mark.ink('#CBD4D5', 1.3, stroke([x + 3, 66], [x + 3, 1480])); });
  for (let j = 0; j < 8; j++) for (let i = -8; i <= 8; i++) { const x = i * 96 + (j % 2 ? 48 : 0) + 24, y = 96 + j * 64; mark.ink('#A8B6BA', 1.7, `M${at(x - 8, y)}a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M${at(x - 6, y + 4)}Q${at(x + 1, y + 2)} ${at(x + 5, y - 6)}M${at(x - 7.4, y - 1)}Q${at(x - 1, y - 2)} ${at(x + 2, y - 7.6)}M${at(x + 7, y - 4)}Q${at(x + 15, y - 9)} ${at(x + 12, y - 15)}`, 0.8); }
  mark.ink('#A4B2B7', 1.3, Array.from({ length: 50 }, () => ticks(r, r.in(-700, 700), r.in(80, 480), 2, 5, 5)).join(''), 0.7);
  for (const y of BOARDS) {
    shelf.cut(INK, block(-2000, y - 26, 2000, y - 12), 0, 0.1); steps(-556, 556, 148).forEach((x) => { shelf.cut(DARK, `M${at(x - 5, y - 10)}L${at(x + 5, y - 10)}L${at(x + 5, y - 46)}Q${at(x - 1, y - 48)} ${at(x - 5, y - 40)}ZM${at(x + 4, y - 13)}L${at(x + 30, y - 13)}Q${at(x + 12, y - 20)} ${at(x + 4, y - 38)}Z`); shelf.cut(WOOD, `M${at(x + 5, y - 15)}L${at(x + 20, y - 15)}Q${at(x + 9, y - 20)} ${at(x + 5, y - 29)}Z`); });
    shelf.cut(WOOD, block(-2000, y - 13, 2000, y)); shelf.cut(DARK, block(-2000, y - 13, 2000, y - 10)); shelf.cut(LIT, block(-2000, y - 2.6, 2000, y));
    grain.ink(DARK, 1.2, dashes(r, 40, -700, 700, y - 9, y - 4, [16, 44], 1), 0.5); grain.ink(LIT, 1.2, dashes(r, 16, -700, 700, y - 8, y - 5, [14, 36], 0.8), 0.7); grain.ink(DARK, 1.6, steps(-630, 630, 210).map((x) => stroke([x, y - 11], [x, y - 2])).join(''), 0.7);
  }
  for (const [x, y, g] of [[-186, 344, 4], [178, 344, -5], [-190, 216, -4], [-112, 216, 5], [126, 216, 4], [248, 344, 3], [-262, 216, 3], [330, 216, -3], [-420, 344, 4], [430, 344, -4], [-470, 216, -4], [520, 216, 4]]) tag(tags, x + 18, y - 10, g);
  // Toys on hooks under the upper board.
  const hang = (x: number, long: number, art: Art, s: number): Art => { pegs.ink(C.brass, 3, `M${at(x, 332)}L${at(x, 327)}`); pegs.ink('#F3ECD8', 1.4, stroke([x, 328], [x, 328 - long])); return [group(art, `translate(${x} ${-(328 - long)}) scale(${s})`)]; };
  const fish: Art = [fill('M0 0C12 4 15 18 8 30L14 42L0 38L-14 42L-8 30C-15 18 -12 4 0 0Z', C.orange), fill('M0 0C12 4 15 18 8 30L4 32C9 20 8 8 0 0Z', '#D95F16'), line('M-6 16Q-1 20 -7 24M1 15Q6 19 0 24', '#FBD9A8', 1.5), dot(-4, 9, 1.9, INK)], feather: Art = [line('M0 0L0 14', C.woodDark, 2), fill('M0 10C10 16 12 34 2 50C-9 38 -10 20 0 10Z', '#8FB0B2'), line('M0 14L1.4 46M0.4 22L6 20M0.8 30L7 28M0.4 26L-5 23M0.8 35L-4 32', '#5F8488', 1.3)], bell: Art = [fill('M-9 18C-8 14 -8 3 0 2C8 3 8 14 9 18Z', C.brass), fill('M-10 17L10 17L10 20L-10 20Z', '#9C7630'), dot(0, 22.4, 2.8, '#8A6A2C'), line('M-4.4 13Q-4.4 7 -1 5.4', '#F0D9A0', 1.6)];
  const toys = [...hang(-236, 14, fish, 0.86), ...hang(-148, 20, feather, 0.9), ...hang(232, 22, bell, 1.1), ...hang(150, 12, fish, 0.8), ...hang(-330, 18, bell, 1), ...hang(330, 16, feather, 0.9), ...hang(430, 12, fish, 0.9), ...hang(-430, 20, feather, 0.9)];
  // Spools of ribbon on a stick.
  const spools: Art = [oval(-20, -217, 42, 3.4, INK, 0.16), line(`M${at(-54, 217)}L${at(-54, 246)}M${at(14, 217)}L${at(14, 246)}`, DARK, 5), line(stroke([-60, 241], [20, 241]), LIT, 4.4), ...[[-38, C.orange, '#D95F16'], [-20, C.cream, '#DDBE86'], [-2, C.collar, '#6C2219']].flatMap(([x, c, d]): Art => [fill(rough(r, Number(x) - 8, 230, Number(x) + 8, 252, 0.4), c as string), line(`${stroke([Number(x) - 7, 235], [Number(x) + 7, 235])}${stroke([Number(x) - 7, 241], [Number(x) + 7, 241])}${stroke([Number(x) - 7, 247], [Number(x) + 7, 247])}`, d as string, 1.2), fill(`${block(Number(x) - 9, 227, Number(x) - 7, 255)}${block(Number(x) + 7, 227, Number(x) + 9, 255)}`, DARK), line(`M${at(Number(x) + 4, 232)}Q${at(Number(x) + 9, 226)} ${at(Number(x) + 5, 220)}`, c as string, 3)])];
  // The awning: cloth in stripes, with its seams and its shade.
  const low = (x: number) => `A23 20 0 0 1 ${at(x, 492)}`;
  steps(-736, 736, 46).forEach((x, i) => { cloth.cut(i % 2 ? C.cream : C.orange, `M${at(x, 1500)}L${at(x + 46, 1500)}L${at(x + 46, 496)}L${at(x + 46, 492)}${low(x)}Z`); cloth.cut(i % 2 ? '#E9C98F' : '#DD5F14', `M${at(x, 512)}L${at(x + 46, 512)}L${at(x + 46, 492)}${low(x)}Z`); cloth.ink(i % 2 ? '#D8B577' : '#FBA066', 1.4, `${stroke([x + 23, 540], [x + 23, 700])}${ticks(r, x + 23, 560 + (i % 3) * 20, 3, 6, 6, 0)}`, 0.8); cloth.ink(i % 2 ? C.orange : C.cream, 1.6, `M${at(x + 5, 490)}A18 15 0 0 0 ${at(x + 41, 490)}`, 0.85); });
  return [
    fill(block(-2000, -400, 2000, 1500), '#B0BCBF'), ...wall.art(), ...mark.art(), ...shelf.art(), ...grain.art(), ...pegs.art(), ...toys, ...tags.art(),
    ...ware(ITEM_ART.hat, -186, 344, 1.02, 27), ...jar(502, -108, 344, 40, 48, [C.orange, C.mustard, C.cream, C.collar], C.slate), ...jar(503, -62, 344, 32, 38, ['#8FB0B2', C.cream, C.slate], DARK), ...pot(-8, 344, 32, 24, '#8FB0B2', C.cream), ...bigLeaves(-8, 364, 0.46, plain, [[-20, 22, 36, -46, 1], [20, 24, 36, 46, 0], [-3, 38, 40, -6, 2]]), ...trailing(504, -6, 366, plain, [[20, 30]]), ...new Books(505).row(34, 84, 344, 50, 0).pile(92, 344, 48, [8, 7, 8, 7], [C.slate, C.mustard, C.collar, C.cream]).art(), ...ware(ITEM_ART.parasol, 178, 344, 1.12, 40), ...ware(ITEM_ART.bobble, 248, 344, 0.8, 32),
    ...stand(-190, 216, 66), ...ware(ITEM_ART.scarf, -190, 216, 0.94, 36), ...ware(ITEM_ART.ribbon, -112, 216, 0.72, 34), ...spools, ...jar(506, 52, 216, 38, 46, ['#DE9157', C.cream, C.mustard], '#8FB0B2'), ...ware(ITEM_ART.mouse, 126, 216, 0.88, 26), ...ware(ITEM_ART.ball, 200, 216, 0.72, 32), ...new Books(507).row(232, 290, 216, 52, 0).art(), ...ware(ITEM_ART.cushion, -262, 216, 0.68, 24),
    // Further along, for a wide screen.
    ...ware(ITEM_ART.raincoat, -420, 344, 0.9, 38), ...ware(ITEM_ART.jumper, -336, 344, 0.84, 36), ...new Books(508).row(-560, -470, 344, 54).row(312, 380, 344, 52).art(), ...ware(ITEM_ART.shades, 430, 344, 0.84, 22), ...ware(ITEM_ART.pack, 500, 344, 0.9, 38), ...ware(ITEM_ART.blanket, -350, 216, 0.84, 28), ...ware(ITEM_ART.hat, -470, 216, 0.8, 27), ...jar(509, -540, 216, 40, 50, [C.collar, C.cream, C.orange], DARK), ...ware(ITEM_ART.parasol, 330, 216, 0.84, 40), ...stand(420, 216, 60), ...ware(ITEM_ART.scarf, 420, 216, 0.84, 36), ...ware(ITEM_ART.ball, 520, 216, 0.84, 32),
    fill(block(-2000, 470, 2000, 492), INK, 0.07), ...cloth.art(), line(stroke([-2000, 513], [2000, 513]), INK, 1.6, { o: 0.16 }),
  ];
}

/** The counter she hides behind. Its front runs on into the page below. */
export function counter(): Art {
  const r = dice(521), F = WORLD.shop, h = new Heap(), g = new Heap(), till = new Heap(), k = new Heap();
  steps(-720, 720, 80).forEach((x) => { h.cut(mix(F.field, '#FFFFFF', 0.07), rough(r, x + 7, -400, x + 73, 30, 0.5)); h.cut(F.field, block(x + 12, -400, x + 68, 24)); g.ink(F.bar, 1.8, `${stroke([x + 12, -60], [x + 12, 24], [x + 68, 24], [x + 68, -60])}`); g.ink(F.bar, 1.3, dashes(r, 3, x + 14, x + 66, -44, 20, [14, 34], 1), 0.8); g.cut(F.bar, `M${at(x + 40, -4)}c7 0 10.6 5.6 9.4 9.8c-1.2 3.6 -5.4 2.2 -9.4 2.2c-4 0 -8.2 1.4 -9.4 -2.2c-1.2 -4.2 2.4 -9.8 9.4 -9.8Z${[[-10.4, 2], [-3.8, 6.4], [3.8, 6.4], [10.4, 2]].map(([u, v]) => `M${at(x + 40 + u - 2.8, v)}a2.8 3.7 0 1 0 5.6 0a2.8 3.7 0 1 0 -5.6 0Z`).join('')}`); });
  // An old till with round keys.
  till.cut('#8A6A2C', shape([[194, 68], [272, 68], [268, 92], [198, 92]])); till.cut(C.brass, shape([[197, 74], [269, 74], [266, 90], [200, 90]])); till.cut('#8A6A2C', `M${at(202, 90)}L${at(264, 90)}L${at(258, 124)}Q${at(233, 134)} ${at(208, 124)}Z`); till.cut(C.brass, `M${at(205, 92)}L${at(261, 92)}L${at(256, 122)}Q${at(233, 131)} ${at(210, 122)}Z`); till.cut('#8A6A2C', rough(r, 212, 126, 254, 146, 0.4)); till.cut('#FFFBEF', rough(r, 215, 129, 251, 143, 0.4)); till.ink('#C9622B', 2, `${stroke([221, 136], [229, 136])}${stroke([234, 136], [246, 136])}`);
  for (const [j, n] of [[0, 5], [1, 4], [2, 3]]) for (let i = 0; i < n; i++) { const x = 233 + (i - (n - 1) / 2) * 10.4, y = 98 + j * 9; k.ink('#8A6A2C', 7.4, stroke([x, y - 0.8], [x + 0.1, y - 0.8])); k.ink('#FFFBEF', 6, stroke([x, y], [x + 0.1, y])); } till.ink('#F0D9A0', 1.6, `${stroke([203, 86], [226, 86])}${stroke([211, 118], [209, 104])}`); till.cut(DARK, block(228, 79, 238, 82)); till.ink(DARK, 3, `${stroke([262, 104], [276, 112])}`); till.ink(C.collar, 7, stroke([277, 113], [277.1, 113]));
  return [
    fill(block(-2000, -400, 2000, 46), F.field), ...h.art(), ...g.art(), fill(block(-2000, 32, 2000, 46), F.edge), fill(block(-2000, 32, 2000, 36), F.bar), fill(block(-2000, 44, 2000, 70), '#D69A5D'), fill(block(-2000, 44, 2000, 48), '#B9793F'), fill(block(-2000, 65, 2000, 70), '#E9BE8B'), line(dashes(r, 34, -700, 700, 51, 62, [24, 66], 1.4), '#B9793F', 1.5, { o: 0.6 }), line(dashes(r, 18, -700, 700, 51, 62, [18, 46], 1.2), '#EBC390', 1.5, { o: 0.8 }),
    line(steps(-700, 700, 58).map((x) => stroke([x, 57], [x + 0.1, 57])).join(''), '#8A5026', 3, { o: 0.8 }),
    // A bell to ring, a pot of pencils, tape by the yard, and a parcel that is ready to go.
    oval(132, -70, 22, 3.6, INK, 0.16), fill(rough(r, 112, 69, 152, 75, 0.4), DARK), fill(`M${at(115, 75)}C${at(115, 95)} ${at(149, 95)} ${at(149, 75)}Z`, C.brass), fill(`M${at(136, 75)}L${at(149, 75)}C${at(149, 88)} ${at(142, 91)} ${at(134, 90)}Q${at(140, 84)} ${at(136, 75)}Z`, '#A67C30'), line(`M${at(121, 80)}Q${at(122, 87)} ${at(128, 88)}`, '#F0D9A0', 2.6), fill(block(129, 89, 135, 96), '#8A6A2C'), dot(132, -97, 3.8, C.brass),
    oval(-196, -70, 18, 3.4, INK, 0.16), line(`${stroke([-203, 92], [-208, 120])}${stroke([-189, 92], [-183, 118])}`, C.mustard, 5), line(stroke([-196, 92], [-195, 126]), C.orange, 5), line(`${stroke([-208, 120], [-209, 125])}${stroke([-195, 126], [-194.8, 131])}${stroke([-183, 118], [-181.6, 123])}`, C.cream, 4.6), line(`${stroke([-209.2, 126], [-209.4, 127])}${stroke([-194.7, 132], [-194.6, 133])}${stroke([-181.4, 124], [-181.2, 125])}`, INK, 2.6), fill(shape([[-208, 69], [-184, 69], [-181, 101], [-211, 101]]), C.slate), fill(shape([[-190, 69], [-184, 69], [-181, 101], [-188, 101]]), '#4A5358'), line(`${stroke([-209.6, 90], [-182.4, 90])}${stroke([-209.2, 85], [-182.8, 85])}`, C.cream, 2.2),
    oval(-136, -70, 22, 3.4, INK, 0.16), fill(shape([[-142, 70], [-108, 71], [-107, 77], [-140, 78]]), C.collar), dot(-138, -86, 17, C.cream), dot(-138, -86, 12.8, C.collar), dot(-138, -86, 9.6, '#A8402F'), dot(-138, -86, 4.6, C.cream), line(`M${at(-148, 92)}A12 12 0 0 1 ${at(-139, 97.4)}`, '#FFFBEF', 2),
    oval(-262, -70, 34, 3.6, INK, 0.16), fill(rough(r, -292, 69, -234, 106, 0.8), '#C99A63'), fill(rough(r, -246, 69, -234, 106, 0.8), '#B3844E'), line(`${stroke([-292, 88], [-234, 88])}${stroke([-266, 69], [-266, 106])}`, '#FFFBEF', 2.6), line(smooth([[-266, 106], [-276, 116], [-282, 108], [-266, 106], [-250, 117], [-246, 108], [-266, 106]], false), '#FFFBEF', 2.6), line(dashes(r, 4, -288, -250, 72, 102, [6, 14], 0.4), '#B3844E', 1.3),
    oval(234, -70, 46, 4, INK, 0.16), ...till.art(), ...k.art(),
  ];
}
