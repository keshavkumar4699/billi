import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { daysBetween } from '../care/engine';
import { PLANS, SIMULATED, buy, restore } from '../services/billing';
import { today } from '../services/clock';
import { PRIVACY, TERMS, visit } from '../services/links';
import { useBilli } from '../state/store';
import { useNav } from '../state/nav';
import { C, F, WORLD } from '../theme';
import { useCast, useDirector } from '../ui/cast';
import { useBox } from '../ui/frame';
import { forParent } from '../ui/gate';
import { Icon } from '../ui/icons';
import { Btn, Chip, IconBtn, Row, T } from '../ui/kit';
import { say } from '../ui/sheet';
import { Stage } from '../ui/Stage';
import { ZOOM } from '../care/stage';

const W = WORLD.profile;
export const longDate = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });

/** The price and the terms, in full, before anything is agreed. */
export function Plans() {
  const { width, top, bottom, side } = useBox(), director = useDirector(false), cast = useCast(), plan = useBilli((s) => s.plan), name = useBilli((s) => s.cat.name);
  const [yearly, setYearly] = useState(false), [pick, setPick] = useState<'reader' | 'plus'>(plan.kind === 'plus' ? 'plus' : 'reader'), lapsed = plan.kind === 'none', p = PLANS[pick], price = yearly ? p.year : p.month, every = yearly ? 'year' : 'month';
  useEffect(() => { director.play(lapsed ? 'N10' : 'N4'); }, [lapsed, director]);
  const high = top + 220, left = Math.max(0, daysBetween(today(), plan.until));
  const choose = async () => {
    const r = await buy({ id: `${pick}.${every}`, price, what: p.name });
    if (r === 'paid') { useBilli.getState().subscribe_(pick, yearly); useNav.getState().hide(); say(lapsed ? `${name} is awake` : `You’re on ${p.name}`); } else if (r === 'failed') say('The payment didn’t go through. Nothing was charged.');
  };
  return (
    <View style={{ flex: 1, backgroundColor: W.chip }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: bottom + 28 }}>
        <Stage director={director} set="ROOM" look={{ weather: 'clear', night: lapsed }} cast={{ ...cast, night: lapsed }} width={width} height={high} floor={40} zoom={ZOOM[cast.stage]} clear={top + 6} />
        <View style={{ padding: 20, paddingHorizontal: 20 + side, gap: 14 }}>
          <View>
            <T k="title">{lapsed ? `${name} is asleep` : 'Choose a plan'}</T>
            <T c={W.soft}>{lapsed ? 'She isn’t hungry and nothing can happen to her. A plan wakes her up.' : plan.kind === 'trial' ? `Your trial has ${left === 0 ? 'its last day today' : left === 1 ? '1 day left' : `${left} days left`}. You aren’t charged when it ends; you choose.` : `You’re on ${PLANS[plan.kind as 'reader'].name}. It ${plan.cancelled ? 'ends' : 'renews'} on ${longDate(plan.until)}.`}</T>
          </View>
          <Row gap={8}><Chip label="Monthly" on={!yearly} onPress={() => setYearly(false)} /><Chip label="Yearly, 2 months free" on={yearly} onPress={() => setYearly(true)} /></Row>
          {(['reader', 'plus'] as const).map((k) => {
            const q = PLANS[k], on = pick === k;
            return (
              <Pressable key={k} accessibilityRole="radio" aria-checked={on} accessibilityLabel={`${q.name}, ${yearly ? q.year : q.month} a ${every}`} onPress={() => setPick(k)}>
                <View style={{ borderRadius: 20, backgroundColor: C.white, borderWidth: 3, borderColor: on ? C.mustard : '#C9D1D2', padding: 16, gap: 8 }}>
                  <Row><T k="head" style={{ flex: 1 }}>{q.name}</T><T k="lead">{yearly ? q.year : q.month}<T k="small" c={W.soft}> a {every}</T></T></Row>
                  {[`${q.digital[yearly ? 1 : 0]} books of your own each ${every}`, 'The whole shared shelf', `${name} awake, with every feature`].map((l) => <Row key={l} gap={8}><Icon name="check" size={18} width={2.6} color="#9A5B0A" /><T k="small" style={{ flex: 1 }}>{l}</T></Row>)}
                </View>
              </Pressable>
            );
          })}
          <Btn label={`${plan.kind === pick && plan.yearly === yearly ? 'Keep' : 'Choose'} ${p.name}, ${price} a ${every}`} onPress={() => forParent(() => void choose(), 'Choosing a plan costs money.')} />
          <T k="small" c={W.soft}>It renews every {every} at {price} until you cancel, which you can do at any time in your phone’s store settings. If you stop, {name} sleeps: no hunger, no fees and no loss.</T>
          {SIMULATED && <View style={{ backgroundColor: C.amber[2], borderRadius: 14, padding: 12 }}><T k="small" style={{ fontFamily: F.semi }}>This is a test version. Nothing is charged.</T></View>}
          {(TERMS || PRIVACY) !== '' && <Row gap={0} style={{ justifyContent: 'center' }}>{TERMS !== '' && <Btn kind="quiet" small label="Terms of use" onPress={() => forParent(() => visit(TERMS))} />}{PRIVACY !== '' && <Btn kind="quiet" small label="Privacy policy" onPress={() => forParent(() => visit(PRIVACY))} />}</Row>}
          <Btn kind="quiet" small label="Restore purchases" onPress={async () => say((await restore()) === 'restored' ? 'Your plan is back' : 'There was nothing to restore')} />
        </View>
      </ScrollView>
      <IconBtn name="close" label="Close" bg={C.white} onPress={() => useNav.getState().hide()} style={{ position: 'absolute', top: top + 4, left: 14 }} />
    </View>
  );
}
