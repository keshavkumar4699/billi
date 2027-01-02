import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { ZOOM } from '../care/stage';
import { C } from '../theme';
import { useCast, useDirector } from './cast';
import { T } from './kit';
import { Stage } from './Stage';

/** The app is waiting, so she waits too. A short wait shows nothing, so the screen doesn't flash. */
export function Waiting({ words, width, height }: { words: string; width: number; height: number }) {
  const [long, setLong] = useState(false), director = useDirector(false), cast = useCast(), high = Math.round(Math.min(300, height * 0.4));
  useEffect(() => { director.play('N6'); const t = setTimeout(() => setLong(true), 350); return () => clearTimeout(t); }, [director]);
  if (!long) return null;
  return (
    <View accessibilityLiveRegion="polite" style={{ flex: 1, backgroundColor: C.pale, justifyContent: 'center', gap: 18, paddingBottom: height * 0.12 }}>
      <Stage director={director} set="PLAIN" look={{ weather: 'clear', night: false }} cast={cast} width={width} height={high} floor={24} zoom={ZOOM[cast.stage] * 0.9} clear={12} />
      <T k="head" center>{words}</T>
    </View>
  );
}
