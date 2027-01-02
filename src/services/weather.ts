import * as Location from 'expo-location';
import { dayKey } from '../care/engine';
import { daySky, liveSky, type Sky } from '../care/sky';
import { southern, useBilli } from '../state/store';
import { now, today } from './clock';

/**
 * Live weather from Open-Meteo, asked for only after the reader agrees.
 * The position is rounded to about 11 km before it leaves the phone and is
 * never stored.
 */
export async function askForWeather(): Promise<'ok' | 'refused' | 'failed'> {
  try { if (!(await Location.requestForegroundPermissionsAsync()).granted) return 'refused'; } catch { return 'refused'; }
  useBilli.getState().prefs_({ weather: 'live' });
  return (await refreshWeather()) ? 'ok' : 'failed';
}

export async function refreshWeather(): Promise<boolean> {
  const s = useBilli.getState();
  if (s.prefs.weather !== 'live' || s.reader.child) return false;
  if (s.live && now() - s.live.at < 3 * 3600_000 && dayKey(new Date(s.live.at)) === today()) return true;
  try {
    const at = (await Location.getLastKnownPositionAsync({ maxAge: 6 * 3600_000 })) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Lowest }));
    const lat = at.coords.latitude.toFixed(1), lon = at.coords.longitude.toFixed(1);
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,precipitation_hours&forecast_days=8&timezone=auto`);
    if (!r.ok) return false;
    const { current, daily } = (await r.json()) as { current: { temperature_2m: number; weather_code: number }; daily?: { time: string[]; weather_code: number[]; temperature_2m_max: number[]; precipitation_hours: number[] } }, south = southern();
    const next: Record<string, Sky> = {};
    daily?.time.forEach((day, i) => { next[day] = daySky(daily.weather_code[i], daily.temperature_2m_max[i], daily.precipitation_hours[i], Number(day.slice(5, 7)), south); });
    useBilli.getState().set({ live: { at: now(), sky: liveSky(current.weather_code, current.temperature_2m, new Date(now()).getMonth() + 1, south), next } });
    return true;
  } catch { return false; }
}
