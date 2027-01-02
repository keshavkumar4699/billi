import { memo, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { G } from 'react-native-svg';
import type { Director } from '../cat/director';
import { keep, type Art } from '../cat/draw';
import { flat } from '../cat/flat';
import { compose, windowRain, type Cast } from '../cat/player';
import { standingHeight } from '../cat/puppet';
import { place as placed, setSky, type SetLook } from '../cat/sets';
import { SCENES, type Cam, type SetId } from '../cat/scenes';
import { Grain } from './Grain';
import { Paper } from './Paper';

/** The picture is this many units wide at rest. A grown cat is about 230 tall. */
export const STAGE_W = 560;
/** How far a bobble hat stands above her ears. */
const HAT = 8;
const FPS = 12;
/** The longest that one drawing is believed to take, in milliseconds. */
const SLOWEST = 200;
/** With motion reduced, nothing moves. This only notices when it's time for another picture. */
const CALM = { fps: 4, at: 1 };
/** Seconds that one light takes to become another: when the weather turns, and when a scene brings its own evening. */
const MELT = 1.4, FALL = 0.6;

type Props = {
  director: Director;
  set: SetId;
  look: SetLook;
  cast: Cast;
  width: number;
  height: number;
  /** How much floor shows below her feet, in points. */
  floor?: number;
  /** Shrinks the whole picture, to show more of the room. */
  zoom?: number;
  /** Points to keep free above her. The camera steps back when she is too tall for that. */
  clear?: number;
  /** Where the eye rests, in units from the middle. Only she moves; the place stays. */
  aim?: number;
  /** False stops the clock, for a tab nobody is looking at. */
  active?: boolean;
  /** Lets a scene take her to its own set, such as the front door. */
  follow?: boolean;
  /** The place without her in it. */
  hidden?: boolean;
  /** How far away she keeps, from 0 to 1. She is smaller, and a little to one side. */
  far?: number;
  /** How clearly she shows, for when words have to lie over her. */
  faint?: number;
  /** The page behind her draws the place itself (see `Scenery`). */
  clearing?: boolean;
  /** The colour of the page below. The floor runs on into it, in three flat steps. */
  into?: string;
  style?: StyleProp<ViewStyle>;
};

const Backdrop = memo(function Backdrop({ art, id, view, cam, width, height }: { art: Art; id: string; view: string; cam: string; width: number; height: number }) {
  return (
    <Svg width={width} height={height} viewBox={view} style={StyleSheet.absoluteFill}>
      <G transform={cam}><Paper art={art} id={id} /></G>
    </Svg>
  );
});

/** Everything that moves. */
const Moving = memo(function Moving({ rain, art, front, top, id, view, cam, away, width, height }: { rain: Art; art: Art; front: Art; top: Art; id: string; view: string; cam: string; away?: string; width: number; height: number }) {
  return (
    <Svg width={width} height={height} viewBox={view} style={StyleSheet.absoluteFill}>
      <G transform={cam}>
        {rain.length > 0 && <Paper art={rain} id={`${id}r`} />}
        <G transform={away}><Paper art={art} id={id} /></G>
        <Paper art={front} id={`${id}f`} />
        {top.length > 0 && <G transform={away}><Paper art={top} id={`${id}t`} /></G>}
      </G>
    </Svg>
  );
});

const camera = (c: Cam) => `scale(${c.s.toFixed(3)}) translate(${(-c.x).toFixed(1)} ${c.y.toFixed(1)})`;

/** A set with her in it, drawn on twos: 12 pictures a second. */
export function Stage({ director, set, look: daily, cast, width, height, floor = 36, zoom = 1, clear, aim = 0, active = true, follow, hidden, far = 0, faint = 1, clearing, into, style }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const still = director.still, t = useTicks(active, still ? CALM.fps : FPS), at = still ? CALM.at : t;

  const close = STAGE_W / zoom / Math.max(1, width);
  const unit = clear === undefined ? close : Math.max(close, (standingHeight(cast.cat, cast.stage) + HAT) / Math.max(1, height - floor - clear)), wide = unit * width;
  const view = `${(-wide / 2).toFixed(1)} ${(-(height - floor) * unit).toFixed(1)} ${wide.toFixed(1)} ${(height * unit).toFixed(1)}`;
  const shown = aim ? `${(aim - wide / 2).toFixed(1)}${view.slice(view.indexOf(' '))}` : view, frame = director.frame(t);
  const asked = director.scene ? SCENES[director.scene].set : null;
  const place = follow && asked && asked !== 'PAGE' && asked !== 'PLAIN' ? asked : set;
  // Some scenes play in the evening, whatever the time of day.
  const hour = place === 'ROOM' ? director.hour : undefined, look = useMemo<SetLook>(() => (hour ? { ...daily, night: true, dusk: hour === 'dusk' } : daily), [daily, hour]);
  const scenery = useMemo(() => (clearing && place === set ? EMPTY : placed(place, look)), [clearing, set, place, look.weather, look.night, look.dusk, look.plain, look.bare]);
  const now = compose(frame, hour && !cast.night ? { ...cast, night: true } : cast, at, director.scene ?? undefined, GROUND), art = useKept(now.art), top = useKept(now.top);
  const cam = camera(frame.cam), away = far > 0 && place === set ? `translate(${((place === 'PAGE' ? -34 : 84) * far).toFixed(1)} ${(place === 'PAGE' ? 0 : -15 * far).toFixed(1)}) scale(${(1 - 0.17 * far).toFixed(3)})` : undefined;
  const rain = useKept(place === 'ROOM' && look.weather === 'rain' && !look.night && !look.plain ? windowRain(at) : NONE);
  // A change of place is a short fade, not a jump.
  const cut = useRef({ place, at: -9 });
  if (cut.current.place !== place) cut.current = { place, at: t };
  const veil = Math.max(0, 1 - (t - cut.current.at) / 0.34);
  // A change of weather or light melts from the old picture into the new one.
  const mood = `${place} ${look.weather} ${hour ?? look.night}`, melt = useRef({ place, mood, hour, back: scenery.back, old: NONE, at: -9, over: MELT });
  if (melt.current.mood !== mood) melt.current = { place, mood, hour, back: NONE, old: melt.current.place === place ? melt.current.back : NONE, at: t, over: melt.current.hour === hour ? MELT : FALL };
  melt.current.back = scenery.back;
  const left = still || !melt.current.old.length ? 0 : Math.max(0, 1 - (t - melt.current.at) / melt.current.over);

  return (
    <View style={[{ width, height, backgroundColor: place === 'PAGE' ? undefined : setSky(place, look), overflow: 'hidden' }, style]} pointerEvents="none" {...named(director)}>
      {scenery.back.length > 0 && <Backdrop art={scenery.back} id={`${id}b`} view={view} cam={cam} width={width} height={height} />}
      {left > 0 && <View style={[StyleSheet.absoluteFill, { opacity: left }]}><Backdrop art={melt.current.old} id={`${id}o`} view={view} cam={cam} width={width} height={height} /></View>}
      {hidden && scenery.front.length > 0 && <Backdrop art={scenery.front} id={`${id}n`} view={view} cam="" width={width} height={height} />}
      {!hidden && <View style={[StyleSheet.absoluteFill, faint < 1 && { opacity: faint }]}><Moving rain={rain} art={art} front={scenery.front} top={top} id={id} view={shown} cam={cam} away={away} width={width} height={height} /></View>}
      {place !== 'PAGE' && <Grain />}
      {into && INTO.map(([h, opacity]) => <View key={h} style={[styles.into, { height: h, backgroundColor: into, opacity }]} />)}
      {veil > 0 && place !== 'PAGE' && <View style={[StyleSheet.absoluteFill, { backgroundColor: setSky(place, look), opacity: veil }]} />}
    </View>
  );
}

/** A place standing still behind a whole page, without her. `floor` and `zoom` work as they do for the stage in front of it. */
export const Scenery = memo(function Scenery({ set, look, width, height, floor, zoom }: { set: SetId; look: SetLook; width: number; height: number; floor: number; zoom: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, ''), unit = STAGE_W / zoom / Math.max(1, width), { back } = placed(set, look);
  return <Backdrop art={back} id={`${id}s`} view={`${((-unit * width) / 2).toFixed(1)} ${(-(height - floor) * unit).toFixed(1)} ${(unit * width).toFixed(1)} ${(unit * height).toFixed(1)}`} cam="" width={width} height={height} />;
});

/** In a browser, the tests can read which scene is playing and what lies under it. */
const named = (d: Director) => (Platform.OS === 'web' ? { dataSet: { scene: d.scene ?? 'home', under: d.under ?? '' } } : {});

/** How high each step of the page reaches into the floor, and how much of it shows. */
const INTO = [[40, 0.3], [25, 0.45], [11, 0.75]] as const;
const styles = StyleSheet.create({ into: { position: 'absolute', left: 0, right: 0, bottom: 0 } });

const NONE: Art = [], EMPTY = { back: NONE, front: NONE }, GROUND = { ground: true };
/** The drawing to show now, made of last time's parts wherever they still fit. */
export function useKept(art: Art): Art {
  const seen = useRef<Art>(NONE);
  return (seen.current = keep(seen.current, art));
}

/**
 * A clock for drawings that runs while it is being watched. The next drawing is booked once this one is done, and never
 * sooner than half as long again as this one took. So a slow phone gets fewer pictures, not late taps. A phone that
 * slept in between didn't draw slowly, so there is a longest wait.
 */
export function useTicks(active: boolean, fps = FPS): number {
  const clock = useRef(0), last = useRef(0), [n, tick] = useState(0);
  useEffect(() => {
    if (!active) { last.current = 0; return; }
    const took = last.current ? Math.min(SLOWEST, Date.now() - last.current) : 0;
    const timer = setTimeout(() => {
      const now = Date.now();
      if (last.current) clock.current += Math.min(0.3, (now - last.current) / 1000);
      last.current = now;
      tick((k) => k + 1);
    }, Math.max(1000 / fps - took, took * 1.5));
    return () => clearTimeout(timer);
  }, [active, fps, n]);
  return clock.current;
}

/** One still drawing, for icons, covers and cards, in as few parts as it takes. */
export const Picture = memo(function Picture({ art, view, width, height }: { art: Art; view: string; width: number; height: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, ''), few = useMemo(() => flat(art, view), [art, view]);
  return <Svg width={width} height={height} viewBox={view}><Paper art={few} id={id} /></Svg>;
});
