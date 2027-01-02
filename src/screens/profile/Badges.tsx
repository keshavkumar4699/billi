import { useMemo, useRef } from 'react';
import { View } from 'react-native';
import type Svg from 'react-native-svg';
import { RULES } from '../../care/engine';
import { PROP, drawProp } from '../../cat/props';
import { useBilli } from '../../state/store';
import { Board, Btn, Row, T, Tile } from '../../ui/kit';
import { BadgePoster, sharePoster } from '../../ui/Poster';
import { openSheet } from '../../ui/sheet';
import { Picture } from '../../ui/Stage';
import { dateOf, dayOf } from '../memory/parts';

export function Medal({ days, size }: { days: number; size: number }) {
  const art = useMemo(() => [drawProp('badge', { ...PROP, v: 1 }, { t: 0, cat: 'C2', label: String(days) })], [days]);
  return <Picture art={art} view="-34 -34 68 68" width={size} height={size} />;
}
export const badgeWords = (days: number, cat: string) => `${days} days of reading in a row, with ${cat} beside me.\n\nbilli`;

/** Five rosettes, for days in a row. The ones still to come show only their number. */
export function Badges({ width }: { width: number }) {
  const badges = useBilli((s) => s.badges), streak = useBilli((s) => s.care.streak), next = RULES.badges.find((d) => !badges.some((b) => b.days === d)), size = Math.floor((width - 32 - 20) / 3);
  return (
    <Board title="Streak badges" note={next ? `${next === RULES.badges[0] ? 'The first one is' : 'The next one is'} for ${next} full days in a row${streak ? `. You’re on day ${streak}` : ''}.` : 'You have every badge there is.'} count={`${badges.length} / ${RULES.badges.length}`}>
      <Row gap={10} style={{ flexWrap: 'wrap', rowGap: 12, justifyContent: 'center' }}>
        {RULES.badges.map((d) => {
          const got = badges.find((b) => b.days === d);
          return got ? <Tile key={d} size={size} bg="#FBE3B4" label={`${d}-day badge, earned`} name={`${d} days`} onPress={() => openSheet(<Badge days={d} at={got.at} />)}><Medal days={d} size={size * 0.84} /></Tile>
            : <Tile key={d} size={size} bg="#F0DFC6" label={`${d}-day badge, not earned yet`} name={`${d} days`} />;
        })}
      </Row>
    </Board>
  );
}

function Badge({ days, at }: { days: number; at: number }) {
  const name = useBilli((s) => s.cat.name), art = useRef<Svg>(null);
  return (
    <View style={{ alignItems: 'center', gap: 12 }}>
      <View style={{ borderRadius: 20, overflow: 'hidden' }}><BadgePoster ref={art} days={days} width={232} /></View>
      <T c="#6B655A">{dateOf(dayOf(at), { year: true })}, with {name}</T>
      <Btn label="Share this picture" sticker="share" onPress={() => void sharePoster(art, `billi ${days} days.png`, badgeWords(days, name))} style={{ alignSelf: 'stretch' }} />
    </View>
  );
}
