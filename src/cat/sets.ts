import { C, WORLD } from '../theme.ts';
import { card, dot, fill, group, line, move, oval, paw, seeded, type Art, type Node } from './draw.ts';
import { ITEM_ART } from './items.ts';
import type { SetId } from './scenes.ts';

export type Weather = 'clear' | 'rain' | 'summer' | 'winter' | 'spring';
/** What the static scenery depends on. Everything that moves is a prop. */
export type SetLook = {
  weather: Weather; night: boolean;
  /** Leaves the window and the picture out, where a page title goes. */
  plain?: boolean;
  /** Leaves the pictures out, where buttons hang on the wall. */
  bare?: boolean;
};

const box = (x0: number, y0: number, x1: number, y1: number, f: string, o?: number) => fill(`M${x0} ${-y0}L${x1} ${-y0}L${x1} ${-y1}L${x0} ${-y1}Z`, f, o);
/** Far enough to reach both edges of a tablet held sideways. */
const FAR = 2000;

/** Flecks of paper on a big surface. */
function grain(seed: number, x0: number, y0: number, x1: number, y1: number, n: number, f: string, o = 0.35): Node {
  const r = seeded(seed);
  return line(Array.from({ length: n }, () => `M${(x0 + r() * (x1 - x0)).toFixed(0)} ${(-y0 - r() * (y1 - y0)).toFixed(0)}l${(r() * 3 - 1.5).toFixed(1)} ${(1 + r() * 2).toFixed(1)}`).join(''), f, 1.3, { o });
}

const SKY: Record<Weather, string> = { clear: '#DCE6E4', rain: '#8D9BA1', summer: '#FBE2AE', winter: '#C9D6DA', spring: '#DDE9D6' };

function windowArt(x: number, y: number, w: number, h: number, look: SetLook): Art {
  const sky = look.night ? C.nightDeep : SKY[look.weather];
  const glass = `M${x} ${-y}L${x + w} ${-y}L${x + w} ${-y - h}L${x} ${-y - h}Z`;
  const view: Art = look.night
    ? [dot(x + w * 0.68, -y - h * 0.72, 11, '#F5E3BC'), dot(x + w * 0.68 + 5, -y - h * 0.72 - 3, 9.5, sky), box(x, y, x + w, y + h * 0.2, '#1F262B')]
    : look.weather === 'summer' ? [dot(x + w * 0.66, -y - h * 0.68, 19, C.mustard), oval(x + w * 0.4, -y, w * 0.7, h * 0.24, C.leafPale)]
    : look.weather === 'winter' ? [oval(x + w * 0.3, -y, w * 0.6, h * 0.3, C.white), oval(x + w, -y, w * 0.6, h * 0.22, '#E7EEF0')]
    : look.weather === 'spring' ? [oval(x + w * 0.7, -y, w * 0.8, h * 0.28, C.leafPale), line(`M${x - 4} ${-y - h * 0.9}Q${x + w * 0.4} ${-y - h * 0.86} ${x + w * 0.6} ${-y - h * 0.6}`, C.woodDark, 3), ...[0.16, 0.36, 0.52, 0.6].map((u, i) => dot(x + w * u, -y - h * (0.93 - i * 0.09), 5, i % 2 ? C.orange : C.white))]
    : [oval(x + w * 0.24, -y, w * 0.6, h * 0.26, look.weather === 'rain' ? '#76858B' : '#B7C7B4'), oval(x + w, -y, w * 0.5, h * 0.34, look.weather === 'rain' ? '#6B7A80' : '#A9BCA6')];
  return [
    box(x - 9, y - 9, x + w + 9, y + h + 9, C.paper), fill(glass, sky), group(view, undefined, { clip: glass }),
    line(`M${x + w / 2} ${-y}L${x + w / 2} ${-y - h}M${x} ${-y - h * 0.52}L${x + w} ${-y - h * 0.52}`, C.paper, 5), box(x - 16, y - 19, x + w + 16, y - 8, '#EBD3A2'),
  ];
}

const DARK_IRON = '#39434A';
/** A darker orange, for folds and edges. */
const RUST = '#DB5F14';
const SPINES = [C.orange, C.cream, C.slate, C.mustard, C.collar, C.leaf, '#8FB0B2', '#D98A55'];
/** Books standing on a board, from one side to the other, with a gap or two and one that leans. */
function spines(seed: number, x0: number, x1: number, y: number, h: number): Art {
  const r = seeded(seed), out: Art = [];
  for (let x = x0, i = seed; x < x1 - 8; i++) {
    const w = 8 + r() * 7, tall = h * (0.74 + r() * 0.26), f = SPINES[i % SPINES.length];
    if (x + w > x1) break;
    if (r() > 0.86) { x += w * 0.7; continue; }
    const mark = f === C.cream || f === C.mustard ? '#B9790A' : C.cream;
    out.push(box(x, y, x + w, y + tall, f), line(`M${(x + 2.2).toFixed(1)} ${(-y - tall * 0.78).toFixed(1)}L${(x + w - 2.2).toFixed(1)} ${(-y - tall * 0.78).toFixed(1)}`, mark, 1.5, { o: 0.75 }));
    x += w + 1.2;
  }
  return out;
}

/** What stands at the sides of her room. Only a wide screen ever shows it. */
function corners(night: boolean): Art {
  return [
    box(372, 20, 560, 344, C.woodDark), box(384, 36, 548, 332, '#5E3C1C'), ...[0, 1, 2, 3].flatMap((s) => spines(31 + s, 388, 544, 46 + s * 74, 60)), ...[0, 1, 2, 3].map((s) => box(380, 36 + s * 74, 552, 46 + s * 74, C.wood)), box(366, 340, 566, 352, C.wood),
    line('M-424 -74Q-428 -150 -456 -208M-422 -74Q-418 -170 -404 -246M-420 -74Q-408 -140 -370 -190', C.leafDark, 5),
    ...([[-466, -214, -34], [-404, -258, 6], [-360, -196, 42], [-450, -150, -58], [-388, -142, 60]] as const).map(([x, y, a]) => group([fill('M0 26C-24 6 -18 -26 0 -40C18 -26 24 6 0 26Z', C.leaf), line('M0 22L0 -28', C.leafDark, 2)], move(x, y, a))),
    fill('M-458 -82L-386 -82L-396 -10L-448 -10Z', C.orange), box(-464, 76, -380, 90, '#DB5F14'),
    night ? box(350, 20, 580, 356, '#2A3238', 0.34) : null, night ? box(-510, 8, -320, 320, '#5E6C73', 0.3) : null,
  ];
}

