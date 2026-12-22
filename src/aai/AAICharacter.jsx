// AAI, the journal's robot coach: a perfect-circle head with one wide eye and an up arrow on its chest.
// Five moods: idle (hello, with a blink), think, win, calm (after a loss), alert (reminder).
// Colours come from the active theme (accent, warn, raised, border), so AAI follows light/dark and every theme.
const FACES = {
  idle: <><circle cx="80" cy="60" r="14" className="aai-eye" opacity=".16"/><g className="aai-blink-open"><circle cx="80" cy="60" r="9" className="aai-eye"/><circle cx="77" cy="57" r="2.6" fill="#fff" opacity=".75"/></g><path d="M71 61H89" className="aai-eye-line aai-blink-shut" strokeWidth="3" strokeLinecap="round"/></>,
  think: <><circle cx="84" cy="56" r="8" className="aai-eye"/><circle cx="86" cy="54" r="2.2" fill="#fff" opacity=".75"/><circle cx="45" cy="30" r="2.5" className="aai-eye aai-pulse"/><circle cx="36" cy="20" r="3.5" className="aai-eye aai-pulse aai-d1"/><circle cx="25" cy="9" r="4.5" className="aai-eye aai-pulse aai-d2"/></>,
  win: <><path d="M70 65Q80 50 90 65" className="aai-eye-line" strokeWidth="4" strokeLinecap="round"/><path d="M26 28Q26 36 34 36Q26 36 26 44Q26 36 18 36Q26 36 26 28Z" className="aai-eye aai-twinkle"/><path d="M138 40Q138 46 144 46Q138 46 138 52Q138 46 132 46Q138 46 138 40Z" className="aai-spark aai-twinkle aai-d1"/></>,
  calm: <path d="M70 58Q80 67 90 58" className="aai-eye-line" strokeWidth="3.5" strokeLinecap="round"/>,
  alert: <><circle cx="80" cy="60" r="16" className="aai-eye" opacity=".18"/><circle cx="80" cy="60" r="11" className="aai-eye"/><circle cx="80" cy="60" r="3.2" fill="#fff" opacity=".85"/><circle cx="130" cy="30" r="11" className="aai-spark aai-pulse"/><rect x="128.5" y="22" width="3" height="10" rx="1.5" fill="#1a1205"/><circle cx="130" cy="36.5" r="1.8" fill="#1a1205"/></>,
};
const LABELS = { idle: 'hello', think: 'thinking', win: 'celebrating', calm: 'calm', alert: 'reminder' };

export default function AAICharacter({ mood = 'idle', size = 48, still = false, className = '' }) {
  const face = FACES[mood] ? mood : 'idle';
  return <span className={`aai-char aai-mood-${face}${still ? ' is-still' : ''} ${className}`} style={{ width: size, height: size }}>
    <svg viewBox="0 0 160 160" width="100%" height="100%" role="img" aria-label={`AAI, ${LABELS[face]}`}>
      <rect x="56" y="148" width="48" height="5" rx="2.5" className="aai-eye" opacity=".22"/>
      <circle cx="38" cy="118" r="7" className="aai-edge-fill"/><circle cx="122" cy="118" r="7" className="aai-edge-fill"/>
      <path d="M58 96H102Q110 96 111 104L116 132Q117 142 107 142H53Q43 142 44 132L49 104Q50 96 58 96Z" className="aai-shell" strokeWidth="2"/>
      <path d="M72 127L80 117L88 127" className="aai-eye-line aai-pulse" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
      <line x1="102" y1="33" x2="111" y2="22" className="aai-edge-line" strokeWidth="3" strokeLinecap="round"/>
      <circle cx="113" cy="19" r="4.5" className="aai-eye aai-pulse"/>
      <circle cx="80" cy="58" r="34" className="aai-shell" strokeWidth="2"/>
      <path d="M56 46A28 28 0 0 1 72 33" className="aai-shine" strokeWidth="3.5" strokeLinecap="round"/>
      <circle cx="80" cy="60" r="18" className="aai-visor"/>
      {FACES[face]}
    </svg>
  </span>;
}
