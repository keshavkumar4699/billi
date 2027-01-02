import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { restore } from '../services/billing';
import { useBilli } from '../state/store';
import { C } from '../theme';
import { Btn, Field, T } from './kit';
import { closeSheet, openSheet, say } from './sheet';

/** In child mode, money, pairing and settings that change the rules need a grown-up. */
export function forParent(then: () => void, what = 'This part is for a parent.') {
  if (!useBilli.getState().reader.child) { then(); return; }
  openSheet(<Gate then={then} what={what} />, { sticker: 'child' });
}

export const restorePurchases = () => forParent(async () => say((await restore()) === 'restored' ? 'Your plan is back' : 'There was nothing to restore'), 'Purchases are for a parent.');

function Gate({ then, what }: { then: () => void; what: string }) {
  const [a, b] = useMemo(() => [12 + Math.floor(Math.random() * 7), 6 + Math.floor(Math.random() * 4)], []), [said, setSaid] = useState(''), [wrong, setWrong] = useState(false);
  const check = () => { if (Number(said) === a * b) { closeSheet(); setTimeout(then, 220); } else { setWrong(true); setSaid(''); } };
  return (
    <View style={{ gap: 12 }}>
      <T k="title" center>Ask a grown-up</T>
      <T center c={C.soft}>{what} To go on, what is {a} times {b}?</T>
      <Field label={`${a} times ${b}`} placeholder="Answer" value={said} onChangeText={(v) => { setSaid(v.replace(/\D/g, '')); setWrong(false); }} keyboardType="number-pad" autoFocus onSubmitEditing={check} />
      {wrong && <T center c="#A63A12">That isn’t it. Try again.</T>}
      <Btn label="Go on" disabled={!said} onPress={check} />
    </View>
  );
}
