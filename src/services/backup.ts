import { findBook } from '../books/library';
import { CATS } from '../cat/cats';
import { fit, useBilli } from '../state/store';
import type { Data } from '../state/types';
import { today } from './clock';
import { loadText, saveText } from './files';

/** Everything on the phone in one file: her, the books and all that was kept. */
export async function makeBackup(): Promise<{ name: string; text: string }> {
  const s = useBilli.getState(), texts: Record<string, string> = {};
  for (const b of s.uploads) { try { texts[b.id] = await loadText(b.id); } catch { /* this book's file is gone; the rest is still worth saving */ } }
  const state = Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== 'function'));
  return { name: `billi-backup-${today()}.json`, text: JSON.stringify({ billi: 1, state, texts }) };
}

/** Checks a file before anything is replaced. Returns nothing when it isn't a billi backup. */
export function readBackup(text: string): { state: Data; texts: Record<string, string> } | null {
  let file: { billi?: unknown; state?: { step?: unknown; cat?: { id?: unknown }; care?: { day?: unknown } }; texts?: unknown };
  try { file = JSON.parse(text); } catch { return null; }
  if (!file || file.billi !== 1 || file.state?.step !== 'home' || !(String(file.state.cat?.id) in CATS) || !/^\d{4}-\d\d-\d\d$/.test(String(file.state.care?.day))) return null;
  const texts = Object.fromEntries(Object.entries((file.texts ?? {}) as Record<string, unknown>).filter((e): e is [string, string] => typeof e[1] === 'string' && /^[\w-]{1,80}$/.test(e[0])));
  return { state: fit(file.state), texts };
}
export async function putBack(b: { state: Data; texts: Record<string, string> }) {
  for (const [id, text] of Object.entries(b.texts)) await saveText(id, text);
  useBilli.getState().restore(b.state);
}

/** Notes, quotes and words as plain text, sorted by book. */
export function notesAsText(): string {
  const { kept, words, uploads } = useBilli.getState(), ids = [...new Set([...kept.map((k) => k.book), ...words.map((w) => w.book)])], flat = (t: string) => t.replace(/\s*\n\s*/g, ' / ');
  return ids.map((id) => {
    const b = findBook(id, uploads), list = [...kept].filter((k) => k.book === id && k.kind !== 'share').sort((x, y) => x.chapter - y.chapter || x.beat - y.beat), mine = words.filter((w) => w.book === id);
    return [`${b?.title ?? 'A book you removed'}${b?.author ? `, ${b.author}` : ''}`, '',
      ...list.map((k) => `- “${flat(k.text)}”${k.note ? `\n  ${flat(k.note)}` : ''}`),
      ...(mine.length ? [...(list.length ? [''] : []), 'Words', ...mine.map((w) => `- ${w.word}: ${w.meaning}`)] : [])].join('\n');
  }).join('\n\n\n');
}
