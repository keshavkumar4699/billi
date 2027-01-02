import { C } from '../theme.ts';
import { TRACED } from './traced.ts';

export const CAT_IDS = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'] as const;
export type CatId = (typeof CAT_IDS)[number];
/** C2 was left by the canal. The other five still live at the laboratory and wait in the Shop. */
export const LAB: readonly CatId[] = CAT_IDS.filter((c) => c !== 'C2');

export type CatSpec = {
  id: CatId;
  name: string;
  /** How she carries herself, for the adoption shelf. */
  temper: string;
  body: string; head: string; ear: string; earIn: string;
  /** A step away from the body colour: arms, far legs, folded paws. */
  shade: string;
  legLine: string;
  eyes: 'ring' | 'arc' | 'lids' | 'glasses';
  /** Whiskers over a dark face are pale. */
  whiskerIn?: string;
  /** The paper's own flecks: lighter and darker than her coat. */
  grain: [light: string, dark: string];
  /** Body height to the neck, half-widths of neck and base, and where the neck sits. Measured from the artwork. */
  h: number; n: number; b: number; nx: number;
  /** Head half-width, its height above the neck, and its middle. */
  hw: number; hh: number; cx: number;
};

type Words = Pick<CatSpec, 'name' | 'temper' | 'grain' | 'whiskerIn'>;
const WORDS: Record<CatId, Words> = {
  C1: { name: 'the cream striped cat', temper: 'Sunny and easily pleased. Purrs before you finish the sentence.', grain: ['#FFF0CF', '#DDB878'] },
  C2: { name: 'the black cat', temper: 'Watchful and slow to trust. She never forgets who read to her.', grain: ['#6B6354', '#0F0E0B'], whiskerIn: '#D9D2C0' },
  C3: { name: 'the patched white cat', temper: 'Dreamy, with her head always tilted. Hears poems in rain.', grain: ['#FFF8E8', '#D9BF92'] },
  C4: { name: 'the orange tabby', temper: 'Unimpressed by everyone. Secretly soft, if you don’t mention it.', grain: ['#FFA564', '#CF5411'] },
  C5: { name: 'the grey cat in sunglasses', temper: 'Cool. Hates being caught out. Will read over your shoulder.', grain: ['#A9A7A3', '#575654'] },
  C6: { name: 'the tuxedo cat', temper: 'Formal, with a very big heart. It is printed on her chest.', grain: ['#6B6354', '#0F0E0B'], whiskerIn: '#A39E93' },
};

export const CATS = Object.fromEntries(CAT_IDS.map((id): [CatId, CatSpec] => {
  const t = TRACED[id], [l, r] = t.neck, xs = [t.head.m[0], ...t.head.c.map((c) => c[2][0])], ys = t.head.c.map((c) => c[2][1]);
  const feet = t.body.c.flatMap((c) => c.map((p) => p[0])), h = -(l[1] + r[1]) / 2;
  return [id, {
    id, ...WORDS[id], body: t.color.body, head: t.color.head, ear: t.color.ear, earIn: t.color.earIn, shade: t.color.shade, legLine: t.color.leg, eyes: t.eyes.k,
    h, n: (r[0] - l[0]) / 2, nx: (l[0] + r[0]) / 2, b: (Math.max(...feet) - Math.min(...feet)) / 2,
    hw: (Math.max(...xs) - Math.min(...xs)) / 2, hh: -Math.min(...ys) - h, cx: (Math.max(...xs) + Math.min(...xs)) / 2 - (l[0] + r[0]) / 2,
  }];
})) as Record<CatId, CatSpec>;

/** Short names for lists: "Black cat". */
export const catLabel = (id: CatId) => {
  const s = CATS[id].name.replace(/^the /, '');
  return s[0].toUpperCase() + s.slice(1);
};

export const INK = C.ink;