/** The same house at two times of day. */
const HOUSE = {
  day: { wall: C.pale, stripe: '#B0BDC0', sprig: '#A9B7BA', panel: '#CDD6D6', groove: '#BCC8CA', rail: '#E4E7E1', skirt: '#F1EBDA', floor: WORLD.cat.field, plank: '#BC885B', shine: '#DDB186', curtain: C.orange, fold: RUST },
  night: { wall: '#5E6C73', stripe: '#57656C', sprig: '#6B7A81', panel: '#6A787F', groove: '#5D6B72', rail: '#7E8B91', skirt: '#8D979A', floor: '#8C6748', plank: '#77563A', shine: '#8C6748', curtain: '#B4561F', fold: '#8F4115' },
};
const house = (look: SetLook) => HOUSE[look.night ? 'night' : 'day'];

/** Papered wall, panelling, skirting and boards, as far as any screen can see. */
function walls(look: SetLook, seed: number): Art {
  const h = house(look), stripes = Array.from({ length: Math.ceil((FAR * 2) / 84) }, (_, i) => { const x = -FAR + i * 84; return `M${x} -118L${x + 42} -118L${x + 42} -1400L${x} -1400Z`; }).join('');
  const sprigs = Array.from({ length: 60 }, (_, i) => { const x = -410 + (i % 10) * 84 + 21 + (Math.floor(i / 10) % 2) * 42, y = -156 - Math.floor(i / 10) * 74; return `M${x} ${y}C${x - 9} ${y - 7} ${x - 9} ${y - 18} ${x} ${y - 26}C${x + 9} ${y - 18} ${x + 9} ${y - 7} ${x} ${y}ZM${x - 3} ${y + 2}C${x - 15} ${y + 2} ${x - 19} ${y - 6} ${x - 20} ${y - 13}C${x - 11} ${y - 13} ${x - 4} ${y - 8} ${x - 3} ${y + 2}ZM${x + 3} ${y + 2}C${x + 15} ${y + 2} ${x + 19} ${y - 6} ${x + 20} ${y - 13}C${x + 11} ${y - 13} ${x + 4} ${y - 8} ${x + 3} ${y + 2}Z`; }).join('');
  return [
    box(-FAR, 30, FAR, 1400, h.wall), fill(stripes, h.stripe, 0.62), fill(sprigs, h.sprig, 0.6), grain(seed, -320, 130, 320, 560, 70, h.rail, 0.4),
    box(-FAR, 30, FAR, 112, h.panel), line(Array.from({ length: 96 }, (_, i) => `M${-FAR + 20 + i * 42} -38L${-FAR + 20 + i * 42} -106`).join(''), h.groove, 2.4), box(-FAR, 110, FAR, 119, h.rail), box(-FAR, 108, FAR, 110.5, h.groove),
    box(-FAR, 22, FAR, 36, h.skirt), box(-FAR, -400, FAR, 22, h.floor),
    line(`M${-FAR} 6L${FAR} 6M${-FAR} 44L${FAR} 44M${-FAR} 92L${FAR} 92M-120 -22L-120 6M150 6L150 44M-210 44L-210 92M40 44L40 92M420 -22L420 6M-470 6L-470 44M560 44L560 92M280 -22L280 6M-20 6L-20 44M210 44L210 92`, h.plank, 1.9),
  ];
}

/** Cloth at both sides of a window, on a wooden rod. */
function curtains(x: number, y: number, w: number, h: number, look: SetLook): Art {
  const { curtain, fold } = house(look), top = -y - h - 16, low = -y + 24, side = (s: 1 | -1) => {
    const e = s < 0 ? x - 14 : x + w + 14, k = (v: number) => (e + v * s).toFixed(1);
    return [fill(`M${k(14)} ${top}L${k(-20)} ${top}Q${k(-16)} ${(top + low) / 2 - 20} ${k(-2)} ${(top + low) / 2 + 24}Q${k(-10)} ${low - 20} ${k(-8)} ${low}L${k(15)} ${low}Q${k(20)} ${(top + low) / 2} ${k(14)} ${top}Z`, curtain), line(`M${k(5)} ${top + 4}Q${k(3)} ${(top + low) / 2 - 8} ${k(7)} ${(top + low) / 2 + 20}M${k(-7)} ${top + 4}Q${k(-6)} ${(top + low) / 2 - 20} ${k(2)} ${(top + low) / 2 + 14}M${k(6)} ${(top + low) / 2 + 36}L${k(7)} ${low - 4}`, fold, 2), line(`M${k(-3)} ${(top + low) / 2 + 24}L${k(17)} ${(top + low) / 2 + 21}`, C.cream, 4)];
  };
  return [...side(-1), ...side(1), line(`M${x - 34} ${top - 3}L${x + w + 34} ${top - 3}`, C.woodDark, 5), dot(x - 36, top - 3, 5, C.brass), dot(x + w + 36, top - 3, 5, C.brass)];
}

/** A chair to read in. */
const armchair = (x: number, night: boolean): Art => {
  const [cloth, deep, seat] = night ? ['#8C4A22', '#6F3715', '#A4602F'] : ['#E0703A', '#C55A26', '#EE8A55'];
  return [
    oval(0, -4, 74, 7, C.ink, 0.12), line('M-44 -24L-50 -2M46 -24L52 -2', C.woodDark, 6.5),
    fill('M-46 -40C-54 -96 -44 -132 0 -134C44 -132 54 -96 46 -40Z', cloth), line('M-16 -62Q-20 -98 -12 -124M16 -62Q20 -98 12 -124', deep, 2.4), dot(-15, -92, 2.6, deep), dot(15, -92, 2.6, deep),
    fill('M-44 -58Q0 -68 44 -58L46 -22L-46 -22Z', seat), fill('M-62 -24C-68 -60 -62 -74 -50 -74C-38 -74 -36 -60 -38 -22Z', cloth), fill('M62 -24C68 -60 62 -74 50 -74C38 -74 36 -60 38 -22Z', cloth), box(-60, 16, 60, 26, deep),
    group([fill('M-17 -19Q-22 0 -17 19Q0 15 17 19Q22 0 17 -19Q0 -15 -17 -19Z', night ? '#B07A18' : C.mustard), paw(0, 0, 0.8, night ? '#8C5F10' : '#CC8A10')], move(-10, -78, -12)),
  ].map((n) => (n ? group([n], move(x, 0)) : n));
};

