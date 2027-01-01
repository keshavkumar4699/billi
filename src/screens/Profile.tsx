import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { AVERAGE_BEAT_MS, minutes } from '../books/pace';
import { RULES } from '../care/engine';
import { REGIONS } from '../care/sky';
import { PLANS, SIMULATED, restore } from '../services/billing';
import { buzz } from '../services/buzz';
import { PRIVACY, TERMS, visit } from '../services/links';
import { askToNotify, planAhead } from '../services/notify';
import { play } from '../services/sound';
import { useBilli } from '../state/store';
import { useNav } from '../state/nav';
import { C, F, WORLD } from '../theme';
import { useCast, useDirector, useLook, useStill } from '../ui/cast';
import { useBox } from '../ui/frame';
import { forParent } from '../ui/gate';
import { Btn, Card, Chip, Line, Row, Section, T, Toggle } from '../ui/kit';
import { BAR, BarStrip } from '../ui/Pager';
import { openSheet, say } from '../ui/sheet';
import { Stage } from '../ui/Stage';
import { longDate } from './Plans';
import { Badges } from './profile/Badges';
import { AboutAI, DeleteSheet, Help, HourSheet, NameSheet, WeatherSheet, bringBack, exportNotes, hourName, openStore, saveBackup } from './profile/Sheets';
import { Week, showEveryDay } from './profile/Week';

const W = WORLD.profile, PAD = 18, SOFT = '#6B655A';
const SIZES = ['Small', 'Medium', 'Large', 'Very large'];

