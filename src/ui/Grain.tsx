import { memo } from 'react';
import { Image, StyleSheet } from 'react-native';

/**
 * A sheet of paper laid over a picture: pale fibres that show on dark colours and dark ones that show on pale. It never
 * moves, so it costs nothing while she does, and it never lies over words.
 */
export const Grain = memo(function Grain() {
  return <Image source={require('../../assets/paper/grain.png')} resizeMode="repeat" style={[StyleSheet.absoluteFill, { width: '100%', height: '100%', pointerEvents: 'none' }]} accessible={false} />;
});
