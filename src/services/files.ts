import type { DocumentPickerAsset } from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/** What became of a file. `offered`: the share sheet was open, and it never says whether a place was picked or it was just closed. */
export type Sent = 'sent' | 'offered' | 'shown' | 'failed';

/** Uploaded books live in files on the phone, outside the app's settings. */
const folder = () => { const d = new Directory(Paths.document, 'books'); if (!d.exists) d.create({ intermediates: true }); return d; };
const at = (id: string) => new File(folder(), `${id}.json`);

export async function saveText(id: string, text: string) { const f = at(id); if (f.exists) f.delete(); f.create(); f.write(text); }
export async function loadText(id: string): Promise<string> { return at(id).text(); }
export async function removeText(id: string) { const f = at(id); if (f.exists) f.delete(); }
export async function readPicked(a: DocumentPickerAsset): Promise<Uint8Array> { return new File(a.uri).bytes(); }

/** Hands a file to the phone's share sheet, to keep in Files, mail or a drive. */
export async function sendFile(name: string, text: string, mimeType: string): Promise<Sent> {
  try {
    const f = new File(Paths.cache, name);
    if (f.exists) f.delete();
    f.create(); f.write(text);
    if (!(await Sharing.isAvailableAsync())) return 'failed';
    await Sharing.shareAsync(f.uri, { mimeType, dialogTitle: name });
    return 'offered';
  } catch { return 'failed'; }
}

export async function sendPicture(name: string, png: string): Promise<Sent> {
  try {
    const f = new File(Paths.cache, name);
    if (f.exists) f.delete();
    f.create(); f.write(png, { encoding: 'base64' });
    if (!(await Sharing.isAvailableAsync())) return 'failed';
    await Sharing.shareAsync(f.uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: name });
    return 'offered';
  } catch { return 'failed'; }
}
