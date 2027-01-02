import { dayKey } from '../care/engine';

/** Days skipped with the preview tools, so a week of care can be seen in a minute. */
let skipped = 0;
export const setSkipped = (days: number) => { skipped = days; };
export const now = () => Date.now() + skipped * 86_400_000;
export const today = () => dayKey(new Date(now()));
/** An hour chosen in the preview tools, to see a meal or her night. It is forgotten when the app closes. */
let chosen: number | null = null;
export const setHour = (h: number | null) => { chosen = h; };
export const hour = () => chosen ?? new Date(now()).getHours();
export const isNight = () => hour() >= 20 || hour() < 6;
