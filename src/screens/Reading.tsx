import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Animated, AppState, PanResponder, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { LIBRARY, bookText, findBook } from '../books/library';
import { TURN_MS, fitSize, minutes, moodAfter, needMs, peakOf, readMs, rowCounter } from '../books/pace';
import type { BookMeta, BookText, Genre, Mood } from '../books/types';
import type { CareEvent } from '../care/engine';
import { TALL, ZOOM } from '../care/stage';
import type { SceneId } from '../cat/scenes';
import { distanceOf } from '../state/her';
import { lengthOf, useBilli } from '../state/store';
import { touch, useNav } from '../state/nav';
import type { Kept, Span } from '../state/types';
import { C, F, WORLD } from '../theme';
import { useCast, useDirector, useLook, useStill } from '../ui/cast';
import { Cover } from '../ui/Cover';
import { finger, quicker, useClaim } from '../ui/finger';
import { useBox } from '../ui/frame';
import { Touch, hello, useBedtime, useLow, useMeals } from '../ui/Her';
import { Icon } from '../ui/icons';
import { Btn, Card, IconBtn, Item, Place, Row, StickerBtn, T } from '../ui/kit';
import { BAR, BarStrip } from '../ui/Pager';
import { quoteText, shareText } from '../ui/share';
import { openSheet, say, useOver } from '../ui/sheet';
import { Scenery, Stage } from '../ui/Stage';
import { Sticker } from '../ui/Sticker';
import { Trail } from '../ui/Trail';
import { Waiting } from '../ui/Waiting';
import { WORDS_GROW, Words, slice, useHold, wordsOf } from '../ui/Words';
import { ChapterList, Meaning, isName, MoreOptions, NoteSheet, TodaySheet } from './ReadingSheets';

const MOOD: Record<Mood, SceneId> = { calm: 'M1', curious: 'M2', happy: 'M3', sad: 'M4', tense: 'M5', scared: 'M6', inspired: 'M7', sleepy: 'M8' };
const OPENING: Record<Genre, SceneId> = { mystery: 'G1', poetry: 'G2', science: 'G3', horror: 'G4', humour: 'G5', romance: 'G8', adventure: 'G9', fantasy: 'G10', history: 'G11', motivation: 'G12' };
export const TEXT_SIZE = [22, 26, 30, 34];
/** She sits right of the middle in every scene, so the picture of her moves left, clear of the signs. */
const AIM = 84, SITS = 96;
/** The book's name, the walk to her bowl, the floor under her feet, and the signs beside her. */
const NAME = 48, WALK = 50, FEET = 30, TOOL = 47;
const W = WORLD.reading;

export function useBookText(id: string): BookText | 'loading' | 'failed' {
  const [got, setGot] = useState<{ id: string; text: BookText | 'failed' } | null>(null);
  useEffect(() => {
    let on = true;
    bookText(id).then((text) => on && setGot({ id, text }), () => on && setGot({ id, text: 'failed' }));
    return () => { on = false; };
  }, [id]);
  return got?.id === id ? got.text : 'loading';
}

export function Reading({ active }: { active: boolean }) {
  const id = useBilli((s) => s.current), uploads = useBilli((s) => s.uploads), { width, height } = useBox();
  const book = findBook(id, uploads) ?? LIBRARY[0], text = useBookText(book.id);
  const director = useDirector(), cast = useCast();
  return (
    <Place value={W}><View style={{ flex: 1, backgroundColor: W.field }}>
      {typeof text === 'object' ? <Reader key={book.id} book={book} text={text} active={active} director={director} cast={cast} /> : text === 'loading' ? <Waiting words="Opening your book" width={width} height={height} /> : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 14, paddingBottom: height * 0.3 }}>
          <T k="head" center>This book won’t open</T>
          <T center c={W.soft}>Its file is missing from this phone. Your place and everything you kept are safe.</T><Btn label="Choose another book" onPress={() => useNav.getState().go('inventory')} style={{ width: width * 0.66 }} />
        </View>
      )}
      <BarStrip color={W.bar} />
    </View></Place>
  );
}