/** A low wooden shelf: books, wool in a basket, and a lamp. */
function lowShelf(x: number, night: boolean): Art {
  const wood = night ? '#7C5632' : '#B98049', dark = night ? '#573A1F' : C.woodDark, back = night ? '#452D18' : '#8A5C31';
  return [
    line(`M${x + 14} -22L${x + 10} -2M${x + 176} -22L${x + 180} -2`, dark, 6), box(x, 18, x + 190, 102, back), ...spines(7, x + 8, x + 92, 26, 54), ...spines(12, x + 150, x + 184, 26, 46),
    // A basket of wool.
    group([dot(-9, -24, 12, night ? '#B4561F' : C.orange), dot(9, -26, 13, night ? '#8B7A52' : C.cream), line('M-17 -28Q-8 -20 1 -28M0 -31Q9 -22 20 -30M-15 -20Q-8 -14 -1 -19', night ? '#8F4115' : RUST, 1.5), fill('M-25 -22L25 -22L20 0L-20 0Z', night ? '#9C7636' : '#D9A85A'), line('M-23 -15L23 -15M-22 -8L22 -8', night ? '#7E5C26' : '#B98539', 1.8)], move(x + 122, -26)),
    box(x - 4, 96, x + 194, 106, wood), box(x - 4, 14, x + 194, 25, wood), box(x, 18, x + 7, 100, wood), box(x + 183, 18, x + 190, 100, wood), box(x + 94, 24, x + 98, 97, wood),
    // The lamp.
    night ? group([dot(0, 0, 78, '#F7C254', 0.14), dot(0, 0, 54, '#F7C254', 0.2)], move(x + 30, -166)) : null,
    group([box(-3, 6, 3, 46, C.brass), fill('M-17 0Q-15 -9 0 -9Q15 -9 17 0Z', C.brass), fill('M-15 -74L15 -74L27 -38Q0 -31 -27 -38Z', night ? C.amber[2] : C.mustard), fill('M-15 -74L15 -74L17.6 -66L-17.6 -66Z', night ? C.amber[1] : '#CC8A10')], move(x + 30, -106)),
    // A cup and two books that are still being read.
    group([card(-26, -11, 26, 0, 2, night ? '#6C2219' : C.collar), box(-22, 2.5, 26, 8.5, C.white), card(-21, -21, 23, -11, 2, night ? '#465056' : C.slate), box(-17, 13, 23, 18.5, C.white), fill('M-9 -42L11 -42L8 -21L-6 -21Z', C.white), line('M10 -37Q20 -36 17 -29Q15 -25 8 -26', C.white, 3.4), line('M-8 -35L10 -35', C.orange, 3)], move(x + 92, -106)),
    // A small plant with round leaves.
    group([line('M0 -22Q-3 -40 -13 -48M0 -22Q2 -44 6 -56M1 -22Q9 -36 18 -40', C.leafDark, 3), oval(-16, -52, 10, 8, night ? C.leafDark : C.leaf), oval(7, -62, 9, 11, night ? C.leafDark : C.leaf), oval(22, -44, 10, 8, night ? '#4A6537' : C.leafDark), fill('M-15 -24L15 -24L11 0L-11 0Z', night ? '#B9B5A6' : C.white), line('M-13 -16L13 -16', C.orange, 3)], move(x + 158, -106)),
  ];
}

/** Pictures on the wall, in frames that don't match. */
const pictures = (x: number, night: boolean): Art => [
  group([card(-37, -46, 37, 46, 2, C.woodDark), box(-31, -40, 31, 40, night ? '#A99A78' : C.cream), dot(8, -14, 13, night ? '#B4561F' : C.orange), fill('M-31 40L-31 14Q-16 -6 0 10Q14 -8 31 8L31 40Z', night ? '#465056' : C.slate), fill('M-31 40L-31 27Q-10 12 31 30L31 40Z', night ? C.leafDark : C.leaf)], move(x, -262, -1.4)),
  group([dot(0, 0, 25, C.brass), dot(0, 0, 20.5, night ? '#59676E' : '#DCE6E4'), fill('M-13 1Q-3 -10 9 -1L16 -7L15 7L9 2Q-3 11 -13 1Z', night ? '#B4561F' : C.orange), dot(-7, -0.5, 1.6, C.ink)], move(x + 76, -300)),
  group([card(-20, -25, 20, 25, 2, night ? '#B9B5A6' : C.white), box(-15, -20, 15, 20, night ? '#B07A18' : C.mustard), fill('M-7 14L-7.5 -1L-6 -12L-2.6 -7L2.6 -7L6 -12L7.5 -1L7 14Z', C.ink), dot(-2.6, -2.6, 1, C.amber[1]), dot(2.6, -2.6, 1, C.amber[1])], move(x + 74, -236, 2)),
];

/** Small books hung over a string, the way other rooms have flags. */
function garland(y: number, sag: number, night: boolean): Art {
  const at = (x: number): [number, number] => [x, -y + sag * (1 - (x / 330) ** 2)], tone = night ? ['#8F4115', '#8B7A52', '#465056', '#8C5F10', C.leafDark] : [C.orange, C.cream, C.slate, C.mustard, C.leaf];
  return [
    line(`M-330 ${-y}Q0 ${-y + sag * 2} 330 ${-y}`, night ? '#3C474D' : '#8A989D', 2),
    ...Array.from({ length: 11 }, (_, i) => { const x = -290 + i * 58, [, h] = at(x), t = tone[i % 5]; return group([fill('M0 -2L13 1L11 22L0 18L-11 22L-13 1Z', t), fill('M0 -2L13 1L11 22L0 18Z', C.ink, 0.1), line('M0 -2L0 18', night ? '#3C474D' : '#FFFEF8', 1.4, { o: 0.8 })], move(x, h, x / 26)); }),
  ];
}

