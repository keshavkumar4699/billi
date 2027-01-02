import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { G } from 'react-native-svg';
import { RULES, shelterDays, shelterFee } from '../care/engine';
import { CATS, CAT_IDS, catLabel, type CatId } from '../cat/cats';
import { idle } from '../cat/player';
import { HOME } from '../cat/pose';
import { drawCat } from '../cat/puppet';
import { NEW_CAT, SIMULATED, buy } from '../services/billing';
import { buzz } from '../services/buzz';
import { today } from '../services/clock';
import { play } from '../services/sound';
import { ITEM_NAME, LIMITS, useBilli } from '../state/store';
import { useNav } from '../state/nav';
import type { Owned } from '../state/types';
import { C, F, WORLD } from '../theme';
import { useCast, useDirector, useStill } from '../ui/cast';
import { useBox } from '../ui/frame';
import { Icon } from '../ui/icons';
import { ItemPic } from '../ui/ItemPic';
import { Belly, Btn, Card, Field, IconBtn, Row, Section, T } from '../ui/kit';
import { Paper } from '../ui/Paper';
import { closeSheet, openSheet, say } from '../ui/sheet';
import { Stage, useKept, useTicks } from '../ui/Stage';
import { plain } from './Inventory';

const W = WORLD.shop;
const SHELF: Owned[] = ['raincoat', 'scarf', 'jumper', 'bobble', 'hat', 'shades', 'ribbon', 'parasol', 'ball', 'mouse'];
const WHY: Partial<Record<Owned, string>> = { raincoat: 'For rainy days', scarf: 'For the cold', jumper: 'For deep winter', bobble: 'For the cold', hat: 'For summer', shades: 'For looking cool', ribbon: 'For no reason', parasol: 'For shade', ball: 'To chase', mouse: 'To chase' };
export const money = (n: number) => `$${n.toFixed(2)}`;

