import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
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
import { C, F, R, WORLD } from '../theme';
import { useBox } from '../ui/frame';
import { forParent } from '../ui/gate';
import { Card, Chevron, Chip, Edge, Line, Place, Row, Section, StickerBtn, T, Toggle } from '../ui/kit';
import { Logo } from '../ui/Logo';
import { BAR, BarStrip } from '../ui/Pager';
import { openSheet, say } from '../ui/sheet';
import { Face, Sticker } from '../ui/Sticker';
import { longDate } from './Plans';
import { Badges } from './profile/Badges';
import { LibraryCard } from './profile/LibraryCard';
import { AboutAI, DeleteSheet, Help, HourSheet, WeatherSheet, bringBack, exportNotes, hourName, openStore, saveBackup } from './profile/Sheets';
import { showEveryDay } from './profile/Week';

const W = WORLD.profile, LOW = '#E2CD9B';
const SIZES = ['Small', 'Medium', 'Large', 'Very large'];

/** The reader's own page: a library card, the days they kept, and how everything should behave. */
export function Profile({ active }: { active: boolean }) {
  const { width, top, bottom, side } = useBox(), s = useBilli(), { reader, prefs, plan, care, cat } = s, pad = R.side + side, w = width - pad * 2, scroll = useRef<ComponentRef<typeof ScrollView>>(null), [setY, putY] = useState(0);

  const notify = async () => {
    if (prefs.push) { s.prefs_({ push: false }); void planAhead(); return; }
    if (Platform.OS === 'web') { say('Notifications work in the phone app'); return; }
    if (await askToNotify()) { s.prefs_({ push: true }); void planAhead(); } else say('Allow notifications for billi in your phone’s settings first');
  };
  const child = () => { const on = !reader.child; if (on) { s.reader_({ child: true }); if (prefs.weather === 'live') s.prefs_({ weather: 'seasons' }); void planAhead(); say('Child mode is on'); } else forParent(() => { s.reader_({ child: false }); void planAhead(); say('Child mode is off'); }, 'Turning off child mode brings back shelter fees.'); };
  const weather = prefs.weather === 'live' ? 'The same as yours' : prefs.weather === 'region' ? REGIONS.find((r) => r.id === prefs.region)!.name : 'Seasons of her own';
  const planLine = plan.kind === 'none' ? `${cat.name} is asleep until you choose one` : plan.kind === 'trial' ? `Free trial until ${longDate(plan.until)}` : `${plan.cancelled ? 'Ends' : 'Renews'} on ${longDate(plan.until)}`;

  return (
    <Place value={W}>
      <View style={{ flex: 1, backgroundColor: W.field }}>
        <ScrollView ref={scroll} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: BAR + bottom + 28 }}>
          <View style={{ paddingHorizontal: pad, paddingTop: top + 8 }}>
            <Row style={{ minHeight: 50, marginBottom: 6 }}><T k="title" style={{ flex: 1 }}>{reader.name ? `${reader.name}’s card` : 'Your library card'}</T><StickerBtn name="gear" label="Settings" size={42} tilt={6} onPress={() => scroll.current?.scrollTo({ y: setY - top - 8, animated: true })} /></Row>
            <LibraryCard active={active} width={w} />
            <Card onPress={showEveryDay} label={`${care.streak} ${care.streak === 1 ? 'day' : 'days'} in a row. Your longest run is ${care.bestStreak}. See every day.`} round={22} style={{ marginTop: 14 }}>
              <Row gap={14}>
                <Sticker name={care.streak ? 'sun' : 'sunOff'} size={58} tilt={-6} />
                <View style={{ flex: 1 }}>
                  <Row gap={7} style={{ alignItems: 'baseline' }}><T k="title" c="#7A5A12">{care.streak}</T><T k="lead" c="#7A5A12">day streak</T></Row>
                  <T c={C.soft}>{care.bestStreak > care.streak ? `Longest: ${care.bestStreak} days` : care.streak ? 'Your longest yet' : 'It starts with one full belly'}</T>
                </View>
                <Chevron />
              </Row>
            </Card>
          </View>

          <Edge width={width} to={LOW} h={20} kind="slope" style={{ marginTop: 18 }} />
          <View style={{ backgroundColor: LOW, paddingHorizontal: pad, paddingTop: 12, paddingBottom: 26 }}>
            <T k="head" style={{ marginBottom: 12 }}>{reader.name ? `${reader.name}’s collection` : 'Your collection'}</T>
            <Badges width={w} />
          </View>
          <Edge width={width} to={W.field} from={LOW} h={20} kind="slope" />

          <View onLayout={(e) => putY(e.nativeEvent.layout.y)} style={{ paddingHorizontal: pad }}>
            <Section title="Daily goal" />
            <Card>
              <Row gap={9}>{RULES.goals.map((g) => <Choice key={g} on={reader.goal === g} label={`${g} beats a day, about ${minutes(g * AVERAGE_BEAT_MS)}`} onPress={() => { s.reader_({ goal: g }); void planAhead(); }}><T k="title" maxFontSizeMultiplier={1.1}>{g}</T><T k="tiny" c={C.soft}>about {minutes(g * AVERAGE_BEAT_MS)}</T></Choice>)}</Row>
              <T k="small" c={C.soft} style={{ marginTop: 11 }}>{RULES.safeBeats} beats always keep {cat.name} safe. The goal is what fills her belly and grows your streak.</T>
            </Card>

            <Group title="Notifications">
              <Line sticker="bell" title="Let her reach you" note="Once a day at most, and only when she needs you" right={<Toggle label="Notifications" on={prefs.push} onPress={notify} />} />
              <Line sticker="moon" title="Quiet hours" note="Nothing is sent between these" last />
              <Row gap={8} style={{ paddingBottom: 14, paddingLeft: 48 }}><Chip label={`From ${hourName(prefs.quiet.from)}`} onPress={() => openSheet(<HourSheet edge="from" />, { sticker: 'moon' })} /><Chip label={`Until ${hourName(prefs.quiet.to)}`} onPress={() => openSheet(<HourSheet edge="to" />, { sticker: 'sunny' })} /></Row>
            </Group>

            <Group title="Vibration"><Line sticker="buzz" title="Feel her move" note={reader.child ? 'A light tap when you touch her, softer in child mode' : 'A light tap when you touch her, and a slow pulse when she purrs'} last right={<Toggle label="Vibration" on={prefs.buzz} onPress={() => { s.prefs_({ buzz: !prefs.buzz }); if (!prefs.buzz) buzz('double'); }} />} /></Group>

            <Group title="Sound"><Line sticker="sound" title="Hear her world" note="Pages, rain and purring. Your silent switch and your own music always win." last right={<Toggle label="Sound" on={prefs.sound} onPress={() => { s.prefs_({ sound: !prefs.sound }); if (!prefs.sound) play('chime'); }} />} /></Group>

            <Group title="Comfort">
              <Line sticker="words" title="Text size" note={SIZES[prefs.text]} last />
              <Row gap={9} style={{ paddingBottom: 14, borderBottomWidth: 1.5, borderBottomColor: '#F3EAD5' }}>{SIZES.map((name, i) => <Choice key={name} on={prefs.text === i} label={`${name} text`} onPress={() => s.prefs_({ text: i })}><T style={{ fontFamily: F.read, fontSize: 15 + i * 4.5, lineHeight: 34 }} maxFontSizeMultiplier={1}>Aa</T></Choice>)}</Row>
              <Line art={<Face id={cat.id} size={36} />} title="Hold still" note="She keeps one pose. This follows your phone’s reduced motion setting too." right={<Toggle label="Hold still" on={prefs.still} onPress={() => s.prefs_({ still: !prefs.still })} />} />
              <Line sticker="sunny" title="Her weather" note={weather} last onPress={() => forParent(() => openSheet(<WeatherSheet />, { sticker: 'sunny' }), 'A parent chooses where she lives.')} />
            </Group>

            <Group title="Child mode"><Line sticker="child" title="For readers of 14 and under" note={reader.child ? 'On. No shelter fees, and she always comes home.' : 'No shelter fees, and she always comes home'} last right={<Toggle label="Child mode" on={reader.child} onPress={child} />} /></Group>

            <Group title="Your plan">
              <Line sticker="plan" title={plan.kind === 'none' ? 'No plan' : plan.kind === 'trial' ? 'Trial' : PLANS[plan.kind].name} note={planLine} onPress={() => useNav.getState().show({ id: 'plans' })} />
              {(plan.kind === 'reader' || plan.kind === 'plus') && !plan.cancelled && <Line sticker="clock" title="Stop renewing" note={SIMULATED ? 'In this test version, it stops right here' : 'Opens your phone’s store settings'} onPress={() => forParent(() => { if (SIMULATED) { s.cancelPlan(); say(`${cat.name} stays awake until ${longDate(plan.until)}`); } else openStore(); })} />}
              <Line sticker="shop" title="Restore purchases" last onPress={async () => say((await restore()) === 'restored' ? 'Your plan is back' : 'There was nothing to restore')} />
            </Group>

            <Group title="Your data">
              <Line sticker="box" title="Save a backup" note="One file with her, your books and notes. Take it to a new phone." onPress={() => void saveBackup()} />
              <Line sticker="out" title="Bring a backup back" onPress={() => void bringBack()} />
              <Line sticker="note" title="Export notes and words" note="Plain text, sorted by book" onPress={() => void exportNotes()} />
              <Line sticker="trash" title="Delete everything" last onPress={() => forParent(() => openSheet(<DeleteSheet />, { sticker: 'trash' }))} />
            </Group>

            <Group title="About">
              <Line sticker="help" title="Help" onPress={() => openSheet(<Help />, { sticker: 'help' })} />
              {PRIVACY !== '' && <Line sticker="lock" title="Privacy policy" onPress={() => forParent(() => visit(PRIVACY))} />}
              {TERMS !== '' && <Line sticker="page" title="Terms of use" onPress={() => forParent(() => visit(TERMS))} />}
              <Line sticker="star" title="How billi uses AI" last={!SIMULATED} onPress={() => openSheet(<AboutAI />, { sticker: 'star' })} />
              {SIMULATED && <Line sticker="film" title="Preview tools" note="Skip days, change the weather, see every moment" last onPress={() => useNav.getState().show({ id: 'tools' })} />}
            </Group>
            <View style={{ alignItems: 'center', marginTop: 30, gap: 6 }}><Logo width={92} /><T k="small" center c={W.soft}>from बिल्ली, the Hindi word for cat</T></View>
          </View>
        </ScrollView>
        <BarStrip color={W.bar} />
      </View>
    </Place>
  );
}

const Group = ({ title, children }: { title: string; children: ReactNode }) => <><Section title={title} /><Card pad={0}><View style={{ paddingHorizontal: 14 }}>{children}</View></Card></>;

function Choice({ on, label, onPress, children }: { on: boolean; label: string; onPress: () => void; children: ReactNode }) {
  return <Pressable accessibilityRole="radio" accessibilityLabel={label} aria-checked={on} onPress={onPress} style={[styles.choice, on && { backgroundColor: C.amber[2], borderColor: C.orange }]}>{children}</Pressable>;
}

const styles = StyleSheet.create({
  choice: { flex: 1, minHeight: 62, borderRadius: R.tile, borderWidth: 3, borderColor: '#F6EAD0', backgroundColor: '#F6EAD0', alignItems: 'center', justifyContent: 'center', paddingVertical: 7 },
});
