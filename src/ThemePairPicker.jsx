import React from 'react';
import { Check } from 'lucide-react';
import { THEME_PAIRS, pairFor } from './themePairs.js';
import './themePairPicker.css';

// A theme tile shows both halves: light on the left, dark on the right, each in its own colours.
const Mini = ({ theme }) => <span className="tpp-mini" data-theme={theme} aria-hidden="true"><span className="tpp-side"><i/><i/><i/></span><span className="tpp-page"><b/><u/></span></span>;

// Desktop theme picker: all themes at once as small tiles, so the card stays short and never scrolls.
export default function ThemePairPicker({ mode = 'dark', palettes, onPick, onPreview }) {
  const selected = pairFor(palettes, mode);
  return <div className="tpp">
    <div className="tpp-grid" role="group" aria-label="Themes" onMouseLeave={() => onPreview?.(null)}>
      {THEME_PAIRS.map(pair => {
        const on = pair.id === selected.id;
        return <button key={pair.id} type="button" className={`tpp-card${on ? ' is-on' : ''}`} aria-pressed={on} aria-label={`${pair.name} theme${pair.isNew ? ', new' : ''}, ${pair.sub}`} title={pair.sub}
          onMouseEnter={() => onPreview?.(pair)} onFocus={() => onPreview?.(pair)} onBlur={() => onPreview?.(null)} onClick={() => onPick?.(pair)}>
          <span className="tpp-duo"><Mini theme={`light-${pair.light}`}/><Mini theme={`dark-${pair.dark}`}/>{on && <span className="tpp-tick" aria-hidden="true"><Check size={11} strokeWidth={3.4}/></span>}</span>
          <span className="tpp-name"><b>{pair.name}</b>{pair.isNew && <em>New</em>}</span>
        </button>;
      })}
    </div>
  </div>;
}
