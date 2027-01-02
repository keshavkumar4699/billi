import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { G } from 'react-native-svg';
import { RULES, daysLeft, shelterDays, shelterFee } from '../care/engine';
import { CATS, CAT_IDS, catLabel, type CatId } from '../cat/cats';
import { idle } from '../cat/player';
import { HOME } from '../cat/pose';
import { drawCat } from '../cat/puppet';
import { OPENING, inOpening, openings } from '../cat/shelf';
import { NEW_CAT, SIMULATED, buy } from '../services/billing';
import { today } from '../services/clock';
import { ITEM_NAME, LIMITS, useBilli } from '../state/store';
import { useNav } from '../state/nav';
import type { Owned } from '../state/types';
import { C, F, R, WORLD } from '../theme';
import { useCast, useDirector, useStill } from '../ui/cast';
import { useBox } from '../ui/frame';
import { useLow } from '../ui/Her';
import { Icon } from '../ui/icons';
import { ItemPic } from '../ui/ItemPic';
import { Belly, Btn, Card, Field, IconBtn, Place, Row, Section, T } from '../ui/kit';
import { Paper } from '../ui/Paper';
import { closeSheet, openSheet, say } from '../ui/sheet';
import { Stage, useKept, useTicks } from '../ui/Stage';
import { Sticker } from '../ui/Sticker';
import { plain } from './inventory/Sheets';

const W = WORLD.shop;
/** Everything on these shelves is free. */
export const SHELVES: [what: string, items: Owned[]][] = [
  ['For rain and snow', ['raincoat', 'scarf', 'jumper', 'bobble']], ['For the sun, or for no reason', ['hat', 'parasol', 'shades', 'ribbon']], ['To play with', ['ball', 'mouse']],
];
export const money = (n: number) => `$${n.toFixed(2)}`;

export function Shop({ to }: { to?: 'shelter' | 'adopt' }) {
  const { width, top, bottom, side } = useBox(), cast = useCast(), director = useDirector(false);
  const s = useBilli(), { care, plan, reader } = s, name = s.cat.name, home = care.place === 'home', pad = R.side + side, w = width - pad * 2;
  const low = useLow(director, 30);
  useEffect(() => { if (home && !low) director.play('T2'); }, [home, low, director]);
  const high = top + 322, most = LIMITS[plan.kind], left = Math.max(0, most - plan.used), shelter = care.place === 'shelter' ? <ShelterCard /> : null;
  return (
    <Place value={W}>
      <View style={{ flex: 1, backgroundColor: W.field }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: bottom + 40 }}>
          <Stage director={director} set="SHOP" look={{ weather: 'clear', night: false }} cast={cast} width={width} height={high} floor={34} zoom={1.04} clear={top + 62} hidden={!home} active={home} />
          <View style={[styles.sign, { top: top - 30 }]}>
            <View style={styles.ropes}><View style={styles.rope} /><View style={styles.rope} /></View>
            <View style={styles.board}><View style={styles.face}><T k="head" c="#5F3D06" maxFontSizeMultiplier={1.15}>The Shop</T></View></View>
          </View>

          <View style={{ paddingHorizontal: pad, paddingTop: 2 }}>
            {to === 'shelter' && shelter}{care.place === 'gone' && <Gone />}
            {to !== 'shelter' && shelter}
            <T k="title">{home ? `Free for ${name}` : 'Free, as always'}</T>
            <T c={W.soft} style={{ marginBottom: 2 }}>{home ? 'She only needs you to read.' : 'A cat only needs you to read.'}</T>
            {SHELVES.map(([what, items]) => <Shelf key={what} what={what} items={items} w={w} />)}

            <Section title="Books of your own" />
            <Ticket stub={<Belly size={62} share={most ? left / most : 0}><T k="head" maxFontSizeMultiplier={1}>{left}</T></Belly>}>
              <T k="lead">{plan.kind === 'none' ? 'No plan right now' : `${left} of ${most} left ${plan.kind === 'trial' ? 'in your trial' : 'this month'}`}</T>
              <T k="small" c={C.soft}>The shared shelf is always open.</T>
              <Btn small sticker="plan" kind="soft" label="See the plans" onPress={() => useNav.getState().show({ id: 'plans' })} style={{ marginTop: 9, alignSelf: 'flex-start' }} />
            </Ticket>

            <Section title="From the same laboratory" note={care.place === 'gone' ? 'Five cats with the same brass tag. They live on books too.' : `Five more cats with a brass tag like ${name}’s. One cat lives with you at a time, so they wait here.`} />
          </View>
          <Five can={care.place === 'gone' && !reader.child} />
        </ScrollView>
        <IconBtn name="close" label="Leave the shop" bg={C.white} onPress={() => useNav.getState().hide()} style={{ position: 'absolute', top: top + 6, left: 14 + side }} />
      </View>
    </Place>
  );
}

