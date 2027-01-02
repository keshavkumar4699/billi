import { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';

const sheet = Image.resolveAssetSource?.(require('../../assets/paper/grain.png')) ?? { uri: (require('../../assets/paper/grain.png') as { uri?: string }).uri };

/** The same sheet of paper as on a phone, as a repeating background. */
export const Grain = memo(function Grain() {
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundImage: `url(${sheet.uri})`, backgroundSize: '160px 160px' } as object]} />;
});
