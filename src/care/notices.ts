import { RULES, addDays, advance, dayKey, daysBetween, type Care, type Context } from './engine.ts';

/**
 * Every notification the app would send if the reader didn't come back,
 * worked out ahead of time so the phone can deliver them without a server.
 */
export type Notice = { key: string; at: Date; body: string; rank: number; always?: boolean };
export type Reader = {
  cat: string; care: Care;
  /** What the care rules need to know: the goal, child mode, today's weather and her companion. */
  ctx: Omit<Context, 'paused'>;
  /** The hour they usually read. */
  hour: number;
  quiet: { from: number; to: number };
  plan: { kind: 'trial' | 'reader' | 'plus' | 'none'; until: string; cancelled?: boolean };
  /** Messages that have already gone out, each with its day. */
  sent?: Record<string, string>;
};

const inQuiet = (h: number, q: Reader['quiet']) => (q.from === q.to ? false : q.from < q.to ? h >= q.from && h < q.to : h >= q.from || h < q.to);
/** The hour, or the end of quiet hours when it falls inside them. */
export const awake = (h: number, q: Reader['quiet']) => (inQuiet(h, q) ? q.to : h);

const when = (day: string, hour: number) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d, hour, 10); };
const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;
/** Her last day at the shelter is the thirtieth, and the reader hears about it a week before. */
const WEEK = 7, AHEAD = 70;

/**
 * Lives the coming days as the care rules would if nobody read, and writes down what the reader should hear about.
 * Day n of hunger is the day on which she has n missed days.
 */
export function planNotices(r: Reader, now: Date): Notice[] {
  const today = dayKey(now), { cat, quiet, plan } = r, { child, friend } = r.ctx, hour = awake(r.hour, quiet), morning = awake(9, quiet);
  const out: Notice[] = [];
  const add = (key: string, day: string, h: number, rank: number, body: string, always = false) => {
    const at = when(day, h);
    if (at > now) out.push({ key, at, body, rank, always });
  };
  const renews = (plan.kind === 'reader' || plan.kind === 'plus') && !plan.cancelled;
  /** A lapsed plan pauses her, so nothing bad happens, or is announced, after it. */
  const paused = (day: string) => plan.kind === 'none' || (!renews && day > plan.until);
  /** Said only once while they are away. */
  const said = (key: string) => !!r.sent?.[key] && daysBetween(r.sent[key], today) < WEEK;

  let care = r.care;
  for (let i = 0; i < AHEAD && care.place !== 'gone'; i++) {
    const day = care.day;
    if (care.place === 'home' && !paused(day) && care.beatsToday < RULES.safeBeats && !friend?.(day)) {
      if (care.missed === 1 && care.missedOn === day) add('waiting', day, hour, 3, `${cat} is waiting by your book.`);
      if (care.missed === RULES.askOn) add('weak', day, hour, 6, child ? `${cat} is very tired. Tomorrow she’ll rest at the shelter until you’re back.` : `${cat} is very weak. She goes to the shelter tomorrow, where a daily fee applies. Send her now?`);
      // The sitter is offered after the first day, before she gets weak, and the reader decides.
      if (!friend && care.missed >= 2 && care.missed < RULES.weakFrom && care.sitter.days > 0 && !care.sitter.on && !said('sitterOffer')) add('sitterOffer', day, hour, 3, `You have ${days(care.sitter.days)} of sitting saved. Shall someone read to ${cat} while you’re away?`);
    }
    const before = care, next = advance(care, addDays(day, 1), { ...r.ctx, paused: paused(day), raining: i === 0 && r.ctx.raining });
    care = next.care;
    const tomorrow = care.day, had = (e: (typeof next.events)[number]) => next.events.includes(e);
    if (paused(tomorrow)) continue;
    if (had('sick')) add('sick', tomorrow, morning, 4, `${cat} caught a cold in the rain. Five beats make her well again.`);
    if (had('shelter')) add('shelter', tomorrow, morning, 7, child ? `${cat} is safe at the shelter. Read for 3 days to bring her home.` : `${cat} is safe at the shelter.`);
    if (had('streakBroken')) add('streak', tomorrow, morning, 2, `Your ${before.streak}-day streak has ended. ${cat} kept your page.`);
    if (had('sitterUsed') && !care.sitter.days) add('sitterDone', tomorrow, morning, 4, `The sitter’s last day is over. ${cat} is looking for you now.`);
    else if (had('sitterUsed') && !said('sitterStarts')) add('sitterStarts', tomorrow, morning, 4, `The sitter has started. ${cat} was read to yesterday, and ${days(care.sitter.days)} ${care.sitter.days === 1 ? 'is' : 'are'} left.`);
    if (care.place === 'shelter' && !child && daysBetween(care.shelterSince!, tomorrow) === RULES.shelterDaysMax - WEEK) add('loss', tomorrow, morning, 9, `${cat} can only wait one more week.`, true);
  }

  if (plan.kind === 'trial') {
    const from = addDays(plan.until, -RULES.trialDays), begun = `Your ${RULES.trialDays} free days have started. ${cat} is ready for a story.`;
    // On the first evening, or the next morning when they met later than that.
    if (!r.sent?.trialStarts) { if (when(from, hour) > now) add('trialStarts', from, hour, 1, begun); else add('trialStarts', addDays(from, 1), morning, 1, begun); }
    add('trialEnds', plan.until, morning, 5, `Your trial ends today. ${cat} will sleep until you choose a plan. Nothing bad happens to her.`);
  }
  if (plan.kind === 'reader' || plan.kind === 'plus') {
    add('renews', addDays(plan.until, -3), morning, 5, plan.cancelled ? `Your plan ends in 3 days. ${cat} will sleep until you choose one again.` : 'Your plan renews in 3 days.');
    if (plan.cancelled) add('lapsed', addDays(plan.until, 1), morning, 5, `Your plan has ended. ${cat} is asleep, safe and warm, until you choose one again.`);
  }
  return onePerDay(out, r.sent);
}

/** One a day, and the most important one wins. What has already gone out today counts too. The loss warning is always sent. */
function onePerDay(list: Notice[], sent: Record<string, string> = {}): Notice[] {
  const best = new Map<string, Notice>(), used = new Set(Object.values(sent));
  for (const n of list) {
    if (n.always) { best.set(`${n.key}!`, n); continue; }
    const day = dayKey(n.at), held = best.get(day);
    if (!used.has(day) && (!held || n.rank > held.rank)) best.set(day, n);
  }
  const once = new Set<string>();
  return [...best.values()].sort((a, b) => +a.at - +b.at).filter((n) => !once.has(n.key) && once.add(n.key));
}