/** The round woven rug, mustard and slate. */
function rug(night: boolean): Art {
  const [a, b, c] = night ? ['#434E54', '#9A6C14', '#A68F66'] : [C.slate, C.mustard, C.cream];
  const ring = (rx: number, ry: number, f: string) => oval(14, 12, rx, ry, f);
  return [
    line(Array.from({ length: 56 }, (_, i) => { const q = (i / 56) * Math.PI * 2; return `M${(14 + Math.cos(q) * 210).toFixed(1)} ${(12 + Math.sin(q) * 27).toFixed(1)}l${(Math.cos(q) * 9).toFixed(1)} ${(Math.sin(q) * 2.4).toFixed(1)}`; }).join(''), c, 2.2),
    ring(212, 28, a), ring(197, 25.4, b), ring(180, 23, a), ring(168, 21.2, c), ring(136, 17, b), ring(104, 12.8, a), ring(88, 10.6, c),
  ];
}

/** Daylight from the window, lying on the boards. */
const daylight = (x: number, w: number, look: SetLook): Art => (look.night || look.weather === 'rain' ? [] : [fill(`M${x} -22L${x + w * 0.46} -22L${x + w * 0.46 + 62} 62L${x + 54} 62ZM${x + w * 0.54} -22L${x + w} -22L${x + w + 72} 62L${x + w * 0.54 + 64} 62Z`, house(look).shine)]);

function room(look: SetLook): Art {
  return [
    ...walls(look, 1),
    ...(look.plain ? [] : [...windowArt(-246, 148, 108, 150, look), ...curtains(-246, 148, 108, 150, look), ...daylight(-216, 108, look), ...(look.bare ? [] : pictures(178, look.night)), ...garland(470, 38, look.night), ...armchair(-212, look.night), ...lowShelf(132, look.night), group(corners(look.night))]),
    ...rug(look.night),
  ];
}

function doorway(look: SetLook): Art {
  const h = house(look);
  return [
    ...walls(look, 2), ...windowArt(-236, 158, 84, 120, look), ...curtains(-236, 158, 84, 120, look), ...daylight(-210, 84, look), ...garland(470, 38, look.night),
    // A mat, and a hook for her coat.
    group([card(-34, -6, 34, 6, 3, C.wood), line('M-20 0L-20 14M0 0L0 14M20 0L20 14', C.brass, 4)], move(-72, -214)),
    box(30, 22, 154, 296, h.skirt), box(22, 292, 162, 304, h.skirt), box(44, 2, 140, 12, '#8A5C31'), line('M52 -7L132 -7', '#B98049', 3),
  ];
}

/** Sky, far hills, near hills, grass, and the grass's own shade. */
const GROUND: Record<Weather, [sky: string, far: string, near: string, grass: string, blade: string]> = {
  clear: ['#CFE0E0', '#A9C3B0', '#93B07F', '#A3BC7E', '#86A363'], rain: ['#8798A0', '#77898C', '#6E8272', '#7F9470', '#6A7F5C'], summer: ['#FBE3AE', '#D9CF8E', '#B9BF76', '#C6CA80', '#A5AD5F'],
  winter: ['#B5C6CD', '#CBD8DC', '#DEE7E9', '#F4F7F6', '#D5E0E3'], spring: ['#D6E7E0', '#B3CDB0', '#A4C089', '#B0CA86', '#8FB066'],
};

/** A round paper tree. */
const tree = (x: number, y: number, s: number, leaf: string, shade: string, bare: boolean): Node => group([
  line('M0 2L0 -52M0 -30L-15 -48M0 -24L14 -44', C.woodDark, 6),
  ...(bare ? [line('M-15 -48L-24 -66M-15 -48L-9 -70M14 -44L24 -64M0 -52L3 -78', C.woodDark, 3.6), oval(-9, -72, 9, 3.4, C.white), oval(23, -66, 8, 3.2, C.white)] : [dot(0, -84, 40, leaf), dot(-17, -66, 25, leaf), dot(19, -68, 24, leaf), fill('M8 -122C34 -116 46 -88 38 -66C52 -52 36 -40 20 -44C36 -66 32 -98 8 -122Z', shade)]),
], move(x, -y, 0, s));
const puff = (x: number, y: number, s: number, f = C.white as string): Node => group([oval(0, 0, 44, 12, f), oval(-14, -9, 20, 13, f), oval(12, -12, 24, 16, f)], move(x, -y, 0, s));

