import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { minutes } from '../books/pace';
import { RULES, condition, daysBetween, goalShare, happiness, isShy, shelterDays, type Goal } from '../care/engine';
import { GENRE_NAME, traitsOf } from '../care/lore';
import { SKY_WORDS } from '../care/sky';
import { ZOOM } from '../care/stage';
import { catLabel } from '../cat/cats';
import { group, silhouette, type Art } from '../cat/draw';
import { HOME } from '../cat/pose';
import { PROP, drawProp } from '../cat/props';
import { drawCat, type Item } from '../cat/puppet';
import type { SceneId } from '../cat/scenes';
import { setArt, type Weather } from '../cat/sets';
import { buzz } from '../services/buzz';
import { hour, today as dayNow } from '../services/clock';
import { play } from '../services/sound';
import { askForWeather } from '../services/weather';
import { ITEM_NAME, SLOT, skyOf, useBilli } from '../state/store';
import { useNav } from '../state/nav';
import type { Data } from '../state/types';
import { C, F, WORLD } from '../theme';
import { useCast, useDirector, useLook } from '../ui/cast';
import { CatHead } from '../ui/CatHead';
import { useBox } from '../ui/frame';
import { forParent } from '../ui/gate';
import { Icon, type IconName } from '../ui/icons';
import { ItemPic } from '../ui/ItemPic';
import { Bar, Belly, Btn, Card, Hearts, Row, Section, T, Toggle } from '../ui/kit';
import { BAR, BarStrip } from '../ui/Pager';
import { closeSheet, openSheet, say } from '../ui/sheet';
import { Picture, Stage } from '../ui/Stage';
import { plain } from './Inventory';

const W = WORLD.cat, SOFT = '#6B655A';
export const AGE = ['Kitten', 'Young cat', 'Grown cat'];
const SKY_ICON: Record<Weather, IconName> = { clear: 'cloud', rain: 'rain', summer: 'sun', winter: 'snow', spring: 'leaf' };
const WARM: Item[] = ['scarf', 'jumper', 'bobble'];
/** Meals and quiet days are shown once, not every time the tab opens. */
const shown = { meal: '', missed: '' };

export const heartsOf = (s: Data) => { const { weather } = skyOf(s); return happiness(s.care, s.reader.goal, { dressed: s.cat.wear.length > 0, toy: s.owned.includes('ball') || s.owned.includes('mouse'), spring: weather === 'spring', raining: weather === 'rain' }); };

/** What she is doing when nobody asks anything of her. */
function baseScene(s: Data, night: boolean): SceneId | null {
  const { care, cat, reader, plan } = s, state = condition(care), { weather } = skyOf(s), out = !night && !care.indoors;
  if (care.place !== 'home') return 'S4';
  if (plan.kind === 'none') return 'N10';
  if (care.sick) return 'W10';
  if (state === 'weak') return 'S3';
  if (out && weather === 'rain') return cat.wear.includes('raincoat') ? 'W4' : 'W5';
  if (state === 'hungry') return 'S2';
  if (care.sitter.on && care.beatsToday < RULES.safeBeats) return 'S7';
  if (out && weather === 'summer') return cat.shade === care.day ? 'W13' : 'W6';
  if (out && weather === 'winter') return WARM.some((w) => cat.wear.includes(w)) ? 'W9' : 'W8';
  if (out && weather === 'spring') return 'W12';
  return goalShare(care, reader.goal) >= 1 ? 'S1' : null;
}

