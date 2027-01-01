import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { minutes, readMs } from '../books/pace';
import type { BookMeta, BookText } from '../books/types';
import { RULES } from '../care/engine';
import { lookUp, type Meaning as Entry } from '../services/dictionary';
import { startOf, useBilli } from '../state/store';
import { useNav } from '../state/nav';
import type { Span } from '../state/types';
import { C, F, WORLD } from '../theme';
import { Icon } from '../ui/icons';
import { Bar, Belly, Btn, Field, Line, Row, T } from '../ui/kit';
import { closeSheet, openSheet, say } from '../ui/sheet';
import { wordsOf } from '../ui/Words';

const soft = WORLD.reading.soft;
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
    <View style={{ gap: 12, paddingTop: 2 }}>
      <T k="title">{word}</T>
      {got === undefined ? <T c={soft}>Looking it up</T> : got === null ? <T>It isn’t in my dictionary. It may be a name, or a word this author made up.</T> : got.senses.slice(0, 4).map((s, i) => (
        <Row key={i} gap={10} style={{ alignItems: 'flex-start' }}>
          <T k="small" c="#9A5B0A" style={{ width: 76, fontFamily: F.bold, paddingTop: 2 }}>{s.kind}</T>
          <T k="read" style={{ flex: 1, lineHeight: 25 }}>{s.text}</T>
        </Row>
      ))}
      {got && (
        <Row style={{ marginTop: 4, backgroundColor: '#F6E8C6', borderRadius: 16, paddingLeft: 14, paddingRight: 6, minHeight: 50 }}>
          <Icon name={kept ? 'check' : 'words'} size={20} />
          <T k="small" style={{ flex: 1 }}>{kept ? `${name} keeps this word in Memory` : 'Not kept'}</T>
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
      <T k="head">{id ? 'Change your note' : 'Write a note'}</T>
      <View style={{ borderLeftWidth: 4, borderLeftColor: C.mustard, paddingLeft: 12 }}><T k="read" c={soft} numberOfLines={4} style={{ fontSize: 15, lineHeight: 22 }}>{text}</T></View>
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
      {here && <Line icon="pin" title={pinned ? 'Take the pin out' : 'Pin this beat'} note={pinned ? undefined : 'A flag on the trail, so you can find it again'} onPress={() => { useBilli.getState().keep('pin', at, here.text); closeSheet(); say(pinned ? 'Pin taken out' : 'Pinned to the trail'); }} />}
      <Line icon="page" title="Read as a full page" note="The whole chapter, with the same words" onPress={() => { closeSheet(); useNav.getState().show({ id: 'full' }); }} />
      <Line icon="trail" title="Chapters" onPress={() => openSheet(<ChapterList book={book} text={text} />)} />
      <View style={{ paddingVertical: 14, gap: 10 }}>
        <Row gap={12}><Icon name="text" size={22} color={C.slate} /><T k="lead" style={{ fontSize: 16.5 }}>Text size</T></Row>
        <Row gap={8}>
          {SIZES.map((name, i) => (
            <Pressable key={name} accessibilityRole="radio" accessibilityLabel={`${name} text`} accessibilityState={{ checked: big === i }} onPress={() => useBilli.getState().prefs_({ text: i })} style={{ flex: 1, height: 56, borderRadius: 16, backgroundColor: big === i ? C.amber[1] : C.white, alignItems: 'center', justifyContent: 'center' }}>
              <T style={{ fontFamily: F.read, fontSize: 15 + i * 5, lineHeight: 24 + i * 5 }} maxFontSizeMultiplier={1}>Aa</T>
            </Pressable>
          ))}
        </Row>
      </View>
    </View>
  );
}

export function ChapterList({ book, text }: { book: BookMeta; text: BookText }) {
  const p = useBilli((s) => s.books[book.id]), now = p?.chapter ?? 0;
  const jump = (c: number) => { useBilli.getState().go(book, c, c === now ? p?.beat ?? 0 : 0); closeSheet(); };
  return (
    <View>
      <T k="head">{book.title}</T>
      <T k="small" c={soft} style={{ marginBottom: 8 }}>{[book.author, book.note].filter(Boolean).join('. ')}</T>
      {text.chapters.map((c, i) => {
        const from = startOf(book, i), been = Math.max(0, Math.min(c.beats.length, (p?.top ?? 0) - from + (i <= now ? 1 : 0))), share = i === now ? (p?.beat ?? 0) / c.beats.length : been >= c.beats.length ? 1 : been / c.beats.length;
        const ms = c.beats.reduce((n, b) => n + readMs(b.text), 0);
        return (
          <Pressable key={i} accessibilityRole="button" accessibilityLabel={`${c.title}, ${i === now ? 'you are here' : share >= 1 ? 'read' : 'not read yet'}`} onPress={() => jump(i)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderTopWidth: i ? 1.5 : 0, borderTopColor: '#F0E6CF' }}>
            <Belly share={i === now ? Math.max(0.12, share) : share} size={34}>{share >= 1 && i !== now ? <Icon name="check" size={17} width={2.8} /> : <T k="tiny" maxFontSizeMultiplier={1}>{i + 1}</T>}</Belly>
            <View style={{ flex: 1 }}><T k="lead" numberOfLines={2} style={{ fontSize: 16.5, lineHeight: 21 }}>{c.title}</T><T k="tiny" c={soft}>{c.beats.length} beats, {minutes(ms)}</T></View>
            {i === now && <T k="small" c="#9A5B0A" style={{ fontFamily: F.bold }}>You’re here</T>}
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
      <Row gap={16}>
        <Belly share={n / goal} size={84}><T k="title" maxFontSizeMultiplier={1}>{n}</T></Belly>
        <View style={{ flex: 1 }}><T k="head">{n} of {goal} beats today</T><T c={soft}>{line}</T></View>
      </Row>
      <View style={{ backgroundColor: C.white, borderRadius: 18, padding: 16, gap: 10 }}>
        <Row><Icon name="spark" size={20} /><T style={{ flex: 1 }}>{streak ? `${streak} ${streak === 1 ? 'day' : 'days'} in a row with a full belly` : 'A full belly today starts a streak'}</T></Row>
        {missed > 0 && place === 'home' && <Row><Icon name="heart" size={20} /><T style={{ flex: 1 }}>The whole {goal} beats clears {missed === 1 ? 'her missed day' : missed === 2 ? 'both missed days' : `all ${missed} missed days`}</T></Row>}
        {n > goal && <View style={{ gap: 6 }}><Row><Icon name="friends" size={20} /><T style={{ flex: 1 }}>{RULES.sitterBeats - s.care.sitter.extra} beats to the next sitter day</T></Row><Bar share={s.care.sitter.extra / RULES.sitterBeats} /></View>}
      </View>
      <Btn kind="plain" label="Change my daily goal" onPress={() => { closeSheet(); useNav.getState().go('profile'); }} />
    </View>
  );
}
