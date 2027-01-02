import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { minutes } from '../../books/pace';
import { RULES, addDays, goalShare } from '../../care/engine';
import { SKY_WORDS } from '../../care/sky';
import { HOME } from '../../cat/pose';
import { group, paw, silhouette, type Art } from '../../cat/draw';
import { drawCat } from '../../cat/puppet';
import type { PlayOptions } from '../../cat/director';
import type { SceneId } from '../../cat/scenes';
import { askForWeather } from '../../services/weather';
import { WARM, heartsOf } from '../../state/her';
import { useNav } from '../../state/nav';
import { ITEM_NAME, nextRain, skyOf, useBilli } from '../../state/store';
import { C, F, R } from '../../theme';
import { useBox } from '../../ui/frame';
import { forParent } from '../../ui/gate';
import { Btn, Card, CheckBtn, Chevron, Hearts, Item, Progress as Track, Row, T, Tap, Toggle } from '../../ui/kit';
import { openSheet, say } from '../../ui/sheet';
import { Picture } from '../../ui/Stage';
import { Face, Sticker } from '../../ui/Sticker';
import { plain } from '../inventory/Sheets';
import { AGE, SKY } from './state';

const SOFT = C.soft;
const read = () => useNav.getState().go('reading');

/** What would help her today, each with a place for a tick. */
export function Today() {
  const { care, reader, cat, plan } = useBilli(), n = care.beatsToday, goal = reader.goal, left = Number(n < RULES.safeBeats) + Number(n < goal);
  if (plan.kind === 'none') return null;
  const so = (of: number) => <Row gap={8}>{n < of && <T k="small" c={SOFT} style={{ fontFamily: F.semi }}>{n} / {of}</T>}<CheckBtn done={n >= of} label={n >= of ? 'Done' : 'Not yet'} /></Row>;
  return (
    <View style={{ gap: R.gap }}>
      <Row gap={8} style={{ marginTop: 6, paddingHorizontal: 4 }}><Sticker name="bowl" size={30} /><T k="lead" style={{ flex: 1 }}>{left === 2 ? '2 things left for today' : left === 1 ? '1 thing left for today' : 'Everything is done for today'}</T></Row>
      <Item sticker="bowl" title={`${RULES.safeBeats} beats`} note={care.sick ? 'They make her well again' : `They keep ${cat.name} well today`} right={so(RULES.safeBeats)} onPress={read} label={`${RULES.safeBeats} beats keep ${cat.name} well today. ${n >= RULES.safeBeats ? 'Done' : `${n} so far`}`} />
      <Item sticker="sun" title={`${goal} beats`} note={care.missed ? 'They fill her belly and clear every missed day' : 'They fill her belly and add a day to your streak'} right={so(goal)} onPress={read} label={`${goal} beats fill her belly. ${n >= goal ? 'Done' : `${n} so far`}`} />
    </View>
  );
}

/** Days in a row, and how the last seven went. */
export function Streak() {
  const { care, log, reader } = useBilli(), days = Array.from({ length: 7 }, (_, i) => addDays(care.day, i - 6));
  return (
    <Card onPress={() => useNav.getState().go('profile')} label={`${care.streak} day streak. Longest ${care.bestStreak}. See your badges.`}>
      <Row gap={14}>
        <Sticker name={care.streak ? 'sun' : 'sunOff'} size={60} tilt={-5} />
        <View style={{ flex: 1 }}>
          <T k="lead" c="#5E4A1B"><T k="title" c="#5E4A1B">{care.streak}</T> day streak</T>
          <T k="small" c={SOFT}>Longest: {care.bestStreak} {care.bestStreak === 1 ? 'day' : 'days'}</T>
        </View>
        <Chevron />
      </Row>
      <Row gap={0} style={{ marginTop: 12, justifyContent: 'space-between' }}>
        {days.map((d) => {
          const full = (log[d]?.beats ?? 0) >= reader.goal, now = d === care.day;
          return <View key={d} style={{ alignItems: 'center', gap: 3 }}><T k="tiny" c={now ? C.ink : SOFT} style={{ fontFamily: now ? F.bold : F.ui }} maxFontSizeMultiplier={1.1}>{new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2)}</T><Sticker name={full ? 'sun' : 'sunOff'} size={33} edge={4} faint={!full && !now} /></View>;
        })}
      </Row>
    </Card>
  );
}

