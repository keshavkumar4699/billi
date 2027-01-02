import { describe, expect, it } from 'vitest';
import { addDays, advance, dayKey, newCare, type Care } from './engine';
import { awake, planNotices, type Reader } from './notices';
import { REGIONS, daySky, liveSky, seasonSky } from './sky';
import { MEMORIES, diaryLine, traitsOf } from './lore';

const noon = new Date(2027, 0, 10, 12, 0), D = '2027-01-10';
const reader = (care: Partial<Care> = {}, more: Partial<Omit<Reader, 'ctx'>> = {}, ctx: Partial<Reader['ctx']> = {}): Reader => ({
  cat: 'Miso', hour: 19, quiet: { from: 22, to: 8 }, ctx: { goal: 20, child: false, rains: () => false, coat: false, ...ctx },
  care: { ...newCare(D), ...care }, plan: { kind: 'reader', until: '2027-12-31' }, ...more,
});
const plan = (r: Reader, at = noon) => planNotices(r, at);
const keys = (r: Reader, at = noon) => plan(r, at).map((n) => `${n.key} ${n.at.getMonth() + 1}/${n.at.getDate()}`);
const say = (r: Reader, key: string, at = noon) => plan(r, at).find((n) => n.key === key)?.body;
const fed = { beatsToday: 20 };

describe('11.4 Hunger is told on day 1 and day 6, the shelter on day 7, and the loss a week before', () => {
  it('on those days and no others', () => {
    // Day n is the day on which she has n missed days. Today she was read to, so the 11th is the first day missed.
    expect(keys(reader(fed))).toEqual(['waiting 1/12', 'sitterOffer 1/13', 'weak 1/17', 'shelter 1/18', 'loss 2/10', 'renews 12/28']);
    expect(keys(reader())[0]).toBe('waiting 1/11');
  });
  it('in step with the care rules, day for day', () => {
    const r = reader(fed), on = (key: string) => dayKey(plan(r).find((n) => n.key === key)!.at), ctx = { ...r.ctx, paused: false }, state = (day: string) => advance(r.care, day, ctx).care;
    expect(state(on('waiting')).missed).toBe(1);
    expect(state(on('weak'))).toMatchObject({ missed: 6, place: 'home' });
    expect(state(on('shelter'))).toMatchObject({ place: 'shelter', shelterSince: on('shelter') });
    expect(state(addDays(on('loss'), 6)).place).toBe('shelter');
    expect(state(addDays(on('loss'), 7)).place).toBe('gone');
  });
  it('nothing between day 1 and day 6, and nothing for a day she has already been read to', () => {
    expect(keys(reader({ missed: 2, sitter: { on: false, days: 0, extra: 0 } }))[0]).toBe('weak 1/14');
    expect(keys(reader({ missed: 1, missedOn: D, beatsToday: 5, sitter: { on: false, days: 0, extra: 0 } }))[0]).toBe('weak 1/16');
    expect(keys(reader({ missed: 1, missedOn: D }))[0]).toBe('waiting 1/10');
  });
  it('day 1 isn’t repeated to someone who reads a little every day but never clears the day they missed', () => {
    expect(keys(reader({ missed: 1, missedOn: '2027-01-06' })).join()).not.toContain('waiting');
  });
  it('the loss warning is for adults only', () => { expect(keys(reader(fed, {}, { child: true })).join()).not.toContain('loss'); });
});

describe('11.2 One push a day, except for failures and the loss warning', () => {
  it('whatever happens to her', () => {
    for (const care of [{}, fed, { streak: 9 }, { missed: 3 }, { missed: 6 }, { sitter: { on: true, days: 2, extra: 0 } }]) {
      for (const kind of ['trial', 'reader'] as const) {
        const list = plan(reader(care, { plan: { kind, until: kind === 'trial' ? '2027-01-13' : '2027-01-14' } })).filter((n) => !n.always), days = list.map((n) => dayKey(n.at));
        expect(new Set(days).size).toBe(days.length);
        expect(new Set(list.map((n) => n.key)).size).toBe(list.length);
      }
    }
  });
  it('the loss warning comes on top, even on a day with another message', () => { const r = reader(fed), day = plan(r).find((n) => n.key === 'loss')!; expect(day.always).toBe(true); expect(keys(reader(fed, { plan: { kind: 'reader', until: addDays(dayKey(day.at), 3) } }))).toEqual(expect.arrayContaining(['loss 2/10', 'renews 2/10'])); });
  it('what has already gone out today counts', () => {
    expect(keys(reader({ missed: 1, missedOn: D }, { sent: { ready: D } }))[0]).not.toBe('waiting 1/10');
    expect(keys(reader({ missed: 1, missedOn: D }, { sent: { ready: '2027-01-09' } }))[0]).toBe('waiting 1/10');
  });
});