function yard(look: SetLook): Art {
  const w = look.weather, [sky, far, near, grass, blade] = GROUND[w], wet = w === 'rain', cold = w === 'winter', wall = wet ? '#D3BD92' : '#F4DDAE', brick = wet ? '#BFA578' : '#E3C48B', post = cold ? '#F0F4F4' : wet ? '#D5D2C4' : C.paper;
  const tuft = (x: number, y: number, s: number) => `M${x} ${-y}l${-4 * s} ${-9 * s}M${x} ${-y}l0 ${-12 * s}M${x} ${-y}l${4 * s} ${-9 * s}`;
  return [
    box(-FAR, -40, FAR, 1400, sky),
    w === 'summer' ? group([dot(0, 0, 84, '#F9D27A', 0.5), dot(0, 0, 60, C.mustard)], move(-132, -410)) : null,
    w === 'clear' || w === 'spring' ? group([puff(-176, 430, 1.1), puff(40, 486, 0.8), puff(-420, 470, 1), line('M-60 -396q7 -8 14 0q7 -8 14 0M-28 -420q6 -7 12 0q6 -7 12 0', C.slate, 2.6)]) : null,
    wet ? group([puff(-190, 452, 1.5, '#74868D'), puff(-20, 486, 1.3, '#7B8C93'), puff(-430, 470, 1.6, '#74868D')]) : null, cold ? group([puff(-150, 450, 1.2, '#D5E0E3'), puff(60, 480, 1, '#D5E0E3')]) : null,
    fill(`M${-FAR} -120Q-1500 -230 -1040 -150T-420 -170Q-260 -236 -90 -168T300 -150L${FAR} -160L${FAR} 0L${-FAR} 0Z`, far), fill(`M${-FAR} -70Q-1300 -150 -900 -92T-330 -96Q-190 -140 -40 -92T300 -76L${FAR} -76L${FAR} 0L${-FAR} 0Z`, near),
    tree(-96, 92, 0.92, cold ? '' : w === 'spring' ? '#F2B79B' : near, w === 'spring' ? '#E59C7C' : blade, cold), tree(-392, 96, 1.2, cold ? '' : blade, near, cold), tree(-560, 90, 0.9, cold ? '' : near, blade, cold), tree(62, 88, 0.66, cold ? '' : blade, near, cold),
    line('M-1180 -60L150 -60M-1180 -94L150 -94', post, 6), fill(Array.from({ length: 30 }, (_, i) => { const x = 100 - i * 44; return `M${x} -32L${x} -112L${x + 7} -122L${x + 14} -112L${x + 14} -32Z`; }).join(''), post),
    // The house, its eaves and the lit door.
    box(152, 24, FAR, 470, wall), fill(Array.from({ length: 13 }, (_, i) => { const r = seeded(i + 20), x = 166 + (r() > 0.5 ? 138 : 0) + r() * 60 - (i % 2) * 6, y = 52 + i * 30; return `M${x.toFixed(0)} ${-y}l20 0l0 -9l-20 0ZM${(x + 24).toFixed(0)} ${-y - 13}l17 0l0 -9l-17 0Z`; }).join(''), brick),
    box(146, 24, 158, 470, brick), fill(`M112 -446L${FAR} -446L${FAR} -476L128 -476Z`, wet ? '#A4501F' : '#C9622B'), fill(`M128 -476L${FAR} -476L${FAR} -1400L560 -1400Z`, wet ? '#B95A24' : C.orange), line(Array.from({ length: 7 }, (_, i) => `M${140 + i * 16} ${-500 - i * 34}L${FAR} ${-500 - i * 34}`).join(''), wet ? '#A4501F' : RUST, 3), cold ? fill('M120 -470L560 -470L560 -494Q480 -486 400 -496T240 -490Q180 -500 130 -484Z', C.white) : null,
    box(178, 24, 290, 262, C.woodDark), fill('M186 -24L186 -206Q186 -254 234 -254Q282 -254 282 -206L282 -24Z', RUST), fill('M193 -24L193 -204Q193 -247 234 -247Q275 -247 275 -204L275 -24Z', C.orange),
    fill('M206 -152L206 -200Q206 -234 234 -234Q262 -234 262 -200L262 -152Z', C.amber[1]), fill('M212 -157L212 -199Q212 -228 234 -228Q256 -228 256 -199L256 -157Z', C.amber[2]), line('M234 -230L234 -155M209 -192L259 -192', RUST, 4), line('M206 -104L262 -104M206 -64L262 -64', RUST, 3), dot(266, -116, 4.6, C.amber[1]),
    // A lamp by the door, a number, and the step.
    group([line('M0 0L0 -12L12 -12', DARK_IRON, 3.4), wet || look.night ? dot(0, 12, 30, C.amber[1], 0.28) : null, fill('M-8 2L8 2L6 24L-6 24Z', C.amber[2]), fill('M-10 2L10 2L5 -5L-5 -5Z', DARK_IRON), box(-7, -28, 7, -24, DARK_IRON)], move(304, -226)),
    card(166, -30, 302, -16, 3, '#CFC9B8'), card(156, -18, 312, -2, 3, '#BDB6A3'),
    box(-FAR, -400, FAR, 20, grass), fill('M172 -4L300 -4Q292 20 246 44T150 96L-60 96Q60 52 120 30T172 -4Z', cold ? '#E1E9EA' : wet ? '#A09A80' : '#E4D3A4'), line([tuft(-252, -24, 1), tuft(-40, -44, 1.1), tuft(-130, -70, 1), tuft(60, -12, 0.9), tuft(-210, -62, 0.9), tuft(258, -58, 1), tuft(118, -76, 1.1), tuft(-76, 4, 0.8)].join(''), blade, 2.8),
    // Pots at the door, then one big leaf, in case of rain.
    group([fill('M-15 -22L15 -22L11 0L-11 0Z', '#C9622B'), card(-17, -28, 17, -20, 2, RUST), ...(cold ? [line('M0 -28L0 -58M0 -44L-8 -54M0 -40L9 -52', C.woodDark, 2.6)] : [line('M0 -28L-9 -52M0 -28L0 -60M0 -28L10 -50', C.leafDark, 2.6), dot(-10, -56, 6.5, w === 'spring' ? C.orange : C.cream), dot(0, -64, 7, w === 'spring' ? C.white : C.orange), dot(11, -54, 6.5, C.amber[1])])], move(148, -2)),
    line('M-196 6Q-206 -120 -170 -196', C.leafDark, 7), fill('M-172 -196C-150 -236 -70 -236 -42 -176C-86 -190 -130 -186 -172 -196Z', C.leaf), line('M-168 -198Q-110 -216 -52 -182', C.leafDark, 2.6),
    fill('M-190 -96C-222 -128 -252 -116 -262 -84C-236 -94 -212 -92 -190 -96Z', C.leaf), cold ? fill('M-166 -202C-146 -234 -74 -234 -50 -186C-90 -212 -130 -210 -166 -202Z', C.white) : null,
  ];
}

