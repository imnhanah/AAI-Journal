import React from 'react';
import {ChevronLeft, ChevronRight} from 'lucide-react';
import {stepYear} from './latestYear.js';
import './yearSwitch.css';

// The same ‹ year › switch on every page that shows one year at a time (Review, Trade Logs, Analytics, Markups).
// It only stops on years that have data and never goes past the newest one.
export default function YearSwitch({years, value, onChange, asString = false, allLabel = 'All years', label = 'year', className = ''}) {
  const back = stepYear(years, value, -1), next = stepYear(years, value, 1);
  const single = value != null && value !== '' && value !== 'All' && Number.isFinite(Number(value));
  const go = year => { if (year != null) onChange(asString ? String(year) : year); };
  return <div className={`tj-year-switch ${className}`.trim()} role="group" aria-label={`Choose ${label}`}>
    <button type="button" className="tj-year-switch-arrow" aria-label={back == null ? `No earlier ${label} with data` : `Go to ${back}`} disabled={back == null} onClick={() => go(back)}><ChevronLeft size={16}/></button>
    <strong className="tj-year-switch-value">{single ? value : allLabel}</strong>
    <button type="button" className="tj-year-switch-arrow" aria-label={next == null ? `No later ${label} with data` : `Go to ${next}`} disabled={next == null} onClick={() => go(next)}><ChevronRight size={16}/></button>
  </div>;
}