describe('11.3 Quiet hours are respected', () => {
  it('a message that falls inside them waits until they end', () => {
    expect(awake(23, { from: 22, to: 8 })).toBe(8);
    expect(awake(3, { from: 22, to: 8 })).toBe(8);
    expect(awake(21, { from: 22, to: 8 })).toBe(21);
    for (const n of plan(reader({}, { hour: 23 }))) { expect(n.at.getHours()).toBeGreaterThanOrEqual(8); expect(n.at.getHours()).toBeLessThan(22); }
  });
});

describe('12.1 What she says to an adult, word for word', () => {
  it('on day 1, day 6, day 7 and a week before the loss', () => {
    const r = reader();
    expect(say(r, 'waiting')).toBe('Miso is waiting by your book.');
    expect(say(r, 'weak')).toBe('Miso is very weak. She goes to the shelter tomorrow, where a daily fee applies. Send her now?');
    expect(say(r, 'shelter')).toBe('Miso is safe at the shelter.');
    expect(say(r, 'loss')).toBe('Miso can only wait one more week.');
  });
});

describe('12.2 What she says in child mode, word for word', () => {
  it('with no fee and no loss', () => {
    const r = reader({}, {}, { child: true });
    expect(say(r, 'waiting')).toBe('Miso is waiting by your book.');
    expect(say(r, 'weak')).toBe('Miso is very tired. Tomorrow she’ll rest at the shelter until you’re back.');
    expect(say(r, 'shelter')).toBe('Miso is safe at the shelter. Read for 3 days to bring her home.');
    expect(say(r, 'loss')).toBeUndefined();
    expect(plan(r).map((n) => n.body).join(' ')).not.toMatch(/fee|week|pay|die/);
  });
});

describe('11.5 The trial is told on day 1 and at its end, a plan 3 days before it renews and when it lapses', () => {
  const trial = { kind: 'trial', until: '2027-01-13' } as const;
  it('the trial', () => {
    expect(keys(reader(fed, { plan: trial }))).toEqual(['trialStarts 1/10', 'waiting 1/12', 'trialEnds 1/13']);
    // Met after the usual hour: the next morning. It is never said twice.
    const late = new Date(2027, 0, 10, 20, 30), early = new Date(2027, 0, 11, 8, 30);
    expect(keys(reader(fed, { plan: trial }), late)[0]).toBe('trialStarts 1/11');
    expect(keys(reader({ day: '2027-01-11' }, { plan: trial }), early)[0]).toBe('trialStarts 1/11');
    expect(keys(reader({ day: '2027-01-11' }, { plan: trial, sent: { trialStarts: D } }), early)[0]).toBe('waiting 1/12');
  });
  it('a plan', () => {
    expect(say(reader(), 'renews')).toBe('Your plan renews in 3 days.');
    const r = reader(fed, { plan: { kind: 'plus', until: '2027-01-15', cancelled: true } });
    expect(say(r, 'renews')).toMatch(/ends in 3 days/);
    expect(keys(r)).toContain('lapsed 1/16');
  });
  it('nothing bad is told once it has lapsed', () => {
    expect(keys(reader({ missed: 3 }, { plan: { kind: 'none', until: '2027-01-01' } }))).toEqual([]);
    expect(keys(reader({ missed: 2, sitter: { on: false, days: 0, extra: 0 } }, { plan: { kind: 'plus', until: '2027-01-12', cancelled: true } })).map((k) => k.split(' ')[0])).toEqual(['lapsed']);
  });
});