export function Shop({ to }: { to?: 'shelter' | 'adopt' }) {
  const { width, top, bottom, side } = useBox(), cast = useCast(), director = useDirector(false);
  const s = useBilli(), { care, owned, plan, reader } = s, name = s.cat.name, home = care.place === 'home';
  useEffect(() => { if (home) director.play('T2'); }, [home, director]);
  const high = top + 236, half = (width - side * 2 - 36 - 12) / 2;
  const take = (i: Owned) => { s.take(i); buzz('tap'); play('cloth'); say(`${plain(ITEM_NAME[i])} is hers now`); };
  const shelter = care.place === 'shelter' ? <ShelterCard /> : null;
  return (
    <View style={{ flex: 1, backgroundColor: W.field }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: bottom + 32 }}>
        <View style={{ height: high }}>
          <Stage director={director} set="SHOP" look={{ weather: 'clear', night: false }} cast={home ? cast : { ...cast }} width={width} height={high} floor={30} zoom={1.05} clear={top + 6} active={home} />
          {!home && <View style={[StyleSheet.absoluteFill, { backgroundColor: W.field }]}><Row style={{ flex: 1, justifyContent: 'center', alignItems: 'flex-end' }} gap={0}>{(['hat', 'ball', 'parasol'] as Owned[]).map((i) => <ItemPic key={i} item={i} size={92} />)}</Row><View style={styles.counter} /></View>}
        </View>
        <View style={{ paddingHorizontal: 18 + side, paddingTop: 16 }}>
          <T k="title">The Shop</T>
          <T c={W.soft}>Everything {home ? `for ${name}` : 'on the shelf'} is free. {home ? 'She' : 'A cat'} only needs you to read.</T>
          {to === 'shelter' && shelter}{care.place === 'gone' && <Gone />}
          {to !== 'shelter' && shelter}

          <Row gap={12} style={{ flexWrap: 'wrap', marginTop: 18 }}>
            {SHELF.map((i) => {
              const has = owned.includes(i);
              return (
                <Card key={i} edge={W.edge} pad={12} style={{ width: half }}>
                  <View style={{ alignItems: 'center' }}><ItemPic item={i} size={96} /></View>
                  <T k="lead" numberOfLines={1}>{plain(ITEM_NAME[i])}</T><T k="small" c={W.soft} numberOfLines={1}>{WHY[i]}</T>
                  {has ? <Row gap={6} style={{ height: 45, marginTop: 8, justifyContent: 'center' }}><Icon name="check" size={18} width={2.6} /><T k="small" style={{ fontFamily: F.bold }}>Hers</T></Row> : <Btn small kind="soft" label="Take it" onPress={() => take(i)} style={{ marginTop: 8 }} />}
                </Card>
              );
            })}
          </Row>

          <Section title="Books of your own" />
          <Card edge={W.edge}>
            <Row gap={14}>
              <Belly size={58} share={LIMITS[plan.kind] ? (LIMITS[plan.kind] - plan.used) / LIMITS[plan.kind] : 0}><T k="head" maxFontSizeMultiplier={1}>{Math.max(0, LIMITS[plan.kind] - plan.used)}</T></Belly>
              <View style={{ flex: 1 }}><T k="lead">{plan.kind === 'none' ? 'No plan right now' : `${Math.max(0, LIMITS[plan.kind] - plan.used)} of ${LIMITS[plan.kind]} left ${plan.kind === 'trial' ? 'in your trial' : 'this month'}`}</T><T k="small" c={W.soft}>The shared shelf is always open.</T></View>
            </Row>
            <Btn small kind="plain" label="See the plans" onPress={() => useNav.getState().show({ id: 'plans' })} style={{ marginTop: 12 }} />
          </Card>

          <Section title="From the same laboratory" note={care.place === 'gone' ? 'Five cats with the same brass tag. They live on books too.' : `Five more cats with a brass tag like ${name}’s. One cat lives with you at a time, so they wait here.`} />
        </View>
        <Shelf can={care.place === 'gone' && !reader.child} />
      </ScrollView>
      <IconBtn name="close" label="Leave the shop" bg={C.white} onPress={() => useNav.getState().hide()} style={{ position: 'absolute', top: top + 4, left: 14 }} />
    </View>
  );
}

function ShelterCard() {
  const { care, reader, cat } = useBilli(), [busy, setBusy] = useState(false), days = shelterDays(care, today()), fee = shelterFee(days), left = Math.max(0, RULES.childGoalDays - care.childGoalDays);
  const pay = async () => {
    setBusy(true);
    const r = await buy({ id: `shelter.${Math.round(fee * 100)}`, price: money(fee), what: `${days} shelter days` });
    setBusy(false);
    if (r === 'paid') { useNav.getState().go('cat'); useBilli.getState().payShelter(); } else if (r === 'failed') say('The payment didn’t go through. Nothing was charged.');
  };
  return (
    <Card edge={W.edge} style={{ marginTop: 16 }}>
      <T k="head">{cat.name} is at the shelter</T>
      {reader.child ? (
        <>
          <T style={{ marginTop: 4 }}>She’s warm and fed. Fill her belly on {left} more {left === 1 ? 'day' : 'days'} and she comes home.</T>
          <Row gap={12} style={{ marginTop: 12 }}>{Array.from({ length: RULES.childGoalDays }, (_, i) => <Belly key={i} size={46} share={i < care.childGoalDays ? 1 : i === care.childGoalDays ? care.beatsToday / reader.goal : 0}><T k="small">{i + 1}</T></Belly>)}</Row>
        </>
      ) : (
        <>
          <T style={{ marginTop: 4 }}>She’s warm and fed, and this is day {days}. She can stay for {RULES.shelterDaysMax} days, and you pay once, when you bring her home.</T>
          <Btn label={`Bring her home, ${money(fee)}`} disabled={busy} onPress={pay} style={{ marginTop: 12 }} />
          <T k="small" c={W.soft} style={{ marginTop: 8 }}>Each day adds 20 cents. It never goes above $5.99.{SIMULATED ? ' This is a test version, so nothing is charged.' : ''}</T>
        </>
      )}
    </Card>
  );
}

