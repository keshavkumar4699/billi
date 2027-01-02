import type { Data } from '../state/types';
import { stageOf } from './engine';

/** How grown she is: 0 kitten, 1 young, 2 grown. */
export const CARE_STAGE = (s: Data) => stageOf(s.care.totalMs);
/** A kitten is drawn closer, so she isn't lost on the page. */
export const ZOOM = [1.32, 1.14, 1] as const;
/** Her height on the page, ears included, where the page is 390 points wide. */
export const TALL = [154, 162, 168] as const;
