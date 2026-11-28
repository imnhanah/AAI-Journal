import React, { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { THEME_PAIRS, VISIBLE_THEMES, pairFor } from './themePairs.js';
import './themePairPicker.css';

// A theme card shows both halves: light on the left, dark on the right, each with its own sidebar colour.
const Mini = ({ theme }) => <span className="tpp-mini" data-theme={theme} aria-hidden="true"><span className="tpp-side"><i/><i/><i/></span><span className="tpp-page"><b/><u/></span></span>;

// Desktop theme picker: nine themes in view, the rest a scroll away (no visible scrollbar).
export default function ThemePairPicker({ mode = 'dark', palettes, onPick, onPreview }) {
  const selected = pairFor(palettes, mode);
  const gridRef = useRef(null);
  const [height, setHeight] = useState(null);
  const [atEnd, setAtEnd] = useState(false);
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return undefined;
    const fit = () => {
      const card = grid.querySelector('.tpp-card');
      if (!card) return;
      const style = getComputedStyle(grid);
      const columns = Math.max(1, style.gridTemplateColumns.split(' ').filter(Boolean).length);
      const rows = Math.ceil(VISIBLE_THEMES / columns), gap = parseFloat(style.rowGap) || 10;
      setHeight(card.offsetHeight * rows + gap * (rows - 1) + 4);
    };
    fit();
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
    watch?.observe(grid);
    return () => watch?.disconnect();
  }, []);
  const track = () => { const grid = gridRef.current; if (grid) setAtEnd(grid.scrollTop + grid.clientHeight >= grid.scrollHeight - 6); };
  const jump = () => { const grid = gridRef.current; grid?.scrollTo({ top: atEnd ? 0 : grid.scrollHeight, behavior: 'smooth' }); };
  const more = THEME_PAIRS.length - VISIBLE_THEMES;
  return <div className="tpp">
    <div className="tpp-box">
      <div className="tpp-grid" ref={gridRef} role="group" aria-label="Themes" style={height ? { maxHeight: `${height}px` } : undefined} onScroll={track} onMouseLeave={() => onPreview?.(null)}>
        {THEME_PAIRS.map(pair => {
          const on = pair.id === selected.id;
          return <button key={pair.id} type="button" className={`tpp-card${on ? ' is-on' : ''}`} aria-pressed={on} aria-label={`${pair.name} theme${pair.isNew ? ', new' : ''}`}
            onMouseEnter={() => onPreview?.(pair)} onFocus={() => onPreview?.(pair)} onBlur={() => onPreview?.(null)} onClick={() => onPick?.(pair)}>
            {on && <span className="tpp-tick" aria-hidden="true"><Check size={12} strokeWidth={3.2}/></span>}
            <span className="tpp-duo"><Mini theme={`light-${pair.light}`}/><Mini theme={`dark-${pair.dark}`}/></span>
            <span className="tpp-name"><b>{pair.name}</b>{pair.isNew && <em>New</em>}</span>
            <small>{pair.sub}</small>
          </button>;
        })}
      </div>
      <i className="tpp-fade" style={{ opacity: atEnd ? 0 : 1 }} aria-hidden="true"/>
    </div>
    {more > 0 && <button type="button" className="tpp-more" onClick={jump}>{atEnd ? 'Back to top' : `Scroll for ${more} more`}</button>}
  </div>;
}
