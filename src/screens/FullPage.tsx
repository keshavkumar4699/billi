import { memo, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Animated, AppState, PanResponder, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { LIBRARY, findBook } from '../books/library';
import { needMs, rowCounter } from '../books/pace';
import { layPages, pageWith, paragraphs, type Page } from '../books/pages';
import type { BookMeta, BookText, Chapter } from '../books/types';
import { useBilli } from '../state/store';
import { play } from '../services/sound';
import { touch, useNav } from '../state/nav';
import { C, F, WORLD } from '../theme';
import { useStill } from '../ui/cast';
import { finger, quicker, useClaim } from '../ui/finger';
import { useBox } from '../ui/frame';
import { IconBtn, Place, Row, StickerBtn, T } from '../ui/kit';
import { openSheet, useOver } from '../ui/sheet';
import { Sticker } from '../ui/Sticker';
import { Waiting } from '../ui/Waiting';
import { WORDS_GROW, Words, wordsOf } from '../ui/Words';
import { useBookText } from './Reading';
import { ChapterList, Meaning, isName } from './ReadingSheets';

const W = WORLD.reading;
/** A printed page is set smaller than a beat, as a paperback is. */
export const PAGE_SIZE = [15.5, 17.5, 20, 23];
export const LEADING = 1.56;
const HEAD = 52, FOOT = 54, EDGE = 14, MARGIN = 24, RUNNING = 30;

/** One printed page of the book, with the author's own paragraphs. Time spent on it feeds her, just as beats do. */
export function FullPage() {
  const uploads = useBilli((s) => s.uploads), id = useBilli((s) => s.current), book = findBook(id, uploads) ?? LIBRARY[0], text = useBookText(book.id), { width, height } = useBox();
  return <Place value={W}><View style={{ flex: 1, backgroundColor: W.tile }}>{typeof text === 'object' ? <Printed key={book.id} book={book} text={text} /> : text === 'loading' && <Waiting words="Opening your book" width={width} height={height} />}</View></Place>;
}

function Printed({ book, text }: { book: BookMeta; text: BookText }) {
  const { top, bottom, width, height, side } = useBox(), still = useStill(), grown = Math.min(WORDS_GROW, useWindowDimensions().fontScale);
  const big = useBilli((s) => s.prefs.text), goal = useBilli((s) => s.reader.goal), today = useBilli((s) => s.care.beatsToday), covered = useOver((s) => !!s.sheet);
  const place = useRef(useBilli.getState().books[book.id]).current, came = useRef({ chapter: Math.min(place?.chapter ?? 0, text.chapters.length - 1), beat: place?.beat ?? 0 }).current;

  // ------------------------------------------------ laying out
  const paperW = width - EDGE * 2 - side * 2, paperH = height - top - HEAD - bottom - FOOT - 10, textW = paperW - MARGIN * 2, textH = paperH - RUNNING - 46;
  const size = PAGE_SIZE[big], line = Math.round(size * LEADING);
  const pagesOf = (c: number): Page[] => {
    const ch = text.chapters[c], head = Math.ceil((rowCounter(ch.title, textW * 0.92)(27) * 33 + 26) / (line * grown));
    return layPages(ch.beats, { width: textW, height: textH, size: size * grown, line: line * grown, head, verse: ch.verse });
  };
  const [chapter, setChapter] = useState(came.chapter), pages = useMemo(() => pagesOf(chapter), [text, chapter, textW, textH, size, grown]);
  const [beat, setBeat] = useState(Math.min(came.beat, text.chapters[came.chapter].beats.length - 1)), n = pageWith(pages, beat), page = pages[n], beats = text.chapters[chapter].beats;

  // ------------------------------------------------ turning
  const slide = useRef(new Animated.Value(0)).current, [turning, setTurning] = useState<{ chapter: number; page: Page; n: number; of: number; dir: 1 | -1 } | null>(null);
  const turn = (dir: 1 | -1) => {
    if (turning) return;
    let c = chapter, next = pages[n + dir]?.from;
    const s = useBilli.getState();
    if (next === undefined) {
      c += dir;
      if (!text.chapters[c]) {
        // Past the last page lies the end of the book, which the beats know how to celebrate.
        if (dir > 0) { s.go(book, chapter, beats.length, true); useNav.getState().hide(); } else Animated.spring(slide, { toValue: 0, useNativeDriver: true }).start();
        return;
      }
      const all = pagesOf(c);
      next = dir > 0 ? 0 : all[all.length - 1].from;
    }
    s.go(book, c, next, dir > 0);
    if (still) slide.setValue(0);
    else {
      // The page that moves is the upper one: the old page going forward, the new one coming back.
      play('page');
      setTurning(dir > 0 ? { chapter, page, n, of: pages.length, dir } : { chapter: c, page: pagesOf(c)[pageWith(pagesOf(c), next)], n: -1, of: 0, dir });
      if (dir < 0) slide.setValue(-width);
      Animated.timing(slide, { toValue: dir > 0 ? -width * 1.06 : 0, duration: 260, useNativeDriver: true }).start(() => { setTurning(null); slide.setValue(0); });
    }
    if (dir > 0 || still) { setChapter(c); setBeat(next); } else setTimeout(() => { setChapter(c); setBeat(next); }, 240);
  };
  const api = useRef({ turn }), host = useRef<ComponentRef<typeof View>>(null);
  api.current.turn = turn;
  useClaim(host, true);
  const pan = useMemo(() => {
    const f = finger(), back = () => Animated.spring(slide, { toValue: 0, useNativeDriver: true, speed: 20, bounciness: 4 }).start();
    return PanResponder.create({
      onStartShouldSetPanResponderCapture: f.down,
      onMoveShouldSetPanResponder: (_, g) => Math.hypot(g.dx, g.dy) > 9,
      onPanResponderGrant: () => { touch.moved = true; },
      onPanResponderMove: (_, g) => slide.setValue(g.dx < 0 ? g.dx : g.dx * 0.16),
      onPanResponderRelease: (e, g) => {
        // A book turns sideways. Swiping up works too, because that is how beats turn.
        const u = f.up(e), flat = Math.abs(u.dx) >= Math.abs(u.dy), far = flat ? u.dx : u.dy, v = flat ? quicker(g.vx, u.vx) : quicker(g.vy, u.vy);
        if (far < -46 || (v < -0.45 && far < 0)) api.current.turn(1); else if (far > 46 || (v > 0.45 && far > 0)) api.current.turn(-1); else back();
      },
      onPanResponderTerminate: back,
    });
  }, [slide]);
  useEffect(() => {
    if (Platform.OS !== 'web' || covered) return;
    let rest = 0;
    const press = (e: KeyboardEvent) => { if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); api.current.turn(1); } else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); api.current.turn(-1); } };
    const wheel = (e: WheelEvent) => { const t = Date.now(), by = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (t - rest < 480 || Math.abs(by) < 8) return; rest = t; api.current.turn(by > 0 ? 1 : -1); };
    window.addEventListener('keydown', press); window.addEventListener('wheel', wheel);
    return () => { window.removeEventListener('keydown', press); window.removeEventListener('wheel', wheel); };
  }, [covered]);

  // ------------------------------------------------ counting
  const key = `${chapter}/${page.from}`;
  useEffect(() => {
    if (covered) return;
    // Time on the page counts its beats one after another, each after as long as it takes to read.
    let next = page.from, spent = 0, paid = 0, then = Date.now();
    const timer = setInterval(() => {
      const t = Date.now();
      if (AppState.currentState !== 'background') spent += Math.min(800, t - then);
      then = t;
      while (next < page.to) {
        const need = needMs(beats[next].text);
        if (spent - paid < need) break;
        paid += need;
        useBilli.getState().read(book, chapter, next++, need);
      }
    }, 400);
    return () => { clearInterval(timer); if (next > page.from) useBilli.getState().spend(book, Math.min(spent - paid, 240_000)); };
  }, [key, covered]);

  const sheet = { book, width: paperW, height: paperH, size, line, came };
  return (
    <View ref={host} style={[{ flex: 1 }, Platform.OS === 'web' && ({ touchAction: 'none' } as object)]} {...pan.panHandlers}>
      <Row gap={2} style={{ marginTop: top, height: HEAD, paddingHorizontal: 8 + side }}>
        <IconBtn name="close" label="Back to beats" bg="rgba(255,254,248,0.75)" onPress={() => useNav.getState().hide()} />
        <View style={{ flex: 1 }}><T k="lead" center numberOfLines={2} style={book.title.length > 24 ? { fontSize: 15, lineHeight: 18 } : { fontSize: 16 }}>{book.title}</T></View>
        <StickerBtn name="read" label="Open the chapter list" size={38} tilt={-5} onPress={() => openSheet(<ChapterList book={book} text={text} then={(c, b) => { setChapter(c); setBeat(b); }} />, { sticker: 'read' })} />
      </Row>
      <View style={{ marginHorizontal: EDGE + side, height: paperH + 8 }}>
        {/* The pages underneath. */}
        <View style={[styles.under, { top: 8, left: 5, right: -5, height: paperH, backgroundColor: '#D9C79B' }]} /><View style={[styles.under, { top: 4, left: 2.5, right: -2.5, height: paperH, backgroundColor: '#EBDDB8' }]} />
        <Animated.View style={turning ? undefined : { transform: [{ translateX: slide }, { rotate: slide.interpolate({ inputRange: [-width, 0], outputRange: ['-5deg', '0deg'] }) }] }}>
          <Paper {...sheet} chapter={chapter} text={text.chapters[chapter]} page={page} />
        </Animated.View>
        {turning && (
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, transform: [{ translateX: slide }, { rotate: slide.interpolate({ inputRange: [-width, 0], outputRange: ['-5deg', '0deg'] }) }] }}>
            <Paper {...sheet} chapter={turning.chapter} text={text.chapters[turning.chapter]} page={turning.page} />
          </Animated.View>
        )}
      </View>
      <Row style={{ height: FOOT, paddingHorizontal: 12 + side }}>
        <IconBtn name="back" label="Previous page" bg="rgba(255,254,248,0.75)" disabled={!chapter && !n} onPress={() => turn(-1)} />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <T k="small" style={{ fontFamily: F.semi }}>Page {n + 1} of {pages.length}</T>
          <Row gap={4} style={{ height: 20 }}><Sticker name={today >= goal ? 'sun' : 'bowl'} size={20} edge={9} /><T k="tiny" c={W.soft}>{today} / {goal} beats today</T></Row>
        </View>
        <IconBtn name="next" label="Next page" bg="rgba(255,254,248,0.75)" onPress={() => turn(1)} />
      </Row>
    </View>
  );
}

