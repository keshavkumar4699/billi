import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, KeyboardAvoidingView, PanResponder, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LIBRARY, bookText } from '../books/library';
import { AVERAGE_BEAT_MS, fitSize, minutes, needMs } from '../books/pace';
import { GENRES, type Beat, type BookMeta, type Genre } from '../books/types';
import { RULES, type Goal } from '../care/engine';
import { GENRE_NAME } from '../care/lore';
import type { SceneId } from '../cat/scenes';
import type { StickerName } from '../cat/stickers';
import { PLANS } from '../services/billing';
import { askToNotify } from '../services/notify';
import { ambient, play } from '../services/sound';
import { useBilli } from '../state/store';
import { useNav } from '../state/nav';
import { C, F } from '../theme';
import { useDirector, useStill } from '../ui/cast';
import { Cover } from '../ui/Cover';
import { finger, quicker, useClaim } from '../ui/finger';
import { useBox } from '../ui/frame';
import { Grain } from '../ui/Grain';
import { Icon } from '../ui/icons';
import { Btn, Chip, Edge, Field, IconBtn, Pill, Row, Side, T, Tap, Tick } from '../ui/kit';
import { Postcard } from '../ui/LandView';
import { Logo } from '../ui/Logo';
import { Stage } from '../ui/Stage';
import { Sticker } from '../ui/Sticker';
import { Words } from '../ui/Words';
import { bringBack } from './profile/Sheets';
import { afterGuide } from './Guide';
import { addBook } from './inventory/Sheets';

type Step = 'age' | 'canal' | 'near' | 'food' | 'read' | 'glow' | 'tag' | 'name' | 'named' | 'taste' | 'book' | 'goal' | 'ask' | 'terms';
/** After the story there are six short questions. */
const ASKS: Step[] = ['name', 'taste', 'book', 'goal', 'ask', 'terms'];
const STORY: Step[] = ['canal', 'near', 'food', 'read', 'glow', 'tag'];
const ALICE = LIBRARY.find((b) => b.id === 'alice')!;
/** Three beats in the story. They end on a question worth keeping, and two more in the app keep her well today. */
const BEATS = 3;
const NAMES = ['Billi', 'Miso', 'Kajal', 'Mishti'];
const PROMISE: Record<Goal, [string, StickerName]> = { 20: ['A short visit', 'clock'], 40: ['A good sit-down', 'bowl'], 80: ['A long evening', 'moon'] };

