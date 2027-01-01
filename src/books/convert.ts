import { numberSentences, toChapter, type Group } from './group';
import type { BookText, RawBook } from './types';

/** Set EXPO_PUBLIC_BILLI_SERVER to use the AI model. Without it, books are split on the phone. */
export const SERVER = (process.env.EXPO_PUBLIC_BILLI_SERVER ?? '').replace(/\/$/, '');
const pause = () => new Promise<void>((ok) => setTimeout(ok, 0));

async function ask(path: string, body: unknown, signal?: AbortSignal): Promise<Response> {
  const r = await fetch(`${SERVER}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal });
  if (!r.ok) throw new Error(`server ${r.status}`);
  return r;
}

/**
 * Turns a book into beats, one chapter at a time. Anything the model gets
 * wrong is split on the phone instead, so a chapter is never lost.
 */
export async function convert(raw: RawBook, onDone: (chapters: number) => void, signal?: AbortSignal): Promise<{ text: BookText; byModel: number }> {
  const text: BookText = { chapters: [] };
  let byModel = 0;
  const one = async (i: number) => {
    const c = raw.chapters[i];
    let groups: Group[] | null = null;
    if (SERVER && !c.verse) {
      const list = numberSentences(c);
      try { groups = ((await (await ask('/beats', { title: c.title, sentences: list.map((s) => s.text), paragraphs: list.map((s) => s.para) }, signal)).json()) as { beats: Group[] }).beats; } catch (e) { if (signal?.aborted) throw e; }
    }
    const made = toChapter(c, groups);
    if (groups && made.beats.length === groups.length) byModel++;
    text.chapters[i] = made;
  };
  let next = 0, done = 0;
  const line = async () => { while (next < raw.chapters.length) { const i = next++; await one(i); onDone(++done); if (signal?.aborted) throw new Error('stopped'); await pause(); } };
  await Promise.all(Array.from({ length: SERVER ? 3 : 1 }, line));
  text.chapters = text.chapters.filter((c) => c.beats.length);
  return { text, byModel };
}

/** PDFs are laid out for paper, so the server takes them apart. */
export async function readPdf(bytes: Uint8Array): Promise<RawBook> {
  const r = await fetch(`${SERVER}/pdf`, { method: 'POST', headers: { 'content-type': 'application/pdf' }, body: bytes as unknown as BodyInit });
  if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { why?: string }).why ?? 'broken');
  return (await r.json()) as RawBook;
}
