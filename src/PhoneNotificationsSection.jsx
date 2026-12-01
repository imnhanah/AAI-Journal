import React, {useEffect, useState} from 'react';
import {Bell, BellRing, CalendarDays, ChevronRight, ClipboardCheck, Clock, Newspaper, NotebookPen, PiggyBank, Sunrise} from 'lucide-react';
import {Popup} from './MobileAccountSettings';
import {useNewsAlertData} from './NewsAlerts.jsx';
import {NEWS_ALERT_MINUTES} from './newsAlertModel.js';
import {PHONE_NOTIFICATIONS_EVENT, SESSION_LIST, readPhoneSettings, writePhoneSettings} from './phoneNotifications.js';
import {openExactAlarmSettings, phoneDiagnostics, phoneNotificationsAvailable, phonePermission, requestPhonePermission, sendTestNotification} from './phoneNotificationsHost.js';

const Tile = ({glyph: Glyph}) => <span className="tj-ma-icon"><Glyph size={19}/></span>;
const Switch = ({label, on, onChange}) => <button type="button" className="tj-ma-switch" role="switch" aria-label={label} aria-checked={on} onClick={() => onChange(!on)}><i aria-hidden="true"/></button>;
const SwitchLine = ({label, note, on, onChange}) => <div className="tj-ma-row is-static tj-pn-line"><span className="tj-ma-copy"><strong>{label}</strong>{note && <small>{note}</small>}</span><Switch label={label} on={on} onChange={onChange}/></div>;

// A row that shows its value and opens a popup with the controls.
function Row({glyph, label, value, children}) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="tj-ma-row" aria-haspopup="dialog" onClick={() => setOpen(true)}><Tile glyph={glyph}/><span className="tj-ma-copy"><strong>{label}</strong></span><span className="tj-ma-value">{value}</span><ChevronRight className="tj-ma-chev" size={17} aria-hidden="true"/></button>
    {open && <Popup title={label} footer={null} onClose={() => setOpen(false)}>{children}</Popup>}
  </>;
}

