// Trading rules for the AAI Sync EA's trade panel (EA 1.12).
// The journal works these out with the same code it uses to lock trade entry, and saves them on the
// account's sync link; the EA reads them back to size trades and block the ones that would break a rule.
// Kept flat (numbers, booleans, short strings) so the EA's small JSON reader can read them.
import {accountLossGuardrails, tradeEntryLockReason} from './accountRisk.js';
import {resolveChallengeProgress} from './challengeAutomation.js';
import {challengeLifecycle} from './challengeLifecycle.js';

const money = (value) => { const n = Number(value); return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0; };
const positive = (value) => { const n = Number(value); return Number.isFinite(n) && n > 0 ? n : 0; };

// A saved challenge progress record → its live state, the same way trade entry reads it.
function resolveSaved(scope, progress) {
  const saved = progress?.automation;
  const startedAt = saved?.startedAt || progress?.updated_at || progress?.baseRevision;
  if (!saved || !startedAt) return null;
  return resolveChallengeProgress({
    activeLevel: progress?.activeLevel ?? progress?.active_level ?? 1,
    statuses: progress?.statuses || {},
    notes: progress?.notes || {},
    automation: {...saved, startedAt},
  }, scope);
}

// scope: the account (or one account of a multi-account workspace, scoped with scopeChallengeAccount).
// progress: its saved challenge record; resolved: an already worked-out challenge state (single accounts).
export function mt5EaRules({scope, progress = null, resolved = null, now = new Date()}) {
  if (!scope) return null;
  const guards = accountLossGuardrails(scope, now);
  let lock = guards.valid === false ? 'Invalid account data'
    : guards.dailyLossHit ? 'Daily loss limit reached'
    : guards.monthlyLossHit ? 'Monthly loss limit reached' : null;
  if (!lock && progress) lock = tradeEntryLockReason(scope, progress, now);
  const rules = {
    v: 1,
    challenge: false,
    lock: lock || '',
    risk_pct: positive(scope.riskSettings?.defaultRiskPct ?? scope.defaultRiskPct),
    day_cap: money(guards.dailyLossCap),
    day_pnl: money(guards.dailyPnl),
    month_cap: money(guards.monthlyLossCap),
    month_pnl: money(guards.monthlyPnl),
  };
  if (!scope.challengeEnabled) return rules;
  const state = resolved || (progress ? resolveSaved(scope, progress) : null);
  if (!state) return rules;
  const failed = Boolean(state.failed || challengeLifecycle({}, scope).failed);
  if (failed && !rules.lock) rules.lock = 'Challenge failed';
  const levels = positive(state.automation?.levelCount ?? scope.challengeLevelCount) || 30;
  const level = Math.round(positive(state.activeLevel));
  const reward = positive(state.automation?.rewardRatio ?? scope.challengeReward);
  const profit = positive(state.currentProfitTarget);
  // A finished challenge (past its last level) has no level to trade: Normal rules apply.
  if (!level || level > levels || !reward || !profit) return rules;
  Object.assign(rules, {
    challenge: true,
    mode: ['risk', 'streak', 'adaptive'].includes(state.automation?.mode ?? scope.challengeMode) ? (state.automation?.mode ?? scope.challengeMode) : 'risk',
    one_trade: true,
    level,
    levels,
    reward_r: Math.round(reward * 100) / 100,
    risk_usd: money(positive(state.currentRisk) || profit / reward),
    balance: money(state.liveBalance),
    next_at: money(state.currentBalanceTarget),
  });
  return rules;
}

// Same rules, ignoring fields that don't change what the EA does (to avoid saving them again for nothing).
export const mt5EaRulesKey = (rules) => JSON.stringify(rules || null);