function canal(): Art {
  const r = seeded(12);
  const bricks = Array.from({ length: 46 }, () => {
    const a = -0.1 + r() * 3.3, d = 262 + r() * 210, x = 130 - Math.cos(a) * d, y = Math.sin(a) * d * 1.02;
    return y > 40 && x < 620 ? `M${x.toFixed(0)} ${(-y).toFixed(0)}l${16 + r() * 12} 0` : '';
  }).join('');
  return [
    box(-1200, 60, 1200, 2400, '#8C9BA0'), oval(-380, -640, 420, 60, '#9AA8AC'), oval(-120, -820, 320, 46, '#99A7AB'), oval(-640, -420, 300, 42, '#97A5A9'),
    // Far houses, one with a light.
    fill('M-1200 -60L-1200 -230L-760 -230L-760 -300L-690 -350L-620 -300L-620 -220L-540 -220L-540 -290L-440 -290L-440 -210L-330 -210L-330 -60Z', '#73838A'), box(-500, 226, -480, 254, C.amber[1]), box(-676, 250, -660, 274, '#8C9BA0'),
    // The bridge.
    fill('M-330 60L-330 -380Q-250 -470 130 -500L1200 -520L1200 60L390 60L390 -30C390 -190 300 -292 130 -292C-40 -292 -130 -190 -130 -30L-130 60Z', '#56646B'),
    fill('M-130 -30C-130 -190 -40 -292 130 -292C300 -292 390 -190 390 -30L362 -30C362 -172 282 -264 130 -264C-22 -264 -102 -172 -102 -30Z', '#6A7980'),
    line(bricks, '#667479', 7), line('M-330 -380Q-250 -470 130 -500L1200 -520', '#73838A', 16),
    // Mist under the arch, so a black cat reads.
    oval(130, -120, 226, 132, '#AEBBBE', 0.9), oval(130, -86, 196, 84, '#C3CDCE', 0.9),
    box(-1200, -900, 1200, 62, '#4A5A62'), oval(-420, -40, 220, 7, '#62737B'), oval(-180, -22, 150, 5, '#62737B'), oval(-700, -18, 200, 6, '#62737B'), oval(60, -46, 130, 4, '#62737B'), box(-506, 40, -478, 46, C.amber[1], 0.8),
    // The ledge she sits on.
    fill('M-300 -22L1200 -26L1200 900L-620 900Z', '#A1AEB1'), fill('M-300 -22L1200 -26L1200 -14L-304 -9Z', '#BAC5C7'), line('M-150 -10L-176 70M60 -12L66 70M270 -14L306 70M-360 70L1200 70M-60 70L-84 190M210 70L232 190', '#87959A', 3.4),
    grain(4, -260, -200, 340, 16, 70, '#BAC5C7', 0.7), oval(-30, 34, 92, 8, '#B2BDC0'), oval(190, 50, 70, 6, '#B2BDC0'),
  ];
}

/** Her shop: low wooden shelves with a hat, a ribbon, a scarf, a parasol and a toy mouse. */
function shop(): Art {
  const h = HOUSE.day, stripes = Array.from({ length: Math.ceil((FAR * 2) / 84) }, (_, i) => { const x = -FAR + i * 84; return `M${x} -66L${x + 42} -66L${x + 42} -1400L${x} -1400Z`; }).join('');
  const board = (y: number): Art => [box(-FAR, y - 22, FAR, y - 13, '#9FADB0', 0.5), box(-FAR, y - 13, FAR, y, '#B98049'), box(-FAR, y - 16, FAR, y - 11, C.woodDark), ...[-236, -84, 84, 236].map((x) => fill(`M${x - 4} ${-y + 14}L${x + 4} ${-y + 14}L${x + 4} ${-y + 34}Q${x - 2} ${-y + 30} ${x - 4} ${-y + 14}Z`, C.woodDark))];
  const on = (art: Art, x: number, y: number, s: number, low = 42): Node => group(art, move(x, -y - low * s, 0, s));
  const strip = (i: number) => { const x = -FAR + i * 46; return `M${x} -560L${x + 46} -560L${x + 46} -492A23 20 0 0 1 ${x} -492Z`; }, half = (k: number) => Array.from({ length: Math.ceil(FAR / 46) }, (_, i) => strip(i * 2 + k)).join('');
  return [
    box(-FAR, -400, FAR, 1400, h.wall), fill(stripes, h.stripe, 0.62), ...board(344), ...board(216),
    on(ITEM_ART.hat, -186, 344, 1.02, 27), on(ITEM_ART.parasol, 178, 344, 1.12, 40), ...spines(5, 96, 140, 344, 52), group([fill('M-15 -38L15 -38L19 0L-19 0Z', '#8FB0B2'), card(-16, -46, 16, -37, 3, C.slate), dot(-5, -12, 5, C.orange), dot(7, -10, 5, C.mustard), dot(-1, -22, 5, C.cream), dot(9, -23, 4.6, C.collar)], move(-104, -344)), on(ITEM_ART.bobble, 248, 344, 0.72, 32),
    on(ITEM_ART.scarf, -190, 216, 0.94, 30), on(ITEM_ART.ribbon, -112, 216, 0.72, 34), on(ITEM_ART.mouse, 126, 216, 0.84, 26), on(ITEM_ART.ball, 206, 216, 0.72, 32), ...spines(9, 236, 286, 216, 50), on(ITEM_ART.cushion, -262, 216, 0.66, 24),
    fill(half(0), C.orange), fill(half(1), C.cream), box(-FAR, 556, FAR, 1400, C.collar), line(`M${-FAR} -498L${FAR} -498`, C.ink, 5, { o: 0.07 }),
  ];
}
/** The counter she hides behind. */
const shopFront = (): Art => [
  box(-FAR, -400, FAR, 52, WORLD.shop.field), ...Array.from({ length: 11 }, (_, i) => paw(-400 + i * 80, 8, 1.2, WORLD.shop.bar, (i % 2 ? 12 : -12))),
  box(-FAR, 42, FAR, 52, WORLD.shop.edge), box(-FAR, 50, FAR, 68, '#D69A5D'), box(-FAR, 64, FAR, 68, '#E5B37C'),
  // A bell to ring, a jar of pencils, and ribbon by the yard.
  group([oval(0, -2, 21, 4.4, '#8A5026', 0.35), card(-20, -6, 20, 0, 2, C.woodDark), fill('M-16 -6C-16 -25 16 -25 16 -6Z', C.brass), line('M-9 -12Q-8 -18 -3 -19', '#E6C987', 3), card(-3, -29, 3, -21, 2, '#9C7630')], move(132, -68)),
  group([line('M-7 -24L-12 -52M0 -24L1 -58M7 -24L13 -50', C.mustard, 5), line('M-12 -52L-13 -57M1 -58L1.2 -63M13 -50L14.4 -55', C.orange, 5), fill('M-14 -32L14 -32L12 0L-12 0Z', C.slate), line('M-13 -21L13 -21', C.cream, 3)], move(-196, -68)),
  group([dot(0, -17, 17, C.cream), dot(0, -17, 12.6, C.collar), dot(0, -17, 4.6, C.cream), fill('M-3 -6L30 -1L30 5L-6 0Z', C.collar)], move(-138, -68)),
];

