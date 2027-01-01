import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { findBook } from '../../books/library';
import { GENRES, type Genre } from '../../books/types';
import { GENRE_NAME, MEMORIES } from '../../care/lore';
import { catLabel } from '../../cat/cats';
import { group, type Art } from '../../cat/draw';
import { LANDS, type Land } from '../../cat/lands';
import { HOME } from '../../cat/pose';
import { drawCat } from '../../cat/puppet';
import { useBilli } from '../../state/store';
import { useNav } from '../../state/nav';
import type { KeptKind, Memorial, Word } from '../../state/types';
import { C, F } from '../../theme';
import { useCast, useDirector, useLook } from '../../ui/cast';
import { Icon } from '../../ui/icons';
import { Btn, Card, Chip, Field, Row, Side, T } from '../../ui/kit';
import { Postcard } from '../../ui/LandView';
import { closeSheet, openSheet } from '../../ui/sheet';
import { Picture, Stage } from '../../ui/Stage';
import { Meaning } from '../ReadingSheets';
import { Empty, KIND, KeptCard, SOFT, dateOf, dayOf } from './parts';

const PAGE = 40;
const More = ({ left, onPress }: { left: number; onPress: () => void }) => (left > 0 ? <Btn small kind="plain" label={`Show ${Math.min(left, PAGE)} more`} onPress={onPress} style={{ alignSelf: 'center', marginTop: 4 }} /> : null);
const read = () => useNav.getState().go('reading');

export function WordList({ land }: { land: Land }) {
  const words = useBilli((s) => s.words), uploads = useBilli((s) => s.uploads), name = useBilli((s) => s.cat.name), [find, setFind] = useState(''), [n, setN] = useState(PAGE);
  if (!words.length) return <Empty title="No words yet" line={`Tap a word while you read. ${name} learns it with you and keeps it here.`} act="Go and find one" onPress={read} />;
  const q = find.trim().toLowerCase(), list = words.filter((w) => !q || w.word.includes(q) || w.meaning.toLowerCase().includes(q));
  return (
    <View style={{ gap: 9 }}>
      {words.length > 8 && <Field label="Search your words" placeholder="Search your words" value={find} onChangeText={setFind} autoCorrect={false} autoCapitalize="none" style={{ minHeight: 46 }} />}
      {list.slice(0, n).map((w) => <WordCard key={w.word} w={w} edge={land.edge} from={findBook(w.book, uploads)?.title} />)}
      {!list.length && <T center style={{ paddingVertical: 20 }}>None of your words match “{find.trim()}”.</T>}
      <More left={list.length - n} onPress={() => setN(n + PAGE)} />
    </View>
  );
}
function WordCard({ w, edge, from }: { w: Word; edge: string; from?: string }) {
  return (
    <Card edge={edge} pad={14} onPress={() => openSheet(<Meaning raw={w.word} at={w} />)} label={`${w.word}: ${w.meaning}`}>
      <T k="head">{w.word}</T><T k="read" numberOfLines={2} style={{ fontSize: 15, lineHeight: 22 }}>{w.meaning}</T>{from && <T k="tiny" c={SOFT} style={{ marginTop: 5 }}>{from}, {dateOf(dayOf(w.at), { mid: true })}</T>}
    </Card>
  );
}

/** She opens the scrapbook and lies down beside it while you look through. */
function Scrapbook({ edge, width, active }: { edge: string; width: number; active: boolean }) {
  const d = useDirector(false), cast = useCast(), look = useLook(), plain = useMemo(() => ({ ...look, plain: true }), [look]);
  useEffect(() => { d.play('T6', { delay: 0.25, hold: 1e9 }); }, [d]);
  return <View style={{ borderRadius: 20, backgroundColor: edge, paddingBottom: 3, marginBottom: 3 }}><View style={{ borderRadius: 20, overflow: 'hidden' }}><Stage director={d} set="ROOM" look={plain} cast={cast} width={width} height={148} floor={34} zoom={1.22} active={active} /></View></View>;
}

