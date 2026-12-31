import {buildChallengePlan, isChallengeEnabled, normaliseChallengeLevelCount, canUseLossStreak, isAdaptiveBalanceMode, challengeFailureFloor, maxFundedChallengeLevel, defaultChallengeReward, challengeRewardRange, CHALLENGE_LEVEL_OPTIONS} from './challengeModel.js';
import {normaliseAdaptiveStepBack} from './challengeRules.js';
import {linkedChallengeTrades, closedChallengeTrade, cashImpact, fundedChallengeLevel, liveChallengeBalance, challengeLifecycle, loggedDuringPause} from './challengeLifecycle.js';
const RUNNING_TRADE_MARKER = '[aaicorefx-running-trade]';
const isClosedTrade = closedChallengeTrade;
export const validMode = mode => mode === 'risk' || mode === 'streak' || mode === 'adaptive' ? mode : null;
// A pass belongs to one closed trade. No accumulated profit or remembered
// earlier attempt can satisfy either half of this shared three-mode gate.
export function challengeTradePasses({netPnl, profitTarget, netBalance, balanceTarget}) {
  const values=[netPnl,profitTarget,netBalance,balanceTarget];
  if(values.some(value=>value==null || value==='' || !Number.isFinite(Number(value)))) return false;
  const [profit,requiredProfit,balance,requiredBalance]=values.map(value=>Math.round(Number(value)*100));
  return requiredProfit>0 && requiredBalance>0 && profit>=requiredProfit && balance>=requiredBalance;
}
// A single recorded net loss must be strictly greater than 40% of planned risk.
// Compare integer cents without rounding the percentage threshold up or down.
export function modeOneTradeStepsBack(netPnl, plannedRisk) {
  if ([netPnl, plannedRisk].some(value => value == null || value === '' || !Number.isFinite(Number(value)))) return false;
  const netCents = Math.round(Number(netPnl) * 100);
  const riskCents = Math.round(Number(plannedRisk) * 100);
  return riskCents > 0 && netCents < 0 && (-netCents * 100) > (riskCents * 40);
}

