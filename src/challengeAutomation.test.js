import test from 'node:test';
import assert from 'node:assert/strict';
import {resetAutomation,replayChallenge,reviseChallengePlan} from './challengeAutomation.js';
import {emptyChallenge,CHALLENGE_PLAN,buildChallengePlan,changeChallengeStatus} from './challengeModel.js';
import {fundedChallengeLevel} from './challengeLifecycle.js';
const now=new Date(2026,8,14,10,0);
const account={id:'a',challengeEnabled:true,challengeStartingBalance:20};
// Every fixture has its actual net result; use spare capital when testing
// a loss-count rule independently of the minimum-balance gate.
const row=(id,grossPnl,extra={})=>({id,grossPnl,pnl:grossPnl,createdAt:new Date(2026,8,14,11,Number(id)).toISOString(),closeDate:'2026-09-14',closeTime:`11:${String(id).padStart(2,'0')}`,...extra});
const start=(mode,level=1,old=[])=>resetAutomation(emptyChallenge(),old,mode,level,now);
const replay=(base,trades,patch={})=>{
  const plan=buildChallengePlan(20,base.automation?.mode || 'risk',30,base.automation?.rewardRatio);
  const balance=base.automation?.startingBalance ?? plan[Math.min(base.activeLevel,30)-1].start;
  return replayChallenge(base,{...account,balance,trades,...patch});
};
test('withdrawals and trading transfers fall back to the funded level without changing trade profit',()=>{
  for (const type of ['withdrawal','transfer']) {
    const trades=[row(1,2,{pnl:2})];
    const movement={type,source:'trading',amount:20,createdAt:new Date(2026,8,14,12).toISOString()};
    const state=replay(start('risk',4),trades,{financeMovements:[movement]});
    const plan=buildChallengePlan(20,'risk');
    const remaining=plan[3].start+2-20;
    assert.equal(state.activeLevel,fundedChallengeLevel(plan,remaining));
    assert.equal(state.liveBalance,remaining);
    assert.equal(state.levelPnl,0);
    assert.equal(trades[0].pnl,2);
    assert.equal(state.statuses[4],'Step back');
    assert.match(state.notes[4],type === 'withdrawal' ? /withdrawal/ : /transfer out/);
    assert.equal(replay(start('risk',4),trades).activeLevel,4);
  }
});
test('a new challenge captures the live account balance at its checkpoint',()=>{
  const historical=row(1,80,{pnl:80,createdAt:new Date(2026,8,14,9,0).toISOString()});
  const baseline=resetAutomation(emptyChallenge(),[historical],'risk',1,now,30,100);
  const state=replayChallenge(baseline,{...account,balance:20,trades:[historical]});
  assert.equal(baseline.automation.startingBalance,100);
  assert.equal(state.liveBalance,100);
  assert.equal(state.counted,0);
});
test('Adaptive Balance stays at Level 1 after a loss and fails only at its configured drawdown floor',()=>{
  const baseline=resetAutomation({...emptyChallenge(),automation:{rewardRatio:3,adaptiveRiskPct:2,adaptiveDrawdownPct:10}},[],'adaptive',1,now,10,100);
  const safeLoss=row(1,-2,{pnl:-2});
  const safe=replayChallenge(baseline,{...account,balance:100,trades:[safeLoss]});
  assert.equal(safe.activeLevel,1);
  assert.equal(safe.failed,false);
  const failedLoss=row(1,-11,{pnl:-11});
  const failed=replayChallenge(baseline,{...account,balance:100,trades:[failedLoss]});
  assert.equal(failed.failed,true);
});
test('Adaptive Balance targets each trade from the real live balance, not its projected ladder',()=>{
  const baseline=resetAutomation({...emptyChallenge(),automation:{rewardRatio:3,adaptiveRiskPct:10,adaptiveDrawdownPct:50}},[],'adaptive',1,now,30,100);
  const state=replayChallenge(baseline,{...account,balance:100,trades:[
    row(1,30,{pnl:30}),       // 30% of $100: Level 1 passes, balance $130.
    row(2,-13,{pnl:-13}),     // Level 2 steps back, balance $117.
    row(3,35.1,{pnl:35.1}),   // 30% of $117: Level 1 passes, balance $152.10.
    row(4,45.63,{pnl:45.63})  // 30% of $152.10: Level 2 passes.
  ]});
  assert.equal(state.activeLevel,3);
  assert.equal(state.statuses[1],'Pass');
  assert.equal(state.statuses[2],'Pass');
  assert.equal(state.stepBacks,1);
  assert.equal(state.liveBalance,197.73);
});
test('Adaptive Balance fails exactly at its configured drawdown floor',()=>{
  const baseline=resetAutomation({...emptyChallenge(),automation:{rewardRatio:3,adaptiveRiskPct:10,adaptiveDrawdownPct:50}},[],'adaptive',1,now,30,100);
  const state=replayChallenge(baseline,{...account,balance:100,trades:[row(1,-50,{pnl:-50})]});
  assert.equal(state.liveBalance,50);
  assert.equal(state.failed,true);
});
test('Mode 2 falls back after one loss when net capital no longer funds the current level',()=>{
  const loss=row(1,-1,{pnl:-9});
  const baseline=resetAutomation(emptyChallenge(),[],'streak',1,now,30,55.99);
  const state=replayChallenge(baseline,{...account,balance:55.99,trades:[loss]});
  // The balance minimum applies before the normal two-loss rule when
  // actual capital can no longer support the current rung.
  assert.equal(state.liveBalance,46.99);
  assert.equal(state.activeLevel,2);
  assert.equal(state.statuses[1],'Jumped');
  assert.equal(state.statuses[2],'In progress');
  assert.equal(state.statuses[3],'Step back');
  assert.equal(state.lossStreak,0);
});
test('a risk-limit step-back is never re-promoted by the remaining funded balance',()=>{
  const baseline=resetAutomation(emptyChallenge(),[],'risk',1,now,30,100);
  // $100 starts on Level 6 ($18 risk). A $7.21 net loss exceeds 40%,
  // while remaining capital still funds that level; retain the step-back.
  const state=replayChallenge(baseline,{...account,balance:100,trades:[row(1,-7,{pnl:-7.21,commission:.21,swap:0})]});
  assert.equal(state.liveBalance,92.79);
  assert.equal(state.activeLevel,5);
  assert.equal(state.statuses[6],'Step back');
  assert.equal(state.statuses[5],'In progress');
  assert.equal(state.fundingJumps[6],undefined);
});
test('cash out within current funding preserves progress; savings-funded transfers do not reduce trading capital',()=>{
  const when=new Date(2026,8,14,12).toISOString();
  assert.equal(replay(start('risk'),[row(1,2,{pnl:2})],{financeMovements:[{type:'withdrawal',source:'trading',amount:1,createdAt:when}]}).levelPnl,2);
  assert.equal(replay(start('risk',4),[],{financeMovements:[{type:'transfer',source:'savings',amount:100,createdAt:when}]}).activeLevel,4);
});
test('activity counts repeated downward moves even after a level is revisited',()=>{
  const base=start('risk',4);
  const trades=[row(1,-4.01,{pnl:-4.01}),row(2,20,{pnl:20}),row(3,-4.01,{pnl:-4.01})];
  const state=replay(base,trades);
  assert.equal(state.stepBacks,2);
  assert.equal(state.activeLevel,3);
  assert.equal(replay(base,trades.slice(0,2)).stepBacks,1);
  assert.equal(replay(base,[...trades.slice(0,2),{...trades[2],grossPnl:0,pnl:0}]).stepBacks,1);
  assert.equal(replay(base,[]).stepBacks,0);
});
test('activity excludes level-one boundary, deposits and foreign trades from step-backs',()=>{
  assert.equal(replay(start('risk'),[row(1,-10)]).stepBacks,0);
  assert.equal(replay(start('risk',4),[row(1,-10,{accountId:'b'})]).stepBacks,0);
  const state=replay(start('risk',4),[],{financeMovements:[{type:'deposit',amount:100,createdAt:new Date(2026,8,14,12).toISOString()}]});
  assert.equal(state.stepBacks,0);
});
test('manual step-backs retain their count after their status is replaced',()=>{
  let state=changeChallengeStatus(emptyChallenge(),4,'Step back');
  state=changeChallengeStatus(state,4,'Pass');
  state=changeChallengeStatus(state,4,'Step back');
  assert.equal(replay(state,[]).stepBacks,2);
  assert.equal(replay(changeChallengeStatus(state,4,'Step back'),[]).stepBacks,2);
});
test('manual and disabled accounts never move',()=>{
  assert.equal(replay(start(null),[row(1,100)]).activeLevel,1);
  assert.equal(replay(start('risk'),[row(1,100)],{challengeEnabled:false}).activeLevel,1);
});
test('one trade must reach the profit target; small wins never add up and a loss is not taken off',()=>{
  const state=replay(start('risk'),[row(1,3),row(2,4)]);
  assert.equal(state.activeLevel,1);assert.equal(state.counted,2);
  assert.equal(replay(start('risk'),[row(1,100000)]).activeLevel,2);
  assert.equal(replay(start('risk'),[row(1,-2),row(2,100000)],{balance:25}).activeLevel,2);
});
test('Mode 1 steps back on a single net loss above forty percent, not on losses adding up',()=>{
  assert.equal(replay(start('risk',4),[row(1,-4.01,{pnl:-4.01})]).activeLevel,3);
  assert.equal(replay(start('risk',4),[row(1,-4.01,{pnl:-4.01}),row(2,-3.21,{pnl:-3.21})]).activeLevel,2);
  // Spare capital keeps the separate minimum-balance gate out of this check.
  assert.equal(replay(start('risk',4),[row(1,-1,{pnl:-1}),row(2,-1,{pnl:-1})],{balance:60}).activeLevel,4);
});
test('Mode 2 steps back on any two losses, including tiny ones',()=>{
  const state=replay(start('streak',4),[row(1,-.01),row(2,-.01)],{balance:80});
  assert.equal(state.activeLevel,3);assert.equal(state.lossStreak,0);
  assert.equal(replay(start('streak',4),[row(1,-.01)],{balance:80}).activeLevel,4);
});
test('Mode 2 follows the win, loss, loss, win transition sequence',()=>{
  const base=start('streak');
  const afterWin=replay(base,[row(1,13.95)],{balance:25});
  assert.equal(afterWin.activeLevel,2);assert.equal(afterWin.lossStreak,0);
  const afterFirstLoss=replay(base,[row(1,13.95),row(2,-.5)],{balance:25});
  assert.equal(afterFirstLoss.activeLevel,2);assert.equal(afterFirstLoss.lossStreak,1);
  const afterSecondLoss=replay(base,[row(1,13.95),row(2,-.5),row(3,-.5)],{balance:25});
  assert.equal(afterSecondLoss.activeLevel,1);assert.equal(afterSecondLoss.lossStreak,0);assert.equal(afterSecondLoss.stepBacks,1);
  const afterRecoveryWin=replay(base,[row(1,13.95),row(2,-.5),row(3,-.5),row(4,13.95)],{balance:25});
  assert.equal(afterRecoveryWin.activeLevel,2);assert.equal(afterRecoveryWin.lossStreak,0);assert.equal(afterRecoveryWin.stepBacks,1);
});
test('Mode 2 uses the 3.1R target while retaining its two-loss step-back rule',()=>{
  assert.equal(replay(start('streak'),[row(1,6)]).activeLevel,1);
  assert.equal(replay(start('streak'),[row(1,13.95)]).activeLevel,2);
});
test('Mode 2 keeps a loss count through breakeven and resets it only on a passing win',()=>{
  const breakeven=replay(start('streak',4),[row(1,-1),row(2,0),row(3,-1)],{balance:80});
  assert.equal(breakeven.activeLevel,3);assert.equal(breakeven.lossStreak,0);assert.equal(breakeven.stepBacks,1);
  const state=replay(start('streak',4),[row(1,-1),row(2,.1),row(3,-1)],{balance:80});
  assert.equal(state.activeLevel,3);assert.equal(state.lossStreak,0);assert.equal(state.stepBacks,1);
  const passed=replay(start('streak',4),[row(1,-1),row(2,32),row(3,-1)],{balance:80});
  assert.equal(passed.activeLevel,5);assert.equal(passed.lossStreak,1);
});
test('manual checkpoint freezes prior progress and resets counters',()=>{
  const trades=[row(1,-1)];
  const state=replay(start('streak',4),trades);
  const base=resetAutomation(state,trades,'streak',5,new Date(2026,8,14,12),30,110);
  const result=replay(base,[...trades,row(2,-1,{createdAt:new Date(2026,8,14,13).toISOString(),closeTime:'13:00'})]);
  assert.equal(result.activeLevel,5);assert.equal(result.lossStreak,1);
  assert.equal(result.counted,1);
});
test('mode changes start fresh and preserve manually selected level',()=>{
  const base=resetAutomation({...emptyChallenge(),activeLevel:5},[row(1,200,{pnl:0})],'risk',5,now);
  assert.equal(replay(base,[row(1,200,{pnl:0}),row(2,18)]).activeLevel,5);
});
test('pre-checkpoint and foreign-account trades do not count; close timing is optional',()=>{
  const result=replay(start('risk'),[row(2,100,{createdAt:new Date(2026,8,14,9,59).toISOString()}),row(3,100,{accountId:'b'})]);
  assert.equal(result.counted,0);
  assert.equal(replay(start('risk'),[row(1,6.75,{closeDate:'',closeTime:''})]).activeLevel,2);
  assert.equal(replay(start('risk'),[row(4,6.75,{closeTime:''})]).activeLevel,2);
});
test('net edits and deletions replay; close date and time changes have no effect',()=>{
  const base=start('risk');const trade=row(1,6.75);
  assert.equal(replay(base,[trade]).activeLevel,2);
  assert.equal(replay(base,[{...trade,grossPnl:1,pnl:1}]).activeLevel,1);
  assert.equal(replay(base,[]).activeLevel,1);
  assert.equal(replay(base,[{...trade,closeDate:'',closeTime:''}]).activeLevel,2);
  assert.deepEqual(replay(base,[trade]),replay(base,[{...trade,closeDate:'2030-01-01',closeTime:'00:00'}]));
  assert.deepEqual(replay(base,[trade]),replay(base,[trade]));
});
test('bounds stop at level one and complete after level thirty',()=>{
  assert.equal(replay(start('risk'),[row(1,-10)]).activeLevel,1);
  const state=replay(start('risk'),buildChallengePlan(20,'risk',30,1.5).map((item,index)=>row(index+1,item.profit,{pnl:item.profit})));
  assert.equal(state.activeLevel,31);
});
test('available capital does not complete the final level without its trade-earned pass',()=>{
  const initial={...emptyChallenge(),automation:{rewardRatio:1.5}};
  const baseline=resetAutomation(initial,[],'risk',1,now,10,20);
  const plan=buildChallengePlan(20,'risk',10,1.5);
  // The first eight targets are earned exactly. The Level 9 trade exceeds
  // its own target and takes actual capital past the Level 10 end balance.
  // It still advances just one rung; the final level remains a trade-earned
  // requirement rather than an available-capital auto-completion.
  const profits=[...plan.slice(0,8).map(item=>item.profit),plan[8].profit+plan[9].profit];
  const trades=profits.map((profit,index)=>row(index+1,profit,{pnl:profit}));
  const state=replayChallenge(baseline,{...account,balance:20,trades});
  assert.equal(state.liveBalance,plan.at(-1).end);
  assert.equal(state.statuses[10],'In progress');
  assert.equal(state.activeLevel,10);
});
test('the final level completes only after every target is earned through trading and real equity reaches the final target',()=>{
  const initial={...emptyChallenge(),automation:{rewardRatio:1.5}};
  const baseline=resetAutomation(initial,[],'risk',1,now,10,20);
  const plan=buildChallengePlan(20,'risk',10,1.5);
  const state=replayChallenge(baseline,{...account,balance:20,trades:plan.map((item,index)=>row(index+1,item.profit,{pnl:item.profit}))});
  assert.equal(state.statuses[10],'Pass');
  assert.equal(state.activeLevel,11);
});
test('the final level remains active until real equity reaches the final target',()=>{
  const initial={...emptyChallenge(),automation:{rewardRatio:1.5}};
  const plan=buildChallengePlan(20,'risk',10,1.5);
  const baseline=resetAutomation(initial,[],'risk',10,now,10,plan[9].start);
  // A gross target is insufficient when costs leave net profit and equity
  // below the required targets.
  const state=replayChallenge(baseline,{...account,balance:plan[9].start,trades:[
    row(1,plan[9].profit,{pnl:0})
  ]});
  assert.ok(state.liveBalance < plan.at(-1).end);
  assert.equal(state.activeLevel,10);
  assert.equal(state.statuses[10],'In progress');
});
test('an earned final pass remains complete when earlier losses exist',()=>{
  const initial={...emptyChallenge(),automation:{rewardRatio:1.5}};
  const baseline=resetAutomation(initial,[],'risk',10,now,10,1000);
  const plan=buildChallengePlan(1000,'risk',10,1.5);
  const state=replayChallenge(baseline,{...account,balance:1000,trades:[
    row(1,0,{pnl:-1}),
    row(2,plan[9].profit,{pnl:plan[9].profit})
  ]});
  assert.equal(state.statuses[10],'Pass');
  assert.equal(state.activeLevel,11);
});
test('a deposit cannot pass or complete the final level',()=>{
  const initial={...emptyChallenge(),automation:{rewardRatio:1.5}};
  const baseline=resetAutomation(initial,[],'risk',1,now,10,20);
  const plan=buildChallengePlan(20,'risk',10,1.5);
  const trades=plan.slice(0,9).map((item,index)=>row(index+1,item.profit,{pnl:item.profit}));
  const state=replayChallenge(baseline,{...account,balance:20,trades,financeMovements:[{
    type:'deposit',amount:plan[9].profit,createdAt:new Date(2026,8,14,12).toISOString()
  }]});
  assert.equal(state.liveBalance,plan.at(-1).end);
  assert.equal(state.statuses[10],'In progress');
  assert.equal(state.activeLevel,10);
});
test('a deposit beyond the halfway cap does not alter challenge progression',()=>{
  const initial={...emptyChallenge(),automation:{rewardRatio:1.5}};
  const baseline=resetAutomation(initial,[],'risk',1,now,10,20);
  const plan=buildChallengePlan(20,'risk',10,1.5);
  const state=replayChallenge(baseline,{...account,balance:20,financeMovements:[{
    type:'deposit',amount:plan.at(-1).end-20,createdAt:new Date(2026,8,14,12).toISOString()
  }]});
  assert.equal(state.liveBalance,plan.at(-1).end);
  assert.equal(state.activeLevel,1);
  assert.equal(Object.values(state.statuses).filter(status=>status==='Jumped').length,0);
});
test('chronological replay is stable regardless of input order',()=>{
  const trades=[row(1,-.1),row(2,.1),row(3,-.1)];
  assert.deepEqual(replay(start('streak',4),trades),replay(start('streak',4),[...trades].reverse()));
});
test('reset excludes all existing trades, including those without close timing',()=>{
  const old=row(1,100,{pnl:0,closeDate:'',closeTime:''});
  const base=start('risk',1,[old]);
  assert.deepEqual(base.automation.excludedIds,[1]);
  assert.equal(replay(base,[old,row(2,6.75,{closeDate:'',closeTime:''})]).activeLevel,2);
  assert.equal(replay(base,[old]).counted,0);
});
test('entry dates in the past do not exclude newly logged trades',()=>{
  assert.equal(replay(start('risk'),[row(1,6.75,{date:'2020-01-01',time:'00:00',closeDate:''})]).activeLevel,2);
});
test('a trade imported after automation starts is explicitly included in challenge replay',()=>{
  const imported=row(99,-1,{id:'imported',createdAt:new Date(2026,8,14,9,0).toISOString()});
  const base={...start('streak',2),automation:{...start('streak',2).automation,includedIds:['imported']}};
  const state=replay(base,[imported],{balance:40});
  assert.equal(state.counted,1);
  assert.equal(state.lossStreak,1);
});
test('running trades never count toward automated challenge progress',()=>{
  const running=row(99,0,{context:'[aaicorefx-running-trade]'});
  const state=replay(start('risk'),[running]);
  assert.equal(state.counted,0);
  assert.equal(state.levelPnl,0);
  assert.equal(state.activeLevel,1);
});