type Status = { title: string; line: string; act: string; to: 'read' | 'plans' };
function statusOf(s: Data): Status {
  const { care, cat, reader, plan } = s, n = care.beatsToday, goal = reader.goal, name = cat.name, read = { act: `Read to ${name}`, to: 'read' as const };
  const state = condition(care);
  if (plan.kind === 'none') return { title: `${name} is asleep`, line: 'She isn’t hungry and nothing can happen to her. A plan wakes her up.', act: 'See the plans', to: 'plans' };
  if (care.sick) return { title: `${name} caught a cold`, line: `She was left out in the rain. ${RULES.safeBeats - n} beats and she’s well again.`, ...read };
  if (state === 'weak') return { title: `${name} is weak`, line: `She hasn’t eaten for ${care.missed} days. Your whole goal today, ${goal} beats, makes up for all of them.`, ...read };
  if (state === 'hungry') return { title: `${name} is hungry`, line: `${RULES.safeBeats - n} beats will do for today. ${goal} clears ${care.missed === 1 ? 'the day she missed' : care.missed === 2 ? 'both missed days' : `all ${care.missed} missed days`}.`, ...read };
  if (isShy(care, care.day)) return { title: `${name} is a little shy`, line: 'She’s just home from the shelter. A few days of reading and she’ll come close again.', ...read };
  if (n >= goal) return { title: `${name} is full`, line: `${n} beats today. Anything more earns her a sitter day.`, ...read };
  if (n >= RULES.safeBeats) return { title: `${name} has eaten`, line: `${n} of ${goal} beats. ${goal - n} more and she’s full.`, ...read };
  return { title: `${name} is ready for a story`, line: n ? `${n} of ${goal} beats. ${RULES.safeBeats - n} more keep her well today.` : `${RULES.safeBeats} beats keep her well today. ${goal} fill her up.`, ...read };
}

export function CatTab({ active }: { active: boolean }) {
  const place = useBilli((s) => s.care.place);
  return place === 'home' ? <AtHome active={active} /> : <Away active={active} />;
}

function AtHome({ active }: { active: boolean }) {
  const { width, height, bottom, top, side } = useBox(), look = useLook(), cast = useCast({ night: look.night }), director = useDirector();
  const s = useBilli(), { care, cat, reader, owned } = s, name = cat.name, sky = skyOf(s), status = statusOf(s), hearts = heartsOf(s);
  const base = baseScene(s, look.night), ask = useRef<[SceneId, number] | null>(null);
  const stageH = Math.round(height * 0.47) + top * 0.4;

  // The scene underneath changes first. Whatever was asked for plays on top of it.
  useEffect(() => {
    director.setBase(base);
    if (ask.current) { const [id, hold] = ask.current; ask.current = null; director.play(id, { hold }); }
  }, [base, director]);
  useEffect(() => {
    if (!active) return;
    const h = hour(), day = dayNow(), meal = h >= 7 && h < 10 ? `${day}am` : h >= 18 && h < 21 ? `${day}pm` : '', outside = base?.[0] === 'W' && base !== 'W10';
    if (care.missed > 0 && care.beatsToday === 0 && shown.missed !== day && !outside && !care.sick) { shown.missed = day; director.play('D4', { hold: 0.4 }); return; }
    if (meal && meal !== shown.meal && care.beatsToday >= RULES.safeBeats && !outside) { shown.meal = meal; director.play('S6', { hold: 1.6 }); return; }
    if (!outside && base !== 'N10' && base !== 'S3') director.play('T5');
  }, [active]);

  /** Plays now when the base stays, or right after it changes. */
  const show = (id: SceneId, hold = 1.2, later = false) => { if (later) ask.current = [id, hold]; else director.play(id, { hold, asked: true }); };
  const inside = !base || base[0] === 'S' || base[0] === 'N' || base === 'W10';
  const dress = (i: Item) => {
    const on = cat.wear.includes(i);
    s.wear(i); buzz('tap'); play('cloth');
    if (!on && inside && base !== 'S3' && base !== 'N10') show(i === 'scarf' ? 'W1' : i === 'hat' ? 'W3' : 'W2');
    say(on ? `${plain(ITEM_NAME[i])} put away` : `${name} is wearing ${ITEM_NAME[i]}`);
  };
  const api = useRef({ dress, show });
  api.current = { dress, show };
  const canPlay = inside && !care.sick && base !== 'S3' && base !== 'N10';
  const met = daysBetween(cat.met, care.day) + 1;

  return (
    <View style={{ flex: 1, backgroundColor: W.field }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: BAR + bottom + 30 }}>
        <View>
          <Stage director={director} set="ROOM" look={look} cast={cast} width={width} height={stageH} floor={70} zoom={ZOOM[cast.stage] * 0.98} clear={top + 6} active={active} follow />
          <Pressable accessibilityRole="button" accessibilityLabel={`Pet ${name}`} style={{ position: 'absolute', left: width * 0.2, right: width * 0.2, bottom: 40, height: stageH * 0.6 }} delayLongPress={380}
            onPress={() => { buzz('tap'); play(inside ? 'meow' : 'chirp'); if (canPlay) show('X3', 2.4); }} onLongPress={() => { play('purr'); buzz('purr'); }} />
        </View>
        <View style={[styles.panel, { paddingHorizontal: 18 + side }]}>
          <Row style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <T k="title" numberOfLines={1}>{name}</T>
              <T c={W.soft}>{AGE[cast.stage]}, {met === 1 ? 'first day with you' : `${met} days with you`}</T>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={`${hearts} of 5 hearts. See what fills them.`} onPress={() => openSheet(<HeartSheet />)} hitSlop={8} style={{ paddingTop: 7 }}><Hearts n={hearts} size={23} /></Pressable>
          </Row>

          <Card edge={W.edge} style={{ marginTop: 14 }}>
            <Row gap={14}>
              <Belly size={64} share={goalShare(care, reader.goal)}><T k="head" maxFontSizeMultiplier={1}>{care.beatsToday}</T></Belly>
              <View style={{ flex: 1 }}><T k="head">{status.title}</T><T k="small" c={SOFT}>{status.line}</T></View>
            </Row>
            <Btn label={status.act} onPress={() => (status.to === 'plans' ? useNav.getState().show({ id: 'plans' }) : useNav.getState().go('reading'))} style={{ marginTop: 14 }} />
            {care.streak > 0 && <Row gap={8} style={{ marginTop: 12 }}><Icon name="spark" size={19} color="#9A5B0A" full={C.amber[1]} /><T k="small" style={{ flex: 1 }}>{care.streak === 1 ? 'One day with a full belly' : `${care.streak} days in a row with a full belly`}</T>{care.bestStreak > care.streak && <T k="small" c={SOFT}>Longest {care.bestStreak}</T>}</Row>}
          </Card>

          <Row gap={10} style={{ marginTop: 12 }}>
            <Btn icon="hanger" kind="soft" label="Dress her" onPress={() => openSheet(<Wardrobe put={(i) => api.current.dress(i)} />, W.chip, true)} style={{ flex: 1 }} />
            <Btn icon="spark" kind="soft" label="Play" disabled={!canPlay} onPress={() => openSheet(<Toys go={(id, hold) => api.current.show(id, hold)} />, W.chip, true)} style={{ flex: 1 }} />
          </Row>
          {!canPlay && <T k="small" c={W.soft} style={{ marginTop: 6 }}>{base === 'N10' ? 'She can play again when she’s awake.' : care.sick || base === 'S3' ? 'She’d rather rest than play today.' : 'She’s outside right now. Bring her in to play.'}</T>}

          <WeatherCard after={(id) => { ask.current = [id, 1.4]; }} night={look.night} />

        </View>

        <View style={{ paddingHorizontal: 18 + side }}>
          <Growing stage={cast.stage} ms={care.totalMs} />
          <Character />
          <Sitter />
          <Companion show={(id, hold) => (canPlay ? show(id, hold) : say(`${name} isn’t up to visitors right now`))} />
        </View>
      </ScrollView>
      <BarStrip color={W.bar} edge={W.edge} />
    </View>
  );
}

