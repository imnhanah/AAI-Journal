// AAI's designed answer cards: This week, Risk guards, Challenge, Trading account, Savings.
// Two looks the member picks in Profile: Glow (frosted tiles, glowing hero numbers) and Slim (lines and dividers).
// Wins stay green and losses red in every theme; the accent follows the member's theme. Every round shape is a perfect circle.

const clamp01 = value => Math.max(0, Math.min(1, Number(value) || 0));

export function Ring({ pct, label, sub, tone = 'accent', size = 72 }) {
  const r = 30, C = 2 * Math.PI * r, part = clamp01(pct);
  return <span className={`aaic-ring is-${tone}`} style={{ width: size, height: size }}>
    <svg viewBox="0 0 72 72" width={size} height={size} aria-hidden="true">
      <circle cx="36" cy="36" r={r} className="aaic-ring-track" strokeWidth="7" fill="none"/>
      <circle cx="36" cy="36" r={r} className="aaic-ring-fill" strokeWidth="7" fill="none" strokeLinecap="round" strokeDasharray={`${C * part} ${C}`} transform="rotate(-90 36 36)"/>
    </svg>
    <b className="aaic-num">{label}<small>{sub}</small></b>
  </span>;
}

let sparkId = 0;
export function Spark({ points, tone = 'accent' }) {
  const values = (points || []).map(Number).filter(Number.isFinite);
  if (values.length < 2) return null;
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const xy = values.map((value, index) => [index / (values.length - 1) * 300, 42 - (value - min) / span * 36]);
  const line = xy.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  const id = `aaic-sg-${++sparkId}`;
  return <svg className={`aaic-spark is-${tone}`} viewBox="0 0 300 46" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="aaic-stop" stopOpacity=".32"/><stop offset="1" className="aaic-stop" stopOpacity="0"/></linearGradient></defs>
    <path d={`${line}L300 46H0Z`} fill={`url(#${id})`}/>
    <path d={line} fill="none" className="aaic-spark-line" strokeWidth="2.5" vectorEffect="non-scaling-stroke"/>
  </svg>;
}

const Pill = ({ tone, children }) => <span className={`aaic-pill is-${tone}`}>{children}</span>;
const Stats = ({ items }) => <div className="aaic-stats">{items.map(item => <div key={item.label}><span>{item.label}</span><b className={item.tone ? `is-${item.tone}` : ''}>{item.value}</b></div>)}</div>;
const Meter = ({ label, value, pct, tone }) => <div className="aaic-meter"><div className="aaic-meter-row"><span>{label}</span><b>{value}</b></div><div className="aaic-bar"><i className={`is-${tone}`} style={{ width: `${Math.round(clamp01(pct) * 100)}%` }}/></div></div>;
const Arrow = ({ up }) => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={up ? 'M12 19V5M5 12l7-7 7 7' : 'M12 5v14M5 12l7 7 7-7'}/></svg>;
const Check = () => <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>;

function WeekCard({ data }) {
  const up = data.net >= 0;
  return <>
    <div className="aaic-kick"><span>{data.range}</span><Pill tone={up ? 'profit' : 'loss'}>{data.trades ? (up ? 'Good week' : 'Tough week') : 'No trades yet'}</Pill></div>
    <div className="aaic-hero"><div><div className={`aaic-num aaic-big aaic-glow is-${up ? 'profit' : 'loss'}`}>{data.netText}</div><div className="aaic-say">{data.caption}</div></div>
      {data.trades > 0 && <Ring pct={data.winRate / 100} label={`${data.winRate}%`} sub="win rate" tone={data.winRate >= 50 ? 'profit' : 'loss'}/>}</div>
    <Spark points={data.curve} tone={up ? 'profit' : 'loss'}/>
    <Stats items={[{ label: 'Trades', value: String(data.trades) }, { label: 'Wins', value: String(data.wins), tone: 'profit' }, { label: 'Losses', value: String(data.losses), tone: 'loss' }]}/>
    {(data.best || data.worst) && <div className="aaic-chips">
      {data.best && <div className="aaic-chip is-profit"><span className="aaic-dot"><Arrow up/></span><span>Best · {data.best.name} · {data.best.day}</span><b className="aaic-num">{data.best.value}</b></div>}
      {data.worst && <div className="aaic-chip is-loss"><span className="aaic-dot"><Arrow/></span><span>Worst · {data.worst.name} · {data.worst.day}</span><b className="aaic-num">{data.worst.value}</b></div>}
    </div>}
  </>;
}

function RiskCard({ data }) {
  const tone = data.locked ? 'loss' : data.usedPct >= 0.7 ? 'warn' : 'profit';
  return <>
    <div className="aaic-kick"><span>Risk guards · today</span><Pill tone={tone}>{data.locked ? 'Trading locked' : data.usedPct >= 0.7 ? 'Close to limit' : 'Inside limits'}</Pill></div>
    <div className="aaic-hero"><div><div className={`aaic-num aaic-big aaic-glow is-${tone}`}>{data.leftText}</div><div className="aaic-say">{data.caption}</div></div>
      <Ring pct={data.usedPct} label={`${Math.round(data.usedPct * 100)}%`} sub="used" tone={tone}/></div>
    {data.daily && <Meter label="Daily limit" value={`${data.daily.usedText} of ${data.daily.capText} used`} pct={data.daily.pct} tone={data.daily.pct >= 1 ? 'loss' : data.daily.pct >= 0.7 ? 'warn' : 'profit'}/>}
    {data.monthly && <Meter label="Monthly limit" value={`${data.monthly.usedText} of ${data.monthly.capText} used`} pct={data.monthly.pct} tone={data.monthly.pct >= 1 ? 'loss' : data.monthly.pct >= 0.7 ? 'warn' : 'profit'}/>}
    <div className="aaic-foot">When a limit is reached, Log trade locks until it resets.</div>
  </>;
}

