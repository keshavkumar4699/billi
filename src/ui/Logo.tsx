import { memo, useMemo } from 'react';
import { View } from 'react-native';
import { LOGO_RATIO, LOGO_VIEW, logoArt, type LogoLook } from '../cat/logo';
import { Picture } from './Stage';

export const Logo = memo(function Logo({ width, ink, glow }: { width: number } & Pick<LogoLook, 'ink' | 'glow'>) {
  const art = useMemo(() => logoArt({ ink, glow, eyes: width >= 90 }), [ink, glow, width]);
  return <View accessible accessibilityRole="image" accessibilityLabel="billi"><Picture art={art} view={LOGO_VIEW} width={width} height={width * LOGO_RATIO} /></View>;
});
