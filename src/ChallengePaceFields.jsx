// The challenge's pace: at least N levels a week and a month. Goals are made from it (challengeGoals.js).
import React from 'react';
import './challengePace.css';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function Step({label, unit, value, min, max, onChange}) {
  const n = Math.max(min, Math.min(max, Math.floor(Number(value) || 0)));
  return <div className="cpace-step"><small>{label}</small>
    <div className="cpace-ctl">
      <button type="button" aria-label={`Fewer ${unit}`} disabled={n <= min} onClick={() => onChange(n - 1)}>−</button>
      <b aria-live="polite">{n}</b>
      <button type="button" aria-label={`More ${unit}`} disabled={n >= max} onClick={() => onChange(n + 1)}>+</button>
      <span>{n === 1 ? unit.replace(/s$/, '') : unit}</span>
    </div></div>;
}

export default function ChallengePaceFields({setup, patch, levelCount = 30, startLevel = 1, locked = false}) {
  const perWeek = Math.max(1, Math.floor(Number(setup.pacePerWeek) || 1));
  const perMonth = Math.max(1, Math.floor(Number(setup.pacePerMonth) || 3));
  const months = Math.ceil(Math.max(0, levelCount + 1 - startLevel) / perMonth);
  const finish = new Date(); finish.setMonth(finish.getMonth() + Math.max(0, months - 1));
  return <div className="cpace">
    <div className="cpace-h"><b>Your pace</b><small>Your goals for the year are made from this. Change it any time and they follow.</small></div>
    <div className="cpace-row">
      <Step label="At least, each week" unit="levels a week" value={perWeek} min={1} max={5} onChange={v => patch({pacePerWeek: v})}/>
      <Step label="At least, each month" unit="levels a month" value={perMonth} min={1} max={12} onChange={v => patch({pacePerMonth: v})}/>
    </div>
    <p className="cpace-sum">{locked ? 'At this pace' : 'Starting now'}, Level {levelCount} by <b>{MONTHS[finish.getMonth()]}{finish.getFullYear() !== new Date().getFullYear() ? ` ${finish.getFullYear()}` : ''}</b> · {perMonth * 3} levels a quarter</p>
  </div>;
}