const TimeField = ({label, value, onChange}) => <label className="tj-pn-time"><span>{label}</span><input type="time" value={value} onChange={(event) => event.target.value && onChange(event.target.value)}/></label>;
const clock12 = (time) => { const [h, m] = time.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

export default function PhoneNotificationsSection() {
  const news = useNewsAlertData();
  const [settings, setSettings] = useState(() => readPhoneSettings());
  const [permission, setPermission] = useState('granted');
  const [test, setTest] = useState('');
  useEffect(() => {
    const sync = () => setSettings(readPhoneSettings());
    window.addEventListener(PHONE_NOTIFICATIONS_EVENT, sync);
    phonePermission().then(setPermission);
    return () => window.removeEventListener(PHONE_NOTIFICATIONS_EVENT, sync);
  }, []);
  if (!phoneNotificationsAvailable()) return null;
  const save = (patch) => setSettings(writePhoneSettings({...settings, ...patch}));
  const master = async (on) => {
    save({enabled: on});
    if (on) setPermission(await requestPhonePermission());
  };
  const newsOn = news?.settings.delivery?.phone !== false;
  const minutes = news?.settings.minutes || [15, 5];
  const setNewsPhone = (on) => news?.setSettings((current) => ({...current, delivery: {...current.delivery, phone: on}}));
  const toggleMinute = (minute) => news?.setSettings((current) => ({...current, minutes: current.minutes.includes(minute) ? current.minutes.filter((value) => value !== minute) : [...current.minutes, minute].sort((a, b) => a - b)}));
  const sessionsOn = SESSION_LIST.filter(({id}) => settings.sessions[id]);
  const runTest = async () => {
    try { await runTestSteps(); } catch (error) { setTest(`Test failed: ${String(error?.message || error)}`); }
  };
  const runTestSteps = async () => {
    setTest('Sending…');
    const sent = await sendTestNotification(setTest);
    setTest(sent.ok ? 'Checking…' : `${sent.error} Checking the phone…`);
    const info = await Promise.race([phoneDiagnostics(), new Promise((resolve) => setTimeout(() => resolve({permission: 'no answer', exact: 'no answer', pending: 0, error: ''}), 6000))]);
    setPermission(info.permission === 'unknown' ? permission : info.permission);
    const facts = `Permission: ${info.permission}. Exact alarms: ${info.exact}. Scheduled alerts: ${info.pending}.${info.error ? ` Error: ${info.error}` : ''}`;
    setTest(sent.ok ? `Test alert is coming in about 10 seconds. Lock your phone or leave the app to see it. ${facts}` : `${sent.error} ${facts}`);
    if (sent.ok && info.exact === 'denied') openExactAlarmSettings();
  };
  const state = (on) => on ? 'On' : 'Off';
  const timed = (key) => settings[key].on ? clock12(settings[key].time) : 'Off';

  return <>
    <div className="tj-mp-sec"><h2>Notifications</h2><span>This phone</span></div>
    <div className="tj-ma-group">
      <div className="tj-ma-row is-static"><Tile glyph={BellRing}/><span className="tj-ma-copy"><strong>Phone notifications</strong><small>Alerts on your lock screen, even when the app is closed</small></span><Switch label="Phone notifications" on={settings.enabled} onChange={master}/></div>
      {settings.enabled && permission === 'needs-update' && <p className="tj-pn-note" role="status">This version of the app can't schedule alerts yet. Install the latest AAICOREFX app update, then they will start.</p>}
      {settings.enabled && permission !== 'granted' && permission !== 'needs-update' && <p className="tj-pn-note" role="status">Notifications are blocked for AAICOREFX. Allow them in Android Settings → Apps → AAICOREFX → Notifications.</p>}
      {settings.enabled && <>
        <Row glyph={Newspaper} label="News events" value={newsOn ? `${minutes.length ? minutes.join(', ') + ' min' : 'At release'}` : 'Off'}>
          <SwitchLine label="News alerts" note="Uses your News filters" on={newsOn} onChange={setNewsPhone}/>
          {newsOn && <div className="tj-pn-chips" role="group" aria-label="Alert before release">{NEWS_ALERT_MINUTES.map((minute) => <button type="button" key={minute} aria-pressed={minutes.includes(minute)} onClick={() => toggleMinute(minute)}>{minute} min</button>)}</div>}
          {newsOn && <small className="tj-pn-hint">You always get one alert when the news is released.</small>}
        </Row>
        <Row glyph={Clock} label="Session reminders" value={sessionsOn.length ? `${sessionsOn.length} on` : 'Off'}>
          {SESSION_LIST.map(({id, label}) => <SwitchLine key={id} label={label} on={settings.sessions[id]} onChange={(on) => save({sessions: {...settings.sessions, [id]: on}})}/>)}
        </Row>
        <Row glyph={NotebookPen} label="Log your trades" value={timed('logTrades')}>
          <SwitchLine label="Remind me" note="Only if no trade is logged yet today" on={settings.logTrades.on} onChange={(on) => save({logTrades: {...settings.logTrades, on}})}/>
          <TimeField label="Time" value={settings.logTrades.time} onChange={(time) => save({logTrades: {...settings.logTrades, time}})}/>
        </Row>
        <Row glyph={ClipboardCheck} label="Journal review" value={timed('journal')}>
          <SwitchLine label="Remind me" note="Weekdays" on={settings.journal.on} onChange={(on) => save({journal: {...settings.journal, on}})}/>
          <TimeField label="Time" value={settings.journal.time} onChange={(time) => save({journal: {...settings.journal, time}})}/>
        </Row>
        <Row glyph={Bell} label="Trades to finish" value={timed('finish')}>
          <SwitchLine label="Morning check" note="Only when a trade is unfinished or a review is waiting" on={settings.finish.on} onChange={(on) => save({finish: {...settings.finish, on}})}/>
          <TimeField label="Time" value={settings.finish.time} onChange={(time) => save({finish: {...settings.finish, time}})}/>
        </Row>
        <Row glyph={Sunrise} label="New week, new levels" value={state(settings.week)}>
          <SwitchLine label="Every Monday" note="08:00, whether or not your routine is on" on={settings.week} onChange={(on) => save({week: on})}/>
        </Row>
        <Row glyph={PiggyBank} label="Savings reminder" value={state(settings.savings)}>
          <SwitchLine label="Savings reminder" note="When your profit allocation is due" on={settings.savings} onChange={(on) => save({savings: on})}/>
        </Row>
        <button type="button" className="tj-ma-row" onClick={runTest}><Tile glyph={BellRing}/><span className="tj-ma-copy"><strong>Send a test alert</strong><small>Arrives in about 10 seconds</small></span></button>
        {test && <p className="tj-pn-note" role="status">{test}</p>}
        <p className="tj-pn-note">Times follow your time zone. On Samsung phones, set AAICOREFX battery to Unrestricted so alerts always arrive.</p>
      </>}
    </div>
  </>;
}
