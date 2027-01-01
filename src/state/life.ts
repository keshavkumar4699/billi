import { useEffect } from 'react';
import { AppState, BackHandler, Platform } from 'react-native';
import { useShallow } from 'zustand/react/shallow';
import { RULES } from '../care/engine';
import { isNight, today } from '../services/clock';
import { planAhead } from '../services/notify';
import { refreshWeather } from '../services/weather';
import { closeSheet, useOver } from '../ui/sheet';
import { useJob } from './jobs';
import { useNav } from './nav';
import { skyOf, useBilli } from './store';

/** Steps back once, from the topmost thing to the first tab. False means there is nothing left to close. */
export function stepBack(): boolean {
  const nav = useNav.getState(), s = useBilli.getState();
  if (useOver.getState().sheet) { closeSheet(); return true; }
  if (s.step === 'new') return false;
  if (nav.moment) { s.moved(); return true; }
  if (nav.guide) { s.seen_('guide'); useNav.setState({ guide: false, tab: 0 }); return true; }
  if (nav.over) { nav.hide(); return true; }
  if (nav.tab) { useNav.setState({ tab: 0 }); return true; }
  return false;
}

/** Keeps her day, her weather and her messages up to date for as long as the app is open. */
export function useLife() {
  useEffect(() => {
    const look = () => { useBilli.getState().wake(); void refreshWeather(); };
    look();
    const timer = setInterval(() => useBilli.getState().wake(), 60_000);
    const app = AppState.addEventListener('change', (v) => { if (v === 'active') look(); else if (v === 'background') void planAhead(); });
    return () => { clearInterval(timer); app.remove(); };
  }, []);

  // Messages are planned again a few seconds after anything that changes them.
  useEffect(() => {
    let wait: ReturnType<typeof setTimeout> | undefined;
    const off = useBilli.subscribe((s, was) => {
      if (s.care === was.care && s.plan === was.plan && s.prefs === was.prefs && s.reader === was.reader && s.cat.name === was.cat.name && s.step === was.step) return;
      clearTimeout(wait);
      wait = setTimeout(() => void planAhead(), 4000);
    });
    return () => { off(); clearTimeout(wait); };
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web') { const b = BackHandler.addEventListener('hardwareBackPress', stepBack); return () => b.remove(); }
    const press = (e: KeyboardEvent) => { if (e.key === 'Escape') stepBack(); };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, []);
}

/** An orange dot on a tab, only when something there needs the reader. */
export function useAlerts(): boolean[] {
  const job = useJob((s) => s.job?.state === 'ready' || s.job?.state === 'failed' || s.job?.state === 'asking');
  const [cat, me] = useBilli(useShallow((s) => {
    const { care, plan } = s, awake = plan.kind !== 'none', wet = skyOf(s).weather === 'rain' && !s.cat.wear.includes('raincoat') && !care.indoors && !isNight();
    const needs = care.place === 'shelter' || (care.place === 'home' && awake && (care.sick || wet || (care.missed > 0 && care.beatsToday < RULES.safeBeats)));
    return [needs || s.moments.length > 0, !awake || (plan.kind === 'trial' && plan.until === today())];
  }));
  return [false, job, cat, false, me];
}