type PaperProps = { book: BookMeta; chapter: number; text: Chapter; page: Page; width: number; height: number; size: number; line: number; came: { chapter: number; beat: number } };
const Paper = memo(function Paper({ book, chapter, text, page, width, height, size, line, came }: PaperProps) {
  const first = page.from === 0, here = came.chapter === chapter && came.beat >= page.from && came.beat < page.to && came.beat > 0, room = height - RUNNING - 46;
  // The layout is worked out from letter widths. If a page is drawn taller than that, its type gives way.
  const [by, setBy] = useState({ page, k: 1 }), k = by.page === page ? by.k : 1, parts = useMemo(() => paragraphs(text.beats, page), [text, page]);
  return (
    <View style={[styles.paper, { width, height }]}>
      <View style={{ height: RUNNING, justifyContent: 'center', marginTop: 8 }}>{!first && <T k="caps" c="#A08D63" center numberOfLines={1} style={{ fontSize: 11 }} maxFontSizeMultiplier={1}>{text.title}</T>}</View>
      <View onLayout={(e) => { const h = e.nativeEvent.layout.height; if (h > room + 2 && k > 0.7) setBy({ page, k: k * Math.min(0.985, Math.sqrt(room / h)) }); }}>
        {first && <View style={{ paddingTop: 2, paddingBottom: 24 }}><T k="title" center maxFontSizeMultiplier={WORDS_GROW}>{text.title}</T></View>}
        {parts.map((p, i) => <Para key={p.beats[0]} verse={text.verse} gap={!!text.verse && i > 0} indent={!text.verse && p.fresh && !(first && i === 0)} book={book} chapter={chapter} beats={p.beats.map((b) => [b, text.beats[b].text])} size={size * k} line={Math.round(line * k)} came={here ? came.beat : -1} />)}
      </View>
      {here && <View pointerEvents="none" accessible accessibilityLabel="Your place is on this page" style={{ position: 'absolute', right: 20, top: -12 }}><Sticker name="mark" size={44} edge={5} /></View>}
    </View>
  );
});