// A window of up to 10 levels around the current one, so 15–30 level challenges still fit as circles.
function Ladder({ level, levels, passed }) {
  const span = Math.min(10, levels);
  const start = Math.max(1, Math.min(level - 4, levels - span + 1));
  const list = Array.from({ length: span }, (_, index) => start + index);
  const done = Math.max(0, Math.min(list.length, list.filter(n => n < level).length));
  return <div className="aaic-path" style={{ '--aaic-done': done / Math.max(1, list.length - 1) }} aria-label={`Level ${level} of ${levels}`}>
    {list.map(n => <span key={n} className={`aaic-lv${n < level ? ' is-done' : n === level ? ' is-now' : ''}`}>{n < level && n < start + 1 && start > 1 ? n : n < level ? <Check/> : n}</span>)}
  </div>;
}

function ChallengeCard({ data }) {
  return <>
    {data.items.map((item, index) => <div className="aaic-sub" key={item.name + index}>
      <div className="aaic-kick"><span>{item.name}</span><Pill tone={item.complete ? 'profit' : item.failed ? 'loss' : 'warn'}>{item.complete ? 'Complete' : item.failed ? 'Ended' : `Level ${item.level} of ${item.levels}`}</Pill></div>
      {!item.failed && <Ladder level={item.level} levels={item.levels} passed={item.passed}/>}
      <div className="aaic-legend"><span className="is-profit">{item.passed} passed</span>{!item.complete && !item.failed && <span className="is-warn">On level {item.level}</span>}<span>{Math.max(0, item.levels - item.passed - (item.complete ? 0 : 1))} to go</span></div>
      {!item.complete && !item.failed && (item.toGoText || item.winText) && <div className="aaic-two"><div>{item.toGoText && <div className="aaic-num aaic-mid">{item.toGoText}</div>}<div className="aaic-say">{item.winText ? <>One win of <b className="aaic-num is-profit">{item.winText}</b> or more passes this level.</> : 'to pass this level'}</div></div>
        {item.targetPct != null && <Ring pct={item.targetPct} label={`${Math.round(item.targetPct * 100)}%`} sub="target" tone="profit" size={68}/>}</div>}
    </div>)}
  </>;
}

function AccountCard({ data }) {
  return <>
    <div className="aaic-kick"><span>{data.name}</span><Pill tone={data.healthy ? 'profit' : 'warn'}>{data.healthy ? 'Healthy' : 'Needs care'}</Pill></div>
    <div className="aaic-two"><div><div className="aaic-foot">Balance</div><div className="aaic-num aaic-big">{data.balanceText}</div>
      <div className="aaic-say">Today <b className={`aaic-num is-${data.today >= 0 ? 'profit' : 'loss'}`}>{data.todayText}</b>{data.monthText && <> · this month <b className={`aaic-num is-${data.month >= 0 ? 'profit' : 'loss'}`}>{data.monthText}</b></>}</div></div>
      {data.winRate != null && <Ring pct={data.winRate / 100} label={`${data.winRate}%`} sub="win rate" tone={data.winRate >= 50 ? 'profit' : 'loss'}/>}</div>
    <Spark points={data.curve} tone="accent"/>
    <Stats items={data.stats}/>
    {data.tip && <div className="aaic-foot">To improve: {data.tip}</div>}
  </>;
}

function SavingsCard({ data }) {
  return <>
    <div className="aaic-kick"><span>Savings · {data.period}</span>{data.windowText && <Pill tone="accent">{data.windowText}</Pill>}</div>
    <div className="aaic-two"><div><div className="aaic-foot">{data.rule}</div><div className={`aaic-num aaic-big aaic-glow is-${data.due > 0 ? 'accent' : 'profit'}`}>{data.dueText}</div><div className="aaic-say">{data.caption}</div></div>
      <Ring pct={data.savedPct} label={`${Math.round(data.savedPct * 100)}%`} sub="saved" tone="accent"/></div>
    <Meter label="Saved this period" value={`${data.savedText} of ${data.targetText}`} pct={data.savedPct} tone="accent"/>
  </>;
}

const CARDS = { week: WeekCard, risk: RiskCard, challenge: ChallengeCard, account: AccountCard, savings: SavingsCard };

export default function AAICard({ card, cardStyle = 'glow' }) {
  const Body = CARDS[card?.type];
  if (!Body) return null;
  const glow = { week: card.net >= 0 ? 'profit' : 'loss', risk: card.locked ? 'loss' : card.usedPct >= 0.7 ? 'warn' : 'profit', challenge: 'profit', account: 'accent', savings: 'accent' }[card.type];
  return <div className={`aaic-card is-${cardStyle === 'slim' ? 'slim' : 'glow'} aaic-glow-${glow}`}><Body data={card}/></div>;
}