function Tile({ label, on, off, onPress, children }: { label: string; on?: boolean; off?: boolean; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} aria-selected={!!on} aria-disabled={!!off} disabled={off} onPress={onPress} style={({ pressed }) => ({ width: 79, opacity: off ? 0.45 : 1, transform: [{ scale: pressed ? 0.95 : 1 }] })}>
      <View style={[styles.tile, on && { backgroundColor: C.amber[2], borderColor: C.orange }]}>{children}</View>
      <T k="tiny" center numberOfLines={1} style={{ marginTop: 5 }}>{label}</T>
    </Pressable>
  );
}

/** What she owns, under her, so she can be seen putting it on. */
function Wardrobe({ put }: { put: (i: Item) => void }) {
  const owned = useBilli((s) => s.owned), wear = useBilli((s) => s.cat.wear), name = useBilli((s) => s.cat.name), clothes = owned.filter((i): i is Item => i in SLOT);
  return (
    <View style={{ gap: 12 }}>
      <T k="head">{clothes.length ? `Dress ${name}` : 'Nothing to wear yet'}</T>
      {clothes.length ? <View style={styles.grid}>{clothes.map((i) => <Tile key={i} label={plain(ITEM_NAME[i])} on={wear.includes(i)} onPress={() => put(i)}><ItemPic item={i} size={64} /></Tile>)}</View> : <T>Everything in the Shop is free: a raincoat, a scarf, hats and a ribbon.</T>}
      <Btn kind={clothes.length ? 'plain' : 'main'} small={clothes.length > 0} icon="shop" label={clothes.length ? 'More in the Shop' : 'Go to the Shop'} onPress={() => { closeSheet(); useNav.getState().show({ id: 'shop' }); }} />
    </View>
  );
}
function Toys({ go }: { go: (id: SceneId, hold?: number) => void }) {
  const owned = useBilli((s) => s.owned), name = useBilli((s) => s.cat.name), toys = (['ball', 'mouse'] as const).filter((t) => owned.includes(t));
  return (
    <View style={{ gap: 12 }}>
      <T k="head">Play with {name}</T>
      <View style={styles.grid}>
        {toys.map((t) => <Tile key={t} label={plain(ITEM_NAME[t])} onPress={() => go(t === 'ball' ? 'X1' : 'X2')}><ItemPic item={t} size={66} /></Tile>)}
        <Tile label="A nap" onPress={() => go('X3', 5)}><ItemPic item="cushion" size={66} /></Tile>
      </View>
      {toys.length < 2 && <Btn small kind="plain" icon="shop" label="Find toys in the Shop" onPress={() => { closeSheet(); useNav.getState().show({ id: 'shop' }); }} />}
    </View>
  );
}

