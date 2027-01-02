import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LIBRARY, findBook } from '../books/library';
import type { BookMeta } from '../books/types';
import { GIFTS } from '../care/lore';
import type { Item as Wearable } from '../cat/puppet';
import { jobLine, useJob } from '../state/jobs';
import { useNav } from '../state/nav';
import { ITEM_NAME, LIMITS, SLOT, useBilli } from '../state/store';
import type { Progress } from '../state/types';
import { C, F, R, WORLD } from '../theme';
import { useCast, useDirector, useLook } from '../ui/cast';
import { Cover } from '../ui/Cover';
import { useBox } from '../ui/frame';
import { useBedtime, useLow } from '../ui/Her';
import { Icon } from '../ui/icons';
import { ItemPic } from '../ui/ItemPic';
import { Board, Card, CheckBtn, Chip, Edge, Field, IconBtn, Item, Line, Place, Plate, Progress as Track, Row, Side, StickerBtn, Strip, T, Tile } from '../ui/kit';
import { BAR, BarStrip } from '../ui/Pager';
import { closeSheet, openSheet, say } from '../ui/sheet';
import { Stage } from '../ui/Stage';
import { Sticker } from '../ui/Sticker';
import { addBook, cap, leftOf, openBook, openJob, plain, shareOf, showBook, statusOf } from './inventory/Sheets';

const W = WORLD.inventory;
type Sort = 'recent' | 'title' | 'author';
const SORTS: [Sort, string][] = [['recent', 'Last read first'], ['title', 'By title'], ['author', 'By author']];
const PARTS = [{ id: 'books', sticker: 'books', label: 'Books', words: true }, { id: 'things', sticker: 'hanger', label: 'Her things', words: true }, { id: 'gifts', sticker: 'gift', label: 'Gifts', words: true }] as const;
type Part = (typeof PARTS)[number]['id'];

/** Her library above, and what is in it below: books, her things, and what she has brought home. */
export function Inventory({ active }: { active: boolean }) {
  const { width, top, bottom, side } = useBox(), look = useLook(), cast = useCast({ night: look.night }), director = useDirector();
  const books = useBilli((s) => s.books), uploads = useBilli((s) => s.uploads), current = useBilli((s) => s.current), name = useBilli((s) => s.cat.name), away = useBilli((s) => s.care.place !== 'home'), job = useJob((s) => s.job);
  const [part, setPart] = useState<Part>('books');
  const low = useLow(director, 50);
  useEffect(() => { if (active && !low) director.play('T3'); }, [active, low, director]);
  useBedtime(director, active && !away, 20);

  const now = findBook(current, uploads) ?? LIBRARY[0], p = books[now.id], share = shareOf(now, p), pad = R.side + side, high = top + 268;
  return (
    <Place value={W}>
      <View style={{ flex: 1, backgroundColor: W.field }}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: BAR + bottom + 30 }}>
          <View style={{ height: high }}>
            <Stage director={director} set="SHELF" look={look} cast={cast} hidden={away} width={width} height={high} floor={56} clear={top + 62} active={active} into={W.field} />
            <Row style={{ position: 'absolute', top: top + 2, left: 8 + side, right: 8 + side, alignItems: 'flex-start' }}>
              <StickerBtn name="add" label="Add your own book" words="Add" over size={50} tilt={-5} onPress={addBook} style={{ width: 64 }} />
              <View style={{ flex: 1, paddingTop: 4 }}><Plate>{`${name}’s library`}</Plate></View>
              <StickerBtn name="shop" label="Open the shop" words="Shop" over size={54} tilt={4} onPress={() => useNav.getState().show({ id: 'shop' })} style={{ width: 64 }} />
            </Row>
            <Edge width={width} to={W.field} h={16} kind="slope" style={{ position: 'absolute', left: 0, bottom: -1 }} />
          </View>

          <View style={{ paddingHorizontal: pad, marginTop: -34, gap: R.gap }}>
            <Card onPress={() => openBook(now)} label={`${p ? 'Continue reading' : 'Start reading'} ${now.title}`}>
              <Row gap={14}>
                <Cover book={now} width={66} style={{ transform: [{ rotate: '-3deg' }] }} />
                <View style={{ flex: 1, gap: 2, paddingRight: 30 }}>
                  <T k="caps" c="#9A5B0A">{p ? 'Continue reading' : 'Start here'}</T>
                  <T k="head" numberOfLines={2} style={{ fontSize: 19, lineHeight: 23 }}>{now.title}</T>
                  <T k="small" c={C.soft} numberOfLines={1}>{p ? `About ${leftOf(now, p)} left` : now.author}</T>
                </View>
              </Row>
              <View style={{ marginTop: 12, borderRadius: 14, backgroundColor: '#F3E6C8', padding: 1.5 }}><Track share={share} text={`${Math.round(share * 100)}%`} label={`${Math.round(share * 100)}% read`} /></View>
              <View pointerEvents="none" style={{ position: 'absolute', right: 2, top: -24 }}><Sticker name="mark" size={50} edge={5} /></View>
            </Card>
            {job && <Item sticker={job.state === 'failed' ? 'help' : 'clock'} title={job.title} note={job.state === 'working' ? jobLine(job) : job.state === 'ready' ? 'Ready to read' : job.state === 'asking' ? 'Waiting for your answer' : 'It didn’t work. Tap to see why.'} label={`${job.title}, see progress`} onPress={openJob} />}
          </View>

          <Strip items={[...PARTS]} at={part} onPick={setPart} bg={W.tile} style={{ marginHorizontal: pad, marginTop: 14, marginBottom: 14, borderRadius: 20 }} />
          {part === 'books' ? <Books pad={pad} /> : part === 'things' ? <Things pad={pad} /> : <Gifts pad={pad} />}
        </ScrollView>
        <BarStrip color={W.bar} />
      </View>
    </Place>
  );
}

