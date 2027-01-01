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
