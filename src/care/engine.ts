/**
 * The rules that keep her alive, from "Cat care" in the product spec.
 * Everything here is pure: state in, state and events out.
 */

export const RULES = {
  /** Beats in a day that keep her safe. */
  safeBeats: 5,
  goals: [20, 40, 80] as const,
  weakFrom: 4,
  askOn: 6,
  shelterOn: 7,
  /** Adults only: after this many shelter days she is gone. */
  shelterDaysMax: 30,
  /** Child mode: days of met goals that bring her home, with no fee. */
  childGoalDays: 3,
  shyDays: 3,
  sitterBeats: 180,
  sitterMax: 5,
  sitterStarter: 2,
  trialDays: 3,
  /** Days of reading together before she sits right beside the words. */
  trustDays: 21,
  badges: [7, 30, 100, 200, 365] as const,
  /** Reading time that makes her a young cat, then a grown one. */
  growthMs: [15 * 60_000, 2 * 60 * 60_000] as const,
};

export type Goal = (typeof RULES.goals)[number];
export type Stage = 0 | 1 | 2;

export type Care = {
  /** The local day the counters belong to, as YYYY-MM-DD. */
  day: string;
  beatsToday: number;
  missed: number;
  /** The morning on which that number last went up. */
  missedOn: string | null;
  streak: number;
  bestStreak: number;
  place: 'home' | 'shelter' | 'gone';
  shelterSince: string | null;
  childGoalDays: number;
  shyUntil: string | null;
  sick: boolean;
  /** Missed days that came from rain. Reading her well takes them back. */
  rainDebt: number;
  /** Brought in from the weather by the reader, or only just home. She stays in until they are back. */
  indoors: boolean;
  /** Days saved, beats towards the next one, and days used so far. */
  sitter: { on: boolean; days: number; extra: number; used?: number };
  totalBeats: number;
  totalMs: number;
};

export type Context = {
  goal: Goal;
  child: boolean;
  /** The plan has lapsed: no hunger, no fees, no loss. */
  paused: boolean;
  /** True for a day on which it rains where she is. */
  rains: (day: string) => boolean;
  coat: boolean;
  /** Her companion's reader: true for a day on which they read enough for both cats. Left out when she has no companion. */
  friend?: (day: string) => boolean;
};

export type CareEvent =
  | 'safe' | 'half' | 'goal' | 'healed' | 'sitterBanked' | 'grew'
  | 'missed' | 'sitterUsed' | 'sick' | 'streakBroken' | 'shelter' | 'cameHome' | 'gone';

export type Step = { care: Care; events: CareEvent[] };