/* ------------------------------------------------------------------ books */

function Books({ pad }: { pad: number }) {
  const { width } = useBox(), books = useBilli((s) => s.books), uploads = useBilli((s) => s.uploads), shelves = useBilli((s) => s.shelves), plan = useBilli((s) => s.plan);
  const [find, setFind] = useState(''), [only, setOnly] = useState<string>('all'), [sort, setSort] = useState<Sort>('recent');
  const all = useMemo(() => {
    const q = find.trim().toLowerCase();
    return [...uploads, ...LIBRARY]
      .filter((b) => (!q || `${b.title} ${b.author}`.toLowerCase().includes(q)) && (only === 'all' || (['new', 'reading', 'finished'].includes(only) ? statusOf(books[b.id]) === only : books[b.id]?.shelf === only)))
      .sort((a, b) => (sort === 'title' ? a.title.localeCompare(b.title) : sort === 'author' ? a.author.localeCompare(b.author) : (books[b.id]?.last ?? 0) - (books[a.id]?.last ?? 0)));
  }, [uploads, books, find, only, sort]);
  const gap = 16, inset = 14, cw = Math.floor((width - pad * 2 - inset * 2 - gap * 2) / 3), left = Math.max(0, LIMITS[plan.kind] - plan.used);
  const rows = Array.from({ length: Math.ceil(all.length / 3) }, (_, i) => all.slice(i * 3, i * 3 + 3));
  const sorting = () => openSheet(<View><T k="title" center style={{ marginBottom: 4 }}>Sort books</T>{SORTS.map(([k, n], i) => <Line key={k} title={n} last={i === 2} right={<CheckBtn done={sort === k} label={n} />} onPress={() => { setSort(k); closeSheet(); }} />)}</View>, { sticker: 'books' });
  return (
    <>
      <Row gap={8} style={{ paddingHorizontal: pad }}>
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Field label="Search your books" placeholder="Search" value={find} onChangeText={setFind} style={{ paddingLeft: 46, borderColor: 'transparent' }} autoCorrect={false} />
          <View pointerEvents="none" style={{ position: 'absolute', left: 15 }}><Icon name="search" size={21} color={W.glyph} width={2.8} /></View>
        </View>
        <IconBtn name="sort" label="Sort" bg={C.white} onPress={sorting} style={{ width: 50, height: 50, borderRadius: R.btn }} />
      </Row>
      <Side pad={pad} style={{ marginTop: 10, marginBottom: 18 }}>{[['all', 'All'], ['reading', 'Reading'], ['new', 'New'], ['finished', 'Finished'], ...shelves.map((s) => [s, s])].map(([k, n]) => <Chip key={k} label={n} on={only === k} onPress={() => setOnly(k)} />)}</Side>
      <View style={{ paddingHorizontal: pad, gap: 20 }}>
        {!rows.length && <View style={{ alignItems: 'center', gap: 6, paddingVertical: 20 }}><Sticker name="books" size={74} faint /><T center c={W.soft}>{find ? `Nothing here matches “${find.trim()}”.` : 'No books on this shelf yet. Open a book and put it here.'}</T></View>}
        {rows.map((row) => (
          <View key={row[0].id}>
            <Row gap={gap} style={{ paddingHorizontal: inset, alignItems: 'flex-end' }}>{row.map((b) => <Standing key={b.id} book={b} p={books[b.id]} width={cw} />)}</Row>
            <View style={styles.plank}><View style={styles.lip} /></View>
            <Row gap={gap} style={styles.labels}>{row.map((b) => <Tag key={b.id} book={b} p={books[b.id]} width={cw} />)}</Row>
          </View>
        ))}
        <Item sticker="add" title="Add a book of your own" note={plan.kind === 'none' ? 'You need a plan for this.' : plan.kind === 'trial' ? (left ? 'Your trial includes one.' : 'You’ve added the one in your trial.') : `${left} more this month`} onPress={addBook} right={<CheckBtn icon="plus" label="Add" />} />
      </View>
    </>
  );
}