test('linked plan edits preserve a prior pass and apply at the next close even for a running trade',()=>{
  const baseline=resetAutomation({...emptyChallenge(),automation:{rewardRatio:3.1}},[],'streak',1,now,30,20);
  const originalPlan=buildChallengePlan(20,'streak',30,3.1);
  const initial=row(1,originalPlan[0].profit);
  const running=row(2,0,{status:'open'});
  const before={...account,balance:20,trades:[initial,running]};
  const state=replayChallenge(baseline,before);
  assert.equal(state.activeLevel,2);
  const next=reviseChallengePlan(baseline,before,{rewardRatio:2.8,levelCount:20});
  assert.equal(next.automation.startedAt,baseline.automation.startedAt);
  const saved=replayChallenge(JSON.parse(JSON.stringify(next)),before);
  assert.equal(saved.activeLevel,2);
  assert.equal(saved.statuses[1],'Pass');
  assert.equal(saved.counted,1);
  assert.equal(saved.stepBacks,state.stepBacks);
  assert.equal(saved.currentProfitTarget,buildChallengePlan(20,'streak',20,2.8)[1].profit);
  const closed={...running,status:'closed',pnl:saved.currentProfitTarget};
  assert.equal(replayChallenge(next,{...before,trades:[initial,closed]}).activeLevel,3);
});