type Mark = Span & { a: [number, number] };
const order = (a: [number, number], b: [number, number]): Span => (a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]) ? { b0: a[0], w0: a[1], b1: b[0], w1: b[1] } : { b0: b[0], w0: b[1], b1: a[0], w1: a[1] });
const inSpan = (s: Span, b: number, w: number) => (b > s.b0 || (b === s.b0 && w >= s.w0)) && (b < s.b1 || (b === s.b1 && w <= s.w1));

function Reader({ book, text, active, director, cast }: { book: BookMeta; text: BookText; active: boolean; director: ReturnType<typeof useDirector>; cast: ReturnType<typeof useCast> }) {
  const { width, height, top, bottom, side } = useBox(), still = useStill();
  const p = useBilli((s) => s.books[book.id]), goal = useBilli((s) => s.reader.goal), today = useBilli((s) => s.care.beatsToday), big = useBilli((s) => s.prefs.text), asleep = useBilli((s) => s.plan.kind === 'none');
  const away = useBilli((s) => s.care.place !== 'home'), seen = useBilli((s) => s.seen), kept = useBilli((s) => s.kept);
  const covered = useOver((s) => !!s.sheet), live = active && !covered;
  const chapter = Math.min(p?.chapter ?? 0, text.chapters.length - 1), { title, beats } = text.chapters[chapter];
  const beat = Math.min(p?.beat ?? 0, beats.length), here = beats[beat], ended = !here, last = chapter === text.chapters.length - 1;
  const peak = useMemo(() => peakOf(text.chapters[chapter]), [text, chapter]);
  const [mark, setMark] = useState<Mark | null>(null);
  const [leaving, setLeaving] = useState<{ text: string; size: number; key: string; drop: number } | null>(null);
  const [finished, setFinished] = useState(true);
  const key = `${chapter}/${beat}`, host = useRef<ComponentRef<typeof View>>(null);

  // ------------------------------------------------ the page
  const ground = BAR + bottom, headTop = top + 4 + NAME + 6 + WALK, near = Math.min(width, height * 0.62), tall = TALL[cast.stage] * (near / 390);
  const textW = width - 52 - side * 2, lead = beat === 0 && !ended, quote = !!here?.quote;
  /** Room down to her ears, and room down to the signs when they lie in a row. */
  const high = height - ground - FEET - tall - headTop - 30, room = height - ground - TOOL - headTop - 34, extra = (lead ? rowCounter(title, textW * 0.94)(21) * 27 + 12 : 0) + (quote ? 34 : 0);
  const grown = Math.min(WORDS_GROW, useWindowDimensions().fontScale), letters = here?.text.length ?? 0;
  // A short line may be larger. A longer one gives way a little, if that leaves room for her.
  const want = TEXT_SIZE[big] * grown * (letters < 55 ? 1.16 : letters < 90 ? 1.07 : 1), snug = here ? fitSize(here.text, textW, high - extra, want) : 22;
  const guess = here ? (snug >= want * 0.74 ? snug : fitSize(here.text, textW, room - extra, want)) : 22;
  // Other alphabets can take more room than the guess. What was really drawn has the last word, so no line is ever cut off.
  const spot = `${book.id}/${chapter}/${beat}/${want}/${width}/${height}`, [tight, setTight] = useState({ spot: '', by: 0 });
  const real = Math.max(12, guess - (tight.spot === spot ? tight.by : 0)), size = real / grown;
  const [drawn_, setDrawn] = useState({ spot: '', h: 0 }), textH = drawn_.spot === spot ? drawn_.h : here ? rowCounter(here.text, textW)(real) * Math.round(size * 1.5) * grown + extra : high * 0.8, overlap = textH > high + 4;
  /** The words float a little above the middle of their room. */
  const drop = overlap || !here ? 0 : Math.max(0, (high - textH) * 0.44);
  const drawn = (h: number) => {
    setDrawn({ spot, h });
    if (here && h > room && real > 12) setTight({ spot, by: guess - real + Math.max(0.5, real - real * Math.sqrt(room / h)) });
  };

  // ------------------------------------------------ turning
  const y = useRef(new Animated.Value(0)).current, fade = useRef(new Animated.Value(1)).current, outY = useRef(new Animated.Value(0)).current, outFade = useRef(new Animated.Value(0)).current;
  const lastTurn = useRef(0);
  const turn = (dir: 1 | -1, drag = 0) => {
    let c = chapter, b = beat + dir;
    const none = (b > beats.length && last) || (b < 0 && c === 0);
    if (none) { Animated.spring(y, { toValue: 0, useNativeDriver: true, speed: 24, bounciness: 9 }).start(); return; }
    if (b > beats.length) { c++; b = 0; } else if (b < 0) { c--; b = text.chapters[c].beats.length - 1; }
    if (here) setLeaving({ text: here.text, size, key, drop: drop + extra });
    outY.setValue(drag); outFade.setValue(still ? 0 : 1); y.setValue(still ? 0 : dir * 54); fade.setValue(0);
    Animated.parallel([
      Animated.timing(outY, { toValue: drag - dir * 76, duration: 170, useNativeDriver: true }), Animated.timing(outFade, { toValue: 0, duration: 140, useNativeDriver: true }),
      Animated.timing(y, { toValue: 0, duration: TURN_MS, useNativeDriver: true }), Animated.timing(fade, { toValue: 1, duration: 210, delay: 40, useNativeDriver: true }),
    ]).start(({ finished: done }) => { if (done) setLeaving(null); });
    const s = useBilli.getState();
    s.go(book, c, b, dir > 0);
    if (!seen.includes('swipe') && dir > 0) s.seen_('swipe');
    // A highlight follows her over the page.
    if (mark && c === chapter && b < beats.length) setMark({ ...order(mark.a, [b, dir > 0 ? 0 : wordsOf(beats[b].text).length - 1]), a: mark.a }); else if (mark) setMark(null);
  };
  const api = useRef({ turn });
  api.current.turn = turn;
  const pan = useMemo(() => {
    const back = () => Animated.spring(y, { toValue: 0, useNativeDriver: true, speed: 24, bounciness: 6 }).start();
    const f = finger();
    return PanResponder.create({
      onStartShouldSetPanResponderCapture: f.down,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 9 && Math.abs(g.dy) > Math.abs(g.dx) * 1.1,
      onPanResponderGrant: () => { touch.moved = true; },
      onPanResponderMove: (_, g) => y.setValue(g.dy * 0.62),
      onPanResponderRelease: (e, g) => { const u = f.up(e), v = quicker(g.vy, u.vy); if (u.dy < -46 || (v < -0.45 && u.dy < 0)) api.current.turn(1, g.dy * 0.62); else if (u.dy > 62 || (v > 0.55 && u.dy > 0)) api.current.turn(-1, g.dy * 0.62); else back(); },
      onPanResponderTerminate: back,
    });
  }, [y]);

  // A wheel or the arrow keys do the same in a browser.
  useEffect(() => {
    if (Platform.OS !== 'web' || !live) return;
    let rest = 0;
    const el = host.current as unknown as HTMLElement;
    const wheel = (e: WheelEvent) => { e.preventDefault(); const n = Date.now(); if (n - rest < 420 || Math.abs(e.deltaY) < 8) return; rest = n; api.current.turn(e.deltaY > 0 ? 1 : -1); };
    const press = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !(e.target as HTMLElement).closest('[role=button],[role=tab]'))) { e.preventDefault(); api.current.turn(1); } else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); api.current.turn(-1); }
    };
    el.addEventListener('wheel', wheel, { passive: false }); window.addEventListener('keydown', press);
    return () => { el.removeEventListener('wheel', wheel); window.removeEventListener('keydown', press); };
  }, [live]);

  // ------------------------------------------------ what she feels
  const was = useRef({ active: false, scene: '' as SceneId | '' }), low = useLow(director, SITS);
  useEffect(() => {
    if (!active) { was.current.active = false; return; }
    if (was.current.active) return;
    was.current.active = true;
    // Hungry, poorly or paused, she stays as she is, whatever the book.
    if (low || away) return;
    const wait = hello(director);
    if (!was.current.scene) { const s = OPENING[book.genre]; was.current.scene = s; director.play(s, { hold: 1.4, delay: wait }); } else if (!wait) director.play('T1');
  }, [active, low, away, book.genre, director]);
  useMeals(director, live && !away, SITS);
  useBedtime(director, active && !away, SITS);
  useEffect(() => {
    if (!active || away || low) return;
    const now = Date.now(), wait = moodAfter(now - lastTurn.current);
    lastTurn.current = now;
    if (ended) { director.play(last ? 'M7' : 'M1', { delay: 0.3 }); return; }
    // Turning quickly is skimming. She waits until it stops.
    const go = () => { const scene = beat === peak ? 'G6' : MOOD[here.mood]; if (scene !== was.current.scene || beat === peak) director.play(scene); was.current.scene = scene; };
    const t = setTimeout(go, wait);
    return () => clearTimeout(t);
  }, [key, active, away, low]);

  const react = useCallback((events: CareEvent[]) => {
    if (events.includes('goal')) director.play('D2', { hold: 2.6 });
    else if (events.includes('half')) director.play('D1', { hold: 1.4 });
    else if (events.includes('safe')) director.play('D5', { hold: 1.2 });
    was.current.scene = events.length ? 'M0' : was.current.scene;
  }, [director]);

  // ------------------------------------------------ counting
  const clock = useRef({ spent: 0, counted: false });
  useEffect(() => {
    clock.current = { spent: 0, counted: false };
    const need = here ? needMs(here.text) : 0;
    return () => { const c = clock.current; if (c.counted) useBilli.getState().spend(book, Math.min(c.spent - need, 90_000)); };
  }, [key]);
  useEffect(() => {
    if (!live || !here) return;
    const need = needMs(here.text);
    let then = Date.now();
    const timer = setInterval(() => {
      const n = Date.now(), c = clock.current;
      if (AppState.currentState !== 'background') c.spent += Math.min(600, n - then);
      then = n;
      if (!c.counted && c.spent >= need) { c.counted = true; react(useBilli.getState().read(book, chapter, beat, need)); }
    }, 200);
    return () => clearInterval(timer);
  }, [key, live, react]);
  useEffect(() => { if (ended && last) setFinished(useBilli.getState().finish(book)); }, [ended, last, book]);

  // ------------------------------------------------ keeping
  const at = { book: book.id, chapter, beat };
  const mine = useMemo(() => kept.filter((k) => k.book === book.id && k.chapter === chapter), [kept, book.id, chapter]);
  const has = (kind: Kept['kind']) => mine.some((k) => k.kind === kind && k.beat === beat && !k.span);
  const store = useBilli.getState;
  const source = mark ? spanText(beats.map((b) => b.text), mark) : here?.text ?? '';
  const save = () => {
    const on = has('quote') && !mark;
    if (mark) { const { a: _a, ...span } = mark; store().keep('quote', { ...at, beat: mark.b0 }, source, { span }); setMark(null); } else store().keep('quote', at, source);
    if (!on) { director.play('G7', { hold: 1.6 }); say(`${store().cat.name} put it in your keepsakes`); } else say('Taken out of your keepsakes');
  };
  const note = () => openSheet(<NoteSheet text={source} at={mark ? { ...at, beat: mark.b0 } : at} span={mark ? { b0: mark.b0, w0: mark.w0, b1: mark.b1, w1: mark.w1 } : undefined} done={() => setMark(null)} />, { sticker: 'note' });
  const share = () => { store().keep('share', mark ? { ...at, beat: mark.b0 } : at, source); void shareText(quoteText(source, book.title, book.author)); setMark(null); };
  const more = useCallback(() => openSheet(<MoreOptions book={book} text={text} chapter={chapter} beat={beat} />, { sticker: 'more' }), [book, text, chapter, beat]);
  /** The finger is still down when these open, so lifting it mustn't count as a tap. */
  const held = useCallback(() => { touch.moved = true; more(); }, [more]);

  const colour = useCallback((w: number) => {
    if (mark && inSpan(mark, beat, w)) return C.amber[1];
    return mine.some((k) => k.span && inSpan(k.span, beat, w)) ? '#FBE3AE' : null;
  }, [mark, mine, beat]);
  const onWord = useCallback((w: number, raw: string) => {
    if (mark) { setMark({ ...order(mark.a, [beat, w]), a: mark.a }); return; }
    if (!/[\p{L}]/u.test(raw)) return;
    store().seen_('word');
    openSheet(<Meaning raw={raw} at={{ book: book.id, chapter, beat }} name={isName(beats[beat].text, w)} />, { sticker: 'words' });
  }, [mark, beat, beats, book.id, chapter, store]);
  const onHold = useCallback((w: number | null) => {
    if (w === null) { more(); return; }
    store().seen_('hold');
    setMark({ b0: beat, w0: w, b1: beat, w1: w, a: [beat, w] });
  }, [beat, more, store]);
  useHold(host, onHold);
  useClaim(host, true);

  // ------------------------------------------------ hints, one at a time
  const ears = height - ground - FEET - tall, roomy = headTop + 16 + drop + textH < ears - 40;
  // The first hint can't wait. The others hold on for a beat short enough to leave her face clear.
  const hint = mark || ended ? null : !seen.includes('swipe') ? 'Swipe up to read on' : !roomy ? null : beat >= 2 && !seen.includes('word') ? 'Tap a word to see what it means' : beat >= 5 && seen.includes('word') && !seen.includes('hold') ? 'Hold a word to highlight it' : null;
  const look = useLook(), far = useBilli(distanceOf), full = today >= goal, sign = { ...at };
  const tools = [
    <StickerBtn key="like" name={has('like') ? 'heart' : 'heartOff'} label={has('like') ? 'Unlike this beat' : 'Like this beat'} size={40} tilt={-5} onPress={() => store().keep('like', sign, here!.text)} />,
    <StickerBtn key="save" name={has('quote') ? 'mark' : 'markOff'} label={has('quote') ? 'Remove this quote' : 'Save this beat as a quote'} size={40} tilt={4} onPress={save} />,
    <StickerBtn key="note" name="note" label="Write a note" size={40} tilt={-3} badge={has('note')} onPress={note} />,
    <StickerBtn key="share" name="share" label="Share this beat" size={40} tilt={5} onPress={share} />,
  ];

  return (
    <View ref={host} style={[{ flex: 1 }, Platform.OS === 'web' && ({ touchAction: 'none' } as object)]} {...pan.panHandlers}>
      <Pressable style={StyleSheet.absoluteFill} onLongPress={held} delayLongPress={430} accessible={false} />

      {/* ---------------------------------------------- her corner of the room, behind the whole page */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: height - ground, overflow: 'hidden' }}>
        <Scenery set="PAGE" look={look} width={width} height={height - ground} floor={FEET} zoom={near / width} />
        {overlap && <View style={[StyleSheet.absoluteFill, { backgroundColor: W.field, opacity: 0.7 }]} />}
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: ground }}>
        <Stage director={director} set="PAGE" clearing look={look} cast={cast} hidden={away} faint={overlap ? 0.22 : 1} width={width} height={Math.min(350, high * 0.5 + tall + 60)} floor={FEET} zoom={ZOOM[cast.stage] * (near / width)} aim={AIM} far={far} active={active && !away} />
      </View>
      {!away && !overlap && (
        <Touch director={director} label={`Tickle ${store().cat.name}`} style={{ position: 'absolute', left: width / 2 - 74, width: 148, bottom: ground, height: tall + FEET + 10 }} />
      )}

      {/* ---------------------------------------------- the words, which slide away under the lower edge of the signs */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: headTop, bottom: ground, overflow: 'hidden' }}>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 26 + side, right: 26 + side, top: 16, height: room }}>
        {leaving && leaving.key !== key && (
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: leaving.drop, opacity: outFade, transform: [{ translateY: outY }] }}><Words text={leaving.text} size={leaving.size} /></Animated.View>
        )}
        <Animated.View
          pointerEvents="box-none" style={{ marginTop: drop, opacity: fade, transform: [{ translateY: y }] }} onLayout={(e) => drawn(e.nativeEvent.layout.height)}
          accessibilityActions={[{ name: 'increment', label: 'Next beat' }, { name: 'decrement', label: 'Previous beat' }]} onAccessibilityAction={(e) => turn(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
        >
          {here ? (
            <>
              {lead && <T k="head" c="#9A5B0A" style={{ marginBottom: 12 }}>{title}</T>}
              {quote && <View style={{ height: 34 }}><Text66 /></View>}
              <Words text={here.text} size={size} mark={colour} onWord={onWord} onHold={onHold} onBlank={held} />
            </>
          ) : <ChapterEnd book={book} text={text} chapter={chapter} finished={finished} />}
        </Animated.View>
      </View>
      </View>

      {hint && !overlap && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: Math.max(ears - 46, headTop + 22 + drop + textH), alignItems: 'center' }}>
          <Row gap={6} style={styles.hint}>{hint.startsWith('Swipe') && <Icon name="up" size={17} color={C.ink} width={3} />}<T k="small" style={{ fontFamily: F.semi }}>{hint}</T></Row>
        </View>
      )}

      {/* ---------------------------------------------- the book, and the walk to her bowl */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: headTop, paddingTop: top + 4 }}>
        <Row gap={2} style={{ height: NAME, paddingLeft: 16 + side, paddingRight: 8 + side }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${book.title}, ${title}. Open the chapter list.`} onPress={() => openSheet(<ChapterList book={book} text={text} />, { sticker: 'read' })} style={({ pressed }) => ({ flex: 1, minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
            <Row gap={10}>
              <Cover book={book} width={29} style={{ transform: [{ rotate: '-4deg' }] }} />
              <View style={{ flex: 1 }}>
                <Row gap={4}><T k="lead" numberOfLines={1} style={{ fontSize: 16, flexShrink: 1 }}>{book.title}</T><Icon name="down" size={15} width={3} color={W.soft} /></Row>
                <Row gap={6}><T k="small" c={W.soft} numberOfLines={1} style={{ fontSize: 13.5, lineHeight: 18, flexShrink: 1 }}>{title}</T><T k="small" c={W.soft} numberOfLines={1} style={{ fontSize: 13.5, lineHeight: 18, fontFamily: F.semi, flexShrink: 0 }}>{ended ? 'Finished' : `${beat + 1} of ${beats.length}`}</T></Row>
              </View>
            </Row>
          </Pressable>
          <StickerBtn name="page" label="Read as a full page" size={38} tilt={4} onPress={() => useNav.getState().show({ id: 'full' })} />
          <StickerBtn name="more" label="More options" size={34} onPress={more} />
        </Row>
        <Pressable accessibilityRole="button" accessibilityLabel={`${today} of ${goal} beats today`} onPress={() => openSheet(<TodaySheet />, { sticker: full ? 'sun' : 'bowl' })} style={{ marginTop: 6, marginHorizontal: 14 + side }}>
          <Row gap={12} style={styles.walk}>
            <Trail share={today / goal} start="read" end={full ? 'sun' : 'bowl'} cat={cast.cat} wear={cast.wear} ink={C.mustard} faint="#CDB888" size={34} style={{ flex: 1 }} />
            <T maxFontSizeMultiplier={1.1} style={{ fontFamily: F.title, fontSize: 19, lineHeight: 24 }}>{today}<T k="small" c={W.soft} maxFontSizeMultiplier={1.1} style={{ fontFamily: F.semi }}>{` / ${goal}`}</T></T>
          </Row>
        </Pressable>
      </View>

      {/* ---------------------------------------------- what can be done with these words */}
      {mark ? (
        <Card pad={8} style={{ position: 'absolute', left: 14 + side, right: 14 + side, bottom: ground + 12 }}>
          <Row gap={4}>
            <IconBtn name="close" label="Stop highlighting" onPress={() => setMark(null)} />
            <T k="small" style={{ flex: 1 }} numberOfLines={2}>Tap the last word, or swipe up to carry on</T>
            <StickerBtn name="note" label="Write a note" size={36} onPress={note} /><Btn small label="Save" onPress={save} />
          </Row>
        </Card>
      ) : ended || away || asleep ? null : overlap ? <Row gap={10} style={{ position: 'absolute', left: 0, right: 0, bottom: ground + 8, justifyContent: 'center' }}>{tools}</Row>
        : <View style={[styles.tray, { right: 9 + side, bottom: ground + 9 }]}>{tools.map((t, i) => <View key={i} style={{ height: TOOL }}>{t}</View>)}</View>}

      {(away || asleep) && !overlap && (
        <Item style={{ position: 'absolute', left: 14 + side, right: 14 + side, bottom: ground + (away ? 16 : FEET + 62) }} sticker={away ? 'door' : 'moon'} title={away ? `${store().cat.name} is at the shelter` : `${store().cat.name} is asleep`} note={away ? 'Everything you read still counts.' : 'Choose a plan to wake her. You can keep reading.'} onPress={() => useNav.getState().show(away ? { id: 'shop', to: 'shelter' } : { id: 'plans' })} />
      )}
    </View>
  );
}

/** The mark over a quotation. */
const Text66 = () => <T accessible={false} maxFontSizeMultiplier={1} style={{ fontFamily: F.title, fontSize: 82, lineHeight: 84, color: C.amber[1], marginLeft: -4, marginTop: -6 }}>“</T>;

const spanText = (beats: string[], s: Span) => beats.slice(s.b0, s.b1 + 1).map((t, i) => slice(t, i === 0 ? s.w0 : 0, s.b0 + i === s.b1 ? s.w1 : Infinity)).join(' ');

function ChapterEnd({ book, text, chapter, finished }: { book: BookMeta; text: BookText; chapter: number; finished: boolean }) {
  const c = text.chapters[chapter], next = text.chapters[chapter + 1], p = useBilli((s) => s.books[book.id]), name = useBilli((s) => s.cat.name);
  const ms = next ? next.beats.reduce((n, b) => n + readMs(b.text), 0) : 0;
  if (next) return (
    <View style={{ gap: 6, paddingTop: 22, alignItems: 'center' }}>
      <Sticker name="rosette" size={92} tilt={-6} />
      <T k="caps" c="#9A5B0A">Chapter finished</T>
      <T k="title" center>{c.title}</T>
      <T c={W.soft}>{c.beats.length} beats</T>
      <Card style={{ marginTop: 16, alignSelf: 'stretch' }}>
        <Row gap={12}><Sticker name="read" size={44} tilt={-4} /><View style={{ flex: 1 }}><T k="caps" c="#9A5B0A">Next</T><T k="lead" numberOfLines={2}>{next.title}</T><T k="small" c={W.soft}>{next.beats.length} beats, about {minutes(ms)}</T></View></Row>
      </Card>
      <Row gap={6} style={[styles.hint, { marginTop: 14 }]}><Icon name="up" size={17} width={3} /><T k="small" style={{ fontFamily: F.semi }}>Swipe up for the next chapter</T></Row>
    </View>
  );
  return (
    <View style={{ gap: 10, paddingTop: 22, alignItems: 'center' }}>
      <Sticker name={finished ? 'rosette' : 'mark'} size={92} tilt={-6} />
      <T k="huge" center>The end</T>
      <T center>{finished ? `You read ${book.title} together, ${p?.beats ?? 0} beats in ${minutes(p?.ms ?? 0)}.` : `You’re on the last page, but ${name} has heard only ${Math.round(((p?.beats ?? 0) / lengthOf(book)) * 100)}% of it. Go back to a part you skipped and read her half of the book to finish it.`}</T>
      <Btn label={finished ? 'Choose another book' : 'Open the chapters'} onPress={() => (finished ? useNav.getState().go('inventory') : openSheet(<ChapterList book={book} text={text} />, { sticker: 'read' }))} style={{ marginTop: 10, alignSelf: 'stretch' }} />
    </View>
  );
}

const styles = StyleSheet.create({
  walk: { height: WALK - 4, borderRadius: 20, backgroundColor: W.tile, paddingLeft: 9, paddingRight: 15 },
  hint: { backgroundColor: C.amber[2], borderRadius: 18, paddingHorizontal: 15, paddingVertical: 7 },
  /** A strip of paper, so the signs stay clear of the books behind them. */
  tray: { position: 'absolute', width: TOOL, alignItems: 'center', borderRadius: TOOL / 2, backgroundColor: 'rgba(253,251,239,0.88)' },
});
