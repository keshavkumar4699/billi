import { memo, useMemo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { BookMeta } from '../books/types';
import { group } from '../cat/draw';
import { LANDS } from '../cat/lands';
import { C, F } from '../theme';
import { T } from './kit';
import { Picture } from './Stage';

const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
/** Long titles lose their small print on a small cover. */
const short = (t: string) => (t.length > 46 ? t.split(/[:;(]/)[0].trim() : t);

/** Every book gets a cover cut from the land it leads to. */
export const Cover = memo(function Cover({ book, width, style }: { book: BookMeta; width: number; style?: StyleProp<ViewStyle> }) {
  const height = Math.round(width * 1.46), land = LANDS[book.genre], ink = land.dark ? '#FFF6E0' : C.ink;
  const art = useMemo(() => {
    const at = -60 - (hash(book.id) % 900);
    return [group(land.still(), 'translate(0 60)'), group(land.far(), `translate(${at} 0)`), group(land.mid(), `translate(${at} 0)`), group(land.near(), `translate(${at} 0)`)];
  }, [book.id, land]);
  // On a thumbnail the words would be dust. The title is always written beside it.
  const tiny = width < 80, name = short(book.title), longest = Math.max(...name.split(/\s+/).map((w) => w.length));
  // A word is never broken in two: the longest one sets how big the letters can be.
  const size = Math.max(9, width * Math.min(name.length > 26 ? 0.112 : name.length > 14 ? 0.134 : 0.16, 1.27 / longest));
  return (
    <View style={[{ width, height, borderRadius: Math.max(5, width * 0.055), backgroundColor: land.sky, overflow: 'hidden' }, style]} accessible accessibilityLabel={`${book.title}, by ${book.author || 'an unknown author'}`}>
      <View style={StyleSheet.absoluteFill}><Picture art={art} view="-170 -392 340 496" width={width} height={height} /></View>
      {!tiny && <View style={{ paddingHorizontal: width * 0.1, paddingLeft: width * 0.13, paddingTop: width * 0.09 }}>
        <T style={{ fontFamily: F.title, fontSize: size, lineHeight: size * 1.16 }} c={ink} numberOfLines={4} maxFontSizeMultiplier={1}>{name}</T>
      </View>}
      {book.author && !tiny ? (
        <View style={{ position: 'absolute', left: width * 0.13, right: width * 0.07, bottom: width * 0.06 }}>
          <T style={{ fontFamily: F.semi, fontSize: Math.max(6.8, Math.min(Math.max(7.5, width * 0.078), (width * 1.34) / book.author.length)), lineHeight: Math.max(10, width * 0.1) }} c={C.ink} numberOfLines={1} maxFontSizeMultiplier={1}>{book.author}</T>
        </View>
      ) : null}
      {/* The spine and its hinge. */}
      <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: width * 0.045, backgroundColor: 'rgba(31,29,23,0.2)' }} />
      <View style={{ position: 'absolute', left: width * 0.07, top: 0, bottom: 0, width: Math.max(1, width * 0.012), backgroundColor: 'rgba(31,29,23,0.13)' }} />
    </View>
  );
});
