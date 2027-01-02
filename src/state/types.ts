import type { BookMeta, Genre } from '../books/types';
import type { Care, Goal } from '../care/engine';
import type { Entry, GiftId } from '../care/lore';
import type { RegionId, Sky } from '../care/sky';
import type { CatId } from '../cat/cats';
import type { Item } from '../cat/puppet';
import type { Weather } from '../cat/sets';

export type KeptKind = 'like' | 'quote' | 'note' | 'pin' | 'share';
/** From word w0 of beat b0 to word w1 of beat b1, in one chapter. */
export type Span = { b0: number; w0: number; b1: number; w1: number };
export type Kept = { id: string; kind: KeptKind; book: string; chapter: number; beat: number; text: string; note?: string; span?: Span; at: number };
export type Word = { word: string; meaning: string; book: string; chapter: number; beat: number; at: number };
export type Progress = {
  chapter: number; beat: number;
  /** Furthest place reached, counted in beats from the start. */
  top: number;
  /** Beats that stayed on screen long enough, time spent, and swipes. */
  beats: number; ms: number; swipes: number;
  started: number; last: number; finished?: number; shelf?: string;
};
export type Diary = { day: string; entry: Entry; text: string };
export type Memorial = { cat: CatId; name: string; stage: number; from: string; to: string; book?: string; words?: string };
export type Plan = {
  kind: 'trial' | 'reader' | 'plus' | 'none'; yearly: boolean; since: string; until: string; cancelled?: boolean;
  /** Books converted in a month, as YYYY-MM. */
  month: string; used: number;
};
export type Moment =
  | { kind: 'streak'; days: number; gift: GiftId }
  | { kind: 'badge'; days: number }
  | { kind: 'grew'; stage: 1 | 2 }
  | { kind: 'finished'; book: string; first: boolean }
  | { kind: 'memory'; n: number }
  | { kind: 'back'; days: number }
  | { kind: 'healed' | 'shelter' | 'home' | 'gone' | 'ask' | 'adopted' | 'trialEnded' };

/** Things she owns that aren't worn. */
export type Thing = 'mouse' | 'ball' | 'parasol' | 'cushion' | 'blanket';
export type Owned = Item | Thing;

export type Prefs = {
  push: boolean; quiet: { from: number; to: number };
  sound: boolean; buzz: boolean;
  /** 0 to 3, small to very large. */
  text: number;
  still: boolean;
  weather: 'seasons' | 'region' | 'live'; region: RegionId;
};

export type Data = {
  step: 'new' | 'home';
  reader: { name: string; age: number; child: boolean; goal: Goal; genre: Genre; hours: number[] };
  cat: { id: CatId; name: string; wear: Item[]; met: string; taste: Partial<Record<Genre, number>>; shade: string };
  care: Care;
  books: Record<string, Progress>;
  uploads: BookMeta[];
  shelves: string[];
  current: string;
  kept: Kept[];
  words: Word[];
  diary: Diary[];
  gifts: { id: GiftId; at: number; streak: number }[];
  badges: { days: number; at: number }[];
  /** Books finished, in order. One memory each. */
  done: string[];
  past: Memorial[];
  owned: Owned[];
  plan: Plan;
  prefs: Prefs;
  moments: Moment[];
  /** Beats that already fed her today. */
  counted: { day: string; keys: string[] };
  log: Record<string, { beats: number; ms: number }>;
  /** The weather where the reader is, and what the coming days look like. Only the weather is kept, never the place. */
  live: { at: number; sky: Sky; next?: Record<string, Sky> } | null;
  /** Her companion. Until pairing has a server, a practice friend on this phone whose reader can be told to stop. */
  friend: { name: string; cat: CatId; met: boolean; since: string; reads: boolean } | null;
  /** Messages handed to the phone, and the day each kind last went out. */
  pushes: { planned: { key: string; at: number; day: string }[]; sent: Record<string, string> };
  /** The last day on which she greeted them at their usual hour. */
  greeted: string;
  /** First-time notes already seen. */
  seen: string[];
  /** Preview tools only. */
  skipped: number; force: Weather | null;
};
