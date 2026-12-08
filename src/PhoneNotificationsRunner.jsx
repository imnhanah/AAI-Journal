import {useEffect, useState} from 'react';
import {isNativeApp} from './nativeShell.js';
import {useNewsAlertData} from './NewsAlerts.jsx';
import {PHONE_NOTIFICATIONS_EVENT, planPhoneNotifications, readPhoneSettings} from './phoneNotifications.js';
import {PHONE_TAP_EVENT, applyPhonePlan, startPhoneNotificationTaps} from './phoneNotificationsHost.js';

// Keeps the phone's schedule in step with the app. Renders nothing; does nothing outside the Android app.
export default function PhoneNotificationsRunner({account, reviews, ready, isRunning, timeZone, onOpen}) {
  const news = useNewsAlertData();
  const [settings, setSettings] = useState(() => readPhoneSettings());
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!isNativeApp()) return undefined;
    const sync = () => setSettings(readPhoneSettings());
    const wake = () => { if (document.visibilityState === 'visible') setTick((n) => n + 1); };
    const tap = (event) => onOpen?.(event.detail.route);
    window.addEventListener(PHONE_NOTIFICATIONS_EVENT, sync);
    window.addEventListener(PHONE_TAP_EVENT, tap);
    document.addEventListener('visibilitychange', wake);
    startPhoneNotificationTaps();
    return () => { window.removeEventListener(PHONE_NOTIFICATIONS_EVENT, sync); window.removeEventListener(PHONE_TAP_EVENT, tap); document.removeEventListener('visibilitychange', wake); };
  }, []);
  const events = news?.events || [];
  const eventsKey = events.map((event) => `${event.isoDate}${event.title}`).join('|');
  const newsOn = news?.settings.delivery?.phone !== false;
  const minutes = news?.settings.minutes || [15, 5];
  useEffect(() => {
    if (!isNativeApp() || !ready || !account || account.isPlaceholder) return undefined;
    const timer = window.setTimeout(() => {
      const plan = planPhoneNotifications({
        settings: {...settings, news: newsOn}, timeZone, events, newsMinutes: minutes, workspaceId: account.id, account,
        trades: account.trades || [], reviews: (reviews || []).filter((review) => review.accountId === account.id), isRunning,
      });
      applyPhonePlan(plan);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [settings, ready, account, reviews, eventsKey, newsOn, minutes.join(','), timeZone, tick]);
  return null;
}
