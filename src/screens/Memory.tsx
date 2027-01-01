import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Line as Rule } from 'react-native-svg';
import { LIBRARY, findBook } from '../books/library';
import type { BookMeta } from '../books/types';
import { MEMORIES } from '../care/lore';
import { LANDS, type Land } from '../cat/lands';
import { isNight } from '../services/clock';
import { lengthOf, useBilli } from '../state/store';
import { SPOTS, useNav, type Spot } from '../state/nav';
import { C, F } from '../theme';
import { useCast, useStill } from '../ui/cast';
import { CatHead } from '../ui/CatHead';
import { useBox } from '../ui/frame';
import { Icon } from '../ui/icons';
import { Chip, Side, T } from '../ui/kit';
import { LandView } from '../ui/LandView';
import { BAR, BarStrip } from '../ui/Pager';
import { Atlas, DiaryPages, Keepsakes, Past, WordList } from './memory/Lists';
import { listOf } from './memory/parts';
import { Trail } from './memory/Trail';
import { shareOf } from './Inventory';

const PAD = 18;
const NAME: Record<Spot, string> = { trail: 'Trail', words: 'Words', keepsakes: 'Keepsakes', atlas: 'Atlas', diary: 'Diary', past: 'Her past' };

/** A journey. The book being read is the land she walks through, and everything kept lies along the way. */
export function Memory({ active }: { active: boolean }) {
  const { width, height, top, bottom, side } = useBox(), s = useBilli(), { care, cat, reader, plan, kept, words, uploads, current } = s, cast = useCast(), still = useStill(), spot = useNav((n) => n.spot);
  const book = findBook(current, uploads) ?? LIBRARY[0], land = LANDS[book.genre], night = isNight();
  const n = care.beatsToday, goal = reader.goal, home = care.place === 'home', fed = n >= goal;
  const doing = !home ? 'away' : plan.kind === 'none' ? 'sleep' : fed ? 'camp' : 'walk';
  const hero = Math.round(height * 0.46), y = useRef(new Animated.Value(0)).current, scroll = useRef<{ scrollTo: (o: { y: number; animated?: boolean }) => void } | null>(null), [listY, setListY] = useState(0);
  const ink = land.dark ? C.white : C.ink;

  // Coming here for something in particular, such as her memorial.
  const was = useRef(spot);
  useEffect(() => { if (was.current !== spot) { was.current = spot; if (active) scroll.current?.scrollTo({ y: Math.max(0, listY - 14), animated: true }); } }, [spot]);

  const title = !home ? (care.place === 'gone' ? 'The trail is quiet' : 'The trail is waiting') : doing === 'sleep' ? `${cat.name} is asleep at camp` : doing === 'camp' ? `${cat.name} has made camp` : `${cat.name} is exploring`;
  const line = care.place === 'gone' ? 'Everything you found together is still here.' : !home ? `${cat.name} comes back to this spot when she’s home.` : doing === 'sleep' ? 'She sets out again when you choose a plan.' : doing === 'camp' ? `${n} beats walked today. There’s always more path.` : n ? `${goal - n} more ${goal - n === 1 ? 'beat' : 'beats'} to tonight’s camp` : `Tonight’s camp is ${goal} beats away`;
  const mine = kept.filter((k) => k.book === book.id), found = listOf([[mine.filter((k) => k.kind === 'quote').length, 'quote', 'quotes'], [mine.filter((k) => k.kind === 'note').length, 'note', 'notes'], [mine.filter((k) => k.kind === 'pin').length, 'pin', 'pins'], [mine.filter((k) => k.kind === 'like').length, 'like', 'likes'], [words.filter((w) => w.book === book.id).length, 'word', 'words']]);
  const count: Partial<Record<Spot, number>> = { words: words.length, keepsakes: kept.length }, pad = PAD + side, w = width - pad * 2;

  return (
    <View style={{ flex: 1, backgroundColor: land.field }}>
      <Animated.ScrollView ref={scroll as never} showsVerticalScrollIndicator={false} scrollEventThrottle={16} onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true })} contentContainerStyle={{ paddingBottom: BAR + bottom + 36 }}>
        <Animated.View style={{ height: hero, transform: [{ translateY: y.interpolate({ inputRange: [-200, 0, hero], outputRange: [-100, 0, hero * 0.5] }) }] }}>
          <LandView genre={book.genre} width={width} height={hero} cat={{ id: cat.id, stage: cast.stage, wear: cat.wear }} doing={doing} active={active} still={still} night={night} />
          <View style={{ position: 'absolute', top: top + 8, left: pad, width: w * 0.66 }}>
            <T k="title" c={ink}>{land.name}</T>
            <T c={ink} numberOfLines={2} style={{ fontFamily: F.semi, lineHeight: 21 }}>{book.title}</T>
          </View>
        </Animated.View>

        <View style={{ backgroundColor: land.field }}>
          <View style={[styles.panel, { backgroundColor: land.panel, paddingHorizontal: pad }]}>
            <T k="head" center>{title}</T>
            <T center>{line}</T>
            <Way book={book} land={land} w={w} here={home ? <CatHead id={cat.id} stage={2} wear={cat.wear} size={58} bg={C.amber[2]} ring={C.white} /> : null} />
          </View>
          {found ? <T center style={{ marginTop: 16, paddingHorizontal: pad, fontFamily: F.semi }}>On this trail you’ve found {found}</T> : null}
          <View onLayout={(e: LayoutChangeEvent) => setListY(hero + e.nativeEvent.layout.y)}>
            <Side pad={pad} style={{ marginTop: 16, marginBottom: 16 }}>{SPOTS.map((k) => <Chip key={k} label={count[k] ? `${NAME[k]} ${count[k]}` : NAME[k]} on={spot === k} onPress={() => useNav.setState({ spot: k })} />)}</Side>
          </View>
          <View style={{ paddingHorizontal: pad, minHeight: height * 0.5 }}>
            {spot === 'trail' ? <Trail book={book} land={land} width={w} /> : spot === 'words' ? <WordList land={land} /> : spot === 'keepsakes' ? <Keepsakes land={land} inset={pad} width={w} active={active} /> : spot === 'atlas' ? <Atlas land={land} width={w} /> : spot === 'diary' ? <DiaryPages land={land} /> : <Past land={land} width={w} />}
          </View>
        </View>
      </Animated.ScrollView>
      <BarStrip color={land.field} edge={land.edge} />
    </View>
  );
}

