import React from 'react';
import { Check } from 'lucide-react';
import { THEME_PAIRS, pairFor } from './themePairs.js';
import './mobileThemePicker.css';

// One round swatch per theme: its background on one side, its accent on the other.
// The swatch carries the theme's own data-theme, so it reads that theme's real tokens.
const Swatch = ({ pair, mode, on, onPick }) => <button type="button" className={`mtp-th${on ? ' is-on' : ''}`} data-pair={pair.id} aria-pressed={on} aria-label={`${pair.name} theme${pair.isNew ? ', new' : ''}`} onClick={() => onPick?.(pair)}>
  <span className="mtp-ring">
    <span className="mtp-sw" data-theme={`${mode}-${pair[mode]}`} aria-hidden="true">{on && <span className="mtp-ck"><Check size={12} strokeWidth={3.4}/></span>}</span>
    {pair.isNew && <i className="mtp-new" aria-hidden="true"/>}
  </span>
  <span className="mtp-name">{pair.name}</span>
</button>;

// Phone theme picker: the mode switch, a slim line for the theme in use, and all themes at once.
export default function MobileThemePicker({ mode = 'dark', palettes, onPick, modeControl = null }) {
  const key = mode === 'light' ? 'light' : 'dark';
  const selected = pairFor(palettes, key);
  return <div className="mtp">
    {modeControl}
    <div className="mtp-now" data-theme={`${key}-${selected[key]}`} aria-label={`${selected.name} theme in use`}>
      <span className="mtp-now-sw" aria-hidden="true"/>
      <span className="mtp-now-text"><small>Now wearing</small><b>{selected.name}</b></span>
      <em>{selected.sub}</em>
    </div>
    <div className="mtp-grid" role="group" aria-label="Themes">{THEME_PAIRS.map(pair => <Swatch key={pair.id} pair={pair} mode={key} on={pair.id === selected.id} onPick={onPick}/>)}</div>
    <p className="mtp-hint">All {THEME_PAIRS.length} themes, each with a light and a dark look.</p>
  </div>;
}
