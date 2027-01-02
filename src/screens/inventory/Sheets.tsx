import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SERVER } from '../../books/convert';
import { findBook } from '../../books/library';
import { AVERAGE_BEAT_MS, minutes } from '../../books/pace';
import { GENRES, type BookMeta } from '../../books/types';
import { GENRE_NAME } from '../../care/lore';
import { LANDS } from '../../cat/lands';
import { removeText } from '../../services/files';
import { booksLeft, makeBook, pickBook, useJob } from '../../state/jobs';
import { useNav } from '../../state/nav';
import { lengthOf, startOf, useBilli } from '../../state/store';
import type { Progress } from '../../state/types';
import { C, WORLD } from '../../theme';
import { useCast, useDirector } from '../../ui/cast';
import { Cover } from '../../ui/Cover';
import { COLUMN, useBox } from '../../ui/frame';
import { Btn, Chip, Field, Progress as Track, Row, T } from '../../ui/kit';
import { closeSheet, openSheet, say } from '../../ui/sheet';
import { Stage } from '../../ui/Stage';

const soft = C.soft;
export type Status = 'new' | 'reading' | 'finished';
export const statusOf = (p?: Progress): Status => (p?.finished ? 'finished' : p && (p.top > 0 || p.beats > 0) ? 'reading' : 'new');
export const shareOf = (b: BookMeta, p?: Progress) => (p ? Math.min(1, (startOf(b, p.chapter) + p.beat) / lengthOf(b)) : 0);
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** Names of her things without "a" in front, for labels. */
export const plain = (s: string) => cap(s.replace(/^an? /, ''));
export const leftOf = (b: BookMeta, p?: Progress) => minutes(lengthOf(b) * (1 - shareOf(b, p)) * AVERAGE_BEAT_MS);

export const openBook = (b: BookMeta) => { useBilli.getState().open(b); closeSheet(); useNav.getState().go('reading'); };
export const openJob = () => openSheet(<JobSheet />, { field: '#FDF3DC' });
export const showBook = (b: BookMeta) => openSheet(<BookSheet book={b} />, { top: <Cover book={b} width={86} style={{ transform: [{ rotate: '-3deg' }] }} />, rise: 86 });

/** What happens to the reader's file, said before the first one is chosen. */
export async function addBook() {
  const s = useBilli.getState(), job = useJob.getState().job;
  if (job && (job.state === 'working' || job.state === 'asking')) { openJob(); return; }
  if (!booksLeft()) { openSheet(<NoneLeft />, { sticker: 'books' }); return; }
  if (!s.seen.includes('ai')) { openSheet(<Notice />, { sticker: 'add' }); return; }
  if ((await pickBook()) === 'picked') openJob();
}

function Notice() {
  const go = async () => { useBilli.getState().seen_('ai'); closeSheet(); if ((await pickBook()) === 'picked') openJob(); };
  return (
    <View style={{ gap: 12 }}>
      <T k="title" center>Before your first book</T>
      <T>{SERVER ? 'To turn a book into beats, its text is sent to an AI model. The model decides where each beat ends and how she feels about it. It never changes the author’s words, and nobody else can see your book.' : 'This version sorts your book into beats on the phone itself. The file isn’t sent anywhere, and nobody else can see it.'}</T>
      <T c={soft}>EPUB, Word, text and web pages work. Books locked by a shop, Kindle files and scans don’t.</T>
      <Btn label="Choose a file" onPress={go} style={{ marginTop: 4 }} />
    </View>
  );
}
function NoneLeft() {
  const kind = useBilli((s) => s.plan.kind);
  return (
    <View style={{ gap: 12 }}>
      <T k="title" center>{kind === 'none' ? 'You need a plan to add books' : 'No more books of your own this month'}</T>
      <T center>{kind === 'trial' ? 'The trial includes one book of your own, and you’ve added it. The shared shelf is still open.' : kind === 'none' ? 'Your own shelf and the shared one are still here to read.' : 'More open up on the first of next month. The shared shelf is still open.'}</T>
      <Btn label="See the plans" onPress={() => { closeSheet(); useNav.getState().show({ id: 'plans' }); }} style={{ marginTop: 4 }} />
    </View>
  );
}

