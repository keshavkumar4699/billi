import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { minutes, readMs } from '../books/pace';
import type { BookMeta, BookText } from '../books/types';
import { RULES } from '../care/engine';
import { lookUp, type Meaning as Entry } from '../services/dictionary';
import { startOf, useBilli } from '../state/store';
import { useNav } from '../state/nav';
import type { Span } from '../state/types';
import { C, F } from '../theme';
import { Icon } from '../ui/icons';
import { Bar, Btn, Field, Line, Progress, Row, T, Tick } from '../ui/kit';
import { closeSheet, openSheet, say } from '../ui/sheet';
import { Sticker } from '../ui/Sticker';
import { wordsOf } from '../ui/Words';

const soft = C.soft;
type At = { book: string; chapter: number; beat: number };
const bare = (w: string) => w.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');

/** A capital letter in the middle of a sentence belongs to a name. */
export const isName = (text: string, w: number) => { const all = wordsOf(text); return w > 0 && /^[^\p{L}]*\p{Lu}\p{Ll}/u.test(all[w] ?? '') && !/[.!?:;][”’")]*$|^[“‘"(]/.test(all[w - 1]) && !/^[“‘"(]/.test(all[w]); };

/** What a word means. Words that have a meaning are kept for her notebook. */
export function Meaning({ raw, at, name: isOne }: { raw: string; at: At; name?: boolean }) {
  const [got, setGot] = useState<Entry | null | undefined>();
  const word = got ? (isOne ? got.word[0].toUpperCase() + got.word.slice(1) : got.word) : bare(raw), kept = useBilli((s) => s.words.some((w) => w.word === word)), name = useBilli((s) => s.cat.name);
  useEffect(() => {
    let on = true;
    lookUp(raw).then((m) => {
      if (!on) return;
      setGot(m);
      if (m) useBilli.getState().learn({ word: isOne ? m.word[0].toUpperCase() + m.word.slice(1) : m.word, meaning: m.senses[0].text, ...at });
    }, () => on && setGot(null));
    return () => { on = false; };
  }, [raw]);
  return (
    <View style={{ gap: 12 }}>
      <T k="title" center style={{ fontSize: 30, lineHeight: 36 }}>{word}</T>
      {got === undefined ? <T center c={soft}>Looking it up</T> : got === null ? <T center>It isn’t in my dictionary. It may be a name, or a word this author made up.</T> : got.senses.slice(0, 4).map((s, i) => (
        <View key={i} style={styles.sense}>
          <View style={styles.kind}><T k="tiny" c="#6A4312" style={{ fontFamily: F.bold }} maxFontSizeMultiplier={1.15}>{s.kind}</T></View>
          <T k="read" style={{ lineHeight: 25 }}>{s.text}</T>
        </View>
      ))}
      {got && (
        <Row style={{ backgroundColor: '#F6E8C6', borderRadius: 18, paddingLeft: 10, paddingRight: 6, minHeight: 54 }}>
          <Sticker name={kept ? 'map' : 'words'} size={34} faint={!kept} />
          <T k="small" style={{ flex: 1, fontFamily: F.semi }}>{kept ? `${name} keeps this word in Memory` : 'Not kept'}</T>
          <Btn small kind="quiet" label={kept ? 'Remove' : 'Keep it'} onPress={() => (kept ? useBilli.getState().forget(word) : useBilli.getState().learn({ word, meaning: got.senses[0].text, ...at }))} />
        </Row>
      )}
    </View>
  );
}

export function NoteSheet({ text, at, span, id, was = '', done }: { text: string; at: At; span?: Span; id?: string; was?: string; done?: () => void }) {
  const [note, setNote] = useState(was);
  const save = () => {
    const s = useBilli.getState();
    if (id) s.set({ kept: s.kept.map((k) => (k.id === id ? { ...k, note: note.trim() } : k)) }); else s.keep('note', at, text, { note: note.trim(), span });
    closeSheet(); done?.(); say('Note kept');
  };
  return (
    <View style={{ gap: 14 }}>
      <T k="title" center>{id ? 'Change your note' : 'Write a note'}</T>
      <View style={{ borderLeftWidth: 5, borderLeftColor: C.mustard, backgroundColor: '#FBF1D8', borderTopRightRadius: 14, borderBottomRightRadius: 14, paddingHorizontal: 12, paddingVertical: 9 }}><T k="read" c={soft} numberOfLines={4} style={{ fontSize: 15, lineHeight: 22 }}>{text}</T></View>
      <Field label="Your note" placeholder="What did it make you think?" value={note} onChangeText={setNote} multiline autoFocus style={{ minHeight: 110, textAlignVertical: 'top', paddingTop: 14 }} />
      <Btn label="Keep this note" disabled={!note.trim()} onPress={save} />
    </View>
  );
}

const SIZES = ['Small', 'Medium', 'Large', 'Very large'];
export function MoreOptions({ book, text, chapter, beat }: { book: BookMeta; text: BookText; chapter: number; beat: number }) {
  const here = text.chapters[chapter].beats[beat], at = { book: book.id, chapter, beat }, big = useBilli((s) => s.prefs.text);
  const pinned = useBilli((s) => s.kept.some((k) => k.kind === 'pin' && k.book === book.id && k.chapter === chapter && k.beat === beat));
  return (
    <View>
      <T k="title" center style={{ marginBottom: 4 }}>This beat</T>
      {here && <Line sticker="pin" title={pinned ? 'Take the pin out' : 'Pin this beat'} note={pinned ? undefined : 'A flag on the trail, so you can find it again'} onPress={() => { useBilli.getState().keep('pin', at, here.text); closeSheet(); say(pinned ? 'Pin taken out' : 'Pinned to the trail'); }} />}
      <Line sticker="page" title="Read as a full page" note="One printed page at a time, in the author’s paragraphs" onPress={() => { closeSheet(); useNav.getState().show({ id: 'full' }); }} />
      <Line sticker="marker" title="Chapters" note={text.chapters[chapter].title} onPress={() => openSheet(<ChapterList book={book} text={text} />, { sticker: 'read' })} />
      <View style={{ paddingTop: 12, gap: 10 }}>
        <T k="lead" style={{ fontFamily: F.semi, fontSize: 16.5 }}>Text size</T>
        <Row gap={9}>
          {SIZES.map((name, i) => (
            <Pressable key={name} accessibilityRole="radio" accessibilityLabel={`${name} text`} aria-checked={big === i} onPress={() => useBilli.getState().prefs_({ text: i })} style={{ flex: 1, height: 60, borderRadius: 18, borderWidth: 3, borderColor: big === i ? C.orange : '#EADFC4', backgroundColor: big === i ? '#FFF3DC' : C.white, alignItems: 'center', justifyContent: 'center' }}>
              <T style={{ fontFamily: F.read, fontSize: 15 + i * 5, lineHeight: 24 + i * 5 }} maxFontSizeMultiplier={1}>Aa</T>
              {big === i && <Tick />}
            </Pressable>
          ))}
        </Row>
      </View>
    </View>
  );
}

export function ChapterList({ book, text, then }: { book: BookMeta; text: BookText; /** Called with the place that was chosen. */ then?: (chapter: number, beat: number) => void }) {
  const p = useBilli((s) => s.books[book.id]), now = p?.chapter ?? 0;
  const jump = (c: number) => { const b = c === now ? p?.beat ?? 0 : 0; useBilli.getState().go(book, c, b); closeSheet(); then?.(c, b); };
  return (
    <View>
      <T k="title" center>{book.title}</T>
      <T k="small" center c={soft} style={{ marginBottom: 10 }}>{[book.author, book.note].filter(Boolean).join('. ')}</T>
      {text.chapters.map((c, i) => {
        const from = startOf(book, i), been = Math.max(0, Math.min(c.beats.length, (p?.top ?? 0) - from + (i <= now ? 1 : 0))), share = i === now ? (p?.beat ?? 0) / c.beats.length : been >= c.beats.length ? 1 : been / c.beats.length;
        const ms = c.beats.reduce((n, b) => n + readMs(b.text), 0);
        return (
          <Pressable key={i} accessibilityRole="button" accessibilityLabel={`${c.title}, ${i === now ? 'you are here' : share >= 1 ? 'read' : 'not read yet'}`} onPress={() => jump(i)} style={({ pressed }) => [styles.chapter, i === now && { borderColor: C.orange, backgroundColor: '#FFF3DC' }, { transform: [{ scale: pressed ? 0.985 : 1 }] }]}>
            <View style={[styles.stone, i === now ? { backgroundColor: C.orange } : share >= 1 && { backgroundColor: C.done }]}>{share >= 1 && i !== now ? <Icon name="check" size={19} width={3.6} color={C.white} /> : <T k="lead" c={i === now ? C.ink : '#6A5631'} style={{ fontFamily: F.title }} maxFontSizeMultiplier={1}>{i + 1}</T>}</View>
            <View style={{ flex: 1, gap: 2 }}><T k="lead" numberOfLines={2} style={{ fontSize: 16.5, lineHeight: 21 }}>{c.title}</T><T k="tiny" c={soft}>{i === now ? 'You’re here. ' : ''}{c.beats.length} beats, {minutes(ms)}</T>{share > 0 && share < 1 && <View style={{ marginTop: 3 }}><Bar share={share} h={7} /></View>}</View>
          </Pressable>
        );
      })}
    </View>
  );
}

export function TodaySheet() {
  const s = useBilli(), { beatsToday: n, streak, missed, place } = s.care, goal = s.reader.goal, name = s.cat.name;
  const line = place !== 'home' ? (s.reader.child ? `${name} is at the shelter. ${Math.max(0, RULES.childGoalDays - s.care.childGoalDays)} full days of reading bring her home.` : `${name} is safe at the shelter. What you read still counts for your streak.`)
    : n >= goal ? `${name} is full. Anything more you read earns sitter days for when you’re away.`
      : n >= RULES.safeBeats ? `${name} has eaten. ${goal - n} more and she’s full.` : `${RULES.safeBeats - n} more and ${name} has eaten today. That’s about a minute.`;
  return (
    <View style={{ gap: 14 }}>
      <View><T k="title" center>{n} of {goal} beats today</T><T center c={soft}>{line}</T></View>
      <View style={{ borderRadius: 20, backgroundColor: '#B9782A', padding: 12 }}><Progress share={n / goal} text={`${n} / ${goal}`} h={28} label={`${n} of ${goal} beats`} /></View>
      <View style={{ backgroundColor: C.white, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 4 }}>
        <Line sticker={streak ? 'sun' : 'sunOff'} title={streak ? `${streak} ${streak === 1 ? 'day' : 'days'} in a row` : 'No streak yet'} note={streak ? 'With a full belly' : 'A full belly today starts one'} last={!(missed > 0 && place === 'home') && n <= goal} />
        {missed > 0 && place === 'home' && <Line sticker="heart" title={missed === 1 ? 'One missed day' : `${missed} missed days`} note={`The whole ${goal} beats clears ${missed === 1 ? 'it' : 'all of them'}`} last={n <= goal} />}
        {n > goal && <Line sticker="sitter" title="A sitter day" note={`${RULES.sitterBeats - s.care.sitter.extra} beats to the next one`} last />}
      </View>
      <Btn kind="plain" sticker="bowl" label="Change my daily goal" onPress={() => { closeSheet(); useNav.getState().go('profile'); }} />
    </View>
  );
}

const styles = StyleSheet.create({
  sense: { backgroundColor: C.white, borderRadius: 18, padding: 13, gap: 7 },
  kind: { alignSelf: 'flex-start', backgroundColor: C.amber[2], borderRadius: 9, paddingHorizontal: 9, paddingVertical: 2 },
  chapter: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, borderRadius: 20, borderWidth: 3, borderColor: '#F0E6CF', backgroundColor: C.white, paddingHorizontal: 11, paddingVertical: 9, marginBottom: 8 },
  stone: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F0E2C0', alignItems: 'center', justifyContent: 'center' },
});