function flowers(seed: number, n: number, x0: number, step: number, y: number): Art {
  const r = seeded(seed);
  return Array.from({ length: n }, (_, i) => {
    const x = x0 + i * step + r() * step * 0.5, h = 15 + r() * 17, f = [C.orange, C.white, '#F7C254'][i % 3];
    return group([
      line(`M0 2Q${r() * 6 - 3} ${-h / 2} 0 ${-h}`, C.leafDark, 2.4),
      ...[0, 72, 144, 216, 288].map((a) => dot(Math.sin(a / 57.3) * 5, -h - Math.cos(a / 57.3) * 5, 4.2, f)), dot(0, -h, 2.8, '#8A5A08'),
    ], move(x, y + r() * 8));
  });
}

/** A clean, quiet, half-empty room. The light is kind, but it isn't home. */
const shelter = (): Art => [
  box(-FAR, 30, FAR, 1400, '#9FB0B7'), line(Array.from({ length: 9 }, (_, i) => `M${-FAR} ${-120 - i * 62}L${FAR} ${-120 - i * 62}`).join('') + Array.from({ length: 56 }, (_, i) => { const row = i % 8, x = -330 + Math.floor(i / 8) * 104 + (row % 2) * 52; return `M${x} ${-120 - row * 62}L${x} ${-182 - row * 62}`; }).join(''), '#93A5AC', 2), box(-FAR, 30, FAR, 120, '#8799A1'), box(-FAR, 118, FAR, 124, '#B3C1C6'),
  box(-FAR, 22, FAR, 34, '#C7D0D2'), box(-FAR, -400, FAR, 22, '#7C8F98'), line(`M${-FAR} 46L${FAR} 46M${-FAR} 96L${FAR} 96M-180 -22L-180 46M60 -22L60 46M-40 46L-40 96M200 46L200 96`, '#70838C', 2),
  // One high window, and the light it lets in.
  fill('M-214 -452L-112 -452L-20 -22L-176 -22Z', '#C2CED1', 0.42), fill('M-176 -22L-20 -22L24 60L-190 60Z', '#94A6AD', 0.8), card(-222, -458, -104, -368, 3, '#DCE3E2'), box(-213, 377, -113, 449, '#E9EFEA'), oval(-176, -402, 20, 7, '#F8FAF6'), oval(-166, -407, 13, 6, '#F8FAF6'), line('M-213 -413L-113 -413', '#DCE3E2', 5), card(-230, -372, -96, -362, 2, '#CBD4D5'),
];

/**
 * The lower third behind a page of reading: her corner of the room in pale slate, at a fraction of its strength, so the words
 * above stay clear. The top edge is torn paper.
 */
function page(look: SetLook): Art {
  const [band, far, floor, board, mark] = look.night ? ['#C3CDCF', '#B7C3C6', '#AAB8BB', '#A0AFB3', '#B3BFC2'] : ['#D6DEDD', '#CAD4D4', '#BFCBCC', '#B4C1C3', '#CBD4D4'];
  const r = seeded(77), edge = Array.from({ length: 101 }, (_, i) => `L${-FAR + i * 40} ${(-164 - Math.sin(i * 0.9) * 5 - r() * 5).toFixed(1)}`).join('');
  return [
    fill(`M${-FAR} 400${edge}L${FAR} 400Z`, band),
    // Faded furniture: a plant, a pile of books, and the rug.
    line('M-238 -58Q-242 -96 -256 -124M-237 -58Q-234 -104 -226 -142M-236 -58Q-228 -86 -208 -104', far, 4.4), ...([[-260, -130, -30], [-226, -150, 6], [-202, -110, 44], [-252, -98, -52]] as const).map(([x, y, a]) => group([fill('M0 15C-14 4 -11 -15 0 -24C11 -15 14 4 0 15Z', far)], move(x, y, a))), fill('M-258 -62L-216 -62L-222 -20L-252 -20Z', floor), box(-262, 58, -212, 67, far),
    group([card(-34, -12, 34, 0, 2, far), card(-29, -23, 31, -12, 2, floor), card(-33, -35, 25, -23, 2, far)], move(-150, -22)),
    box(-FAR, -400, FAR, 22, floor), box(-FAR, 19, FAR, 24, mark), line(`M${-FAR} 46L${FAR} 46M-120 -22L-120 46M150 46L150 140M-210 46L-210 140M70 -22L70 46`, board, 1.8),
    oval(0, 14, 196, 24, board), oval(0, 14, 180, 21, mark), oval(0, 14, 150, 17, board), oval(0, 14, 134, 14.6, band),
  ];
}

/** Rows of books as a few big shapes, one for each colour, so a whole wall of them is quick to draw. */
function stacks(seed: number, rows: [x0: number, x1: number, y: number, h: number][], tones: string[], mark: string): Art {
  const r = seeded(seed), by = tones.map(() => ''), marks: string[] = [];
  let last = -1;
  for (const [x0, x1, y, h] of rows) for (let x = x0; x < x1 - 9;) {
    if (r() > 0.9) { x += 9 + r() * 10; continue; }
    const w = Math.min(x1 - x, 9 + r() * 8), tall = h * (0.66 + r() * 0.34);
    let t = Math.floor(r() * tones.length);
    if (t === last) t = (t + 1) % tones.length;
    last = t;
    const X = x.toFixed(1), E = (x + w).toFixed(1), T = (-y - tall).toFixed(1);
    by[t] += `M${X} ${-y}L${E} ${-y}L${E} ${T}L${X} ${T}Z`;
    if (w > 11) marks.push(`M${(x + 2.6).toFixed(1)} ${(-y - tall * 0.8).toFixed(1)}L${(x + w - 2.6).toFixed(1)} ${(-y - tall * 0.8).toFixed(1)}`);
    x += w + 1;
  }
  return [...by.map((d, i) => (d ? fill(d, tones[i]) : null)), line(marks.join(''), mark, 1.6, { o: 0.7 })];
}