function WeatherCard({ after, night }: { after: (id: SceneId) => void; night: boolean }) {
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
    else if (!night) acts = [['Put up a parasol', () => { if (!owned.includes('parasol')) s.take('parasol'); s.set({ cat: { ...cat, shade: care.day } }); play('cloth'); }]];
  } else if (sky.weather === 'winter') {
    const have = WARM.find((w) => owned.includes(w));
    if (warm) line = `${name} is warm in her ${plain(ITEM_NAME[warm]).toLowerCase()}, and has far too much energy.`;
    else acts = have ? [[`Put her ${plain(ITEM_NAME[have]).toLowerCase()} on`, () => s.wear(have)]] : [['Find her something warm', () => useNav.getState().show({ id: 'shop' })]];
  }
  const local = async () => { s.seen_('sky'); const r = await askForWeather(); say(r === 'ok' ? 'Her weather follows yours now' : r === 'refused' ? 'No problem. She has her own seasons.' : 'I couldn’t reach the weather. She has her own seasons for now.'); };
  return (
    <Card edge={W.edge} style={{ marginTop: 12 }}>
      <Row gap={14}>
        <View style={styles.sky}><Icon name={SKY_ICON[sky.weather]} size={28} /></View>
        <View style={{ flex: 1 }}><T k="lead">{words.name}{sky.temp !== undefined ? `, ${Math.round(sky.temp)}°`.replace('-', '−') : ''}</T><T k="small" c={SOFT}>{line}</T></View>
      </Row>
      {acts.length > 0 && <Row gap={8} style={{ marginTop: 12 }}>{acts.map(([l, go]) => <Btn key={l} small kind="soft" label={l} onPress={() => { buzz('tap'); go(); }} style={{ flex: 1 }} />)}</Row>}
      {!asked && (
        <View style={styles.ask}>
          <T k="small">Her weather can follow the weather where you are. billi uses a rough area, about 11 km wide, and doesn’t keep it.</T>
          <Row gap={8} style={{ marginTop: 10 }}><Btn small kind="plain" label="Use my area" onPress={local} style={{ flex: 1 }} /><Btn small kind="plain" label="Her own seasons" onPress={() => s.seen_('sky')} style={{ flex: 1 }} /></Row>
        </View>
      )}
    </Card>
  );
}

