import index from '../../assets/library/index.json';
import { loadText } from '../services/files';
import { MOODS, type BookMeta, type BookText } from './types';

type Packed = { title: string; beats: [string, number, number?][] }[];
export const LIBRARY = index as BookMeta[];

/** Each book is its own piece of the app, loaded when it is opened. */
const LOAD: Record<string, () => Promise<unknown>> = {
  alice: () => import('../../assets/library/alice.json'),
  tales: () => import('../../assets/library/tales.json'),
  glass: () => import('../../assets/library/glass.json'),
  innocence: () => import('../../assets/library/innocence.json'),
  persuasion: () => import('../../assets/library/persuasion.json'),
  thursday: () => import('../../assets/library/thursday.json'),
  buster: () => import('../../assets/library/buster.json'),
};
const open = new Map<string, Promise<BookText>>();

const unpack = (p: Packed): BookText => ({
  chapters: p.map((c) => ({ title: c.title, beats: c.beats.map(([text, mood, quote]) => ({ text, mood: MOODS[mood], ...(quote ? { quote: true } : {}) })) })),
});
export const pack = (b: BookText): Packed => b.chapters.map((c) => ({ title: c.title, beats: c.beats.map((x) => (x.quote ? [x.text, MOODS.indexOf(x.mood), 1] : [x.text, MOODS.indexOf(x.mood)])) }));

export function bookText(id: string): Promise<BookText> {
  let p = open.get(id);
  if (!p) {
    p = (LOAD[id] ? LOAD[id]().then((m) => ((m as { default?: Packed }).default ?? m) as Packed) : loadText(id).then((t) => JSON.parse(t) as Packed)).then(unpack);
    p.catch(() => open.delete(id));
    open.set(id, p);
    if (open.size > 4) open.delete(open.keys().next().value!);
  }
  return p;
}
export const findBook = (id: string, uploads: BookMeta[]) => LIBRARY.find((b) => b.id === id) ?? uploads.find((b) => b.id === id);