/** One paragraph. The beat the reader came from is lit, so the eye finds its place. */
const Para = memo(function Para({ beats, size, line, came, indent, verse, gap, book, chapter }: { beats: [number, string][]; size: number; line: number; came: number; indent: boolean; verse?: boolean; gap: boolean; book: BookMeta; chapter: number }) {
  const { text, starts } = useMemo(() => {
    const dent = '\u2003', starts: number[] = [];
    let out = indent ? dent : '', w = 0;
    beats.forEach(([, t], i) => { starts.push(w); w += wordsOf(t).length; out += (i ? (verse ? '\n' : /[^\s]—$/.test(out) ? '' : ' ') : '') + (verse ? t : t.replace(/\n/g, `\n${dent}`)); });
    return { text: out, starts };
  }, [beats, indent, verse]);
  const at = (w: number) => { let i = starts.length - 1; while (i > 0 && starts[i] > w) i--; return i; };
  const mark = came >= 0 && beats.some(([b]) => b === came) ? (w: number) => (beats[at(w)][0] === came ? C.amber[2] : null) : undefined;
  const ask = (w: number, raw: string) => { const i = at(w), [b, t] = beats[i]; if (/[\p{L}]/u.test(raw)) openSheet(<Meaning raw={raw} at={{ book: book.id, chapter, beat: b }} name={isName(t, w - starts[i])} />, { sticker: 'words' }); };
  return <Words text={text} size={size} leading={line / size} mark={mark} onWord={ask} style={gap ? { marginTop: line } : undefined} />;
});

const styles = StyleSheet.create({
  under: { position: 'absolute', borderRadius: 14 },
  paper: { backgroundColor: C.white, borderRadius: 14, paddingHorizontal: MARGIN },
});
