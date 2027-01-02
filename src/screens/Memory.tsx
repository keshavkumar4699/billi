import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View, type LayoutChangeEvent } from 'react-native';
import { LIBRARY, findBook } from '../books/library';
import { MEMORIES } from '../care/lore';
import { LANDS } from '../cat/lands';
import type { StickerName } from '../cat/stickers';
import { RULES } from '../care/engine';
import { isNight } from '../services/clock';
import { lowScene } from '../state/her';
import { lengthOf, useBilli } from '../state/store';
import { SPOTS, useNav, type Spot } from '../state/nav';
import { C, F, R } from '../theme';
import { useCast, useStill } from '../ui/cast';
import { useBox } from '../ui/frame';
import { Edge, Place, Plate, Row, Strip, T } from '../ui/kit';
import { LandView } from '../ui/LandView';
import { BAR, BarStrip } from '../ui/Pager';
import { Sticker } from '../ui/Sticker';
import { PathPanel } from '../ui/Trail';
import { worldOf } from '../ui/world';
import { shareOf } from './inventory/Sheets';
import { Atlas, DiaryPages, Finishes, Keepsakes, Past, WordList } from './memory/Lists';
import { Trail } from './memory/Trail';

const PART: Record<Spot, [StickerName, string]> = { trail: ['map', 'Trail'], books: ['books', 'Finished'], words: ['words', 'Words'], keepsakes: ['mark', 'Keepsakes'], diary: ['diary', 'Diary'], past: ['lab', 'Her past'], atlas: ['globe', 'Lands'] };