/** Her weather, and the things that help in it. All of them are free. */
export function WeatherCard({ after, night }: { after: (id: SceneId) => void; night: boolean }) {
  const s = useBilli(), { care, cat, owned, reader } = s, sky = skyOf(s), words = SKY_WORDS[sky.weather], name = cat.name;
  if (s.plan.kind === 'none') return null;
  const asked = s.seen.includes('sky') || reader.child || s.prefs.weather !== 'seasons';
  let line = words.feels(name), acts: [string, () => void][] = [];
  const coat = cat.wear.includes('raincoat'), warm = WARM.find((w) => cat.wear.includes(w));
  if (sky.weather === 'rain') {
    if (care.indoors) line = `${name} is inside, watching it run down the window.`;
    else {
      if (coat) line = 'Her raincoat is on. She’s looking for the deepest puddle.';
      else if (night) line = 'It’s raining, and she’s in for the night.';
      else { line = `${name} is out in it. Reading to her while it rains counts double for her hearts.`; if (owned.includes('raincoat')) acts.push(['Put her raincoat on', () => s.wear('raincoat')]); }
      if (!night) acts = [['Bring her in', () => { after('W7'); s.indoors(); }], ...acts];
    }
  } else if (sky.weather === 'summer') {
    if (cat.shade === care.day) line = 'She has the shade to herself.';
    else if (!night) acts = [['Put up a parasol', () => { if (!owned.includes('parasol')) s.take('parasol'); s.set({ cat: { ...cat, shade: care.day } }); }]];
  } else if (sky.weather === 'winter') {
    const have = WARM.find((w) => owned.includes(w));
    if (warm) line = `${name} is warm in her ${plain(ITEM_NAME[warm]).toLowerCase()}, and has far too much energy.`;
    else acts = have ? [[`Put her ${plain(ITEM_NAME[have]).toLowerCase()} on`, () => s.wear(have)]] : [['Find her something warm', () => useNav.getState().show({ id: 'shop' })]];
  }
  const wet = sky.weather !== 'rain' && !coat && !acts.length && nextRain(s);
  if (wet) {
    line = `${line} Rain comes ${wet}. In her raincoat she stays dry, even if you’re away.`;
    acts = [owned.includes('raincoat') ? ['Put her raincoat on', () => s.wear('raincoat')] : ['Find her a raincoat', () => useNav.getState().show({ id: 'shop' })]];
  }
  const local = async () => { s.seen_('sky'); const r = await askForWeather(); say(r === 'ok' ? 'Her weather follows yours now' : r === 'refused' ? 'No problem. She has her own seasons.' : 'I couldn’t reach the weather. She has her own seasons for now.'); };
  return (
    <Card pad={11}>
      <Row gap={12}>
        <View style={styles.blob}><Sticker name={SKY[sky.weather]} size={42} /></View>
        <View style={{ flex: 1 }}><T k="lead">{words.name}{sky.temp !== undefined ? `, ${Math.round(sky.temp)}°`.replace('-', '−') : ''}</T><T k="small" c={SOFT}>{line}</T></View>
      </Row>
      {acts.length > 0 && <Row gap={8} style={{ marginTop: 11 }}>{acts.map(([l, go]) => <Btn key={l} small kind="soft" label={l} onPress={go} style={{ flexGrow: 1 }} />)}</Row>}
      {!asked && (
        <View style={styles.ask}>
          <T k="small">Her weather can follow the weather where you are. billi uses a rough area, about 11 km wide, and doesn’t keep it.</T>
          <Row gap={8} style={{ marginTop: 10 }}><Btn small kind="plain" label="Use my area" onPress={local} style={{ flex: 1 }} /><Btn small kind="plain" label="Her own seasons" onPress={() => s.seen_('sky')} style={{ flex: 1 }} /></Row>
        </View>
      )}
    </Card>
  );
}

export function HeartSheet() {
  const s = useBilli(), sky = skyOf(s).weather, fed = s.care.beatsToday >= RULES.safeBeats;
  const list: [boolean, string][] = [
    [true, 'She lives with you'], [fed, sky === 'rain' ? 'You read to her today, and in the rain it counts double' : 'You read to her today'], [goalShare(s.care, s.reader.goal) >= 1, 'Her belly is full'],
    [s.cat.wear.length > 0, 'She’s wearing something'], [s.owned.includes('ball') || s.owned.includes('mouse'), 'She has a toy'], [sky === 'spring', 'It’s spring'],
  ];
  return (
    <View style={{ gap: 12 }}>
      <View style={{ alignItems: 'center', gap: 6 }}><Hearts n={heartsOf(s)} size={38} /><T k="title" center>What fills her hearts</T></View>
      {list.map(([on, l]) => <Row key={l} gap={12}><Sticker name={on ? 'heart' : 'heartOff'} size={30} faint={!on} /><T style={{ flex: 1 }} c={on ? C.ink : SOFT}>{l}</T></Row>)}
      <T k="small" center c={SOFT}>Hearts only show how she feels. They can’t be bought, spent or lost for good.</T>
    </View>
  );
}

