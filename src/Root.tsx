import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { CatTab } from './screens/CatTab';
import { Wardrobe } from './screens/cat/Wardrobe';
import { FullPage } from './screens/FullPage';
import { Guide } from './screens/Guide';
import { Inventory } from './screens/Inventory';
import { Memory } from './screens/Memory';
import { Moments } from './screens/Moments';
import { Onboarding } from './screens/Onboarding';
import { Plans } from './screens/Plans';
import { Profile } from './screens/Profile';
import { Reading } from './screens/Reading';
import { Shop } from './screens/Shop';
import { Tools } from './screens/Tools';
import { SIMULATED } from './services/billing';
import { useAlerts, useLife } from './state/life';
import { useNav } from './state/nav';
import { useBilli } from './state/store';
import { Frame } from './ui/frame';
import { T } from './ui/kit';
import { Logo } from './ui/Logo';
import { Pager } from './ui/Pager';
import { SheetHost, ToastHost, useOver } from './ui/sheet';

export function Root() {
  const isNew = useBilli((s) => s.step === 'new');
  useLife();
  return (
    <Frame beside={SIMULATED ? <Beside /> : undefined}>
      <Under>{isNew ? <Onboarding /> : <Tabs />}</Under>
      <SheetHost />
      <ToastHost />
    </Frame>
  );
}

/** What lies under an open sheet is out of reach, for keys and for screen readers. */
function Under({ children }: { children: ReactNode }) {
  const covered = useOver((s) => !!s.sheet), host = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => { if (Platform.OS === 'web') (host.current as unknown as HTMLElement).inert = covered; }, [covered]);
  return <View ref={host} style={StyleSheet.absoluteFill} importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={covered}>{children}</View>;
}

const PAGES = [(a: boolean) => <Reading active={a} />, (a: boolean) => <Inventory active={a} />, (a: boolean) => <CatTab active={a} />, (a: boolean) => <Memory active={a} />, (a: boolean) => <Profile active={a} />];

function Tabs() {
  const over = useNav((s) => s.over), alerts = useAlerts();
  return (
    <>
      <Pager pages={PAGES} alerts={alerts} />
      {over && <View style={StyleSheet.absoluteFill}>{over.id === 'full' ? <FullPage /> : over.id === 'shop' ? <Shop to={over.to} /> : over.id === 'plans' ? <Plans /> : over.id === 'wardrobe' ? <Wardrobe part={over.part} /> : <Tools />}</View>}
      <Guide />
      <Moments />
    </>
  );
}

/** On a wide screen the preview says how to hold a phone with a mouse. */
function Beside() {
  return (
    <View style={{ width: 250, gap: 14 }}>
      <Logo width={150} />
      <T>This is a working preview of the phone app.</T>
      <T>Drag up, scroll, or press ↓ for the next beat. Drag sideways or use the icons to change tabs. Click a word to see what it means.</T>
      <T>Preview tools, at the bottom of Profile, skip days and change the weather.</T>
    </View>
  );
}
