import { useEffect, useMemo, useRef, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { RULES, daysBetween, goalShare, shelterDays, shelterFee } from '../care/engine';
import { ZOOM } from '../care/stage';
import type { Art } from '../cat/draw';
import { PROP, drawProp } from '../cat/props';
import type { SceneId } from '../cat/scenes';
import { setArt } from '../cat/sets';
import { buzz } from '../services/buzz';
import { hour, today as dayNow } from '../services/clock';
import { play } from '../services/sound';
import { useNav } from '../state/nav';
import { skyOf, useBilli } from '../state/store';
import { C, F, R, WORLD, type World } from '../theme';
import { useCast, useDirector, useLook } from '../ui/cast';
import { useBox } from '../ui/frame';
import { Btn, Edge, Panel, Place, Plate, StickerBtn, T } from '../ui/kit';
import { BAR, BarStrip } from '../ui/Pager';
import { PathPanel } from '../ui/Trail';
import { Picture, Stage } from '../ui/Stage';
import { Companion, Growing, Hearted, Sitter, Streak, Today, WeatherCard, useVisit } from './cat/Cards';
import { Character } from './cat/Sides';
import { AGE, SKY, baseScene, canPlay, distanceOf, heartsOf, isInside, statusOf } from './cat/state';
import { money } from './Shop';

const W = WORLD.cat;
/** Slate and quiet, as at the shelter. */
const QUIET: World = { ...W, field: '#B3BDBF', edge: '#8E9B9F', soft: '#3F4B50', bar: '#A3AFB2', tab: '#C9D1D2', panel: '#56646A', groove: '#3E4A4F', tile: '#C9D1D2', glyph: '#66757A', chip: '#D3DADA' };
/** Meals and quiet days are shown once, not every time the tab opens. */
const shown = { meal: '', missed: '' };

export function CatTab({ active }: { active: boolean }) {
  const place = useBilli((s) => s.care.place);
  return place === 'home' ? <Place value={W}><AtHome active={active} /></Place> : <Place value={place === 'gone' ? W : QUIET}><Away active={active} /></Place>;
}

/** Her room. What she needs is right below it, and everything about her follows. */
function AtHome({ active }: { active: boolean }) {
  const { width, height, bottom, top, side } = useBox(), look = useLook(), cast = useCast({ night: look.night }), director = useDirector(), page = useRef<ComponentRef<typeof ScrollView>>(null), cards = useRef(0);
  const s = useBilli(), { care, cat, reader } = s, name = cat.name, sky = skyOf(s), status = statusOf(s), pad = R.side + side, n = care.beatsToday;
  const base = baseScene(s, look.night), inside = isInside(base), able = canPlay(s, base), ask = useRef<[SceneId, number] | null>(null), high = Math.round(height * 0.52) + top * 0.4;

  // The scene underneath changes first. Whatever was asked for plays on top of it.
  useEffect(() => {
    director.setBase(base);
    if (ask.current) { const [id, hold] = ask.current; ask.current = null; director.play(id, { hold }); }
  }, [base, director]);
  useEffect(() => {
    if (!active) return;
    const h = hour(), day = dayNow(), meal = h >= 7 && h < 10 ? `${day}am` : h >= 18 && h < 21 ? `${day}pm` : '', outside = base?.[0] === 'W' && base !== 'W10';
    if (care.missed > 0 && care.beatsToday === 0 && shown.missed !== day && !outside && !care.sick) { shown.missed = day; director.play('D4', { hold: 0.4 }); return; }
    if (meal && meal !== shown.meal && care.beatsToday >= RULES.safeBeats && !outside) { shown.meal = meal; director.play('S6', { hold: 1.6 }); return; }
    if (!outside && base !== 'N10' && base !== 'S3') director.play('T5');
  }, [active]);

  const show = (id: SceneId, hold = 1.2) => director.play(id, { hold, asked: true });
  const visit = useVisit((id, hold) => { page.current?.scrollTo({ y: 0, animated: true }); show(id, hold); }, able);
  const met = daysBetween(cat.met, care.day) + 1, open = (part: 'clothes' | 'play') => useNav.getState().show({ id: 'wardrobe', part });

  return (
    <View style={{ flex: 1, backgroundColor: W.field }}>
      <ScrollView ref={page} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: BAR + bottom + 30 }}>
        <View style={{ height: high }}>
          <Stage director={director} set="ROOM" look={look} cast={cast} width={width} height={high} floor={78} zoom={ZOOM[cast.stage] * 0.94} clear={top + 78} far={distanceOf(s)} active={active} follow />
          <Pressable accessibilityRole="button" accessibilityLabel={`Pet ${name}`} style={{ position: 'absolute', left: width * 0.2, right: width * 0.24, bottom: 50, height: high * 0.56 }} delayLongPress={380}
            onPress={() => { buzz('tap'); play(inside ? 'meow' : 'chirp'); if (able) show('X3', 2.4); }} onLongPress={() => { play('purr'); buzz('purr'); }} />
          <View pointerEvents="box-none" style={[styles.head, { top: top + 2, left: 8 + side, right: 8 + side }]}>
            <StickerBtn name={look.night && sky.weather === 'clear' ? 'moon' : SKY[sky.weather]} label="Her weather" words={sky.temp !== undefined ? `${Math.round(sky.temp)}°`.replace('-', '−') : undefined} over size={48} tilt={-4} onPress={() => page.current?.scrollTo({ y: cards.current - 20, animated: true })} style={{ width: 62 }} />
            <View style={{ flex: 1, paddingTop: 5 }}><Plate><View style={{ alignItems: 'center', gap: 1 }}><T k="head" c="#5F3D06" numberOfLines={1} style={{ maxWidth: width - side * 2 - 200 }}>{name}</T><Hearted n={heartsOf(s)} name={name} /></View></Plate></View>
            <StickerBtn name="hanger" label={`Dress ${name}`} words="Dress" over size={50} tilt={4} onPress={() => open('clothes')} style={{ width: 62 }} />
          </View>
          <View pointerEvents="box-none" style={{ position: 'absolute', right: 8 + side, top: top + 84, width: 62, alignItems: 'center', gap: 8 }}>
            <StickerBtn name="ball" label={`Play with ${name}`} words="Play" over size={48} tilt={-4} onPress={() => open('play')} />
            <StickerBtn name="friends" label="Companion" words="Friends" over size={50} tilt={3} onPress={visit} />
          </View>
          <Edge width={width} to={W.field} h={18} kind="slope" style={styles.edge} />
        </View>

        <View style={{ paddingHorizontal: pad, marginTop: -44, gap: R.gap }}>
          <PathPanel left={status.title} right={status.to === 'plans' ? '' : n >= reader.goal ? 'Belly full' : `${n} of ${reader.goal} beats`} share={goalShare(care, reader.goal)} start="bowlEmpty" end="bowl" cat={cat.id} wear={cat.wear}>
            <T k="small" c={C.white}>{status.line}</T>
            <Btn label={status.act} sticker={status.to === 'plans' ? 'plan' : 'read'} onPress={() => (status.to === 'plans' ? useNav.getState().show({ id: 'plans' }) : useNav.getState().go('reading'))} style={{ marginTop: 2 }} />
          </PathPanel>
          <Today />
          <View onLayout={(e) => { cards.current = high - 44 + e.nativeEvent.layout.y; }}><WeatherCard after={(id) => { ask.current = [id, 1.4]; page.current?.scrollTo({ y: 0, animated: true }); }} night={look.night} /></View>
          <Streak />
          <T k="head" c={W.text} style={{ marginTop: 14 }}>About {name}</T>
          <T c={W.soft} style={{ marginTop: -8 }}>{AGE[cast.stage]}, {met === 1 ? 'first day with you' : `${met} days with you`}</T>
          <Character />
          <Growing stage={cast.stage} ms={care.totalMs} />
          <Companion visit={visit} show={show} can={able} />
          <Sitter />
        </View>
      </ScrollView>
      <BarStrip color={W.bar} />
    </View>
  );
}