/** Things standing on a plank. The label on its edge says what they cost, which is nothing. */
function Shelf({ what, items, w }: { what: string; items: Owned[]; w: number }) {
  const s = useBilli(), cell = Math.floor((w - 20) / 4);
  const take = (i: Owned) => { s.take(i); say(`${plain(ITEM_NAME[i])} is hers now`); };
  return (
    <View style={{ marginTop: 16 }}>
      <T k="caps" c={W.soft} style={{ marginBottom: 2, marginLeft: 4 }}>{what}</T>
      <Row gap={0} style={{ paddingHorizontal: 10, alignItems: 'flex-end', justifyContent: 'center' }}>
        {items.map((i) => {
          const has = s.owned.includes(i), called = plain(ITEM_NAME[i]);
          return <Pressable key={i} accessibilityRole="button" accessibilityLabel={has ? `${called}, hers. See it in her wardrobe.` : `Take the ${called.toLowerCase()}, free`} onPress={() => (has ? useNav.getState().show({ id: 'wardrobe', part: i === 'ball' || i === 'mouse' ? 'play' : 'clothes' }) : take(i))} style={({ pressed }) => ({ width: cell, alignItems: 'center', transform: [{ translateY: pressed ? -6 : 3 }] })}><ItemPic item={i} size={cell} /></Pressable>;
        })}
      </Row>
      <View style={styles.plank}><View style={styles.lip} /></View>
      <Row gap={0} style={{ paddingHorizontal: 10, justifyContent: 'center', marginTop: -13 }}>
        {items.map((i) => <View key={i} style={{ width: cell, alignItems: 'center' }} accessible={false}><View style={styles.label}>{s.owned.includes(i) ? <><Icon name="check" size={12} color={C.done} width={4} /><T k="tiny" c={C.done} style={{ fontFamily: F.bold }} maxFontSizeMultiplier={1.1}>Hers</T></> : <T k="tiny" style={{ fontFamily: F.bold }} maxFontSizeMultiplier={1.1}>Free</T>}</View></View>)}
      </Row>
    </View>
  );
}

/** A paper ticket: a stub on the left, and a tear line with a bite out of each end. */
export const Ticket = ({ stub, children }: { stub: ReactNode; children: ReactNode }) => (
  <Card pad={0}>
    <Row gap={0} style={{ alignItems: 'stretch' }}>
      <View style={{ width: 96, alignItems: 'center', justifyContent: 'center' }}>{stub}</View>
      <View style={{ width: 2 }}><View style={styles.tear} /><View style={[styles.bite, { top: -11 }]} /><View style={[styles.bite, { bottom: -14 }]} /></View>
      <View style={{ flex: 1, padding: 15, paddingLeft: 18 }}>{children}</View>
    </Row>
  </Card>
);

function ShelterCard() {
  const { care, reader, cat } = useBilli(), [busy, setBusy] = useState(false), days = shelterDays(care, today()), wait = daysLeft(care, today()), fee = shelterFee(days), left = Math.max(0, RULES.childGoalDays - care.childGoalDays);
  const pay = async () => {
    setBusy(true);
    const r = await buy({ id: `shelter.${Math.round(fee * 100)}`, price: money(fee), what: `${days} shelter days` });
    setBusy(false);
    if (r === 'paid') { useNav.getState().go('cat'); useBilli.getState().payShelter(); } else if (r === 'failed') say('The payment didn’t go through. Nothing was charged.');
  };
  return (
    <Card pad={18} round={24} style={{ marginBottom: 20 }}>
      <View style={{ alignItems: 'center', marginBottom: 2 }}><Sticker name="tag" size={64} tilt={-8} /></View>
      <T k="title" center>{cat.name} is at the shelter</T>
      {reader.child ? (
        <>
          <T center style={{ marginTop: 4 }}>She’s warm and fed. Fill her belly on {left} more {left === 1 ? 'day' : 'days'} and she comes home.</T>
          <Row gap={12} style={{ marginTop: 12, justifyContent: 'center' }}>{Array.from({ length: RULES.childGoalDays }, (_, i) => <Belly key={i} size={46} share={i < care.childGoalDays ? 1 : i === care.childGoalDays ? care.beatsToday / reader.goal : 0}><T k="small">{i + 1}</T></Belly>)}</Row>
        </>
      ) : (
        <>
          <T center style={{ marginTop: 4 }}>She’s warm and fed, and this is day {days}. She can wait {wait === 1 ? 'one more day' : `${wait} more days`}, and you pay once, when you bring her home.</T>
          <Btn label={`Bring her home, ${money(fee)}`} disabled={busy} onPress={pay} style={{ marginTop: 12 }} />
          <T k="small" c={C.soft} center style={{ marginTop: 9 }}>Each day adds 20 cents. It never goes above $5.99.{SIMULATED ? ' This is a test version, so nothing is charged.' : ''}</T>
        </>
      )}
    </Card>
  );
}

function Gone() {
  const last = useBilli((s) => s.past[s.past.length - 1]);
  if (!last) return null;
  return <Card pad={18} round={24} style={{ marginBottom: 20 }}><T k="title" center>{last.name}’s page is in Memory</T><T center style={{ marginTop: 4 }}>Everything you read together is still there. When you’re ready, someone on this shelf would like to hear a story.</T></Card>;
}

