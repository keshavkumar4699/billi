import * as DocumentPicker from 'expo-document-picker';
import { create } from 'zustand';
import { SERVER, convert, readPdf } from '../books/convert';
import { guessGenre } from '../books/genre';
import { bookId, readBook, tidyName } from '../books/import';
import { pack } from '../books/library';
import { BookError, type Genre, type RawBook, type Trouble } from '../books/types';
import { readPicked, saveText } from '../services/files';
import { tell } from '../services/notify';
import { LIMITS, useBilli } from './store';

/** A book on its way to the shelf. */
export type Job = { id: string; title: string; author: string; genre: Genre; done: number; total: number; state: 'asking' | 'working' | 'ready' | 'failed'; why?: string; raw?: RawBook; /** When the sorting began. */ since?: number };
export const useJob = create<{ job: Job | null }>(() => ({ job: null }));
/** How long the rest should take, going by the chapters done so far. Nothing until the first one is ready. */
export function timeLeft({ done, total, since }: Pick<Job, 'done' | 'total' | 'since'>, now = Date.now()): string {
  if (!since || done < 1 || done >= total) return '';
  const ms = ((now - since) / done) * (total - done);
  return ms < 50_000 ? 'less than a minute left' : `about ${Math.max(1, Math.round(ms / 60_000))} ${Math.round(ms / 60_000) <= 1 ? 'minute' : 'minutes'} left`;
}
/** What the job is doing now, in one line. */
export const jobLine = (job: Job) => (job.total ? [`Sorting chapter ${Math.min(job.total, job.done + 1)} of ${job.total}`, timeLeft(job)].filter(Boolean).join(', ') : 'Opening the file');
const set = (p: Partial<Job>) => useJob.setState((s) => ({ job: s.job && { ...s.job, ...p } }));

/** What can be opened, in words. PDFs are taken apart on the server. */
export const KINDS = `EPUB, ${SERVER ? 'PDF, ' : ''}MOBI, FB2, Word, text and web pages`;
const WHY: Record<Trouble, string> = {
  locked: 'This book is locked by the shop that sold it, so it can’t be opened here.',
  empty: 'There were no words in this file. If it’s a scan, it can’t be read yet.',
  pdf: 'PDFs need the book server, which isn’t connected in this version. An EPUB, Word or text file will work.',
  kindle: 'Only a Kindle can open this kind of file. Look for an EPUB or MOBI copy of the same book.',
  format: `This kind of file isn’t a book I can read. ${KINDS} work.`,
  broken: 'This file is damaged, or it stopped halfway through downloading. Try downloading it again.',
};

export const booksLeft = () => { const { plan } = useBilli.getState(); return Math.max(0, LIMITS[plan.kind] - plan.used); };

export async function pickBook(): Promise<'picked' | 'none'> {
  const got = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, multiple: false });
  if (got.canceled || !got.assets?.[0]) return 'none';
  const file = got.assets[0];
  useJob.setState({ job: { id: '', title: file.name, author: '', genre: 'adventure', done: 0, total: 0, state: 'working' } });
  // Let the screen show that it has started before the heavy work begins.
  await new Promise((ok) => setTimeout(ok, 60));
  try {
    const bytes = await readPicked(file), id = bookId(bytes), held = useBilli.getState().uploads.find((u) => u.id === id);
    if (held) { useBilli.getState().set({ current: id }); set({ id, title: held.title, state: 'ready', done: 1, total: 1, why: 'You already had this one, so it didn’t use up a book.' }); return 'picked'; }
    let raw: RawBook;
    try { raw = readBook(bytes, file.name); } catch (e) { if (e instanceof BookError && e.why === 'pdf' && SERVER) { raw = await readPdf(bytes); raw.title ||= tidyName(file.name); } else throw e; }
    set({ id, title: raw.title, author: raw.author, genre: guessGenre(raw.chapters), total: raw.chapters.length, state: 'asking', raw });
  } catch (e) {
    const why = e instanceof BookError ? WHY[e.why] : (e as Error).message in WHY ? WHY[(e as Error).message as Trouble] : WHY.broken;
    set({ state: 'failed', why, raw: undefined });
  }
  return 'picked';
}

export async function makeBook() {
  const job = useJob.getState().job;
  if (!job?.raw) return;
  set({ state: 'working', done: 0, since: Date.now() });
  try {
    const { text } = await convert(job.raw, (done) => set({ done }));
    await saveText(job.id, JSON.stringify(pack(text)));
    useBilli.getState().addBook({ id: job.id, title: job.title.trim() || 'Untitled', author: job.author.trim(), genre: job.genre, chapterSizes: text.chapters.map((c) => c.beats.length), source: 'upload' }, true);
    set({ state: 'ready', raw: undefined });
    void tell('ready', `${job.title} is ready.`);
  } catch {
    set({ state: 'failed', why: 'Something went wrong while I was sorting the pages. It didn’t use up a book, so you can try again.', raw: undefined });
    void tell('failed', `${job.title} couldn’t be prepared.`);
  }
}