/** She is thin, wet and not interested in food. Three minutes later she has a name. */
export function Onboarding() {
  const { width, height, top, bottom, side } = useBox(), director = useDirector(false), still = useStill();
  const [step, setStep] = useState<Step>('age'), [beats, setBeats] = useState<Beat[]>([]), [n, setN] = useState(0), [fell, setFell] = useState(false), [calm, setCalm] = useState(false);
  const [age, setAge] = useState(''), [name, setName] = useState(''), [genre, setGenre] = useState<Genre | null>(null), [book, setBook] = useState<BookMeta>(ALICE), [own, setOwn] = useState(false), [goal, setGoal] = useState<Goal | null>(null);
  const push = useRef(false), heard = useRef<number[]>([]), since = useRef(0), veil = useRef(new Animated.Value(0)).current;
  const years = Number(age), child = years <= 14, she = name.trim();

  useEffect(() => { bookText('alice').then((t) => setBeats(t.chapters[0].beats.slice(0, BEATS)), () => {}); return () => ambient(null); }, []);
  // It rains until she has a name. Then the evening is lighter and the water is calm.
  const show = useCallback((id: SceneId) => { if (id === 'O8') setCalm(true); director.clearWaiting(); director.play(id, { asked: true }); }, [director]);

  const go = (to: Step) => {
   
    setStep(to);
    if (to === 'canal') { ambient('rain'); show('O1'); } else if (to === 'near') { ambient('rain', 0.5); show('O2'); } else if (to === 'food') { ambient('rain', 0.35); show('O3'); setFell(false); }
    else if (to === 'read') since.current = Date.now(); else if (to === 'glow') { ambient(null); show('O6'); } else if (to === 'tag') show('O7'); else if (to === 'name') ambient(null);
  };
  // The book falls by itself, once she has turned her back.
  useEffect(() => {
    if (step !== 'food') return;
    const t = setTimeout(() => { show('O4'); setFell(true); }, 4300);
    return () => clearTimeout(t);
  }, [step, show]);

  const turn = () => {
    if (step !== 'read' || !beats[n]) return;
    if (Date.now() - since.current >= needMs(beats[n].text)) heard.current.push(n);
    since.current = Date.now();
    if (n === 0) show('O5'); else play('page');
    if (n + 1 >= beats.length) go('glow'); else setN(n + 1);
  };

  const finish = () => {
   
    Animated.timing(veil, { toValue: 1, duration: still ? 0 : 320, useNativeDriver: true }).start(() => {
      const s = useBilli.getState();
      s.begin({ age: years, cat: she, genre: genre ?? 'fantasy', book: book.id, goal: goal ?? 20 });
      if (push.current) s.prefs_({ push: true });
      // What was read by the canal already counts.
      for (const i of heard.current) s.read(ALICE, 0, i, needMs(beats[i].text));
      if (heard.current.length === BEATS) s.go(ALICE, 0, BEATS);
      s.open(book);
      afterGuide.run = own ? () => { useNav.getState().go('inventory'); void addBook(); } : null;
      useNav.setState({ tab: 0, over: null, guide: true });
    });
  };

  // ---------------------------------------------------------------- the page under the picture
  const [pageH, setPageH] = useState(260), floor = useEased(pageH + Math.min(64, height * 0.06), still);
  const asks = ASKS.indexOf(step === 'named' ? 'name' : step), least = Math.round(height * (step === 'read' ? 0.43 : 0.31)), most = Math.round(height * (step === 'taste' ? 0.66 : 0.7));
  const size = beats[n] ? fitSize(beats[n].text, width - 48 - side * 2, least - 96 - bottom, 21) : 20;
  const say = (...lines: string[]) => lines.map((l) => <T key={l} k="read" style={{ fontSize: 19, lineHeight: 30 }}>{l}</T>);

  let page: ReactNode;
  if (step === 'canal') page = <>{say('It’s raining on the canal. Something small is sitting under the bridge.')}<Gap /><Btn label="Come closer" onPress={() => go('near')} /></>;
  else if (step === 'near') page = <>{say('She lets you come this close, and no closer.')}<Gap /><Btn label="Offer her some food" onPress={() => go('food')} /></>;
  else if (step === 'food') page = <>{say('She isn’t interested. She turns her back on you, and on the bowl.')}{fell && <Rise>{say('Then the wind drops a book. One ear moves.')}</Rise>}<Gap />{fell && <Rise><Btn label="Read it to her" onPress={() => go('read')} /></Rise>}</>;
  else if (step === 'read') page = (
    <>
      <View style={{ flex: 1 }}>{beats[n] && <Rise key={n} far={still ? 0 : 46}><Words text={beats[n].text} size={size} /></Rise>}</View>
      <Pressable accessibilityRole="button" accessibilityLabel="Next beat" onPress={turn} style={{ alignSelf: 'center' }}><Row gap={6} style={styles.hint}><Icon name="up" size={17} width={2.6} /><T k="small" style={{ fontFamily: F.semi }}>{n === 0 ? 'Swipe up when you’ve read it' : n === 1 ? 'She’s listening. Swipe up' : 'She has moved closer. One more'}</T></Row></Pressable>
    </>
  );
  else if (step === 'glow') page = <>{say('Her belly is glowing. So that’s what she lives on.')}<Gap /><Btn label="Look closer" onPress={() => go('tag')} /></>;
  else if (step === 'tag') page = <>{say('There’s a worn brass tag on her collar. It has a number on it, and no name.')}<Gap /><Btn label="Give her a name" onPress={() => go('name')} /></>;
  else if (step === 'name') {
    const ok = () => { if (!she) return; go('named'); show('O8'); };
    page = (
      <>
        <T k="title" center>What will you call her?</T>
        <Field label="Her name" placeholder="Her name" value={name} onChangeText={setName} maxLength={16} autoCapitalize="words" autoCorrect={false} returnKeyType="done" onSubmitEditing={ok} />
        <Row gap={8} style={{ flexWrap: 'wrap', justifyContent: 'center' }}>{NAMES.map((x) => <Chip key={x} label={x} bg="#F6EBD0" on={she === x} onPress={() => setName(x)} />)}</Row>
        <T k="small" center c={SOFT}>Billi is Hindi for cat.</T>
        <Btn label={she ? `Call her ${she}` : 'Call her that'} disabled={!she} onPress={ok} />
      </>
    );
  } else if (step === 'named') page = <><T k="huge">{she}</T>{say('Nobody has ever called her anything.')}<Gap /><Btn label={`Hello, ${she}`} onPress={() => { go('taste'); }} /></>;
  else if (step === 'taste') {
    const wide = Math.floor((width - 2 * (20 + side) - 10) / 2);
    page = (
      <>
        <T k="title" center>What do you like to read?</T>
        <T c={SOFT} center style={{ marginTop: -8 }}>Every kind of book is a land {she} can walk into.</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {GENRES.map((g) => (
            <Pressable key={g} accessibilityRole="radio" aria-checked={genre === g} accessibilityLabel={GENRE_NAME[g]} onPress={() => { setGenre(g); setBook(LIBRARY.find((b) => b.genre === g) ?? ALICE); show('O9'); }} style={({ pressed }) => ({ width: wide, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
              <View style={[styles.land, { borderColor: genre === g ? C.orange : C.white }]}><Postcard genre={g} width={wide - 6} height={74} from={120} /><View style={styles.landName}><T k="small" style={{ fontFamily: F.bold }} center numberOfLines={1} maxFontSizeMultiplier={1.15}>{GENRE_NAME[g]}</T></View></View>
              {genre === g && <Tick />}
            </Pressable>
          ))}
        </View>
      </>
    );
  } else if (step === 'book') {
    const match = book.genre === genre;
    page = (
      <>
        <T k="title" center>A first book for {she}</T>
        <T c={SOFT} center style={{ marginTop: -8 }}>{match ? 'One of these is on the shared shelf for you. Pick any you like.' : `There’s no ${GENRE_NAME[genre!].toLowerCase()} on the shared shelf yet. Start with one of these, and add your own when you like.`}</T>
        <Side pad={20 + side} gap={10} style={{ marginHorizontal: -(20 + side) }}>
          {[LIBRARY.find((b) => b.genre === genre) ?? ALICE, ...LIBRARY.filter((b) => b !== (LIBRARY.find((x) => x.genre === genre) ?? ALICE))].map((b) => (
            <Pressable key={b.id} accessibilityRole="radio" aria-checked={b === book} accessibilityLabel={`${b.title}, ${b.author}`} onPress={() => { setBook(b); }} style={{ paddingTop: 6 }}><View style={[styles.pick, b === book && { borderColor: C.orange }]}><Cover book={b} width={100} /></View>{b === book && <Tick style={{ top: 0 }} />}</Pressable>
          ))}
        </Side>
        <Pressable accessibilityRole="checkbox" aria-checked={own} accessibilityLabel="I’ll add a book of my own after this" onPress={() => { setOwn(!own); }} style={[styles.own, own && { borderColor: C.orange, backgroundColor: '#FFF3DC' }]}><Sticker name="add" size={38} /><T k="lead" style={{ flex: 1 }}>I’ll add a book of my own after this</T>{own && <Tick />}</Pressable>
      </>
    );
  } else if (step === 'goal') page = (
    <>
      <T k="title" center>How much will you read each day?</T>
      <T c={SOFT} center style={{ marginTop: -6 }}>{RULES.safeBeats} beats a day keep {she} well. Your goal fills her belly.</T>
      {RULES.goals.map((g) => <Pill key={g} sticker={PROMISE[g][1]} title={PROMISE[g][0]} note={`About ${minutes(g * AVERAGE_BEAT_MS)}`} label={`${g} beats, about ${minutes(g * AVERAGE_BEAT_MS)}`} on={goal === g} right={<T k="head">{g} beats</T>} onPress={() => { const first = goal === null; setGoal(g); if (first) show('O10'); }} />)}
    </>
  );
  else if (step === 'ask') page = (
    <>
      <View style={{ alignItems: 'center' }}><Sticker name="bell" size={84} tilt={-8} /></View>
      <T k="title" center>Can she call you?</T>
      <T center>{she} will let you know when she’s waiting, when a book is ready, and when something needs you. She’s quiet from 10 at night until 8 in the morning.</T>
    </>
  );
  else if (step === 'terms') page = (
    <>
      <T k="title" center>Your first {RULES.trialDays} days are free</T>
      <Term sticker="gift" title="Today">The whole shared shelf is open, and you can add one book of your own.</Term>
      <Term sticker="plan" title={`After ${RULES.trialDays} days`}>A plan costs {PLANS.reader.month} or {PLANS.plus.month} a month and renews until you cancel. You aren’t charged unless you choose one. Without a plan, {she} sleeps, and nothing can happen to her.</Term>
      <Term sticker="door" title={`If nobody reads for ${RULES.shelterOn} days`}>{child ? 'She rests at a shelter. It costs nothing, and she always comes home.' : `She goes to a shelter. Bringing her home costs from $0.29 to $5.99. After ${RULES.shelterDaysMax} days there, she’s gone for good.`}</Term>
      {child && <Term sticker="child" title="Child mode is on">You’re 14 or under. Anything that costs money asks a grown-up first.</Term>}
    </>
  );
  // The button stays in reach while the choices above it scroll.
  const act = step === 'taste' ? <Btn label="Next" disabled={!genre} onPress={() => go('book')} /> : step === 'book' ? <Btn label={`Start with ${short(book.title)}`} onPress={() => go('goal')} /> : step === 'goal' ? <Btn label={`Promise ${she}`} disabled={!goal} onPress={() => go('ask')} />
    : step === 'ask' ? <><Btn label="Allow notifications" onPress={async () => { push.current = await askToNotify(); go('terms'); }} /><Btn kind="quiet" small label="Not now" onPress={() => go('terms')} /></> : step === 'terms' ? <Btn label={`Take ${she} home`} onPress={finish} /> : null;

  // ---------------------------------------------------------------- turning a page by hand
  const host = useRef<ComponentRef<typeof View>>(null), api = useRef({ turn, go, step });
  api.current = { turn, go, step };
  useClaim(host, step === 'read');
  const pan = useMemo(() => { const f = finger(); return PanResponder.create({
    onStartShouldSetPanResponderCapture: f.down,
    onMoveShouldSetPanResponder: (_, g) => api.current.step === 'read' && Math.abs(g.dy) > 9 && Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderRelease: (e, g) => { const u = f.up(e); if (u.dy < -42 || (u.dy < 0 && quicker(g.vy, u.vy) < -0.4)) api.current.turn(); },
  }); }, []);
  useEffect(() => {
    if (Platform.OS !== 'web' || step !== 'read') return;
    let rest = 0;
    const el = host.current as unknown as HTMLElement;
    const wheel = (e: WheelEvent) => { const now = Date.now(); if (e.deltaY < 8 || now - rest < 420) return; rest = now; api.current.turn(); };
    const press = (e: KeyboardEvent) => { if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); api.current.turn(); } };
    el.addEventListener('wheel', wheel, { passive: true }); window.addEventListener('keydown', press);
    return () => { el.removeEventListener('wheel', wheel); window.removeEventListener('keydown', press); };
  }, [step]);

  if (step === 'age') return <First age={age} set={setAge} go={() => go('canal')} />;
  const back: Partial<Record<Step, Step>> = { taste: 'name', book: 'taste', goal: 'book', ask: 'goal', terms: 'goal' }, story = STORY.includes(step);
  return (
    <View ref={host} style={[{ flex: 1, backgroundColor: '#8C9BA0' }, Platform.OS === 'web' && step === 'read' && ({ touchAction: 'none' } as object)]} {...pan.panHandlers}>
      <Stage director={director} set="CANAL" look={calm ? CALM : RAIN} cast={CAST} width={width} height={height} floor={floor} zoom={1} />
      {step === 'canal' && <Pressable accessible={false} onPress={() => go('near')} style={StyleSheet.absoluteFill} />}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.low} pointerEvents="box-none">
        <View onLayout={(e) => setPageH(e.nativeEvent.layout.height)}>
          <Edge width={width} to={C.paper} h={20} kind="cut" style={{ marginBottom: -1 }} />
          <View style={[styles.page, { maxHeight: most }]}>
            <ScrollView key={step} scrollEnabled={step !== 'read'} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ minHeight: act ? 0 : least, paddingHorizontal: (act ? 20 : 24) + side, paddingTop: 10, paddingBottom: act ? 14 : bottom + 16, gap: 12 }}>{page}</ScrollView>
            {act && <View style={{ paddingHorizontal: 20 + side, paddingTop: 8, paddingBottom: bottom + 12, gap: 4 }}>{act}</View>}
          </View>
        </View>
      </KeyboardAvoidingView>
      <Row style={{ position: 'absolute', top: top + 4, left: 14 + side, right: 14 + side, minHeight: 44 }}>
        {back[step] ? <IconBtn name="back" label="Back" bg={C.white} onPress={() => go(back[step]!)} /> : null}
        {asks >= 0 && <Row gap={5} style={{ flex: 1, paddingHorizontal: 6 }}>{ASKS.map((k, i) => <View key={k} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: i <= asks ? C.amber[1] : 'rgba(255,254,248,0.55)' }} />)}</Row>}
        {story && <><View style={{ flex: 1 }} /><Tap accessibilityRole="button" onPress={() => { go('name'); show('O8'); }} reach={8} style={styles.skip}><T k="small" style={{ fontFamily: F.semi }}>Skip the story</T></Tap></>}
      </Row>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: C.paper, opacity: veil }]} />
    </View>
  );
}

