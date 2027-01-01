import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LIBRARY, findBook } from '../books/library';
import { AVERAGE_BEAT_MS, minutes } from '../books/pace';
import { GENRES, type BookMeta, type Genre } from '../books/types';
import { SERVER } from '../books/convert';
import { GENRE_NAME } from '../care/lore';
import { LANDS } from '../cat/lands';
import type { Item } from '../cat/puppet';
import { removeText } from '../services/files';
import { booksLeft, makeBook, pickBook, useJob } from '../state/jobs';
import { ITEM_NAME, LIMITS, SLOT, giftName, lengthOf, startOf, useBilli } from '../state/store';
import { useNav } from '../state/nav';
import type { Progress } from '../state/types';
import { C, F, WORLD } from '../theme';
import { useCast, useDirector, useLook } from '../ui/cast';
import { Cover } from '../ui/Cover';
import { COLUMN, useBox } from '../ui/frame';
import { Icon } from '../ui/icons';
import { ItemPic } from '../ui/ItemPic';
import { Bar, Btn, Card, Chip, Field, IconBtn, Line, Row, Section, Side, T } from '../ui/kit';
import { BAR, BarStrip } from '../ui/Pager';
import { closeSheet, openSheet, say } from '../ui/sheet';
import { Stage } from '../ui/Stage';

const W = WORLD.inventory;
type Status = 'new' | 'reading' | 'finished';
const statusOf = (p?: Progress): Status => (p?.finished ? 'finished' : p && (p.top > 0 || p.beats > 0) ? 'reading' : 'new');
export const shareOf = (b: BookMeta, p?: Progress) => (p ? Math.min(1, (startOf(b, p.chapter) + p.beat) / lengthOf(b)) : 0);
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** Names of her things without "a" in front, for labels. */
export const plain = (s: string) => cap(s.replace(/^an? /, ''));

export const openBook = (b: BookMeta) => { useBilli.getState().open(b); closeSheet(); useNav.getState().go('reading'); };

/** What happens to the reader's file, said before the first one is chosen. */
export async function addBook() {
  const s = useBilli.getState(), job = useJob.getState().job;
  if (job && (job.state === 'working' || job.state === 'asking')) { openSheet(<JobSheet />, '#FDF3DC'); return; }
  if (!booksLeft()) { openSheet(<NoneLeft />); return; }
  if (!s.seen.includes('ai')) { openSheet(<Notice />); return; }
  if ((await pickBook()) === 'picked') openSheet(<JobSheet />, '#FDF3DC');
}

function Notice() {
  const go = async () => { useBilli.getState().seen_('ai'); closeSheet(); if ((await pickBook()) === 'picked') openSheet(<JobSheet />, '#FDF3DC'); };
  return (
    <View style={{ gap: 12 }}>
      <T k="head">Before your first book</T>
      <T>{SERVER ? 'To turn a book into beats, its text is sent to an AI model. The model decides where each beat ends and how she feels about it. It never changes the author’s words, and nobody else can see your book.' : 'This version sorts your book into beats on the phone itself. The file isn’t sent anywhere, and nobody else can see it.'}</T>
      <T c={W.soft}>EPUB, Word, text and web pages work. Books locked by a shop, Kindle files and scans don’t.</T>
      <Btn label="Choose a file" onPress={go} />
    </View>
  );
}
function NoneLeft() {
  const kind = useBilli((s) => s.plan.kind);
  return (
    <View style={{ gap: 12 }}>
      <T k="head">{kind === 'none' ? 'You need a plan to add books' : 'No more books of your own this month'}</T>
      <T>{kind === 'trial' ? 'The trial includes one book of your own, and you’ve added it. The shared shelf is still open.' : kind === 'none' ? 'Your own shelf and the shared one are still here to read.' : 'More open up on the first of next month. The shared shelf is still open.'}</T>
      <Btn label="See the plans" onPress={() => { closeSheet(); useNav.getState().show({ id: 'plans' }); }} />
    </View>
  );
}