const NEXT = RULES.growthMs;
/** She grows with the time they spend reading. */
export function Growing({ stage, ms }: { stage: number; ms: number }) {
  const { width, side } = useBox(), id = useBilli((s) => s.cat.id), name = useBilli((s) => s.cat.name), w = width - side * 2 - R.side * 2 - 28, h = 112;
  const art = useMemo<Art>(() => [0, 1, 2].map((i) => { const a = drawCat(id, { ...HOME, turn: 0, eye: i === stage ? 1 : 0, joy: 1 }, { stage: i }); return group(i > stage ? silhouette(a, '#EBDCBE') : a, `translate(${i * 250 - 250} 0)`, { o: i < stage ? 0.3 : 1 }); }), [id, stage]);
  const from = stage === 0 ? 0 : NEXT[0], to = NEXT[Math.min(stage, 1)], share = stage === 2 ? 1 : (ms - from) / (to - from);
  return (
    <Card>
      <T k="head">Growing up</T>
      <T k="small" c={SOFT}>{stage === 2 ? `${name} is fully grown, after ${minutes(ms)} of reading together.` : `Reading together makes her grow. She’s ${stage === 0 ? 'a young cat' : 'grown'} after ${minutes(to)}.`}</T>
      <Picture art={art} view={`-375 -${(750 * h) / w - 8} 750 ${(750 * h) / w}`} width={w} height={h} />
      <Row gap={0} style={{ marginBottom: 8 }}>{AGE.map((a, i) => <View key={a} style={{ flex: 1, alignItems: 'center' }}><View style={[styles.age, i === stage && { backgroundColor: C.amber[2] }]}><T k="tiny" c={i === stage ? C.ink : SOFT} style={{ fontFamily: i === stage ? F.bold : F.ui }} maxFontSizeMultiplier={1.15}>{a}</T></View></View>)}</Row>
      {stage < 2 && <View style={styles.groove}><Track share={share} text={`${minutes(ms)} of ${minutes(to)}`} label={`${minutes(ms)} of the ${minutes(to)} that make her a ${stage === 0 ? 'young' : 'grown'} cat`} /></View>}
    </Card>
  );
}

