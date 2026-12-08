import React from 'react';
import './routineAccounts.css';

const weekText=w=>w==null?'—':`${w>0?'+':''}${w.toFixed(1)}%`;
const weekTone=w=>w==null?'':w>0?'is-up':w<0?'is-down':'';
// Every trading account in the journal, one small card each: name, balance and this week's change.
export default function RoutineAccounts({summary, weekLabel = 'This week'}) {
  const list=summary.accounts?.length?summary.accounts:[{id:'one',name:summary.name,balance:summary.balance,weekPct:summary.weekPct}];
  return <span className="tj-routine-accs">{list.map(a=><span key={a.id} className="tj-routine-acc"><small>{a.name}</small><b>{a.balance}</b><em className={weekTone(a.weekPct)}>{weekLabel} {weekText(a.weekPct)}</em></span>)}</span>;
}
