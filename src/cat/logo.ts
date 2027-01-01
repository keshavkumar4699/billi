import { C } from '../theme.ts';
import { dot, fill, group, type Art } from './draw.ts';

/**
 * The wordmark: "billi" with a cat sitting in the middle of it. The two l's
 * are her, with ears on top and the thin line between her front legs. The
 * i dots are the glow in her belly. Letters come from Baloo 2 ExtraBold.
 */
const B = 'M322 501Q388 501 442 472Q496 443 527.5 386Q559 329 559 245Q559 162 525.5 103.5Q492 45 431 14.5Q370 -16 288 -16Q222 -16 176 0Q130 16 98 38Q77 53 65.5 73Q54 93 54 118V430H223V133Q234 127 249.5 122.5Q265 118 286 118Q331 118 358 150.5Q385 183 385 245Q385 309 359.5 338.5Q334 368 290 368Q260 368 237 357Q214 346 197 333V470Q220 482 252 491.5Q284 501 322 501ZM224 389H54V652Q65 655 85.5 658Q106 661 130 661Q180 661 202 644.5Q224 628 224 581Z';
const I = 'M56 257H226V1Q215 -2 194.5 -5Q174 -8 150 -8Q101 -8 78.5 9Q56 26 56 72ZM226 211H56V484Q67 487 87.5 490Q108 493 132 493Q182 493 204 476.5Q226 460 226 413Z';
const L = 'M57 72Q57 26 79.5 9Q102 -8 151 -8Q175 -8 195.5 -5Q216 -2 227 1V580Q176 614 74 756Q50 774 42 744Q38 650 57 510Z';
const EAR = 'M64 708Q62 640 76 574Q120 594 170 586Q112 636 64 708Z';
const AT = { i: 584, l: 862, l2: 1068, i2: 1344 };

export type LogoLook = { ink?: string; /** Below about 90 points wide her eyes would be specks. */ eyes?: boolean; glow?: [outer: string, inner: string] };
export const LOGO_VIEW = '54 50 1524 812', LOGO_RATIO = 812 / 1524;

export function logoArt({ ink = C.ink, eyes = true, glow = [C.amber[1], C.amber[0]] }: LogoLook = {}): Art {
  const i = (x: number) => group([fill(I, ink), dot(141, 634, 92, glow[0]), dot(141, 634, 58, glow[1])], `translate(${x} 0)`);
  const l = (x: number, flip: boolean) => group([
    fill(L, ink), fill(EAR, C.orange), eyes ? { k: 'c', x: 152, y: 446, r: 34, s: C.mustard, w: 16 } : null,
  ], flip ? `translate(${x + 284} 0) scale(-1 1)` : `translate(${x} 0)`);
  return [group([fill(B, ink), i(AT.i), l(AT.l, false), l(AT.l2, true), i(AT.i2)], 'translate(0 840) scale(1 -1)')];
}

/** The same mark for printing in one colour: what is solid, and what is cut out of it. White keeps, black cuts. */
export function logoShapes(): { solid: Art; holes: Art } {
  const put = (c: Art, flipAt?: number, x = 0) => group(c, flipAt === undefined ? `translate(${x} 0)` : `translate(${flipAt + 284} 0) scale(-1 1)`), up = (c: Art): Art => [group(c, 'translate(0 840) scale(1 -1)')];
  const i = [fill(I, '#fff'), dot(141, 634, 92, '#fff')], l = [fill(L, '#fff')], cut: Art = [fill(EAR, '#000'), { k: 'c', x: 152, y: 446, r: 34, s: '#000', w: 16 }];
  return { solid: up([fill(B, '#fff'), put(i, undefined, AT.i), put(l, undefined, AT.l), put(l, AT.l2), put(i, undefined, AT.i2)]), holes: up([put(cut, undefined, AT.l), put(cut, AT.l2)]) };
}
