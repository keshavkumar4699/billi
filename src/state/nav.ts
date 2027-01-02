import { create } from 'zustand';

export const TABS = ['reading', 'inventory', 'cat', 'memory', 'profile'] as const;
export type Tab = (typeof TABS)[number];
/** Full pages that open over the tabs. */
export type Over = { id: 'shop'; to?: 'shelter' | 'adopt' } | { id: 'full' } | { id: 'wardrobe'; part?: 'clothes' | 'play' } | { id: 'plans' } | { id: 'tools' };
/** The parts of Memory. Other screens can open one of them directly. */
export const SPOTS = ['trail', 'books', 'words', 'keepsakes', 'diary', 'past', 'atlas'] as const;
export type Spot = (typeof SPOTS)[number];
type Nav = {
  tab: number; over: Over | null; spot: Spot;
  /** True while the first-time guide is pointing at the tabs. */
  guide: boolean;
  /** True while she is showing the reader something. */
  moment: boolean;
  go: (t: Tab, spot?: Spot) => void; show: (o: Over) => void; hide: () => void;
};
export const useNav = create<Nav>()((set) => ({
  tab: 0, over: null, guide: false, moment: false, spot: 'trail',
  go: (t, spot) => set((s) => ({ tab: TABS.indexOf(t), over: null, spot: spot ?? s.spot })),
  show: (over) => set({ over }),
  hide: () => set({ over: null }),
}));

/** Finger state shared by everything that can be dragged. */
export const touch = {
  /** The finger has moved, so lifting it is not a tap. */
  moved: false,
  /** A row that scrolls sideways has the finger, so the tabs hold still. */
  sideways: false,
};
