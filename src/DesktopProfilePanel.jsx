// Desktop Profile in the side panel (shell v2, after aaicorefx-desktop-shell.html). Presentation only:
// ProfileSettingsModal owns every value and handler, exactly as it does for the phone layout.
import { CalendarDays, Check, Clock3, Globe, ImagePlus, KeyRound, Lock, LogOut, Monitor, Moon, PanelRight, Palette, Pencil, Sun, Trash2, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ThemeSelect } from './JournalControls';
import ThemePairPicker from './ThemePairPicker.jsx';
import { THEME_PAIRS, pairFor } from './themePairs.js';
import { AAIProfileCard, AAISettingsCard } from './aai/AAIProfileSection.jsx';
import './desktopProfile.css';

const TIMEZONES = ['Africa/Accra', 'Europe/London', 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'Asia/Dubai'];

const Card = ({ id, icon: Icon, title, sub, aside, className = '', children }) => <section id={id} className={`sp-card ${className}`}>
  <header className="sp-card-head"><i aria-hidden="true"><Icon size={16} strokeWidth={2.2}/></i><div><h3>{title}</h3>{sub && <small>{sub}</small>}</div>{aside && <div className="sp-card-aside">{aside}</div>}</header>
  {children}
</section>;

const Switch = ({ on, label, disabled, onChange }) => <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className={`pf2-sw ${on ? 'is-on' : ''}`} onClick={onChange}><i/></button>;

// "Now" in the chosen zone and formats, so the preview shows exactly what the app will show.
function nowPreview({ timezone, dateFormat, timeFormat }) {
  const now = new Date();
  try {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: timezone, day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(now).map((part) => [part.type, part.value]));
    const date = dateFormat === 'MM/DD/YYYY' ? `${parts.month}/${parts.day}/${parts.year}` : dateFormat === 'YYYY-MM-DD' ? `${parts.year}-${parts.month}-${parts.day}` : `${parts.day}/${parts.month}/${parts.year}`;
    const time = new Intl.DateTimeFormat(timeFormat === '24' ? 'en-GB' : 'en-US', { timeZone: timezone, hour: 'numeric', minute: '2-digit', hour12: timeFormat !== '24' }).format(now);
    return `${date} · ${time}`;
  } catch { return '—'; }
}