/** Her library: books up to the ceiling, and a round window to sit in front of. Its floor runs on into the page below. */
function library(look: SetLook): Art {
  const night = look.night, w = WORLD.inventory;
  const [wood, lit, back, dark] = night ? ['#8A5C31', '#9C6C3D', '#4A2F18', '#5E3E20'] : ['#B9793A', '#CF8F4C', '#7A4A20', '#95602C'];
  const tones = night ? ['#A84A18', '#B09A72', '#47525A', '#A9761A', '#6C2219', '#5B7344', '#66828A', '#8F5A35'] : [C.orange, C.cream, C.slate, C.mustard, C.collar, C.leaf, '#8FB0B2', '#DE9157'];
  const sky = night ? '#5A6970' : GROUND[look.weather][0], rows: [number, number, number, number][] = [];
  for (let y = 62; y < 700; y += 82) { rows.push([-560, -272, y, 60], [-262, -132, y, 60], [132, 262, y, 60], [272, 560, y, 60]); if (y > 300) rows.push([-122, 122, y, 60]); }
  const boards = rows.map(([x0, x1, y]) => `M${x0 - 5} ${-y}L${x1 + 5} ${-y}L${x1 + 5} ${-y + 9}L${x0 - 5} ${-y + 9}Z`).join('');
  return [
    box(-FAR, 20, FAR, 1400, back), ...stacks(23, rows, tones, night ? '#D9C79C' : C.white), fill(boards, wood), line(rows.map(([x0, x1, y]) => `M${x0 - 5} ${-y}L${x1 + 5} ${-y}`).join(''), lit, 2.4),
    ...[-272, 262, -566, 560].map((x) => box(x, 20, x + 10, 1400, wood)), box(-132, 20, -122, 314, wood), box(122, 20, 132, 314, wood),
    // Things that live between the books.
    group([fill('M-17 -24L17 -24L13 0L-13 0Z', night ? '#B9B5A6' : C.white), line('M0 -24Q-4 -40 -15 -46M0 -24Q3 -44 0 -54M0 -24Q8 -38 17 -42', C.leafDark, 3), oval(-18, -48, 10, 7, C.leaf), oval(0, -56, 8, 10, C.leaf), oval(20, -44, 10, 7, C.leafDark)], move(-196, -226)),
    group([line('M-12 0L12 0M0 0L0 -8', C.brass, 5), dot(0, -28, 20, night ? '#66828A' : '#8FB0B2'), fill('M-14 -38Q-4 -48 4 -42Q6 -34 -4 -30Q-8 -22 -14 -24Q-20 -30 -14 -38Z', C.leaf), fill('M4 -24Q14 -32 19 -22Q15 -11 7 -11Q0 -16 4 -24Z', C.leaf)], move(196, -308)),
    // The window.
    dot(0, -176, 118, wood), dot(0, -176, 108, lit), dot(0, -176, 98, sky),
    group([
      night ? group([dot(40, -226, 18, '#F5E3BC'), dot(47, -231, 15, sky), ...[[-44, -232], [-16, -250], [64, -180], [-66, -196], [12, -214]].map(([x, y]) => dot(x, y, 1.8, '#F5E3BC'))]) : look.weather === 'rain' ? group([puff(-34, 226, 0.9, '#74868D'), puff(50, 244, 0.7, '#7B8C93')]) : look.weather === 'summer' ? dot(-38, -224, 22, C.mustard) : group([puff(-36, 226, 0.7), puff(54, 206, 0.5)]),
      fill('M-110 -128Q-66 -168 -20 -142T72 -150T112 -138L112 -60L-112 -60Z', night ? '#4C5A61' : GROUND[look.weather][1]), fill('M-110 -102Q-40 -132 14 -110T112 -112L112 -60L-112 -60Z', night ? '#414E55' : GROUND[look.weather][2]),
    ], undefined, { clip: 'M-98 -176A98 98 0 1 0 98 -176A98 98 0 1 0 -98 -176Z' }),
    line('M0 -274L0 -78M-98 -176L98 -176', lit, 6), fill('M-122 -72L122 -72L122 -20L-122 -20Z', dark), box(-132, 66, 132, 78, lit), box(-132, 64, 132, 68, wood), line('M-64 -58L-64 -20M0 -58L0 -20M64 -58L64 -20', back, 2.6),
    // A ladder on a rail.
    box(-FAR, 300, FAR, 306, C.brass), line('M152 -306L170 -12M212 -306L230 -12', night ? '#B08A4E' : '#E7B36B', 7), line([0, 1, 2, 3, 4, 5].map((i) => `M${(155 + i * 2.9).toFixed(1)} ${-262 + i * 45}L${(215 + i * 2.9).toFixed(1)} ${-262 + i * 45}`).join(''), night ? '#9A7640' : '#D49A52', 6),
    // The floor is the page.
    box(-FAR, 14, FAR, 26, wood), box(-FAR, -400, FAR, 14, w.field), line(`M${-FAR} 24L${FAR} 24M${-FAR} 66L${FAR} 66M-190 -14L-190 24M70 -14L70 24M-60 24L-60 66M200 24L200 66`, w.bar, 2, { o: 0.7 }),
    oval(0, 12, 150, 20, w.panel, 0.22), oval(0, 10, 148, 18, C.collar), oval(0, 9, 132, 15, C.cream), oval(0, 9, 118, 13, C.collar),
  ];
}

export function setArt(id: SetId, look: SetLook): { back: Art; front: Art } {
  switch (id) {
    case 'ROOM': return { back: room(look), front: [] };
    case 'DOORWAY': return { back: doorway(look), front: [] };
    case 'YARD': return look.weather === 'spring' ? { back: [...yard(look), ...flowers(41, 11, -270, 40, -4)], front: flowers(44, 10, -272, 58, 30) } : { back: yard(look), front: [] };
    case 'CANAL': return { back: canal(), front: [] };
    case 'SHOP': return { back: shop(), front: shopFront() };
    case 'SHELTER': return { back: shelter(), front: [] };
    case 'SHELF': return { back: library(look), front: [] };
    case 'PLAIN': return { back: [box(-FAR, -400, FAR, 1400, C.pale)], front: [] };
    case 'PAGE': return { back: page(look), front: [] };
  }
}

/** Colour to paint behind a set, so a tall phone never shows a gap. */
export function setSky(id: SetId, look: SetLook): string {
  switch (id) {
    case 'ROOM': case 'DOORWAY': return house(look).wall;
    case 'YARD': return GROUND[look.weather][0];
    case 'CANAL': return '#8C9BA0';
    case 'SHOP': return C.pale;
    case 'SHELTER': return '#9FB0B7';
    case 'SHELF': return look.night ? '#4A2F18' : '#7A4A20';
    case 'PAGE': return C.paper;
    default: return C.pale;
  }
}
