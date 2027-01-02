import { useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { SERVER } from '../../books/convert';
import { RULES } from '../../care/engine';
import { REGIONS } from '../../care/sky';
import { makeBackup, notesAsText, putBack, readBackup } from '../../services/backup';
import { readPicked, removeText, sendFile } from '../../services/files';
import { planAhead } from '../../services/notify';
import { askForWeather } from '../../services/weather';
import { KINDS } from '../../state/jobs';
import { useBilli } from '../../state/store';
import { useNav } from '../../state/nav';
import { C } from '../../theme';
import { Icon } from '../../ui/icons';
import { Btn, Chip, Field, Line, T } from '../../ui/kit';
import { shareText } from '../../ui/share';
import { closeSheet, openSheet, say } from '../../ui/sheet';

const SOFT = C.soft;

export function NameSheet() {
  const was = useBilli((s) => s.reader.name), [name, setName] = useState(was);
  const save = () => { useBilli.getState().reader_({ name: name.trim().slice(0, 24) }); closeSheet(); };
  return (
    <View style={{ gap: 12 }}>
      <T k="title" center>Whose card is it?</T>
      <Field label="Your name" placeholder="Your name" value={name} onChangeText={setName} maxLength={24} autoFocus autoCapitalize="words" returnKeyType="done" onSubmitEditing={save} />
      <T k="small" c={SOFT} center>It stays on this phone.</T>
      <Btn label="Write it in" onPress={save} />
    </View>
  );
}

export const hourName = (h: number) => new Date(2024, 0, 1, h).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
export function HourSheet({ edge }: { edge: 'from' | 'to' }) {
  const quiet = useBilli((s) => s.prefs.quiet);
  return (
    <View style={{ gap: 14 }}>
      <T k="title" center>{edge === 'from' ? 'Quiet from' : 'Quiet until'}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
        {Array.from({ length: 24 }, (_, h) => <Chip key={h} label={hourName(h)} on={quiet[edge] === h} onPress={() => { useBilli.getState().prefs_({ quiet: { ...quiet, [edge]: h } }); void planAhead(); closeSheet(); }} />)}
      </View>
    </View>
  );
}

const Pick = ({ title, note, on, onPress, last }: { title: string; note?: string; on: boolean; onPress: () => void; last?: boolean }) => (
  <Line title={title} note={note} onPress={onPress} last={last} right={<View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2.5, borderColor: on ? C.mustard : '#CFC4A8', backgroundColor: on ? C.mustard : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on && <Icon name="check" size={15} width={3.2} />}</View>} />
);
export function WeatherSheet() {
  const { prefs, reader, cat } = useBilli(), set = useBilli.getState().prefs_, [busy, setBusy] = useState(false);
  const live = async () => {
    setBusy(true);
    const r = await askForWeather();
    setBusy(false);
    say(r === 'ok' ? `${cat.name} has your weather now` : r === 'refused' ? `That’s fine. ${cat.name} keeps her own seasons.` : 'The weather didn’t answer. It will try again later.');
  };
  return (
    <View>
      <T k="title" center>Her weather</T>
      <T c={SOFT} center style={{ marginBottom: 6 }}>{reader.child ? 'Choose the part of the world she lives in. Location is never asked for in child mode.' : 'Your location is rounded to about 11 km, used once and never stored.'}</T>
      {!reader.child && <Pick title={busy ? 'Asking your phone' : 'The same as mine'} note="Uses your location, if you allow it" on={prefs.weather === 'live'} onPress={live} />}
      {REGIONS.map((r, i) => {
        const own = r.id === 'north';
        return <Pick key={r.id} title={own ? 'Seasons of her own' : r.name} note={own ? 'Mild, with the odd shower' : undefined} on={own ? prefs.weather === 'seasons' : prefs.weather === 'region' && prefs.region === r.id} last={i === REGIONS.length - 1} onPress={() => { set(own ? { weather: 'seasons', region: 'north' } : { weather: 'region', region: r.id }); closeSheet(); }} />;
      })}
    </View>
  );
}

