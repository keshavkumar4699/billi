import type { DocumentPickerAsset } from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';

/** Uploaded books live in files on the phone, outside the app's settings. */
const folder = () => { const d = new Directory(Paths.document, 'books'); if (!d.exists) d.create({ intermediates: true }); return d; };
const at = (id: string) => new File(folder(), `${id}.json`);

export async function saveText(id: string, text: string) { const f = at(id); if (f.exists) f.delete(); f.create(); f.write(text); }
export async function loadText(id: string): Promise<string> { return at(id).text(); }
export async function removeText(id: string) { const f = at(id); if (f.exists) f.delete(); }
export async function readPicked(a: DocumentPickerAsset): Promise<Uint8Array> { return new File(a.uri).bytes(); }
