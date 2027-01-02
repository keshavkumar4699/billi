import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { LIBRARY, findBook } from '../books/library';
import { RULES, addDays } from '../care/engine';
import type { Weather } from '../cat/sets';
import { setHour, today } from '../services/clock';
import { setTable } from '../state/her';
import { lengthOf, skyOf, useBilli } from '../state/store';
import { useNav } from '../state/nav';
import type { Moment } from '../state/types';
import { C, WORLD } from '../theme';
import { useBox } from '../ui/frame';
import { Btn, Card, Chip, IconBtn, Place, Row, Section, T } from '../ui/kit';
import { say } from '../ui/sheet';

const W = WORLD.profile, SKIES: [Weather | null, string][] = [[null, 'Her own'], ['clear', 'Clear'], ['rain', 'Rain'], ['summer', 'Hot'], ['winter', 'Snow'], ['spring', 'Spring']];
const nowBook = () => { const s = useBilli.getState(), b = findBook(s.current, s.uploads) ?? LIBRARY[0]; if (!s.books[b.id]) s.open(b); return b; };

/** Reads as if the reader had. Each pretend beat has a key of its own, so it counts. */
function pretend(n: number) {
  const b = nowBook(), from = Date.now() % 1e8;
  for (let i = 0; i < n; i++) useBilli.getState().read(b, 900, from + i, 5000);
}
/** What the clock is set to, for as long as the app is open. */
let chosen: number | null = null;
const HOURS: [number | null, string][] = [[null, 'As it is'], [8, '8 in the morning'], [14, 'Afternoon'], [19, '7 in the evening'], [23, 'Night']];
const look = (tab: 'cat' | 'reading' = 'cat') => useNav.getState().go(tab);

const MOMENTS: [string, Moment][] = [
  ['A gift', { kind: 'streak', days: 5, gift: 'shell' }], ['A badge', { kind: 'badge', days: 100 }], ['Growing up', { kind: 'grew', stage: 1 }], ['Getting well', { kind: 'healed' }],
  ['A lab memory', { kind: 'memory', n: 4 }], ['Back after days away', { kind: 'back', days: 3 }], ['Coming home', { kind: 'home' }], ['Someone new', { kind: 'adopted' }],
];

const B = ({ label, onPress, off }: { label: string; onPress: () => void; off?: boolean }) => <Btn small kind="soft" label={label} onPress={onPress} disabled={off} />;
const Part = ({ title, note, children }: { title: string; note: string; children: ReactNode }) => (
  <><Section title={title} /><Card><T k="small" c={C.soft} style={{ marginBottom: 12 }}>{note}</T><Row gap={8} style={{ flexWrap: 'wrap' }}>{children}</Row></Card></>
);