describe('11.6 The sitter, a broken streak, and the weather only when it makes her ill', () => {
  it('offer the sitter when she has been missed for two days, and only to a cat without a companion', () => {
    const saved = { ...fed, sitter: { on: false, days: 2, extra: 0 } };
    expect(keys(reader(saved))).toEqual(expect.arrayContaining(['waiting 1/12', 'sitterOffer 1/13', 'weak 1/17']));
    expect(keys(reader({ ...saved, missed: 2, beatsToday: 0 }, { sent: { sitterOffer: '2027-01-09' } })).join()).not.toContain('sitterOffer');
    expect(keys(reader(saved, {}, { friend: () => false })).join()).not.toContain('sitter');
  });
  it('say when the sitter starts and when the days run out, and hunger waits until then', () => {
    expect(keys(reader({ ...fed, sitter: { on: true, days: 2, extra: 0 } }))).toEqual(['sitterStarts 1/12', 'sitterDone 1/13', 'waiting 1/14', 'weak 1/19', 'shelter 1/20', 'loss 2/12', 'renews 12/28']);
  });
  it('say when a streak breaks', () => {
    // Fed, but not full, so there is no hunger to report that day.
    expect(say(reader({ beatsToday: 6, streak: 4 }), 'streak')).toBe('Your 4-day streak has ended. Miso kept your page.');
    expect(keys(reader({ beatsToday: 6, streak: 4 }))[0]).toBe('streak 1/11');
  });
  it('mention the weather only when it makes her ill', () => {
    const wet = { rains: () => true };
    expect(keys(reader({}, {}, wet))[0]).toBe('sick 1/11');
    expect(keys(reader({ indoors: true }, {}, wet)).join()).not.toContain('sick');
    // One rainy week brings one cold, and one message about it.
    expect(keys(reader({}, {}, wet)).filter((k) => k.startsWith('sick'))).toHaveLength(1);
    expect(keys(reader({}, {}, { ...wet, coat: true })).join()).not.toContain('sick');
  });
  it('stay silent while a companion’s reader looks after her', () => { expect(keys(reader({}, {}, { friend: () => true }))).toEqual(['renews 12/28']); });
});

describe('7.2 Without her reader’s place, she has mild seasons of her own', () => {
  it('gives every region twelve months', () => { for (const r of REGIONS) expect(r.months, r.id).toMatch(/^[wpscr]{12}$/); });
  it('is the same all day, and wet about half the time in the monsoon', () => {
    const july = Array.from({ length: 31 }, (_, i) => seasonSky(`2027-07-${String(i + 1).padStart(2, '0')}`, 'north-india').weather);
    expect(seasonSky('2027-07-04', 'north-india')).toEqual(seasonSky('2027-07-04', 'north-india'));
    const wet = july.filter((w) => w === 'rain').length;
    expect(wet).toBeGreaterThan(8); expect(wet).toBeLessThan(24);
  });
  it('turns the seasons round in the south', () => {
    const count = (south: boolean) => Array.from({ length: 28 }, (_, i) => seasonSky(`2027-01-${String(i + 1).padStart(2, '0')}`, 'north', south).weather).filter((w) => w === 'summer').length;
    expect(count(false)).toBe(0); expect(count(true)).toBeGreaterThan(20);
  });
});

describe('7.3 In child mode a parent picks the region', () => {
  it('and its rainy season is hers', () => { const wet = (region: (typeof REGIONS)[number]['id']) => Array.from({ length: 31 }, (_, i) => seasonSky(`2027-07-${String(i + 1).padStart(2, '0')}`, region).weather).filter((w) => w === 'rain').length; expect(wet('north-india')).toBeGreaterThan(wet('middle-east') + 5); });
});

describe('7.1 Live weather becomes one of her five kinds', () => {
  it('from what the weather service says', () => {
    expect(liveSky(63, 18, 7, false).weather).toBe('rain');
    expect(liveSky(73, 0, 1, false).weather).toBe('winter');
    expect(liveSky(0, 34, 6, false).weather).toBe('summer');
    expect(liveSky(1, 18, 4, false).weather).toBe('spring');
    expect(liveSky(1, 18, 4, true).weather).toBe('clear');
  });
  it('a shower doesn’t make the whole day a rainy one', () => { expect(daySky(61, 15, 2, 7, false).weather).toBe('clear'); expect(daySky(61, 15, 3, 7, false).weather).toBe('rain'); });
});

describe('6.2 What she hears shapes her: mysteries make her inquisitive, poetry dreamy', () => {
  it('by what was read most', () => {
    expect(traitsOf({ mystery: 40, poetry: 90, science: 3 }).map((t) => t.word)).toEqual(['Dreamy', 'Inquisitive']);
  });
});

describe('6.6 She keeps a diary', () => {
  it('in whole sentences', () => { expect(diaryLine('goal', '2027-01-10', { n: 20 })).not.toContain('{'); });
});

describe('1.4 Her past comes in pieces, and the laboratory is only hinted at', () => {
  it('nothing cruel is ever named', () => { expect(MEMORIES.length).toBeGreaterThanOrEqual(8); for (const m of MEMORIES) expect(`${m.title} ${m.text}`).not.toMatch(/needle|syringe|inject|experiment|scalpel|blood|knife|surger|pain|hurt|electr|kill|dead|died/i); });
});
