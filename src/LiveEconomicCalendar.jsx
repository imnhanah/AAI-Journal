import { useEffect, useLayoutEffect, useRef, useState } from 'react';

// Live economic calendar: TradingView's free events widget inside a glass card.
// Styles live in this file so the Live tab needs no other stylesheet.
const STYLE_ID = 'aai-live-calendar-styles';
const STORAGE_KEY = 'aai-live-calendar';
const WIDGET_SRC = 'https://s3.tradingview.com/external-embedding/embed-widget-events.js';
export const LIVE_IMPACTS = [['high', 'High', '1'], ['highMedium', 'High + medium', '0,1'], ['all', 'All', '-1,0,1']];
export const LIVE_CURRENCIES = [['USD', 'us'], ['EUR', 'eu'], ['GBP', 'gb'], ['JPY', 'jp'], ['CHF', 'ch'], ['AUD', 'au'], ['CAD', 'ca'], ['NZD', 'nz']];
const DEFAULTS = { impact:'highMedium', currencies:LIVE_CURRENCIES.map(([code]) => code) };

const CSS = `
@keyframes aai-live-pulse { 0% { transform:scale(1); opacity:.55; } 100% { transform:scale(2.6); opacity:0; } }
.aai-live-dot { position:relative; display:inline-block; flex:none; width:8px; height:8px; aspect-ratio:1; border-radius:50%; background:var(--loss); }
.aai-live-dot::after { content:""; position:absolute; inset:0; border-radius:50%; background:var(--loss); animation:aai-live-pulse 1.6s ease-out infinite; }
.aai-live { display:flex; flex-direction:column; gap:14px; min-width:0; }
.aai-live-bar { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px 20px; }
.aai-live-group { display:flex; flex-wrap:wrap; align-items:center; gap:6px; }
.aai-live-group>small { margin-right:4px; color:var(--muted); font-size:12px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; }
.tj-root .aai-live .aai-live-chip { display:inline-flex; align-items:center; justify-content:center; gap:7px; min-height:0; height:34px; padding:0 13px; border:1px solid var(--border); border-radius:11px; background:color-mix(in oklab,var(--surface) 70%,transparent); color:var(--muted); font:inherit; font-size:12.5px; font-weight:600; cursor:pointer; transition:border-color .2s,color .2s,background .2s; }
.tj-root .aai-live .aai-live-chip:hover { color:var(--text); }
.tj-root .aai-live .aai-live-chip[aria-pressed=true] { border-color:color-mix(in oklab,var(--accent) 60%,var(--border)); background:color-mix(in oklab,var(--accent) 14%,var(--surface)); color:var(--text); }
.aai-live-imp { display:inline-flex; gap:3px; }
.aai-live-imp i { display:block; width:7px; height:7px; aspect-ratio:1; border-radius:50%; }
.aai-live-imp .is-high { background:var(--loss); }
.aai-live-imp .is-medium { background:var(--warn); }
.aai-live-imp .is-low { background:var(--tj-blue); }
.aai-live-card { position:relative; overflow:hidden; height:min(78vh,860px); min-height:520px; padding:10px; border:1px solid color-mix(in oklab,var(--accent) 24%,var(--border)); border-radius:22px; background:color-mix(in oklab,var(--surface) 72%,transparent); -webkit-backdrop-filter:blur(18px) saturate(1.2); backdrop-filter:blur(18px) saturate(1.2); box-shadow:0 0 0 1px color-mix(in oklab,var(--text) 4%,transparent) inset,0 30px 70px -34px color-mix(in oklab,var(--accent) 55%,transparent),0 0 46px -18px color-mix(in oklab,var(--accent) 35%,transparent); }
.aai-live-card::before { content:""; position:absolute; inset:-40% -20% auto; height:70%; background:radial-gradient(closest-side,color-mix(in oklab,var(--accent) 16%,transparent),transparent); pointer-events:none; }
.aai-live-frame,.aai-live-frame .tradingview-widget-container,.aai-live-frame .tradingview-widget-container__widget { position:relative; width:100%; height:100%; }
.aai-live-frame { overflow:hidden; border-radius:14px; scrollbar-width:none; }
.aai-live-frame::-webkit-scrollbar { display:none; }
.aai-live-frame iframe { display:block; width:100%; height:100%; border:0; color-scheme:light; } /* matches the widget page, so the browser keeps it see-through */
.aai-live-wait { position:absolute; inset:0; display:grid; place-items:center; color:var(--muted); font-size:13px; pointer-events:none; }
.aai-live-card:has(iframe) .aai-live-wait { display:none; }
.aai-live-foot { margin:0; color:var(--muted); font-size:12px; }
.aai-live-foot a { color:var(--accent); }
.aai-live.is-phone { gap:12px; }
.aai-live.is-phone .aai-live-bar { display:grid; gap:10px; }
.aai-live.is-phone .aai-live-group { display:grid; gap:6px; }
.aai-live.is-phone .aai-live-group>small { grid-column:1/-1; }
.aai-live.is-phone .aai-live-group.is-impact { grid-template-columns:repeat(3,minmax(0,1fr)); }
.aai-live.is-phone .aai-live-group.is-cur { grid-template-columns:repeat(4,minmax(0,1fr)); }
.tj-root .aai-live.is-phone .aai-live-chip { width:100%; height:40px; gap:5px; padding:0 6px; border-radius:12px; font-size:12.5px; white-space:nowrap; }
.aai-live.is-phone .aai-live-card { height:var(--aai-live-h,60vh); min-height:320px; padding:6px; border-radius:20px; }
.tj-nx .tj-nx-seg.has-live { grid-template-columns:repeat(3,minmax(0,1fr)); }
.tj-nx .tj-nx-seg.has-live>i { width:calc((100% - 16px) / 3); transform:translateX(calc(var(--seg-index) * (100% + 4px))); }
.tj-nx .tj-nx-seg.has-live button { display:flex; align-items:center; justify-content:center; gap:6px; }
@media (prefers-reduced-motion:reduce) { .aai-live-dot::after { animation:none; } .tj-root .aai-live .aai-live-chip { transition:none; } }
`;
if (typeof document !== 'undefined' && !document.getElementById(STYLE_ID)) {
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = CSS;
  document.head.appendChild(style);
}

