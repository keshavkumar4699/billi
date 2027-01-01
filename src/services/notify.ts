import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { awake, planNotices } from '../care/notices';
import { usualHour, useBilli } from '../state/store';
import { now } from './clock';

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

/** Replaces everything that is waiting with what would happen from this moment on. */
export async function planAhead() {
  const s = useBilli.getState();
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (s.step !== 'home' || !s.prefs.push) return;
    // Days skipped with the preview tools are only in the app. The phone keeps real time.
    const ahead = now() - Date.now();
    const list = planNotices({ cat: s.cat.name, child: s.reader.child, goal: s.reader.goal, care: s.care, hour: usualHour(s), quiet: s.prefs.quiet, plan: s.plan }, new Date(now()));
    for (const n of list.slice(0, 40)) {
      await Notifications.scheduleNotificationAsync({ identifier: n.key, content: { body: n.body, title: s.cat.name }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(+n.at - ahead), channelId: CHANNEL } });
    }
  } catch { /* the phone refused; nothing else depends on it */ }
}

/** For something that has just finished or failed while the app was in the background. */
export async function tell(body: string) {
  const s = useBilli.getState(), h = new Date().getHours();
  if (!s.prefs.push || awake(h, s.prefs.quiet) !== h) return;
  try { await Notifications.scheduleNotificationAsync({ content: { title: s.cat.name, body }, trigger: null }); } catch { /* as above */ }
}
