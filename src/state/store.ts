import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { BookMeta } from '../books/types';
import {
  RULES, addDays, advance, bringHome, dayKey, daysBetween, newCare, readBeat, sendToShelter, stageOf,
  type CareEvent, type Context, type Goal,
} from '../care/engine';
import { GIFTS, MEMORIES, diaryLine, entryRank, giftFor, type Entry } from '../care/lore';
import { isSouthern, seasonSky, type Sky } from '../care/sky';
import type { CatId } from '../cat/cats';
import type { Item } from '../cat/puppet';
import { now, setSkipped, today } from '../services/clock';
import type { Data, Kept, KeptKind, Moment, Owned, Plan, Prefs, Progress, Span, Word } from './types';

/** Storage can be missing or full, for example in a private window. She still works, for this visit. */
const spare = new Map<string, string>();
const storage: StateStorage = {
  getItem: async (k) => { try { return (await AsyncStorage.getItem(k)) ?? spare.get(k) ?? null; } catch { return spare.get(k) ?? null; } },
  setItem: async (k, v) => { spare.set(k, v); try { await AsyncStorage.setItem(k, v); } catch { /* kept in memory */ } },
  removeItem: async (k) => { spare.delete(k); try { await AsyncStorage.removeItem(k); } catch { /* nothing to remove */ } },
};

export const SLOT: Record<Item, 'head' | 'eyes' | 'neck' | 'body' | 'back'> = {
  hat: 'head', bobble: 'head', shades: 'eyes', scarf: 'neck', ribbon: 'neck', raincoat: 'body', jumper: 'body', pack: 'back',
};
export const LIMITS: Record<Plan['kind'], number> = { trial: 1, reader: 4, plus: 12, none: 0 };
const CHILD_AGE = 14;

/**
 * Fits saved data to today's shape. Anything missing or of the wrong kind
 * falls back to a fresh start, so an old or damaged save can't break the app.
 */
export function fit(saved: unknown): Data {
  const base = fresh() as unknown as Record<string, unknown>, from = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
  const kind = (v: unknown) => (Array.isArray(v) ? 'list' : v === null ? 'null' : typeof v);
  const whole = (v: unknown): v is Record<string, unknown> => kind(v) === 'object';
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(base)) {
    const was = from[k];
    if (v === null) out[k] = was === undefined ? null : was;
    else if (kind(was) !== kind(v)) out[k] = v;
    else if (whole(v) && whole(was)) out[k] = { ...v, ...Object.fromEntries(Object.entries(was).filter(([i, x]) => !(i in v) || v[i] === null || x === null || kind(x) === kind(v[i]))) };
    else out[k] = was;
  }
  return out as unknown as Data;
}

const fresh = (): Data => {
  const day = today();
  return {
    step: 'new',
    reader: { name: '', age: 0, child: false, goal: 20, genre: 'fantasy', hours: [] },
    cat: { id: 'C2', name: 'Billi', wear: [], met: day, taste: {}, shade: '' },
    care: newCare(day),
    books: {}, uploads: [], shelves: [], current: 'alice', kept: [], words: [], diary: [], gifts: [], badges: [], done: [], past: [],
    owned: ['cushion', 'blanket'],
    plan: { kind: 'trial', yearly: false, since: day, until: addDays(day, RULES.trialDays), month: day.slice(0, 7), used: 0 },
    prefs: { push: false, quiet: { from: 22, to: 8 }, sound: true, buzz: true, text: 1, still: false, weather: 'seasons', region: 'north' },
    moments: [], counted: { day, keys: [] }, log: {}, live: null, friend: null, pushes: { planned: [], sent: {} }, greeted: '', seen: [], skipped: 0, force: null,
  };
};

