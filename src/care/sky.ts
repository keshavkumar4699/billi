import { seeded } from '../cat/draw.ts';
import type { Weather } from '../cat/sets.ts';

/**
 * Her weather. It follows the reader's area when they allow it. Otherwise the
 * app uses seasons of its own, or the region a parent picks in child mode.
 */
export type Sky = { weather: Weather; temp?: number };

/**
 * One letter for each month: winter, spring, summer, clear, or a rainy month.
 * A rainy month still has dry days.
 */
export const REGIONS = [
  { id: 'north', name: 'My own seasons', months: 'wwpppssscccw' },
  { id: 'north-india', name: 'North India', months: 'wppsssrrrccw' },
  { id: 'south-india', name: 'South India', months: 'ccsssrrrrrrc' },
  { id: 'se-asia', name: 'Southeast Asia', months: 'ccssrrrrrrrc' },
  { id: 'east-asia', name: 'East Asia', months: 'wwppprsscccw' },
  { id: 'middle-east', name: 'Middle East', months: 'cppssssssscc' },
  { id: 'uk', name: 'UK and Ireland', months: 'rwpppssscrrw' },
  { id: 'north-europe', name: 'Northern Europe', months: 'wwwppsssccww' },
  { id: 'south-europe', name: 'Southern Europe', months: 'cppsssssscrr' },
  { id: 'us-east', name: 'North America, east', months: 'wwpppsssccrw' },
  { id: 'us-west', name: 'North America, west', months: 'rrppcssssccr' },
  { id: 'caribbean', name: 'Central America and the Caribbean', months: 'ccccrrrrrrcc' },
  { id: 'south-america', name: 'South America, south', months: 'ssccwwwcppps' },
  { id: 'west-africa', name: 'West Africa', months: 'ccssrrrrrrcc' },
  { id: 'east-africa', name: 'East Africa', months: 'ccrrrcccccrr' },
  { id: 'south-africa', name: 'Southern Africa', months: 'ssccwwwcppps' },
  { id: 'australia', name: 'Australia and New Zealand', months: 'sscccwwwppps' },
] as const;
export type RegionId = (typeof REGIONS)[number]['id'];

const KIND: Record<string, Weather> = { w: 'winter', p: 'spring', s: 'summer', c: 'clear', r: 'clear' };
const WET: Record<string, number> = { r: 0.5, p: 0.12, c: 0.1, w: 0.04, s: 0.04 };
const SOUTH = /^(Australia|Antarctica|Pacific\/(Auckland|Fiji))|Sao_Paulo|Buenos_Aires|Santiago|Montevideo|Asuncion|Johannesburg|Harare|Maputo|Windhoek|Antananarivo/;

/** The phone's time zone is enough to tell which half of the world has summer. */
export const isSouthern = (zone: string) => SOUTH.test(zone);

/** The same day always has the same weather, so she never gets wet twice by reopening the app. */
export function seasonSky(day: string, region: RegionId = 'north', southern = false): Sky {
  const [y, m, d] = day.split('-').map(Number);
  const months = REGIONS.find((r) => r.id === region)!.months;
  const letter = months[(m - 1 + (region === 'north' && southern ? 6 : 0)) % 12];
  const roll = seeded(y * 372 + m * 31 + d)();
  return { weather: roll < WET[letter] ? 'rain' : KIND[letter] };
}

/** Turns an Open-Meteo reading into her weather. `code` is the WMO weather code. */
export function liveSky(code: number, temp: number, month: number, southern: boolean): Sky {
  const wet = (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;
  const snow = (code >= 71 && code <= 77) || code === 85 || code === 86;
  const spring = southern ? month >= 9 && month <= 11 : month >= 3 && month <= 5;
  const weather: Weather = wet ? 'rain' : snow || temp <= 7 ? 'winter' : temp >= 29 ? 'summer' : spring ? 'spring' : 'clear';
  return { weather, temp };
}

/** One day of a forecast. A shower doesn't make a wet day: it has to rain for three hours. */
export function daySky(code: number, temp: number, wetHours: number, month: number, southern: boolean): Sky {
  const sky = liveSky(code, temp, month, southern);
  return sky.weather === 'rain' && wetHours < 3 ? liveSky(0, temp, month, southern) : sky;
}

export const SKY_WORDS: Record<Weather, { name: string; feels: (n: string) => string }> = {
  clear: { name: 'Clear', feels: (n) => `A mild day. ${n} has no complaints.` },
  rain: { name: 'Rain', feels: (n) => `${n} doesn’t like the rain.` },
  summer: { name: 'Hot', feels: (n) => `The heat makes ${n} sleepy.` },
  winter: { name: 'Cold', feels: (n) => `The cold gives ${n} far too much energy.` },
  spring: { name: 'Spring', feels: (n) => `${n} is happiest of all in spring.` },
};
