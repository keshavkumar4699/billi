import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { daysBetween } from '../care/engine';
import { ZOOM } from '../care/stage';
import type { StickerName } from '../cat/stickers';
import { PLANS, SIMULATED, buy, restore } from '../services/billing';
import { today } from '../services/clock';
import { PRIVACY, TERMS, visit } from '../services/links';
import { useBilli } from '../state/store';
import { useNav } from '../state/nav';
import { C, F, R, WORLD } from '../theme';
import { useCast, useDirector } from '../ui/cast';
import { useBox } from '../ui/frame';
import { forParent } from '../ui/gate';
import { Btn, Card, Edge, IconBtn, Place, Row, T, Tick } from '../ui/kit';
import { say } from '../ui/sheet';
import { Stage } from '../ui/Stage';
import { Sticker } from '../ui/Sticker';

const W = WORLD.profile;
export const longDate = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });

/** The price and the terms, in full, before anything is agreed. */
export function Plans() {
  const { width, height, top, bottom, side } = useBox(), director = useDirector(false), cast = useCast(), plan = useBilli((s) => s.plan), name = useBilli((s) => s.cat.name);
  const [yearly, setYearly] = useState(false), [pick, setPick] = useState<'reader' | 'plus'>(plan.kind === 'plus' ? 'plus' : 'reader'), lapsed = plan.kind === 'none', p = PLANS[pick], price = yearly ? p.year : p.month, every = yearly ? 'year' : 'month';
  useEffect(() => { director.play(lapsed ? 'N10' : 'N4'); }, [lapsed, director]);
  const high = Math.round(Math.min(top + 250, height * 0.36)), left = Math.max(0, daysBetween(today(), plan.until)), pad = R.side + side;
  const choose = async () => {
    const r = await buy({ id: `${pick}.${every}`, price, what: p.name });
    if (r === 'paid') { useBilli.getState().subscribe_(pick, yearly); useNav.getState().hide(); say(lapsed ? `${name} is awake` : `You’re on ${p.name}`); } else if (r === 'failed') say('The payment didn’t go through. Nothing was charged.');
  };
  return (
    <Place value={W}>
      <View style={{ flex: 1, backgroundColor: W.field }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: bottom + 28 }}>
          <View>
            <Stage director={director} set="ROOM" look={{ weather: 'clear', night: lapsed }} cast={{ ...cast, night: lapsed }} width={width} height={high} floor={48} zoom={ZOOM[cast.stage]} clear={top + 6} />
            <Edge width={width} to={W.field} h={18} kind="slope" style={{ position: 'absolute', left: 0, bottom: -1 }} />
          </View>
          <View style={{ paddingHorizontal: pad, paddingTop: 8, gap: 14 }}>
            <View>
              <T k="title" center>{lapsed ? `${name} is asleep` : 'Choose a plan'}</T>
              <T c={W.soft} center>{lapsed ? 'She isn’t hungry and nothing can happen to her. A plan wakes her up.' : plan.kind === 'trial' ? `Your trial has ${left === 0 ? 'its last day today' : left === 1 ? '1 day left' : `${left} days left`}.` : `You’re on ${PLANS[plan.kind as 'reader'].name}. It ${plan.cancelled ? 'ends' : 'renews'} on ${longDate(plan.until)}.`}</T>
            </View>
            {plan.kind === 'trial' && <Trial until={plan.until} left={left} name={name} />}

            <View accessibilityRole="radiogroup" style={styles.switch}>
              {([[false, 'Monthly', ''], [true, 'Yearly', '2 months free']] as const).map(([y, l, gift]) => (
                <Pressable key={l} accessibilityRole="radio" aria-checked={yearly === y} accessibilityLabel={gift ? `${l}, ${gift}` : l} onPress={() => setYearly(y)} style={[styles.half, yearly === y && { backgroundColor: C.white }]}>
                  <T k="small" style={{ fontFamily: F.bold }} c={yearly === y ? C.ink : W.soft}>{l}</T>{gift ? <View style={styles.gift}><T k="tiny" c={C.white} style={{ fontFamily: F.bold, fontSize: 11.5 }} maxFontSizeMultiplier={1.1}>{gift}</T></View> : null}
                </Pressable>
              ))}
            </View>
            {(['reader', 'plus'] as const).map((k) => {
              const q = PLANS[k], on = pick === k, n = q.digital[yearly ? 1 : 0];
              return (
                <Pressable key={k} accessibilityRole="radio" aria-checked={on} accessibilityLabel={`${q.name}, ${yearly ? q.year : q.month} a ${every}, ${n} books of your own each ${every}`} onPress={() => setPick(k)}>
                  <View style={[styles.ticket, { borderColor: on ? C.orange : C.white }]}>
                    <View style={[styles.stub, { backgroundColor: on ? '#FFE9C2' : '#F8EFD9' }]}><T k="title" maxFontSizeMultiplier={1.1}>{n}</T><T k="tiny" c={C.soft} center maxFontSizeMultiplier={1.1}>of your{'\n'}own books</T></View>
                    <View style={{ flex: 1, padding: 14, justifyContent: 'center' }}><T k="head">{q.name}</T><Row gap={5} style={{ alignItems: 'baseline', flexWrap: 'wrap' }}><T k="lead" style={{ fontSize: 19 }}>{yearly ? q.year : q.month}</T><T k="small" c={C.soft}>a {every}</T></Row></View>
                    {on && <Tick style={{ top: -10, right: -8 }} />}
                  </View>
                </Pressable>
              );
            })}
            <Card pad={14}>
              <T k="caps" c={C.soft} style={{ marginBottom: 7 }}>Both plans</T>
              {([['books', 'The whole shared shelf, as often as you like'], ['bowl', `${name} awake, fed by what you read`], ['gift', 'Everything to wear and play with, always free']] as [StickerName, string][]).map(([sign, l]) => <Row key={l} gap={10} style={{ minHeight: 40 }}><Sticker name={sign} size={32} /><T k="small" style={{ flex: 1 }}>{l}</T></Row>)}
            </Card>
            <Btn label={`${plan.kind === pick && plan.yearly === yearly ? 'Keep' : 'Choose'} ${p.name}, ${price} a ${every}`} onPress={() => forParent(() => void choose(), 'Choosing a plan costs money.')} />
            <T k="small" c={W.soft}>It renews every {every} at {price} until you cancel, which you can do at any time in your phone’s store settings. If you stop, {name} sleeps: no hunger, no fees and no loss.</T>
            {SIMULATED && <View style={{ backgroundColor: C.amber[2], borderRadius: 14, padding: 12 }}><T k="small" center style={{ fontFamily: F.semi }}>This is a test version. Nothing is charged.</T></View>}
            {(TERMS || PRIVACY) !== '' && <Row gap={0} style={{ justifyContent: 'center' }}>{TERMS !== '' && <Btn kind="quiet" small label="Terms of use" onPress={() => forParent(() => visit(TERMS))} />}{PRIVACY !== '' && <Btn kind="quiet" small label="Privacy policy" onPress={() => forParent(() => visit(PRIVACY))} />}</Row>}
            <Btn kind="quiet" small label="Restore purchases" onPress={async () => say((await restore()) === 'restored' ? 'Your plan is back' : 'There was nothing to restore')} />
          </View>
        </ScrollView>
        <IconBtn name="close" label="Close" bg={C.white} onPress={() => useNav.getState().hide()} style={{ position: 'absolute', top: top + 6, left: 14 + side }} />
      </View>
    </Place>
  );
}

