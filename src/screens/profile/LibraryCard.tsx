import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { GENRES } from '../../books/types';
import { GENRE_NAME } from '../../care/lore';
import { group, paw } from '../../cat/draw';
import { useBilli } from '../../state/store';
import { C, F, R } from '../../theme';
import { useCast, useDirector, useLook } from '../../ui/cast';
import { useLow } from '../../ui/Her';
import { Icon } from '../../ui/icons';
import { Bar, Row, T, usePlace } from '../../ui/kit';
import { Paper } from '../../ui/Paper';
import { openSheet } from '../../ui/sheet';
import { Stage } from '../../ui/Stage';
import { Sticker } from '../../ui/Sticker';
import { NameSheet } from './Sheets';
import { Week } from './Week';

const GOLD = '#8F6414', PHOTO = 126, TABS = [['about', 'Totals'], ['week', 'Week'], ['taste', 'Taste']] as const;
type Tab = (typeof TABS)[number][0];

/** A library stamp: her paw in two rings, with the lines of a postmark running off the card. */
function Stamp() {
  const art = useMemo(() => [group([paw(0, 3, 1.5, '#F7E3C4', -14)], 'translate(54 54)')], []);
  return (
    <Svg width={150} height={108} viewBox="0 0 150 108" style={{ position: 'absolute', right: 0, top: 2, pointerEvents: 'none' }}>
      <G fill="none" stroke="#F7E3C4" strokeWidth={4}><Circle cx={54} cy={54} r={49} /><Circle cx={54} cy={54} r={40} strokeWidth={2.4} />{[26, 42, 58, 74].map((y) => <Path key={y} d={`M${y === 26 || y === 74 ? 100 : 106} ${y}q9 -7 18 0t18 0t18 0`} strokeLinecap="round" />)}</G>
      <Paper art={art} id="stamp" />
    </Svg>
  );
}

