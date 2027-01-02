export const MOODS = ['calm', 'curious', 'happy', 'sad', 'tense', 'scared', 'inspired', 'sleepy'] as const;
export type Mood = (typeof MOODS)[number];

export const GENRES = [
  'mystery', 'poetry', 'science', 'horror', 'humour',
  'romance', 'adventure', 'fantasy', 'history', 'motivation',
] as const;
export type Genre = (typeof GENRES)[number];

export type Beat = {
  /** The author's words, never rewritten. */
  text: string;
  mood: Mood;
  /** True when the beat is a quotation kept whole. */
  quote?: boolean;
  /** True when a paragraph or a stanza starts here, for laying out a printed page. */
  para?: boolean;
};

export type Chapter = { title: string; beats: Beat[]; /** A poem, which keeps its lines. */ verse?: boolean };

export type BookText = { chapters: Chapter[] };

export type BookMeta = {
  id: string;
  title: string;
  author: string;
  genre: Genre;
  /** Beats in each chapter, so progress can be shown without loading the text. */
  chapterSizes: number[];
  source: 'library' | 'upload';
  note?: string;
};

/** Raw text before it becomes beats: one string per paragraph. */
export type RawChapter = { title: string; paragraphs: string[]; verse?: boolean };

/** A book that has been taken apart, but not sorted into beats yet. */
export type RawBook = { title: string; author: string; chapters: RawChapter[] };
export type Trouble = 'locked' | 'empty' | 'pdf' | 'kindle' | 'format' | 'broken';
export class BookError extends Error {
  why: Trouble;
  constructor(why: Trouble) { super(why); this.why = why; }
}
