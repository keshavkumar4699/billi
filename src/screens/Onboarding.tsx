import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, KeyboardAvoidingView, PanResponder, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LIBRARY, bookText } from '../books/library';
import { AVERAGE_BEAT_MS, fitSize, minutes, needMs } from '../books/pace';
import { GENRES, type Beat, type BookMeta, type Genre } from '../books/types';
import { RULES, type Goal } from '../care/engine';
import { GENRE_NAME } from '../care/lore';
import type { SceneId } from '../cat/scenes';
import { PLANS } from '../services/billing';
import { buzz } from '../services/buzz';
import { askToNotify } from '../services/notify';
import { ambient, play } from '../services/sound';
import { useBilli } from '../state/store';
import { useNav } from '../state/nav';
import { C, F } from '../theme';
import { useDirector, useStill } from '../ui/cast';
import { Cover } from '../ui/Cover';
import { finger, quicker } from '../ui/finger';
import { useBox } from '../ui/frame';
import { Icon } from '../ui/icons';
import { Btn, Chip, Field, IconBtn, Row, Side, T } from '../ui/kit';
import { Logo } from '../ui/Logo';
import { Stage } from '../ui/Stage';
import { Words } from '../ui/Words';
import { bringBack } from './profile/Sheets';
import { afterGuide } from './Guide';
import { addBook } from './Inventory';

type Step = 'age' | 'canal' | 'near' | 'food' | 'read' | 'glow' | 'tag' | 'name' | 'named' | 'taste' | 'goal' | 'ask' | 'terms';
const STORY: Step[] = ['canal', 'near', 'food', 'read', 'glow', 'tag'];
const ALICE = LIBRARY.find((b) => b.id === 'alice')!;
/** Four beats in the story. The fifth, the one that keeps her well today, is the first one in the app. */
const BEATS = 4;
const NAMES = ['Billi', 'Miso', 'Kajal', 'Mishti'];
const PROMISE: Record<Goal, string> = { 20: 'A short visit', 40: 'A good sit-down', 80: 'A long evening' };

