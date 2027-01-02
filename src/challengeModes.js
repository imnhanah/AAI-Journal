// One place for the challenge mode names, icons and the per-account tag data.
import {Repeat2, Shield, TrendingUp} from 'lucide-react';

export const CHALLENGE_MODE_NAMES = {risk: 'Loss Limit', streak: 'Loss Streak', adaptive: 'Adaptive Risk'};
export const CHALLENGE_MODE_ICONS = {risk: Shield, streak: Repeat2, adaptive: TrendingUp};
export const challengeModeKey = (mode) => (mode === 'streak' || mode === 'adaptive' ? mode : 'risk');
export const challengeModeName = (mode) => CHALLENGE_MODE_NAMES[challengeModeKey(mode)];

// Tag data for one account: its mode and current level, or null when it runs no challenge.
// `state` is the saved challenge progress row; `scoped` is the account with its challenge settings.
export function challengeTagData(scoped, state, {enabled, paused} = {}) {
  if (!scoped || !enabled || paused) return null;
  const mode = challengeModeKey(state?.automation?.mode || scoped.challengeMode);
  const level = Number(state?.activeLevel ?? state?.active_level) || null;
  return {mode, name: challengeModeName(mode), level};
}

// Short codes for the account pickers, which can only hold text: PS 5901 · AR.
export const CHALLENGE_MODE_CODES = {risk: 'LL', streak: 'LS', adaptive: 'AR'};
export const challengeModeCode = (mode) => CHALLENGE_MODE_CODES[challengeModeKey(mode)];
export const challengeTagText = (tag) => (tag ? ` · ${challengeModeCode(tag.mode)}` : '');