/** Follows one book from file to shelf. */
export function JobSheet() {
  const job = useJob((s) => s.job), { width } = useBox(), director = useDirector(false), cast = useCast(), state = job?.state;
  useEffect(() => { if (state === 'working') director.play('N7'); else if (state === 'ready') director.play('N8'); else if (state === 'failed') director.play('N9'); }, [state, director]);
  if (!job) return null;
  const edit = (p: Partial<typeof job>) => useJob.setState({ job: { ...job, ...p } });
  if (job.state === 'asking') return (
    <View style={{ gap: 12 }}>
      <T k="head">Is this right?</T>
      <Field label="Title" value={job.title} onChangeText={(title) => edit({ title })} /><Field label="Author" placeholder="Author" value={job.author} onChangeText={(author) => edit({ author })} />
      <T k="lead" style={{ marginTop: 4 }}>What kind of book is it?</T>
      <T k="small" c={W.soft}>It decides which land you’ll walk through, and how it shapes her.</T>
      <Row gap={8} style={{ flexWrap: 'wrap' }}>{GENRES.map((g) => <Chip key={g} label={GENRE_NAME[g]} on={job.genre === g} onPress={() => edit({ genre: g })} />)}</Row>
      <Btn label={`Add it, ${job.total} ${job.total === 1 ? 'chapter' : 'chapters'}`} onPress={makeBook} style={{ marginTop: 6 }} />
      <Btn kind="quiet" small label="Not this one" onPress={() => { useJob.setState({ job: null }); closeSheet(); }} />
    </View>
  );
  const w = Math.min(width, COLUMN) - 40;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ borderRadius: 22, overflow: 'hidden' }}><Stage director={director} set="ROOM" look={{ weather: 'clear', night: false }} cast={cast} width={w} height={190} floor={34} zoom={1.1} clear={8} /></View>
      <T k="head">{job.state === 'working' ? 'Getting your book ready' : job.state === 'ready' ? `${job.title} is ready` : 'This one didn’t work'}</T>
      {job.state === 'working' && <><Bar share={job.total ? job.done / job.total : 0.04} /><T c={W.soft}>{job.total ? `Chapter ${Math.min(job.total, job.done + 1)} of ${job.total}. You can close this and carry on reading.` : 'Opening the file'}</T></>}
      {job.why && <T>{job.why}</T>}
      {job.state === 'ready' && <Btn label="Start reading" onPress={() => { const b = findBook(job.id, useBilli.getState().uploads); useJob.setState({ job: null }); if (b) openBook(b); }} />}
      {job.state === 'failed' && <Btn label="Try another file" onPress={() => { useJob.setState({ job: null }); closeSheet(); void addBook(); }} />}
    </View>
  );
}

