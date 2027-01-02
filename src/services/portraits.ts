import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import type { CatId } from '../cat/cats';

/** Each cat at each age, waiting by the book. Made by `npm run notices` from scene N1. */
const PORTRAITS: Record<CatId, readonly number[]> = {
  C1: [require('../../assets/notices/c1-0.png'), require('../../assets/notices/c1-1.png'), require('../../assets/notices/c1-2.png')],
  C2: [require('../../assets/notices/c2-0.png'), require('../../assets/notices/c2-1.png'), require('../../assets/notices/c2-2.png')],
  C3: [require('../../assets/notices/c3-0.png'), require('../../assets/notices/c3-1.png'), require('../../assets/notices/c3-2.png')],
  C4: [require('../../assets/notices/c4-0.png'), require('../../assets/notices/c4-1.png'), require('../../assets/notices/c4-2.png')],
  C5: [require('../../assets/notices/c5-0.png'), require('../../assets/notices/c5-1.png'), require('../../assets/notices/c5-2.png')],
  C6: [require('../../assets/notices/c6-0.png'), require('../../assets/notices/c6-1.png'), require('../../assets/notices/c6-2.png')],
};

/** Her picture as a file the phone can still find days later, when it shows the notice. Nothing if it can't be made; the words are enough. */
export async function portrait(cat: CatId, stage: number): Promise<string | undefined> {
  try {
    const folder = new Directory(Paths.document, 'notices'), kept = new File(folder, `${cat}-${stage}.png`);
    if (kept.exists) return kept.uri;
    const asset = Asset.fromModule(PORTRAITS[cat][stage]);
    await asset.downloadAsync();
    if (!asset.localUri) return undefined;
    if (!folder.exists) folder.create({ intermediates: true });
    await new File(asset.localUri).copy(kept);
    return kept.uri;
  } catch { return undefined; }
}
