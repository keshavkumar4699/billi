import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { silhouette } from '../../cat/draw';
import { ITEM_ART } from '../../cat/items';
import type { Item as Wearable } from '../../cat/puppet';
import type { SceneId } from '../../cat/scenes';
import { buzz } from '../../services/buzz';
import { play } from '../../services/sound';
import { useNav } from '../../state/nav';
import { ITEM_NAME, SLOT, useBilli } from '../../state/store';
import type { Owned } from '../../state/types';
import { C, F, WORLD, type World } from '../../theme';
import { ZOOM } from '../../care/stage';
import { useCast, useDirector, useLook } from '../../ui/cast';
import { useBox } from '../../ui/frame';
import { ItemPic } from '../../ui/ItemPic';
import { Btn, IconBtn, Place, Row, StickerBtn, Strip, T, Tile } from '../../ui/kit';
import { Picture, Stage } from '../../ui/Stage';
import { Sticker } from '../../ui/Sticker';
import { plain } from '../inventory/Sheets';
import { baseScene, canPlay } from './state';

/** Her clothes lie on pale paper, so their own colours show. */
const PAPER: World = { ...WORLD.cat, field: '#F7EBD6', tile: '#EEDCBC', glyph: '#B88F58', bar: '#E8D2AC', soft: '#6E5535' };
type Kind = 'all' | (typeof SLOT)[Wearable];
/** One kind for each part of her. The sign is a thing of that kind. */
const KINDS: { id: Kind; label: string; of: Owned }[] = [
  { id: 'body', label: 'Coats and jumpers', of: 'raincoat' }, { id: 'head', label: 'Hats', of: 'hat' }, { id: 'neck', label: 'Scarves and ribbons', of: 'scarf' }, { id: 'eyes', label: 'Glasses', of: 'shades' },
];
const GRID = [-26, 0, 26].flatMap((x) => [-26, 0, 26].map((y): [number, number] => [x, y]));
const PARTS = [['clothes', 'hanger', 'Clothes'], ['play', 'ball', 'Play']] as const;

