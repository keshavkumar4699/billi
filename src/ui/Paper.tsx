import { memo } from 'react';
import { Circle, ClipPath, Defs, Ellipse, G, Path, Text } from 'react-native-svg';
import type { Art } from '../cat/draw';

/** Turns a drawing into SVG elements. `id` keeps clip shapes apart when several pictures share a page. */
export const Paper = memo(function Paper({ art, id }: { art: Art; id: string }) {
  return (
    <>
      {art.map((n, i) => {
        if (!n) return null;
        switch (n.k) {
          case 'p':
            return <Path key={i} d={n.d} fill={n.f ?? 'none'} stroke={n.s} strokeWidth={n.w} strokeLinecap={n.cap ?? 'round'} strokeLinejoin="round" strokeDasharray={n.dash} opacity={n.o} />;
          case 'c':
            return <Circle key={i} cx={n.x} cy={n.y} r={n.r} fill={n.f ?? 'none'} stroke={n.s} strokeWidth={n.w} opacity={n.o} />;
          case 'e':
            return <Ellipse key={i} cx={n.x} cy={n.y} rx={n.rx} ry={n.ry} fill={n.f} opacity={n.o} />;
          case 't':
            return <Text key={i} x={n.x} y={n.y} fontSize={n.size} fontFamily="Baloo2_700Bold" textAnchor="middle" fill={n.f}>{n.text}</Text>;
          case 'g': {
            const key = `${id}-${i}`;
            const inner = <Paper art={n.c} id={key} />;
            if (!n.clip) return <G key={i} transform={n.t} opacity={n.o}>{inner}</G>;
            return (
              <G key={i} transform={n.t} opacity={n.o}>
                <Defs><ClipPath id={key}><Path d={n.clip} /></ClipPath></Defs>
                <G clipPath={`url(#${key})`}>{inner}</G>
              </G>
            );
          }
        }
      })}
    </>
  );
});