export function Help() {
  const { reader, cat } = useBilli(), name = cat.name;
  const list: [string, string][] = [
    [`How does ${name} eat?`, `She lives on what you read. Every beat that stays on the page long enough to be read is a mouthful. ${RULES.safeBeats} beats keep her safe for the day, and your ${reader.goal} fill her belly.`],
    ['What if I miss a day?', reader.child
      ? `She gets hungry, and after seven days in a row she rests at the shelter. Fill her belly on ${RULES.childGoalDays} days and she comes home. It’s always free, and she’s always all right.`
      : 'One missed day makes her hungry and a few make her weak. Your whole goal clears every missed day at once. After seven in a row she goes to the shelter, which costs a small daily fee when you bring her home. After 30 days there, she’s gone for good.'],
    ['How do I move around a page?', 'Swipe up for the next beat and down for the last one. Tap a word for its meaning. Hold a word to highlight, and hold an empty spot for more options. Tap her to say hello.'],
    ['Which books can I add?', `${KINDS}. Books locked by the shop that sold them can’t be opened, and neither can scans.`],
    ['I’m going away. What about her?', `Turn on the sitter in ${name}’s tab. Each day you’ve banked covers one day without reading.`],
  ];
  return (
    <View style={{ gap: 16 }}>
      <T k="title" center>Help</T>
      {list.map(([q, a]) => <View key={q} style={{ backgroundColor: C.white, borderRadius: 18, padding: 14 }}><T k="lead" style={{ marginBottom: 3 }}>{q}</T><T c="#4A463C">{a}</T></View>)}
      <Btn kind="plain" label="Show me the tabs again" onPress={() => { closeSheet(); useNav.getState().go('reading'); useNav.setState({ guide: true }); }} />
    </View>
  );
}

export function AboutAI() {
  return (
    <View style={{ gap: 12 }}>
      <T k="title" center>How billi uses AI</T>
      <T>When you add a book, its text is sent to an AI model made by Anthropic. The model decides where each beat ends and how the cat feels about it. It returns only sentence numbers and moods, so the author’s words are never changed.</T>
      <T>Your notes, quotes, words, name and age are never sent. Nobody else can see the books you add.</T>
      <T>The shared shelf was prepared in advance, so reading it sends nothing at all.</T>
      {!SERVER && <View style={{ backgroundColor: '#F6E8C6', borderRadius: 16, padding: 14 }}><T k="small">This version isn’t connected to the AI model. Books are sorted into beats on your phone and nothing is sent anywhere.</T></View>}
    </View>
  );
}


/* ------------------------------------------------------------- your data */

async function give(name: string, text: string, type: string, done: string) {
  const r = await sendFile(name, text, type);
  if (r === 'sent') say(done);
  else if (r === 'offered') say('It’s saved if you picked a place for it');
  else if (r === 'shown') void shareText(text);
  else say('That didn’t work. Nothing was changed.');
}
export async function saveBackup() { const b = await makeBackup(); await give(b.name, b.text, 'application/json', 'Backup saved'); }
export async function exportNotes() {
  const text = notesAsText();
  if (!text) { say('There’s nothing to export yet'); return; }
  await give('billi-notes.txt', text, 'text/plain', 'Notes exported');
}
export async function bringBack() {
  try {
    const got = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', 'application/octet-stream'], copyToCacheDirectory: true });
    if (got.canceled || !got.assets?.[0]) return;
    const b = readBackup(new TextDecoder().decode(await readPicked(got.assets[0])));
    if (!b) { say('That file isn’t a billi backup'); return; }
    openSheet(<Replace name={b.state.cat.name} onPress={async () => { await putBack(b); closeSheet(); useNav.getState().go('cat'); say(`${b.state.cat.name} is back`); }} />, { sticker: 'out' });
  } catch { say('That file couldn’t be opened'); }
}
function Replace({ name, onPress }: { name: string; onPress: () => void }) {
  const now = useBilli((s) => s.cat.name), isNew = useBilli((s) => s.step === 'new');
  return <View style={{ gap: 12 }}><T k="title" center>Bring {name} back?</T><T center>{isNew ? 'She comes back with your books, your notes and everything you kept.' : `This replaces everything in the app now, including ${now === name ? 'her latest days' : now}. Save a backup first if you want to keep it.`}</T><Btn label={`Bring ${name} back`} onPress={onPress} /><Btn kind="plain" label={isNew ? 'Not now' : 'Keep things as they are'} onPress={closeSheet} /></View>;
}
export function DeleteSheet() {
  const name = useBilli((s) => s.cat.name);
  const go = async () => {
    for (const b of useBilli.getState().uploads) { try { await removeText(b.id); } catch { /* already gone */ } }
    useBilli.getState().reset();
    await planAhead();
    closeSheet(); useNav.setState({ tab: 0, over: null, guide: false });
  };
  return (
    <View style={{ gap: 12 }}>
      <T k="title" center>Delete everything?</T>
      <T center>{name}, your books, notes, words, streak and badges are removed from this phone. Only a backup can bring them back.</T>
      <T k="small" c={SOFT} center>A paid plan is separate. Cancel it in your phone’s store settings.</T>
      <Btn kind="dark" label="Delete everything" onPress={go} /><Btn kind="plain" label={`Keep ${name}`} onPress={closeSheet} />
    </View>
  );
}

/** Plans are paused and cancelled where they were bought. */
export const openStore = () => void Linking.openURL(Platform.OS === 'android' ? 'https://play.google.com/store/account/subscriptions' : 'https://apps.apple.com/account/subscriptions').catch(() => say('Open your phone’s store settings to change this'));
