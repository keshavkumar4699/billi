import { C } from '../theme.ts';

export const CAT_IDS = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'] as const;
export type CatId = (typeof CAT_IDS)[number];

/** Measurements taken from the six-cat artwork. One unit is about 1/230 of a grown cat's height. */
export type CatSpec = {
  id: CatId;
  name: string;
  /** How she carries herself, for the adoption shelf. */
  temper: string;
  body: string;
  head: string;
  ear: string;
  earIn: string;
  /** A step away from the body colour: arms, far legs, folded paws. */
  shade: string;
  legLine: string;
  nose: string;
  mouth: string;
  eyes: 'ring' | 'arc' | 'lids' | 'glasses';
  arc?: string;
  /** Whiskers over a dark face are pale. */
  whiskerIn?: string;
  grain: string;
  /** Body height to the neck, half-widths of neck and base, neck offset. */
  h: number; n: number; b: number; nx: number;
  /** Head half-width and height. */
  hw: number; hh: number;
  tipL: [number, number]; tipR: [number, number];
  legX: number; legH: number;
  tilt: number;
  tail: { color: string; band?: string; dash?: string; width: number };
};

export const CATS: Record<CatId, CatSpec> = {
  C1: {
    id: 'C1', name: 'the cream striped cat', temper: 'Sunny and easily pleased. Purrs before you finish the sentence.',
    body: '#F7DEB1', head: '#F7DEB1', ear: '#EBA968', earIn: '#F4622E', shade: '#EBCB95', legLine: C.ink, nose: C.ink, mouth: C.ink,
    eyes: 'arc', arc: C.ink, grain: '#C99A55', h: 146, n: 15, b: 32, nx: 2, hw: 31.5, hh: 44,
    tipL: [-0.89, -1.4], tipR: [0.88, -1.43], legX: 5, legH: 38, tilt: 0,
    tail: { color: '#F7DEB1', band: C.mustard, dash: '12 10', width: 11.5 },
  },
  C2: {
    id: 'C2', name: 'the black cat', temper: 'Watchful and slow to trust. She never forgets who read to her.',
    body: C.ink, head: C.ink, ear: C.ink, earIn: '#F7733A', shade: '#35322A', legLine: '#F3E7CE', nose: '#F6E6C6', mouth: '#F6E6C6',
    eyes: 'ring', whiskerIn: '#D9D2C0', grain: '#8F887A', h: 160, n: 18.5, b: 38.5, nx: 5, hw: 34.5, hh: 46,
    tipL: [-0.8, -1.5], tipR: [0.6, -1.56], legX: 9, legH: 54, tilt: 0,
    tail: { color: C.ink, width: 10.5 },
  },
  C3: {
    id: 'C3', name: 'the patched white cat', temper: 'Dreamy, with her head always tilted. Hears poems in rain.',
    body: '#F5E6CB', head: '#F5E6CB', ear: '#59646C', earIn: '#F4683A', shade: '#E4CFA9', legLine: C.ink, nose: C.ink, mouth: C.ink,
    eyes: 'arc', arc: C.ink, grain: '#BFA67C', h: 138, n: 17, b: 36.5, nx: -2, hw: 31.5, hh: 44,
    tipL: [-0.95, -1.3], tipR: [0.86, -1.42], legX: 2, legH: 43, tilt: -5,
    tail: { color: '#2A2925', band: '#C9C4B8', dash: '2.6 13', width: 10.5 },
  },
  C4: {
    id: 'C4', name: 'the orange tabby', temper: 'Unimpressed by everyone. Secretly soft, if you don’t mention it.',
    body: '#F57522', head: '#F57522', ear: '#F57522', earIn: '#EA4A1B', shade: '#DB5F14', legLine: '#26190F', nose: '#5A2812', mouth: '#5A2812',
    eyes: 'lids', grain: '#FFC48A', h: 154, n: 22, b: 41, nx: -5, hw: 33, hh: 48,
    tipL: [-0.84, -1.44], tipR: [0.84, -1.42], legX: -6, legH: 50, tilt: 0,
    tail: { color: '#F57522', band: '#5E2C16', dash: '9 9', width: 11 },
  },
  C5: {
    id: 'C5', name: 'the grey cat in sunglasses', temper: 'Cool. Hates being caught out. Will read over your shoulder.',
    body: '#7B7A78', head: '#7B7A78', ear: '#7B7A78', earIn: '#5B5A58', shade: '#686765', legLine: C.ink, nose: C.ink, mouth: C.ink,
    eyes: 'glasses', grain: '#B9B7B2', h: 140, n: 12.8, b: 32, nx: -5, hw: 28, hh: 42,
    tipL: [-0.7, -1.44], tipR: [0.96, -1.32], legX: -4, legH: 46, tilt: 0,
    tail: { color: '#23211D', width: 10 },
  },
  C6: {
    id: 'C6', name: 'the tuxedo cat', temper: 'Formal, with a very big heart. It is printed on her chest.',
    body: '#211F1B', head: '#211F1B', ear: '#211F1B', earIn: '#F7733A', shade: '#37342C', legLine: '#F0DFBF', nose: C.ink, mouth: C.ink,
    eyes: 'arc', arc: '#F3E3C4', whiskerIn: '#9B968A', grain: '#8F887A', h: 146, n: 16.5, b: 34.5, nx: -9, hw: 34.5, hh: 44,
    tipL: [-0.8, -1.46], tipR: [0.86, -1.44], legX: -13, legH: 45, tilt: 0,
    tail: { color: '#F5E3C2', band: '#211F1B', dash: '10 10', width: 11 },
  },
};

/** Short names for lists: "Black cat". */
export const catLabel = (id: CatId) => {
  const s = CATS[id].name.replace(/^the /, '');
  return s[0].toUpperCase() + s.slice(1);
};
