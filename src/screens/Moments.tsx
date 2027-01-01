import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type Svg from 'react-native-svg';
import { findBook } from '../books/library';
import { minutes } from '../books/pace';
import { RULES, condition, daysBetween } from '../care/engine';
import { MEMORIES, type GiftId } from '../care/lore';
import { ZOOM } from '../care/stage';
import { CATS, catLabel } from '../cat/cats';
import { SCENES, type SceneId } from '../cat/scenes';
import type { SetLook } from '../cat/sets';
import { buzz } from '../services/buzz';
import { play } from '../services/sound';
import { giftName, useBilli } from '../state/store';
import { useNav } from '../state/nav';
import type { Data, Moment } from '../state/types';
import { C, WORLD } from '../theme';
import { useCast, useDirector, useStill } from '../ui/cast';
import { CatHead } from '../ui/CatHead';
import { useBox } from '../ui/frame';
import { Icon } from '../ui/icons';
import { ItemPic } from '../ui/ItemPic';
import { Btn, IconBtn, Row, T } from '../ui/kit';
import { BadgePoster, sharePoster } from '../ui/Poster';
import { closeSheet } from '../ui/sheet';
import { Stage } from '../ui/Stage';
import { Medal, badgeWords } from './profile/Badges';

type Act = [label: string, then?: () => void];
type Page = {
  scene: SceneId; title: string; lines: string[]; main: Act; other?: Act;
  look?: Partial<SetLook>; field?: string; ink?: string; read?: boolean; extra?: ReactNode; gift?: GiftId; label?: string;
};

/** Milliseconds before it opens by itself. Null means she only offers, and the reader chooses when. */
function opensAfter(m: Moment, tab: number): number | null {
  if (m.kind === 'finished') return 1500;
  if (['shelter', 'gone', 'back', 'ask', 'trialEnded', 'adopted'].includes(m.kind)) return 350;
  // Homecoming never interrupts a beat.
  if (m.kind === 'home' && tab !== 0) return 350;
  return tab === 2 ? 700 : null;
}
/** Things change while a moment waits. What is no longer true isn't shown. */
function isOld(m: Moment, s: Data) {
  const { care } = s;
  if (m.kind === 'ask') return care.place !== 'home' || care.missed < RULES.askOn || care.beatsToday >= s.reader.goal;
  if (m.kind === 'shelter') return care.place !== 'shelter';
  if (m.kind === 'home' || m.kind === 'back') return care.place !== 'home';
  if (m.kind === 'gone') return care.place !== 'gone';
  return m.kind === 'trialEnded' && s.plan.kind !== 'none';
}

const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

