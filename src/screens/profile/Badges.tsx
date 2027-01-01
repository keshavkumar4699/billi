import { useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type Svg from 'react-native-svg';
import { RULES } from '../../care/engine';
import { PROP, drawProp } from '../../cat/props';
import { useBilli } from '../../state/store';
import { Btn, T } from '../../ui/kit';
import { BadgePoster, sharePoster } from '../../ui/Poster';
import { openSheet } from '../../ui/sheet';
import { Picture } from '../../ui/Stage';
import { dateOf, dayOf } from '../memory/parts';

export function Medal({ days, size }: { days: number; size: number }) {
  const art = useMemo(() => [drawProp('badge', { ...PROP, v: 1 }, { t: 0, cat: 'C2', label: String(days) })], [days]);
  return <Picture art={art} view="-34 -34 68 68" width={size} height={size} />;
}
export const badgeWords = (days: number, cat: string) => `${days} days of reading in a row, with ${cat} beside me.\n\nbilli`;

export function Badges({ width }: { width: number }) {
  const badges = useBilli((s) => s.badges), streak = useBilli((s) => s.care.streak), best = useBilli((s) => s.care.bestStreak), next = RULES.badges.find((d) => !badges.some((b) => b.days === d)), size = Math.min(60, (width - 32) / 5);
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {RULES.badges.map((d) => {
          const got = badges.find((b) => b.days === d);
          return got ? (
            <Pressable key={d} accessibilityRole="button" accessibilityLabel={`${d}-day badge, earned`} onPress={() => openSheet(<Badge days={d} at={got.at} />)}><Medal days={d} size={size} /></Pressable>
          ) : (
            <View key={d} accessible accessibilityLabel={`${d}-day badge, not earned yet`} style={[styles.empty, { width: size, height: size, borderRadius: size / 2 }]}><T k="lead" c="#7A7364" maxFontSizeMultiplier={1}>{d}</T></View>
          );
        })}
      </View>
      <T k="small" c="#6B655A">{next ? `${streak ? `You’re on day ${streak}. ` : ''}The next badge is for ${next} full days in a row.` : 'You have every badge there is.'}{best > streak ? ` Your longest run is ${best}.` : ''}</T>
    </View>
  );
}

function Badge({ days, at }: { days: number; at: number }) {
  const name = useBilli((s) => s.cat.name), art = useRef<Svg>(null);
  return (
    <View style={{ alignItems: 'center', gap: 12 }}>
      <View style={{ borderRadius: 20, overflow: 'hidden' }}><BadgePoster ref={art} days={days} width={232} /></View>
      <T c="#6B655A">{dateOf(dayOf(at), { year: true })}, with {name}</T>
      <Btn label="Share this picture" icon="share" onPress={() => void sharePoster(art, `billi ${days} days.png`, badgeWords(days, name))} style={{ alignSelf: 'stretch' }} />
    </View>
  );
}
const styles = StyleSheet.create({ empty: { borderWidth: 2.5, borderStyle: 'dashed', borderColor: '#CFC4A8', alignItems: 'center', justifyContent: 'center' } });