/** She is thin, wet and not interested in food. Three minutes later she has a name. */
export function Onboarding() {
  const { width, height, top, bottom, side } = useBox(), director = useDirector(false), still = useStill();
  const [step, setStep] = useState<Step>('age'), [beats, setBeats] = useState<Beat[]>([]), [n, setN] = useState(0), [fell, setFell] = useState(false);
  const [age, setAge] = useState(''), [name, setName] = useState(''), [genre, setGenre] = useState<Genre | null>(null), [book, setBook] = useState<BookMeta>(ALICE), [own, setOwn] = useState(false), [goal, setGoal] = useState<Goal | null>(null);
  const push = useRef(false), heard = useRef<number[]>([]), since = useRef(0), veil = useRef(new Animated.Value(0)).current;
  const years = Number(age), child = years <= 14, she = name.trim();

  useEffect(() => { bookText('alice').then((t) => setBeats(t.chapters[0].beats.slice(0, BEATS)), () => {}); return () => ambient(null); }, []);
  const show = useCallback((id: SceneId) => { director.clearWaiting(); director.play(id, { asked: true }); }, [director]);

  const go = (to: Step) => {
    buzz('tap');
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
    play('page');
    if (n === 0) show('O5');
    if (n + 1 >= beats.length) go('glow'); else setN(n + 1);
  };

  const finish = () => {
    buzz('tap');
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
  const least = Math.round(height * (step === 'read' ? 0.43 : 0.31)), most = Math.round(height * (step === 'taste' ? 0.68 : 0.72));
  const size = beats[n] ? fitSize(beats[n].text, width - 48 - side * 2, least - 96 - bottom, 21) : 20;
  const say = (...lines: string[]) => lines.map((l) => <T key={l} k="read" style={{ fontSize: 19, lineHeight: 30 }}>{l}</T>);

  let page: ReactNode;
  if (step === 'canal') page = <>{say('It’s raining on the canal. Something small is sitting under the bridge.')}<Gap /><Btn label="Come closer" onPress={() => go('near')} /></>;
  else if (step === 'near') page = <>{say('She lets you come this close, and no closer.')}<Gap /><Btn label="Offer her some food" onPress={() => go('food')} /></>;
  else if (step === 'food') page = <>{say('She isn’t interested. She turns her back on you, and on the bowl.')}{fell && <Rise>{say('Then the wind drops a book. One ear moves.')}</Rise>}<Gap />{fell && <Rise><Btn label="Read it to her" onPress={() => go('read')} /></Rise>}</>;
  else if (step === 'read') page = (
    <>
      <View style={{ flex: 1 }}>{beats[n] && <Rise key={n} far={still ? 0 : 46}><Words text={beats[n].text} size={size} /></Rise>}</View>
      <Pressable accessibilityRole="button" accessibilityLabel="Next beat" onPress={turn} style={{ alignSelf: 'center' }}><Row gap={6} style={styles.hint}><Icon name="up" size={17} width={2.6} /><T k="small" style={{ fontFamily: F.semi }}>{n === 0 ? 'Swipe up when you’ve read it' : n === 1 ? 'She’s listening. Swipe up' : n === 2 ? 'She has moved closer' : 'One more'}</T></Row></Pressable>
    </>
  );
  else if (step === 'glow') page = <>{say('Her belly is glowing. So that’s what she lives on.')}<Gap /><Btn label="Look closer" onPress={() => go('tag')} /></>;
  else if (step === 'tag') page = <>{say('There’s a worn brass tag on her collar. It has a number on it, and no name.')}<Gap /><Btn label="Give her a name" onPress={() => go('name')} /></>;
  else if (step === 'name') {
    const ok = () => { if (!she) return; go('named'); show('O8'); };
    page = (
      <>
        <T k="title">What will you call her?</T>
        <Field label="Her name" placeholder="Her name" value={name} onChangeText={setName} maxLength={16} autoCapitalize="words" autoCorrect={false} returnKeyType="done" onSubmitEditing={ok} />
        <Row gap={8} style={{ flexWrap: 'wrap' }}>{NAMES.map((x) => <Chip key={x} label={x} bg="#F6EBD0" on={she === x} onPress={() => setName(x)} />)}</Row>
        <T k="small" c={SOFT}>Billi is Hindi for cat.</T>
        <Btn label={she ? `Call her ${she}` : 'Call her that'} disabled={!she} onPress={ok} />
      </>
    );
  } else if (step === 'named') page = <><T k="title">{she}</T>{say('Nobody has ever called her anything.')}<Gap /><Btn label={`Hello, ${she}`} onPress={() => { go('taste'); }} /></>;
  else if (step === 'taste') {
    const match = genre ? LIBRARY.find((b) => b.genre === genre) : undefined;
    page = (
      <>
        <T k="title">What do you like to read?</T>
        <Row gap={8} style={{ flexWrap: 'wrap' }}>{GENRES.map((g) => <Chip key={g} label={GENRE_NAME[g]} bg="#F6EBD0" on={genre === g} onPress={() => { setGenre(g); setBook(LIBRARY.find((b) => b.genre === g) ?? ALICE); show('O9'); buzz('tap'); }} />)}</Row>
        {genre && (
          <Rise>
            <View style={{ gap: 12 }}>
              <T k="small" c={SOFT}>{match ? 'There’s one on the shelf for you. You can pick another, too.' : `There’s no ${GENRE_NAME[genre].toLowerCase()} on the shared shelf yet. Start with one of these, and add your own when you like.`}</T>
              <Side pad={0} gap={12} style={{ marginHorizontal: -24 }}>
                <View style={{ width: 12 }} />
                {[book, ...LIBRARY.filter((b) => b !== book)].map((b) => (
                  <Pressable key={b.id} accessibilityRole="radio" aria-checked={b === book} accessibilityLabel={`${b.title}, ${b.author}`} onPress={() => { setBook(b); buzz('tap'); }} style={[styles.pick, b === book && { borderColor: C.orange }]}><Cover book={b} width={84} /></Pressable>
                ))}
                <View style={{ width: 12 }} />
              </Side>
              <Chip icon={own ? 'check' : 'plus'} label="I’ll add a book of my own after this" bg="#F6EBD0" on={own} onPress={() => setOwn(!own)} />
              <Btn label={`Start with ${short(book.title)}`} onPress={() => go('goal')} />
            </View>
          </Rise>
        )}
      </>
    );
  } else if (step === 'goal') page = (
    <>
      <T k="title">How much will you read each day?</T>
      <T>{RULES.safeBeats} beats a day keep {she} well. Your goal fills her belly.</T>
      {RULES.goals.map((g) => (
        <Pressable key={g} accessibilityRole="radio" aria-checked={goal === g} accessibilityLabel={`${g} beats, about ${minutes(g * AVERAGE_BEAT_MS)}`} onPress={() => { const first = goal === null; setGoal(g); buzz('tap'); if (first) show('O10'); }}>
          <Row style={[styles.goal, goal === g && { borderColor: C.mustard, backgroundColor: C.amber[2] }]}><View style={{ flex: 1 }}><T k="lead">{PROMISE[g]}</T><T k="small" c={goal === g ? '#6A4A12' : SOFT}>About {minutes(g * AVERAGE_BEAT_MS)}</T></View><T k="head">{g} beats</T></Row>
        </Pressable>
      ))}
      <Btn label="Promise her" disabled={!goal} onPress={() => go('ask')} />
    </>
  );
  else if (step === 'ask') page = (
    <>
      <T k="title">Can she call you?</T>
      <T>{she} will let you know when she’s waiting, when a book is ready, and when something needs you. She’s quiet from 10 at night until 8 in the morning.</T>
      <Gap />
      <Btn icon="bell" label="Allow notifications" onPress={async () => { push.current = await askToNotify(); go('terms'); }} />
      <Btn kind="quiet" small label="Not now" onPress={() => go('terms')} />
    </>
  );
  else if (step === 'terms') page = (
    <>
      <T k="title">Your first {RULES.trialDays} days are free</T>
      <Term icon="book">The whole shared shelf is open, and you can add one book of your own.</Term>
      <Term icon="moon">After that, a plan costs {PLANS.reader.month} or {PLANS.plus.month} a month and renews until you cancel. You aren’t charged unless you choose one. Without a plan, {she} sleeps, and nothing can happen to her.</Term>
      <Term icon="door">{child ? `If nobody reads for ${RULES.shelterOn} days, she rests at a shelter. It costs nothing, and she always comes home.` : `If nobody reads for ${RULES.shelterOn} days, she goes to a shelter. Bringing her home costs from $0.29 to $5.99. After ${RULES.shelterDaysMax} days there, she’s gone for good.`}</Term>
      {child && <Term icon="child">You’re 14 or under, so child mode is on. Anything that costs money asks a grown-up first.</Term>}
      <Btn label={`Take ${she} home`} onPress={finish} style={{ marginTop: 6 }} />
    </>
  );

  // ---------------------------------------------------------------- turning a page by hand
  const host = useRef<ComponentRef<typeof View>>(null), api = useRef({ turn, go, step });
  api.current = { turn, go, step };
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
  const back: Partial<Record<Step, Step>> = { taste: 'name', goal: 'taste', ask: 'goal', terms: 'goal' }, story = STORY.includes(step);
  return (
    <View ref={host} style={[{ flex: 1, backgroundColor: '#8C9BA0' }, Platform.OS === 'web' && step === 'read' && ({ touchAction: 'none' } as object)]} {...pan.panHandlers}>
      <Stage director={director} set="CANAL" look={{ weather: 'clear', night: false }} cast={CAST} width={width} height={height} floor={floor} zoom={1} />
      {step === 'canal' && <Pressable accessible={false} onPress={() => go('near')} style={StyleSheet.absoluteFill} />}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.low} pointerEvents="box-none">
        <View style={[styles.page, { maxHeight: most }]} onLayout={(e) => setPageH(e.nativeEvent.layout.height)}>
          <ScrollView key={step} scrollEnabled={step !== 'read'} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ minHeight: least, paddingHorizontal: 24 + side, paddingTop: 22, paddingBottom: bottom + 16, gap: 12 }}>{page}</ScrollView>
        </View>
      </KeyboardAvoidingView>
      <Row style={{ position: 'absolute', top: top + 4, left: 14, right: 14 }}>
        {back[step] && <IconBtn name="back" label="Back" bg="rgba(255,254,248,0.86)" onPress={() => go(back[step]!)} />}
        <View style={{ flex: 1 }} />
        {story && <Pressable accessibilityRole="button" onPress={() => { go('name'); show('O8'); }} hitSlop={8} style={styles.skip}><T k="small" style={{ fontFamily: F.semi }}>Skip the story</T></Pressable>}
      </Row>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: C.paper, opacity: veil }]} />
    </View>
  );
}

