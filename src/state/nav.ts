import { create } from 'zustand';

export const TABS = ['reading', 'inventory', 'cat', 'memory', 'profile'] as const;
export type Tab = (typeof TABS)[number];
/** Full pages that open over the tabs. */
export type Over = { id: 'shop'; to?: 'shelter' | 'adopt' } | { id: 'full' } | { id: 'plans' } | { id: 'tools' };
type Nav = {
  tab: number; over: Over | null;
  /** True while the first-time guide is pointing at the tabs. */
  guide: boolean;
  go: (t: Tab) => void; show: (o: Over) => void; hide: () => void;
};
export const useNav = create<Nav>()((set) => ({
  tab: 0, over: null, guide: false,
  go: (t) => set({ tab: TABS.indexOf(t), over: null }),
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