/** Someone who reads to her when the reader can't. Only for a cat without a companion. */
export function Sitter() {
  const { days, extra, on, used = 0 } = useBilli((s) => s.care.sitter), name = useBilli((s) => s.cat.name), none = useBilli((s) => s.plan.kind === 'none' || !!s.friend);
  if (none) return null;
  return (
    <Card pad={11}>
      <Row gap={12}>
        <View style={styles.blob}><Sticker name="sitter" size={42} /></View>
        <View style={{ flex: 1 }}><T k="lead">{days ? `${days} sitter ${days === 1 ? 'day' : 'days'} saved` : 'No sitter days saved'}</T><T k="small" c={SOFT}>{on ? `The sitter reads to ${name} on any day you can’t. Each one uses a saved day.` : 'Going away, or need a rest? Someone reads to her while you’re gone.'}</T></View>
        <Toggle label="Sitter" on={on} onPress={() => { if (!days) { say('Read past your goal to save a sitter day'); return; } useBilli.getState().sitter(!on); }} />
      </Row>
      <Row gap={7} style={{ marginTop: 11 }}>{Array.from({ length: RULES.sitterMax }, (_, i) => (
        <View key={i} style={[styles.pip, i < days && { backgroundColor: C.amber[1] }]}>
          {i === days && extra > 0 && <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${(extra / RULES.sitterBeats) * 100}%`, backgroundColor: C.amber[2] }} />}
          <Picture art={[paw(0, 0, 1, i < days ? '#8A5A08' : '#D8C69E')]} view="-14 -14 28 28" width={26} height={26} />
        </View>
      ))}</Row>
      <T k="small" c={SOFT} style={{ marginTop: 8 }}>{days >= RULES.sitterMax ? 'That’s as many as she can save.' : `${RULES.sitterBeats - extra} beats past your goal save the next one.`}{used ? ` ${used} used so far.` : ''}</T>
    </Card>
  );
}

type Show = (id: SceneId, o: PlayOptions) => void;
/** Plays a visit, if she is up to it: the front door, their first meeting, a game, and then a wash for the two of them. */
export function useVisit(show: Show, can: boolean) {
  const friend = useBilli((s) => s.friend), name = useBilli((s) => s.cat.name), set = useBilli((s) => s.set);
  return () => {
    if (!friend) { openSheet(<Pairing />, { sticker: 'friends' }); return; }
    if (!can) { say(`${name} isn’t up to visitors right now`); return; }
    const game: PlayOptions['next'] = { id: 'P3', hold: 0.6, next: { id: 'P4', hold: 0 } };
    show('P1', { hold: 0, next: friend.met ? game : { id: 'P2', hold: 0.8, next: game } });
    if (!friend.met) set({ friend: { ...friend, met: true } });
  };
}
export function Companion({ visit, show, can }: { visit: () => void; show: Show; can: boolean }) {
  const friend = useBilli((s) => s.friend), name = useBilli((s) => s.cat.name), child = useBilli((s) => s.reader.child), set = useBilli((s) => s.set);
  if (!friend) return <Item sticker="friends" title="Two readers, two cats" note={`Pair with someone you know, and each of you looks after the other’s cat.${child ? ' A parent approves it first.' : ''}`} onPress={() => openSheet(<Pairing />, { sticker: 'friends' })} />;
  return (
    <Card pad={11}>
      <Row gap={12}>
        <View style={styles.blob}><Face id={friend.cat} size={46} /></View>
        <View style={{ flex: 1 }}><T k="lead">{friend.name}</T><T k="small" c={SOFT}>A practice friend who lives on this phone. {!friend.met ? `${name} hasn’t met them yet.` : friend.reads ? `Their reader reads every day, so ${name} is safe on days you can’t.` : `Their reader has stopped, so ${name} only has you.`}</T></View>
      </Row>
      <Row gap={8} style={{ marginTop: 11 }}><Btn small kind="soft" label={friend.met ? 'Invite them over' : 'Let them meet'} onPress={visit} style={{ flex: 1 }} /><Btn small kind="plain" label="Say goodbye" onPress={() => { if (can) show('P5', { hold: 0 }); set({ friend: null }); }} style={{ flex: 1 }} /></Row>
    </Card>
  );
}

function Pairing() {
  const child = useBilli((s) => s.reader.child), id = useBilli((s) => s.cat.id);
  const rows: [Parameters<typeof Sticker>[0]['name'], string][] = [['bowl', 'While either of you reads five beats a day, both cats are safe.'], ['lock', 'You share a code with one person you know. There’s no chat, and nobody can find you.'], ['door', 'If the pair ends, both cats go home and your own rules apply from that day.'], ...(child ? [['child', 'In child mode, a parent has to say yes first.'] as [Parameters<typeof Sticker>[0]['name'], string]] : [])];
  return (
    <View style={{ gap: 13 }}>
      <T k="title" center>Reading with a companion</T>
      {rows.map(([n, l]) => <Row key={n} gap={13}><Sticker name={n} size={42} /><T style={{ flex: 1 }}>{l}</T></Row>)}
      <View style={styles.aside}><T k="small">Pairing two phones needs billi’s server, which isn’t connected in this version. A practice friend shows what it’s like: their reader never misses a day, so both cats are safe.</T></View>
      <Btn label="Meet a practice friend" onPress={() => forParent(() => { pair(id === 'C4' ? 'C1' : 'C4'); openSheet(<Met />, { rise: 62, top: <Face id={id === 'C4' ? 'C1' : 'C4'} size={124} /> }); }, 'Pairing connects two readers.')} />
    </View>
  );
}
/** Two readers look after both cats from today, so the sitter goes home. */
const pair = (cat: 'C1' | 'C4') => { const s = useBilli.getState(); s.set({ friend: { name: 'Toffee', cat, met: false, since: s.care.day, reads: true }, care: { ...s.care, sitter: { ...s.care.sitter, on: false } } }); };
function Met() {
  const name = useBilli((s) => s.cat.name);
  return <View style={{ gap: 8, alignItems: 'center', paddingTop: 10, paddingBottom: 8 }}><T k="title" center>This is Toffee</T><T center>They’re at your door. Choose “Let them meet” in the Cat tab when {name} is ready.</T></View>;
}
/** Her hearts, and a way to ask what fills them. */
export const Hearted = ({ n, name }: { n: number; name: string }) => <Tap accessibilityRole="button" accessibilityLabel={`${name} has ${n} of 5 hearts. See what fills them.`} onPress={() => openSheet(<HeartSheet />)} reach={{ bottom: 23, left: 12, right: 12 }}><Hearts n={n} size={19} /></Tap>;

const styles = StyleSheet.create({
  blob: { width: 52, height: 52, borderRadius: 17, backgroundColor: '#F6EAD0', alignItems: 'center', justifyContent: 'center' },
  ask: { marginTop: 12, paddingTop: 12, borderTopWidth: 1.5, borderTopColor: '#F0E6CF' },
  age: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: 10 },
  groove: { borderRadius: 14, backgroundColor: '#F3E6C8', padding: 1.5 },
  pip: { flex: 1, height: 34, borderRadius: 11, backgroundColor: '#F6EDD6', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  aside: { backgroundColor: '#F6E8C6', borderRadius: 16, padding: 14 },
});