function HeartSheet() {
  const s = useBilli(), sky = skyOf(s).weather, fed = s.care.beatsToday >= RULES.safeBeats;
  const list: [boolean, string][] = [
    [true, 'She lives with you'], [fed, sky === 'rain' ? 'You read to her today, and in the rain it counts double' : 'You read to her today'], [goalShare(s.care, s.reader.goal) >= 1, 'Her belly is full'],
    [s.cat.wear.length > 0, 'She’s wearing something'], [s.owned.includes('ball') || s.owned.includes('mouse'), 'She has a toy'], [sky === 'spring', 'It’s spring'],
  ];
  return (
    <View style={{ gap: 12 }}>
      <Hearts n={heartsOf(s)} size={34} />
      <T k="head">What fills her hearts</T>
      {list.map(([on, l]) => <Row key={l} gap={12} style={{ alignItems: 'flex-start' }}><Icon name="heart" size={21} color={on ? '#C8402C' : '#CDBE9C'} full={on ? '#E2573C' : undefined} /><T style={{ flex: 1 }} c={on ? C.ink : SOFT}>{l}</T></Row>)}
      <T k="small" c={SOFT}>Hearts only show how she feels. They can’t be bought, spent or lost for good.</T>
    </View>
  );
}

const NEXT = RULES.growthMs;
function Growing({ stage, ms }: { stage: number; ms: number }) {
  const { width, side } = useBox(), id = useBilli((s) => s.cat.id), name = useBilli((s) => s.cat.name), w = width - side * 2 - 36 - 32, h = 116;
  const art = useMemo<Art>(() => [0, 1, 2].map((i) => { const a = drawCat(id, { ...HOME, turn: 0, eye: i === stage ? 1 : 0, joy: 1 }, { stage: i }); return group(i > stage ? silhouette(a, '#EADFC4') : a, `translate(${i * 250 - 250} 0)`, { o: i < stage ? 0.3 : 1 }); }), [id, stage]);
  const share = stage === 0 ? (ms / NEXT[0]) * 0.5 : stage === 1 ? 0.5 + ((ms - NEXT[0]) / (NEXT[1] - NEXT[0])) * 0.5 : 1;
  return (
    <>
      <Section title="Growing up" c={W.text} />
      <Card edge={W.edge}>
        <Picture art={art} view={`-375 -${(750 * h) / w - 8} 750 ${(750 * h) / w}`} width={w} height={h} />
        <View style={{ marginHorizontal: w / 6 }}><Bar share={share} /></View>
        <Row gap={0} style={{ marginTop: 6 }}>{AGE.map((a, i) => <T key={a} k="tiny" center c={i === stage ? C.ink : SOFT} style={{ flex: 1 }}>{a}</T>)}</Row>
        <T k="small" style={{ marginTop: 10 }}>{stage === 2 ? `${name} is fully grown, after ${minutes(ms)} of reading together.` : `${ms < 60_000 ? 'Reading together is what makes her grow.' : `${minutes(ms)} of reading together so far.`} ${stage === 0 ? `She’s a young cat after ${minutes(NEXT[0])}.` : `She’s grown after ${minutes(NEXT[1])}.`}`}</T>
      </Card>
    </>
  );
}

function Character() {
  const taste = useBilli((s) => s.cat.taste), id = useBilli((s) => s.cat.id), name = useBilli((s) => s.cat.name), traits = traitsOf(taste);
  return (
    <>
      <Section title="Who she’s becoming" c={W.text} />
      <Card edge={W.edge}>
        {traits.map((t) => (
          <View key={t.genre} style={{ marginBottom: 12 }}><T k="head">{t.word}</T><T>{name} {t.line}.</T><T k="small" c={SOFT}>From {t.beats} beats of {GENRE_NAME[t.genre].toLowerCase()}</T></View>
        ))}
        <T k="small" c={traits.length ? SOFT : C.ink}>{traits.length > 1 ? 'The two kinds of book you read most shape her most.' : traits.length ? 'Ten beats of another kind of book give her a second side.' : `What you read shapes her. After ten beats of any kind of book, ${name} starts to take after it.`}</T>
        <T k="small" c={SOFT} style={{ marginTop: 8 }}>{catLabel(id)}. Her brass tag has no name on it, only a number.</T>
      </Card>
    </>
  );
}