const RAIN = { weather: 'rain' as const, night: false }, CALM = { weather: 'clear' as const, night: false };
const SOFT = C.soft, CAST = { cat: 'C2' as const, stage: 0, wear: [] };
const short = (t: string) => t.split(/[’']s Adventures/)[0].replace(/^The Adventures of /, '');
const Gap = () => <View style={{ flex: 1, minHeight: 4 }} />;
const Term = ({ sticker, title, children }: { sticker: StickerName; title: string; children: ReactNode }) => <Row gap={12} style={{ alignItems: 'flex-start' }}><Sticker name={sticker} size={40} /><View style={{ flex: 1 }}><T k="lead">{title}</T><T k="small" c={SOFT}>{children}</T></View></Row>;

/** Rises into place the first time it is drawn. */
function Rise({ children, far = 10 }: { children: ReactNode; far?: number }) {
  const at = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(at, { toValue: 1, duration: 300, useNativeDriver: true }).start(); }, [at]);
  return <Animated.View style={{ gap: 12, opacity: at, transform: [{ translateY: at.interpolate({ inputRange: [0, 1], outputRange: [far, 0] }) }] }}>{children}</Animated.View>;
}
/** The camera follows the page up and down instead of jumping. */
function useEased(to: number, still: boolean) {
  const at = useRef(new Animated.Value(to)).current, [now, setNow] = useState(to);
  useEffect(() => {
    if (still) { at.setValue(to); setNow(to); return; }
    const id = at.addListener(({ value }) => setNow(value));
    Animated.timing(at, { toValue: to, duration: 340, useNativeDriver: false }).start();
    return () => at.removeListener(id);
  }, [to, still, at]);
  return now;
}

