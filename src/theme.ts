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
} as const;

/** Text and surface colours for each tab's world. */
export type World = { field: string; edge: string; card: string; text: string; soft: string; bar: string; chip: string };

export const F = {
  ui: 'Baloo2_500Medium', semi: 'Baloo2_600SemiBold', bold: 'Baloo2_700Bold',
  read: 'Literata_400Regular', readItalic: 'Literata_400Regular_Italic', readBold: 'Literata_600SemiBold',
} as const;

/** Each tab is a place with a colour of its own. */
export const WORLD = {
  reading: { field: C.paper, edge: '#EADFC4', card: C.white, text: C.ink, soft: '#6B655A', bar: C.paper, chip: '#F6EBD0' },
  inventory: { field: '#F3CF88', edge: '#D9A94C', card: C.white, text: C.ink, soft: '#6A5426', bar: '#F8DDA6', chip: '#F9E1B5' },
  cat: { field: '#DDBB87', edge: '#BE9459', card: C.white, text: C.ink, soft: '#674C27', bar: '#EACFA3', chip: '#F0DAB4' },
  profile: { field: '#B9C4C6', edge: '#93A2A6', card: C.white, text: C.ink, soft: '#48545A', bar: '#CFD7D8', chip: '#DCE2E2' },
  shop: { field: '#F6DDA6', edge: '#D2A456', card: C.white, text: C.ink, soft: '#6A5426', bar: '#F6DDA6', chip: '#FBEBC6' },
} satisfies Record<string, World>;
