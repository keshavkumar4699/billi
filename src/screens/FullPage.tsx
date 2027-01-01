import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { AppState, ScrollView, View } from 'react-native';
import { LIBRARY, findBook } from '../books/library';
import { needMs } from '../books/pace';
import { useBilli } from '../state/store';
import { useNav } from '../state/nav';
import { C, F, WORLD } from '../theme';
import { useBox } from '../ui/frame';
import { Belly, IconBtn, Row, T } from '../ui/kit';
import { openSheet } from '../ui/sheet';
import { Words } from '../ui/Words';
import { TEXT_SIZE, useBookText } from './Reading';
import { Meaning, isName } from './ReadingSheets';

/** The chapter as the author laid it out. Beats that scroll past at a reading pace still feed her. */
export function FullPage() {
  const { top, bottom, height, side } = useBox(), uploads = useBilli((s) => s.uploads), id = useBilli((s) => s.current);
  const book = findBook(id, uploads) ?? LIBRARY[0], text = useBookText(book.id);
  const p = useBilli.getState().books[book.id], chapter = useRef(p?.chapter ?? 0).current, entry = useRef(p?.beat ?? 0).current;
  const big = useBilli((s) => s.prefs.text), goal = useBilli((s) => s.reader.goal), today = useBilli((s) => s.care.beatsToday);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null), ends = useRef<number[]>([]), view = useRef({ y: 0, moved: Date.now(), next: entry, budget: 0, ready: false }), [at, setAt] = useState(entry);
  const beats = typeof text === 'object' ? text.chapters[Math.min(chapter, text.chapters.length - 1)].beats : [], title = typeof text === 'object' ? text.chapters[chapter]?.title : '';

  useEffect(() => {
    if (!beats.length) return;
    let then = Date.now();
    const timer = setInterval(() => {
      const now = Date.now(), v = view.current, passed = now - then;
      then = now;
      // Reading shows as scrolling. A page left open doesn't count.
      if (AppState.currentState === 'background' || now - v.moved > 75_000) return;
      v.budget = Math.min(v.budget + Math.min(passed, 1000), 20_000);
      const line = v.y + height * 0.62;
      while (v.next < beats.length && (ends.current[v.next] ?? Infinity) < line) {
        const need = needMs(beats[v.next].text);
        if (v.budget < need) break;
        v.budget -= need;
        useBilli.getState().read(book, chapter, v.next, need);
        useBilli.getState().go(book, chapter, Math.min(beats.length, v.next + 1));
        v.next++; setAt(v.next);
      }
    }, 400);
    return () => clearInterval(timer);
  }, [beats.length, book, chapter, height]);

  const size = TEXT_SIZE[big] - 3;
  const list = useMemo(() => beats.map((b, i) => (
    <View key={i} onLayout={(e) => {
      const { y, height: h } = e.nativeEvent.layout;
      ends.current[i] = y + h;
      if (i === Math.min(entry, beats.length - 1) && !view.current.ready) { view.current.ready = true; if (entry > 0) setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, y - 60), animated: false }), 30); }
    }} style={{ marginBottom: size * 0.72, paddingLeft: b.quote ? 14 : 0, borderLeftWidth: b.quote ? 3 : 0, borderLeftColor: C.amber[1] }}>
      <Words text={b.text} size={size} leading={1.58} onWord={(w, raw) => { if (/[\p{L}]/u.test(raw)) openSheet(<Meaning raw={raw} at={{ book: book.id, chapter, beat: i }} name={isName(b.text, w)} />); }} />
    </View>
  )), [beats, size]);

  return (
    <View style={{ flex: 1, backgroundColor: C.white }}>
      <Row style={{ paddingTop: top, height: top + 54, paddingLeft: 10 + side, paddingRight: 14 + side, backgroundColor: C.white, borderBottomWidth: 2, borderBottomColor: '#F0E6CF' }}>
        <IconBtn name="down" label="Back to beats" onPress={() => useNav.getState().hide()} />
        <View style={{ flex: 1 }}><T k="small" numberOfLines={1} style={{ fontFamily: F.bold }}>{book.title}</T><T k="tiny" c={WORLD.reading.soft} numberOfLines={1}>{title}, {Math.min(at + 1, beats.length)} of {beats.length}</T></View>
        <Belly share={today / goal} size={46}><T k="small" style={{ fontFamily: F.bold }} maxFontSizeMultiplier={1}>{today}</T></Belly>
      </Row>
      <ScrollView ref={scroll} scrollEventThrottle={100} onScroll={(e) => { view.current.y = e.nativeEvent.contentOffset.y; view.current.moved = Date.now(); }} contentContainerStyle={{ padding: 26, paddingHorizontal: 26 + side, paddingBottom: bottom + height * 0.4 }}>
        <View><T k="title" style={{ marginBottom: 20 }}>{title}</T></View>
        {list}
        <View><T c={WORLD.reading.soft} center style={{ marginTop: 12 }}>End of this chapter</T></View>
      </ScrollView>
    </View>
  );
}