function Gone() {
  const last = useBilli((s) => s.past[s.past.length - 1]);
  if (!last) return null;
  return <Card edge={W.edge} style={{ marginTop: 16 }}><T k="head">{last.name}’s page is in Memory</T><T style={{ marginTop: 4 }}>Everything you read together is still there. When you’re ready, someone on this shelf would like to hear a story.</T></Card>;
}

const FIVE = CAT_IDS.filter((c) => c !== 'C2');
/** Five cats on one plank, each breathing at their own pace. */
function Shelf({ can }: { can: boolean }) {
  const { width, side } = useBox(), mine = useBilli((s) => s.cat.id), list = useMemo(() => (can ? CAT_IDS.filter((c) => c !== mine) : FIVE), [can, mine]), [pick, setPick] = useState<CatId>(list[0]), still = useStill(), t = useTicks(!still);
  const unit = Math.max(560 / width, 1.2), wide = width * unit, step = 106, h = 196;
  return (
    <View>
      <View>
        <Svg width={width} height={h} viewBox={`${-wide / 2} ${-(h - 10) * unit} ${wide} ${h * unit}`}>
          {list.map((c, i) => <G key={c} transform={`translate(${(i - 2) * step} 0) scale(0.92)`}><Sitter id={c} i={i} t={t} picked={c === pick} /></G>)}
        </Svg>
        <Row gap={0} style={[StyleSheet.absoluteFill, { paddingHorizontal: (width - (step * 5) / unit) / 2 }]}>{list.map((c) => <Pressable key={c} accessibilityRole="radio" aria-checked={c === pick} accessibilityLabel={catLabel(c)} onPress={() => { setPick(c); play('chirp'); }} style={{ flex: 1, height: h }} />)}</Row>
      </View>
      <View style={[styles.counter, { height: 18 }]} />
      <View style={{ paddingHorizontal: 18 + side, paddingTop: 14, gap: 4 }}>
        <T k="head">{catLabel(pick)}</T><T>{CATS[pick].temper}</T>
        {can && <Btn label={`Adopt, ${NEW_CAT}`} onPress={() => openSheet(<Adopt id={pick} />)} style={{ marginTop: 10 }} />}
      </View>
    </View>
  );
}

function Sitter({ id, i, t, picked }: { id: CatId; i: number; t: number; picked: boolean }) {
  return <Paper id={`s${id}`} art={useKept(drawCat(id, idle({ ...HOME, turn: picked ? 0 : (2 - i) * 0.16, ...(picked ? { eye: 1.15, earL: -3, earR: -3 } : {}) }, t, 1, i * 3), { stage: 2 }))} />;
}

function Adopt({ id }: { id: CatId }) {
  const [name, setName] = useState('');
  const go = async () => {
    if ((await buy({ id: 'cat', price: NEW_CAT, what: catLabel(id) })) !== 'paid') { say('Nothing was charged.'); return; }
    closeSheet(); useNav.getState().go('cat'); useBilli.getState().adopt(id, name.trim());
  };
  return (
    <View style={{ gap: 12 }}>
      <T k="head">What will you call her?</T>
      <Field label="Her name" value={name} onChangeText={setName} maxLength={16} autoFocus />
      <Btn label={`Take ${name.trim() || 'her'} home, ${NEW_CAT}`} disabled={!name.trim()} onPress={go} />
      {SIMULATED && <T k="small" c={W.soft}>This is a test version, so nothing is charged.</T>}
    </View>
  );
}

const styles = StyleSheet.create({ counter: { height: 30, backgroundColor: C.wood, borderTopWidth: 5, borderTopColor: '#C08B52', borderBottomWidth: 4, borderBottomColor: C.woodDark } });