export default function DesktopProfilePanel({ page = null, identity, photo, appearance, region, panels, privacy, sync, password, onDelete, onSignOutAll, onClose, onSave, saveDisabled, saving, dirty }) {
  const photoRef = useRef(null);
  const [signOutAllConfirm, setSignOutAllConfirm] = useState(false);
  const currentName = pairFor(appearance.palettes, appearance.mode).name;
  const headBlock = <>
    <header className="pf2-head">
      <div className="pf2-av-wrap">
        <button type="button" className="pf2-av" aria-label="Change profile photo" onClick={() => photoRef.current?.click()}>{photo.image ? <img src={photo.image} alt=""/> : photo.initials}</button>
        <button type="button" className="pf2-av-tool" aria-label="Upload photo" title="Upload photo" onClick={() => photoRef.current?.click()}><ImagePlus size={12}/></button>
        <input ref={photoRef} type="file" accept="image/*" hidden onChange={(event) => { photo.onUpload(event.target.files); event.target.value = ''; }}/>
      </div>
      <div className="pf2-id">
        <div className="pf2-name">{identity.editing
          ? <input className="tj-input pf2-name-in" autoFocus maxLength={40} aria-label="Display name" value={identity.name} onChange={(event) => identity.onName(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && identity.onEdit()}/>
          : <><h2>{identity.name.trim() || 'Your name'}</h2>{identity.verified && <span className="pf2-vf"><Check size={11} strokeWidth={3.2}/>Verified</span>}</>}</div>
        <small>{identity.email || 'No email address'}</small>
      </div>
      <button type="button" className="pf2-btn" onClick={identity.onEdit}>{identity.editing ? <><Check size={15} strokeWidth={2.6}/>Done</> : <><Pencil size={15}/>Edit</>}</button>
      {!page && <button type="button" className="tj-modal-close sp-close" aria-label="Close profile" title="Close (Esc)" onClick={onClose}><X size={16} strokeWidth={2.4}/></button>}
    </header>
    {photo.message && <p className="pf2-note" role="status">{photo.message}</p>}
    <div className="sp-summary">
      <div><small>Member since</small><b>{identity.memberSince}</b></div>
      <div><small>Last sign-in</small><b>{identity.lastSignIn}</b></div>
      <div><small>Theme</small><b>{currentName}</b></div>
    </div>
  </>;
  const cardsBlock = <>
        <Card id="set-look" icon={Palette} title="Appearance" sub="15 themes, each with a light and dark look. Hover to preview, click to keep."
          aside={<div className="sp-seg pf2-mode" role="group" aria-label="Appearance mode">{[['light', 'Light', Sun], ['dark', 'Dark', Moon], ['system', 'Auto', Monitor]].map(([value, label, Icon]) => <button key={value} type="button" aria-pressed={appearance.theme === value} onClick={() => appearance.onTheme(value)}><Icon size={14}/>{label}</button>)}</div>}>
          <ThemePairPicker mode={appearance.mode} palettes={appearance.palettes} onPick={appearance.onPair} onPreview={appearance.onPreviewPair}/>
        </Card>
        <Card id="set-region" icon={Globe} title="Region & display" sub="Applies across the whole app.">
          <div className="sp-grid sp-c2 pf2-region">
            <div className="tj-field"><span className="tj-field-label">Time zone</span><ThemeSelect label="Time zone" value={region.timezone} onChange={(event) => region.onTimezone(event.target.value)}>{TIMEZONES.map((zone) => <option key={zone} value={zone}>{zone}</option>)}</ThemeSelect></div>
            <div className="tj-field"><span className="tj-field-label">Week starts on</span><div className="sp-seg" role="group" aria-label="Week starts on">{[['monday', 'Monday'], ['sunday', 'Sunday']].map(([value, label]) => <button key={value} type="button" aria-pressed={region.weekStart === value} onClick={() => region.onWeekStart(value)}>{label}</button>)}</div></div>
            <div className="tj-field"><span className="tj-field-label">Date format</span><ThemeSelect label="Date format" value={region.dateFormat} onChange={(event) => region.onDateFormat(event.target.value)}>{['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'].map((format) => <option key={format} value={format}>{format}</option>)}</ThemeSelect></div>
            <div className="tj-field"><span className="tj-field-label">Time format</span><ThemeSelect label="Time format" value={region.timeFormat} onChange={(event) => region.onTimeFormat(event.target.value)}><option value="12">12-hour (AM/PM)</option><option value="24">24-hour</option></ThemeSelect></div>
          </div>
          <div className="pf2-prv"><small>Preview</small><b>{nowPreview(region)}</b><span>{region.timezone} · week starts {region.weekStart === 'sunday' ? 'Sunday' : 'Monday'}</span></div>
        </Card>
        <Card id="set-panels" icon={PanelRight} title="Panels" sub={page ? "Where Log trade, Trade Plans and Review open. Everything else opens as a page." : "Where Log trade, Trade Plans and Profile open."} aside={<span className="pf2-chip">Previews live</span>}>
          <div className="pf2-sides" role="radiogroup" aria-label="Panel side">
            {[['left', 'Left side', 'After the sidebar'], ['right', 'Right side', 'At the right edge']].map(([value, label, note]) => <button key={value} type="button" role="radio" aria-checked={panels.position === value} className={`pf2-sd ${panels.position === value ? 'is-on' : ''}`} onClick={() => panels.onPosition(value)}>
              <span className={`pf2-sdv is-${value}`} aria-hidden="true"><i/><u/></span><span><b>{label}</b><small>{note}</small></span><em aria-hidden="true"><Check size={13} strokeWidth={3}/></em>
            </button>)}
          </div>
          <div className="pf2-row is-line"><div><b>Panel behavior</b><p>Push makes room beside the page; Overlay dims it. Narrow windows always overlay.</p></div>
            <div className="sp-seg pf2-w190" role="radiogroup" aria-label="Panel behavior">{[['push', 'Push'], ['overlay', 'Overlay']].map(([value, label]) => <button key={value} type="button" role="radio" aria-checked={panels.behavior === value} aria-pressed={panels.behavior === value} onClick={() => panels.onBehavior(value)}>{label}</button>)}</div></div>
        </Card>
        <AAIProfileCard Card={Card} Switch={Switch}/>
        <Card id="set-privacy" icon={Lock} title="Privacy & security" sub="Session, screen privacy and backup.">
          <div className="pf2-row"><div><b>Sign-in session</b><p>How long you stay signed in on this device.</p></div>
            <div className="sp-seg pf2-w230" role="group" aria-label="Sign-in session">{[[90, '1h 30m'], [0, 'Stay signed in']].map(([value, label]) => <button key={value} type="button" aria-pressed={privacy.session === value} onClick={() => privacy.onSession(value)}>{label}</button>)}</div></div>
          <div className="pf2-row is-line"><div><b>Privacy screen</b><p>Blur the journal after inactivity.</p></div>
            <div className="pf2-r2"><div className={`pf2-pto ${privacy.enabled ? '' : 'is-dim'}`}><ThemeSelect label="Privacy timeout" value={privacy.timeout} disabled={!privacy.enabled} onChange={(event) => privacy.onTimeout(Number(event.target.value))}><option value={5}>5 minutes</option><option value={15}>15 minutes</option><option value={60}>1 hour</option></ThemeSelect></div><Switch on={privacy.enabled} label="Privacy screen" onChange={privacy.onToggle}/></div></div>
          <div className="pf2-row is-line"><div><b>Cloud sync</b><p>{sync.note}</p></div>
            <div className="pf2-r2"><Switch on={sync.on} label="Cloud sync" onChange={sync.onToggle}/><button type="button" className="pf2-btn" disabled={!sync.on || sync.syncing} onClick={sync.onSync}>{sync.syncing ? 'Syncing…' : 'Sync now'}</button></div></div>
          <div className="pf2-row is-line"><div><b>Change password</b><p>Set a new password for this account.</p></div>
            <button type="button" className="pf2-btn" aria-expanded={password.open} onClick={password.open ? password.onClose : password.onOpen}><KeyRound size={15}/>{password.open ? 'Cancel' : 'Change password'}</button></div>
          {password.open && <div className="pf2-pw">
            <p className="pf2-pw-note">Changing your password signs you out on your other devices.</p>
            <input type="password" className="tj-input" aria-label="New password" placeholder="New password" autoComplete="new-password" value={password.next} onChange={(event) => password.onNext(event.target.value)}/>
            <input type="password" className="tj-input" aria-label="Confirm password" placeholder="Confirm password" autoComplete="new-password" value={password.confirm} onChange={(event) => password.onConfirm(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && password.onSubmit()}/>
            <button type="button" className="pf2-btn is-pri" disabled={password.busy} onClick={password.onSubmit}>{password.busy ? 'Saving…' : 'Save password'}</button>
            {password.status && <span className={`pf2-pws ${password.status.type === 'error' ? 'is-err' : 'is-ok'}`} role="status">{password.status.text}</span>}
          </div>}
          <div className="pf2-row is-line"><div><b>Sign out of all devices</b><p>Signs out your account everywhere, including this device.</p></div>
            {signOutAllConfirm
              ? <div className="pf2-signout-confirm"><span>Sign out everywhere?</span><button type="button" className="pf2-btn" onClick={() => setSignOutAllConfirm(false)}>Cancel</button><button type="button" className="pf2-btn is-dng" onClick={() => { setSignOutAllConfirm(false); onSignOutAll?.(); }}><LogOut size={15}/>Sign out all</button></div>
              : <button type="button" className="pf2-btn is-dng" onClick={() => setSignOutAllConfirm(true)}><LogOut size={15}/>Sign out of all devices</button>}
          </div>
        </Card>
        <section id="set-delete" className="sp-card pf2-danger"><div className="pf2-row"><div><b>Delete profile</b><p>Starts a 14-day deletion countdown. Your account becomes read-only and you can still export your records.</p></div><button type="button" className="pf2-btn is-dng" onClick={onDelete}><Trash2 size={15}/>Delete profile</button></div></section>
  </>;
  // Settings page (desktop): its own layout, same values and handlers. The side panel below is unchanged.
  if (page) return <SettingsYou page={page} identity={identity} photo={photo} photoRef={photoRef} appearance={appearance} region={region} panels={panels} privacy={privacy} sync={sync} password={password} onDelete={onDelete} onSignOutAll={onSignOutAll} signOutAllConfirm={signOutAllConfirm} setSignOutAllConfirm={setSignOutAllConfirm}/>;
  return <div className="sp-form pf2">
    {headBlock}
    <div className="sp-scroll pf2-scroll">
      <div className="sp-pane">
        {cardsBlock}
      </div>
    </div>
    <footer className="sp-foot">
      <span className={`sp-foot-msg ${dirty ? 'is-dirty' : ''}`} role="status">{dirty ? 'Unsaved changes' : 'All settings saved'}</span>
      <button type="button" className="pf2-btn" onClick={onClose}>Cancel</button>
      <button type="button" className="pf2-btn is-pri" disabled={saveDisabled} onClick={onSave}>{saving ? 'Saving…' : 'Save profile'}</button>
    </footer>
  </div>;
}

// ── Settings page (desktop): profile strip and the "You" cards ─────────────────────────────
const MODE_LABEL = { light: 'Light', dark: 'Dark', system: 'Auto' };
const ModeSeg = ({ value, onChange }) => <div className="sp-seg tj-sy-seg" role="group" aria-label="Appearance mode">{[['light', 'Light', Sun], ['dark', 'Dark', Moon], ['system', 'Auto', Monitor]].map(([key, label, Icon]) => <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}><Icon size={13}/>{label}</button>)}</div>;
const SyCard = ({ id, icon: Icon, title, sub, aside, className = '', children }) => <section id={id} className={`tj-sy-card ${className}`}>
  <header className="tj-sy-head"><i aria-hidden="true"><Icon size={15}/></i><div><h3>{title}</h3>{sub && <small>{sub}</small>}</div>{aside && <div className="tj-sy-aside">{aside}</div>}</header>
  {children}
</section>;
// A theme as a round swatch: light and dark halves of its own palette, with its accent glowing in the middle.
const Swatch = ({ pair, mode }) => <span className="tj-sy-sw" aria-hidden="true"><i data-theme={`light-${pair.light}`}/><i data-theme={`dark-${pair.dark}`}/><b data-theme={`${mode}-${pair[mode]}`}/></span>;

function SettingsYou({ page, identity, photo, photoRef, appearance, region, panels, privacy, sync, password, onDelete, onSignOutAll, signOutAllConfirm, setSignOutAllConfirm }) {
  const [hover, setHover] = useState(null);
  const current = pairFor(appearance.palettes, appearance.mode);
  const shown = hover || current;
  const modeName = MODE_LABEL[appearance.theme] || (appearance.mode === 'light' ? 'Light' : 'Dark');
  const previewPair = (pair) => { setHover(pair); appearance.onPreviewPair?.(pair); };
  const head = <div className="tj-sy-id">
    <div className="tj-sy-av-wrap">
      <button type="button" className="tj-sy-av" aria-label="Change profile photo" onClick={() => photoRef.current?.click()}>{photo.image ? <img src={photo.image} alt=""/> : photo.initials}</button>
      <span className="tj-sy-online" aria-hidden="true"/>
      <button type="button" className="tj-sy-av-tool" aria-label="Upload photo" title="Upload photo" onClick={() => photoRef.current?.click()}><ImagePlus size={12}/></button>
      <input ref={photoRef} type="file" accept="image/*" hidden onChange={(event) => { photo.onUpload(event.target.files); event.target.value = ''; }}/>
    </div>
    <div className="tj-sy-who">
      <div className="tj-sy-name">{identity.editing
        ? <input className="tj-sy-line tj-sy-name-in" autoFocus maxLength={40} aria-label="Display name" value={identity.name} onChange={(event) => identity.onName(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && identity.onEdit()}/>
        : <><h2>{identity.name.trim() || 'Your name'}</h2>{identity.verified && <span className="tj-sy-tag"><Check size={11} strokeWidth={3}/>Verified</span>}</>}</div>
      <small className="tj-sy-mail">{identity.email || 'No email address'}</small>
      {photo.message && <small className="tj-sy-note" role="status">{photo.message}</small>}
      <div className="tj-sy-pills">
        <span><i><CalendarDays size={12}/></i><em>Member since</em><b>{identity.memberSince}</b></span>
        <span><i><Clock3 size={12}/></i><em>Last sign-in</em><b>{identity.lastSignIn}</b></span>
        <span><Swatch pair={current} mode={appearance.mode}/><em>Theme</em><b>{current.name} · {modeName}</b></span>
      </div>
    </div>
  </div>;
  const edit = <button type="button" className="tj-sy-btn" onClick={identity.onEdit}>{identity.editing ? <><Check size={14} strokeWidth={2.6}/>Done</> : <><Pencil size={14}/>Edit profile</>}</button>;
  const cards = <div className="tj-sy">
    <SyCard id="set-look" icon={Palette} title="Appearance" sub={`${THEME_PAIRS.length} themes, each with a light and dark look. Hover to preview, click to keep.`} aside={<ModeSeg value={appearance.theme} onChange={appearance.onTheme}/>}>
      <div className="tj-sy-look">
        <div className="tj-sy-themes" role="radiogroup" aria-label="Themes" onMouseLeave={() => previewPair(null)}>{THEME_PAIRS.map((pair) => <button key={pair.id} type="button" role="radio" aria-checked={pair.id === current.id} aria-label={`${pair.name} theme`} className={pair.id === current.id ? 'is-on' : ''}
          onClick={() => { setHover(null); appearance.onPair(pair); }} onMouseEnter={() => previewPair(pair)} onFocus={() => previewPair(pair)} onBlur={() => previewPair(null)}>
          <Swatch pair={pair} mode={appearance.mode}/><span>{pair.name}</span>
        </button>)}</div>
        <div className="tj-sy-prev" aria-hidden="true">
          <span data-theme={`light-${shown.light}`}><i/><u/><u/></span>
          <span data-theme={`dark-${shown.dark}`}><i/><u/><u/></span>
          <b>{shown.name} · {modeName}</b>
        </div>
      </div>
    </SyCard>
    <SyCard id="set-region" icon={Globe} title="Region & display" sub="Applies across the whole app." aside={<span className="tj-sy-prv"><em>Preview</em><b>{nowPreview(region)}</b></span>}>
      <div className="tj-sy-four">
        <div className="tj-sy-field"><span>Time zone</span><ThemeSelect label="Time zone" value={region.timezone} onChange={(event) => region.onTimezone(event.target.value)}>{TIMEZONES.map((zone) => <option key={zone} value={zone}>{zone}</option>)}</ThemeSelect></div>
        <div className="tj-sy-field"><span>Date format</span><ThemeSelect label="Date format" value={region.dateFormat} onChange={(event) => region.onDateFormat(event.target.value)}>{['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'].map((format) => <option key={format} value={format}>{format}</option>)}</ThemeSelect></div>
        <div className="tj-sy-field"><span>Time format</span><ThemeSelect label="Time format" value={region.timeFormat} onChange={(event) => region.onTimeFormat(event.target.value)}><option value="12">12-hour (AM/PM)</option><option value="24">24-hour</option></ThemeSelect></div>
        <div className="tj-sy-field"><span>Week starts on</span><div className="sp-seg tj-sy-seg" role="group" aria-label="Week starts on">{[['monday', 'Monday'], ['sunday', 'Sunday']].map(([value, label]) => <button key={value} type="button" aria-pressed={region.weekStart === value} onClick={() => region.onWeekStart(value)}>{label}</button>)}</div></div>
      </div>
    </SyCard>
    <SyCard id="set-panels" icon={PanelRight} title="Panels" sub="Where Log trade, Trade Plans and Review open. Everything else opens as a page." aside={<span className="tj-sy-tag">Previews live</span>}>
      <div className="tj-sy-panels">
        <span className="tj-sy-cap">Side</span><span className="tj-sy-cap">Panel behavior</span>
        {[['left', 'Left side', 'After the sidebar'], ['right', 'Right side', 'At the right edge']].map(([value, label, note]) => <button key={value} type="button" role="radio" aria-checked={panels.position === value} className={`tj-sy-tile${panels.position === value ? ' is-on' : ''}`} onClick={() => panels.onPosition(value)}>
          <span className={`tj-sy-draw is-${value}`} aria-hidden="true"><i/></span><span><b>{label}</b><small>{note}</small></span></button>)}
        {[['push', 'Push', 'Makes room beside the page'], ['overlay', 'Overlay', 'Dims the page behind']].map(([value, label, note]) => <button key={value} type="button" role="radio" aria-checked={panels.behavior === value} className={`tj-sy-tile${panels.behavior === value ? ' is-on' : ''}`} onClick={() => panels.onBehavior(value)}>
          <span className={`tj-sy-draw is-${value}`} aria-hidden="true"><i/><u/></span><span><b>{label}</b><small>{note}</small></span></button>)}
      </div>
      <p className="tj-sy-foot">Narrow windows always overlay.</p>
    </SyCard>
    <AAISettingsCard Card={SyCard}/>
    <SyCard id="set-privacy" icon={Lock} title="Privacy & security" sub="Session, screen privacy, backup and your profile.">
      <div className="tj-sy-six">
        <div className="tj-sy-cell"><b>Sign-in session</b><small>How long you stay signed in on this device.</small>
          <div className="sp-seg tj-sy-seg" role="group" aria-label="Sign-in session">{[[90, '1h 30m'], [0, 'Stay signed in']].map(([value, label]) => <button key={value} type="button" aria-pressed={privacy.session === value} onClick={() => privacy.onSession(value)}>{label}</button>)}</div></div>
        <div className="tj-sy-cell"><b>Privacy screen</b><small>Blur the journal after inactivity.</small>
          <div className="tj-sy-inline"><Switch on={privacy.enabled} label="Privacy screen" onChange={privacy.onToggle}/><div className={`tj-sy-pto${privacy.enabled ? '' : ' is-dim'}`}><ThemeSelect label="Privacy timeout" value={privacy.timeout} disabled={!privacy.enabled} onChange={(event) => privacy.onTimeout(Number(event.target.value))}><option value={5}>5 minutes</option><option value={15}>15 minutes</option><option value={60}>1 hour</option></ThemeSelect></div></div></div>
        <div className="tj-sy-cell"><b>Cloud sync</b><small>{sync.note}</small>
          <div className="tj-sy-inline"><Switch on={sync.on} label="Cloud sync" onChange={sync.onToggle}/><button type="button" className="tj-sy-link" disabled={!sync.on || sync.syncing} onClick={sync.onSync}>{sync.syncing ? 'Syncing…' : 'Sync now'}</button></div></div>
        <div className="tj-sy-cell"><b>Change password</b><small>Set a new password. Your other devices sign out.</small>
          {password.open ? <div className="tj-sy-pw">
            <input type="password" className="tj-sy-line" aria-label="New password" placeholder="New password" autoComplete="new-password" value={password.next} onChange={(event) => password.onNext(event.target.value)}/>
            <input type="password" className="tj-sy-line" aria-label="Confirm password" placeholder="Confirm password" autoComplete="new-password" value={password.confirm} onChange={(event) => password.onConfirm(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && password.onSubmit()}/>
            <div className="tj-sy-inline"><button type="button" className="tj-sy-btn is-pri" disabled={password.busy} onClick={password.onSubmit}>{password.busy ? 'Saving…' : 'Save password'}</button><button type="button" className="tj-sy-link" onClick={password.onClose}>Cancel</button></div>
            {password.status && <small className={password.status.type === 'error' ? 'is-err' : 'is-ok'} role="status">{password.status.text}</small>}
          </div> : <button type="button" className="tj-sy-btn" onClick={password.onOpen}><KeyRound size={14}/>Change password</button>}</div>
        <div className="tj-sy-cell"><b>Sign out of all devices</b><small>Signs you out everywhere, this device too.</small>
          {signOutAllConfirm
            ? <div className="tj-sy-inline"><button type="button" className="tj-sy-btn is-red" onClick={() => { setSignOutAllConfirm(false); onSignOutAll?.(); }}><LogOut size={14}/>Sign out all</button><button type="button" className="tj-sy-link" onClick={() => setSignOutAllConfirm(false)}>Cancel</button></div>
            : <button type="button" className="tj-sy-btn is-red" onClick={() => setSignOutAllConfirm(true)}><LogOut size={14}/>Sign out of all devices</button>}</div>
        <div className="tj-sy-cell is-danger" id="set-delete"><b>Delete profile</b><small>14-day countdown. Read-only, and you can still export your records.</small>
          <button type="button" className="tj-sy-btn is-red" onClick={onDelete}><Trash2 size={14}/>Delete profile</button></div>
      </div>
    </SyCard>
  </div>;
  return <>{createPortal(head, page.header)}{page.edit && createPortal(edit, page.edit)}{createPortal(cards, page.you)}</>;
}
