// Talks to the phone's own scheduler (Android app only). The website never loads the plugin.
import { registerPlugin } from '@capacitor/core';
import { isNativeApp } from './nativeShell.js';

export const PHONE_TAP_EVENT = 'aai:phone-notification-tap';
const CHANNEL = 'aai-reminders';
const OWNED = 'aai';
const ICON = { smallIcon: 'ic_stat_aai', iconColor: '#3ecf8e' };

let plugin = null;
// Talk to the plugin built into the APK directly. No extra file has to download first.
const load = async () => {
  if (!isNativeApp()) return null;
  // An APK built before this feature has no native side for the plugin.
  if (window.Capacitor?.isPluginAvailable?.('LocalNotifications') === false) return null;
  if (!plugin) plugin = registerPlugin('LocalNotifications');
  return { ln: plugin };
};

export const phoneNotificationsAvailable = () => isNativeApp();

export async function phonePermission() {
  const ln = (await load())?.ln;
  if (!ln) return isNativeApp() ? 'needs-update' : 'unavailable';
  try { return (await ln.checkPermissions()).display; } catch { return 'denied'; }
}

export async function requestPhonePermission() {
  const ln = (await load())?.ln;
  if (!ln) return isNativeApp() ? 'needs-update' : 'unavailable';
  try {
    const current = await ln.checkPermissions();
    if (current.display === 'granted') return 'granted';
    return (await ln.requestPermissions()).display;
  } catch { return 'denied'; }
}

// Replace everything this app scheduled with `plan`. Safe to call as often as needed.
export async function applyPhonePlan(plan) {
  const ln = (await load())?.ln;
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
        id: item.id, title: item.title, body: item.body, channelId: CHANNEL, ...ICON,
        schedule: { at: new Date(item.at), allowWhileIdle: true },
        extra: { owner: OWNED, route: item.route },
      })),
    });
    return { scheduled: plan.length };
  } catch { return { scheduled: 0 }; }
}

// Opening the app from a notification: tell the page which place to open.
export async function startPhoneNotificationTaps() {
  const ln = (await load())?.ln;
  if (!ln) return;
  ln.addListener('localNotificationActionPerformed', (event) => {
    const route = event?.notification?.extra?.route;
    if (route) window.dispatchEvent(new CustomEvent(PHONE_TAP_EVENT, { detail: { route } }));
  });
}

// For the "Send a test alert" button: what the phone allows right now, and one alert in ~10 seconds.
export async function phoneDiagnostics() {
  const ln = (await load())?.ln;
  if (!ln) return { available: false };
  const out = { available: true, permission: 'unknown', exact: 'unknown', pending: 0, error: '' };
  try { out.permission = (await ln.checkPermissions()).display; } catch (error) { out.error = String(error?.message || error); }
  try { out.exact = (await ln.checkExactNotificationSetting()).exact_alarm; } catch { /* older Android: no setting */ }
  try { out.pending = ((await ln.getPending()).notifications || []).filter((n) => n.extra?.owner === OWNED).length; } catch (error) { out.error = out.error || String(error?.message || error); }
  return out;
}

const within = (promise, label, ms = 6000) => Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error(`${label} did not answer in ${ms / 1000}s`)), ms))]);

export async function sendTestNotification(onStep = () => {}) {
  try {
    onStep('Loading the notification plugin…');
    const ln = (await within(load(), 'Loading the plugin'))?.ln;
    if (!ln) return { ok: false, error: 'This app version cannot schedule alerts yet.' };
    onStep('Checking permission…');
    let permission = (await within(ln.checkPermissions(), 'Checking permission')).display;
    if (permission !== 'granted') {
      onStep('Asking Android for permission…');
      permission = (await within(ln.requestPermissions(), 'The permission request', 20000)).display;
    }
    if (permission !== 'granted') return { ok: false, error: 'Android notifications are blocked for AAICOREFX.' };
    onStep('Creating the alert channel…');
    await within(Promise.resolve(ln.createChannel?.({ id: CHANNEL, name: 'Reminders', description: 'News, sessions and journal reminders', importance: 4, visibility: 1 })), 'Creating the channel');
    onStep('Scheduling the alert…');
    await within(ln.schedule({ notifications: [{ id: 2000000001, title: 'Test alert', body: 'Phone notifications are working.', channelId: CHANNEL, ...ICON, schedule: { at: new Date(Date.now() + 10000), allowWhileIdle: true }, extra: { owner: 'test', route: 'dashboard' } }] }), 'Scheduling');
    return { ok: true };
  } catch (error) { return { ok: false, error: String(error?.message || error) }; }
}

export async function openExactAlarmSettings() {
  const ln = (await load())?.ln;
  try { await ln?.changeExactNotificationSetting(); } catch { /* not available */ }
}