function Sitter() {
  const { days, extra, on } = useBilli((s) => s.care.sitter), name = useBilli((s) => s.cat.name), none = useBilli((s) => s.plan.kind === 'none');
  if (none) return null;
  return (
    <>
      <Section title="Sitter" c={W.text} />
      <Card edge={W.edge}>
        <Row gap={12}>
          <View style={{ flex: 1 }}><T k="lead">{days ? `${days} sitter ${days === 1 ? 'day' : 'days'} saved` : 'No sitter days saved'}</T><T k="small" c={SOFT}>{on ? `The sitter reads to ${name} on any day you can’t. Each one uses a saved day.` : 'Going away, or need a rest? Someone reads to her while you’re gone.'}</T></View>
          <Toggle label="Sitter" on={on} onPress={() => { if (!days) { say('Read past your goal to save a sitter day'); return; } useBilli.getState().sitter(!on); buzz('tap'); }} />
        </Row>
        <Row gap={6} style={{ marginTop: 12 }}>{Array.from({ length: RULES.sitterMax }, (_, i) => <View key={i} style={[styles.pip, i < days && { backgroundColor: C.mustard }]}>{i === days && extra > 0 && <View style={{ width: `${(extra / RULES.sitterBeats) * 100}%`, height: 12, backgroundColor: C.amber[1] }} />}</View>)}</Row>
        <T k="small" c={SOFT} style={{ marginTop: 8 }}>{days >= RULES.sitterMax ? 'That’s as many as she can save.' : `${RULES.sitterBeats - extra} beats past your goal save the next one.`}</T>
      </Card>
    </>
  );
}

function Companion({ show }: { show: (id: SceneId, hold: number) => void }) {
  const friend = useBilli((s) => s.friend), name = useBilli((s) => s.cat.name), child = useBilli((s) => s.reader.child), set = useBilli((s) => s.set), [turn, setTurn] = useState(0);
  const visit = () => { if (!friend) return; if (!friend.met) { set({ friend: { ...friend, met: true } }); show('P2', 1.5); } else { show(turn % 2 ? 'P4' : 'P3', 2.2); setTurn(turn + 1); } };
  return (
    <>
      <Section title="Companion" c={W.text} />
      <Card edge={W.edge}>
        {friend ? (
          <>
            <Row gap={14}><CatHead id={friend.cat} size={58} bg={C.amber[2]} /><View style={{ flex: 1 }}><T k="lead">{friend.name}</T><T k="small" c={SOFT}>A practice friend who lives on this phone. {friend.met ? `${name} saves a place for them.` : `${name} hasn’t met them yet.`}</T></View></Row>
            <Row gap={8} style={{ marginTop: 12 }}><Btn small kind="soft" label={friend.met ? 'Invite them over' : 'Let them meet'} onPress={visit} style={{ flex: 1 }} /><Btn small kind="plain" label="Say goodbye" onPress={() => { show('P5', 1.5); set({ friend: null }); }} style={{ flex: 1 }} /></Row>
          </>
        ) : (
          <>
            <T k="lead">Two readers, two cats</T>
            <T k="small" c={SOFT} style={{ marginTop: 2 }}>Pair with someone you know, and each of you looks after the other’s cat. While one of you reads five beats a day, both cats are safe.{child ? ' A parent approves it first.' : ''}</T>
            <Btn small kind="soft" label="How pairing works" onPress={() => openSheet(<Pairing />)} style={{ marginTop: 12, alignSelf: 'flex-start' }} />
          </>
        )}
      </Card>
    </>
  );
}

function Pairing() {
  const child = useBilli((s) => s.reader.child), id = useBilli((s) => s.cat.id);
  return (
    <View style={{ gap: 12 }}>
      <T k="head">Reading with a companion</T>
      <T>You share a code with one person you know. There’s no chat and nobody can find you. If the pair ends, both cats go home and your own rules apply from that day.</T>
      {child && <T>In child mode, a parent has to say yes first.</T>}
      <View style={{ backgroundColor: '#F6E8C6', borderRadius: 16, padding: 14 }}><T k="small">Pairing two phones needs billi’s server, which isn’t connected in this version. A practice friend shows what it looks like, and changes nothing about how she’s cared for.</T></View>
      <Btn label="Meet a practice friend" onPress={() => forParent(() => { useBilli.getState().set({ friend: { name: 'Toffee', cat: id === 'C4' ? 'C1' : 'C4', met: false } }); openSheet(<Met />); }, 'Pairing connects two readers.')} />
    </View>
  );
}
function Met() {
  const name = useBilli((s) => s.cat.name), id = useBilli((s) => s.friend?.cat ?? 'C4');
  return <View style={{ gap: 10, alignItems: 'center', paddingBottom: 8 }}><CatHead id={id} size={120} bg={C.amber[2]} /><T k="head">This is Toffee</T><T center>They’re at your door. Choose “Let them meet” in the Cat tab when {name} is ready.</T></View>;
}

