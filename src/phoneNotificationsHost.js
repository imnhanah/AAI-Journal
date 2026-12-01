// Talks to the phone's own scheduler (Android app only). The website never loads the plugin.
import { isNativeApp } from './nativeShell.js';

export const PHONE_TAP_EVENT = 'aai:phone-notification-tap';
const CHANNEL = 'aai-reminders';
const OWNED = 'aai';

let plugin = null;
const load = async () => {
  if (!isNativeApp()) return null;
  // An APK built before this feature has no native side for the plugin.
  if (window.Capacitor?.isPluginAvailable?.('LocalNotifications') === false) return null;
  try { if (!plugin) plugin = (await import('@capacitor/local-notifications')).LocalNotifications; } catch { return null; }
  return plugin;
};

export const phoneNotificationsAvailable = () => isNativeApp();

export async function phonePermission() {
  const ln = await load();
  if (!ln) return isNativeApp() ? 'needs-update' : 'unavailable';
  try { return (await ln.checkPermissions()).display; } catch { return 'denied'; }
}

export async function requestPhonePermission() {
  const ln = await load();
  if (!ln) return isNativeApp() ? 'needs-update' : 'unavailable';
  try {
    const current = await ln.checkPermissions();
    if (current.display === 'granted') return 'granted';
    return (await ln.requestPermissions()).display;
  } catch { return 'denied'; }
}

// Replace everything this app scheduled with `plan`. Safe to call as often as needed.
export async function applyPhonePlan(plan) {
  const ln = await load();
  if (!ln) return { scheduled: 0 };
  try {
    await ln.createChannel?.({ id: CHANNEL, name: 'Reminders', description: 'News, sessions and journal reminders', importance: 4, visibility: 1 });
    const pending = await ln.getPending();
    const ours = (pending.notifications || []).filter((n) => n.extra?.owner === OWNED);
    if (ours.length) await ln.cancel({ notifications: ours.map((n) => ({ id: n.id })) });
    if (!plan.length) return { scheduled: 0 };
    if ((await ln.checkPermissions()).display !== 'granted') return { scheduled: 0 };
    await ln.schedule({
      notifications: plan.map((item) => ({
        id: item.id, title: item.title, body: item.body, channelId: CHANNEL,
        schedule: { at: new Date(item.at), allowWhileIdle: true },
        extra: { owner: OWNED, route: item.route },
      })),
    });
    return { scheduled: plan.length };
  } catch { return { scheduled: 0 }; }
}

// Opening the app from a notification: tell the page which place to open.
export async function startPhoneNotificationTaps() {
  const ln = await load();
  if (!ln) return;
  ln.addListener('localNotificationActionPerformed', (event) => {
    const route = event?.notification?.extra?.route;
    if (route) window.dispatchEvent(new CustomEvent(PHONE_TAP_EVENT, { detail: { route } }));
  });
}
