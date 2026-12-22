// Matches a question to the best answer source: a taught answer, a data skill or a guide entry.
// No network, no AI: words are normalised, then scored against each candidate's keywords and phrasings.

const STOP = new Set('a an the i me my mine we our you your is are was were be been am do does did to of in on at for with and or how what where which who when why can could should would will it its this that these those there here any some please tell show give get much many have has had just about from into'.split(' '));
const SYNONYMS = { trades: 'trade', trading: 'trade', traded: 'trade', reviews: 'review', reviewed: 'review', reviewing: 'review', markups: 'markup', goals: 'goal', studies: 'study', mistakes: 'mistake', notifications: 'notification', alerts: 'notification', alert: 'notification', saving: 'save', savings: 'save', saved: 'save', themes: 'theme', colour: 'theme', color: 'theme', levels: 'level', losses: 'loss', losing: 'loss', lost: 'loss', wins: 'win', winning: 'win', won: 'win', events: 'news', plans: 'plan', planned: 'plan', routines: 'routine', accounts: 'account', challenges: 'challenge' };

export function normalise(text) {
  return String(text || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9\s/.-]/g, ' ').replace(/\s+/g, ' ').trim();
}
export function words(text) {
  return normalise(text).split(' ').filter(word => word && !STOP.has(word)).map(word => SYNONYMS[word] || word.replace(/(ies)$/, 'y').replace(/([^s])s$/, '$1'));
}

// Score one candidate. Whole keyword phrases found in the question count most;
// single shared words add a little; a near-identical phrasing wins outright.
export function scoreCandidate(question, candidate) {
  const q = ` ${normalise(question)} `;
  const qWords = new Set(words(question));
  if (!qWords.size) return 0;
  let score = 0;
  for (const keyword of candidate.keywords || []) {
    const k = normalise(keyword);
    if (!k) continue;
    if (q.includes(` ${k} `)) score += 2 + k.split(' ').length;
    else if (words(k).length && words(k).every(word => qWords.has(word))) score += 1 + words(k).length * 0.5;
  }
  for (const phrasing of candidate.phrasings || []) {
    const p = words(phrasing);
    if (!p.length) continue;
    const shared = p.filter(word => qWords.has(word)).length;
    const ratio = shared / Math.max(p.length, qWords.size);
    if (ratio >= 0.8) score += 8;
    else if (ratio >= 0.5) score += 3;
  }
  return score;
}

// candidates: [{ kind: 'taught'|'skill'|'guide', id, keywords, phrasings, weight }]
export function bestMatch(question, candidates, minimum = 3) {
  let best = null;
  for (const candidate of candidates) {
    const score = scoreCandidate(question, candidate) * (candidate.weight || 1);
    if (score > (best?.score ?? 0)) best = { ...candidate, score };
  }
  return best && best.score >= minimum ? best : null;
}