export function LiveDot() { return <span className="aai-live-dot" aria-hidden="true"/>; }

const readSettings = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    const impact = LIVE_IMPACTS.some(([id]) => id === saved?.impact) ? saved.impact : DEFAULTS.impact;
    const currencies = Array.isArray(saved?.currencies) ? LIVE_CURRENCIES.map(([code]) => code).filter((code) => saved.currencies.includes(code)) : DEFAULTS.currencies;
    return { impact, currencies:currencies.length ? currencies : DEFAULTS.currencies };
  } catch { return DEFAULTS; }
};
const appMode = () => String(document.documentElement.dataset.theme || '').startsWith('light') ? 'light' : 'dark';

export default function LiveEconomicCalendar({ phone = false }) {
  const [settings, setSettings] = useState(readSettings);
  const [mode, setMode] = useState(appMode);
  const rootRef = useRef(null), cardRef = useRef(null), frameRef = useRef(null);

  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch { /* settings stay for this visit */ } }, [settings]);
  useEffect(() => {
    const observer = new MutationObserver(() => setMode(appMode()));
    observer.observe(document.documentElement, { attributes:true, attributeFilter:['data-theme', 'class'] });
    return () => observer.disconnect();
  }, []);

  // Rebuild the widget whenever the filters or the light/dark mode change.
  useEffect(() => {
    const host = frameRef.current;
    if (!host) return undefined;
    host.replaceChildren();
    const container = document.createElement('div');
    container.className = 'tradingview-widget-container';
    const slot = document.createElement('div');
    slot.className = 'tradingview-widget-container__widget';
    container.appendChild(slot);
    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.async = true;
    script.src = WIDGET_SRC;
    script.text = JSON.stringify({
      colorTheme:mode, isTransparent:true, width:'100%', height:'100%', locale:'en',
      importanceFilter:LIVE_IMPACTS.find(([id]) => id === settings.impact)[2],
      countryFilter:LIVE_CURRENCIES.filter(([code]) => settings.currencies.includes(code)).map(([, country]) => country).join(','),
    });
    container.appendChild(script);
    host.appendChild(container);
    return () => host.replaceChildren();
  }, [mode, settings.impact, settings.currencies.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  // Phone: the card fills the space between the page header and the bottom dock.
  useLayoutEffect(() => {
    if (!phone) return undefined;
    const fit = () => {
      const card = cardRef.current;
      if (!card) return;
      const dock = document.querySelector('.tj-mobile-bottom');
      const bottom = dock ? dock.getBoundingClientRect().top : window.innerHeight;
      const top = card.getBoundingClientRect().top;
      card.style.setProperty('--aai-live-h', Math.max(320, Math.round(bottom - top - 12)) + 'px');
    };
    fit();
    window.addEventListener('resize', fit);
    window.visualViewport?.addEventListener('resize', fit);
    return () => { window.removeEventListener('resize', fit); window.visualViewport?.removeEventListener('resize', fit); };
  }, [phone]);

  const toggleCurrency = (code) => setSettings((current) => {
    const on = current.currencies.includes(code);
    if (on && current.currencies.length === 1) return current;
    const next = on ? current.currencies.filter((item) => item !== code) : [...current.currencies, code];
    return { ...current, currencies:LIVE_CURRENCIES.map(([item]) => item).filter((item) => next.includes(item)) };
  });
  const dots = { high:['high'], highMedium:['high', 'medium'], all:['high', 'medium', 'low'] };

  return <section ref={rootRef} className={`aai-live${phone ? ' is-phone' : ''}`} aria-label="Live economic calendar">
    <div className="aai-live-bar">
      <div className="aai-live-group is-impact" role="group" aria-label="Impact"><small>Impact</small>
        {LIVE_IMPACTS.map(([id, label]) => <button type="button" key={id} className="aai-live-chip" aria-pressed={settings.impact === id} onClick={() => setSettings((current) => ({ ...current, impact:id }))}>
          <span className="aai-live-imp" aria-hidden="true">{dots[id].map((level) => <i key={level} className={`is-${level}`}/>)}</span>{label}</button>)}
      </div>
      <div className="aai-live-group is-cur" role="group" aria-label="Currencies"><small>Currencies</small>
        {LIVE_CURRENCIES.map(([code]) => { const on = settings.currencies.includes(code); return <button type="button" key={code} className="aai-live-chip" aria-pressed={on} title={on && settings.currencies.length === 1 ? 'At least one currency stays on' : undefined} onClick={() => toggleCurrency(code)}>{code}</button>; })}
      </div>
    </div>
    <div ref={cardRef} className="aai-live-card">
      <span className="aai-live-wait">Loading live calendar…</span>
      <div ref={frameRef} className="aai-live-frame"/>
    </div>
    <p className="aai-live-foot">Live data by <a href="https://www.tradingview.com/economic-calendar/" target="_blank" rel="noopener noreferrer">TradingView</a>. Times follow your device.</p>
  </section>;
}