/** A journey. The book being read is the land she walks through, and everything kept lies along the way. */
export function Memory({ active }: { active: boolean }) {
  const { width, height, top, bottom, side } = useBox(), s = useBilli(), { care, cat, reader, kept, words, uploads, current, done } = s, cast = useCast(), still = useStill(), spot = useNav((n) => n.spot);
  const book = findBook(current, uploads) ?? LIBRARY[0], land = LANDS[book.genre], W = worldOf(land), night = isNight();
  const n = care.beatsToday, goal = reader.goal, home = care.place === 'home', fed = n >= goal;
  const low = lowScene(s), doing = !home ? 'away' : low === 'N10' ? 'sleep' : low ?? (fed ? 'camp' : 'walk');
  const hero = Math.round(height * 0.52), y = useRef(new Animated.Value(0)).current, scroll = useRef<{ scrollTo: (o: { y: number; animated?: boolean }) => void } | null>(null), [listY, setListY] = useState(0);

  // Coming here for something in particular, such as her memorial.
  const was = useRef(spot);
  useEffect(() => { if (was.current !== spot) { was.current = spot; if (active) scroll.current?.scrollTo({ y: Math.max(0, listY - 14), animated: true }); } }, [spot]);

  const title = !home ? (care.place === 'gone' ? 'The trail is quiet' : 'The trail is waiting') : doing === 'sleep' ? `${cat.name} is asleep at camp` : doing === 'camp' ? `${cat.name} has made camp` : doing === 'walk' ? 'Exploring' : doing === 'W10' ? `${cat.name} has a cold` : `${cat.name} is too hungry to walk`;
  const line = care.place === 'gone' ? 'Everything you found together is still here.' : !home ? `${cat.name} comes back to this spot when she’s home.` : doing === 'sleep' ? 'She sets out again when you choose a plan.' : low ? `She’s waiting by the path. ${RULES.safeBeats - n} ${RULES.safeBeats - n === 1 ? 'beat gets' : 'beats get'} her going again.` : doing === 'camp' ? `${n} beats walked today. There’s always more path.` : n ? `${goal - n} more ${goal - n === 1 ? 'beat' : 'beats'} to tonight’s camp.` : `Tonight’s camp is ${goal} beats away.`;
  const p = s.books[book.id], share = shareOf(book, p), again = !!p?.finished, left = Math.max(0, lengthOf(book) - Math.round(share * lengthOf(book))), chapter = Math.min((p?.chapter ?? 0) + 1, book.chapterSizes.length), next = !again && done.length < MEMORIES.length;
  const mine = kept.filter((k) => k.book === book.id), of = (k: string) => mine.filter((x) => x.kind === k).length;
  const found: [StickerName, number, string, Spot][] = ([['mark', of('quote'), 'quotes', 'keepsakes'], ['note', of('note'), 'notes', 'keepsakes'], ['heart', of('like'), 'likes', 'keepsakes'], ['pin', of('pin'), 'pins', 'keepsakes'], ['words', words.filter((w) => w.book === book.id).length, 'words', 'words']] as [StickerName, number, string, Spot][]).filter((f) => f[1] > 0);
  const pad = R.side + side, w = width - pad * 2, show = (k: Spot) => useNav.setState({ spot: k });

  return (
    <Place value={W}>
      <View style={{ flex: 1, backgroundColor: W.field }}>
        <Animated.ScrollView ref={scroll as never} showsVerticalScrollIndicator={false} scrollEventThrottle={16} onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true })} contentContainerStyle={{ paddingBottom: BAR + bottom + 36 }}>
          <Animated.View style={{ height: hero, transform: [{ translateY: y.interpolate({ inputRange: [-200, 0, hero], outputRange: [-100, 0, hero * 0.5] }) }] }}>
            <LandView genre={book.genre} width={width} height={hero} floor={96} cat={{ id: cat.id, stage: cast.stage, wear: cat.wear }} doing={doing} active={active} still={still} night={night} />
            <View style={{ position: 'absolute', top: top + 8, left: pad, right: pad }}>
              <Plate><View style={{ alignItems: 'center' }}><T k="head" c="#5F3D06" center>{land.name}</T><T k="small" c="#7A4E0C" center numberOfLines={1} style={{ fontFamily: F.semi, maxWidth: w - 90 }}>{book.title}</T></View></Plate>
            </View>
          </Animated.View>

          <View style={{ backgroundColor: W.field }}>
            <Edge width={width} to={W.field} h={26} kind="hill" style={{ position: 'absolute', top: -25, left: 0 }} />
            <View style={{ paddingHorizontal: pad, marginTop: -40 }}>
              <PathPanel left={title} right={left === 0 ? 'The last page' : `${left.toLocaleString()} beats to go`} share={share} start={done.length ? 'tag' : 'heart'} end={next ? 'unknown' : 'rosette'} cat={cat.id} wear={cat.wear}>
                <T k="small" c={C.white}>{line} Chapter {chapter} of {book.chapterSizes.length}{next ? ', and a memory waits at the end.' : '.'}</T>
              </PathPanel>
              {found.length > 0 && (
                <Row gap={8} style={{ marginTop: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
                  {found.map(([sign, count, what, to]) => (
                    <Pressable key={what} accessibilityRole="button" accessibilityLabel={`${count} ${count === 1 ? what.slice(0, -1) : what} on this trail`} onPress={() => show(to)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 40, paddingLeft: 7, paddingRight: 12, borderRadius: 20, backgroundColor: W.chip, opacity: pressed ? 0.75 : 1 })}>
                      <Sticker name={sign} size={30} /><T k="lead" maxFontSizeMultiplier={1.2}>{count}</T>
                    </Pressable>
                  ))}
                </Row>
              )}
            </View>
            <View onLayout={(e: LayoutChangeEvent) => setListY(hero + e.nativeEvent.layout.y)}>
              <Strip items={SPOTS.map((k) => ({ id: k, sticker: PART[k][0], label: PART[k][1], words: spot === k }))} at={spot} onPick={show} style={{ marginTop: 16, marginBottom: 16 }} />
            </View>
            <View style={{ paddingHorizontal: pad, minHeight: height * 0.5 }}>
              {spot === 'trail' ? <Trail book={book} land={land} width={w} /> : spot === 'books' ? <Finishes /> : spot === 'words' ? <WordList /> : spot === 'keepsakes' ? <Keepsakes inset={pad} width={w} active={active} /> : spot === 'atlas' ? <Atlas width={w} /> : spot === 'diary' ? <DiaryPages /> : <Past width={w} />}
            </View>
          </View>
        </Animated.ScrollView>
        <BarStrip color={W.bar} />
      </View>
    </Place>
  );
}