export function Profile({ active }: { active: boolean }) {
  const { width, top, bottom, side } = useBox(), s = useBilli(), { reader, prefs, plan, log, care, cat } = s, look = useLook(), cast = useCast(), director = useDirector(true, 70), pad = PAD + side, w = width - pad * 2, strip = top + 176;
  const here = care.place === 'home' && plan.kind !== 'none', days = Object.values(log), beats = days.reduce((n, d) => n + d.beats, 0), ms = days.reduce((n, d) => n + d.ms, 0);
  useEffect(() => { if (active && here) director.play('T4'); }, [active, here, director]);

  const notify = async () => {
    if (prefs.push) { s.prefs_({ push: false }); void planAhead(); return; }
    if (Platform.OS === 'web') { say('Notifications work in the phone app'); return; }
    if (await askToNotify()) { s.prefs_({ push: true }); void planAhead(); } else say('Allow notifications for billi in your phone’s settings first');
  };
  const child = () => { const on = !reader.child; if (on) { s.reader_({ child: true }); if (prefs.weather === 'live') s.prefs_({ weather: 'seasons' }); void planAhead(); say('Child mode is on'); } else forParent(() => { s.reader_({ child: false }); void planAhead(); say('Child mode is off'); }, 'Turning off child mode brings back shelter fees.'); };
  const weather = prefs.weather === 'live' ? 'The same as yours' : prefs.weather === 'region' ? REGIONS.find((r) => r.id === prefs.region)!.name : 'Seasons of her own';
  const planLine = plan.kind === 'none' ? `${cat.name} is asleep until you choose one` : plan.kind === 'trial' ? `Free trial until ${longDate(plan.until)}` : `${plan.cancelled ? 'Ends' : 'Renews'} on ${longDate(plan.until)}`;

  return (
    <View style={{ flex: 1, backgroundColor: W.field }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: BAR + bottom + 28 }}>
        {here ? <Stage director={director} set="ROOM" look={{ ...look, plain: true }} cast={cast} width={width} height={strip} floor={34} clear={top + 4} active={active} /> : <View style={{ height: strip, backgroundColor: C.pale }} />}
        <T k="title" c={look.night && here ? C.white : C.ink} style={{ position: 'absolute', top: top + 8, left: pad }}>Profile</T>

        <NameTag active={active} width={width} />

        <View style={{ paddingHorizontal: pad }}>
          <Row gap={0} style={{ marginTop: 14, marginBottom: 4, alignItems: 'flex-start' }}>
            {[[beats.toLocaleString(), beats === 1 ? 'beat read' : 'beats read'], [minutes(ms).replace('under a minute', '0 min'), 'with a book'], [String(care.streak), care.streak === 1 ? 'day in a row' : 'days in a row']].map(([n, l]) => <View key={l} style={{ flex: 1, alignItems: 'center' }}><T k="head">{n}</T><T k="small" c={W.soft}>{l}</T></View>)}
          </Row>

          <Section title="Your week" right={<Btn small kind="quiet" label="Every day" onPress={showEveryDay} style={{ marginBottom: -8, marginRight: -12 }} />} />
          <Card edge={W.edge}><Week width={w - 32} /></Card>

          <Section title="Badges" />
          <Card edge={W.edge}><Badges width={w - 32} /></Card>

          <Section title="Daily goal" />
          <Card edge={W.edge}>
            <Row gap={8}>{RULES.goals.map((g) => <Choice key={g} on={reader.goal === g} label={`${g} beats a day, about ${minutes(g * AVERAGE_BEAT_MS)}`} onPress={() => { s.reader_({ goal: g }); void planAhead(); }}><T k="head">{g}</T><T k="tiny" c={SOFT}>{minutes(g * AVERAGE_BEAT_MS)}</T></Choice>)}</Row>
            <T k="small" c={SOFT} style={{ marginTop: 10 }}>{RULES.safeBeats} beats always keep {cat.name} safe. The goal is what fills her belly and grows your streak.</T>
          </Card>

          <Section title="Notifications" />
          <Card edge={W.edge} pad={0}>
            <View style={styles.in}>
              <Line icon="bell" title="Let her reach you" note="Once a day at most, and only when she needs you" right={<Toggle label="Notifications" on={prefs.push} onPress={notify} />} />
              <Line icon="moon" title="Quiet hours" note="Nothing is sent between these" last />
              <Row gap={8} style={{ paddingBottom: 14, paddingLeft: 34 }}><Chip bg={W.chip} label={`From ${hourName(prefs.quiet.from)}`} onPress={() => openSheet(<HourSheet edge="from" />)} /><Chip bg={W.chip} label={`Until ${hourName(prefs.quiet.to)}`} onPress={() => openSheet(<HourSheet edge="to" />)} /></Row>
            </View>
          </Card>

          <Section title="Vibration" />
          <Card edge={W.edge} pad={0}><View style={styles.in}><Line icon="buzz" title="Feel her move" note={reader.child ? 'A light tap when you touch her, softer in child mode' : 'A light tap when you touch her, and a slow pulse when she purrs'} last right={<Toggle label="Vibration" on={prefs.buzz} onPress={() => { s.prefs_({ buzz: !prefs.buzz }); if (!prefs.buzz) buzz('double'); }} />} /></View></Card>

          <Section title="Sound" />
          <Card edge={W.edge} pad={0}><View style={styles.in}><Line icon="sound" title="Hear her world" note="Pages, rain and purring. Your silent switch and your own music always win." last right={<Toggle label="Sound" on={prefs.sound} onPress={() => { s.prefs_({ sound: !prefs.sound }); if (!prefs.sound) play('chime'); }} />} /></View></Card>

          <Section title="Comfort" />
          <Card edge={W.edge} pad={0}>
            <View style={styles.in}>
              <Line icon="text" title="Text size" note={SIZES[prefs.text]} last />
              <Row gap={8} style={{ paddingBottom: 14 }}>{SIZES.map((name, i) => <Choice key={name} on={prefs.text === i} label={`${name} text`} onPress={() => s.prefs_({ text: i })}><T style={{ fontFamily: F.read, fontSize: 15 + i * 4.5, lineHeight: 34 }} maxFontSizeMultiplier={1}>Aa</T></Choice>)}</Row>
              <View style={styles.rule} />
              <Line icon="cat" title="Hold still" note="She keeps one pose. This follows your phone’s reduced motion setting too." right={<Toggle label="Hold still" on={prefs.still} onPress={() => s.prefs_({ still: !prefs.still })} />} />
              <Line icon="cloud" title="Her weather" note={weather} last onPress={() => forParent(() => openSheet(<WeatherSheet />), 'A parent chooses where she lives.')} />
            </View>
          </Card>

          <Section title="Child mode" />
          <Card edge={W.edge} pad={0}><View style={styles.in}><Line icon="child" title="For readers of 14 and under" note={reader.child ? 'On. No shelter fees, and she always comes home.' : 'No shelter fees, and she always comes home'} last right={<Toggle label="Child mode" on={reader.child} onPress={child} />} /></View></Card>

          <Section title="Your plan" />
          <Card edge={W.edge} pad={0}>
            <View style={styles.in}>
              <Line icon="spark" title={plan.kind === 'none' ? 'No plan' : plan.kind === 'trial' ? 'Trial' : PLANS[plan.kind].name} note={planLine} onPress={() => useNav.getState().show({ id: 'plans' })} />
              {(plan.kind === 'reader' || plan.kind === 'plus') && !plan.cancelled && <Line icon="close" title="Stop renewing" note={SIMULATED ? 'In this test version, it stops right here' : 'Opens your phone’s store settings'} onPress={() => forParent(() => { if (SIMULATED) { s.cancelPlan(); say(`${cat.name} stays awake until ${longDate(plan.until)}`); } else openStore(); })} />}
              <Line icon="download" title="Restore purchases" last onPress={async () => say((await restore()) === 'restored' ? 'Your plan is back' : 'There was nothing to restore')} />
            </View>
          </Card>

          <Section title="Your data" />
          <Card edge={W.edge} pad={0}>
            <View style={styles.in}>
              <Line icon="save" title="Save a backup" note="One file with her, your books and notes. Take it to a new phone." onPress={() => void saveBackup()} />
              <Line icon="up" title="Bring a backup back" onPress={() => void bringBack()} />
              <Line icon="note" title="Export notes and words" note="Plain text, sorted by book" onPress={() => void exportNotes()} />
              <Line icon="trash" title="Delete everything" last onPress={() => forParent(() => openSheet(<DeleteSheet />))} />
            </View>
          </Card>

          <Section title="About" />
          <Card edge={W.edge} pad={0}>
            <View style={styles.in}>
              <Line icon="help" title="Help" onPress={() => openSheet(<Help />)} />
              {PRIVACY !== '' && <Line icon="lock" title="Privacy policy" onPress={() => forParent(() => visit(PRIVACY))} />}
              {TERMS !== '' && <Line icon="note" title="Terms of use" onPress={() => forParent(() => visit(TERMS))} />}
              <Line icon="words" title="How billi uses AI" last={!SIMULATED} onPress={() => openSheet(<AboutAI />)} />
              {SIMULATED && <Line icon="skip" title="Preview tools" note="Skip days, change the weather, see every moment" last onPress={() => useNav.getState().show({ id: 'tools' })} />}
            </View>
          </Card>
          <T k="small" center c={W.soft} style={{ marginTop: 26 }}>billi, from बिल्ली, the Hindi word for cat</T>
        </View>
      </ScrollView>
      <BarStrip color={W.bar} edge={W.edge} />
    </View>
  );
}