function BookSheet({ book }: { book: BookMeta }) {
  const p = useBilli((s) => s.books[book.id]), shelves = useBilli((s) => s.shelves), st = statusOf(p), total = lengthOf(book), share = shareOf(book, p);
  const [adding, setAdding] = useState(false), [name, setName] = useState(''), [sure, setSure] = useState(false);
  const left = minutes(total * (1 - share) * AVERAGE_BEAT_MS);
  return (
    <View style={{ gap: 14 }}>
      <Row gap={16} style={{ alignItems: 'flex-start' }}>
        <Cover book={book} width={112} />
        <View style={{ flex: 1, gap: 4 }}>
          <T k="head">{book.title}</T>{book.author ? <T>{book.author}</T> : null}
          <T k="small" c={W.soft}>{[GENRE_NAME[book.genre], book.note].filter(Boolean).join('. ')}</T>
          <T k="small" c={W.soft}>{book.chapterSizes.length} {book.chapterSizes.length === 1 ? 'chapter' : 'chapters'}, {total} beats</T>
          <T k="small" c={W.soft}>Leads through {LANDS[book.genre].name}</T>
        </View>
      </Row>
      {st !== 'new' && <View style={{ gap: 6 }}><Bar share={st === 'finished' ? 1 : share} /><T k="small" c={W.soft}>{st === 'finished' ? `Finished. ${p!.beats} beats in ${minutes(p!.ms)}, ${p!.swipes} swipes.` : `${Math.round(share * 100)}% read, about ${left} left`}</T></View>}
      <Btn label={st === 'new' ? 'Start reading' : st === 'finished' ? 'Read it again' : 'Carry on reading'} onPress={() => { if (st === 'finished' && share > 0.97) useBilli.getState().go(book, 0, 0); openBook(book); }} />
      <View>
        <T k="lead" style={{ marginTop: 4, marginBottom: 8 }}>Shelf</T>
        <Row gap={8} style={{ flexWrap: 'wrap' }}>
          <Chip label="None" on={!p?.shelf} onPress={() => useBilli.getState().shelve(book.id)} />
          {shelves.map((s) => <Chip key={s} label={s} on={p?.shelf === s} onPress={() => useBilli.getState().shelve(book.id, s)} />)}
          {!adding && <Chip label="New shelf" icon="plus" onPress={() => setAdding(true)} />}
        </Row>
        {adding && <Row style={{ marginTop: 10 }}><View style={{ flex: 1 }}><Field label="Shelf name" placeholder="Bedtime" value={name} onChangeText={setName} autoFocus maxLength={24} /></View><Btn label="Add" disabled={!name.trim()} onPress={() => { useBilli.getState().shelve(book.id, name.trim()); setAdding(false); setName(''); }} /></Row>}
      </View>
      {book.source === 'upload' && (sure
        ? <View style={{ gap: 8 }}><T>Remove it from this phone? What you kept from it stays in Memory.</T><Row><Btn small kind="plain" label="Keep it" onPress={() => setSure(false)} style={{ flex: 1 }} /><Btn small kind="dark" label="Remove it" onPress={() => { useBilli.getState().dropBook(book.id); void removeText(book.id); closeSheet(); say('Removed'); }} style={{ flex: 1 }} /></Row></View>
        : <Btn kind="quiet" small icon="trash" label="Remove from this phone" onPress={() => setSure(true)} />)}
    </View>
  );
}

type Sort = 'recent' | 'title' | 'author';
const SORTS: [Sort, string][] = [['recent', 'Last read first'], ['title', 'By title'], ['author', 'By author']];

