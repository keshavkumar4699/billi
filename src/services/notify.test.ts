import { existsSync, readFileSync } from 'node:fs';
import Module from 'node:module';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CAT_IDS } from '../cat/cats';
import { useBilli } from '../state/store';

type Sent = { identifier?: string; content: { title: string; body: string; image?: string }; trigger: { date: Date } | null };
const phone = vi.hoisted(() => ({ sent: [] as Sent[], open: null as null | (() => Promise<Record<string, boolean>>), granted: true, asked: 0 }));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
vi.mock('expo-notifications', () => ({
  setNotificationHandler: (h: { handleNotification: () => Promise<Record<string, boolean>> }) => { phone.open = h.handleNotification; },
  getPermissionsAsync: async () => ({ granted: false, canAskAgain: true }), requestPermissionsAsync: async () => { phone.asked++; return { granted: phone.granted }; },
  cancelAllScheduledNotificationsAsync: async () => { phone.sent = phone.sent.filter((n) => !n.trigger); }, scheduleNotificationAsync: async (n: Sent) => { phone.sent.push(n); },
  SchedulableTriggerInputTypes: { DATE: 'date' }, AndroidImportance: { DEFAULT: 3 },
}));
vi.mock('expo-asset', () => ({ Asset: { fromModule: (file: string) => ({ localUri: file, downloadAsync: async () => {} }) } }));
vi.mock('expo-file-system', () => {
  class File { uri: string; constructor(...parts: (string | { uri: string })[]) { this.uri = parts.map((p) => (typeof p === 'string' ? p : p.uri)).join('/'); } get exists() { return false; } async copy() {} }
  class Directory extends File { create() {} }
  return { File, Directory, Paths: { document: 'file:///documents' } };
});
(Module as unknown as { _extensions: Record<string, (m: { exports: unknown }, file: string) => void> })._extensions['.png'] = (m, file) => { m.exports = file; };
const { askToNotify, planAhead, tell } = await import('./notify');

const s = () => useBilli.getState(), day = (n: Sent) => n.trigger && `${n.trigger.date.getMonth() + 1}/${n.trigger.date.getDate()}`;
beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(new Date(2027, 0, 10, 12, 0)); phone.sent = [];
  s().reset(); s().begin({ age: 30, cat: 'Miso', genre: 'fantasy', book: 'alice', goal: 20 }); s().subscribe_('reader', true); s().prefs_({ push: true }); s().set({ force: 'clear' });
});

describe('11.1 Alerts appear in the app first', () => {
  it('while it is open, the phone shows nothing', async () => { expect(await phone.open!()).toEqual({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false }); });
  it('without the reader’s yes, nothing is ever sent', async () => { s().prefs_({ push: false }); await planAhead(); await tell('failed', 'x'); expect(phone.sent).toEqual([]); phone.granted = false; expect(await askToNotify()).toBe(false); phone.granted = true; expect(await askToNotify()).toBe(true); });
});

describe('11.7 A book is announced when it is ready, or when it failed', () => {
  it('ready is the day’s one message', async () => { await tell('ready', 'The Lamp is ready.'); await tell('ready', 'Another is ready.'); expect(phone.sent.filter((n) => !n.trigger).map((n) => n.content.body)).toEqual(['The Lamp is ready.']); expect(phone.sent.filter((n) => day(n) === '1/10')).toEqual([]); });
  it('a failure is always told, except in quiet hours', async () => { await tell('ready', 'a'); await tell('failed', 'b'); await tell('failed', 'c'); expect(phone.sent.filter((n) => !n.trigger)).toHaveLength(3); vi.setSystemTime(new Date(2027, 0, 10, 23, 0)); await tell('failed', 'd'); expect(phone.sent.filter((n) => !n.trigger)).toHaveLength(3); });
});

describe('11.4 What is coming is planned on the phone', () => {
  it('and planned anew when the reader has read', async () => {
    await planAhead(); expect(phone.sent[0]).toMatchObject({ identifier: 'waiting', content: { title: 'Miso', body: 'Miso is waiting by your book.' } }); expect(day(phone.sent[0])).toBe('1/11');
    for (let i = 0; i < 20; i++) s().read({ id: 'alice', title: 'Alice', author: '', genre: 'fantasy', chapterSizes: [99], source: 'library' }, 0, i, 5000);
    await planAhead(); expect(day(phone.sent[0])).toBe('1/12');
  });
});

describe('11.8 She is in the picture, with a paw on the book', () => {
  it('as herself: each cat, at each age', async () => {
    for (const id of CAT_IDS) for (const stage of [0, 1, 2]) { const file = new URL(`../../assets/notices/${id.toLowerCase()}-${stage}.png`, import.meta.url); expect(existsSync(file)).toBe(true); expect(readFileSync(file).subarray(1, 4).toString()).toBe('PNG'); }
    await planAhead(); expect(phone.sent[0].content.image).toBe('file:///documents/notices/C2-0.png');
  });
});
