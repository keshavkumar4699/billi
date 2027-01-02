import { readFileSync } from 'node:fs';
import { unpack } from '../../src/books/packed';
import { home, type App, type Saved } from './app';

export const book = (id: string) => unpack(JSON.parse(readFileSync(new URL(`../../assets/library/${id}.json`, import.meta.url), 'utf8')));
export const ALICE = book('alice');
/** Text as a reader sees it, whatever the line breaks. */
export const flat = (t: string) => t.replace(/\s+/g, ' ').trim();
/** A reader who has got this far in Alice. */
export const at = (beat: number, more: Saved = {}, chapter = 0) => home({ books: { alice: { chapter, beat, top: beat, beats: beat, ms: beat * 6000, swipes: beat, started: 1, last: 1 } }, ...more });
/** The beat on the screen: where its words are, and what they say. */
export const words = (a: App) => a.page.locator('[data-words]').last();
export const says = async (a: App) => flat(await words(a).innerText());
export const settled = (a: App) => a.later(500);
