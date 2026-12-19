// "What happens if…" on the desktop Challenge Rules view: plays one outcome through the challenge
// rules from the level and balance the trader is on now. Display only; progress comes from the replay.
const cents = (value) => Math.round(value * 100) / 100;
const fundedLevelFor = (plan, balance) => plan.reduce((best, row) => (balance + 0.005 >= row.start ? row.level : best), 1);

// Plays one outcome through the challenge rules, from the level and balance you are on now.
export function simulateChallengeOutcome(kind, { plan, current, live, risk, profitTarget, balanceTarget, mode, adaptive, stepRule, lossCount = 0, levelPnl = 0, failureFloor = 0 }) {
  const counts = mode === 'streak' || (adaptive && stepRule === 'two');
  const level = current.level, last = plan.length;
  const fundedTo = (balance) => Math.min(level, fundedLevelFor(plan, balance));
  const lower = (balance, to, why) => ({ tone: 'loss', title: `Stepped back to Level ${to}`, text: why, from: level, to, balance });
  if (kind === 'pass') {
    const pnl = cents(Math.max(profitTarget, balanceTarget - live) * 1.03), balance = cents(live + pnl);
    return { tone: 'gain', title: level === last ? 'Challenge complete' : 'Level passed', text: `A ${'+'}${pnl.toFixed(2)} win clears the ${profitTarget.toFixed(2)} target, and the balance lands at ${balance.toFixed(2)}.`, from: level, to: Math.min(last, level + 1), balance, after: level === last ? 'Every level is done.' : `Level ${level + 1} asks for one trade of ${(plan[level]?.profit ?? 0).toFixed(2)}.`, pnl };
  }
  if (kind === 'small') {
    const pnl = cents(profitTarget * 0.45), balance = cents(live + pnl);
    return { tone: 'warn', title: `You stay on Level ${level}`, text: `${pnl.toFixed(2)} is below the ${profitTarget.toFixed(2)} target. Small wins don’t add up toward a pass.`, from: level, to: level, balance, after: counts ? `Your loss count stays at ${lossCount} of 2.` : 'Nothing else changes.', pnl };
  }
  if (kind === 'even') return { tone: 'muted', title: `You stay on Level ${level}`, text: 'A breakeven neither passes the level nor clears a loss count.', from: level, to: level, balance: live, after: counts ? `Loss count: ${lossCount} of 2.` : 'Nothing changes.', pnl: 0 };
  if (kind === 'loss' || kind === 'loss2') {
    const pnl = -cents(risk), balance = cents(live + pnl), n = kind === 'loss2' ? 2 : lossCount + 1;
    if (adaptive && balance <= failureFloor) return { tone: 'loss', title: 'Challenge pauses', text: `The balance would reach the ${failureFloor.toFixed(2)} drawdown floor.`, from: level, to: level, balance, pnl };
    if (!adaptive && balance < (plan[0]?.start ?? 0)) return { tone: 'loss', title: 'Challenge pauses', text: `The balance would drop below the Level 1 start.`, from: level, to: 1, balance, pnl };
    const ruleBack = counts ? n >= 2 : mode === 'risk' ? risk > risk * 0.4 : stepRule === 'net' ? levelPnl + pnl <= -risk : true;
    if (level > 1 && ruleBack) return { ...lower(balance, level - 1, counts ? `That was loss 2 of 2 on Level ${level}.` : mode === 'risk' ? `The loss is bigger than 40% of the level’s risk.` : stepRule === 'net' ? 'The net loss on the level reached its risk.' : 'Any loss steps back in this mode.'), after: `Level ${level - 1} asks for one trade of ${(plan[level - 2]?.profit ?? 0).toFixed(2)}. Your count starts fresh.`, pnl };
    if (!adaptive && balance < current.start && level > 1) { const to = fundedTo(balance); return { ...lower(balance, to, `The balance falls below Level ${level}’s ${current.start.toFixed(2)} start.`), pnl }; }
    return { tone: 'loss', title: level === 1 ? 'You stay on Level 1' : `Loss ${n} of 2`, text: level === 1 ? 'Level 1 has nowhere lower, so a loss keeps you here.' : 'One loss is a warning. The next loss on this level steps you back.', from: level, to: level, balance, after: `Balance ${balance.toFixed(2)}.`, pnl };
  }
  if (kind === 'withdraw') {
    const amount = adaptive ? cents(live * 0.1) : cents(Math.max(live - current.start, 0) + risk), balance = cents(live - amount);
    if (adaptive) return level > 1 ? { ...lower(balance, level - 1, `Any withdrawal steps Adaptive back one level, sized from the ${balance.toFixed(2)} left.`), amount } : { tone: 'muted', title: 'You stay on Level 1', text: 'Level 1 re-sizes from the balance left.', from: 1, to: 1, balance, amount };
    const to = fundedTo(balance);
    return to < level ? { ...lower(balance, to, `After a ${amount.toFixed(2)} withdrawal the balance is ${balance.toFixed(2)}, below Level ${level}’s ${current.start.toFixed(2)} start.`), after: 'Only passing trades take you back up.', amount } : { tone: 'muted', title: `You stay on Level ${level}`, text: 'The balance left still covers this level.', from: level, to: level, balance, amount };
  }
  return null;
}