function pageOf(m: Moment, s: Data, more: boolean): Page {
  const { care, cat, reader } = s, name = cat.name, { go, show } = useNav.getState(), grey = { field: '#B3BDBF' };
  switch (m.kind) {
    case 'streak': {
      const toy = m.gift === 'mouse' ? ' She’d like to play with it too.' : '';
      return { scene: 'D3', gift: m.gift, title: `${name} brought you ${giftName(m.gift)}`, lines: [m.days === 1 ? 'You filled her belly today, and this is what she thinks that’s worth.' : `You’ve filled her belly ${m.days} days in a row. She keeps count.`, `It’s in your Inventory, with her other gifts.${toy}`], main: ['Thank her'] };
    }
    case 'badge': return { scene: 'E5', label: String(m.days), title: `${m.days} days in a row`, lines: [`A full belly every day, for ${m.days === 7 ? 'a whole week' : m.days === 365 ? 'a whole year' : `${m.days} days`}. She polished this one herself.`], main: ['Keep it'] };
    case 'grew': return m.stage === 1
      ? { scene: 'E4', title: `${name} is a young cat now`, lines: ['You’ve spent an hour reading together, and the mark on the door has moved up.'], main: ['Well done, both of you'] }
      : { scene: 'E4', title: `${name} is all grown up`, lines: ['Five hours of reading together did this. She has checked the mark on the door twice.'], main: ['Look at you'] };
    case 'finished': {
      const b = findBook(m.book, s.uploads), p = s.books[m.book];
      return {
        scene: 'E1', title: m.first ? 'Your first book together' : 'The last page', lines: [`You and ${name} finished ${b?.title ?? 'this book'}.`], main: [more ? 'Go on' : 'Choose what’s next', more ? undefined : () => go('inventory')],
        extra: p && <Row gap={0} style={{ marginTop: 4 }}>{[[String(p.beats), 'beats'], [minutes(p.ms), 'together'], [String(p.swipes), p.swipes === 1 ? 'swipe' : 'swipes']].map(([n, l]) => <View key={l} style={{ flex: 1, alignItems: 'center' }}><T k="head">{n}</T><T k="small" c={WORLD.cat.soft}>{l}</T></View>)}</Row>,
      };
    }
    case 'memory': {
      const { title, text } = MEMORIES[m.n];
      return { scene: 'E2', title, lines: [text], read: true, field: '#EFD9AE', ink: '#4A3219', main: ['Keep it safe'] };
    }
    case 'back': {
      const hungry = condition(care) !== 'thriving';
      return { scene: 'N3', title: `${name} heard the door`, lines: [`It’s been ${many(m.days, 'day')}. Your page is where you left it.`, ...(hungry ? [`She hasn’t eaten for ${many(care.missed, 'day')}. ${RULES.safeBeats} beats will do for today, and your whole goal makes up for the rest.`] : [])], main: [`Read to ${name}`, () => go('reading')], other: ['Look around first'] };
    }
    case 'healed': return { scene: 'W11', look: { weather: 'rain' }, title: `${name} is well again`, lines: ['Five beats in, the shivering stopped. You did that.'], main: ['Good'] };
    case 'shelter': return reader.child
      ? { scene: 'K1', title: `${name} is resting at the shelter`, lines: [`She’s warm, fed and safe. Fill her belly on ${RULES.childGoalDays} days and she comes home. There’s nothing to pay.`], main: [`Read for ${name}`, () => go('reading')], other: ['Later'] }
      : { scene: 'S4', ...grey, title: `${name} is at the shelter`, lines: ['She’s warm, fed and safe, and your place in the book is kept.', `Bringing her home costs $0.29 today, and about 20 cents more for each day she stays, up to $5.99. She can stay for ${RULES.shelterDaysMax} days. After that, she’s gone for good.`], main: [`Bring ${name} home`, () => show({ id: 'shop', to: 'shelter' })], other: ['Not now'] };
    case 'home': return reader.child
      ? { scene: 'K2', title: `${name} is home`, lines: ['You filled her belly three times to get her back. She ran the last part.'], main: ['Welcome home'] }
      : { scene: 'S5', title: `${name} is home`, lines: ['She may sit a little further away for a few days. Reading brings her closer.'], main: ['Welcome home'] };
    case 'gone': {
      const last = s.past[s.past.length - 1], days = last ? daysBetween(last.from, last.to) : 0;
      return { scene: 'S8', field: '#54636A', ink: C.white, title: `Goodbye, ${name}`, lines: [`She stayed with you for ${many(days, 'day')}. Everything you read together is kept on her page.`], main: [`Open ${name}’s page`, () => go('memory', 'past')], other: ['Not now'] };
    }
    case 'ask': return reader.child
      ? { scene: 'S3', title: `${name} is very tired`, lines: ['Tomorrow she’ll rest at the shelter until you’re back. Your whole goal today makes up for every day she missed.'], main: [`Read to ${name}`, () => go('reading')], other: ['Later'] }
      : { scene: 'S3', title: `${name} is very weak`, lines: [`Your whole goal today, ${reader.goal} beats, makes up for all ${care.missed} days.`, 'If nobody reads, she goes to the shelter tomorrow, where a daily fee applies. You can also send her now.'], main: [`Read to ${name}`, () => go('reading')], other: ['Send her now', () => useBilli.getState().sendAway()] };
    case 'adopted': return { scene: 'E3', title: `This is ${name}`, lines: [`${catLabel(cat.id)}. ${CATS[cat.id].temper}`], main: [`Read to ${name}`, () => go('reading')] };
    case 'trialEnded': return { scene: 'N10', look: { night: true }, field: '#8C7350', ink: C.white, title: `${name} is asleep`, lines: ['Your free days are over. She isn’t hungry, and nothing can happen to her while she sleeps.', 'You can keep reading the shared shelf. A plan wakes her up.'], main: ['See the plans', () => show({ id: 'plans' })], other: ['Not now'] };
  }
}

