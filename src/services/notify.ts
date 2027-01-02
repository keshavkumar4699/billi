import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { dayKey, stageOf } from '../care/engine';
import { awake, planNotices } from '../care/notices';
import { contextOf, usualHour, useBilli } from '../state/store';
import { now, today } from './clock';
import { portrait } from './portraits';

const CHANNEL = 'care';
Notifications.setNotificationHandler({
  // Anything said while the app is open is said by her, on screen.
  handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function askToNotify(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Your cat', importance: Notifications.AndroidImportance.DEFAULT });
    const held = await Notifications.getPermissionsAsync();
    return held.granted || (held.canAskAgain ? (await Notifications.requestPermissionsAsync()).granted : false);
  } catch { return false; }
}

/** Who is writing, and her picture: a paw on your book. */
const from = async () => { const { cat, care } = useBilli.getState(), image = await portrait(cat.id, stageOf(care.totalMs)); return { title: cat.name, ...(image ? { image } : {}) }; };

/** What has gone out by now: everything that was planned for a time that has passed. */
const gone = () => { const { planned, sent } = useBilli.getState().pushes; return { ...sent, ...Object.fromEntries(planned.filter((p) => p.at <= Date.now()).map((p) => [p.key, p.day])) }; };

/** Replaces everything that is waiting with what would happen from this moment on. */
export async function planAhead() {
  const s = useBilli.getState(), sent = gone();
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const on = s.step === 'home' && s.prefs.push;
    // Days skipped with the preview tools are only in the app. The phone keeps real time.
    const ahead = now() - Date.now();
    const list = on ? planNotices({ cat: s.cat.name, care: s.care, ctx: contextOf(s), hour: usualHour(s), quiet: s.prefs.quiet, plan: s.plan, sent }, new Date(now())).slice(0, 40).map((n) => ({ ...n, real: +n.at - ahead })) : [];
    // The loss warning comes on top of the day's one message, so it isn't counted as one.
    s.set({ pushes: { sent, planned: list.filter((n) => !n.always).map((n) => ({ key: n.key, at: n.real, day: dayKey(n.at) })) } });
    const her = list.length ? await from() : { title: s.cat.name };
    for (const n of list) {
      await Notifications.scheduleNotificationAsync({ identifier: n.key, content: { ...her, body: n.body }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(n.real), channelId: CHANNEL } });
    }
  } catch { /* the phone refused; nothing else depends on it */ }
}

/** For a book that finished while the app was in the background. "Ready" is the day's one message. A failure is always told. */
export async function tell(what: 'ready' | 'failed', body: string) {
  const s = useBilli.getState(), h = new Date().getHours(), day = today();
  if (!s.prefs.push || awake(h, s.prefs.quiet) !== h) return;
  if (what === 'ready') {
    const sent = gone();
    if (Object.values(sent).includes(day)) return;
    s.set({ pushes: { ...s.pushes, sent: { ...sent, ready: day } } });
  }
  try { await Notifications.scheduleNotificationAsync({ content: { ...await from(), body }, trigger: null }); } catch { /* as above */ }
  if (what === 'ready') await planAhead();
}
