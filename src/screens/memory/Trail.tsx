import { memo, useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { findBook } from '../../books/library';
import { minutes } from '../../books/pace';
import type { BookMeta } from '../../books/types';
import { GENRE_NAME, MEMORIES } from '../../care/lore';
import type { CatId } from '../../cat/cats';
import { group, type Art } from '../../cat/draw';
import { flat } from '../../cat/flat';
import { LANDS, type Land } from '../../cat/lands';
import { HOME } from '../../cat/pose';
import { pawPrint } from '../../cat/props';
import { drawCat } from '../../cat/puppet';
import { setArt } from '../../cat/sets';
import { lengthOf, startOf, useBilli } from '../../state/store';
import type { Kept, Progress, Word } from '../../state/types';
import { C, F } from '../../theme';
import { useLook } from '../../ui/cast';
import { Cover } from '../../ui/Cover';
import { Btn, Card, Progress as Track, Row, T, Tap } from '../../ui/kit';
import { Postcard } from '../../ui/LandView';
import { Paper } from '../../ui/Paper';
import { openSheet } from '../../ui/sheet';
import { Picture } from '../../ui/Stage';
import { Face, Sticker } from '../../ui/Sticker';
import { Unknown } from '../../ui/Trail';
import { openBook, shareOf } from '../inventory/Sheets';
import { useBookText } from '../Reading';
import { Meaning } from '../ReadingSheets';
import { KIND, KeptCard, SOFT, dateOf, dayOf, goTo, listOf, showKept } from './parts';

type Side = 'l' | 'r';
const LANE = 26, CARD = 62;

/** Her path down one stop and across to the next, drawn from top to bottom. */
function course(x0: number, x1: number, h: number, bend: number): [number, number][] {
  const pts: [number, number][] = [], y0 = 30, turn = Math.max(y0, h - bend);
  for (let y = y0; y < turn; y += 4) pts.push([x0, y]);
  for (let i = 0; i <= 44; i++) {
    const u = i / 44, v = 1 - u, a = turn + bend * 0.78, b = h - bend * 0.5;
    pts.push([v ** 3 * x0 + 3 * v * v * u * x0 + 3 * v * u * u * x1 + u ** 3 * x1, v ** 3 * turn + 3 * v * v * u * a + 3 * v * u * u * b + u ** 3 * h]);
  }
  return pts;
}

/** Paw prints where she has been, dots where she hasn't. */
const Path_ = memo(function Path_({ w, h, side, to, bend, walked, ink }: { w: number; h: number; side: Side; to: Side; bend: number; walked: boolean; ink: string }) {
  const x = (s: Side) => (s === 'l' ? LANE : w - LANE);
  const art = useMemo<Art>(() => {
    if (!walked) return [];
    const pts = course(x(side), x(to), h, bend), out: Art = [];
    let gone = 0, next = 34, left = 1;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], d = Math.hypot(bx - ax, by - ay);
      gone += d;
      if (gone < next) continue;
      next += 27; left = -left;
      const a = Math.atan2(ay - by, ax - bx), k = 5.4 * left;
      out.push(group([pawPrint(0, 0, 0.62, ink)], `translate(${(bx - Math.sin(a) * k).toFixed(1)} ${(by + Math.cos(a) * k).toFixed(1)}) rotate(${((a * 180) / Math.PI + 90).toFixed(0)})`));
    }
    return flat(out);
  }, [w, h, side, to, bend, walked, ink]);
  const d = walked ? '' : course(x(side), x(to), h, bend).map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`).join('');
  return <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">{walked ? <Paper art={art} id={`p${side}${h}`} /> : <Path d={d} stroke={ink} strokeWidth={6} strokeLinecap="round" strokeDasharray="0.1 15" fill="none" />}</Svg>;
});

function Stop({ i, w, walked, ink, marker, size = 40, last, bend = 52, children }: { i: number; w: number; walked: boolean; ink: string; marker: ReactNode; size?: number; last?: boolean; bend?: number; children: ReactNode }) {
  const [h, setH] = useState(0), side: Side = i % 2 ? 'r' : 'l', to: Side = i % 2 ? 'l' : 'r';
  return (
    <View onLayout={(e) => setH(e.nativeEvent.layout.height)} style={{ width: w, paddingBottom: last ? 0 : bend }}>
      {h > 0 && !last && <Path_ w={w} h={h} side={side} to={to} bend={bend} walked={walked} ink={ink} />}
      <View style={{ position: 'absolute', top: 24 - size / 2 + 2, [side === 'l' ? 'left' : 'right']: LANE - size / 2 }}>{marker}</View>
      <View style={{ [side === 'l' ? 'marginLeft' : 'marginRight']: CARD, minHeight: 50 }}>{children}</View>
    </View>
  );
}
/** A chapter is a stone on the path, with its number on it. */
const Stone = ({ n, edge, size = 42 }: { n: string | number; edge: string; size?: number }) => <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: edge, paddingBottom: 3 }}><View style={{ flex: 1, borderRadius: size / 2, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}><T style={{ fontFamily: F.title, fontSize: 17, lineHeight: 22 }} maxFontSizeMultiplier={1}>{n}</T></View></View>;

/** Everything kept in one stretch of the trail, lying where it was found. */
function Found({ kept, words }: { kept: Kept[]; words: Word[] }) {
  const [all, setAll] = useState(false), big = kept.filter((k) => k.kind === 'quote' || k.kind === 'note' || k.kind === 'pin'), likes = kept.filter((k) => k.kind === 'like');
  const shown = all ? big : big.slice(0, 3);
  return (
    <View style={{ gap: 8, marginTop: 8 }}>
      {shown.map((k) => <KeptCard key={k.id} k={k} />)}
      {big.length > shown.length && <Btn small kind="quiet" label={`${big.length - shown.length} more here`} onPress={() => setAll(true)} style={{ alignSelf: 'flex-start' }} />}
      {(words.length > 0 || likes.length > 0) && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
          {likes.length > 0 && <Tag label={`${likes.length}`} heart onPress={() => (likes.length === 1 ? showKept(likes[0]) : openSheet(<Likes ids={likes.map((k) => k.id)} />, { sticker: KIND.like.sticker }))} say={`${likes.length} liked ${likes.length === 1 ? 'beat' : 'beats'}`} />}
          {(all ? words : words.slice(0, 8)).map((v) => <Tag key={v.word} label={v.word} onPress={() => openSheet(<Meaning raw={v.word} at={v} />)} />)}
        </View>
      )}
    </View>
  );
}
function Likes({ ids }: { ids: string[] }) {
  const kept = useBilli((s) => s.kept).filter((k) => ids.includes(k.id));
  return <View style={{ gap: 8 }}><T k="title" center style={{ marginBottom: 4 }}>{kept.length} liked beats</T>{kept.map((k) => <KeptCard key={k.id} k={k} />)}</View>;
}
function Tag({ label, heart, onPress, say }: { label: string; heart?: boolean; onPress: () => void; say?: string }) {
  return (
    <Tap accessibilityRole="button" accessibilityLabel={say ?? `${label}, see its meaning`} onPress={onPress} reach={{ top: 5, bottom: 5 }} style={({ pressed }) => [styles.tag, { opacity: pressed ? 0.7 : 1 }]}>
      {heart ? <Sticker name="heart" size={20} edge={0} /> : <View style={styles.hole} />}<T k="small" style={{ fontFamily: F.semi }}>{label}</T>
    </Tap>
  );
}

type Stretch = { from: number; to: number };
/** Chapters where nothing was kept are told in one breath. */
function stretches(list: number[], empty: (i: number) => boolean): Stretch[] {
  const out: Stretch[] = [];
  for (const i of list) { const l = out[out.length - 1]; if (l && empty(i) && empty(l.from) && l.from === i + 1) l.from = i; else out.push({ from: i, to: i }); }
  return out;
}

export function Trail({ book, land, width }: { book: BookMeta; land: Land; width: number }) {
  const s = useBilli(), { books, kept, words, done, uploads, cat, past, care } = s, p: Progress | undefined = books[book.id], text = useBookText(book.id), look = useLook();
  const here = Math.min(p?.chapter ?? 0, book.chapterSizes.length - 1), top = p?.top ?? 0, w = width, home = care.place === 'home', finished = !!p?.finished;
  const title = (i: number) => (typeof text === 'object' ? text.chapters[i]?.title : undefined) ?? `Chapter ${i + 1}`;
  const mine = useMemo(() => {
    const k = new Map<number, Kept[]>(), v = new Map<number, Word[]>();
    for (const x of kept) if (x.book === book.id) k.set(x.chapter, [...(k.get(x.chapter) ?? []), x]);
    for (const x of words) if (x.book === book.id) v.set(x.chapter, [...(v.get(x.chapter) ?? []), x]);
    return { k, v };
  }, [kept, words, book.id]);
  const nothing = (i: number) => !mine.k.get(i)?.some((k) => k.kind !== 'share') && !mine.v.get(i)?.length;
  const all = book.chapterSizes.map((_, i) => i), been = (i: number) => i !== here && startOf(book, i) <= top && !!p;
  const ahead = all.filter((i) => i > here && !been(i)), before = all.filter((i) => i !== here && been(i)).reverse();
  const beat = Math.min(p?.beat ?? 0, book.chapterSizes[here]), size = book.chapterSizes[here];
  const older = done.filter((id) => id !== book.id).reverse(), side = Object.entries(books).filter(([id, b]) => id !== book.id && !b.finished && b.beats > 0).sort((a, b) => b[1].last - a[1].last).map(([id]) => id);

  const rows: { key: string; walked: boolean; size?: number; marker: ReactNode; node: ReactNode; ink?: string }[] = [];
  if (ahead.length) rows.push({
    key: 'fog', walked: false, size: 44, marker: <Unknown size={44} />,
    node: (
      <View style={[styles.fog, { borderColor: land.edge }]}>
        <T k="lead">{title(ahead[0])}</T>
        <T k="small">{ahead.length === 1 ? 'The last chapter of this book' : `Next on the trail, with ${ahead.length - 1} more ${ahead.length === 2 ? 'chapter' : 'chapters'} in the fog behind it`}</T>
      </View>
    ),
  });
  rows.push({
    key: 'here', walked: true, size: 62, marker: home ? <Face id={cat.id} wear={cat.wear} size={62} /> : <Sticker name="mark" size={54} />,
    node: (
      <>
        <Card>
          <T k="caps" c="#9A5B0A">{home ? `${cat.name} is here` : 'Your place'}</T>
          <T k="head">{title(here)}</T>
          <View style={styles.groove}><Track share={beat / size} text={beat >= size ? `All ${size} beats` : `Beat ${beat + 1} of ${size}`} /></View>
          <Btn small sticker="read" label={p ? 'Read on' : 'Set out'} onPress={() => openBook(book)} style={{ marginTop: 10 }} />
        </Card>
        {!nothing(here) && <Found kept={mine.k.get(here) ?? []} words={mine.v.get(here) ?? []} />}
      </>
    ),
  });
  for (const r of stretches(before, nothing)) rows.push({
    key: `c${r.from}`, walked: true, size: 42, marker: <Stone edge={land.edge} n={r.from === r.to ? r.from + 1 : `${r.from + 1}–${r.to + 1}`} />,
    node: r.from === r.to ? (
      <>
        <Pressable accessibilityRole="button" accessibilityLabel={`${title(r.from)}. Walk back here.`} onPress={() => openSheet(<Back book={book} chapter={r.from} title={title(r.from)} />, { sticker: 'map' })} style={{ minHeight: 44 }}><T k="lead">{title(r.from)}</T><T k="small" style={{ opacity: 0.78 }}>{book.chapterSizes[r.from]} beats</T></Pressable>
        {!nothing(r.from) && <Found kept={mine.k.get(r.from) ?? []} words={mine.v.get(r.from) ?? []} />}
      </>
    ) : <View style={{ paddingTop: 4 }}><T k="lead">{r.to - r.from + 1} chapters</T><T k="small" style={{ opacity: 0.78 }}>From {title(r.from)} to {title(r.to)}. Tap a word or keep a line, and it stays on the trail.</T></View>,
  });
  if (p) rows.push({ key: 'start', walked: true, size: 46, marker: <Sticker name="map" size={46} tilt={-5} />, node: <View style={{ paddingTop: 2 }}><T k="lead">You set out into {land.name}</T><T k="small" style={{ opacity: 0.78 }}>{dateOf(dayOf(p.started))}, with {book.title}{finished ? `. Finished ${dateOf(dayOf(p.finished!), { mid: true })}.` : ''}</T></View> });
  for (const id of side) { const b = findBook(id, uploads); if (b) rows.push({ key: `s${id}`, walked: true, size: 46, marker: <Sticker name="read" size={46} tilt={4} />, node: <SideTrail book={b} p={books[id]} /> }); }
  for (const id of older) { const b = findBook(id, uploads); if (b) rows.push({ key: `d${id}`, walked: true, size: 50, marker: <Sticker name="rosette" size={50} tilt={-5} />, node: <Finished book={b} p={books[id]} n={done.indexOf(id)} w={w - CARD} /> }); }
  const first = past.length === 0;
  rows.push({
    key: 'met', walked: true, size: 46, marker: <Sticker name="heart" size={46} tilt={5} />,
    node: <Meeting w={w - CARD} id={cat.id} first={first} look={look} title={first ? 'Where you met' : `${cat.name} came home`} line={first ? `${dateOf(cat.met, { year: true })}. Rain, a canal, and a page.` : `${dateOf(cat.met, { year: true })}, from the Shop.`} />,
  });

  return <View>{rows.map((r, i) => <Stop key={r.key} i={i} w={w} walked={r.walked} ink={land.edge} marker={r.marker} size={r.size ?? 40} last={i === rows.length - 1}>{r.node}</Stop>)}</View>;
}

function Back({ book, chapter, title }: { book: BookMeta; chapter: number; title: string }) {
  return <View style={{ gap: 12 }}><T k="title" center>{title}</T><T center>Your place moves back to the start of this chapter. Everything you’ve read still counts.</T><Btn label="Walk back here" onPress={() => goTo(book, chapter, 0)} /></View>;
}

function SideTrail({ book, p }: { book: BookMeta; p: Progress }) {
  return (
    <Card pad={12} onPress={() => openBook(book)} label={`${book.title}. Take this trail again.`}>
      <Row gap={12}><Cover book={book} width={50} /><View style={{ flex: 1 }}><T k="small" c={SOFT} numberOfLines={1}>{LANDS[book.genre].name}</T><T k="lead" numberOfLines={1}>{book.title}</T><View style={[styles.groove, { marginTop: 5 }]}><Track h={20} share={shareOf(book, p)} text={`${Math.round(shareOf(book, p) * 100)}%`} /></View></View></Row>
    </Card>
  );
}

const nice = (n: number) => n.toLocaleString();
function Finished({ book, p, n, w }: { book: BookMeta; p?: Progress; n: number; w: number }) {
  const kept = useBilli((s) => s.kept).filter((k) => k.book === book.id && k.kind !== 'share'), words = useBilli((s) => s.words).filter((v) => v.book === book.id), memory = MEMORIES[n];
  const found = listOf([[kept.filter((k) => k.kind === 'quote').length, 'quote', 'quotes'], [kept.filter((k) => k.kind === 'note').length, 'note', 'notes'], [words.length, 'word', 'words'], [kept.filter((k) => k.kind === 'like').length, 'like', 'likes']]);
  return (
    <Card pad={7} onPress={() => showFinished(book, n)} label={`${book.title}, finished`}>
      <View style={styles.photo}><Postcard genre={book.genre} width={w - 14} height={112} from={(n * 190) % 800} /></View>
      <View style={{ padding: 8 }}>
        <T k="lead">{book.title}</T>
        {p && <T k="small" c={SOFT}>Finished {dateOf(dayOf(p.finished ?? p.last), { mid: true })}. {minutes(p.ms)}, {nice(p.beats)} beats, {nice(p.swipes)} scrolls.</T>}
        {found ? <T k="small" c={SOFT}>You kept {found}.</T> : null}
        {memory && <Row gap={7} style={{ marginTop: 8 }}><Sticker name="tag" size={26} edge={0} /><T k="small" style={{ fontFamily: F.semi, flex: 1 }}>{memory.title}</T></Row>}
      </View>
    </Card>
  );
}
export const showFinished = (book: BookMeta, n: number) => openSheet(<FinishedSheet book={book} n={n} />, { rise: 62, top: <Cover book={book} width={86} style={{ transform: [{ rotate: '-3deg' }] }} /> });
function FinishedSheet({ book, n }: { book: BookMeta; n: number }) {
  const p = useBilli((s) => s.books[book.id]), kept = useBilli((s) => s.kept).filter((k) => k.book === book.id && k.kind !== 'share'), words = useBilli((s) => s.words).filter((v) => v.book === book.id), memory = MEMORIES[n];
  return (
    <View style={{ gap: 12 }}>
      <View style={{ alignItems: 'center', paddingTop: 20 }}><T k="title" center>{book.title}</T><T c={SOFT} center>{book.author}. {GENRE_NAME[book.genre]}, {nice(lengthOf(book))} beats</T></View>
      {p && <Row gap={9}>{[[minutes(p.ms), 'reading time'], [nice(p.beats), 'beats read'], [nice(p.swipes), 'scrolls']].map(([v, l]) => <View key={l} style={styles.fact}><T k="head" center style={{ fontSize: 19 }}>{v}</T><T k="tiny" c={SOFT} center>{l}</T></View>)}</Row>}
      {memory && <View style={{ backgroundColor: '#F2DFBB', borderRadius: 18, padding: 16, gap: 4 }}><T k="small" style={{ fontFamily: F.bold }}>{memory.title}</T><T k="read" style={{ fontSize: 15.5, lineHeight: 23 }}>{memory.text}</T></View>}
      <Found kept={kept} words={words} />
      <Btn kind="plain" label="Walk it again" onPress={() => { useBilli.getState().go(book, 0, 0); openBook(book); }} />
    </View>
  );
}

function Meeting({ w: wide, id, first, look, title, line }: { w: number; id: CatId; first: boolean; look: ReturnType<typeof useLook>; title: string; line: string }) {
  const art = useMemo<Art>(() => (first ? [group(setArt('CANAL', look).back, 'translate(0 0)'), group(drawCat(id, { ...HOME, turn: -0.3 }, { stage: 0 }), 'translate(52 0)')] : [...setArt('ROOM', { weather: 'clear', night: false }).back, ...drawCat(id, { ...HOME, turn: 0 }, { stage: 0 })]), [id, first]);
  const w = wide - 14, h = 148, unit = 420 / w;
  return (
    <Card pad={7}>
      <View style={styles.photo}><Picture art={art} view={`-190 ${-(h * unit) + 40} 420 ${h * unit}`} width={w} height={h} /></View>
      <View style={{ padding: 8 }}><T k="lead">{title}</T><T k="small" c={SOFT}>{line}</T></View>
    </Card>
  );
}

const styles = StyleSheet.create({
  fog: { borderRadius: 20, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 2.5, borderStyle: 'dashed' },
  groove: { borderRadius: 14, backgroundColor: '#F3E6C8', padding: 1.5, marginTop: 6 },
  photo: { borderRadius: 14, overflow: 'hidden' },
  fact: { flex: 1, borderRadius: 14, backgroundColor: '#F6EAD0', paddingVertical: 10, paddingHorizontal: 4 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: C.white, minHeight: 34, paddingLeft: 10, paddingRight: 13, borderTopRightRadius: 12, borderBottomRightRadius: 12, borderTopLeftRadius: 17, borderBottomLeftRadius: 17 },
  hole: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#D9CBA6' },
});
