import { memo, useEffect, useId, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { G } from 'react-native-svg';
import type { Genre } from '../books/types';
import { ZOOM } from '../care/stage';
import type { CatId } from '../cat/cats';
import { group, type Art } from '../cat/draw';
import { flat } from '../cat/flat';
import { LANDS, TILE, atNight } from '../cat/lands';
import { compose, idle, sample } from '../cat/player';
import { drawCat, type Item } from '../cat/puppet';
import { SCENES } from '../cat/scenes';
import { camp, camping, walking } from '../cat/walk';
import { Grain } from './Grain';
import { Paper } from './Paper';
import { Picture, STAGE_W, useKept, useTicks } from './Stage';

/** Too hungry or too poorly to walk on, she waits by the path just as she waits in her room. */
function low(id: 'S2' | 'S3' | 'W10', t: number, cast: { cat: CatId; stage: number; wear: Item[] }): Art {
  const { frame } = sample(SCENES[id], t % SCENES[id].length);
  return compose({ ...frame, cat: idle(frame.cat, t, 0) }, cast, t, id).art;
}

/** How far the path moves under her in a second, in drawing units. It matches her stride. */
const PACE = 76;
const SPEED = { far: 0.22, mid: 0.5, near: 1, front: 1.35 } as const;

/** One strip of scenery that slides past and starts again without a seam. */
const Layer = memo(function Layer({ art: one, speed, run, scale, height, floor, view }: { art: Art; speed: number; run: boolean; scale: number; height: number; floor: number; view: number }) {
  const x = useRef(new Animated.Value(0)).current, at = useRef(0), id = useId().replace(/[^a-zA-Z0-9]/g, ''), wide = TILE + view;
  // One drawing reaches past a phone. A wider screen gets it again, a tile further on.
  const art = useMemo<Art>(() => flat(view > 740 ? [group(one), ...Array.from({ length: Math.ceil((view - 740) / TILE) }, (_, i) => group(one, `translate(${TILE * (i + 1)} 0)`))] : one), [one, view]);
  useEffect(() => {
    if (!run) return;
    let on = true;
    const full = (TILE / (PACE * speed)) * 1000;
    const go = (from: number) => {
      x.setValue(from);
      Animated.timing(x, { toValue: 1, duration: (1 - from) * full, easing: Easing.linear, useNativeDriver: true, isInteraction: false }).start(({ finished }) => { if (finished && on) go(0); });
    };
    go(at.current);
    return () => { on = false; x.stopAnimation((v) => { at.current = v >= 1 ? 0 : v; }); };
  }, [run, speed, x]);
  return (
    <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: wide * scale, height, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, -TILE * scale] }) }] }}>
      <Svg width={wide * scale} height={height} viewBox={`0 ${-(height - floor) / scale} ${wide} ${height / scale}`}><Paper art={art} id={id} /></Svg>
    </Animated.View>
  );
});

const Her = memo(function Her({ art, id, view, width, height }: { art: Art; id: string; view: string; width: number; height: number }) {
  return <Svg width={width} height={height} viewBox={view} style={StyleSheet.absoluteFill}><G><Paper art={art} id={id} /></G></Svg>;
});

/** On a low, wide screen the camera steps back until this much of the land shows above the path. */
const HEAD_ROOM = 205;

type Props = {
  genre: Genre; width: number; height: number;
  /** How much ground shows below her feet, in points. */
  floor?: number;
  cat: { id: CatId; stage: number; wear: Item[] };
  /** What she is doing. Nobody is there while she is at the shelter. */
  doing: 'walk' | 'camp' | 'sleep' | 'away' | 'S2' | 'S3' | 'W10';
  active: boolean; still: boolean; night: boolean;
};

/** A land, with her somewhere along the path. */
export function LandView({ genre, width, height, floor = 78, cat, doing, active, still, night }: Props) {
  const land = night ? atNight(LANDS[genre]) : LANDS[genre], scale = Math.min(width / STAGE_W, (height - floor) / HEAD_ROOM), wide = width / scale, id = useId().replace(/[^a-zA-Z0-9]/g, ''), t = useTicks(active && !still && doing !== 'away');
  const art = useMemo(() => ({ still: land.still(), far: land.far(), mid: land.mid(), near: land.near(), front: land.front() }), [land]);
  const run = active && !still && doing === 'walk', view = `${-wide / 2} ${-(height - floor) / scale} ${wide} ${height / scale}`, z = ZOOM[cat.stage];
  const look = { stage: cat.stage, wear: doing === 'walk' ? [...cat.wear, 'pack' as const] : cat.wear };
  const her = useKept(doing === 'away' ? [] : doing === 'walk' ? [group(drawCat(cat.id, walking(still ? 0.25 : t), look), `translate(-34 16) scale(${z})`)]
    : doing !== 'camp' && doing !== 'sleep' ? [group(low(doing, still ? SCENES[doing].keys[4].t : t, { cat: cat.id, stage: cat.stage, wear: cat.wear }), `translate(-6 18) scale(${z * 0.96})`)]
    : [group([...camp(still ? 0 : t, cat.id), ...drawCat(cat.id, doing === 'sleep' ? { ...camping(t), eye: 0, joy: 0 } : camping(t), look)], `translate(-10 18) scale(${0.5 + z * 0.5})`)]);
  return (
    <View pointerEvents="none" style={{ width, height, overflow: 'hidden', backgroundColor: land.sky }}>
      <View style={StyleSheet.absoluteFill}><Picture art={art.still} view={view} width={width} height={height} /></View>
      <Layer key={`${genre}f`} art={art.far} speed={SPEED.far} run={run} scale={scale} height={height} floor={floor} view={wide} />
      <Layer key={`${genre}m`} art={art.mid} speed={SPEED.mid} run={run} scale={scale} height={height} floor={floor} view={wide} />
      <Layer key={`${genre}n`} art={art.near} speed={SPEED.near} run={run} scale={scale} height={height} floor={floor} view={wide} />
      <Her art={her} id={id} view={view} width={width} height={height} />
      <Layer key={`${genre}x`} art={art.front} speed={SPEED.front} run={run} scale={scale} height={height} floor={floor} view={wide} />
      <Grain />
    </View>
  );
}

/** A small view of a land, for postcards and the atlas. */
export const Postcard = memo(function Postcard({ genre, width, height, from = 0, faded }: { genre: Genre; width: number; height: number; from?: number; faded?: boolean }) {
  const land = LANDS[genre], unit = 470 / width;
  const art = useMemo(() => [group(land.still(), 'translate(235 40)'), ...[land.far(), land.mid(), land.near()].map((a) => group(a, `translate(${-from} 0)`))], [land, from]);
  return <View pointerEvents="none" style={{ width, height, backgroundColor: land.sky, overflow: 'hidden', opacity: faded ? 0.3 : 1 }}><Picture art={art} view={`0 ${-(height * unit) + 46} 470 ${height * unit}`} width={width} height={height} /></View>;
});