function Choice({ on, label, onPress, children }: { on: boolean; label: string; onPress: () => void; children: ReactNode }) {
  return <Pressable accessibilityRole="radio" accessibilityLabel={label} aria-checked={on} onPress={onPress} style={[styles.choice, on && { backgroundColor: C.amber[2], borderColor: C.mustard }]}>{children}</Pressable>;
}

/** The reader wears the same tag as the cat. */
function NameTag({ active, width }: { active: boolean; width: number }) {
  const { reader, cat } = useBilli(), still = useStill(), at = useRef(new Animated.Value(0)).current, w = 232, h = 128, size = reader.name.length <= 10 ? 30 : reader.name.length <= 16 ? 24 : 19;
  useEffect(() => {
    if (!active || still) { at.setValue(0); return; }
    at.setValue(1);
    Animated.spring(at, { toValue: 0, friction: 2.6, tension: 22, useNativeDriver: true }).start();
  }, [active, still, at]);
  return (
    <View style={{ height: h + 30, alignItems: 'center' }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 20, backgroundColor: C.collar }}><View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 4, backgroundColor: '#74251A' }} /></View>
      <Animated.View style={{ marginTop: 6, width: w, height: h + 18, transformOrigin: 'top', transform: [{ rotate: at.interpolate({ inputRange: [-1, 1], outputRange: ['-7deg', '7deg'] }) }] }}>
        <Pressable accessibilityRole="button" accessibilityLabel={reader.name ? `Your name: ${reader.name}. Change it.` : 'Add your name'} onPress={() => openSheet(<NameSheet />)} style={{ flex: 1 }}>
          <Svg width={w} height={h + 18} viewBox={`0 0 ${w} ${h + 18}`} style={StyleSheet.absoluteFill}>
            <Circle cx={w / 2} cy={13} r={10} fill="none" stroke="#8A6A2C" strokeWidth={4} />
            <Path d={`M0 34Q0 18 16 18L${w - 16} 18Q${w} 18 ${w} 34L${w} ${h - 22}Q${w} ${h + 3} ${w / 2} ${h + 18}Q0 ${h + 3} 0 ${h - 22}Z`} fill="#A97F32" />
            <Path d={`M0 32Q0 16 16 16L${w - 16} 16Q${w} 16 ${w} 32L${w} ${h - 26}Q${w} ${h - 1} ${w / 2} ${h + 14}Q0 ${h - 1} 0 ${h - 26}Z`} fill={C.brass} />
            <Path d={`M22 26L58 26L30 54Q22 62 14 60L12 36Q12 26 22 26Z`} fill="#D9B566" opacity={0.55} />
            <Path d={`M${w / 2 - 34} ${h - 14}L${w / 2 + 34} ${h - 15}M${w / 2 - 34} ${h - 5}L${w / 2 + 16} ${h - 6}`} stroke="#9C7630" strokeWidth={3} strokeLinecap="round" fill="none" />
          </Svg>
          <View style={{ paddingTop: 32, paddingHorizontal: 18, alignItems: 'center' }}>
            <T k="title" numberOfLines={1} style={{ fontSize: reader.name ? size : 22, lineHeight: 38 }} maxFontSizeMultiplier={1.1}>{reader.name || 'Add your name'}</T>
            <T k="small" center numberOfLines={2} maxFontSizeMultiplier={1.1} style={{ lineHeight: 18 }}>{`${cat.name}’s reader since ${new Date(`${cat.met}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`}</T>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  in: { paddingHorizontal: 16 },
  rule: { height: 1.5, backgroundColor: '#F0E6CF' },
  choice: { flex: 1, minHeight: 58, borderRadius: 16, borderWidth: 2.5, borderColor: '#E6DCC2', alignItems: 'center', justifyContent: 'center', paddingVertical: 6 },
});