/** A book on its shelf. One that is being read has a ribbon in it. */
function Standing({ book, p, width }: { book: BookMeta; p?: Progress; width: number }) {
  const s = statusOf(p), share = shareOf(book, p);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${book.title}, ${s === 'reading' ? `${Math.round(share * 100)}% read` : s}`} onPress={() => showBook(book)} style={({ pressed }) => ({ width, transform: [{ translateY: pressed ? -6 : 0 }] })}>
      <Cover book={book} width={width} style={{ borderBottomLeftRadius: 2, borderBottomRightRadius: 2 }} />
      {s === 'reading' && <View style={{ position: 'absolute', right: 5, top: -5 }}><Sticker name="mark" size={32} edge={6} /></View>}
    </Pressable>
  );
}
/** The paper label on the edge of the shelf, as in a library. */
function Tag({ book, p, width }: { book: BookMeta; p?: Progress; width: number }) {
  const s = statusOf(p);
  return <View style={{ width, alignItems: 'center' }}><View style={[styles.label, s === 'new' && { backgroundColor: C.orange }, s === 'finished' && { backgroundColor: '#DCE6C8' }]}><T k="tiny" style={{ fontFamily: F.bold, fontSize: 12 }} numberOfLines={1} maxFontSizeMultiplier={1.1}>{s === 'new' ? 'New' : s === 'finished' ? 'Finished' : `${Math.max(1, Math.round(shareOf(book, p) * 100))}% read`}</T></View></View>;
}

/* ------------------------------------------------------------- her things */

function Things({ pad }: { pad: number }) {
  const { width } = useBox(), owned = useBilli((s) => s.owned), wear = useBilli((s) => s.cat.wear), name = useBilli((s) => s.cat.name), w = Math.floor((width - pad * 2 - 30) / 4);
  return (
    <View style={{ paddingHorizontal: pad, gap: 14 }}>
      <Row gap={10} style={{ flexWrap: 'wrap', alignItems: 'flex-start', rowGap: 14 }}>
        {owned.map((i) => {
          const can = i in SLOT, on = can && wear.includes(i as Wearable);
          return (
            <Tile key={i} size={w} on={on} label={`${plain(ITEM_NAME[i])}${on ? ', wearing' : ''}`} name={plain(ITEM_NAME[i])}
              onPress={() => { if (can) { useBilli.getState().wear(i as Wearable); say(on ? `Took off ${ITEM_NAME[i].replace(/^an? /, 'the ')}` : `${name} is wearing ${ITEM_NAME[i]}`); } else useNav.getState().go('cat'); }}>
              <ItemPic item={i} size={w * 0.82} />
            </Tile>
          );
        })}
      </Row>
      <Item sticker="shop" title="More in the shop" note="Clothes and toys are free" onPress={() => useNav.getState().show({ id: 'shop' })} />
      <T k="small" center c={W.soft}>Tap clothes to put them on her. Toys are in her room.</T>
    </View>
  );
}

/* ------------------------------------------------------------------ gifts */

function Gifts({ pad }: { pad: number }) {
  const { width } = useBox(), gifts = useBilli((s) => s.gifts), name = useBilli((s) => s.cat.name), known = GIFTS.filter((g) => gifts.some((x) => x.id === g.id)).length, w = Math.floor((width - pad * 2 - 32 - 30) / 4);
  return (
    <View style={{ paddingHorizontal: pad, paddingTop: 2 }}>
      <Board title={`Found by ${name}`} note="She brings one home each day you fill her belly." count={`${known} / ${GIFTS.length}`}>
        <Row gap={10} style={{ flexWrap: 'wrap', alignItems: 'flex-start', rowGap: 12 }}>
          {GIFTS.map((g) => {
            const mine = gifts.filter((x) => x.id === g.id), got = mine.length > 0, last = mine[mine.length - 1];
            return (
              <Tile key={g.id} size={w} bg={got ? '#FBE3B4' : '#F0DFC6'} label={got ? `${cap(g.name)}, day ${last.streak} of a streak` : 'Not found yet'} name={got ? plain(g.name) : '???'}>
                {got ? <ItemPic gift={g.id} size={w * 0.86} /> : undefined}
                {mine.length > 1 && <View style={styles.many}><T k="tiny" c={C.white} style={{ fontFamily: F.bold, fontSize: 11 }} maxFontSizeMultiplier={1}>{mine.length}</T></View>}
              </Tile>
            );
          })}
        </Row>
      </Board>
    </View>
  );
}

const styles = StyleSheet.create({
  plank: { height: 17, borderRadius: 4, backgroundColor: C.wood, overflow: 'hidden' },
  lip: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 7, backgroundColor: C.woodDark },
  labels: { position: 'absolute', left: 14, right: 14, bottom: -6 },
  label: { borderRadius: 4, backgroundColor: C.white, paddingHorizontal: 9, paddingVertical: 3, borderBottomWidth: 2, borderBottomColor: 'rgba(31,29,23,0.16)' },
  many: { position: 'absolute', right: -4, top: -4, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: C.orange, borderWidth: 2, borderColor: C.white, alignItems: 'center', justifyContent: 'center' },
});