/** The reader's library card. Her photo won't hold still, and she is politely bored by all this. */
export function LibraryCard({ active, width }: { active: boolean; width: number }) {
  const s = useBilli(), { reader, cat, care, log, done, prefs } = s, place = usePlace(), look = useLook(), plain = useMemo(() => ({ ...look, plain: true, night: false }), [look]), cast = useCast(), director = useDirector(true, 70), [tab, setTab] = useState<Tab>('about');
  const here = care.place === 'home', low = useLow(director, 50), days = Object.values(log), beats = days.reduce((n, d) => n + d.beats, 0), ms = days.reduce((n, d) => n + d.ms, 0), inner = width - 32;
  useEffect(() => { if (active && here && !low) director.play('T4', { delay: 0.3 }); }, [active, here, low, director]);
  const since = new Date(`${(s.past[0]?.from ?? cat.met)}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const body: Record<Tab, ReactNode> = {
    about: <Row gap={9}>{[[beats.toLocaleString(), beats === 1 ? 'beat read' : 'beats read'], [ms < 3_600_000 ? `${Math.round(ms / 60_000)} min` : `${(ms / 3_600_000).toFixed(ms < 36_000_000 ? 1 : 0).replace('.0', '')} h`, 'with a book'], [String(done.length), done.length === 1 ? 'book finished' : 'books finished']].map(([n, l]) => <View key={l} style={styles.fact}><T k="head" center numberOfLines={1} maxFontSizeMultiplier={1.1}>{n}</T><T k="tiny" c={C.soft} center>{l}</T></View>)}</Row>,
    week: <Week width={inner} />,
    taste: <Taste />,
  };
  return (
    <View style={{ paddingTop: 17 }}>
      <View style={{ borderRadius: 26, backgroundColor: place.edge, paddingBottom: 4 }}>
        <View style={{ borderRadius: 26, backgroundColor: C.white, overflow: 'hidden' }}>
          <Stamp />
          <Row gap={14} style={{ padding: 16, paddingTop: 24, alignItems: 'stretch' }}>
            <View style={styles.photo}>
              {here ? <Stage director={director} set="ROOM" look={plain} cast={cast} width={PHOTO} height={PHOTO + 14} floor={20} zoom={2.5} aim={22} active={active && !prefs.still} />
                : <View style={styles.away}><Sticker name={care.place === 'gone' ? 'heart' : 'door'} size={72} /></View>}
            </View>
            <View style={{ flex: 1, justifyContent: 'center', gap: 2 }}>
              <Pressable accessibilityRole="button" accessibilityLabel={reader.name ? `Your name: ${reader.name}. Change it.` : 'Add your name'} onPress={() => openSheet(<NameSheet />, { sticker: 'card' })} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 40, opacity: pressed ? 0.6 : 1 })}>
                <T k="title" numberOfLines={2} style={[{ flexShrink: 1 }, reader.name.length > 9 || !reader.name ? { fontSize: 22, lineHeight: 26 } : null]} maxFontSizeMultiplier={1.1}>{reader.name || 'Add your name'}</T><Icon name="note" size={18} color="#A3977D" width={2.6} />
              </Pressable>
              <T c={C.soft} numberOfLines={2}>{care.place === 'gone' ? 'A reader' : `${cat.name}’s reader`}</T>
              <T k="caps" c="#8A7E66" style={{ marginTop: 9 }}>Reading since</T>
              <T k="lead" c={GOLD} style={{ letterSpacing: 0.4 }}>{since}</T>
            </View>
          </Row>
          <View accessibilityRole="tablist" style={styles.tabs}>
            {TABS.map(([id, label]) => <Pressable key={id} accessibilityRole="tab" accessibilityLabel={label} aria-selected={tab === id} onPress={() => setTab(id)} style={[styles.tab, tab === id && { backgroundColor: '#FCE4B6' }]}><T k="caps" c={tab === id ? C.ink : '#85775A'} style={{ fontFamily: F.bold, fontSize: 13 }} maxFontSizeMultiplier={1.15}>{label}</T></Pressable>)}
          </View>
          <View style={{ backgroundColor: '#FFF7E6', paddingHorizontal: 16, paddingBottom: 18, paddingTop: 6 }}>{body[tab]}</View>
        </View>
      </View>
      {/* It hangs from a piece of her collar. */}
      <View pointerEvents="none" style={styles.strap}><View style={styles.stud} /></View>
    </View>
  );
}

/** What the reader has been reading, the most of it first. */
function Taste() {
  const taste = useBilli((s) => s.cat.taste), list = GENRES.filter((g) => taste[g]).sort((a, b) => taste[b]! - taste[a]!), most = Math.max(1, ...list.map((g) => taste[g]!)), all = list.reduce((n, g) => n + taste[g]!, 0);
  if (!list.length) return <T center c={C.soft} style={{ paddingVertical: 14 }}>What you read most shows up here.</T>;
  return (
    <View style={{ gap: 9 }}>
      {list.slice(0, 6).map((g) => <Row key={g} gap={10} style={{ minHeight: 26 }}><T k="small" style={{ width: 92 }} numberOfLines={1}>{GENRE_NAME[g]}</T><View style={{ flex: 1 }}><Bar share={taste[g]! / most} h={14} track="#F3E5C6" /></View><T k="small" style={{ fontFamily: F.bold, width: 48, textAlign: 'right' }}>{Math.round((taste[g]! / all) * 100)}%</T></Row>)}
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { width: PHOTO, height: PHOTO + 14, borderRadius: R.card, overflow: 'hidden', backgroundColor: '#FBF0D9' },
  away: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', gap: 6, backgroundColor: '#FFF7E6', padding: 9 },
  tab: { flex: 1, minHeight: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  fact: { flex: 1, borderRadius: 14, backgroundColor: '#FBEBCB', paddingVertical: 12, paddingHorizontal: 4, justifyContent: 'center' },
  strap: { position: 'absolute', top: 0, alignSelf: 'center', width: 62, height: 31, borderRadius: 7, backgroundColor: C.collar, borderBottomWidth: 4, borderBottomColor: '#74251A', alignItems: 'center', justifyContent: 'center' },
  stud: { width: 12, height: 12, borderRadius: 6, backgroundColor: C.brass, borderWidth: 2, borderColor: '#9C7630' },
});
