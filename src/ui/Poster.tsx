import { forwardRef, useMemo, type RefObject } from 'react';
import { Image, Platform, View } from 'react-native';
import Svg, { G, Rect, Text as Words } from 'react-native-svg';
import { dot, group, oval, type Art } from '../cat/draw';
import { logoArt } from '../cat/logo';
import { compose, stillFrame } from '../cat/player';
import { sendPicture } from '../services/files';
import { useBilli } from '../state/store';
import { C, F } from '../theme';
import { useCast } from './cast';
import { Paper } from './Paper';
import { T } from './kit';
import { raysArt } from './Party';
import { raster } from './raster';
import { openSheet } from './sheet';
import { shareText } from './share';

const W = 1080, H = 1350;
type Line = { text: string; y: number; size: number; font: string; color: string };

/** A picture to share: her with the badge, in front of her own glow. */
export const BadgePoster = forwardRef<Svg, { days: number; width: number }>(function BadgePoster({ days, width }, ref) {
  const cast = useCast({ label: String(days) }), lines = useLines(days);
  const art = useMemo<Art>(() => {
    const scale = [3.6, 3.15, 2.8][cast.stage];
    return [
      ...raysArt(540, 500, 1100, '#F6BA48'), dot(540, 512, 424, '#C27F10'), dot(540, 500, 424, C.white), dot(540, 500, 396, C.cream), dot(540, 500, 300, C.amber[2]), oval(540, 800, 250, 26, '#E3B36A'),
      group(compose(stillFrame('E5'), cast, 0, 'E5').art, `translate(${540 - 28 * scale} 800) scale(${scale})`), group(logoArt({ glow: ['#FBE0A0', C.white] }), 'translate(432 1206) scale(0.132)'),
    ];
  }, [cast]);
  return (
    <Svg ref={ref} width={width} height={(width * H) / W} viewBox={`0 0 ${W} ${H}`}>
      <Rect width={W} height={H} fill={C.amber[0]} />
      <G><Paper art={art} id={`poster${days}`} /></G>
      {lines.map((l) => <Words key={l.text} x={W / 2} y={l.y} fontSize={l.size} fontFamily={l.font} fill={l.color} textAnchor="middle">{l.text}</Words>)}
    </Svg>
  );
});
function useLines(days: number): Line[] {
  const name = useBilli((s) => s.cat.name);
  return useMemo(() => [{ text: `${days} days in a row`, y: 1064, size: 104, font: F.title, color: C.ink }, { text: `of reading to ${name}`, y: 1136, size: 48, font: F.semi, color: '#4C3205' }], [days, name]);
}

/** Turns a poster into a picture and hands it to the phone. If that fails, the words are shared instead. */
export async function sharePoster(ref: RefObject<Svg | null>, name: string, words: string) {
  const png = await raster(ref, W, H), r = png ? await sendPicture(name, png) : 'failed';
  if (r === 'shown') openSheet(<Shown png={png!} words={words} />, { sticker: 'share' });
  else if (r === 'failed') void shareText(words);
}
function Shown({ png, words }: { png: string; words: string }) {
  return (
    <View style={{ gap: 12, alignItems: 'center' }}>
      <T k="title" center>Your picture is ready</T>
      <Image accessibilityLabel={words} source={{ uri: `data:image/png;base64,${png}` }} style={{ width: 260, height: (260 * H) / W, borderRadius: 18 }} />
      <T center>{Platform.OS === 'web' ? 'Press and hold it, or right-click, to save it.' : 'Press and hold it to save it.'}</T>
    </View>
  );
}
