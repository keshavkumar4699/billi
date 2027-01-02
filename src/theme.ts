/** Colours from "Before you draw a line" in the product spec, plus the few the scenes add. */
export const C = {
  paper: '#FDFBEF',
  cream: '#F9E1B5',
  mustard: '#F0A61C',
  orange: '#F77726',
  slate: '#5A6368',
  pale: '#B9C4C6',
  grey: '#767572',
  ink: '#1F1D17',
  /** Her collar and tag. */
  collar: '#8E2F23',
  brass: '#C39A4A',
  /** The glow: three flat steps, never blurred. */
  amber: ['#F0A61C', '#F7C254', '#FDE0A0'],
  /** Growing things, and the land in her journey. */
  leaf: '#7C9A5E',
  leafDark: '#56743F',
  leafPale: '#B4C78E',
  wood: '#A8743F',
  woodDark: '#7D5229',
  night: '#39434A',
  nightDeep: '#2A3238',
  white: '#FFFEF8',
  /** Words that matter less, on a white card. */
  soft: '#6B655A',
  /** Something done. */
  done: '#5E8A3E',
  /** Something that needs care. */
  alert: '#D2452B',
} as const;

/**
 * Every tab is a place. Its scene runs on into the page below, so one family of colours carries the whole screen:
 * the page, a darker panel that white words can sit on, a lighter tile, and the strip with the tabs.
 */
export type World = {
  /** The page under the scene. */
  field: string;
  /** The lower edge of a card on that page. */
  edge: string;
  card: string;
  /** Words on the page, and quieter ones. */
  text: string; soft: string;
  /** The strip with the tabs, and the square behind the one that is open. */
  bar: string; tab: string;
  /** Dark enough for white words: the panel that says how far along she is. */
  panel: string; groove: string;
  /** Tone on tone: small squares, and the signs on them. */
  tile: string; glyph: string;
  /** A quiet button or label. */
  chip: string;
};

export const F = {
  light: 'Rubik_400Regular', ui: 'Rubik_500Medium', semi: 'Rubik_600SemiBold', bold: 'Rubik_700Bold',
  /** Titles and big numbers: a soft, bookish hand. */
  title: 'FrauncesSoft_700Bold',
  /** The author's words, and nothing else. */
  read: 'Literata_400Regular', readItalic: 'Literata_400Regular_Italic', readBold: 'Literata_600SemiBold',
} as const;

export const WORLD = {
  reading: { field: C.paper, edge: '#E3D8BC', card: C.white, text: C.ink, soft: C.soft, bar: '#AEBBBE', tab: '#CBD5D6', panel: C.slate, groove: '#434B50', tile: '#F4E8CB', glyph: '#8C7A52', chip: '#F4E8CB' },
  inventory: { field: '#F2BA5E', edge: '#CE8F2C', card: C.white, text: C.ink, soft: '#61420F', bar: '#E6A640', tab: '#F8D594', panel: '#A2660F', groove: '#7E4D08', tile: '#F8D594', glyph: '#A86A12', chip: '#F8D594' },
  cat: { field: '#CF9D70', edge: '#A06F44', card: C.white, text: C.ink, soft: '#54341A', bar: '#BB8756', tab: '#DFB78F', panel: '#99693F', groove: '#754C2A', tile: '#DFB78F', glyph: '#7A4E2C', chip: '#E6C4A0' },
  profile: { field: '#ECDDB8', edge: '#CDB47F', card: C.white, text: C.ink, soft: '#6B5730', bar: '#DCC58F', tab: '#F4E9CC', panel: '#8C6C38', groove: '#6B5025', tile: '#F6EDD6', glyph: '#A07E42', chip: '#F6EDD6' },
  shop: { field: '#E8935F', edge: '#B7602F', card: C.white, text: C.ink, soft: '#5B2A10', bar: '#D97F49', tab: '#F5BD97', panel: '#B3541F', groove: '#8A3D13', tile: '#F5BD97', glyph: '#9C4719', chip: '#F7CCAE' },
} satisfies Record<string, World>;

/** Corners, gaps and edges are the same everywhere. */
export const R = { card: 20, tile: 16, btn: 14, gap: 10, side: 16, lift: 4 } as const;
