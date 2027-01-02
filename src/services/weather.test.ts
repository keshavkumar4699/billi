import { beforeEach, describe, expect, it, vi } from 'vitest';
import { skyOf, useBilli } from '../state/store';
import { askForWeather, refreshWeather } from './weather';

const place = vi.hoisted(() => ({ granted: true }));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('expo-location', () => ({
  Accuracy: { Lowest: 1 }, requestForegroundPermissionsAsync: async () => ({ granted: place.granted }),
  getLastKnownPositionAsync: async () => ({ coords: { latitude: 55.7558, longitude: 37.6173 } }), getCurrentPositionAsync: async () => { throw new Error('not needed'); },
}));
const asked: string[] = [], s = () => useBilli.getState();
let code = 71, temp = -1.3;
vi.stubGlobal('fetch', async (url: string) => { asked.push(url); return { ok: true, json: async () => ({ current: { temperature_2m: temp, weather_code: code } }) }; });

beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(new Date(2027, 0, 2, 22, 30));
  s().reset(); s().begin({ age: 30, cat: 'Miso', genre: 'fantasy', book: 'alice', goal: 20 });
  asked.length = 0; place.granted = true; code = 71; temp = -1.3;
});

describe('the weather where the reader is', () => {
  it('sends only a rough position', async () => {
    expect(await askForWeather()).toBe('ok');
    expect(asked).toEqual(['https://api.open-meteo.com/v1/forecast?latitude=55.8&longitude=37.6&current=temperature_2m,weather_code']);
    expect(skyOf(s())).toEqual({ weather: 'winter', temp: -1.3 });
  });
  it('asks nothing after a no', async () => {
    place.granted = false;
    expect(await askForWeather()).toBe('refused');
    expect(asked).toEqual([]); expect(s().prefs.weather).toBe('seasons');
  });
  it('asks again after three hours, or just after midnight', async () => {
    await askForWeather(); vi.setSystemTime(new Date(2027, 0, 2, 23, 50)); await refreshWeather(); expect(asked.length).toBe(1);
    code = 61; temp = 4; vi.setSystemTime(new Date(2027, 0, 3, 0, 10)); await refreshWeather();
    expect(asked.length).toBe(2); expect(skyOf(s()).weather).toBe('rain');
    vi.setSystemTime(new Date(2027, 0, 3, 3, 15)); await refreshWeather(); expect(asked.length).toBe(3);
  });
  it('never asks in child mode', async () => {
    s().reset(); s().begin({ age: 9, cat: 'Miso', genre: 'fantasy', book: 'alice', goal: 20 }); s().prefs_({ weather: 'live' });
    expect(await refreshWeather()).toBe(false); expect(asked).toEqual([]);
  });
});
