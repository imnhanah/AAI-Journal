import React, {createContext, useContext} from 'react';
import {CHALLENGE_MODE_ICONS, challengeModeKey, challengeModeName, challengeTagText} from './challengeModes.js';
import './challengeTag.css';

// Look up an account's challenge tag by balance or workspace id. Provided once by TradingJournal.
export const ChallengeTagsContext = createContext(() => null);
export const useChallengeTag = (id) => useContext(ChallengeTagsContext)(id);

export function ChallengeModeIcon({mode, size = 16, className = ''}) {
  const Icon = CHALLENGE_MODE_ICONS[challengeModeKey(mode)];
  return <Icon size={size} className={className} aria-hidden="true"/>;
}

// The small tag beside an account: mode icon, mode name and current level.
export default function ChallengeTag({id, tag: given, level: levelOverride, showLevel = true, className = ''}) {
  const looked = useChallengeTag(given ? null : id);
  const found = given || looked;
  if (!found) return null;
  const tag = levelOverride ? {...found, level: levelOverride} : found;
  return <span className={`tj-ctag ${className}`.trim()} title={`Challenge: ${challengeModeName(tag.mode)}${tag.level ? `, Level ${tag.level}` : ''}`}>
    <i className="tj-ctag-icon"><ChallengeModeIcon mode={tag.mode} size={12}/></i>{challengeModeName(tag.mode)}{showLevel && tag.level ? <em>· L{tag.level}</em> : null}
  </span>;
}
export const useChallengeTagLookup = () => useContext(ChallengeTagsContext);

// Text-only places (like <option>) read the latest lookup through this label helper.
let latestLookup = () => null;
export function ChallengeTagsProvider({value, children}) {
  latestLookup = value || (() => null);
  return <ChallengeTagsContext.Provider value={latestLookup}>{children}</ChallengeTagsContext.Provider>;
}
export const challengeTagLabel = (id) => challengeTagText(latestLookup(id));
