// The remembered-pair row for Log trade and Markups. Helpers live in logMemory.js.
import './logMemory.css';

const clean = (value) => String(value ?? '').trim();

// The row under the pair picker: recent pairs as one-tap chips, and a quiet note while the form still
// shows what was remembered ("From your last trade · Start blank").
export function PairMemory({ recent = [], value = '', remembered = false, from = 'trade', onPick, onBlank }) {
  if (!recent.length && !remembered) return null;
  const current = clean(value).toUpperCase();
  return <div className="tj-pairmem">
    {remembered && <div className="tj-pairmem-note"><span className="tj-pairmem-tag"><i aria-hidden="true"/>From your last {from}</span>{onBlank && <button type="button" className="tj-pairmem-blank" onClick={onBlank}>Start blank</button>}</div>}
    {recent.length > 0 && <div className="tj-pairmem-row" role="group" aria-label="Recent pairs">
      <span className="tj-pairmem-label">Recent</span>
      {recent.map((pair) => <button type="button" key={pair} className={`tj-pairmem-chip${pair.toUpperCase() === current ? ' is-on' : ''}`} aria-pressed={pair.toUpperCase() === current} onClick={() => onPick?.(pair)}>{pair}</button>)}
    </div>}
  </div>;
}