/** Only in test versions: weeks of care in a minute. */
export function Tools() {
  const s = useBilli(), { top, bottom, side } = useBox(), { care, cat, reader } = s, name = cat.name, [sure, setSure] = useState(false), [at, setAt] = useState<number | null>(chosen), home = care.place === 'home';
  const skip = (n: number) => { s.skip(n); look(); say(n === 1 ? 'The next day' : `${n} days later`); };
  return (
    <Place value={W}><View style={{ flex: 1, backgroundColor: W.field }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18 + side, paddingTop: top + 58, paddingBottom: bottom + 32 }}>
        <T k="title">Preview tools</T>
        <T c={W.soft}>For trying things out. They’re only in test versions, and they change your real progress here.</T>
        <Part title={'Time'} note={`Now it’s ${new Date(`${today()}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}. Skipping ahead shows what happens when nobody reads.`}><B label="1 day" onPress={() => skip(1)} /><B label="3 days" onPress={() => skip(3)} /><B label="6 days" onPress={() => skip(6)} /><B label="7 days" onPress={() => skip(7)} />{care.place === 'shelter' && !reader.child && <B label="To her last day" onPress={() => skip(RULES.shelterDaysMax)} />}</Part>
        <Part title={'Time of day'} note={'She eats around 8 and around 7. In the evening, a companion may stay over.'}>{HOURS.map(([h, l]) => <Chip key={l} label={l} bg={W.chip} on={at === h} onPress={() => { chosen = h; setAt(h); setHour(h); setTable(); s.set({ seen: [...s.seen] }); look(); }} />)}</Part>
        <Part title={'Reading'} note={`${care.beatsToday} of ${reader.goal} beats today.`}>
          <B label="Read 5 beats" onPress={() => { pretend(5); look(); }} /><B label="Fill her belly" off={care.beatsToday >= reader.goal} onPress={() => { pretend(reader.goal - care.beatsToday); look(); }} />
          <B label="Next goal earns a badge" onPress={() => { s.set({ care: { ...care, streak: 6 }, badges: s.badges.filter((b) => b.days !== 7) }); say('Fill her belly to see it'); }} />
          <B label="An hour together" onPress={() => { s.spend(nowBook(), 3_600_000); look(); }} />
          <B label="Finish this book" onPress={() => { const b = nowBook(), last = b.chapterSizes.length - 1, p = useBilli.getState().books[b.id]; s.set({ books: { ...useBilli.getState().books, [b.id]: { ...p, beats: lengthOf(b), ms: Math.max(p.ms, lengthOf(b) * 9000), swipes: Math.max(p.swipes, lengthOf(b)), finished: undefined } } }); s.go(b, last, b.chapterSizes[last]); look('reading'); }} />
        </Part>
        <Part title={'Weather'} note={'Changes what’s outside her window.'}>{SKIES.map(([w, l]) => <Chip key={l} label={l} bg={W.chip} on={s.force === w} onPress={() => s.set({ force: w, care: { ...useBilli.getState().care, indoors: false } })} />)}</Part>
        <Part title={name} note={home ? `${care.sick ? 'She has a cold. ' : ''}${care.missed ? `She has missed ${care.missed} ${care.missed === 1 ? 'day' : 'days'}.` : 'She’s doing well.'} Outside: ${skyOf(s).weather}.` : 'She isn’t at home.'}>
          <B label={care.sick ? 'Make her well' : 'Give her a cold'} off={!home} onPress={() => { s.set({ care: { ...care, sick: !care.sick, missed: care.sick ? 0 : Math.max(1, care.missed), rainDebt: care.sick ? 0 : 1, beatsToday: 0 } }); look(); }} />
          <B label="Send her to the shelter" off={!home} onPress={() => { look(); s.sendAway(); }} />
          <B label="Everything to wear" onPress={() => { s.set({ owned: ['cushion', 'blanket', 'raincoat', 'scarf', 'jumper', 'bobble', 'hat', 'shades', 'ribbon', 'parasol', 'ball', 'mouse'] }); say('It’s all in her room'); }} />
          {s.friend && <B label={s.friend.reads ? `${s.friend.name}’s reader stops` : `${s.friend.name}’s reader reads again`} onPress={() => { s.set({ friend: { ...s.friend!, reads: !s.friend!.reads } }); look(); }} />}
          <B label="End the free days" off={s.plan.kind === 'none'} onPress={() => { s.set({ plan: { ...s.plan, kind: 'trial', until: addDays(today(), -1) } }); look(); s.wake(); }} />
        </Part>
        <Part title={'Moments'} note={'Plays one of her moments without changing anything else.'}>{MOMENTS.map(([l, m]) => <B key={l} label={l} off={!home} onPress={() => { useNav.getState().hide(); s.push(m); useNav.setState({ moment: true }); }} />)}</Part>
        <Section title="Start again" />
        <Card>
          <T style={{ marginBottom: 12 }}>{sure ? `This forgets ${name}, your books and everything you kept on this device.` : 'Goes back to the rainy canal, as a new reader.'}</T>
          {sure ? <Row><Btn small kind="plain" label="Keep everything" onPress={() => setSure(false)} style={{ flex: 1 }} /><Btn small kind="dark" label="Start again" onPress={() => { useNav.setState({ over: null, tab: 0, guide: false, moment: false }); s.reset(); }} style={{ flex: 1 }} /></Row> : <Btn small kind="soft" label="Meet her again" onPress={() => setSure(true)} />}
        </Card>
      </ScrollView>
      <IconBtn name="close" label="Close" bg={C.white} onPress={() => useNav.getState().hide()} style={{ position: 'absolute', top: top + 4, left: 14 + side }} />
    </View></Place>
  );
}
