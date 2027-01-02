import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addDays } from '../care/engine';
import { contextOf, skyOf, useBilli } from '../state/store';
import { askForWeather, refreshWeather } from './weather';

const place = vi.hoisted(() => ({ granted: true }));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('expo-location', () => ({
  Accuracy: { Lowest: 1 }, requestForegroundPermissionsAsync: async () => ({ granted: place.granted }),
  getLastKnownPositionAsync: async () => ({ coords: { latitude: 55.7558, longitude: 37.6173 } }), getCurrentPositionAsync: async () => { throw new Error('not needed'); },
}));
const asked: string[] = [], s = () => useBilli.getState(), D = '2027-01-02';
let code = 71, temp = -1.3, wet: number[] = [];
vi.stubGlobal('fetch', async (url: string) => {
  asked.push(url);
  const time = Array.from({ length: 8 }, (_, i) => addDays(D, i)), rain = time.map((_, i) => wet.includes(i));
  return { ok: true, json: async () => ({ current: { temperature_2m: temp, weather_code: code }, daily: { time, weather_code: rain.map((r) => (r ? 63 : 1)), temperature_2m_max: time.map(() => 12), precipitation_hours: rain.map((r) => (r ? 6 : 0)) } }) };
});

beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(new Date(2027, 0, 2, 22, 30));
  s().reset(); s().begin({ age: 30, cat: 'Miso', genre: 'fantasy', book: 'alice', goal: 20 });
  asked.length = 0; place.granted = true; code = 71; temp = -1.3; wet = [];
});

describe('7.1 Her weather follows the reader’s real place, once they allow it', () => {
  it('only a rough position is sent, about 11 km wide, and none is kept', async () => {
    expect(await askForWeather()).toBe('ok');
    expect(asked).toHaveLength(1); expect(asked[0]).toMatch(/^https:\/\/api\.open-meteo\.com\/v1\/forecast\?latitude=55\.8&longitude=37\.6&/);
    expect(skyOf(s())).toEqual({ weather: 'winter', temp: -1.3 });
    expect(JSON.stringify(s())).not.toMatch(/55\.[78]|37\.6/);
  });
  it('nothing is asked before they agree, or after a no', async () => {
    expect(await refreshWeather()).toBe(false); expect(asked).toEqual([]);
    place.granted = false;
    expect(await askForWeather()).toBe('refused'); expect(asked).toEqual([]); expect(s().prefs.weather).toBe('seasons');
  });
  it('a newer reading comes after three hours, or just after midnight', async () => {
    await askForWeather(); vi.setSystemTime(new Date(2027, 0, 2, 23, 50)); await refreshWeather(); expect(asked.length).toBe(1);
    code = 61; temp = 4; vi.setSystemTime(new Date(2027, 0, 3, 0, 10)); await refreshWeather();
    expect(asked.length).toBe(2); expect(skyOf(s()).weather).toBe('rain');
    vi.setSystemTime(new Date(2027, 0, 3, 3, 15)); await refreshWeather(); expect(asked.length).toBe(3);
  });
});

describe('7.5 Away from the app, she gets the weather that was forecast', () => {
  it('and each rainy day left out adds a missed day', async () => {
    wet = [1, 2]; code = 1; temp = 12; await askForWeather(); s().subscribe_('reader', true); s().set({ care: { ...s().care, indoors: false, sitter: { on: false, days: 0, extra: 0 } } });
    expect([0, 1, 2, 3].map((n) => contextOf(s()).rains(addDays(D, n)))).toEqual([false, true, true, false]);
    vi.setSystemTime(new Date(2027, 0, 5, 9, 0)); s().wake();
    expect(s().care).toMatchObject({ missed: 5, sick: true, rainDebt: 2 });
  });
});

describe('7.3 In child mode the phone’s place is never used', () => {
  it('not even when it was allowed before', async () => {
    s().reset(); s().begin({ age: 9, cat: 'Miso', genre: 'fantasy', book: 'alice', goal: 20 }); s().prefs_({ weather: 'live' });
    expect(await refreshWeather()).toBe(false); expect(asked).toEqual([]);
  });
});