/** The cover. One question, because everything after it depends on the answer. */
function First({ age, set, go }: { age: string; set: (v: string) => void; go: () => void }) {
  const { width, height, bottom, side } = useBox(), n = Number(age), ok = n >= 4 && n <= 120, r = Math.max(width, height * 0.5) * 0.62;
  const ring = (k: number, c: string) => <View style={{ position: 'absolute', width: r * 2 * k, height: r * 2 * k, borderRadius: r * k, backgroundColor: c }} />;
  return (
    <View style={{ flex: 1, backgroundColor: C.amber[0] }}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {ring(1, C.amber[1])}{ring(0.74, C.amber[2])}
        <Logo width={Math.min(250, width * 0.62)} /><T k="head" style={{ marginTop: 16 }} c="#4A3510">A cat who lives on books</T>
        <Grain />
        <Edge width={width} to={C.paper} h={22} kind="cut" style={{ position: 'absolute', left: 0, bottom: -1 }} />
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.page, { paddingHorizontal: 24 + side, paddingTop: 10, paddingBottom: bottom + 14, gap: 12 }]}>
          <T k="title" center>How old are you?</T>
          <T k="small" center c={SOFT} style={{ marginTop: -6 }}>It decides which rules she lives by. It never leaves this phone.</T>
          <Field label="Your age" placeholder="Age" value={age} onChangeText={(v) => set(v.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" inputMode="numeric" returnKeyType="done" onSubmitEditing={() => ok && go()} style={{ fontFamily: F.title, fontSize: 26, textAlign: 'center' }} />
          <Btn label="Begin" disabled={!ok} onPress={go} />
          <Btn kind="quiet" small label="I have a backup" onPress={() => void bringBack()} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  low: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  page: { backgroundColor: C.paper },
  hint: { backgroundColor: C.amber[2], borderRadius: 18, paddingHorizontal: 15, paddingVertical: 8 },
  land: { borderRadius: 18, borderWidth: 3, overflow: 'hidden', backgroundColor: C.white }, landName: { backgroundColor: C.white, paddingVertical: 6, paddingHorizontal: 4 },
  pick: { borderWidth: 3, borderColor: 'transparent', borderRadius: 11, padding: 3 },
  own: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderRadius: 20, borderWidth: 3, borderColor: '#EADFC4', backgroundColor: C.white, paddingHorizontal: 13, paddingVertical: 8 },
  skip: { backgroundColor: C.white, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9 },
});