/** Her place is kept. The room has to miss her for us, and the Shop is where she can be brought home. */
function Away({ active }: { active: boolean }) {
  const { width, height, top, bottom, side } = useBox(), cast = useCast(), director = useDirector(false), s = useBilli(), { care, reader, cat } = s, days = shelterDays(care, care.day), gone = care.place === 'gone', P = gone ? W : QUIET;
  useEffect(() => { director.setBase(gone ? null : 'S4'); }, [director, gone]);
  const high = Math.round(height * 0.6), left = Math.max(0, RULES.childGoalDays - care.childGoalDays), look = useLook();
  const room = useMemo<Art>(() => [...setArt('ROOM', look).back, drawProp('cushion', { ...PROP, x: 14, s: 1.4, v: 0 }, { t: 0, cat: cat.id })], [look, cat.id]);
  const unit = Math.max(560 / width, 290 / (high - 110)), wide = width * unit, shop = (to: 'shelter' | 'adopt') => useNav.getState().show({ id: 'shop', to });
  return (
    <View style={{ flex: 1, backgroundColor: P.field }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: BAR + bottom + 24 }}>
        {gone ? <View pointerEvents="none"><Picture art={room} view={`${-wide / 2} ${-(high - 110) * unit} ${wide} ${high * unit}`} width={width} height={high} /></View>
          : <Stage director={director} set="SHELTER" look={{ weather: 'clear', night: false }} cast={cast} width={width} height={high} floor={120} clear={top + 50} active={active} follow />}
        <Edge width={width} to={P.field} h={18} kind="slope" style={[styles.edge, { bottom: undefined, top: high - 17 }]} />
        <View style={{ position: 'absolute', top: top + 8, left: 0, right: 0 }}><Plate bg={gone ? undefined : '#D3DADA'} stitch={gone ? undefined : '#6F7E83'}>{gone ? 'It’s quiet here' : <T k="head" c="#37424A" center>{cat.name} is at the shelter</T>}</Plate></View>
        <View style={{ paddingHorizontal: R.side + side, marginTop: -64, gap: R.gap }}>
          {gone ? (
            <Panel style={{ gap: 12 }}>
              <T c={C.white}>{cat.name}’s page is in Memory, with everything you read together. When you’re ready, five cats in the Shop would like to hear a story.</T>
              <Btn sticker="shop" label="Open the Shop" onPress={() => shop('adopt')} /><Btn kind="plain" sticker="diary" label={`Open ${cat.name}’s page`} onPress={() => useNav.getState().go('memory', 'past')} />
            </Panel>
          ) : reader.child ? (
            <PathPanel left={`${care.childGoalDays} of ${RULES.childGoalDays} full bellies`} right={`${left} to go`} share={(care.childGoalDays + goalShare(care, reader.goal) * (care.beatsToday < reader.goal ? 1 : 0)) / RULES.childGoalDays} start="tag" end="door" cat={cat.id}>
              <T c={C.white}>She’s safe, warm and fed. Fill her belly on {left} more {left === 1 ? 'day' : 'days'} and she comes home.</T>
              <Btn sticker="read" label={`Read for ${cat.name}`} onPress={() => useNav.getState().go('reading')} />
            </PathPanel>
          ) : (
            <Panel style={{ gap: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T k="small" c={C.white} style={{ fontFamily: F.semi }}>Day {days} at the shelter</T><T k="small" c={C.white} style={{ fontFamily: F.semi }}>{money(shelterFee(days))} today</T></View>
              <T c={C.white}>She’s safe, warm and fed. Her cushion and your place in the book are waiting.</T>
              <Btn sticker="shop" label={`Bring ${cat.name} home`} hint="Opens the Shop, where the fee is paid" onPress={() => shop('shelter')} /><Btn kind="plain" sticker="read" label="Read while she’s away" onPress={() => useNav.getState().go('reading')} />
            </Panel>
          )}
        </View>
      </ScrollView>
      <BarStrip color={P.bar} />
    </View>
  );
}

const styles = StyleSheet.create({ edge: { position: 'absolute', left: 0, bottom: -1 }, head: { position: 'absolute', flexDirection: 'row', alignItems: 'flex-start' } });