test('plan edits never pass a level from spare cash and cannot shorten beyond reached progress',()=>{
  const plan=buildChallengePlan(20,'streak',30,3.1);
  const balance=plan[10].start;
  const baseline=resetAutomation({...emptyChallenge(),automation:{rewardRatio:3.1}},[],'streak',11,now,30,balance);
  const before={...account,balance,trades:[row(1,2,{status:'open'})]};
  assert.throws(()=>reviseChallengePlan(baseline,before,{rewardRatio:2.8,levelCount:10}),/at least 11/);
  const revised=reviseChallengePlan(baseline,before,{rewardRatio:2.8,levelCount:15});
  assert.equal(replayChallenge(revised,before).activeLevel,replayChallenge(baseline,before).activeLevel);
});

test('the completed plan stores its final target, actual balance and full counted trade total',()=>{
  const base={...emptyChallenge(),activeLevel:10,statuses:{1:'Pass'},automation:{rewardRatio:3.1}};
  const plan=buildChallengePlan(20,'streak',20,3.1);
  const baseline=resetAutomation(base,[],'streak',10,now,20,plan[9].start);
  const previous=row(1,0);
  const scope={...account,balance:plan[9].start,trades:[previous]};
  const revised=reviseChallengePlan(baseline,scope,{rewardRatio:2.8,levelCount:10});
  assert.equal(replayChallenge(revised,scope).completion,undefined);
  const next=buildChallengePlan(20,'streak',10,2.8)[9];
  const final=row(2,next.profit+1);
  const completed=replayChallenge(revised,{...scope,trades:[previous,final]});
  assert.equal(completed.activeLevel,11);
  assert.deepEqual(completed.completion,{rewardRatio:2.8,totalLevels:10,finalProfitTarget:next.profit,
    finalTarget:next.end,completionBalance:Math.round((scope.balance+final.pnl)*100)/100,
    trades:2,completedAt:Date.parse('2026-09-14T11:02')});
});

