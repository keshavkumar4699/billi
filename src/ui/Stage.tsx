import { memo, useEffect, useId, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { G } from 'react-native-svg';
import type { Director } from '../cat/director';
import { compose, windowRain, type Cast } from '../cat/player';
import { setArt, setSky, type SetLook } from '../cat/sets';
import type { Cam, SetId } from '../cat/scenes';
import { Paper } from './Paper';

/** The picture is this many units wide at rest. A grown cat is about 230 tall. */
export const STAGE_W = 560;
const FPS = 12;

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
  /** False stops the clock, for a tab nobody is looking at. */
  active?: boolean;
  style?: StyleProp<ViewStyle>;
};

const Backdrop = memo(function Backdrop({ art, id, view, cam, width, height }: { art: ReturnType<typeof setArt>['back']; id: string; view: string; cam: string; width: number; height: number }) {
  return (
    <Svg width={width} height={height} viewBox={view} style={StyleSheet.absoluteFill}>
      <G transform={cam}><Paper art={art} id={id} /></G>
    </Svg>
  );
});

const camera = (c: Cam) => `scale(${c.s.toFixed(3)}) translate(${(-c.x).toFixed(1)} ${c.y.toFixed(1)})`;

/** A set with her in it, drawn on twos: 12 pictures a second. */
export function Stage({ director, set, look, cast, width, height, floor = 36, zoom = 1, active = true, style }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const clock = useRef(0);
  const [, tick] = useState(0);
  useEffect(() => {
    if (!active) return;
    let last = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      // After a pause the clock carries on from where it was.
      clock.current += Math.min(0.25, (now - last) / 1000);
      last = now;
      tick((n) => n + 1);
    }, 1000 / FPS);
    return () => clearInterval(timer);
  }, [active]);

  const unit = (STAGE_W / zoom) / Math.max(1, width);
  const view = `${(-STAGE_W / zoom / 2).toFixed(1)} ${(-(height - floor) * unit).toFixed(1)} ${(STAGE_W / zoom).toFixed(1)} ${(height * unit).toFixed(1)}`;
  const scenery = useMemo(() => setArt(set, look), [set, look.weather, look.night]);
  const t = clock.current;
  const frame = director.frame(t);
  const { art, top } = compose(frame, cast, t, director.scene ?? undefined);
  const cam = camera(frame.cam);
  const wetWindow = set === 'ROOM' && look.weather === 'rain' && !look.night;

  return (
    <View style={[{ width, height, backgroundColor: set === 'PAGE' ? undefined : setSky(set, look), overflow: 'hidden' }, style]} pointerEvents="none">
      {scenery.back.length > 0 && <Backdrop art={scenery.back} id={`${id}b`} view={view} cam={cam} width={width} height={height} />}
      <Svg width={width} height={height} viewBox={view} style={StyleSheet.absoluteFill}>
        <G transform={cam}>
          {wetWindow && <Paper art={windowRain(t)} id={`${id}r`} />}
          <Paper art={art} id={id} />
          <Paper art={scenery.front} id={`${id}f`} />
          {top.length > 0 && <Paper art={top} id={`${id}t`} />}
        </G>
      </Svg>
    </View>
  );
}

/** One still drawing, for icons, covers and cards. */
export const Picture = memo(function Picture({ art, view, width, height }: { art: ReturnType<typeof setArt>['back']; view: string; width: number; height: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return <Svg width={width} height={height} viewBox={view}><Paper art={art} id={id} /></Svg>;
});