type Actions = {
  begin: (r: { age: number; cat: string; genre: Data['reader']['genre']; book: string; goal: Goal }) => void;
  /** Closes the days since the last visit. Safe to call as often as you like. */
  wake: () => void;
  /** One beat that stayed long enough. Returns what happened to her. */
  read: (book: BookMeta, chapter: number, beat: number, ms: number) => CareEvent[];
  /** Time on a beat after it was counted. It still helps her grow. */
  spend: (book: BookMeta, ms: number) => void;
  go: (book: BookMeta, chapter: number, beat: number, swiped?: boolean) => void;
  open: (book: BookMeta) => void;
  finish: (book: BookMeta) => boolean;
  keep: (kind: KeptKind, at: { book: string; chapter: number; beat: number }, text: string, more?: { note?: string; span?: Span }) => void;
  unkeep: (id: string) => void;
  learn: (w: Omit<Word, 'at'>) => void;
  forget: (word: string) => void;
  take: (i: Owned) => void;
  wear: (i: Item) => void;
  addBook: (b: BookMeta, charge: boolean) => void;
  dropBook: (id: string) => void;
  shelve: (id: string, shelf?: string) => void;
  set: (p: Partial<Data>) => void;
  prefs_: (p: Partial<Prefs>) => void;
  reader_: (p: Partial<Data['reader']>) => void;
  note: (e: Entry, fill?: Record<string, string | number>) => void;
  seen_: (id: string) => void;
  moved: () => void;
  push: (m: Moment) => void;
  subscribe_: (kind: 'reader' | 'plus', yearly: boolean) => void;
  cancelPlan: () => void;
  payShelter: () => void;
  sendAway: () => void;
  adopt: (id: CatId, name: string) => void;
  sitter: (on: boolean) => void;
  indoors: () => void;
  skip: (days: number) => void;
  /** Puts a saved life back. */
  restore: (d: Data) => void;
  reset: () => void;
};
export type Billi = Data & Actions;

const zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''; } catch { return ''; } };
export const southern = () => isSouthern(zone());

/** Her weather on a day. A live reading counts for its own day, its forecast for the week after, and a newer one is asked for when the app opens. */
export function skyOf(s: Data, day = today()): Sky {
  if (s.force) return { weather: s.force };
  if (s.prefs.weather === 'live' && s.live) { const sky = dayKey(new Date(s.live.at)) === day ? s.live.sky : s.live.next?.[day]; if (sky) return sky; }
  return seasonSky(day, s.prefs.weather === 'region' ? s.prefs.region : 'north', southern());
}
export const contextOf = (s: Data): Context => ({
  goal: s.reader.goal, child: s.reader.child, paused: s.plan.kind === 'none',
  rains: (day) => skyOf(s, day).weather === 'rain', coat: s.cat.wear.includes('raincoat'),
  friend: s.friend ? () => !!s.friend?.reads : undefined,
});
/** The next wet day of the coming week, in words, as far as anyone knows. */
export function nextRain(s: Data): string | null {
  for (let i = 1; i < 7; i++) {
    const day = addDays(today(), i), [y, m, d] = day.split('-').map(Number);
    if (skyOf(s, day).weather === 'rain') return i === 1 ? 'tomorrow' : `on ${new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'long' })}`;
  }
  return null;
}
export const startOf = (b: BookMeta, chapter: number) => b.chapterSizes.slice(0, chapter).reduce((a, n) => a + n, 0);
export const lengthOf = (b: BookMeta) => startOf(b, b.chapterSizes.length);
export const usualHour = (s: Data) => { const h = [...s.reader.hours].sort((a, b) => a - b); return h.length ? h[Math.floor(h.length / 2)] : 19; };

