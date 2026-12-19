import { useState } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Check, Moon, Plus, Sun, X } from 'lucide-react';
import './markupPanel.css';

// Desktop markup side panel (redesign): bias compass, before/after switch, key levels, conditions, "did it play out?".
// Values live in the markup's sessionReview, stored as text (the media pipeline turns bare numbers into objects).

export const LEVEL_TYPES = [['liq', 'Liquidity'], ['res', 'Resistance'], ['sup', 'Support'], ['zone', 'Zone']];
const levelName = (type) => LEVEL_TYPES.find(([key]) => key === type)?.[1] || 'Level';
const parsePrices = (text) => String(text || '').replace(/,/g, '').split(/\s*[-–]\s*/).map((part) => Number(part)).filter((value) => Number.isFinite(value) && value > 0);
const topOf = (level) => Math.max(...parsePrices(level.p), 0);
const showPrice = (text) => parsePrices(text).map((value) => value.toLocaleString(undefined, { maximumFractionDigits: 5 })).join('–');

export function BiasCompass({ value, options, onChange }) {
  const icons = { Bullish: ArrowUpRight, Neutral: ArrowRight, Bearish: ArrowDownRight };
  const order = ['Bullish', 'Neutral', 'Bearish'].filter((bias) => options.includes(bias));
  return <div className="mk-compass" role="radiogroup" aria-label="Bias">{order.map((bias) => { const Icon = icons[bias]; return <button key={bias} type="button" role="radio" aria-checked={value === bias} data-bias={bias} className={value === bias ? 'is-on' : ''} onClick={() => onChange(value === bias ? '' : bias)}><Icon size={18} strokeWidth={2.4}/>{bias}</button>; })}</div>;
}

export function PhaseSwitch({ value, onChange, afterNote }) {
  return <div className={`mk-phase${value === 1 ? ' is-after' : ''}`} role="tablist" aria-label="Markup sections">
    <span className="mk-phase-pill" aria-hidden="true"/>
    <button type="button" role="tab" aria-selected={value === 0} onClick={() => onChange(0)}><Sun size={15}/>Before the open<small>analysis</small></button>
    <button type="button" role="tab" aria-selected={value === 1} onClick={() => onChange(1)}><Moon size={15}/>After the close<small>{afterNote}</small></button>
  </div>;
}

export function KeyLevels({ levels, onChange }) {
  const [price, setPrice] = useState(''), [type, setType] = useState('liq'), [label, setLabel] = useState('');
  const prices = parsePrices(price);
  const add = () => {
    if (!prices.length) return;
    const zone = prices.length > 1 || type === 'zone';
    onChange([...levels, { p: prices.slice(0, 2).join('-'), t: zone ? 'zone' : type, l: label.trim() }]);
    setPrice(''); setLabel('');
  };
  const sorted = levels.map((level, index) => ({ level, index })).sort((a, b) => topOf(b.level) - topOf(a.level));
  return <div className="mk-levels">
    {sorted.length > 0 && <div className="mk-lv-list">{sorted.map(({ level, index }) => <div key={index} className={`mk-lv is-${level.t}`}>
      <span className="mk-lv-lab">{level.l || levelName(level.t)}<small>{levelName(level.t)}</small></span>
      <span className="mk-lv-tag">{showPrice(level.p)}</span>
      <button type="button" aria-label={`Remove ${level.l || levelName(level.t)}`} onClick={() => onChange(levels.filter((_, at) => at !== index))}><X size={13}/></button>
    </div>)}</div>}
    <div className="mk-lv-add" onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); add(); } }}>
      <input aria-label="Level price" inputMode="decimal" placeholder={type === 'zone' ? 'From–to' : 'Price'} value={price} onChange={(event) => setPrice(event.target.value)}/>
      <span className="mk-lv-types" role="radiogroup" aria-label="Level type">{LEVEL_TYPES.map(([key, name]) => <button key={key} type="button" role="radio" aria-checked={type === key} className={`is-${key}${type === key ? ' is-on' : ''}`} onClick={() => setType(key)}>{name}</button>)}</span>
      <input aria-label="Level label" placeholder="Label, e.g. Asia low" value={label} onChange={(event) => setLabel(event.target.value)}/>
      <button type="button" className="mk-lv-go" disabled={!prices.length} onClick={add}>Add</button>
    </div>
    <p className="mk-hint">A level needs a price. They sort themselves top to bottom like your chart, and a zone takes two prices (e.g. 2652–2656). No exact price? Write it in the narrative.</p>
  </div>;
}

export function Conditions({ items, onChange }) {
  const [text, setText] = useState('');
  const add = () => { if (!text.trim()) return; onChange([...items, { text: text.trim(), met: '' }]); setText(''); };
  return <div className="mk-conds">
    {items.map((item, index) => <div key={index} className={`mk-cond${item.met ? ' is-met' : ''}`}>
      <button type="button" role="checkbox" aria-checked={!!item.met} className="mk-cond-box" onClick={() => onChange(items.map((row, at) => at === index ? { ...row, met: row.met ? '' : 'yes' } : row))}><Check size={12} strokeWidth={3}/></button>
      <span>{item.text}</span>
      <button type="button" className="mk-cond-x" aria-label={`Remove ${item.text}`} onClick={() => onChange(items.filter((_, at) => at !== index))}><X size={13}/></button>
    </div>)}
    <div className="mk-cond-add"><Plus size={14}/><input aria-label="Add a condition" placeholder="What has to happen for the idea to be valid?" value={text} onChange={(event) => setText(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); add(); } }}/>{text.trim() && <button type="button" onClick={add}>Add</button>}</div>
  </div>;
}

export const OUTCOMES = [['expected', 'As expected', '✓'], ['partly', 'Partly', '≈'], ['different', 'Differently', '✕']];
export function PlayedOut({ value, onChange }) {
  return <div className="mk-out" role="radiogroup" aria-label="Did it play out?">{OUTCOMES.map(([key, name, mark]) => <button key={key} type="button" role="radio" aria-checked={value === key} className={`is-${key}${value === key ? ' is-on' : ''}`} onClick={() => onChange(value === key ? '' : key)}><b>{mark}</b>{name}</button>)}</div>;
}
