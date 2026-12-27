import React from 'react';
import './mobileThemePicker.css';

// Phone appearance: the phone has its own two colour sets, Dark and Light, and nothing else.
// Each picture is painted with that set's real phone colours; tapping one picks it.
const Look = ({ id, label, on, onPick }) => <button type="button" className={`mtp-look${on ? ' is-on' : ''}`} data-look={id} aria-pressed={on} aria-label={`${label} look`} onClick={() => onPick?.(id)}>
  <span className="mtp-mini" aria-hidden="true">
    <span className="mtp-mini-card"><small>Balance</small><b>$5,240</b></span>
    <span className="mtp-mini-row"><i className="w">+2.4%</i><i className="x">−1R</i></span>
  </span>
  <span className="mtp-look-name">{label}{on && <em>In use</em>}</span>
</button>;

export default function MobileThemePicker({ mode = 'dark', theme = 'system', onTheme, modeControl = null }) {
  const key = mode === 'light' ? 'light' : 'dark';
  return <div className="mtp">
    {modeControl}
    <div className="mtp-looks" role="group" aria-label="Looks">
      <Look id="light" label="Light" on={key === 'light'} onPick={onTheme}/>
      <Look id="dark" label="Dark" on={key === 'dark'} onPick={onTheme}/>
    </div>
    <p className="mtp-hint">{theme === 'system' ? 'System follows your phone: light when your phone is light, dark when it is dark.' : `Always ${key}, whatever your phone is set to.`}</p>
  </div>;
}