/** One line a day. The biggest thing that happened wins. */
function write(s: Data, day: string, e: Entry, fill: Record<string, string | number> = {}): Data['diary'] {
  const held = s.diary.find((d) => d.day === day);
  if (held && entryRank(held.entry) > entryRank(e)) return s.diary;
  return [{ day, entry: e, text: diaryLine(e, day, fill) }, ...s.diary.filter((d) => d.day !== day)].sort((a, b) => b.day.localeCompare(a.day));
}
const id = () => `${now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const begun = (): Progress => ({ chapter: 0, beat: 0, top: 0, beats: 0, ms: 0, swipes: 0, started: now(), last: now() });

export const useBilli = create<Billi>()(persist((set, get) => ({
  ...fresh(),

  begin: ({ age, cat, genre, book, goal }) => set((s) => {
    const day = today(), base = { ...fresh(), prefs: s.prefs, live: s.live };
    const next: Data = {
      ...base, step: 'home', current: book,
      reader: { ...base.reader, age, child: age <= CHILD_AGE, goal, genre },
      cat: { ...base.cat, name: cat, met: day },
      // She spends her first day inside, whatever the weather.
      care: { ...base.care, indoors: true },
      prefs: { ...base.prefs, weather: base.prefs.weather === 'live' && age <= CHILD_AGE ? 'seasons' : base.prefs.weather },
    };
    return { ...next, diary: write(next, day, 'met') };
  }),

  wake: () => set((s) => {
    if (s.step !== 'home') return s;
    const day = today(), gap = daysBetween(s.care.day, day);
    let plan = s.plan;
    const ended = plan.kind !== 'none' && day > plan.until;
    // Real renewals come from the store. Until billing is connected, a paid plan renews by itself.
    if (ended && plan.kind !== 'trial' && !plan.cancelled) {
      let until = plan.until;
      while (until < day) until = addDays(until, plan.yearly ? 365 : 30);
      plan = { ...plan, until };
    } else if (ended) plan = { ...plan, kind: 'none' };
    if (plan.month !== day.slice(0, 7) && plan.kind !== 'trial') plan = { ...plan, month: day.slice(0, 7), used: 0 };
    if (gap <= 0) return plan === s.plan ? s : { plan, moments: plan.kind === 'none' && s.plan.kind !== 'none' ? [...s.moments, { kind: 'trialEnded' }] : s.moments };

    const ctx = contextOf(s), lastPaid = addDays(s.plan.until, 1);
    // Days after a plan ends are paused days: nothing happens to her on them.
    const first = advance(s.care, plan.kind === 'none' && !ctx.paused && lastPaid < day ? lastPaid : day, ctx);
    const rest = advance(first.care, day, { ...ctx, paused: true });
    const care = rest.care, events = first.events, moments: Moment[] = [...s.moments];
    let next: Data = { ...s, care, plan };
    if (events.includes('missed')) next = { ...next, diary: write(next, s.care.day, events.includes('sick') ? 'rain' : 'missed') };
    if (events.includes('shelter')) { next = { ...next, diary: write(next, care.shelterSince!, 'shelter') }; if (care.place === 'shelter') moments.push({ kind: 'shelter' }); }
    if (events.includes('gone')) {
      const last = [...s.kept].reverse().find((k) => k.kind === 'quote');
      next = { ...next, past: [...s.past, { cat: s.cat.id, name: s.cat.name, stage: stageOf(s.care.totalMs), from: s.cat.met, to: day, book: s.current, words: last?.text }] };
      moments.push({ kind: 'gone' });
    }
    if (care.place === 'home' && plan.kind !== 'none') {
      if (care.missed === RULES.askOn) moments.push({ kind: 'ask' });
      else if (gap >= 2) moments.push({ kind: 'back', days: gap });
    }
    if (plan.kind === 'none' && s.plan.kind !== 'none') moments.push({ kind: 'trialEnded' });
    return { ...next, moments, counted: { day, keys: [] } };
  }),

  read: (book, chapter, beat, ms) => {
    get().wake();
    const s = get(), day = today(), key = `${book.id}/${chapter}/${beat}`;
    const keys = s.counted.day === day ? s.counted.keys : [];
    if (s.plan.kind === 'none' || keys.includes(key)) return [];
    const { care, events } = readBeat(s.care, contextOf(s), ms);
    const was = s.books[book.id] ?? begun(), log = s.log[day] ?? { beats: 0, ms: 0 };
    const moments: Moment[] = [...s.moments], gifts = [...s.gifts], badges = [...s.badges];
    let next: Data = {
      ...s, care,
      counted: { day, keys: [...keys, key] },
      books: { ...s.books, [book.id]: { ...was, beats: was.beats + 1, ms: was.ms + ms, last: now() } },
      log: { ...s.log, [day]: { beats: log.beats + 1, ms: log.ms + ms } },
      cat: { ...s.cat, taste: { ...s.cat.taste, [book.genre]: (s.cat.taste[book.genre] ?? 0) + 1 } },
    };
    for (const e of events) {
      if (e === 'safe') {
        next = { ...next, diary: write(next, day, 'safe'), reader: { ...next.reader, hours: [...next.reader.hours, new Date(now()).getHours()].slice(-9) } };
      } else if (e === 'healed') { moments.push({ kind: 'healed' }); next = { ...next, diary: write(next, day, 'healed') }; }
      else if (e === 'grew') { moments.push({ kind: 'grew', stage: stageOf(care.totalMs) as 1 | 2 }); next = { ...next, diary: write(next, day, 'grew') }; }
      else if (e === 'goal') {
        next = { ...next, diary: write(next, day, 'goal', { n: care.beatsToday }) };
        if (care.place === 'home') {
          const gift = giftFor(care.streak);
          gifts.push({ id: gift.id, at: now(), streak: care.streak });
          moments.push({ kind: 'streak', days: care.streak, gift: gift.id });
          next = { ...next, diary: write(next, day, 'gift', { gift: gift.name }) };
          if (gift.id === 'mouse' && !next.owned.includes('mouse')) next = { ...next, owned: [...next.owned, 'mouse'] };
        }
        if ((RULES.badges as readonly number[]).includes(care.streak) && !badges.some((b) => b.days === care.streak)) {
          badges.push({ days: care.streak, at: now() });
          moments.push({ kind: 'badge', days: care.streak });
        }
        // She has to be home before she can bring anything.
      } else if (e === 'cameHome') { moments.splice(s.moments.length, 0, { kind: 'home' }); next = { ...next, diary: write(next, day, 'home') }; }
    }
    set({ ...next, moments, gifts, badges });
    return events;
  },

  spend: (book, ms) => set((s) => {
    const was = s.books[book.id], day = today(), log = s.log[day];
    if (!was || s.plan.kind === 'none' || ms <= 0) return s;
    const totalMs = s.care.totalMs + ms, grew = stageOf(totalMs) > stageOf(s.care.totalMs);
    return {
      care: { ...s.care, totalMs }, books: { ...s.books, [book.id]: { ...was, ms: was.ms + ms } },
      log: log ? { ...s.log, [day]: { ...log, ms: log.ms + ms } } : s.log,
      ...(grew ? { moments: [...s.moments, { kind: 'grew', stage: stageOf(totalMs) as 1 | 2 }], diary: write(s, day, 'grew') } : {}),
    };
  }),
  go: (book, chapter, beat, swiped = false) => set((s) => {
    const was = s.books[book.id] ?? begun(), at = startOf(book, chapter) + beat;
    return { current: book.id, books: { ...s.books, [book.id]: { ...was, chapter, beat, top: Math.max(was.top, at), swipes: was.swipes + (swiped ? 1 : 0), last: now() } } };
  }),
  open: (book) => set((s) => (s.books[book.id] ? { current: book.id } : {
    current: book.id, books: { ...s.books, [book.id]: begun() }, diary: write(s, today(), 'book', { book: book.title }),
  })),
  finish: (book) => {
    const s = get(), p = s.books[book.id];
    if (!p || p.finished) return !!p?.finished;
    // No reward for flicking to the end.
    if (p.beats < lengthOf(book) * 0.5) return false;
    const n = s.done.length;
    set({
      books: { ...s.books, [book.id]: { ...p, finished: now() } }, done: [...s.done, book.id],
      diary: write(s, today(), 'finished', { book: book.title }),
      moments: [...s.moments, { kind: 'finished', book: book.id, first: n === 0 }, ...(n < MEMORIES.length ? [{ kind: 'memory', n } as Moment] : [])],
    });
    return true;
  },

  keep: (kind, at, text, more = {}) => set((s) => {
    const held = kind === 'like' || kind === 'pin' || (kind === 'quote' && !more.span)
      ? s.kept.find((k) => k.kind === kind && !k.span && k.book === at.book && k.chapter === at.chapter && k.beat === at.beat) : undefined;
    if (held) return { kept: s.kept.filter((k) => k !== held) };
    const k: Kept = { id: id(), kind, ...at, text, ...more, at: now() };
    return { kept: [k, ...s.kept], diary: kind === 'quote' ? write(s, today(), 'quote') : s.diary };
  }),
  unkeep: (key) => set((s) => ({ kept: s.kept.filter((k) => k.id !== key) })),
  learn: (w) => set((s) => (s.words.some((x) => x.word === w.word) ? s : { words: [{ ...w, at: now() }, ...s.words], diary: write(s, today(), 'word', { word: w.word }) })),
  forget: (word) => set((s) => ({ words: s.words.filter((w) => w.word !== word) })),

  take: (i) => set((s) => (s.owned.includes(i) ? s : { owned: [...s.owned, i] })),
  wear: (i) => set((s) => {
    const on = s.cat.wear.includes(i);
    const wear = on ? s.cat.wear.filter((w) => w !== i) : [...s.cat.wear.filter((w) => SLOT[w] !== SLOT[i]), i];
    return { cat: { ...s.cat, wear }, diary: on ? s.diary : write(s, today(), 'item', { item: ITEM_NAME[i] }) };
  }),
  addBook: (b, charge) => set((s) => ({
    uploads: [b, ...s.uploads.filter((u) => u.id !== b.id)],
    plan: charge ? { ...s.plan, used: s.plan.used + 1 } : s.plan,
  })),
  dropBook: (key) => set((s) => {
    const books = { ...s.books };
    delete books[key];
    return { uploads: s.uploads.filter((u) => u.id !== key), books, current: s.current === key ? 'alice' : s.current };
  }),
  shelve: (key, shelf) => set((s) => ({
    shelves: shelf && !s.shelves.includes(shelf) ? [...s.shelves, shelf] : s.shelves,
    books: { ...s.books, [key]: { ...(s.books[key] ?? begun()), shelf } },
  })),

  set: (p) => set(p),
  prefs_: (p) => set((s) => ({ prefs: { ...s.prefs, ...p } })),
  reader_: (p) => set((s) => ({ reader: { ...s.reader, ...p } })),
  note: (e, f) => set((s) => ({ diary: write(s, today(), e, f) })),
  seen_: (key) => set((s) => (s.seen.includes(key) ? s : { seen: [...s.seen, key] })),
  moved: () => set((s) => ({ moments: s.moments.slice(1) })),
  push: (m) => set((s) => ({ moments: [...s.moments, m] })),

  subscribe_: (kind, yearly) => set((s) => {
    const day = today();
    return { plan: { kind, yearly, since: day, until: addDays(day, yearly ? 365 : 30), month: day.slice(0, 7), used: s.plan.kind === 'trial' || s.plan.kind === 'none' ? 0 : s.plan.used } };
  }),
  cancelPlan: () => set((s) => ({ plan: { ...s.plan, cancelled: true } })),
  payShelter: () => set((s) => (s.care.place !== 'shelter' ? s : { care: bringHome(s.care, today()), diary: write(s, today(), 'home'), moments: [...s.moments, { kind: 'home' }] })),
  sendAway: () => set((s) => ({ care: sendToShelter(s.care, today()), diary: write(s, today(), 'shelter'), moments: [...s.moments, { kind: 'shelter' }] })),
  adopt: (cat, name) => set((s) => {
    const day = today();
    const next: Data = { ...s, cat: { id: cat, name, wear: [], met: day, taste: {}, shade: '' }, care: { ...newCare(day), indoors: true }, friend: null };
    return { ...next, diary: write(next, day, 'met'), moments: [...s.moments, { kind: 'adopted' }] };
  }),
  sitter: (on) => set((s) => ({ care: { ...s.care, sitter: { ...s.care.sitter, on: on && s.care.sitter.days > 0 } } })),
  indoors: () => set((s) => ({ care: { ...s.care, indoors: true } })),

  skip: (days) => { const n = get().skipped + days; setSkipped(n); set({ skipped: n }); get().wake(); },
  restore: (d) => { setSkipped(d.skipped); set(d); get().wake(); },
  reset: () => { setSkipped(0); set({ ...fresh() }); },
}), {
  name: 'billi', version: 1, storage: createJSONStorage(() => storage),
  partialize: (s) => Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== 'function')) as unknown as Billi,
  merge: (saved, now_) => ({ ...now_, ...(saved ? fit(saved) : {}) }),
  onRehydrateStorage: () => (s) => { if (s) setSkipped(s.skipped); },
}));

export const ITEM_NAME: Record<Owned, string> = {
  scarf: 'a scarf', ribbon: 'a ribbon', hat: 'a straw hat', bobble: 'a bobble hat', raincoat: 'a raincoat', jumper: 'a winter jumper', shades: 'sunglasses', pack: 'a travelling pack',
  mouse: 'a toy mouse', ball: 'a ball of wool', parasol: 'a parasol', cushion: 'a cushion', blanket: 'a blanket',
};
export const giftName = (g: string) => GIFTS.find((x) => x.id === g)!.name;
