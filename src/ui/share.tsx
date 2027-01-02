import { Platform, Share, View } from 'react-native';
import { useBilli } from '../state/store';
import { C } from '../theme';
import { T } from './kit';
import { openSheet, say } from './sheet';

export const quoteText = (text: string, title: string, author: string) => `“${text.replace(/\s*\n\s*/g, ' / ')}”\n${title}${author ? `, ${author}` : ''}\n\nRead with ${useBilli.getState().cat.name} in billi`;

/** The phone's own share sheet. Some browsers don't have one, so there the words are copied. */
export async function shareText(message: string) {
  if (Platform.OS !== 'web') { try { await Share.share({ message }); } catch { say('Nothing was shared'); } return; }
  const n = navigator as Navigator & { share?: (d: { text: string }) => Promise<void> };
  if (n.share) { try { await n.share({ text: message }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  try { await n.clipboard.writeText(message); say('Copied. Paste it anywhere.'); return; } catch { /* show it instead */ }
  openSheet(
    <View style={{ gap: 12 }}>
      <T k="title" center>Copy this to share it</T>
      <View style={{ backgroundColor: C.white, borderRadius: 16, padding: 16 }}><T k="read" selectable>{message}</T></View>
    </View>, { sticker: 'share' },
  );
}
