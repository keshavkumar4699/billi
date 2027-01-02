import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SCENES } from '../cat/scenes';
import { useBilli } from '../state/store';
import { buzz } from './buzz';

const phone = vi.hoisted(() => ({ os: 'ios', taps: [] as [number, string][], long: [] as number[], t0: 0 }));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('react-native', () => ({ Platform: { get OS() { return phone.os; } }, Vibration: { vibrate: (ms: number) => phone.long.push(ms) } }));
vi.mock('expo-haptics', () => ({ ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy', Soft: 'soft' }, impactAsync: async (s: string) => { phone.taps.push([Date.now() - phone.t0, s]); } }));

const s = () => useBilli.getState();
const begin = (age: number) => { s().reset(); s().begin({ age, cat: 'Miso', genre: 'fantasy', book: 'alice', goal: 20 }); };
/** What the reader feels for a pattern: when, and how strong. */
const feel = (name: string) => { phone.taps = []; phone.long = []; phone.t0 = Date.now(); buzz(name); vi.runAllTimers(); return phone.taps; };
beforeEach(() => { vi.useFakeTimers(); phone.os = 'ios'; begin(30); });

describe('13.3 Each row of the vibration table', () => {
  const quick = (list: [number, string][], ms: number) => list.every(([t], i) => !i || t - list[i - 1][0] <= ms);
  it('tap on the cat: one light tap', () => { expect(feel('tap')).toEqual([[0, 'light']]); });
  it('tickle: a quick, light pattern', () => { const f = feel('tickle'); expect(f.length).toBeGreaterThan(2); expect(quick(f, 100)).toBe(true); expect(f.every(([, k]) => k === 'light' || k === 'soft')).toBe(true); });
  it('purr: a slow, low pulse', () => { const f = feel('purr'); expect(f.length).toBeGreaterThan(3); for (let i = 1; i < f.length; i++) expect(f[i][0] - f[i - 1][0]).toBeGreaterThan(200); expect(f.every(([, k]) => k === 'soft')).toBe(true); });
  it('hungry: three short taps', () => { const f = feel('mew'); expect(f).toHaveLength(3); expect(quick(f, 200)).toBe(true); });
  it('streak gift: a gentle double tap', () => { expect(feel('double').map(([, k]) => k)).toEqual(['soft', 'soft']); });
  it('lab memory: one long, low pulse', () => { const f = feel('long'); expect(quick(f, 60)).toBe(true); expect(f.at(-1)![0]).toBeGreaterThan(200); phone.os = 'android'; feel('long'); expect(phone.taps).toEqual([]); expect(phone.long).toEqual([420]); });
  it('shelter fee paid: one firm tap', () => { expect(feel('firm')).toEqual([[0, 'heavy']]); });
  it('new cat adopted: three rising taps', () => { expect(feel('rise').map(([, k]) => k)).toEqual(['soft', 'light', 'medium']); });
  it('healed: one slow, warm pulse that swells and fades', () => { expect(feel('warm').map(([, k]) => k)).toEqual(['soft', 'medium', 'medium', 'soft']); });
  it('every vibration a scene asks for exists', () => { for (const { id, buzz: cues } of Object.values(SCENES)) for (const [, name] of cues) expect(feel(name).length, `${name} in ${id}`).toBeGreaterThan(0); });
});

describe('13.5 Child mode has a softer vibration', () => {
  it('only the softest taps, and shorter pulses', () => { begin(9); for (const name of ['tap', 'firm', 'rise', 'warm', 'long', 'mew']) expect(feel(name).every(([, k]) => k === 'soft'), name).toBe(true); phone.os = 'android'; feel('long'); expect(phone.long[0]).toBeLessThan(420); });
});

describe('13.1 Vibration has its own switch', () => {
  it('and nothing else turns it off', () => { s().prefs_({ sound: false }); expect(feel('tap')).toHaveLength(1); s().prefs_({ sound: true, buzz: false }); expect(feel('tap')).toEqual([]); });
});