/** From the last thing she remembered to the next: her head moves along it as the book is read. */
function Way({ book, land, w, here }: { book: BookMeta; land: Land; w: number; here: ReactNode }) {
  const p = useBilli((s) => s.books[book.id]), done = useBilli((s) => s.done), total = lengthOf(book), share = shareOf(book, p), again = !!p?.finished;
  const left = Math.max(0, total - Math.round(share * total)), end = 46, head = 58, from = end + 6, to = w - end - 6 - head, x = from + (to - from) * share, chapter = Math.min((p?.chapter ?? 0) + 1, book.chapterSizes.length);
  const goal = again ? 'to the end of the book' : done.length < MEMORIES.length ? 'to her next memory' : 'to the end of the book';
  return (
    <View style={{ marginTop: 14 }}>
      <View style={{ height: 62, justifyContent: 'center' }}>
        <Svg width={w} height={62} style={StyleSheet.absoluteFill}>
          <Rule x1={end} y1={31} x2={x + 6} y2={31} stroke={C.white} strokeWidth={7} strokeLinecap="round" />
          <Rule x1={x + head + 8} y1={31} x2={w - end - 8} y2={31} stroke={C.white} strokeWidth={7} strokeLinecap="round" strokeDasharray="0.1 15" />
        </Svg>
        <View style={[styles.end, { left: 0, backgroundColor: C.white }]}><Icon name={done.length ? 'tag' : 'heart'} size={23} full={done.length ? C.amber[1] : '#E2573C'} color={done.length ? C.ink : '#C8402C'} /></View>
        <View style={[styles.end, { right: 0, backgroundColor: land.edge }]}>{again || done.length >= MEMORIES.length ? <Icon name="flag" size={23} /> : <T k="head" maxFontSizeMultiplier={1}>?</T>}</View>
        <View style={{ position: 'absolute', left: x }}>{here ?? <View style={{ width: head, height: head, borderRadius: head / 2, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}><Icon name="flag" size={26} /></View>}</View>
      </View>
      <T k="small" center style={{ marginTop: 8, fontFamily: F.semi }}>{left === 0 ? 'The last page' : `Chapter ${chapter} of ${book.chapterSizes.length}. ${left.toLocaleString()} beats ${goal}.`}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { marginTop: -34, borderRadius: 30, paddingTop: 18, paddingBottom: 16 },
  end: { position: 'absolute', width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
});