/** What she wants to show the reader. Big news opens by itself; the rest waits behind a small card. */
export function Moments() {
  const queue = useBilli((s) => s.moments), m = queue[0], open = useNav((s) => s.moment), tab = useNav((s) => s.tab), over = useNav((s) => !!s.over), guide = useNav((s) => s.guide);
  const old = useBilli((s) => (s.moments[0] ? isOld(s.moments[0], s) : false)), fade = useRef(new Animated.Value(0)).current;
  const [held, setHeld] = useState<{ m: Moment; n: number } | null>(null), [passed, setPassed] = useState<Moment | null>(null), count = useRef(0);

  useEffect(() => { if (old) useBilli.getState().moved(); }, [old, m]);
  useEffect(() => {
    if (!m || old || open || guide) return;
    const wait = over && !['home', 'adopted', 'shelter'].includes(m.kind) ? null : opensAfter(m, tab);
    if (wait === null) return;
    const t = setTimeout(() => { closeSheet(); useNav.setState({ moment: true }); }, wait);
    return () => clearTimeout(t);
  }, [m, old, open, guide, tab, over]);
  useEffect(() => {
    if (open && m && !old) { setHeld((h) => (h?.m === m ? h : { m, n: ++count.current })); Animated.timing(fade, { toValue: 1, duration: 260, useNativeDriver: true }).start(); }
    else if (open && !m) { useNav.setState({ moment: false }); Animated.timing(fade, { toValue: 0, duration: 200, useNativeDriver: true }).start(({ finished }) => { if (finished) setHeld(null); }); }
  }, [open, m, old, fade]);

  return (
    <>
      {m && !old && !open && !held && !guide && passed !== m && opensAfter(m, tab) === null && <Offer key={m.kind} m={m} gone={() => setPassed(m)} />}
      {held && <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]} accessibilityViewIsModal pointerEvents={open ? 'auto' : 'none'}><Shown key={held.n} m={held.m} more={queue.length > 1} /></Animated.View>}
    </>
  );
}

const close = (then?: () => void) => { useBilli.getState().moved(); then?.(); };