/** Her place is kept. The room has to miss her for us. */
function Away({ active }: { active: boolean }) {
  const { width, height, top, bottom, side } = useBox(), cast = useCast(), director = useDirector(false), s = useBilli(), { care, reader, cat } = s, days = shelterDays(care, care.day), gone = care.place === 'gone';
  useEffect(() => { director.setBase(gone ? null : 'S4'); }, [director, gone]);
  const stageH = Math.round(height * 0.54), left = Math.max(0, RULES.childGoalDays - care.childGoalDays), look = useLook();
  const room = useMemo<Art>(() => [...setArt('ROOM', look).back, drawProp('cushion', { ...PROP, x: 14, s: 1.4, v: 0 }, { t: 0, cat: cat.id })], [look, cat.id]);
  const unit = Math.max(560 / width, 290 / (stageH - 70)), wide = width * unit;
  return (
    <View style={{ flex: 1, backgroundColor: gone ? W.field : '#B3BDBF' }}>
      {gone ? <View pointerEvents="none"><Picture art={room} view={`${-wide / 2} ${-(stageH - 70) * unit} ${wide} ${stageH * unit}`} width={width} height={stageH} /></View> : <Stage director={director} set="SHELTER" look={{ weather: 'clear', night: false }} cast={cast} width={width} height={stageH} floor={90} clear={top + 6} active={active} follow />}
      <ScrollView style={[styles.panel, { flex: 1, backgroundColor: gone ? W.field : '#B3BDBF' }]} contentContainerStyle={{ paddingHorizontal: 18 + side, paddingBottom: BAR + bottom + 20, gap: 14 }} showsVerticalScrollIndicator={false}>
        <T k="title">{gone ? 'It’s quiet here' : `${cat.name} is at the shelter`}</T>
        {gone ? <T>{cat.name}’s page is in Memory, with everything you read together. When you’re ready, five cats in the Shop would like to hear a story.</T>
          : reader.child ? <T>She’s safe, warm and fed. Fill her belly on {left} more {left === 1 ? 'day' : 'days'} and she comes home.</T>
            : <T>She’s safe, warm and fed. This is day {days}. Her cushion and your place in the book are waiting.</T>}
        {!gone && reader.child && <Row gap={14}>{Array.from({ length: RULES.childGoalDays }, (_, i) => <Belly key={i} size={58} share={i < care.childGoalDays ? 1 : i === care.childGoalDays ? care.beatsToday / reader.goal : 0}><T k="lead">{i + 1}</T></Belly>)}</Row>}
        {gone ? <><Btn label="Open the Shop" onPress={() => useNav.getState().show({ id: 'shop', to: 'adopt' })} /><Btn kind="plain" label={`Open ${cat.name}’s page`} onPress={() => useNav.getState().go('memory', 'past')} /></>
          : reader.child ? <Btn label={`Read for ${cat.name}`} onPress={() => useNav.getState().go('reading')} />
            : <><Btn icon="shop" label={`Bring ${cat.name} home`} onPress={() => useNav.getState().show({ id: 'shop', to: 'shelter' })} /><Btn kind="plain" label="Read while she’s away" onPress={() => useNav.getState().go('reading')} /></>}
      </ScrollView>
      <BarStrip color={gone ? W.bar : '#C9D1D2'} edge={gone ? W.edge : '#9AA6A9'} />
    </View>
  );
}
export type { Goal };

const styles = StyleSheet.create({
  panel: { marginTop: -28, paddingTop: 20, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: W.field },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, rowGap: 12 },
  tile: { width: 79, height: 79, borderRadius: 20, backgroundColor: '#FBF0D9', borderWidth: 3, borderColor: '#FBF0D9', alignItems: 'center', justifyContent: 'center' },
  sky: { width: 54, height: 54, borderRadius: 27, backgroundColor: W.chip, alignItems: 'center', justifyContent: 'center' },
  ask: { marginTop: 14, paddingTop: 12, borderTopWidth: 1.5, borderTopColor: '#F0E6CF' },
  pip: { flex: 1, height: 12, borderRadius: 6, backgroundColor: '#EFE2C2', overflow: 'hidden' },
});