const SOFT = '#6B655A', CAST = { cat: 'C2' as const, stage: 0, wear: [] };
const short = (t: string) => t.split(/[’']s Adventures/)[0].replace(/^The Adventures of /, '');
const Gap = () => <View style={{ flex: 1, minHeight: 4 }} />;
const Term = ({ icon, children }: { icon: 'book' | 'moon' | 'door' | 'child'; children: ReactNode }) => <Row gap={14} style={{ alignItems: 'flex-start' }}><View style={{ paddingTop: 1 }}><Icon name={icon} size={23} color={C.slate} /></View><T style={{ flex: 1 }}>{children}</T></Row>;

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
        <Logo width={Math.min(230, width * 0.56)} /><T k="lead" style={{ marginTop: 14, fontSize: 18 }} c="#4A3510">A cat who lives on books</T>
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.page, { paddingHorizontal: 24 + side, paddingTop: 22, paddingBottom: bottom + 14, gap: 12 }]}>
          <T k="title">How old are you?</T>
          <T k="small" c={SOFT}>It decides which rules she lives by. It never leaves this phone.</T>
          <Field label="Your age" placeholder="Age" value={age} onChangeText={(v) => set(v.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" inputMode="numeric" returnKeyType="done" onSubmitEditing={() => ok && go()} style={{ fontFamily: F.bold, fontSize: 24 }} />
          <Btn label="Begin" disabled={!ok} onPress={go} />
          <Btn kind="quiet" small label="I have a backup" onPress={() => void bringBack()} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  low: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  page: { backgroundColor: C.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden' },
  hint: { backgroundColor: C.amber[2], borderRadius: 18, paddingHorizontal: 15, paddingVertical: 8 },
  pick: { borderWidth: 3, borderColor: 'transparent', borderRadius: 11, padding: 3 },
  goal: { borderRadius: 18, borderWidth: 3, borderColor: '#EADFC4', backgroundColor: C.white, paddingHorizontal: 16, paddingVertical: 10 },
  skip: { backgroundColor: 'rgba(255,254,248,0.86)', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 },
});