/** She stands a little to the right, so the title stays clear of her ears. */
const ASIDE = 76;
export function Inventory({ active }: { active: boolean }) {
  const { width, top, bottom, side } = useBox(), look = useLook(), cast = useCast({ night: look.night }), director = useDirector();
  const books = useBilli((s) => s.books), uploads = useBilli((s) => s.uploads), current = useBilli((s) => s.current), shelves = useBilli((s) => s.shelves), owned = useBilli((s) => s.owned), wear = useBilli((s) => s.cat.wear), gifts = useBilli((s) => s.gifts);
  const plan = useBilli((s) => s.plan), name = useBilli((s) => s.cat.name), away = useBilli((s) => s.care.place !== 'home'), job = useJob((s) => s.job);
  const [find, setFind] = useState(''), [only, setOnly] = useState<string>('all'), [sort, setSort] = useState<Sort>('recent');
  useEffect(() => { if (active) director.play('T3'); }, [active, director]);

  const now = findBook(current, uploads) ?? LIBRARY[0], p = books[now.id], share = shareOf(now, p);
  const all = useMemo(() => {
    const q = find.trim().toLowerCase();
    return [...uploads, ...LIBRARY]
      .filter((b) => (!q || `${b.title} ${b.author}`.toLowerCase().includes(q)) && (only === 'all' || (['new', 'reading', 'finished'].includes(only) ? statusOf(books[b.id]) === only : books[b.id]?.shelf === only)))
      .sort((a, b) => (sort === 'title' ? a.title.localeCompare(b.title) : sort === 'author' ? a.author.localeCompare(b.author) : (books[b.id]?.last ?? 0) - (books[a.id]?.last ?? 0)));
  }, [uploads, books, find, only, sort]);
  const pad = 18 + side, gap = 16, cw = Math.floor((width - pad * 2 - gap * 2 - 20) / 3), left = Math.max(0, LIMITS[plan.kind] - plan.used), rows = Array.from({ length: Math.ceil(all.length / 3) }, (_, i) => all.slice(i * 3, i * 3 + 3));
  const strip = top + 168;

  return (
    <View style={{ flex: 1, backgroundColor: W.field }}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: BAR + bottom + 28 }}>
        <View style={{ height: strip }}>
          {away ? <View style={{ flex: 1, backgroundColor: C.pale }} /> : <Stage director={director} set="ROOM" look={{ ...look, plain: true }} cast={cast} width={width + ASIDE} height={strip} floor={44} zoom={width / (width + ASIDE)} clear={top + 6} active={active} />}
          <Row style={{ position: 'absolute', top: top + 4, left: pad, right: pad }}>
            <T k="title" style={{ flex: 1 }} c={look.night ? C.white : C.ink}>Inventory</T>
            <Btn icon="shop" label="Shop" onPress={() => useNav.getState().show({ id: 'shop' })} small />
          </Row>
        </View>

        <View style={{ paddingHorizontal: pad, marginTop: -22 }}>
          <Card edge={W.edge} onPress={() => openBook(now)} label={`Continue reading ${now.title}`}>
            <Row gap={16} style={{ alignItems: 'center' }}>
              <Cover book={now} width={78} />
              <View style={{ flex: 1, gap: 3 }}>
                <T k="small" c="#9A5B0A" style={{ fontFamily: F.bold }}>{p ? 'Continue reading' : 'Start here'}</T>
                <T k="head" numberOfLines={2} style={{ fontSize: 18.5, lineHeight: 23 }}>{now.title}</T>
                <T k="small" c={W.soft}>{p ? `${Math.round(share * 100)}% read, ${minutes(lengthOf(now) * (1 - share) * AVERAGE_BEAT_MS)} left` : now.author}</T>
                <View style={{ marginTop: 6 }}><Bar share={share} /></View>
              </View>
            </Row>
          </Card>

          {job && (
            <Card edge={W.edge} bg="#FDF3DC" pad={14} style={{ marginTop: 12 }} onPress={() => openSheet(<JobSheet />, '#FDF3DC')} label={`${job.title}, see progress`}>
              <Row><View style={{ flex: 1, gap: 6 }}><T k="small" style={{ fontFamily: F.bold }} numberOfLines={1}>{job.title}</T>{job.state === 'working' ? <Bar share={job.total ? job.done / job.total : 0.04} /> : <T k="small" c={W.soft}>{job.state === 'ready' ? 'Ready to read' : job.state === 'asking' ? 'Waiting for your answer' : 'Didn’t work. Tap to see why.'}</T>}</View><Icon name="next" size={18} /></Row>
            </Card>
          )}

          <Section title="Books" c={W.text} right={<Btn small kind="plain" icon="plus" label="Add your own" onPress={addBook} />} />
          <Row gap={8}>
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <Field label="Search your books" placeholder="Search" value={find} onChangeText={setFind} style={{ paddingLeft: 44, minHeight: 46 }} autoCorrect={false} />
              <View pointerEvents="none" style={{ position: 'absolute', left: 14 }}><Icon name="search" size={20} color={W.soft} /></View>
            </View>
            <IconBtn name="sort" label="Sort" bg={C.white} onPress={() => openSheet(<View><T k="head" style={{ marginBottom: 6 }}>Sort books</T>{SORTS.map(([k, n], i) => <Line key={k} title={n} last={i === 2} right={sort === k ? <Icon name="check" /> : <View />} onPress={() => { setSort(k); closeSheet(); }} />)}</View>)} />
          </Row>
        </View>
        <Side pad={pad} style={{ marginTop: 10 }}>{[['all', 'All'], ['reading', 'Reading'], ['new', 'New'], ['finished', 'Finished'], ...shelves.map((s) => [s, s])].map(([k, n]) => <Chip key={k} label={n} on={only === k} onPress={() => setOnly(k)} />)}</Side>

        <View style={{ paddingHorizontal: pad, marginTop: 16 }}>
          {!rows.length && <T c={W.soft} style={{ paddingVertical: 24 }}>{find ? `Nothing here matches “${find.trim()}”.` : 'No books on this shelf yet. Open a book and put it here.'}</T>}
          {rows.map((row, i) => (
            <View key={i} style={{ marginBottom: 16 }}>
              <Row gap={gap} style={{ paddingHorizontal: 10, alignItems: 'flex-end' }}>
                {row.map((b) => (
                  <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={`${b.title}, ${statusOf(books[b.id])}`} onPress={() => openSheet(<BookSheet book={b} />)} style={({ pressed }) => ({ transform: [{ translateY: pressed ? -5 : 0 }] })}><Cover book={b} width={cw} style={{ borderBottomLeftRadius: 2, borderBottomRightRadius: 2 }} /></Pressable>
                ))}
              </Row>
              <View style={styles.plank} />
              <Row gap={gap} style={{ paddingHorizontal: 10, marginTop: 6 }}>
                {row.map((b) => { const s = statusOf(books[b.id]); return <Row key={b.id} gap={4} style={{ width: cw }}>{s === 'finished' ? <Icon name="check" size={15} width={2.8} /> : s === 'new' ? <View style={styles.new} /> : null}<T k="tiny" c={W.text}>{s === 'new' ? 'New' : s === 'finished' ? 'Finished' : `${Math.max(1, Math.round(shareOf(b, books[b.id]) * 100))}% read`}</T></Row>; })}
              </Row>
            </View>
          ))}
          <T k="small" c={W.soft}>{plan.kind === 'none' ? 'Choose a plan to add books of your own.' : plan.kind === 'trial' ? (left ? 'Your trial includes one book of your own.' : 'You’ve added the one book your trial includes.') : `You can add ${left} more ${left === 1 ? 'book' : 'books'} of your own this month.`}</T>

          <Section title={`${name}’s things`} note="Tap something to put it on her" />
          <Row gap={10} style={{ flexWrap: 'wrap' }}>
            {owned.map((i) => {
              const can = i in SLOT, on = can && wear.includes(i as Item), w = (width - pad * 2 - 30) / 4;
              return (
                <Pressable key={i} accessibilityRole="button" aria-selected={on} accessibilityLabel={`${plain(ITEM_NAME[i])}${on ? ', wearing' : ''}`} style={{ width: w }}
                  onPress={() => { if (can) { useBilli.getState().wear(i as Item); say(on ? `Took off ${ITEM_NAME[i].replace(/^an? /, 'the ')}` : `${name} is wearing ${ITEM_NAME[i]}`); } else { useNav.getState().go('cat'); } }}>
                  <View style={{ height: w, borderRadius: 18, backgroundColor: on ? C.amber[2] : '#FBE7C0', borderWidth: on ? 3 : 0, borderColor: C.orange, alignItems: 'center', justifyContent: 'center' }}><ItemPic item={i} size={w * 0.8} /></View>
                  <T k="tiny" center style={{ marginTop: 4 }} numberOfLines={1}>{plain(ITEM_NAME[i])}</T>
                </Pressable>
              );
            })}
          </Row>

          <Section title="Gifts from her" note={gifts.length ? undefined : 'She brings one home each day you fill her belly.'} />
        </View>
        {gifts.length > 0 && (
          <Side pad={pad} gap={12}>
            {[...gifts].reverse().map((g, i) => (
              <View key={i} style={{ width: 82, alignItems: 'center' }}><View style={styles.gift}><ItemPic gift={g.id} size={56} /></View><T k="tiny" center numberOfLines={2} style={{ marginTop: 4 }}>{plain(giftName(g.id))}</T><T k="tiny" c={W.soft}>Day {g.streak}</T></View>
            ))}
          </Side>
        )}
      </ScrollView>
      <BarStrip color={W.bar} edge={W.edge} />
    </View>
  );
}
export type { Genre };

const styles = StyleSheet.create({
  plank: { height: 13, borderRadius: 3, backgroundColor: C.wood, borderBottomWidth: 4, borderBottomColor: C.woodDark },
  new: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.orange },
  gift: { width: 76, height: 76, borderRadius: 38, backgroundColor: '#FBE7C0', alignItems: 'center', justifyContent: 'center' },
});
