import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { findBook } from '../../books/library';
import { minutes } from '../../books/pace';
import { GENRES, type Genre } from '../../books/types';
import { GENRE_NAME, MEMORIES } from '../../care/lore';
import { catLabel } from '../../cat/cats';
import type { Art } from '../../cat/draw';
import { LANDS } from '../../cat/lands';
import { HOME } from '../../cat/pose';
import { drawCat } from '../../cat/puppet';
import { useBilli } from '../../state/store';
import { useNav } from '../../state/nav';
import type { KeptKind, Memorial, Word } from '../../state/types';
import { C, F } from '../../theme';
import { useCast, useDirector, useLook } from '../../ui/cast';
import { Cover } from '../../ui/Cover';
import { Board, Btn, Card, Chevron, Chip, Field, Row, Side, T, Tile } from '../../ui/kit';
import { Postcard } from '../../ui/LandView';
import { closeSheet, openSheet } from '../../ui/sheet';
import { Picture, Stage } from '../../ui/Stage';
import { Sticker } from '../../ui/Sticker';
import { Meaning } from '../ReadingSheets';
import { Empty, KIND, KeptCard, SOFT, dateOf, dayOf } from './parts';
import { showFinished } from './Trail';

const PAGE = 40, BROWN = '#6A4321';
const More = ({ left, onPress }: { left: number; onPress: () => void }) => (left > 0 ? <Btn small kind="plain" label={`Show ${Math.min(left, PAGE)} more`} onPress={onPress} style={{ alignSelf: 'center', marginTop: 4 }} /> : null);
const read = () => useNav.getState().go('reading');

/** Every book that was read to the end, with the time it took and how often the page was moved on. */
export function Finishes() {
  const done = useBilli((s) => s.done), books = useBilli((s) => s.books), uploads = useBilli((s) => s.uploads), name = useBilli((s) => s.cat.name);
  const list = done.map((id, n) => ({ id, n, book: findBook(id, uploads), p: books[id] })).filter((b) => b.book).reverse(), ms = list.reduce((a, b) => a + (b.p?.ms ?? 0), 0);
  if (!list.length) return <Empty sticker="books" title="No finished books yet" line={`When you reach the last page, the book comes to rest here, and ${name} remembers something.`} act="Keep reading" onPress={read} />;
  return (
    <Board title="Books you’ve finished" note={`${minutes(ms)} of reading, side by side.`} count={`${list.length} ${list.length === 1 ? 'book' : 'books'}`}>
      {list.map(({ id, n, book, p }) => (
        <Pressable key={id} accessibilityRole="button" accessibilityLabel={`${book!.title}. ${minutes(p?.ms ?? 0)}, ${p?.swipes ?? 0} scrolls.`} onPress={() => showFinished(book!, n)} style={({ pressed }) => [styles.book, { opacity: pressed ? 0.75 : 1 }]}>
          <Cover book={book!} width={46} />
          <View style={{ flex: 1 }}>
            <T k="lead" numberOfLines={2}>{book!.title}</T>
            <T k="small" c={SOFT}>{minutes(p?.ms ?? 0)}, {(p?.swipes ?? 0).toLocaleString()} scrolls</T>
            {p?.finished ? <T k="small" c={SOFT}>Finished {dateOf(dayOf(p.finished), { mid: true })}</T> : null}
          </View>
          <Chevron />
        </Pressable>
      ))}
    </Board>
  );
}

export function WordList() {
  const words = useBilli((s) => s.words), uploads = useBilli((s) => s.uploads), name = useBilli((s) => s.cat.name), [find, setFind] = useState(''), [n, setN] = useState(PAGE);
  if (!words.length) return <Empty sticker="words" title="No words yet" line={`Tap a word while you read. ${name} learns it with you and keeps it here.`} act="Go and find one" onPress={read} />;
  const q = find.trim().toLowerCase(), list = words.filter((w) => !q || w.word.includes(q) || w.meaning.toLowerCase().includes(q));
  return (
    <View style={{ gap: 9 }}>
      {words.length > 8 && <Field label="Search your words" placeholder="Search your words" value={find} onChangeText={setFind} autoCorrect={false} autoCapitalize="none" style={{ borderColor: 'transparent' }} />}
      {list.slice(0, n).map((w) => <WordCard key={w.word} w={w} from={findBook(w.book, uploads)?.title} />)}
      {!list.length && <T center style={{ paddingVertical: 20 }}>None of your words match “{find.trim()}”.</T>}
      <More left={list.length - n} onPress={() => setN(n + PAGE)} />
    </View>
  );
}
/** A slip from a card index, with the hole for its rod. */
function WordCard({ w, from }: { w: Word; from?: string }) {
  return (
    <Card pad={14} onPress={() => openSheet(<Meaning raw={w.word} at={w} />)} label={`${w.word}: ${w.meaning}`}>
      <Row gap={12} style={{ alignItems: 'flex-start' }}>
        <View style={styles.initial}><T k="head" c={C.white} maxFontSizeMultiplier={1}>{w.word[0].toUpperCase()}</T></View>
        <View style={{ flex: 1 }}><T k="head">{w.word}</T><T k="read" numberOfLines={2} style={{ fontSize: 15, lineHeight: 22 }}>{w.meaning}</T>{from && <T k="tiny" c={SOFT} style={{ marginTop: 5 }}>{from}, {dateOf(dayOf(w.at), { mid: true, short: true })}</T>}</View>
      </Row>
    </Card>
  );
}