const DAY = 86_400_000;
const at = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (day: string, n: number) => new Date(at(day) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((at(to) - at(from)) / DAY);

export function newCare(day: string): Care {
  return {
    day, beatsToday: 0, missed: 0, missedOn: null, streak: 0, bestStreak: 0,
    place: 'home', shelterSince: null, childGoalDays: 0, shyUntil: null,
    sick: false, rainDebt: 0, indoors: false,
    sitter: { on: false, days: RULES.sitterStarter, extra: 0 },
    totalBeats: 0, totalMs: 0,
  };
}

export const stageOf = (totalMs: number): Stage =>
  totalMs >= RULES.growthMs[1] ? 2 : totalMs >= RULES.growthMs[0] ? 1 : 0;

export const goalShare = (c: Care, goal: Goal) => Math.min(1, c.beatsToday / goal);

export type Condition = 'thriving' | 'hungry' | 'weak';
/** Five beats get her back on her feet for the day, though only a full goal clears the days she missed. */
export const condition = (c: Care): Condition =>
  !c.missed || c.beatsToday >= RULES.safeBeats ? 'thriving' : c.missed >= RULES.weakFrom ? 'weak' : 'hungry';

/** One beat that stayed on screen long enough to be read. */
export function readBeat(before: Care, ctx: Context, ms: number): Step {
  const events: CareEvent[] = [];
  const c: Care = {
    ...before,
    sitter: { ...before.sitter },
    beatsToday: before.beatsToday + 1,
    totalBeats: before.totalBeats + 1,
    totalMs: before.totalMs + ms,
  };
  if (stageOf(c.totalMs) > stageOf(before.totalMs)) events.push('grew');

  if (c.beatsToday === RULES.safeBeats) {
    events.push('safe');
    if (c.sick) {
      c.sick = false;
      c.missed = Math.max(0, c.missed - c.rainDebt);
      c.rainDebt = 0;
      events.push('healed');
    }
  }
  if (c.beatsToday === ctx.goal / 2) events.push('half');
  if (c.beatsToday === ctx.goal) {
    events.push('goal');
    c.streak += 1;
    c.bestStreak = Math.max(c.bestStreak, c.streak);
    if (c.place === 'home') {
      c.missed = 0;
      c.rainDebt = 0;
    } else if (c.place === 'shelter' && ctx.child) {
      c.childGoalDays += 1;
      if (c.childGoalDays >= RULES.childGoalDays) {
        Object.assign(c, home(c, c.day));
        events.push('cameHome');
      }
    }
  }
  if (c.beatsToday > ctx.goal) {
    c.sitter.extra += 1;
    if (c.sitter.extra >= RULES.sitterBeats) {
      c.sitter.extra = 0;
      if (c.sitter.days < RULES.sitterMax) {
        c.sitter.days += 1;
        events.push('sitterBanked');
      }
    }
  }
  return { care: c, events };
}

/** Closes every day between the last visit and today. */
export function advance(before: Care, today: string, ctx: Context): Step {
  const gap = daysBetween(before.day, today);
  // A clock set backwards never takes anything away from her.
  if (gap <= 0) return { care: before, events: [] };

  const events: CareEvent[] = [];
  let care = before;
  for (let i = 0; i < gap; i++) {
    const night = closeDay(care, ctx);
    care = night.care;
    events.push(...night.events);
  }
  return { care: { ...care, indoors: false }, events };
}

/** One night, with the reader still away in the morning. */
export function closeDay(before: Care, ctx: Context): Step {
  const events: CareEvent[] = [], c: Care = { ...before, sitter: { ...before.sitter } }, nextDay = addDays(c.day, 1);
  if (c.beatsToday < ctx.goal) {
    if (c.streak > 0) events.push('streakBroken');
    c.streak = 0;
  }
  if (ctx.paused) {
    if (c.shelterSince) c.shelterSince = addDays(c.shelterSince, 1);
  } else if (c.place === 'home') {
    closeHomeDay(c, ctx, ctx.rains(c.day) && !ctx.coat && !c.indoors, events);
    if (c.missed >= RULES.shelterOn) {
      Object.assign(c, sendToShelter(c, nextDay));
      events.push('shelter');
    }
  } else if (c.place === 'shelter' && !ctx.child && daysBetween(c.shelterSince!, nextDay) >= RULES.shelterDaysMax) {
    c.place = 'gone';
    events.push('gone');
  }
  c.day = nextDay;
  c.beatsToday = 0;
  return { care: c, events };
}

function closeHomeDay(c: Care, ctx: Context, leftInRain: boolean, events: CareEvent[]) {
  // Either reader keeps both cats safe.
  if (c.beatsToday >= RULES.safeBeats || ctx.friend?.(c.day)) return;
  // The sitter is only for a cat without a companion.
  if (!ctx.friend && c.sitter.on && c.sitter.days > 0) {
    c.sitter.days -= 1;
    c.sitter.used = (c.sitter.used ?? 0) + 1;
    if (c.sitter.days === 0) c.sitter.on = false;
    events.push('sitterUsed');
    return;
  }
  c.missed += 1;
  c.missedOn = addDays(c.day, 1);
  events.push('missed');
  if (leftInRain) {
    // Rain never takes her past the day on which the reader is asked.
    if (c.missed < RULES.askOn) { c.missed += 1; c.rainDebt += 1; }
    if (!c.sick) events.push('sick');
    c.sick = true;
  }
}

export function sendToShelter(c: Care, day: string): Care {
  return { ...c, place: 'shelter', missed: RULES.shelterOn, shelterSince: day, childGoalDays: 0, sick: false, rainDebt: 0 };
}

function home(c: Care, day: string): Partial<Care> {
  return { ...c, place: 'home', missed: 0, shelterSince: null, childGoalDays: 0, indoors: true, shyUntil: addDays(day, RULES.shyDays) };
}

export const bringHome = (c: Care, day: string): Care => ({ ...c, ...home(c, day) });

/** The day she arrives counts as the first day. */
export const shelterDays = (c: Care, today: string) =>
  c.place === 'shelter' && c.shelterSince ? Math.max(1, daysBetween(c.shelterSince, today) + 1) : 0;

/** Adults only: the days she can still wait there, today included. */
export const daysLeft = (c: Care, today: string) => (c.place === 'shelter' && c.shelterSince ? Math.max(0, RULES.shelterDaysMax - daysBetween(c.shelterSince, today)) : 0);

/** 20 cents a day, fitted to Apple's price steps: $0.29 for one day, $5.99 at most. */
export const shelterFee = (days: number) =>
  days <= 1 ? 0.29 : Math.min(5.99, Math.round(days * 20 - 1) / 100);

export const isShy = (c: Care, today: string) => !!c.shyUntil && today < c.shyUntil;

/** How close she comes: 0 keeps her distance, 1 is right beside the words. It grows over weeks of reading, and the shelter takes her back to the start for a few days. */
export const closeness = (c: Care, today: string, daysRead: number) => (isShy(c, today) ? 0 : Math.max(0, Math.min(1, daysRead / RULES.trustDays)));

/** Small hearts in the Cat tab. Nothing here can be bought or spent. */
export function happiness(c: Care, goal: Goal, o: { dressed: boolean; toy: boolean; spring: boolean; raining: boolean }): number {
  if (c.place !== 'home') return 0;
  const read = c.beatsToday >= RULES.safeBeats;
  let n = 1;
  if (read) n += o.raining ? 2 : 1;
  if (goalShare(c, goal) >= 1) n += 1;
  if (o.dressed) n += 1;
  if (o.toy) n += 1;
  if (o.spring) n += 1;
  if (c.missed > 0 && !read) n -= 1;
  if (c.sick) n -= 1;
  return Math.max(0, Math.min(5, n));
}
