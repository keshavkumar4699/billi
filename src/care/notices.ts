import { RULES, addDays, dayKey, daysBetween, type Care, type Goal } from './engine.ts';

/**
 * Every notification the app would send if the reader didn't come back,
 * worked out ahead of time so the phone can deliver them without a server.
 */
export type Notice = { key: string; at: Date; body: string; rank: number; always?: boolean };
export type Reader = {
  cat: string; child: boolean; goal: Goal; care: Care;
  /** The hour they usually read. */
  hour: number;
  quiet: { from: number; to: number };
  plan: { kind: 'trial' | 'reader' | 'plus' | 'none'; until: string; cancelled?: boolean };
};

const inQuiet = (h: number, q: Reader['quiet']) => (q.from === q.to ? false : q.from < q.to ? h >= q.from && h < q.to : h >= q.from || h < q.to);
/** The hour, or the end of quiet hours when it falls inside them. */
export const awake = (h: number, q: Reader['quiet']) => (inQuiet(h, q) ? q.to : h);

const when = (day: string, hour: number) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d, hour, 10); };

export function planNotices(r: Reader, now: Date): Notice[] {
  const today = dayKey(now), { care, cat, quiet } = r, hour = awake(r.hour, quiet), morning = awake(9, quiet);
  const out: Notice[] = [];
  const add = (key: string, day: string, h: number, rank: number, body: string, always = false) => {
    const at = when(day, h);
    if (at > now) out.push({ key, at, body, rank, always });
  };
  const paused = r.plan.kind === 'none';
  // With the sitter on, hunger waits until the banked days run out.
  const sitter = care.sitter.on ? care.sitter.days : 0;
  const safeToday = care.beatsToday >= RULES.safeBeats;
  /** The day on which she has gone n days without food. */
  const hungryDay = (n: number) => addDays(today, n - care.missed - 1 + (safeToday ? 1 : 0) + sitter);
  const planEnds = paused ? today : r.plan.until;
  /** A lapsed plan pauses her, so nothing bad is announced after it. */
  const counts = (day: string) => !paused && ((r.plan.kind !== 'trial' && !r.plan.cancelled) || day <= planEnds);

  if (care.place === 'home') {
    const first = hungryDay(Math.max(1, care.missed + 1));
    if (care.missed < 5 && counts(first)) add('waiting', first, hour, 3, `${cat} is waiting by your book.`);
    const six = hungryDay(6);
    if (care.missed < 6 && counts(six)) add('weak', six, hour, 6, r.child ? `${cat} is very tired. Tomorrow she’ll rest at the shelter until you’re back.` : `${cat} is very weak. She goes to the shelter tomorrow, where a daily fee applies. Send her now?`);
    const gone = addDays(hungryDay(RULES.shelterOn), 1);
    if (counts(gone)) add('shelter', gone, morning, 7, r.child ? `${cat} is safe at the shelter. Read for 3 days to bring her home.` : `${cat} is safe at the shelter.`);
    if (!r.child && counts(addDays(gone, RULES.shelterDaysMax - 7))) add('loss', addDays(gone, RULES.shelterDaysMax - 7), morning, 9, `${cat} can only wait one more week.`, true);
    if (sitter > 0 && counts(addDays(today, sitter + (safeToday ? 1 : 0)))) add('sitterDone', addDays(today, sitter + (safeToday ? 1 : 0)), morning, 4, `The sitter’s last day is over. ${cat} is looking for you now.`);
    if (care.streak >= 3 && care.beatsToday < r.goal) add('streak', addDays(today, 1), morning, 2, `Your ${care.streak}-day streak has ended. ${cat} kept your page.`);
  } else if (care.place === 'shelter' && !r.child && !paused) {
    const left = RULES.shelterDaysMax - daysBetween(care.shelterSince!, today);
    if (left > 7) add('loss', addDays(today, left - 7), morning, 9, `${cat} can only wait one more week.`, true);
  }

  if (r.plan.kind === 'trial') add('trialEnds', r.plan.until, morning, 5, `Your trial ends today. ${cat} will sleep until you choose a plan. Nothing bad happens to her.`);
  if (r.plan.kind === 'reader' || r.plan.kind === 'plus') add('renews', addDays(r.plan.until, -3), morning, 5, r.plan.cancelled ? `Your plan ends in 3 days. ${cat} will sleep until you choose one again.` : 'Your plan renews in 3 days.');

  // One a day, and the most important one wins. The loss warning is always sent.
  const best = new Map<string, Notice>();
  for (const n of out) {
    if (n.always) { best.set(`${n.key}!`, n); continue; }
    const day = dayKey(n.at), held = best.get(day);
    if (!held || n.rank > held.rank) best.set(day, n);
  }
  return [...best.values()].sort((a, b) => +a.at - +b.at);
}
