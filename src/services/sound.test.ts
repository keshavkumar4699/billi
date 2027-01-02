import { existsSync, readFileSync } from 'node:fs';
import Module from 'node:module';
import { basename } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SCENES } from '../cat/scenes';
import { useBilli } from '../state/store';

type Player = { file: string; volume: number; loop: boolean; playing: boolean; starts: number };
const phone = vi.hoisted(() => ({ players: [] as Player[], mode: [] as Record<string, unknown>[] }));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('react-native', () => ({ Platform: { OS: 'ios' }, Image: { resolveAssetSource: () => null } }));
vi.mock('expo', () => ({ requireOptionalNativeModule: () => null }));
vi.mock('expo-audio', () => ({
  setAudioModeAsync: async (m: Record<string, unknown>) => { phone.mode.push(m); },
  createAudioPlayer: (file: string) => { const p = { file, volume: 1, loop: false, playing: false, starts: 0, seekTo: async () => {}, play() { p.playing = true; p.starts++; }, pause() { p.playing = false; } }; phone.players.push(p); return p; },
}));
// The sounds are files, and here each of them is only its name.
const code = readFileSync(new URL('./sound.ts', import.meta.url), 'utf8'), files = [...code.matchAll(/require\('\.\.\/\.\.\/(assets\/sounds\/(\w+)\.mp3)'\)/g)].map((m) => ({ path: m[1], name: m[2] }));
(Module as unknown as { _extensions: Record<string, (m: { exports: unknown }, file: string) => void> })._extensions['.mp3'] = (m, file) => { m.exports = basename(file, '.mp3'); };
const { ambient, hush, play } = await import('./sound');

const s = () => useBilli.getState(), begin = (age: number) => { s().reset(); s().begin({ age, cat: 'Miso', genre: 'fantasy', book: 'alice', goal: 20 }); };
const of = (name: string) => phone.players.find((p) => p.file === name)!;
/** Her own voice has to be recorded from a cat. Until then these stay silent. */
const HER_VOICE = ['meow', 'chirp', 'trill', 'mew', 'whimper', 'sneeze'];
const settle = () => vi.advanceTimersByTimeAsync(1);
beforeEach(() => { vi.useFakeTimers(); begin(30); ambient(null); });

describe('13.4 Each row of the sound table has its sound', () => {
  it('as a file in the app', () => { expect(files.length).toBeGreaterThan(14); for (const f of files) expect(existsSync(new URL(`../../${f.path}`, import.meta.url)), f.path).toBe(true); });
  it('for every scene that asks for one', () => {
    const soft = ['rainSoft', 'rustleSoft', 'purrSoft'], have = new Set([...files.map((f) => f.name), ...soft, ...HER_VOICE]);
    for (const { id, sound } of Object.values(SCENES)) for (const [, name] of sound) expect(have.has(name), `${name} in ${id}`).toBe(true);
  });
});

describe('13.5 Child mode has a quieter sound', () => {
  it('about a third quieter', async () => { play('chime'); await settle(); const loud = of('chime').volume; begin(9); play('chime'); await settle(); expect(of('chime').volume).toBeLessThan(loud * 0.7); });
});

describe('13.6 The silent switch wins, and she never covers other sound', () => {
  it('she mixes with what is playing, and is quiet herself', async () => { play('page'); await settle(); expect(phone.mode).toEqual([{ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }]); expect(of('page').volume).toBeLessThanOrEqual(0.8); });
  it('the second rain is softer than the first', async () => { play('rain'); await settle(); const loud = of('rain').volume; play('rainSoft'); await settle(); expect(of('rain').volume).toBeCloseTo(loud / 2); });
});

describe('13.1 Sound has its own switch', () => {
  it('and nothing else turns it off', async () => {
    s().prefs_({ buzz: false }); play('bell'); await settle(); expect(of('bell').starts).toBe(1);
    s().prefs_({ sound: false }); play('bell'); await settle(); expect(of('bell').starts).toBe(1); ambient('rain'); expect(of('rain').loop).toBe(false);
  });
});

describe('13.2 A sound ends with what made it', () => {
  it('a purr fades when the finger lifts', async () => { play('purr'); await settle(); expect(of('purr').playing).toBe(true); hush('purr'); await vi.advanceTimersByTimeAsync(400); expect(of('purr').playing).toBe(false); });
  it('but the rain of a place goes on', async () => { ambient('rain', 0.5); await settle(); hush('rain'); await vi.advanceTimersByTimeAsync(400); expect(of('rain')).toMatchObject({ playing: true, loop: true }); ambient(null); expect(of('rain').playing).toBe(false); });
  it('a purr that starts again isn’t cut short by the old one', async () => { play('purr'); await settle(); hush('purr'); play('purr'); await vi.advanceTimersByTimeAsync(600); expect(of('purr').playing).toBe(true); });
});
