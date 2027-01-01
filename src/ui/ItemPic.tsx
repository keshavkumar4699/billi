import { memo } from 'react';
import { View } from 'react-native';
import { GIFT_ART, ITEM_ART } from '../cat/items';
import type { GiftId } from '../care/lore';
import type { Owned } from '../state/types';
import { Picture } from './Stage';

export const ItemPic = memo(function ItemPic({ item, gift, size }: { item?: Owned; gift?: GiftId; size: number }) {
  return <View pointerEvents="none"><Picture art={item ? ITEM_ART[item] : GIFT_ART[gift!]} view="-50 -50 100 100" width={size} height={size} /></View>;
});
