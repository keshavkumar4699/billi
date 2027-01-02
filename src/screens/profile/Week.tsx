import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Line as Rule } from 'react-native-svg';
import { minutes } from '../../books/pace';
import { addDays } from '../../care/engine';
import { today } from '../../services/clock';
import { useBilli } from '../../state/store';
import { C, F } from '../../theme';
import { Btn, T } from '../../ui/kit';
import { openSheet } from '../../ui/sheet';

const SOFT = C.soft, BAR = C.orange, HIGH = 92, GUTTER = 38;
const noon = (day: string) => new Date(`${day}T12:00:00`);
const nameOf = (day: string, now: string) => (day === now ? 'Today' : day === addDays(now, -1) ? 'Yesterday' : noon(day).toLocaleDateString(undefined, { weekday: 'long' }));
const said = (x?: { beats: number; ms: number }) => (x?.beats ? `${x.beats.toLocaleString()} ${x.beats === 1 ? 'beat' : 'beats'}, ${minutes(x.ms)}` : 'No reading');

/** The last seven days. A bar that passes the dashed line is a day she went to bed full. */
export function Week({ width }: { width: number }) {
  const log = useBilli((s) => s.log), goal = useBilli((s) => s.reader.goal), now = today(), [pick, setPick] = useState(6);
  const days = Array.from({ length: 7 }, (_, i) => addDays(now, i - 6)), of = (d: string) => log[d]?.beats ?? 0;
  const top = Math.max(goal * 1.3, ...days.map(of)), met = days.filter((d) => of(d) >= goal).length, col = (width - GUTTER) / 7, y = HIGH - (goal / top) * HIGH;
  return (
    <View>
      <T k="lead">{nameOf(days[pick], now)}</T>
      <T style={{ marginBottom: 12 }} c={SOFT}>{said(log[days[pick]])}</T>
      <View style={{ height: HIGH + 30 }}>
        <View style={{ flexDirection: 'row', width: col * 7 }}>
          {days.map((d, i) => {
            const n = of(d), h = n ? Math.max(4, (n / top) * HIGH) : 0;
            return (
              <Pressable key={d} accessibilityRole="button" aria-selected={i === pick} accessibilityLabel={`${nameOf(d, now)}: ${said(log[d])}${n >= goal ? ', goal met' : ''}`} onPress={() => setPick(i)} style={{ width: col, height: HIGH + 30, alignItems: 'center' }}>
                <View style={[styles.col, i === pick && { backgroundColor: '#FBE6BD' }]} />
                <View style={{ height: HIGH, justifyContent: 'flex-end' }}>{h > 0 && <View style={{ width: 18, height: h, backgroundColor: BAR, borderTopLeftRadius: 6, borderTopRightRadius: 6 }} />}</View>
                <T k="tiny" c={i === pick ? C.ink : SOFT} style={{ marginTop: 8, fontFamily: i === pick ? F.bold : F.ui }} maxFontSizeMultiplier={1.1}>{noon(d).toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2)}</T>
              </Pressable>
            );
          })}
        </View>
        <Svg width={width} height={HIGH + 2} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Rule x1={0} y1={HIGH} x2={col * 7} y2={HIGH} stroke="#D9CDB0" strokeWidth={1.5} />
          <Rule x1={0} y1={y} x2={col * 7 + 2} y2={y} stroke="#8D8368" strokeWidth={1.5} strokeDasharray="4 4" />
        </Svg>
        <T k="tiny" c={SOFT} style={{ position: 'absolute', right: 0, top: y - 9, width: GUTTER - 6, fontFamily: F.ui }} maxFontSizeMultiplier={1}>Goal</T>
      </View>
      <T k="small" c={SOFT} style={{ marginTop: 6 }}>{met === 0 ? 'Her belly hasn’t been full this week yet' : `A full belly on ${met} of 7 days`}</T>
    </View>
  );
}

export function EveryDay() {
  const log = useBilli((s) => s.log), goal = useBilli((s) => s.reader.goal), [n, setN] = useState(30), days = Object.keys(log).sort().reverse();
  return (
    <View>
      <T k="title" center style={{ marginBottom: 8 }}>Every day you’ve read</T>
      {!days.length && <T c={SOFT} center>Your days appear here after the first beat.</T>}
      {days.slice(0, n).map((d) => (
        <View key={d} style={styles.row}>
          <T style={{ flex: 1.3 }}>{noon(d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</T>
          <T style={{ flex: 1, textAlign: 'right', fontFamily: log[d].beats >= goal ? F.bold : F.ui }}>{log[d].beats.toLocaleString()} {log[d].beats === 1 ? 'beat' : 'beats'}</T>
          <T c={SOFT} style={{ flex: 1, textAlign: 'right' }}>{log[d].ms < 60_000 ? 'under 1 min' : minutes(log[d].ms)}</T>
        </View>
      ))}
      {days.length > n && <Btn small kind="plain" label="Show more" onPress={() => setN(n + 60)} style={{ alignSelf: 'center', marginTop: 12 }} />}
    </View>
  );
}
export const showEveryDay = () => openSheet(<EveryDay />, { sticker: 'sun' });

const styles = StyleSheet.create({
  col: { position: 'absolute', top: -6, bottom: 0, left: 3, right: 3, borderRadius: 10 },
  row: { flexDirection: 'row', minHeight: 44, alignItems: 'center', borderTopWidth: 1.5, borderTopColor: '#F0E6CF' },
});
