import { C } from '../theme.ts';
import { dot, fill, group, line, move, oval, seeded, type Art, type Node } from './draw.ts';
import type { SetId } from './scenes.ts';

export type Weather = 'clear' | 'rain' | 'summer' | 'winter' | 'spring';
/** What the static scenery depends on. Everything that moves is a prop. */
export type SetLook = {
  weather: Weather; night: boolean;
  /** Leaves the window and the picture out, where a page title goes. */
  plain?: boolean;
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

/** What stands at the sides of her room. Only a wide screen ever shows it. */
function corners(night: boolean): Art {
  const spines = [C.orange, C.cream, C.slate, C.mustard, C.collar, C.leaf], r = seeded(31), books: Art = [];
  for (let s = 0; s < 4; s++) for (let x = 368, i = s; x < 520; i++) { const w = 11 + r() * 9, h = 44 + r() * 16; if (r() > 0.16) books.push(box(x, 46 + s * 74, Math.min(x + w, 524), 46 + s * 74 + h, spines[i % 6])); x += w + 2; }
  return [
    box(352, 20, 540, 344, C.woodDark), box(364, 36, 528, 332, '#5E3C1C'), ...books, ...[0, 1, 2, 3].map((s) => box(360, 36 + s * 74, 532, 46 + s * 74, C.wood)), box(346, 340, 546, 352, C.wood),
    line('M-404 -74Q-408 -150 -436 -208M-402 -74Q-398 -170 -384 -246M-400 -74Q-388 -140 -350 -190', C.leafDark, 5),
    ...([[-446, -214, -34], [-384, -258, 6], [-340, -196, 42], [-430, -150, -58], [-368, -142, 60]] as const).map(([x, y, a]) => group([fill('M0 26C-24 6 -18 -26 0 -40C18 -26 24 6 0 26Z', C.leaf), line('M0 22L0 -28', C.leafDark, 2)], move(x, y, a))),
    fill('M-438 -82L-366 -82L-376 -10L-428 -10Z', C.orange), box(-444, 76, -360, 90, '#DB5F14'),
    night ? box(330, 20, 560, 356, '#2A3238', 0.34) : null, night ? box(-490, 8, -300, 320, '#66757C', 0.3) : null,
  ];
}

function room(look: SetLook): Art {
  const wall = look.night ? '#66757C' : C.pale, floor = look.night ? '#8C7350' : '#DDBB87';
  return [
    box(-FAR, 30, FAR, 1400, wall), grain(1, -320, 40, 320, 560, 90, look.night ? '#7F8E94' : '#CFD8D9', 0.7),
    ...(look.plain ? [] : windowArt(-246, 148, 108, 150, look)),
    look.plain ? null : group([box(-30, -36, 30, 36, C.paper), box(-23, -29, 23, 29, look.night ? '#8A7350' : C.cream), dot(-4, -4, 11, C.orange), fill('M-23 29L-4 6L8 18L15 11L23 20L23 29Z', C.slate)], move(190, -286, 2)),
    box(-FAR, 22, FAR, 34, look.night ? '#8D9A9F' : C.paper), box(-FAR, -400, FAR, 22, floor), look.plain ? null : group(corners(look.night)),
    line(`M${-FAR} 6L${FAR} 6M${-FAR} 44L${FAR} 44M${-FAR} 92L${FAR} 92M-120 -22L-120 6M150 6L150 44M-210 44L-210 92M40 44L40 92M420 -22L420 6M-470 6L-470 44M560 44L560 92`, look.night ? '#7D6646' : '#CFA871', 1.8),
    oval(14, 12, 214, 27, look.night ? '#B49A68' : C.cream), oval(14, 12, 186, 22, look.night ? '#A77723' : C.mustard), oval(14, 12, 168, 19, look.night ? '#B49A68' : C.cream),
  ];
}

function doorway(look: SetLook): Art {
  return [
    box(-FAR, 30, FAR, 1400, look.night ? '#66757C' : C.pale), grain(2, -320, 40, 320, 560, 90, '#CFD8D9', 0.7),
    ...windowArt(-236, 150, 84, 120, look),
    box(-FAR, 22, FAR, 34, C.paper), box(-FAR, -400, FAR, 22, '#DDBB87'),
    line(`M${-FAR} 6L${FAR} 6M${-FAR} 44L${FAR} 44M${-FAR} 92L${FAR} 92M-60 -22L-60 6M150 6L150 44M-210 44L-210 92M40 44L40 92`, '#CFA871', 1.8),
    box(30, 22, 154, 296, C.paper),
  ];
}

const GROUND: Record<Weather, [string, string, string]> = {
  clear: ['#DCE6E4', '#A9BE8A', '#8FA872'], rain: ['#7F8E94', '#869A78', '#728665'], summer: ['#F8E6BE', '#C3C98B', '#AAB371'],
  winter: ['#B3C1C6', '#FBFCFA', '#DDE6E8'], spring: ['#DCEAE6', '#B2C78C', '#94AF6C'],
};

function yard(look: SetLook): Art {
  const [sky, grass, grassDark] = GROUND[look.weather], wall = look.weather === 'rain' ? '#C9B48A' : '#F3DDB0';
  return [
    box(-FAR, -40, FAR, 1400, sky),
    look.weather === 'summer' ? dot(-120, -400, 62, C.mustard) : null,
    look.weather === 'clear' || look.weather === 'spring' ? group([oval(-130, -420, 62, 13, C.white), oval(-96, -430, 40, 12, C.white)]) : null,
    oval(-250, -34, 270, 74, grassDark), oval(120, -30, 320, 60, grassDark), oval(-760, -30, 340, 66, grassDark), oval(-1340, -34, 380, 78, grassDark),
    line('M-1180 -66L128 -66M-1180 -98L128 -98', look.weather === 'winter' ? '#E9EFF0' : C.paper, 6), line(Array.from({ length: 30 }, (_, i) => `M${104 - i * 44} -40L${104 - i * 44} -112`).join(''), look.weather === 'winter' ? '#E9EFF0' : C.paper, 9),
    // The house and the lit door.
    box(150, 24, FAR, 1400, wall), box(150, 24, 160, 1400, '#DDBE86'), grain(6, 166, 60, 330, 600, 40, '#D9B97C', 0.8),
    box(184, 24, 282, 250, C.orange), box(190, 24, 276, 244, '#DB5F14'), box(206, 150, 260, 220, '#FDE0A0'), line('M233 -150L233 -220M206 -185L260 -185', '#DB5F14', 4), dot(200, -118, 4.4, C.mustard),
    box(168, 6, 298, 26, '#CFC9B8'),
    box(-FAR, -400, FAR, 20, grass), grain(3, -300, -60, 300, 14, 60, grassDark, 0.9),
    // One big leaf, in case of rain.
    line('M-196 6Q-206 -120 -170 -196', C.leafDark, 7), fill('M-172 -196C-150 -236 -70 -236 -42 -176C-86 -190 -130 -186 -172 -196Z', C.leaf), line('M-168 -198Q-110 -216 -52 -182', C.leafDark, 2.6),
    fill('M-190 -96C-222 -128 -252 -116 -262 -84C-236 -94 -212 -92 -190 -96Z', C.leaf), look.weather === 'winter' ? fill('M-166 -202C-146 -234 -74 -234 -50 -186C-90 -212 -130 -210 -166 -202Z', C.white) : null,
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
    fill('M-300 -22L1200 -26L1200 900L-620 900Z', '#7C8A8F'), fill('M-300 -22L1200 -26L1200 -14L-304 -9Z', '#98A5A9'), line('M-150 -10L-176 70M60 -12L66 70M270 -14L306 70M-360 70L1200 70M-60 70L-84 190M210 70L232 190', '#6A787E', 3.4),
    grain(4, -260, -200, 340, 16, 70, '#98A5A9', 0.7), oval(-30, 34, 92, 8, '#8E9BA0'), oval(190, 50, 70, 6, '#8E9BA0'),
  ];
}

function shop(): Art {
  const board = (y: number): Art => [box(-FAR, y - 12, FAR, y, C.wood), box(-FAR, y - 18, FAR, y - 12, C.woodDark)];
  return [
    box(-FAR, -400, FAR, 1400, '#F6DDA6'), grain(5, -300, 0, 300, 560, 110, '#E7C480', 0.8),
    ...board(212), ...board(340),
    group([fill('M-30 0L-30 -44Q0 -54 30 -44L30 0Z', C.slate), line('M-22 -14L22 -14', C.cream, 3)], move(-196, -212)),
    group([dot(0, -17, 17, C.orange), line('M-14 -22Q0 -12 15 -22', '#DB5F14', 2.6)], move(-116, -212)),
    group([box(-13, 0, 13, 62, '#8E2F23'), box(15, 0, 38, 54, C.cream), box(40, 0, 60, 58, C.leaf)], move(108, -212)),
    group([fill('M-34 0Q-40 -26 -18 -26L18 -26Q40 -26 34 0Z', C.mustard), line('M-28 -13L28 -13', '#CC8A10', 3)], move(208, -212)),
    group([oval(0, -5, 44, 7, C.collar), dot(0, 0, 0, C.brass)], move(-160, -340)), group([box(-9, 0, 9, 40, C.slate), dot(0, -48, 11, C.amber[1])], move(150, -340)),
  ];
}
/** The counter she hides behind. */
const shopFront = (): Art => [
  box(-FAR, -400, FAR, 52, C.wood), box(-FAR, 50, FAR, 66, '#C18C52'), box(-FAR, 44, FAR, 50, C.woodDark), line('M-170 -30L-170 400M170 -30L170 400', C.woodDark, 2.4),
  group([fill('M-18 0C-17 -24 17 -24 18 0Z', C.mustard), fill('M-18.4 -4L18.4 -4L18.4 1L-18.4 1Z', C.orange), oval(0, 1.5, 29, 3.8, '#D98F0E')], move(140, -69, 0, 1.3)),
  group([fill('M-34 0Q-36 -14 -28 -15L28 -17Q36 -16 34 0Z', C.orange), line('M-30 -8L32 -9', '#DB5F14', 2)], move(-150, -66)),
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

const shelter = (): Art => [
  box(-FAR, 30, FAR, 1400, '#C9D1D2'), grain(8, -320, 40, 320, 560, 80, '#DCE2E2', 0.9), box(-FAR, 22, FAR, 32, '#E6EAE8'), box(-FAR, -400, FAR, 22, '#B3BDBF'),
  line(`M${-FAR} 46L${FAR} 46M${-FAR} 96L${FAR} 96`, '#A3AFB2', 1.8), fill('M-210 -470L-96 -470L-40 -190L-160 -190Z', '#DCE2E2'),
];

const shelf = (look: SetLook): Art => [box(-FAR, -400, FAR, 1400, look.night ? '#54636A' : C.pale)];

export function setArt(id: SetId, look: SetLook): { back: Art; front: Art } {
  switch (id) {
    case 'ROOM': return { back: room(look), front: [] };
    case 'DOORWAY': return { back: doorway(look), front: [] };
    case 'YARD': return look.weather === 'spring' ? { back: [...yard(look), ...flowers(41, 11, -270, 40, -4)], front: flowers(44, 10, -272, 58, 30) } : { back: yard(look), front: [] };
    case 'CANAL': return { back: canal(), front: [] };
    case 'SHOP': return { back: shop(), front: shopFront() };
    case 'SHELTER': return { back: shelter(), front: [] };
    case 'SHELF': return { back: shelf(look), front: [] };
    case 'PLAIN': return { back: [box(-FAR, -400, FAR, 1400, C.pale)], front: [] };
    case 'PAGE': return { back: [], front: [] };
  }
}

/** Colour to paint behind a set, so a tall phone never shows a gap. */
export function setSky(id: SetId, look: SetLook): string {
  switch (id) {
    case 'ROOM': case 'DOORWAY': return look.night ? '#66757C' : C.pale;
    case 'YARD': return GROUND[look.weather][0];
    case 'CANAL': return '#8C9BA0';
    case 'SHOP': return '#F6DDA6';
    case 'SHELTER': return '#C9D1D2';
    case 'PAGE': return C.paper;
    default: return C.pale;
  }
}
