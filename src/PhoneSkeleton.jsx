import './phoneSkeleton.css';

// Shimmering placeholder shapes shown while a page's data is loading.
// Appears only after a short delay (see phoneSkeleton.css) so fast loads never flash.
export function Sk({ w, h = 12, round = false, circle = false, className = '', style }) {
  const cls = `tj-sk ${round ? 'is-round' : ''} ${circle ? 'is-circle' : ''} ${className}`.trim();
  return <span className={cls} style={{ width: w, height: h, ...style }} aria-hidden="true" />;
}

function Row() {
  return (
    <div className="tj-sk-row">
      <Sk w={42} h={42} round />
      <div className="tj-sk-row-copy"><Sk w="60%" h={12} /><Sk w="38%" h={10} /></div>
      <Sk w={46} h={16} />
    </div>
  );
}

export function SkList({ rows = 5 }) {
  return <div className="tj-sk-card tj-sk-card-flush">{Array.from({ length: rows }, (_, i) => <Row key={i} />)}</div>;
}

export function SkHero() {
  return (
    <div className="tj-sk-card">
      <div className="tj-sk-split"><Sk w={90} h={10} /><Sk w={80} h={24} round /></div>
      <Sk w={150} h={34} style={{ marginTop: 14 }} />
      <Sk h={70} style={{ marginTop: 10, borderRadius: 14 }} />
    </div>
  );
}

export function SkStats() {
  return (
    <div className="tj-sk-grid">
      {[0, 1].map(i => (
        <div className="tj-sk-card" key={i}><Sk w={70} h={10} /><Sk w={64} h={26} style={{ marginTop: 10 }} /><Sk h={6} style={{ marginTop: 12 }} /></div>
      ))}
    </div>
  );
}

// variant: "list" (rows only), "page" (hero + stats + list)
export default function PhoneSkeleton({ variant = 'page', rows = 5, label = 'Loading' }) {
  return (
    <div className="tj-sk-wrap" role="status" aria-live="polite" aria-label={label}>
      {variant === 'page' && <><SkHero /><SkStats /></>}
      <SkList rows={rows} />
    </div>
  );
}