/** She opens the scrapbook and lies down beside it while you look through. */
function Scrapbook({ width, active }: { width: number; active: boolean }) {
  const d = useDirector(false), cast = useCast(), look = useLook(), plain = useMemo(() => ({ ...look, plain: true }), [look]);
  useEffect(() => { d.play('T6', { delay: 0.25, hold: 1e9 }); }, [d]);
  return <Card pad={7} style={{ marginBottom: 3 }}><View style={{ borderRadius: 14, overflow: 'hidden' }}><Stage director={d} set="ROOM" look={plain} cast={cast} width={width - 14} height={156} floor={36} zoom={1.2} active={active} /></View></Card>;
}

const KINDS: KeptKind[] = ['quote', 'note', 'like', 'pin', 'share'];
export function Keepsakes({ inset, width, active }: { inset: number; width: number; active: boolean }) {
  const kept = useBilli((s) => s.kept), uploads = useBilli((s) => s.uploads), [only, setOnly] = useState<KeptKind | 'all'>('all'), [n, setN] = useState(PAGE);
  if (!kept.length) return <Empty sticker="mark" title="Nothing kept yet" line="Save a line, write a note or drop a pin while you read. It waits for you here, and on the trail." act="Keep reading" onPress={read} />;
  const here = useBilli.getState().care.place === 'home' && useBilli.getState().plan.kind !== 'none', list = kept.filter((k) => only === 'all' || k.kind === only), count = (k: KeptKind) => kept.filter((x) => x.kind === k).length;
  return (
    <View style={{ gap: 9 }}>
      {here && <Scrapbook width={width} active={active} />}
      <Side pad={inset} style={{ marginHorizontal: -inset, marginBottom: 3 }}>
        <Chip label={`All ${kept.length}`} on={only === 'all'} onPress={() => setOnly('all')} />
        {KINDS.filter((k) => count(k)).map((k) => <Chip key={k} label={`${KIND[k].many} ${count(k)}`} on={only === k} onPress={() => { setOnly(k); setN(PAGE); }} />)}
      </Side>
      {list.slice(0, n).map((k) => <KeptCard key={k.id} k={k} where={`${findBook(k.book, uploads)?.title ?? 'A book you removed'}, ${dateOf(dayOf(k.at), { mid: true, short: true })}`} />)}
      {!list.length && <T center style={{ paddingVertical: 20 }}>You haven’t kept any of these.</T>}
      <More left={list.length - n} onPress={() => setN(n + PAGE)} />
    </View>
  );
}

/** Ten lands. Each opens with the first beat of that kind of book. */
export function Atlas({ width }: { width: number }) {
  const taste = useBilli((s) => s.cat.taste), name = useBilli((s) => s.cat.name), w = Math.floor((width - 32 - 12) / 2), seen = GENRES.filter((g) => taste[g]).length;
  const order = useMemo(() => [...GENRES].sort((a, b) => (taste[b] ?? 0) - (taste[a] ?? 0)), [taste]);
  return (
    <Board title="Ten lands" note={seen === GENRES.length ? `${name} has walked in every one of them.` : 'Every kind of book leads to a different one.'} count={`${seen} / ${GENRES.length}`}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {order.map((g: Genre) => {
          const beats = taste[g] ?? 0, L = LANDS[g];
          return (
            <View key={g} accessible accessibilityLabel={beats ? `${L.name}, ${beats} beats of ${GENRE_NAME[g].toLowerCase()}` : `Not found yet. Read ${GENRE_NAME[g].toLowerCase()} to get there.`} style={{ width: w }}>
              <View style={{ borderRadius: 14, overflow: 'hidden', backgroundColor: '#F0DFC6', borderWidth: 4, borderColor: C.white }}>
                {beats ? <Postcard genre={g} width={w - 8} height={92} from={120} /> : <View style={{ height: 92, alignItems: 'center', justifyContent: 'center' }}><T k="huge" c={BROWN} style={{ opacity: 0.35 }} maxFontSizeMultiplier={1}>?</T></View>}
              </View>
              <T k="small" c={BROWN} center numberOfLines={1} style={{ fontFamily: F.bold, marginTop: 5 }}>{beats ? L.name : '???'}</T>
              <T k="tiny" c={SOFT} center numberOfLines={2}>{beats ? `${beats.toLocaleString()} beats of ${GENRE_NAME[g].toLowerCase()}` : `Read ${GENRE_NAME[g].toLowerCase()} to get there`}</T>
            </View>
          );
        })}
      </View>
    </Board>
  );
}

