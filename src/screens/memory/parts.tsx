import { View } from 'react-native';
import { findBook } from '../../books/library';
import type { BookMeta } from '../../books/types';
import { addDays, daysBetween } from '../../care/engine';
import type { StickerName } from '../../cat/stickers';
import { today } from '../../services/clock';
import { useBilli } from '../../state/store';
import { useNav } from '../../state/nav';
import type { Kept, KeptKind } from '../../state/types';
import { C, F } from '../../theme';
import { Btn, Card, Line, Row, T } from '../../ui/kit';
import { quoteText, shareText } from '../../ui/share';
import { closeSheet, openSheet, say } from '../../ui/sheet';
import { Sticker } from '../../ui/Sticker';
import { NoteSheet } from '../ReadingSheets';

export const SOFT = C.soft;
export const KIND: Record<KeptKind, { sticker: StickerName; one: string; many: string }> = {
  quote: { sticker: 'mark', one: 'Quote', many: 'Quotes' }, note: { sticker: 'note', one: 'Note', many: 'Notes' }, like: { sticker: 'heart', one: 'Like', many: 'Likes' },
  pin: { sticker: 'pin', one: 'Pin', many: 'Pins' }, share: { sticker: 'share', one: 'Shared', many: 'Shared' },
};

/** "Today", "Yesterday" or a date. `mid` is for the middle of a sentence. */
export function dateOf(day: string, o: { year?: boolean; mid?: boolean; short?: boolean } = {}): string {
  const now = today(), near = day === now ? 'Today' : day === addDays(now, -1) ? 'Yesterday' : '';
  if (near) return o.mid ? near.toLowerCase() : near;
  const far = Math.abs(daysBetween(day, now)) > 300;
  return new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: o.short ? 'short' : 'long', ...(o.year || far ? { year: 'numeric' } : {}) });
}
export const dayOf = (at: number) => { const d = new Date(at); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/** "3 quotes, 5 words and a note" */
export function listOf(parts: [number, string, string][]): string {
  const said = parts.filter(([n]) => n > 0).map(([n, one, many]) => `${n} ${n === 1 ? one : many}`);
  return said.length < 2 ? said[0] ?? '' : `${said.slice(0, -1).join(', ')} and ${said[said.length - 1]}`;
}

export function goTo(book: BookMeta | undefined, chapter: number, beat: number) {
  if (!book) { say('That book isn’t on this phone any more'); return; }
  useBilli.getState().go(book, chapter, beat); closeSheet(); useNav.getState().go('reading');
}

/** One thing kept from a book, and everything that can be done with it. */
export function KeptSheet({ id }: { id: string }) {
  const k = useBilli((s) => s.kept.find((x) => x.id === id)), uploads = useBilli((s) => s.uploads);
  if (!k) return null;
  const book = findBook(k.book, uploads), kind = KIND[k.kind];
  return (
    <View style={{ gap: 12 }}>
      <View style={{ alignItems: 'center' }}><T k="title">{kind.one}</T><T k="small" c={SOFT}>{dateOf(dayOf(k.at))}</T></View>
      <View style={{ backgroundColor: C.white, borderRadius: 18, padding: 18 }}><T k="read" selectable>{k.text}</T>{book && <T k="small" c={SOFT} style={{ marginTop: 10 }}>{book.title}{book.author ? `, ${book.author}` : ''}</T>}</View>
      {k.note ? <View style={{ backgroundColor: '#F6E8C6', borderRadius: 18, padding: 16 }}><T>{k.note}</T></View> : null}
      <View>
        <Line sticker="read" title="Go to this place" onPress={() => goTo(book, k.chapter, k.beat)} />
        {k.kind === 'note' && <Line sticker="note" title="Change the note" onPress={() => openSheet(<NoteSheet text={k.text} at={{ book: k.book, chapter: k.chapter, beat: k.beat }} id={k.id} was={k.note} />, { sticker: 'note' })} />}
        <Line sticker="share" title="Share it" onPress={() => void shareText(quoteText(k.text, book?.title ?? '', book?.author ?? ''))} />
        <Line sticker="trash" title={k.kind === 'pin' ? 'Take the pin out' : 'Remove it'} last onPress={() => { useBilli.getState().unkeep(k.id); closeSheet(); say('Removed'); }} />
      </View>
    </View>
  );
}
export const showKept = (k: Kept) => openSheet(<KeptSheet id={k.id} />, { sticker: KIND[k.kind].sticker });

export function KeptCard({ k, where }: { k: Kept; where?: string }) {
  const kind = KIND[k.kind];
  return (
    <Card pad={12} onPress={() => showKept(k)} label={`${kind.one}: ${k.text.slice(0, 80)}`}>
      <Row gap={11} style={{ alignItems: 'flex-start' }}>
        <Sticker name={kind.sticker} size={34} tilt={-4} />
        <View style={{ flex: 1, paddingTop: 2 }}>
          {k.note ? <T k="small" style={{ fontFamily: F.semi, marginBottom: 4 }}>{k.note}</T> : null}
          <T k="read" numberOfLines={k.note ? 2 : 4} style={{ fontSize: 15, lineHeight: 22 }} c={k.note ? SOFT : C.ink}>{k.text}</T>
          {where ? <T k="tiny" c={SOFT} style={{ marginTop: 6 }}>{where}</T> : null}
        </View>
      </Row>
    </Card>
  );
}

export function Empty({ sticker, title, line, act, onPress }: { sticker: StickerName; title: string; line: string; act?: string; onPress?: () => void }) {
  return <View style={{ alignItems: 'center', paddingVertical: 22, paddingHorizontal: 18, gap: 6 }}><Sticker name={sticker} size={84} tilt={-5} /><T k="head" center>{title}</T><T center>{line}</T>{act && onPress && <Btn small label={act} onPress={onPress} style={{ marginTop: 10 }} />}</View>;
}
