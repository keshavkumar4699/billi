import { C } from '../theme.ts';
import { dot, fill, group, type Art } from './draw.ts';

/**
 * The wordmark: "billi", cut out of paper with scissors, so no side is quite straight and no two letters are the same.
 * The two l's are her, with her ears, her collar and the tag from the story. The gap between them is the line between
 * her front legs. The i dots are the light in her belly.
 */
const B = 'M50 6L63 668L229 655L223 470C262 496 303 505 345 499C474 484 556 388 556 247C556 92 450 -16 303 -14C205 -12 118 -4 50 6ZM222 146C242 132 264 125 288 126C345 129 384 172 384 243C384 314 350 360 297 363C268 365 243 353 224 330Z';
const I = ['M62 478L230 491L223 -2L50 7Z', 'M54 490L226 480L232 5L58 -6Z'];
const L = ['M52 2L46 566L60 776L168 622L231 612L227 -5Z', 'M53 612L112 620L230 786L236 560L229 4L57 -4Z'];
const EAR = ['M78 706L70 604L146 612Z', 'M210 714L139 610L214 600Z'];
const COLLAR = 'M906 372L1304 384L1302 332L909 318Z', TAG = 'M1070 318L1144 320L1142 236C1130 220 1086 218 1073 234Z', MARKS = 'M1086 288L1128 289L1128 280L1086 279ZM1086 266L1120 267L1120 258L1086 257Z';
const AT = { i: [584, 1344], l: [862, 1068] }, LAMP: [number, number][] = [[143, 636], [143, 632]], EYE: [number, number][] = [[146, 494], [140, 497]];

export type LogoLook = { ink?: string; /** Below about 90 points wide, her eyes and the writing on her tag would be specks. */ eyes?: boolean; glow?: [outer: string, inner: string] };
export const LOGO_VIEW = '46 50 1536 810', LOGO_RATIO = 810 / 1536;

const upright = (art: Art): Art => [group(art, 'translate(0 840) scale(1 -1)')];
const both = (at: number[], art: (n: number) => Art): Art => at.map((x, n) => group(art(n), `translate(${x} 0)`));

export function logoArt({ ink = C.ink, eyes = true, glow = [C.amber[1], C.amber[0]] }: LogoLook = {}): Art {
  return upright([
    fill(B, ink), ...both(AT.i, (n) => [fill(I[n], ink), dot(...LAMP[n], 92, glow[0]), dot(...LAMP[n], 57, glow[1])]),
    ...both(AT.l, (n) => [fill(L[n], ink), fill(EAR[n], C.orange), eyes ? dot(...EYE[n], 47, C.mustard) : null, eyes ? dot(...EYE[n], 21, C.ink) : null]),
    fill(COLLAR, C.collar), fill(TAG, C.brass), eyes ? fill(MARKS, '#87652A') : null,
  ]);
}

/** The same mark for printing in one colour: what is solid, and what is cut out of it. White keeps, black cuts. */
export function logoShapes(): { solid: Art; holes: Art } {
  return {
    solid: upright([fill(B, '#fff'), ...both(AT.i, (n) => [fill(I[n], '#fff'), dot(...LAMP[n], 92, '#fff')]), ...both(AT.l, (n) => [fill(L[n], '#fff')])]),
    holes: upright([...both(AT.l, (n) => [fill(EAR[n], '#000'), dot(...EYE[n], 47, '#000'), dot(...EYE[n], 21, '#fff')]), fill(COLLAR, '#000'), fill('M1054 330L1160 332L1158 228C1140 202 1076 200 1057 226Z', '#000'), fill(TAG, '#fff')]),
  };
}
