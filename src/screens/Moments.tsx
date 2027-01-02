import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type Svg from 'react-native-svg';
import { findBook } from '../books/library';
import { minutes } from '../books/pace';
import { RULES, condition, daysBetween, shelterFee } from '../care/engine';
import { MEMORIES, type GiftId } from '../care/lore';
import { ZOOM } from '../care/stage';
import { CATS, catLabel } from '../cat/cats';
import { paw } from '../cat/draw';
import { SCENES, type SceneId } from '../cat/scenes';
import type { SetLook } from '../cat/sets';
import type { StickerName } from '../cat/stickers';
import { buzz } from '../services/buzz';
import { today } from '../services/clock';
import { play } from '../services/sound';
import { giftName, useBilli } from '../state/store';
import { useNav } from '../state/nav';
import type { Data, Moment } from '../state/types';
import { C, F, WORLD } from '../theme';
import { useCast, useDirector, useStill } from '../ui/cast';
import { useBox } from '../ui/frame';
import { ItemPic } from '../ui/ItemPic';
import { Btn, Chevron, Edge, IconBtn, Row, T } from '../ui/kit';
import { Confetti, Porthole, Rays, Ribbon } from '../ui/Party';
import { BadgePoster, sharePoster } from '../ui/Poster';
import { closeSheet } from '../ui/sheet';
import { Picture, Stage } from '../ui/Stage';
import { Face, Sticker } from '../ui/Sticker';
import { Medal, badgeWords } from './profile/Badges';
import { money } from './Shop';