/** Follows one book from file to shelf. */
export function JobSheet() {
  const job = useJob((s) => s.job), { width } = useBox(), director = useDirector(false), cast = useCast(), state = job?.state;
  useEffect(() => { if (state === 'working') director.play('N7'); else if (state === 'ready') director.play('N8'); else if (state === 'failed') director.play('N9'); }, [state, director]);
  if (!job) return null;
  const edit = (p: Partial<typeof job>) => useJob.setState({ job: { ...job, ...p } });
  if (job.state === 'asking') return (
    <View style={{ gap: 12 }}>
      <T k="title">Is this right?</T>
      <Field label="Title" value={job.title} onChangeText={(title) => edit({ title })} /><Field label="Author" placeholder="Author" value={job.author} onChangeText={(author) => edit({ author })} />
      <View style={{ marginTop: 6 }}><T k="head">What kind of book is it?</T><T k="small" c={soft}>It decides which land you’ll walk through, and how it shapes her.</T></View>
      <Row gap={8} style={{ flexWrap: 'wrap' }}>{GENRES.map((g) => <Chip key={g} label={GENRE_NAME[g]} on={job.genre === g} onPress={() => edit({ genre: g })} />)}</Row>
      <Btn label={`Add it, ${job.total} ${job.total === 1 ? 'chapter' : 'chapters'}`} onPress={makeBook} style={{ marginTop: 6 }} />
      <Btn kind="quiet" small label="Not this one" onPress={() => { useJob.setState({ job: null }); closeSheet(); }} />
    </View>
  );
  const w = Math.min(width, COLUMN) - 40, share = job.total ? job.done / job.total : 0.04;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ borderRadius: 22, overflow: 'hidden' }}><Stage director={director} set="ROOM" look={{ weather: 'clear', night: false }} cast={cast} width={w} height={210} floor={34} zoom={1.1} clear={8} /></View>
      <T k="title" center>{job.state === 'working' ? 'Getting your book ready' : job.state === 'ready' ? `${job.title} is ready` : 'This one didn’t work'}</T>
      {job.state === 'working' && <><Track share={share} text={job.total ? `${job.done} / ${job.total}` : 'Opening'} label={`${job.done} of ${job.total} chapters ready`} /><T c={soft} center>{job.total ? `Chapter ${Math.min(job.total, job.done + 1)} of ${job.total}. You can close this and carry on reading.` : 'Opening the file'}</T></>}
      {job.why && <T center>{job.why}</T>}
      {job.state === 'ready' && <Btn label="Start reading" onPress={() => { const b = findBook(job.id, useBilli.getState().uploads); useJob.setState({ job: null }); if (b) openBook(b); }} />}
      {job.state === 'failed' && <Btn label="Try another file" onPress={() => { useJob.setState({ job: null }); closeSheet(); void addBook(); }} />}
    </View>
  );
}

function BookSheet({ book }: { book: BookMeta }) {
  const p = useBilli((s) => s.books[book.id]), shelves = useBilli((s) => s.shelves), st = statusOf(p), total = lengthOf(book), share = shareOf(book, p);
  const [adding, setAdding] = useState(false), [name, setName] = useState(''), [sure, setSure] = useState(false);
  const facts = [[String(book.chapterSizes.length), book.chapterSizes.length === 1 ? 'chapter' : 'chapters'], [String(total), 'beats'], [minutes(total * AVERAGE_BEAT_MS), 'in all']];
  return (
    <View style={{ gap: 14 }}>
      <View style={{ gap: 3 }}>
        <T k="title" center>{book.title}</T>
        {book.author ? <T center>{book.author}</T> : null}
        <T k="small" c={soft} center>{[GENRE_NAME[book.genre], book.note].filter(Boolean).join('. ')}</T>
      </View>
      <Row gap={8} style={{ alignItems: 'stretch' }}>{facts.map(([n, what]) => <View key={what} style={{ flex: 1, backgroundColor: WORLD.reading.tile, borderRadius: 16, paddingVertical: 10 }}><T k="head" center>{n}</T><T k="tiny" c={soft} center>{what}</T></View>)}</Row>
      <T k="small" c={soft} center>It leads through {LANDS[book.genre].name}.</T>
      {st !== 'new' && <View style={{ gap: 6, backgroundColor: WORLD.inventory.tile, borderRadius: 18, padding: 12 }}><Track share={st === 'finished' ? 1 : share} text={st === 'finished' ? 'Finished' : `${Math.round(share * 100)}%`} /><T k="small" center>{st === 'finished' ? `${p!.beats} beats in ${minutes(p!.ms)}, ${p!.swipes} swipes` : `About ${leftOf(book, p)} left`}</T></View>}
      <Btn label={st === 'new' ? 'Start reading' : st === 'finished' ? 'Read it again' : 'Carry on reading'} onPress={() => { if (st === 'finished' && share > 0.97) useBilli.getState().go(book, 0, 0); openBook(book); }} />
      <View>
        <T k="head" style={{ marginTop: 4, marginBottom: 8 }}>Shelf</T>
        <Row gap={8} style={{ flexWrap: 'wrap' }}>
          <Chip label="None" on={!p?.shelf} onPress={() => useBilli.getState().shelve(book.id)} />
          {shelves.map((s) => <Chip key={s} label={s} on={p?.shelf === s} onPress={() => useBilli.getState().shelve(book.id, s)} />)}
          {!adding && <Chip label="New shelf" icon="plus" onPress={() => setAdding(true)} />}
        </Row>
        {adding && <Row style={{ marginTop: 10 }}><View style={{ flex: 1 }}><Field label="Shelf name" placeholder="Bedtime" value={name} onChangeText={setName} autoFocus maxLength={24} /></View><Btn label="Add" disabled={!name.trim()} onPress={() => { useBilli.getState().shelve(book.id, name.trim()); setAdding(false); setName(''); }} /></Row>}
      </View>
      {book.source === 'upload' && (sure
        ? <View style={{ gap: 8 }}><T>Remove it from this phone? What you kept from it stays in Memory.</T><Row><Btn small kind="plain" label="Keep it" onPress={() => setSure(false)} style={{ flex: 1 }} /><Btn small kind="dark" label="Remove it" onPress={() => { useBilli.getState().dropBook(book.id); void removeText(book.id); closeSheet(); say('Removed'); }} style={{ flex: 1 }} /></Row></View>
        : <Btn kind="quiet" small icon="trash" label="Remove from this phone" onPress={() => setSure(true)} />)}
    </View>
  );
}