export function localCheckpoint(now = new Date()) {
  const pad = n => String(n).padStart(2,'0');
  return `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}
// A checkpoint freezes prior progress. Closing information is purely metadata.
export function resetAutomation(state, trades, mode, level = state.activeLevel, now = new Date(), levelCount = state.automation?.levelCount, startingBalance = state.automation?.startingBalance) {
  const totalLevels = normaliseChallengeLevelCount(levelCount);
  if (!Number.isInteger(level) || level < 1 || level > totalLevels + 1) throw new Error('Choose a valid challenge level.');
  const statuses = {...state.statuses};
  for (const key of Object.keys(statuses)) if (statuses[key] === 'In progress') statuses[key] = '';
  if (level <= totalLevels) statuses[level] = 'In progress';
  return {activeLevel:level, statuses, notes:{...state.notes}, automation:{
    mode:validMode(mode), levelCount:totalLevels, rewardRatio:state.automation?.rewardRatio ?? null, adaptiveRiskPct:state.automation?.adaptiveRiskPct, adaptiveDrawdownPct:state.automation?.adaptiveDrawdownPct, adaptiveStepBack:mode==='adaptive' ? normaliseAdaptiveStepBack(state.automation?.adaptiveStepBack) : undefined, manualStepBacks:state.automation?.manualStepBacks ?? 0, startedAt:now.toISOString(), version:6,
    ...(Number.isFinite(Number(startingBalance)) && Number(startingBalance) > 0 ? {startingBalance:Math.round(Number(startingBalance)*100)/100} : {}),
    excludedIds:trades.map(t=>t.id),
    // Trades imported after this checkpoint are added explicitly by the
    // importer. This avoids a broker/server timestamp putting a new import
    // outside the active challenge window.
    includedIds:[]
  }};
}
const tradeCloseTime = (trade, fallback) => {
  const close = Date.parse(`${trade.closeDate || ''}T${trade.closeTime || '00:00'}`);
  return Number.isFinite(close) ? close : fallback;
};

export function reviseChallengePlan(baseline, account, {rewardRatio, levelCount, adaptiveRiskPct, adaptiveDrawdownPct, adaptiveStepBack}) {
  const config = baseline.automation;
  if (!validMode(config?.mode) || !config.startedAt) throw new Error('Start the challenge before changing its plan.');
  const state = replayChallenge(baseline, account);
  const oldCount = normaliseChallengeLevelCount(state.automation.levelCount);
  if (state.activeLevel > oldCount || config.completionAcknowledgedAt) {
    throw new Error('A completed challenge keeps the plan it finished on.');
  }
  if (!CHALLENGE_LEVEL_OPTIONS.includes(levelCount) || levelCount < state.highestLevel) {
    throw new Error(`Choose a plan with at least ${state.highestLevel} levels.`);
  }
  const [min, max] = challengeRewardRange(config.mode);
  if (!Number.isFinite(rewardRatio) || rewardRatio < min || (max !== null && rewardRatio > max)) {
    throw new Error('Choose a reward ratio within the current mode’s range.');
  }
  const oldReward = state.automation.rewardRatio ?? account.challengeReward ?? defaultChallengeReward(config.mode);
  const current = state.automation;
  const adaptiveSettings = {};
  if (isAdaptiveBalanceMode(config.mode)) {
    const risk = Number(adaptiveRiskPct ?? current.adaptiveRiskPct ?? 1);
    const draw = Number(adaptiveDrawdownPct ?? current.adaptiveDrawdownPct ?? 10);
    const rule = adaptiveStepBack ?? normaliseAdaptiveStepBack(current.adaptiveStepBack);
    if (!(risk > 0 && risk <= 100 && draw >= 0 && draw < 100) || normaliseAdaptiveStepBack(rule) !== rule)
      throw new Error('Check your Adaptive risk, drawdown and step-back rule.');
    if (draw !== Number(current.adaptiveDrawdownPct ?? 10) && !state.failed &&
        state.liveBalance <= challengeFailureFloor(config.startingBalance ?? account.balance, config.mode, {adaptiveDrawdownPct:draw}))
      throw new Error('This drawdown limit would immediately pause your challenge. Choose a higher limit.');
    Object.assign(adaptiveSettings,{adaptiveRiskPct:risk,adaptiveDrawdownPct:draw,adaptiveStepBack:rule});
  }
  if (oldCount === levelCount && Number(oldReward) === rewardRatio &&
      Object.entries(adaptiveSettings).every(([key,value])=>current[key]===value)) return baseline;
  const changes = config.planChanges ?? [];
  const knownTrades = new Set(changes.flatMap(change => change.closedTradeIds));
  const knownCash = new Set(changes.flatMap(change => change.cashIds));
  // Keep the original top-level settings for clients that do not read planChanges.
  return {...baseline, automation:{...config,
    rewardRatio:config.rewardRatio ?? oldReward,
    levelCount:config.levelCount ?? oldCount,
    planChanges:[...changes, {rewardRatio, levelCount, ...adaptiveSettings,
      closedTradeIds:linkedChallengeTrades(baseline,account).filter(isClosedTrade).map(trade=>trade.id).filter(id=>!knownTrades.has(id)),
      cashIds:(account.financeMovements || []).map(item=>item.id).filter(id=>id!=null && !knownCash.has(id)),
      savedAt:new Date().toISOString(),
    }],
  }};
}

// Keep the challenge card and trade entry on the same failure calculation.
// Level-by-level history of the run, from the same replay as the progress itself.
export function challengeTrail(baseline, account) {
  const trail = [];
  replayChallenge(baseline, account, trail);
  return trail;
}

export function resolveChallengeProgress(baseline, account) {
  const replay = replayChallenge(baseline, account);
  const life = challengeLifecycle(baseline, account);
  return {
    ...replay,
    ...life,
    failed: Boolean(replay.failed || (!baseline.automation?.planChanges?.length && life.failed)),
  };
}

// trail (optional): receives one entry per counted trade and per cash movement that moved the level,
// for the desktop journey and attempts lists. Leaving it out changes nothing.
export function replayChallenge(baseline, account, trail = null) {
  const state = {...baseline, statuses:{...baseline.statuses}, notes:{...baseline.notes}, levelPnl:0, lossStreak:0, counted:0,
    fundingJumps:{}, stepBacks:baseline.automation?.manualStepBacks ?? Object.entries(baseline.statuses || {}).filter(([level,status])=>Number(level)>1 && status==='Step back').length};
  const config=baseline.automation;
  if (!isChallengeEnabled(account) || !validMode(config?.mode) || !config.startedAt) return state;
  const excluded=new Set(config.excludedIds || []);
  const included=new Set(config.includedIds || []);
  const changes = config.planChanges ?? [];
  let totalLevels = normaliseChallengeLevelCount(config.levelCount);
  let maxFundingLevel = maxFundedChallengeLevel(totalLevels);
  let rewardRatio = config.rewardRatio ?? account.challengeReward;
  const startingBalance=Number(config.startingBalance);
  const hasCapturedBalance=Number.isFinite(startingBalance) && startingBalance>0;
  const challengeStart=hasCapturedBalance ? startingBalance : account.balance ?? account.challengeStartingBalance;
  let plan=buildChallengePlan(challengeStart, config.mode, totalLevels, rewardRatio, config);
  let settings=config;
  let failureFloor=challengeFailureFloor(challengeStart,config.mode,settings);
  // Adaptive Balance has an inclusive drawdown floor: a $100 account with a
  // 50% floor fails at $50 as well as below it. The other modes retain their
  // existing historical threshold behaviour.
  const hasFailedAtBalance = balanceInCents => isAdaptiveBalanceMode(config.mode)
    ? balanceInCents <= Math.round(failureFloor * 100)
    : balanceInCents < Math.round(failureFloor * 100);
  const loggedAt=t=>Date.parse(t.createdAt || `${t.date}T${t.time || '00:00'}`);
  const rows=(account.trades || []).filter(t=>{
    if (excluded.has(t.id) || (t.accountId && t.accountId !== account.id)) return false;
    return isClosedTrade(t) && (included.has(t.id) || loggedAt(t) >= Date.parse(config.startedAt)) && !loggedDuringPause(config, loggedAt(t)) && t.pnl != null && t.pnl !== '' && Number.isFinite(Number(t.pnl));
  }).sort((a,b)=>loggedAt(a)-loggedAt(b) || String(a.id).localeCompare(String(b.id)));
  state.settingsLocked = linkedChallengeTrades(baseline,account).length > 0;
  const startTime = Date.parse(config.startedAt);
  const cashRows = (account.financeMovements || []).map(item=>({...item,eventAt:Date.parse(item.createdAt || `${item.date}T23:59:59`)}));
  let live = Math.round((hasCapturedBalance ? startingBalance : Number(account.balance ?? account.challengeStartingBalance) + (account.trades || []).filter(t=>isClosedTrade(t)&&!rows.some(row=>row.id===t.id)).reduce((sum,t)=>sum+Number(t.pnl||0),0) + cashRows.filter(item=>item.eventAt<startTime).reduce((sum,item)=>sum+cashImpact(item),0))*100);
  state.failed = hasFailedAtBalance(live);
  let cents=0, ruleStartCents=0;
  const markFundingJump = (from, to, reason) => {
    for (let level=from; level<to; level++) {
      if (state.statuses[level] === 'Pass') continue;
      state.statuses[level]='Jumped';
      state.fundingJumps[level]=reason;
    }
  };
  // Active Adaptive trades use the selected rule, even below the planned start.
  // Withdrawals have their own funding check in the cash event handler.
  const adaptive = isAdaptiveBalanceMode(config.mode);
  const needsBalanceMinimum = () => !adaptive || state.activeLevel > totalLevels;
  // Adaptive Balance works every level out from the real balance. levelBase
  // is the balance the active level is sized from; it follows every trade,
  // deposit and withdrawal, so a kept loss lowers the level's target and a
  // full-size win can still pass it. levelEntry is the balance the level
  // started on: the Net loss rule measures against the risk the level began
  // with. The fixed plan stays as the goal; the live ladder is the projection.
  let levelBase=null, levelEntry=null, adaptiveFinish=null;
  state.adaptiveLevels={};
  const adaptiveRow = (level, baseCents) => ({...buildChallengePlan(baseCents/100, config.mode, 1, rewardRatio, settings)[0], level});
  const enterLevel = () => { levelBase=live; levelEntry=live; };
  // This only caps progress downward; spare capital never earns a trade pass.
  const enforceBalanceMinimum = balanceInCents => {
    const previous=state.activeLevel;
    if (adaptive) {
      // A completed Adaptive run that falls below its finishing target goes
      // back to the last level, sized from the balance it has now.
      if (previous<=totalLevels || adaptiveFinish==null || balanceInCents>=adaptiveFinish) return false;
      state.activeLevel=totalLevels;
      state.statuses[totalLevels]='In progress';
      levelBase=balanceInCents; levelEntry=balanceInCents;
      cents=0; ruleStartCents=0; state.lossStreak=0;
      return false;
    }
    const required=previous>totalLevels ? plan[totalLevels-1].end : plan[previous-1]?.start;
    if(!Number.isFinite(required) || balanceInCents>=Math.round(required*100)) return false;
    const fundedLevel=fundedChallengeLevel(plan,balanceInCents/100);
    for(const key of Object.keys(state.statuses)) if(Number(key)>=fundedLevel) delete state.statuses[key];
    for(const key of Object.keys(state.fundingJumps)) if(Number(key)>=fundedLevel) delete state.fundingJumps[key];
    if(previous<=totalLevels && previous!==fundedLevel) {
      state.statuses[previous]='Step back';
      const reason='Stepped back because available capital is below this level’s planned starting balance.';
      if(!String(state.notes[previous] || '').includes(reason)) state.notes[previous]=[state.notes[previous],reason].filter(Boolean).join('\n');
    }
    state.activeLevel=fundedLevel;
    state.statuses[fundedLevel]='In progress';
    cents=0; ruleStartCents=0;
    state.lossStreak=0;
    // Report movement to the event owner. Levels crossed are not separate
    // step-back events; opening/final reconciliation must not invent one.
    return Math.min(previous,totalLevels)>fundedLevel;
  };
  const openingFunding = live / 100;
  const openingLevel = fundedChallengeLevel(plan,openingFunding);
  if (openingLevel >= state.activeLevel && state.activeLevel<=totalLevels) {
    markFundingJump(1,openingLevel,'Jumped due to starting balance');
    state.activeLevel=openingLevel;
    state.statuses[openingLevel]='In progress';
  }
  enforceBalanceMinimum(live);
  enterLevel();
  const segments = changes.map(()=>[]);
  segments.push([]);
  const tradeSegments = new Map(changes.flatMap((change,index)=>change.closedTradeIds.map(id=>[id,index])));
  const cashSegments = new Map(changes.flatMap((change,index)=>change.cashIds.map(id=>[id,index])));
  for (const trade of rows) {
    const index = tradeSegments.get(trade.id) ?? changes.length;
    const eventAt = index === 0 ? loggedAt(trade) : tradeCloseTime(trade,loggedAt(trade));
    segments[index].push({kind:'trade', eventAt, trade});
  }
  for (const item of cashRows.filter(row=>row.eventAt>=startTime)) {
    const recordedIndex = cashSegments.get(item.id);
    const timeIndex = changes.findIndex(change=>item.eventAt<=Date.parse(change.savedAt));
    const index = recordedIndex ?? (item.id==null && timeIndex>=0 ? timeIndex : changes.length);
    segments[index].push({kind:'cash', eventAt:item.eventAt, item});
  }
  const events = segments.flatMap((segment,index)=>[
    ...segment.sort((a,b)=>a.eventAt-b.eventAt || (a.kind==='trade'?-1:1)),
    ...(index < changes.length ? [{kind:'plan', change:changes[index]}] : []),
  ]);
  let pendingPlanActivity = false;
  state.highestLevel = Math.min(state.activeLevel,totalLevels);
  for (const event of events) {
    state.highestLevel = Math.max(state.highestLevel, Math.min(state.activeLevel,totalLevels));
    if (event.kind === 'plan') {
      ({rewardRatio, levelCount:totalLevels} = event.change);
      if (adaptive && event.change.adaptiveStepBack != null) {
        const {adaptiveRiskPct, adaptiveDrawdownPct, adaptiveStepBack} = event.change;
        if (normaliseAdaptiveStepBack(settings.adaptiveStepBack) !== adaptiveStepBack) {
          // Start the new rule from this edit without discarding the level's P&L.
          ruleStartCents=cents;
          state.lossStreak=0;
        }
        settings={...settings,adaptiveRiskPct,adaptiveDrawdownPct,adaptiveStepBack};
        failureFloor=challengeFailureFloor(challengeStart,config.mode,settings);
        if (hasFailedAtBalance(live)) state.failed=true;
      }
      plan = buildChallengePlan(challengeStart, config.mode, totalLevels, rewardRatio, settings);
      maxFundingLevel = maxFundedChallengeLevel(totalLevels);
      pendingPlanActivity = true;
      continue;
    }
    pendingPlanActivity = false;
    if (event.kind === 'cash') {
      const impact = cashImpact(event.item);
      const cashBefore = state.activeLevel;
      const noteCash = () => { if (trail && state.activeLevel !== cashBefore) trail.push({kind:'cash', type:event.item.type, amount:impact, at:event.eventAt, level:Math.min(cashBefore,totalLevels), to:state.activeLevel, balance:live/100}); };
      const wasFailed=state.failed;
      live += Math.round(impact*100);
      if (impact < 0 && !adaptive) {
        // Cash leaving trading capital can make several levels unaffordable.
        // Replay the movement chronologically without changing trading P&L.
        const fundedLevel = fundedChallengeLevel(plan, live/100);
        const required = state.activeLevel > totalLevels ? plan[totalLevels-1].end : plan[state.activeLevel-1].start;
        if (live < Math.round(required*100)) {
          const previous = state.activeLevel;
          for (const key of Object.keys(state.statuses)) {
            if (Number(key) >= fundedLevel) delete state.statuses[key];
          }
          for (const key of Object.keys(state.fundingJumps)) {
            if (Number(key) >= fundedLevel) delete state.fundingJumps[key];
          }
          state.statuses[previous]='Step back';
          const reason=`Stepped back due to ${event.item.type === 'withdrawal' ? 'withdrawal' : 'transfer out'}.`;
          if (!String(state.notes[previous] || '').includes(reason)) state.notes[previous]=[state.notes[previous],reason].filter(Boolean).join('\n');
          state.activeLevel = fundedLevel;
          state.statuses[fundedLevel] = 'In progress';
          if (Math.min(previous, totalLevels) > fundedLevel) state.stepBacks++;
          cents = 0; ruleStartCents=0;
          state.lossStreak = 0;
        }
      }
      // Adaptive cash re-sizes the active level from the new balance. A
      // withdrawal or transfer out also steps back one level (Level 1 stays);
      // the lower level is then sized from the balance left. A deposit can
      // lift a drawdown pause.
      if (adaptive) {
        if (impact<0 && state.activeLevel>1 && state.activeLevel<=totalLevels) {
          const previous=state.activeLevel;
          state.statuses[previous]='Step back';
          const reason=`Stepped back due to ${event.item.type === 'withdrawal' ? 'withdrawal' : 'transfer out'}.`;
          if (!String(state.notes[previous] || '').includes(reason)) state.notes[previous]=[state.notes[previous],reason].filter(Boolean).join('\n');
          state.activeLevel=previous-1;
          state.statuses[state.activeLevel]='In progress';
          state.stepBacks++;
          cents=0; ruleStartCents=0; state.lossStreak=0;
          levelEntry=live;
        } else if (impact<0) levelEntry=live;
        levelBase=live;
        if (event.item.type==='deposit' && impact>0) state.failed=hasFailedAtBalance(live);
        else if (hasFailedAtBalance(live)) state.failed=true;
        if (needsBalanceMinimum()) enforceBalanceMinimum(live);
        noteCash();
        continue;
      }
      if (event.item.type==='deposit' && cashImpact(event.item)>0 && live>=Math.round(failureFloor*100) && state.activeLevel<=totalLevels) {
        const fundedLevel = fundedChallengeLevel(plan,live/100);
        const eligibleRecovery=wasFailed && fundedLevel<=maxFundingLevel;
        const eligibleFunding=!wasFailed && state.activeLevel<maxFundingLevel && fundedLevel<=maxFundingLevel;
        if (eligibleRecovery || eligibleFunding) {
          Object.keys(state.statuses).forEach(key=>{if(state.statuses[key]==='In progress')state.statuses[key]='';});
          if (eligibleRecovery) {
            // Recovery restarts at what the restored balance can actually
            // support. Later levels must be earned again.
            for (const key of Object.keys(state.statuses)) if (Number(key)>=fundedLevel) delete state.statuses[key];
            for (const key of Object.keys(state.fundingJumps)) if (Number(key)>=fundedLevel) delete state.fundingJumps[key];
          }
          markFundingJump(eligibleRecovery ? 1 : state.activeLevel,fundedLevel,'Jumped due to deposit-funded balance');
          state.activeLevel=fundedLevel; state.statuses[fundedLevel]='In progress'; delete state.fundingJumps[fundedLevel]; cents=0; ruleStartCents=0; state.lossStreak=0;
          state.failed=false;
        }
      } else if (hasFailedAtBalance(live)) state.failed=true;
      if (needsBalanceMinimum()) enforceBalanceMinimum(live);
      noteCash();
      continue;
    }
    const trade=event.trade;
    const levelBefore = state.activeLevel;
    // Preserve each mode’s profit/risk sizing. All modes additionally require
    // this same close’s real net balance to fund the planned ending balance.
    const stepBacksBeforeTrade = state.stepBacks;
    live += Math.round(Number(trade.pnl || 0)*100);
    if (state.activeLevel > totalLevels) { if (adaptive) levelBase=live; enforceBalanceMinimum(live); continue; }
    state.counted++;
    if (state.failed || hasFailedAtBalance(live)) {
      // Adaptive pauses at its current level until a restoring deposit.
      if (!adaptive && !state.failed && Math.min(state.activeLevel,totalLevels) > fundedChallengeLevel(plan,live/100)) state.stepBacks++;
      if (adaptive) levelBase=live;
      state.failed=true;
      trail?.push({kind:'trade', id:trade.id, at:event.eventAt, level:Math.min(levelBefore,totalLevels), pnl:Number(trade.pnl), outcome:'paused', to:state.activeLevel, losses:state.lossStreak, balance:live/100});
      continue;
    }
    const row=adaptive ? adaptiveRow(state.activeLevel, levelBase) : plan[state.activeLevel-1];
    const amount=Number(trade.pnl);
    const net=Math.round(amount*100);
    cents+=net;
    const profitTarget = row.profit;
    const pass=challengeTradePasses({netPnl:amount,profitTarget,netBalance:live/100,balanceTarget:row.end});
    // Every mode uses recorded net P&L, including commission and swap.
    // Mode 2 counts losses within the current level. A breakeven is neutral:
    // it neither adds a loss nor clears a previous one. Only passing the
    // level (or a resulting step-back below) starts a fresh count. Adaptive
    // Balance uses the same count when "Two losses" is its step-back rule.
    const streakReward = rewardRatio ?? defaultChallengeReward('streak');
    const adaptiveRule = isAdaptiveBalanceMode(config.mode) ? normaliseAdaptiveStepBack(settings.adaptiveStepBack) : null;
    const countsLosses = (config.mode === 'streak' && canUseLossStreak(streakReward)) || adaptiveRule === 'two';
    if (countsLosses && amount < 0) state.lossStreak++;
    else if (pass) state.lossStreak=0;
    const lossesNow = state.lossStreak;
    // Adaptive step-back rules. One loss: any loss above Level 1 steps back.
    // Two losses: the second loss on the level steps back. Net loss: wins and
    // losses on the level add up and the net loss reaching the level's risk
    // (based on the planned starting balance) steps back. Level 1 has
    // no lower level, so Two losses and Net loss simply restart the count there.
    const adaptiveRiskCents = Math.round((adaptive ? adaptiveRow(state.activeLevel, levelEntry) : row).risk * 100);
    const adaptiveBack = adaptiveRule === 'two' ? state.lossStreak >= 2 : adaptiveRule === 'net' ? cents - ruleStartCents <= -adaptiveRiskCents : amount < 0;
    const back=isAdaptiveBalanceMode(config.mode) ? adaptiveBack && state.activeLevel > 1
      : config.mode === 'streak' && canUseLossStreak(streakReward) ? state.lossStreak >= 2
      : config.mode === 'risk' ? modeOneTradeStepsBack(trade.pnl, row.risk)
      : net <= -Math.round(row.risk*100);
    if (isAdaptiveBalanceMode(config.mode) && !pass && adaptiveBack && state.activeLevel === 1 && adaptiveRule !== 'one') { cents=0; ruleStartCents=0; state.lossStreak=0; }
    if (pass || back) {
      const previous=state.activeLevel;
      state.statuses[previous]=pass ? 'Pass' : 'Step back';
      delete state.fundingJumps[previous];
      state.activeLevel=pass ? Math.min(totalLevels + 1,previous+1) : Math.max(1,previous-1);
      if (pass && previous === totalLevels) {
        state.completion = {rewardRatio, totalLevels, finalProfitTarget:profitTarget, finalTarget:row.end,
          completionBalance:live/100, trades:state.counted, completedAt:tradeCloseTime(trade,event.eventAt)};
        if (adaptive) adaptiveFinish=Math.round(row.end*100);
      }
      if (adaptive && pass) state.adaptiveLevels[previous]={start:levelEntry/100, end:live/100};
      if (adaptive) levelEntry=live;
      if (back && !pass && state.activeLevel < previous) state.stepBacks++;
      if (state.activeLevel <= totalLevels) {state.statuses[state.activeLevel]='In progress';delete state.fundingJumps[state.activeLevel];}
      cents=0; ruleStartCents=0; state.lossStreak=0;
    }
    if (adaptive) levelBase=live;
    // A single close can trip the loss rule and also cross several balance
    // minimums. Keep its final level, but count the close only once.
    if (!adaptive && enforceBalanceMinimum(live) && state.stepBacks === stepBacksBeforeTrade) state.stepBacks++;
    trail?.push({kind:'trade', id:trade.id, at:event.eventAt, level:Math.min(levelBefore,totalLevels), pnl:amount, target:profitTarget,
      outcome:pass ? 'pass' : state.activeLevel < levelBefore ? 'back' : amount < 0 ? 'loss' : amount > 0 ? 'win' : 'even', to:state.activeLevel, losses:lossesNow, balance:live/100});
  }
  state.levelPnl=cents/100;
  state.liveBalance=liveChallengeBalance(account);
  // Reconcile saved checkpoints and edited/deleted history against current
  // capital too. This updates the derived level/status shown by every hook,
  // without rewriting trades or persisting a replacement progress record.
  if (!pendingPlanActivity && needsBalanceMinimum()) enforceBalanceMinimum(Math.round(state.liveBalance*100));
  if (state.activeLevel <= totalLevels) delete state.completion;
  state.highestLevel = Math.max(state.highestLevel, Math.min(state.activeLevel,totalLevels));
  state.levelPnl=cents/100;
  if (adaptive && state.liveBalance != null && Number.isFinite(Number(state.liveBalance))) levelBase=Math.round(Number(state.liveBalance)*100);
  const current=adaptive && state.activeLevel<=totalLevels
    ? adaptiveRow(Math.max(state.activeLevel,1), levelBase)
    : plan[Math.min(Math.max(state.activeLevel,1),totalLevels)-1];
  state.currentProfitTarget=state.activeLevel<=totalLevels
    ? current.profit
    : null;
  state.currentBalanceTarget=current.end;
  if (adaptive) {
    state.currentRisk = current.risk;
    state.adaptiveBase = levelBase/100;
    state.adaptiveEntry = levelEntry/100;
  }
  if (changes.length) state.automation={...settings, rewardRatio, levelCount:totalLevels};
  if (hasFailedAtBalance(Math.round(state.liveBalance * 100))) state.failed=true;
  return state;
}

// The Adaptive ladder as the trader can still reach it: passed levels show
// the balance they actually started and finished on, and the active level
// onward compounds from the balance the active level is sized from. Other
// modes, and states without an Adaptive base, keep the fixed plan.
export function adaptiveProjectedPlan(plan, state) {
  const base = Number(state?.adaptiveBase);
  if (!plan?.length || !isAdaptiveBalanceMode(state?.automation?.mode) || !Number.isFinite(base) || base <= 0) return plan;
  const active = Math.max(Number(state.activeLevel) || 1, 1);
  let balance = Math.round(base * 100) / 100;
  return plan.map(row => {
    const sized = start => ({risk:Math.round(start * row.riskPct) / 100, profit:Math.round(start * row.profitPct) / 100});
    if (row.level < active) {
      const done = state.adaptiveLevels?.[row.level];
      return done ? {...row, start:done.start, ...sized(done.start), end:done.end} : row;
    }
    const start = balance, size = sized(start);
    balance = Math.round((start + size.profit) * 100) / 100;
    return {...row, start, ...size, end:balance};
  });
}