type Act = [label: string, then?: () => void];
/** The colours of a happy moment: the page, the rays on it, the words, and a darker panel. */
type Tone = { field: string; ray: string; ink: string; soft: string; panel: string };
const TONE = {
  gift: { field: C.amber[0], ray: '#F6BA48', ink: C.ink, soft: '#4C3205', panel: '#99600B' },
  badge: { field: C.collar, ray: '#A04031', ink: C.white, soft: '#F8DCD0', panel: '#66201A' },
  grew: { field: '#8EAB6D', ray: '#A3BD84', ink: C.ink, soft: '#2C3B1C', panel: '#4B6534' },
  book: { field: '#40515B', ray: '#4E626D', ink: C.white, soft: '#D3DEE2', panel: C.nightDeep },
  well: { field: '#AFC4C6', ray: '#C3D4D5', ink: C.ink, soft: '#33444A', panel: C.slate },
  home: { field: WORLD.shop.field, ray: '#F0A97C', ink: C.ink, soft: WORLD.shop.soft, panel: WORLD.shop.groove },
} satisfies Record<string, Tone>;
type Page = {
  scene: SceneId; title: string; lines: string[]; main: Act; other?: Act;
  /** What matters, one sign and one line each, when there is more to say than a sentence. */
  facts?: [StickerName, string][];
  /** A happy moment: rays, falling paper, and a ribbon with this on it. */
  party?: { tone: Tone; ribbon: string; n?: number };
  look?: Partial<SetLook>; field?: string; ink?: string; read?: boolean; extra?: (tone?: Tone) => ReactNode; gift?: GiftId; label?: string;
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
const spoken = (ms: number) => (ms < 3_600_000 ? many(Math.round(ms / 60_000), 'minute') : many(Math.round(ms / 3_600_000), 'hour'));
const PRICE = (days: number) => money(shelterFee(days));

function pageOf(m: Moment, s: Data, more: boolean): Page {
  const { care, cat, reader } = s, name = cat.name, { go, show } = useNav.getState();
  switch (m.kind) {
    case 'streak': return {
      scene: 'D3', gift: m.gift, party: { tone: TONE.gift, ribbon: 'A gift for you', n: m.days }, title: `${name} brought you ${giftName(m.gift)}`,
      lines: [`It’s in your Inventory, with her other gifts.${m.gift === 'mouse' ? ' She’d like to play with it too.' : ''}`], main: ['Thank her'], extra: (t) => <Seven days={m.days} tone={t!} />,
    };
    case 'badge': return { scene: 'E5', label: String(m.days), party: { tone: TONE.badge, ribbon: 'New badge', n: m.days }, title: `A full belly every day, for ${m.days === 7 ? 'a whole week' : m.days === 365 ? 'a whole year' : `${m.days} days`}`, lines: [`${name} polished this one herself.`], main: ['Keep it'] };
    case 'grew': return {
      scene: 'E4', party: { tone: TONE.grew, ribbon: 'Growing up' }, title: m.stage === 1 ? `${name} is a young cat now` : `${name} is all grown up`,
      lines: [m.stage === 1 ? `You’ve read together for ${spoken(RULES.growthMs[0])}, and the mark on the door has moved up.` : `${spoken(RULES.growthMs[1])[0].toUpperCase()}${spoken(RULES.growthMs[1]).slice(1)} of reading together did this. She has checked the mark on the door twice.`], main: [m.stage === 1 ? 'Well done, both of you' : 'Look at you'],
    };
    case 'finished': {
      const b = findBook(m.book, s.uploads), p = s.books[m.book];
      return {
        scene: 'E1', party: { tone: TONE.book, ribbon: 'The end' }, title: m.first ? 'Your first book together' : 'The last page', lines: [`You and ${name} finished ${b?.title ?? 'this book'}.`], main: [more ? 'Go on' : 'Choose what’s next', more ? undefined : () => go('inventory')],
        extra: p && ((t) => <Row gap={0} style={{ borderRadius: 20, backgroundColor: t!.panel, paddingVertical: 14 }}>{[[p.beats.toLocaleString(), p.beats === 1 ? 'beat' : 'beats'], [minutes(p.ms), 'together'], [p.swipes.toLocaleString(), p.swipes === 1 ? 'scroll' : 'scrolls']].map(([n, l]) => <View key={l} style={{ flex: 1, alignItems: 'center' }}><T k="head" c={C.white}>{n}</T><T k="small" c={C.white}>{l}</T></View>)}</Row>),
      };
    }
    case 'memory': {
      const { title, text } = MEMORIES[m.n];
      return { scene: 'E2', title, lines: [text], read: true, field: '#EFD9AE', ink: '#4A3219', main: ['Keep it safe'] };
    }
    case 'back': {
      const hungry = condition(care) !== 'thriving';
      return {
        scene: 'N3', title: `${name} heard the door`, lines: [], facts: [['mark', `It’s been ${many(m.days, 'day')}. Your page is where you left it.`], ...(hungry ? [['bowlEmpty', `She hasn’t eaten for ${many(care.missed, 'day')}. ${RULES.safeBeats} beats will do for today, and your whole goal makes up for the rest.`] as [StickerName, string]] : [])],
        main: [`Read to ${name}`, () => go('reading')], other: ['Look around first'],
      };
    }
    case 'healed': return { scene: 'W11', look: { weather: 'rain' }, party: { tone: TONE.well, ribbon: 'Well again' }, title: `${name} is well again`, lines: [`${RULES.safeBeats} beats in, the shivering stopped. You did that.`], main: ['Good'] };
    case 'shelter': return reader.child
      ? { scene: 'K1', title: `${name} is resting at the shelter`, lines: [], facts: [['heart', 'She’s warm, fed and safe.'], ['bowl', `Fill her belly on ${RULES.childGoalDays} days and she comes home. There’s nothing to pay.`]], main: [`Read for ${name}`, () => go('reading')], other: ['Later'] }
      : { scene: 'S4', field: '#9FB0B5', title: `${name} is at the shelter`, lines: [], facts: [['heart', 'She’s warm, fed and safe, and your place in the book is kept.'], ['door', `Bringing her home costs ${PRICE(1)} today, and about 20 cents more for each day she stays, up to ${PRICE(RULES.shelterDaysMax)}.`], ['clock', `She can stay for ${RULES.shelterDaysMax} days. After that, she’s gone for good.`]], main: [`Bring ${name} home`, () => show({ id: 'shop', to: 'shelter' })], other: ['Not now'] };
    case 'home': return reader.child
      ? { scene: 'K2', party: { tone: TONE.home, ribbon: 'Welcome home' }, title: `${name} is home`, lines: [`You filled her belly ${RULES.childGoalDays} times to get her back. She ran the last part.`], main: ['Hold her'] }
      : { scene: 'S5', party: { tone: TONE.home, ribbon: 'Welcome home' }, title: `${name} is home`, lines: ['She may sit a little further away for a few days. Reading brings her closer.'], main: ['Let her settle in'] };
    case 'gone': {
      const last = s.past[s.past.length - 1], days = last ? daysBetween(last.from, last.to) : 0;
      return { scene: 'S8', field: '#54636A', ink: C.white, title: `Goodbye, ${name}`, lines: [`She stayed with you for ${many(days, 'day')}. Everything you read together is kept on her page.`], main: [`Open ${name}’s page`, () => go('memory', 'past')], other: ['Not now'] };
    }
    case 'ask': return reader.child
      ? { scene: 'S3', title: `${name} is very tired`, lines: [], facts: [['bowl', 'Your whole goal today makes up for every day she missed.'], ['moon', 'If not, she’ll rest at the shelter tomorrow until you’re back. It costs nothing.']], main: [`Read to ${name}`, () => go('reading')], other: ['Later'] }
      : { scene: 'S3', title: `${name} is very weak`, lines: [], facts: [['bowl', `Your whole goal today, ${reader.goal} beats, makes up for all ${care.missed} days.`], ['door', 'If nobody reads, she goes to the shelter tomorrow, where a daily fee applies. You can also send her now.']], main: [`Read to ${name}`, () => go('reading')], other: ['Send her now', () => useBilli.getState().sendAway()] };
    case 'adopted': return { scene: 'E3', party: { tone: TONE.gift, ribbon: 'Someone new' }, title: `This is ${name}`, lines: [`${catLabel(cat.id)}. ${CATS[cat.id].temper}`], main: [`Read to ${name}`, () => go('reading')] };
    case 'trialEnded': return { scene: 'N10', look: { night: true }, field: '#8C7350', ink: C.white, title: `${name} is asleep`, lines: [], facts: [['moon', 'Your free days are over. She isn’t hungry, and nothing can happen to her while she sleeps.'], ['books', 'You can keep reading the shared shelf. A plan wakes her up.']], main: ['See the plans', () => show({ id: 'plans' })], other: ['Not now'] };
  }
}

/** Seven days as paw prints, with today the last one she has filled. */
function Seven({ days, tone }: { days: number; tone: Tone }) {
  const filled = Math.min(7, days), now = new Date(`${today()}T12:00:00`), next = RULES.badges.find((d) => d > days);
  const name = (i: number) => new Date(+now + (i - filled + 1) * 86_400_000).toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2);
  return (
    <View accessible accessibilityLabel={`${days} ${days === 1 ? 'day' : 'days'} in a row${next ? `. The next badge is for ${next} days` : ''}`} style={{ borderRadius: 20, backgroundColor: tone.panel, paddingVertical: 12, paddingHorizontal: 10, gap: 8 }}>
      <Row gap={4}>
        {Array.from({ length: 7 }, (_, i) => (
          <View key={i} style={{ flex: 1, alignItems: 'center', gap: 5 }}>
            <T k="tiny" c={C.white} style={{ fontFamily: i === filled - 1 ? F.bold : F.ui }} maxFontSizeMultiplier={1.1}>{name(i)}</T>
            <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: i < filled ? C.white : 'rgba(255,254,248,0.2)' }}>{i < filled && <Picture art={PRINT} view="-14 -13 28 28" width={24} height={24} />}</View>
          </View>
        ))}
      </Row>
      {next && <T k="small" c={C.white} center>{many(next - days, 'day')} to the {next}-day badge</T>}
    </View>
  );
}
const PRINT = [paw(0, 0, 1, C.orange)];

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
  const scene = SCENES[page.scene], party = page.party, field = party?.tone.field ?? page.field ?? WORLD.cat.field, ink = party?.tone.ink ?? page.ink ?? C.ink, look = { weather: 'clear' as const, night: false, ...page.look };
  useEffect(() => {
    director.play(page.scene);
    Animated.timing(words, { toValue: 1, duration: 420, delay: page.read ? 1500 : 320, useNativeDriver: true }).start();
  }, [director, page, words]);
  const zoom = page.scene === 'S8' ? 0.92 : page.scene === 'E5' ? ZOOM[cast.stage] * 0.94 : ZOOM[cast.stage];
  const rise = { opacity: words, transform: [{ translateY: words.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] };
  const acts = (
    <View style={{ gap: 6 }}>
      {m.kind === 'badge' && <Btn kind="soft" sticker="share" label="Share the picture" onPress={() => void sharePoster(art, `billi ${m.days} days.png`, badgeWords(m.days, name))} />}
      <Btn kind={party ? 'plain' : 'main'} label={page.main[0]} onPress={() => { buzz('tap'); close(page.main[1]); }} />
      {page.other && <Btn kind="quiet" small color={ink} label={page.other[0]} onPress={() => close(page.other![1])} />}
    </View>
  );
  const shut = <IconBtn name="close" label="Close" bg={C.white} onPress={() => close()} style={{ position: 'absolute', top: top + 4, left: 14 + side }} />;

  if (party) {
    // With little to say, the window comes down to the middle of the page.
    const busy = !!page.extra || !!party.n, d = Math.round(Math.min(width - 2 * side - 68, height * (busy ? 0.37 : 0.43))), head = top + (busy ? 40 : Math.max(40, height * 0.11)), y = head + d / 2;
    return (
      <View style={{ flex: 1, backgroundColor: field }}>
        <Rays width={width} height={height} y={y} color={party.tone.ray} />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingTop: head, paddingHorizontal: 22 + side, paddingBottom: bottom + 18 }}>
          <View style={{ alignItems: 'center' }}><Porthole size={d}><Stage director={director} set={scene.set} look={look} cast={cast} width={d - 16} height={d - 16} floor={Math.round(d * 0.2)} zoom={zoom * 1.06} clear={d * 0.1} /></Porthole></View>
          <Ribbon style={{ marginTop: -26 }}>{party.ribbon}</Ribbon>
          <Animated.View style={[{ flexGrow: 1, gap: 12, marginTop: 12 }, rise]}>
            {party.n !== undefined && <View accessible accessibilityLabel={many(party.n, 'day')} style={{ alignItems: 'center' }}><T k="huge" c={ink} style={{ fontSize: 76, lineHeight: 84 }} maxFontSizeMultiplier={1}>{party.n}</T><T k="caps" c={ink} style={{ fontFamily: F.bold, fontSize: 15, lineHeight: 20, marginTop: -6 }}>{party.n === 1 ? 'day with a full belly' : 'days in a row'}</T></View>}
            <T k={party.n === undefined ? 'title' : 'head'} c={ink} center>{page.title}</T>
            {page.lines.map((l) => <T key={l} c={party.tone.soft} center style={{ marginTop: -5 }}>{l}</T>)}
            {page.extra?.(party.tone)}
            <View style={{ flex: 1, minHeight: 6 }} />
            {acts}
          </Animated.View>
        </ScrollView>
        <Confetti width={width} height={height} still={still} />
        {m.kind === 'badge' && <View pointerEvents="none" aria-hidden style={{ position: 'absolute', left: 0, top: height + 40 }}><BadgePoster ref={art} days={m.days} width={270} /></View>}
        {shut}
      </View>
    );
  }
  const high = Math.round(height * (page.read ? 0.5 : page.facts && page.facts.length > 2 ? 0.46 : 0.54));
  return (
    <View style={{ flex: 1, backgroundColor: field }}>
      <Stage director={director} set={scene.set} look={look} cast={cast} width={width} height={high} floor={page.scene === 'S4' ? 84 : 62} zoom={zoom} clear={top + 6} />
      <Edge width={width} to={field} h={20} kind="cut" style={{ marginTop: -19 }} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingTop: 8, paddingHorizontal: 20 + side, paddingBottom: bottom + 16 }}>
        <Animated.View style={[{ gap: 12, flexGrow: 1 }, rise]}>
          {page.read && <Ribbon bg="#8A6230" fold="#5F421D">Something came back to her</Ribbon>}
          <T k="title" c={ink} center>{page.title}</T>
          {page.lines.map((l) => <T key={l} k={page.read ? 'read' : 'body'} c={ink} center style={page.read ? { fontSize: 18, lineHeight: 29 } : undefined}>{l}</T>)}
          {page.facts && <View style={styles.facts}>{page.facts.map(([sign, l]) => <Row key={l} gap={12}><Sticker name={sign} size={40} /><T style={{ flex: 1 }}>{l}</T></Row>)}</View>}
          <View style={{ flex: 1, minHeight: 4 }} />
          {acts}
        </Animated.View>
      </ScrollView>
      {shut}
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
          <View style={{ borderRadius: 20, backgroundColor: '#D9A648', paddingBottom: pressed ? 0 : 4, marginTop: pressed ? 4 : 0 }}>
            <Row gap={12} style={styles.card}>
              {m.kind === 'streak' ? <ItemPic gift={m.gift} size={44} /> : m.kind === 'badge' ? <Medal days={m.days} size={44} /> : <Face id={s.cat.id} wear={s.cat.wear} size={44} />}
              <View style={{ flex: 1 }}><T k="lead" numberOfLines={1}>{line}</T><T k="small" c={C.soft} numberOfLines={1}>{m.kind === 'memory' ? 'From before you met' : m.kind === 'streak' ? 'Open it with her' : 'See how she looks'}</T></View><Chevron />
            </Row>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  facts: { backgroundColor: C.white, borderRadius: 22, padding: 14, gap: 12 },
  offer: { position: 'absolute', zIndex: 20 },
  card: { minHeight: 62, borderRadius: 20, backgroundColor: '#FFF3DC', borderWidth: 2.5, borderColor: C.white, paddingHorizontal: 12, paddingVertical: 7 },
});
