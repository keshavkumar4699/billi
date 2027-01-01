import { View } from 'react-native';
import { Inventory } from './screens/Inventory';
import { Plans } from './screens/Plans';
import { Reading } from './screens/Reading';
import { Shop } from './screens/Shop';
import { FullPage } from './screens/FullPage';
import { useNav } from './state/nav';
import { Frame } from './ui/frame';
import { Pager } from './ui/Pager';
import { SheetHost, ToastHost } from './ui/sheet';

export function Root() {
  const over = useNav((s) => s.over);
  return (
    <Frame>
      <Pager pages={[(a) => <Reading active={a} />, (a) => <Inventory active={a} />, () => null, () => null, () => null]} alerts={[false, false, false, false, false]} />
      {over && <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>{over.id === 'full' ? <FullPage /> : over.id === 'shop' ? <Shop to={over.to} /> : over.id === 'plans' ? <Plans /> : null}</View>}
      <SheetHost />
      <ToastHost />
    </Frame>
  );
}
