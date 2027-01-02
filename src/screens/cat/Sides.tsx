import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { GENRES } from '../../books/types';
import { GENRE_NAME, sidesOf, traitsOf } from '../../care/lore';
import { catLabel } from '../../cat/cats';
import { useBilli } from '../../state/store';
import { C, F } from '../../theme';
import { Board, Row, T } from '../../ui/kit';
import { openSheet } from '../../ui/sheet';

const R = 62, FLOOR = 0.14, INK = '#6A4321';
const at = (i: number, r: number): [number, number] => [Math.sin((i / 6) * Math.PI * 2) * r, -Math.cos((i / 6) * Math.PI * 2) * r];
const ring = (r: number | ((i: number) => number)) => `M${Array.from({ length: 6 }, (_, i) => at(i, typeof r === 'number' ? r : r(i)).map((v) => v.toFixed(1)).join(' ')).join('L')}Z`;

/** Who she is becoming: six sides, each fed by one or two kinds of book. The longest side is the one she has been fed most. */
export function Character() {
  const taste = useBilli((s) => s.cat.taste), id = useBilli((s) => s.cat.id), name = useBilli((s) => s.cat.name), traits = traitsOf(taste);
  const sides = useMemo(() => sidesOf(taste), [taste]), most = Math.max(1, ...sides.map((s) => s.beats)), of = (i: number) => (FLOOR + (1 - FLOOR) * (sides[i].beats / most)) * R;
  const some = sides.some((s) => s.beats > 0), W = 300, H = 2 * R + 62;
  return (
    <Board title={`Who ${name} is becoming`} note={some ? 'The books you read shape her.' : 'The first ten beats of any kind of book start to shape her.'}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Her character: ${sides.map((s) => `${s.name} ${s.beats}`).join(', ')}. See the numbers.`} onPress={() => openSheet(<Numbers />, { sticker: 'books' })} style={{ width: W, height: H, alignSelf: 'center' }}>
        <Svg width={W} height={H} viewBox={`${-W / 2} ${-H / 2} ${W} ${H}`}>
          <Path d={ring(R)} fill="#FBEFDB" /><Path d={ring(R * 0.57)} fill="#F6E4C6" />
          {[0, 1, 2].map((i) => { const [x, y] = at(i, R); return <Path key={i} d={`M${x} ${y}L${-x} ${-y}`} stroke="#EBD5AF" strokeWidth={1.4} />; })}
          <Path d={ring(of)} fill={C.orange} fillOpacity={0.34} stroke={C.orange} strokeWidth={2.6} strokeLinejoin="round" />
          {sides.map((s, i) => { const [x, y] = at(i, of(i)); return <Circle key={s.name} cx={x} cy={y} r={4.6} fill={C.orange} stroke="#FFF6E9" strokeWidth={2} />; })}
        </Svg>
        {sides.map((s, i) => {
          const [x, y] = at(i, R + 14), side = i === 0 || i === 3 ? 0 : i < 3 ? 1 : -1;
          return <T key={s.name} k="tiny" c={INK} style={[styles.corner, { top: H / 2 + y - 8 }, side === 0 ? { left: 0, right: 0, textAlign: 'center' } : side > 0 ? { left: W / 2 + x - 2 } : { right: W / 2 - x - 2, textAlign: 'right' }]} maxFontSizeMultiplier={1.1}>{s.name}</T>;
        })}
      </Pressable>
      {traits.map((t) => <View key={t.genre} style={styles.trait}><T k="lead" c={INK}>{t.word}</T><T k="small">{name} {t.line}.</T></View>)}
      <T k="small" c="#80603F">{catLabel(id)}. Her brass tag has no name on it, only a number.</T>
    </Board>
  );
}

/** The same thing as a list, for anyone who would rather read it. */
function Numbers() {
  const taste = useBilli((s) => s.cat.taste), name = useBilli((s) => s.cat.name), list = GENRES.filter((g) => taste[g]).sort((a, b) => taste[b]! - taste[a]!);
  return (
    <View>
      <T k="title" center>What has shaped {name}</T>
      <T center c={C.soft} style={{ marginBottom: 10 }}>{list.length ? 'Beats you’ve read to her, by kind of book' : 'Nothing yet. Every beat you read her counts.'}</T>
      {list.map((g) => <Row key={g} style={styles.line}><T style={{ flex: 1 }}>{GENRE_NAME[g]}</T><T k="lead">{taste[g]!.toLocaleString()}</T></Row>)}
    </View>
  );
}

const styles = StyleSheet.create({
  corner: { position: 'absolute', fontFamily: F.semi },
  trait: { borderRadius: 14, backgroundColor: '#FBE9C9', paddingHorizontal: 14, paddingVertical: 10 },
  line: { minHeight: 44, borderTopWidth: 1.5, borderTopColor: '#F0E6CF' },
});