/** Her wardrobe and her toys. She stands above them, so the reader can see her put things on. */
export function Wardrobe({ part: first = 'clothes' }: { part?: 'clothes' | 'play' }) {
  const { width, height, top, bottom, side } = useBox(), look = useLook(), cast = useCast({ night: look.night }), director = useDirector(), s = useBilli();
  const { owned, cat } = s, wear = cat.wear, [part, setPart] = useState(first), [kind, setKind] = useState<Kind>('all');
  const base = baseScene(s, look.night), rest: SceneId | null = base === 'S3' || base === 'N10' || base === 'W10' ? base : null, able = canPlay(s, rest), high = Math.round(height * (part === 'clothes' ? 0.44 : 0.6)) + top * 0.3;
  useEffect(() => { director.setBase(rest); }, [director, rest]);

  const clothes = owned.filter((i): i is Wearable => i in SLOT), shown = kind === 'all' ? clothes : clothes.filter((i) => SLOT[i] === kind);
  const w = Math.floor((width - side * 2 - 28 - 30) / 4);
  const put = (i: Wearable) => {
    const on = wear.includes(i);
    s.wear(i); buzz('tap'); play('cloth');
    if (!on && !rest) director.play(i === 'scarf' ? 'W1' : i === 'hat' ? 'W3' : 'W2', { hold: 1.2, asked: true });
  };
  const bare = () => { for (const i of [...wear]) s.wear(i); buzz('tap'); play('cloth'); };
  const go = (id: SceneId, hold = 1.2) => { buzz('tap'); director.play(id, { hold, asked: true }); };
  const shop = () => useNav.getState().show({ id: 'shop' });
  const glyph = (of: Owned, on: boolean) => <Picture art={silhouette(ITEM_ART[of], on ? '#7A5A2C' : PAPER.glyph)} view="-50 -46 100 90" width={33} height={30} />;

  return (
    <Place value={PAPER}>
      <View style={{ flex: 1, backgroundColor: PAPER.field }}>
        <View style={{ height: high }}>
          <Stage director={director} set="ROOM" look={{ ...look, plain: true }} cast={cast} width={width} height={high} floor={42} zoom={ZOOM[cast.stage] * 1.02} clear={top + 16} />
          <Pressable accessibilityRole="button" accessibilityLabel={`Pet ${cat.name}`} style={{ position: 'absolute', left: width * 0.24, right: width * 0.24, bottom: 20, height: high * 0.6 }} onPress={() => { play('meow'); if (able) go('X3', 1.6); else buzz('tap'); }} />
          <IconBtn name="close" label="Close" bg={C.white} onPress={() => useNav.getState().hide()} style={{ position: 'absolute', top: top + 6, left: 14 + side }} />
          <View style={{ position: 'absolute', top: top + 2, right: 8 + side, alignItems: 'center', gap: 4 }}>
            <StickerBtn name="shop" label="Open the shop" words="Shop" over size={52} tilt={4} onPress={shop} />
            {wear.length > 0 && part === 'clothes' && <StickerBtn name="hanger" label="Take everything off" words="Take off" over size={46} tilt={-4} onPress={bare} />}
          </View>
        </View>

        {part === 'clothes' ? (
          <>
            <Strip bg={PAPER.bar} at={kind} onPick={(k) => setKind(k)} items={[
              { id: 'all' as Kind, label: 'Everything', glyph: <Picture art={GRID.map(([x, y]) => ({ k: 'c', x, y, r: 9, f: kind === 'all' ? '#7A5A2C' : PAPER.glyph }))} view="-50 -50 100 100" width={28} height={28} /> },
              ...KINDS.map((k) => ({ id: k.id, label: k.label, glyph: glyph(k.of, kind === k.id) })),
            ]} />
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14 + side, paddingTop: 16, paddingBottom: 26, gap: 16 }}>
              {shown.length > 0 && (
                <Row gap={10} style={{ flexWrap: 'wrap', alignItems: 'flex-start', rowGap: 14 }}>
                  {shown.map((i) => <Tile key={i} size={w} on={wear.includes(i)} label={`${plain(ITEM_NAME[i])}${wear.includes(i) ? ', wearing' : ''}`} name={plain(ITEM_NAME[i])} onPress={() => put(i)}><ItemPic item={i} size={w * 0.84} /></Tile>)}
                </Row>
              )}
              {!shown.length && <View style={{ alignItems: 'center', gap: 4, paddingTop: 6 }}><Sticker name="hanger" size={74} faint /><T k="head">{clothes.length ? 'None of these yet' : 'Nothing to wear yet'}</T><T center c={PAPER.soft}>Everything in the shop is free: a raincoat, a scarf, hats and a ribbon.</T></View>}
              <Btn kind={shown.length ? 'plain' : 'main'} sticker="shop" label={shown.length ? 'More in the shop' : 'Go to the shop'} onPress={shop} />
            </ScrollView>
          </>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14 + side, paddingTop: 18, paddingBottom: 26, gap: 16 }}>
            <T k="head" center>{able ? `Play with ${cat.name}` : rest === 'N10' ? `${cat.name} is asleep` : `${cat.name} would rather rest`}</T>
            <Row gap={10} style={{ alignItems: 'flex-start', justifyContent: 'center' }}>
              {(['ball', 'mouse'] as const).filter((t) => owned.includes(t)).map((t) => <Tile key={t} size={w * 1.2} label={plain(ITEM_NAME[t])} name={plain(ITEM_NAME[t])} dark={!able} onPress={able ? () => go(t === 'ball' ? 'X1' : 'X2') : undefined}><ItemPic item={t} size={w} /></Tile>)}
              <Tile size={w * 1.2} label="A nap" name="A nap" dark={!able} onPress={able ? () => go('X3', 5) : undefined}><ItemPic item="cushion" size={w} /></Tile>
            </Row>
            {!able && <T center c={PAPER.soft}>{rest === 'N10' ? 'She can play again when she’s awake.' : 'A few beats will help more than a toy today.'}</T>}
            {!(owned.includes('ball') && owned.includes('mouse')) && <Btn kind="plain" sticker="shop" label="Find toys in the shop" onPress={shop} />}
          </ScrollView>
        )}

        <View accessibilityRole="tablist" style={[styles.bar, { paddingBottom: bottom + 4, paddingHorizontal: side + 10 }]}>
          {PARTS.map(([id, sign, name]) => (
            <Pressable key={id} accessibilityRole="tab" accessibilityLabel={name} aria-selected={part === id} onPress={() => { buzz('tap'); setPart(id); }} style={[styles.tab, part === id && { backgroundColor: 'rgba(255,254,248,0.42)' }]}>
              <Sticker name={sign} size={38} /><T k="tiny" style={{ fontFamily: F.semi }} maxFontSizeMultiplier={1.15}>{name}</T>
            </Pressable>
          ))}
        </View>
      </View>
    </Place>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'center', gap: 8, backgroundColor: WORLD.cat.bar, paddingTop: 6 },
  tab: { flex: 1, maxWidth: 170, alignItems: 'center', borderRadius: 16, paddingVertical: 5 },
});
