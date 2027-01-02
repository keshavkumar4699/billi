import { memo, useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import type { CatId } from '../cat/cats';
import { outline, type Art } from '../cat/draw';
import type { Pose } from '../cat/pose';
import { headSticker, type Item } from '../cat/puppet';
import { STICKERS, type StickerName } from '../cat/stickers';
import { C } from '../theme';
import { Picture } from './Stage';

const cut = new Map<string, Art>();
/** A sign with its white edge. Each is put together once. */
export function stickerArt(name: StickerName, edge = 7): Art {
  const key = `${name}${edge}`;
  if (!cut.has(key)) cut.set(key, edge ? [...outline(STICKERS[name], C.white, edge), ...STICKERS[name]] : STICKERS[name]);
  return cut.get(key)!;
}

/** A small drawing cut out with a white edge. Everything that can be tapped and isn't a word is one of these. */
export const Sticker = memo(function Sticker({ name, size = 36, edge = 7, tilt = 0, faint, style }: { name: StickerName; size?: number; edge?: number; tilt?: number; faint?: boolean; style?: StyleProp<ViewStyle> }) {
  const r = 50 + edge;
  return <View style={[{ width: size, height: size, pointerEvents: 'none', opacity: faint ? 0.45 : 1 }, tilt ? { transform: [{ rotate: `${tilt}deg` }] } : null, style]}><Picture art={stickerArt(name, edge)} view={`${-r} ${-r} ${r * 2} ${r * 2}`} width={size} height={size} /></View>;
});

/** Her own face, cut out the same way. */
export const Face = memo(function Face({ id, wear, size = 36, mood, edge = true, style }: { id: CatId; wear?: Item[]; size?: number; mood?: Partial<Pose>; edge?: boolean; style?: StyleProp<ViewStyle> }) {
  const art = useMemo(() => headSticker(id, { stage: 2, wear }, mood, edge ? C.white : null), [id, wear, mood, edge]);
  return <View style={[{ width: size, height: size, pointerEvents: 'none' }, style]}><Picture art={art} view="-57 -57 114 114" width={size} height={size} /></View>;
});