const KINDS: KeptKind[] = ['quote', 'note', 'like', 'pin', 'share'];
export function Keepsakes({ land, inset, width, active }: { land: Land; inset: number; width: number; active: boolean }) {
  const kept = useBilli((s) => s.kept), uploads = useBilli((s) => s.uploads), [only, setOnly] = useState<KeptKind | 'all'>('all'), [n, setN] = useState(PAGE);
  if (!kept.length) return <Empty title="Nothing kept yet" line="Save a line, write a note or drop a pin while you read. It waits for you here, and on the trail." act="Keep reading" onPress={read} />;
  const here = useBilli.getState().care.place === 'home' && useBilli.getState().plan.kind !== 'none', list = kept.filter((k) => only === 'all' || k.kind === only), count = (k: KeptKind) => kept.filter((x) => x.kind === k).length;
  return (
    <View style={{ gap: 9 }}>
      {here && <Scrapbook edge={land.edge} width={width} active={active} />}
      <Side pad={inset} style={{ marginHorizontal: -inset, marginBottom: 3 }}>
        <Chip label="All" on={only === 'all'} onPress={() => setOnly('all')} />
        {KINDS.filter((k) => count(k)).map((k) => <Chip key={k} icon={KIND[k].icon} label={`${KIND[k].many} ${count(k)}`} on={only === k} onPress={() => { setOnly(k); setN(PAGE); }} />)}
      </Side>
      {list.slice(0, n).map((k) => <KeptCard key={k.id} k={k} edge={land.edge} where={`${findBook(k.book, uploads)?.title ?? 'A book you removed'}, ${dateOf(dayOf(k.at), { mid: true })}`} />)}
      {!list.length && <T center style={{ paddingVertical: 20 }}>You haven’t kept any of these.</T>}
      <More left={list.length - n} onPress={() => setN(n + PAGE)} />
    </View>
  );
}

/** Ten lands. Each opens with the first beat of that kind of book. */
export function Atlas({ land, width }: { land: Land; width: number }) {
  const taste = useBilli((s) => s.cat.taste), name = useBilli((s) => s.cat.name), w = (width - 12) / 2, seen = GENRES.filter((g) => taste[g]).length;
  const order = useMemo(() => [...GENRES].sort((a, b) => (taste[b] ?? 0) - (taste[a] ?? 0)), [taste]);
  return (
    <View>
      <T style={{ marginBottom: 12 }}>{seen === GENRES.length ? `${name} has walked in every land there is.` : `${name} has walked in ${seen} of ten lands. Every kind of book leads to a different one.`}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {order.map((g: Genre) => {
          const beats = taste[g] ?? 0, L = LANDS[g];
          return (
            <Card key={g} edge={land.edge} pad={0} style={{ width: w }}>
              <View style={{ borderTopLeftRadius: 20, borderTopRightRadius: 20, overflow: 'hidden', backgroundColor: '#E9E2CF' }}>
                <Postcard genre={g} width={w} height={96} from={120} faded={!beats} />
                {!beats && <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}><View style={styles.q}><T k="head" maxFontSizeMultiplier={1}>?</T></View></View>}
              </View>
              <View style={{ padding: 12 }}><T k="lead" numberOfLines={1} style={{ fontSize: 16 }}>{beats ? L.name : 'Not found yet'}</T><T k="small" c={SOFT} numberOfLines={2}>{beats ? `${beats.toLocaleString()} beats of ${GENRE_NAME[g].toLowerCase()}` : `Read ${GENRE_NAME[g].toLowerCase()} to get there`}</T></View>
            </Card>
          );
        })}
      </View>
    </View>
  );
}

