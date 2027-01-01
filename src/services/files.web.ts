import type { DocumentPickerAsset } from 'expo-document-picker';

/** In a browser, uploaded books live in IndexedDB. If that is blocked, they last for this visit. */
const spare = new Map<string, string>();
const db = (): Promise<IDBDatabase> => new Promise((ok, no) => {
  const r = indexedDB.open('billi-books', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('books');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db();
  return new Promise((ok, no) => { const r = f(d.transaction('books', mode).objectStore('books')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
}
export async function saveText(id: string, text: string) { spare.set(id, text); try { await run('readwrite', (s) => s.put(text, id)); } catch { /* kept in memory */ } }
export async function loadText(id: string): Promise<string> {
  const held = spare.get(id);
  if (held) return held;
  const t = await run<string>('readonly', (s) => s.get(id));
  if (!t) throw new Error('missing');
  return t;
}
export async function removeText(id: string) { spare.delete(id); try { await run('readwrite', (s) => s.delete(id)); } catch { /* nothing to remove */ } }
export async function readPicked(a: DocumentPickerAsset): Promise<Uint8Array> { return new Uint8Array(a.file ? await a.file.arrayBuffer() : await (await fetch(a.uri)).arrayBuffer()); }

/** A page inside another page may not save files, so there the words are shown instead. */
export async function sendFile(name: string, text: string, mimeType: string): Promise<'sent' | 'shown' | 'failed'> {
  if (window.self !== window.top) return 'shown';
  try {
    const url = URL.createObjectURL(new Blob([text], { type: mimeType })), a = document.createElement('a');
    a.href = url; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return 'sent';
  } catch { return 'failed'; }
}

export async function sendPicture(name: string, png: string): Promise<'sent' | 'shown' | 'failed'> {
  if (window.self !== window.top) return 'shown';
  try {
    const blob = new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], { type: 'image/png' }), file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return 'sent'; }
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return 'sent';
  } catch (e) { return (e as Error).name === 'AbortError' ? 'sent' : 'shown'; }
}