function Shown({ m, more }: { m: Moment; more: boolean }) {
  // Read once: her page stays as it was, even while buttons change things underneath.
  const [page] = useState(() => pageOf(m, useBilli.getState(), more));
  const { width, height, top, bottom, side } = useBox(), cast = useCast({ night: page.look?.night, label: page.label, gift: page.gift }), director = useDirector(false), still = useStill();
  const words = useRef(new Animated.Value(still ? 1 : 0)).current, art = useRef<Svg>(null), name = useBilli((s) => s.cat.name);
  const scene = SCENES[page.scene], field = page.field ?? WORLD.cat.field, ink = page.ink ?? C.ink, high = Math.round(height * (page.read ? 0.52 : 0.58));
  useEffect(() => {
    director.play(page.scene);
    Animated.timing(words, { toValue: 1, duration: 420, delay: page.read ? 1500 : 320, useNativeDriver: true }).start();
  }, [director, page, words]);
  const zoom = page.scene === 'S8' ? 0.92 : page.scene === 'E5' ? ZOOM[cast.stage] * 0.94 : ZOOM[cast.stage];
  return (
    <View style={{ flex: 1, backgroundColor: field }}>
      <Stage director={director} set={scene.set} look={{ weather: 'clear', night: false, ...page.look }} cast={cast} width={width} height={high} floor={page.scene === 'S4' ? 96 : 74} zoom={zoom} clear={top + 6} />
      <View style={[styles.panel, { backgroundColor: field }]}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24 + side, paddingBottom: bottom + 18 }}>
          <Animated.View style={{ gap: 10, flexGrow: 1, opacity: words, transform: [{ translateY: words.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
            {page.read && <T k="small" c="#7A5A2C">Something came back to her</T>}
            <T k="title" c={ink}>{page.title}</T>
            {page.lines.map((l) => <T key={l} k={page.read ? 'read' : 'body'} c={ink} style={page.read ? { fontSize: 18, lineHeight: 29 } : undefined}>{l}</T>)}
            {page.extra}
            <View style={{ flex: 1, minHeight: 10 }} />
            {m.kind === 'badge' && <Btn kind="plain" icon="share" label="Share the picture" onPress={() => void sharePoster(art, `billi ${m.days} days.png`, badgeWords(m.days, name))} />}
            <Btn label={page.main[0]} onPress={() => { buzz('tap'); close(page.main[1]); }} />
            {page.other && <Btn kind="quiet" small color={ink} label={page.other[0]} onPress={() => close(page.other![1])} />}
          </Animated.View>
        </ScrollView>
      </View>
      {m.kind === 'badge' && <View pointerEvents="none" aria-hidden style={{ position: 'absolute', left: 0, top: height + 40 }}><BadgePoster ref={art} days={m.days} width={270} /></View>}
      <IconBtn name="close" label="Close" bg="rgba(255,254,248,0.82)" onPress={() => close()} style={{ position: 'absolute', top: top + 4, right: 14 }} />
    </View>
  );
}

/** A small card over the header. It waits eight seconds, then she keeps the news in her own tab. */
function Offer({ m, gone }: { m: Moment; gone: () => void }) {
  const { top, side } = useBox(), s = useBilli.getState(), y = useRef(new Animated.Value(0)).current, name = s.cat.name, out = useRef(gone);
  out.current = gone;
  useEffect(() => {
    play('note');
    Animated.timing(y, { toValue: 1, duration: 260, useNativeDriver: true }).start();
    const t = setTimeout(() => Animated.timing(y, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => out.current()), 8000);
    return () => clearTimeout(t);
  }, [y]);
  const line = m.kind === 'streak' ? `${name} brought you something` : m.kind === 'badge' ? `${m.days} days in a row` : m.kind === 'grew' ? `${name} looks bigger today` : m.kind === 'memory' ? `${name} remembered something` : m.kind === 'healed' ? `${name} is well again` : m.kind === 'home' ? `${name} is home` : `${name} has something to show you`;
  return (
    <Animated.View style={[styles.offer, { left: 12 + side, right: 12 + side, top: top + 2, opacity: y, transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [-70, 0] }) }] }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${line}. Open it.`} onPress={() => { buzz('tap'); closeSheet(); useNav.setState({ moment: true }); }}>
        {({ pressed }) => (
          <View style={{ borderRadius: 20, backgroundColor: '#E3B95F', paddingBottom: pressed ? 0 : 3, marginTop: pressed ? 3 : 0 }}>
            <Row gap={12} style={styles.card}>
              {m.kind === 'streak' ? <ItemPic gift={m.gift} size={40} /> : m.kind === 'badge' ? <Medal days={m.days} size={40} /> : <CatHead id={s.cat.id} size={40} bg={C.amber[1]} />}
              <T k="lead" style={{ flex: 1 }} numberOfLines={1}>{line}</T><Icon name="next" size={20} />
            </Row>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1, marginTop: -28, paddingTop: 20, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden' },
  offer: { position: 'absolute', zIndex: 20 },
  card: { minHeight: 54, borderRadius: 20, backgroundColor: C.amber[2], paddingHorizontal: 14, paddingVertical: 7 },
});