/** One notebook. She writes a single line on any day something happens. */
export function DiaryPages() {
  const diary = useBilli((s) => s.diary), name = useBilli((s) => s.cat.name), [n, setN] = useState(PAGE);
  if (!diary.length) return <Empty sticker="diary" title="A blank page" line={`${name} writes one line on any day something happens.`} />;
  return (
    <View style={{ gap: 12 }}>
      <Board title={`${name}’s diary`} note="One line a day. She knows you read it." strap={C.collar} bg={C.white}>
        {diary.slice(0, n).map((d) => <View key={d.day} style={styles.entry}><T k="caps" c="#9A5B0A" style={{ marginBottom: 3 }}>{dateOf(d.day)}</T><T style={{ fontFamily: F.readItalic, fontSize: 17, lineHeight: 26 }}>{d.text}</T></View>)}
      </Board>
      <More left={diary.length - n} onPress={() => setN(n + PAGE)} />
    </View>
  );
}

/** What the laboratory never wrote down, and the cats who are remembered. */
export function Past({ width }: { width: number }) {
  const done = useBilli((s) => s.done), past = useBilli((s) => s.past), name = useBilli((s) => s.cat.name), w = Math.floor((width - 32 - 20) / 3), n = Math.min(done.length, MEMORIES.length);
  return (
    <View style={{ gap: 14 }}>
      {[...past].reverse().map((m, i) => <Memorial_ key={i} m={m} width={width} />)}
      <Board title="Before you met" note={n === MEMORIES.length ? `${name} remembers all of it now.` : `${name} gets one memory back with every book you finish.`} count={`${n} / ${MEMORIES.length}`}>
        <Row gap={10} style={{ flexWrap: 'wrap', alignItems: 'flex-start', rowGap: 12 }}>
          {MEMORIES.map((m, i) => (i < n
            ? <Tile key={i} size={w} bg="#FBE3B4" label={`Memory ${i + 1}: ${m.title}`} name={m.title} onPress={() => openSheet(<Recall n={i} />, { sticker: 'tag', field: '#F8E7C4' })}><Sticker name="tag" size={w * 0.7} tilt={i % 2 ? 5 : -5} /></Tile>
            : <Tile key={i} size={w} bg="#F0DFC6" label={`Memory ${i + 1}, not found yet`} name="???" />))}
        </Row>
      </Board>
    </View>
  );
}
function Recall({ n }: { n: number }) {
  const m = MEMORIES[n], id = useBilli((s) => s.done[n]), book = findBook(id, useBilli((s) => s.uploads));
  return (
    <View style={{ gap: 10 }}>
      <T k="title" center c="#4A3219">{m.title}</T><T k="read" c="#4A3219" style={{ fontSize: 18, lineHeight: 29 }}>{m.text}</T>
      {book && <T k="small" c="#6B4A2A">It came back when you finished {book.title}.</T>}
      <Btn kind="plain" label="See it again" onPress={() => { closeSheet(); useBilli.getState().push({ kind: 'memory', n }); useNav.setState({ moment: true }); }} style={{ marginTop: 8 }} />
    </View>
  );
}
/** A framed picture, and what there is to say. */
function Memorial_({ m, width }: { m: Memorial; width: number }) {
  const uploads = useBilli((s) => s.uploads), book = m.book ? findBook(m.book, uploads) : undefined;
  const art = useMemo<Art>(() => drawCat(m.cat, { ...HOME, turn: 0, eye: 1 }, { stage: m.stage }), [m]);
  return (
    <Card pad={18}>
      <View style={{ alignItems: 'center' }}>
        <View style={styles.frame}><View style={{ backgroundColor: C.cream }}><Picture art={art} view="-120 -250 240 270" width={width * 0.42} height={width * 0.47} /></View></View>
        <T k="title" style={{ marginTop: 14 }}>{m.name}</T>
        <T c={SOFT} center>{dateOf(m.from, { year: true })} to {dateOf(m.to, { year: true, mid: true })}</T>
        {book && <T center style={{ marginTop: 10 }}>The last book she heard was {book.title}.</T>}
        {m.words ? <T k="read" center style={{ marginTop: 10 }}>“{m.words}”</T> : null}
        <T k="small" c={SOFT} center style={{ marginTop: 10 }}>{catLabel(m.cat)}</T>
      </View>
    </Card>
  );
}
const styles = StyleSheet.create({
  book: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.white, borderRadius: 16, padding: 10 },
  initial: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.leafDark, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-4deg' }] },
  entry: { borderTopWidth: 1.5, borderTopColor: '#EAD9B6', paddingTop: 11 },
  frame: { padding: 9, backgroundColor: C.woodDark, borderRadius: 4 },
});
