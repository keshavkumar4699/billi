import { useFonts } from 'expo-font';
import { Baloo2_500Medium } from '@expo-google-fonts/baloo-2/500Medium';
import { Baloo2_600SemiBold } from '@expo-google-fonts/baloo-2/600SemiBold';
import { Baloo2_700Bold } from '@expo-google-fonts/baloo-2/700Bold';
import { Literata_400Regular } from '@expo-google-fonts/literata/400Regular';
import { Literata_400Regular_Italic } from '@expo-google-fonts/literata/400Regular_Italic';
import { Literata_600SemiBold } from '@expo-google-fonts/literata/600SemiBold';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { Root } from './src/Root';
import { useBilli } from './src/state/store';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const [fonts, fontsFailed] = useFonts({ Baloo2_500Medium, Baloo2_600SemiBold, Baloo2_700Bold, Literata_400Regular, Literata_400Regular_Italic, Literata_600SemiBold });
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