const LAB = CAT_IDS.filter((c) => c !== 'C2');
/** The shelf they wait on. Each has her own opening and her own tempo, and now and then they all look at you. */
function Five({ can }: { can: boolean }) {
  const { width: all, side } = useBox(), mine = useBilli((s) => s.cat.id), list = useMemo(() => (can ? CAT_IDS.filter((c) => c !== mine) : LAB), [can, mine]), [pick, setPick] = useState<CatId>(list[0]), still = useStill(), t = useTicks(!still);
  const width = all - side * 2, wide = OPENING.step * 5 + 24, h = Math.round((138 / wide) * width), at = list.indexOf(pick);
  return (
    <View>
      <View style={{ marginHorizontal: side }}>
        <Svg width={width} height={h} viewBox={`${-wide / 2} -124 ${wide} 138`}>
          <Paper id="openings" art={useMemo(() => openings(5, at), [at])} />
          {list.map((c, i) => <G key={c} transform={`translate(${(i - 2) * OPENING.step} 0)`}><Waits id={c} i={i} t={t} still={still} /></G>)}
        </Svg>
        <Row gap={0} style={[StyleSheet.absoluteFill, { paddingHorizontal: (12 / wide) * width }]}>{list.map((c) => <Pressable key={c} accessibilityRole="radio" aria-checked={c === pick} accessibilityLabel={catLabel(c)} onPress={() => setPick(c)} style={{ flex: 1, height: h }} />)}</Row>
      </View>
      <View style={{ paddingHorizontal: R.side + side, marginTop: 12 }}>
        <Card pad={14} round={24}>
          <Row gap={14}>
            <View style={styles.her}><Svg width={112} height={158} viewBox="-76 -240 152 214"><Her id={pick} t={t} still={still} /></Svg></View>
            <View style={{ flex: 1, gap: 5 }}>
              <T k="head">{catLabel(pick)}</T><T k="small" c={C.soft}>{CATS[pick].temper}</T>
              {can && <Btn small label={`Adopt, ${NEW_CAT}`} onPress={() => openSheet(<Adopt id={pick} />, { sticker: 'tag' })} style={{ marginTop: 6 }} />}
            </View>
          </Row>
        </Card>
      </View>
    </View>
  );
}
const Waits = ({ id, i, t, still }: { id: CatId; i: number; t: number; still: boolean }) => <Paper id={`w${id}`} art={useKept(inOpening(id, t, i, still))} />;
/** The one being looked at, closer. */
const Her = ({ id, t, still }: { id: CatId; t: number; still: boolean }) => <Paper id="her" art={useKept(drawCat(id, still ? { ...HOME, turn: 0 } : idle({ ...HOME, turn: 0 }, t, 1, 2), { stage: 2 }))} />;

function Adopt({ id }: { id: CatId }) {
  const [name, setName] = useState('');
  const go = async () => {
    if ((await buy({ id: 'cat', price: NEW_CAT, what: catLabel(id) })) !== 'paid') { say('Nothing was charged.'); return; }
    closeSheet(); useNav.getState().go('cat'); useBilli.getState().adopt(id, name.trim());
  };
  return (
    <View style={{ gap: 12 }}>
      <T k="title" center>What will you call her?</T>
      <Field label="Her name" value={name} onChangeText={setName} maxLength={16} autoFocus />
      <Btn label={`Take ${name.trim() || 'her'} home, ${NEW_CAT}`} disabled={!name.trim()} onPress={go} />
      {SIMULATED && <T k="small" center c={C.soft}>This is a test version, so nothing is charged.</T>}
    </View>
  );
}

const styles = StyleSheet.create({
  sign: { position: 'absolute', alignSelf: 'center', alignItems: 'center' },
  ropes: { flexDirection: 'row', justifyContent: 'space-between', width: 92, height: 42 }, rope: { width: 4, height: 42, backgroundColor: C.woodDark },
  board: { borderRadius: 13, backgroundColor: C.woodDark, paddingBottom: 4 },
  face: { borderRadius: 13, backgroundColor: '#F6DDAE', borderWidth: 3, borderColor: C.wood, paddingHorizontal: 20, paddingVertical: 5 },
  plank: { height: 17, borderRadius: 4, backgroundColor: C.wood, overflow: 'hidden' },
  lip: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 7, backgroundColor: C.woodDark },
  label: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 4, backgroundColor: C.white, paddingHorizontal: 9, paddingVertical: 3, borderBottomWidth: 2, borderBottomColor: 'rgba(31,29,23,0.16)' },
  tear: { flex: 1, borderLeftWidth: 2, borderLeftColor: '#E4D6B5', borderStyle: 'dashed', marginVertical: 10 },
  bite: { position: 'absolute', left: -10, width: 22, height: 22, borderRadius: 11, backgroundColor: W.field },
  her: { width: 112, height: 158, borderRadius: 18, backgroundColor: '#C9D6D6', overflow: 'hidden' },
});