export function DiaryPages({ land }: { land: Land }) {
  const diary = useBilli((s) => s.diary), name = useBilli((s) => s.cat.name), [n, setN] = useState(PAGE);
  if (!diary.length) return <Empty title="A blank page" line={`${name} writes one line on any day something happens.`} />;
  return (
    <View style={{ gap: 9 }}>
      <T style={{ marginBottom: 3 }}>{name} writes one line a day. She knows you read it.</T>
      {diary.slice(0, n).map((d) => <Card key={d.day} edge={land.edge} pad={16}><T k="small" c="#9A5B0A" style={{ fontFamily: F.bold, marginBottom: 3 }}>{dateOf(d.day)}</T><T k="read">{d.text}</T></Card>)}
      <More left={diary.length - n} onPress={() => setN(n + PAGE)} />
    </View>
  );
}

/** What the laboratory never wrote down, and the cats who are remembered. */
export function Past({ land, width }: { land: Land; width: number }) {
  const done = useBilli((s) => s.done), past = useBilli((s) => s.past), name = useBilli((s) => s.cat.name), w = (width - 20) / 3, n = Math.min(done.length, MEMORIES.length);
  return (
    <View style={{ gap: 12 }}>
      {[...past].reverse().map((m, i) => <Memorial_ key={i} m={m} edge={land.edge} width={width} />)}
      <T k="head" style={{ marginTop: past.length ? 10 : 0 }}>Before you met</T>
      <T style={{ marginTop: -6, marginBottom: 2 }}>{n === MEMORIES.length ? `${name} remembers all of it now.` : n ? `${name} gets one memory back with every book you finish. ${MEMORIES.length - n} are still missing.` : `${name} doesn’t remember much. She gets one memory back with every book you finish together.`}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {MEMORIES.map((m, i) => (i < n ? (
          <Card key={i} edge="#C9A870" bg="#F2DFBB" pad={12} style={{ width: w }} onPress={() => openSheet(<Recall n={i} />, '#F2DFBB')} label={`Memory ${i + 1}: ${m.title}`}>
            <View style={{ minHeight: 84, justifyContent: 'space-between' }}><Icon name="tag" size={22} full={C.amber[1]} color="#6B4A2A" /><T k="lead" c="#4A3219" style={{ fontSize: 15, lineHeight: 18 }}>{m.title}</T></View>
          </Card>
        ) : (
          <View key={i} accessible accessibilityLabel={`Memory ${i + 1}, not found yet`} style={{ width: w, minHeight: 111, borderRadius: 20, borderWidth: 3, borderStyle: 'dashed', borderColor: land.edge, alignItems: 'center', justifyContent: 'center' }}><T k="head" style={{ opacity: 0.6 }}>?</T></View>
        )))}
      </View>
    </View>
  );
}
function Recall({ n }: { n: number }) {
  const m = MEMORIES[n], id = useBilli((s) => s.done[n]), book = findBook(id, useBilli((s) => s.uploads));
  return (
    <View style={{ gap: 10 }}>
      <T k="title" c="#4A3219">{m.title}</T><T k="read" c="#4A3219" style={{ fontSize: 18, lineHeight: 29 }}>{m.text}</T>
      {book && <T k="small" c="#6B4A2A">It came back when you finished {book.title}.</T>}
      <Btn kind="plain" label="See it again" onPress={() => { closeSheet(); useBilli.getState().push({ kind: 'memory', n }); useNav.setState({ moment: true }); }} style={{ marginTop: 8 }} />
    </View>
  );
}
function Memorial_({ m, edge, width }: { m: Memorial; edge: string; width: number }) {
  const uploads = useBilli((s) => s.uploads), book = m.book ? findBook(m.book, uploads) : undefined;
  const art = useMemo<Art>(() => [group(drawCat(m.cat, { ...HOME, turn: 0, eye: 1 }, { stage: m.stage }), 'translate(0 0)')], [m]);
  return (
    <Card edge={edge} pad={18}>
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
  q: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' },
  frame: { padding: 9, backgroundColor: C.woodDark, borderRadius: 4 },
});
