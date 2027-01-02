import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { Root } from './src/Root';
import { useBilli } from './src/state/store';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Baloo 2 and Literata, with each letter drawn as one piece. See scripts/make-fonts.py. */
const FONTS = {
  Baloo2_500Medium: require('./assets/fonts/Baloo2_500Medium.ttf'), Baloo2_600SemiBold: require('./assets/fonts/Baloo2_600SemiBold.ttf'), Baloo2_700Bold: require('./assets/fonts/Baloo2_700Bold.ttf'),
  Literata_400Regular: require('./assets/fonts/Literata_400Regular.ttf'), Literata_400Regular_Italic: require('./assets/fonts/Literata_400Regular_Italic.ttf'), Literata_600SemiBold: require('./assets/fonts/Literata_600SemiBold.ttf'),
};

export default function App() {
  const [fonts, fontsFailed] = useFonts(FONTS);
  const [loaded, setLoaded] = useState(useBilli.persist.hasHydrated());
  useEffect(() => {
    const off = useBilli.persist.onFinishHydration(() => setLoaded(true));
    // Storage that never answers must not keep the door shut.
    const late = setTimeout(() => setLoaded(true), 3000);
    return () => { off(); clearTimeout(late); };
  }, []);
  const ready = loaded && (fonts || !!fontsFailed);
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  if (!ready) return null;
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <StatusBar style="dark" />
      <Root />
    </SafeAreaProvider>
  );
}
