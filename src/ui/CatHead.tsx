import { memo, useMemo } from 'react';
import { View } from 'react-native';
import type { CatId } from '../cat/cats';
import { HOME, type Pose } from '../cat/pose';
import { drawCat, faceAt, type Item } from '../cat/puppet';
import { Picture } from './Stage';

/** Her face in a round window. */
export const CatHead = memo(function CatHead({ id, stage = 2, wear = [], size, bg, ring, mood }: { id: CatId; stage?: number; wear?: Item[]; size: number; bg?: string; ring?: string; mood?: Partial<Pose> }) {
  const { art, view } = useMemo(() => {
    const pose: Pose = { ...HOME, turn: 0, ...mood }, [x, y] = faceAt(id, pose, stage), r = bg ? 62 : 56;
    return { art: drawCat(id, pose, { stage, wear }), view: `${x - r} ${-y - r - 9} ${r * 2} ${r * 2}` };
  }, [id, stage, wear, bg, mood]);
  const edge = ring ? 3 : 0;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: bg, borderWidth: edge, borderColor: ring, alignItems: 'center', justifyContent: 'center' }}>
      <Picture art={art} view={view} width={size - edge * 2} height={size - edge * 2} />
    </View>
  );
});