/** What happens, and when, for anyone who wonders whether a trial turns into a bill. */
function Trial({ until, left, name }: { until: string; left: number; name: string }) {
  const steps: [StickerName, string, string][] = [['gift', left ? 'Today' : 'Today, the last day', 'Everything is open, and one book of your own is included.'], ['bell', longDate(until), `${name} tells you that the trial is over.`], ['lock', 'After that', 'You choose. Nothing is charged by itself.']];
  return (
    <Card pad={14}>
      {steps.map(([sign, when, what], i) => (
        <Row key={when} gap={12} style={{ alignItems: 'flex-start', paddingBottom: i < 2 ? 12 : 0 }}>
          <View style={{ alignItems: 'center' }}>{i < 2 && <View style={styles.road} />}<Sticker name={sign} size={38} /></View>
          <View style={{ flex: 1, paddingTop: 1 }}><T k="lead">{when}</T><T k="small" c={C.soft}>{what}</T></View>
        </Row>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  switch: { flexDirection: 'row', backgroundColor: '#D9C490', borderRadius: 17, padding: 4 },
  half: { flex: 1, minHeight: 44, borderRadius: 14, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center' },
  gift: { backgroundColor: C.done, borderRadius: 9, paddingHorizontal: 7, paddingVertical: 2 },
  ticket: { flexDirection: 'row', borderRadius: R.card, backgroundColor: C.white, borderWidth: 3, minHeight: 92 },
  stub: { width: 98, borderTopLeftRadius: 17, borderBottomLeftRadius: 17, alignItems: 'center', justifyContent: 'center', borderRightWidth: 2, borderRightColor: '#E4D6B5', borderStyle: 'dashed', paddingVertical: 9 },
  road: { position: 'absolute', top: 34, bottom: -18, width: 4, borderRadius: 2, backgroundColor: '#F0E2C0' },
});