test('after a step-back, the lower level uses the latest reward instead of its historical reward',()=>{
  const baseline=resetAutomation({...emptyChallenge(),automation:{rewardRatio:3.1}},[],'streak',1,now,30,20);
  const first=row(1,buildChallengePlan(20,'streak',30,3.1)[0].profit);
  const before={...account,balance:20,trades:[first]};
  const updated=reviseChallengePlan(baseline,before,{rewardRatio:2.8,levelCount:30});
  const state=replayChallenge(updated,{...before,trades:[first,row(2,-0.01),row(3,-0.01)]});
  assert.equal(state.activeLevel,1);
  assert.equal(state.stepBacks,1);
  assert.equal(state.currentProfitTarget,buildChallengePlan(20,'streak',30,2.8)[0].profit);
});

test('raising a reward keeps a smaller previous pass and repeated edits keep each scoring window',()=>{
  const baseline=resetAutomation({...emptyChallenge(),automation:{rewardRatio:2.8}},[],'streak',1,now,30,20);
  const first=row(1,buildChallengePlan(20,'streak',30,2.8)[0].profit);
  const scope={...account,balance:20,trades:[first]};
  const increased=reviseChallengePlan(baseline,scope,{rewardRatio:3.1,levelCount:20});
  assert.equal(increased.automation.rewardRatio,2.8);
  assert.equal(replayChallenge(increased,scope).statuses[1],'Pass');
  const second=row(2,buildChallengePlan(20,'streak',20,3.1)[1].profit + 2);
  const next={...scope,trades:[first,second]};
  const revised=reviseChallengePlan(increased,next,{rewardRatio:2.9,levelCount:15});
  const replayed=replayChallenge(JSON.parse(JSON.stringify(revised)),next);
  assert.equal(replayed.activeLevel,3);
  assert.equal(replayed.statuses[2],'Pass');
  assert.equal(replayed.counted,2);
  assert.equal(replayed.automation.rewardRatio,2.9);
  assert.equal(replayed.automation.levelCount,15);
});
