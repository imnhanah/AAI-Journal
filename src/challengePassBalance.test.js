import test from 'node:test';
import assert from 'node:assert/strict';
import {reviseChallengePlan,replayChallenge,resetAutomation,challengeTradePasses} from './challengeAutomation.js';
import {emptyChallenge,buildChallengePlan} from './challengeModel.js';
import {scopeChallengeAccount} from './challengeLifecycle.js';
const at='2026-11-01T10:00:00Z';
const trade=(id,grossPnl,pnl=grossPnl,extra={})=>({id,accountId:'account',grossPnl,pnl,commission:Math.max(0,grossPnl-pnl),swap:0,status:'closed',createdAt:`2026-11-01T11:${String(id).padStart(2,'0')}:00Z`,...extra});
function fixture(mode){const starting=mode==='adaptive'?100:20;const reward=mode==='adaptive'?3:3.1;const baseline=resetAutomation({...emptyChallenge(),automation:{rewardRatio:reward,adaptiveRiskPct:10,adaptiveDrawdownPct:50,adaptiveStepBack:'two'}},[],mode,1,new Date(at),10,starting);const account={id:'account',challengeEnabled:true,balance:starting,challengeReward:reward,trades:[]};return{mode,starting,reward,baseline,account,plan:buildChallengePlan(starting,mode,10,reward,baseline.automation)};}
const run=(f,trades)=>replayChallenge(f.baseline,{...f.account,trades});
for(const mode of ['risk','streak','adaptive']){
 test(`${mode}: a target-sized gross winner one cent short after fees does not pass`,()=>{const f=fixture(mode),target=f.plan[0].profit;const s=run(f,[trade(1,target,target-.01)]);assert.equal(s.activeLevel,1);assert.notEqual(s.statuses[1],'Pass');assert.equal(s.liveBalance,Math.round((f.plan[0].end-.01)*100)/100);});
 test(`${mode}: a later smaller win cannot unlock an earlier unqualified attempt`,()=>{const f=fixture(mode),target=f.plan[0].profit;const s=run(f,[trade(1,target,target-.01),trade(2,.01)]);assert.equal(s.liveBalance,f.plan[0].end);assert.equal(s.activeLevel,1);assert.notEqual(s.statuses[1],'Pass');});
 test(`${mode}: accumulated small winners can fund the next rung but never pass`,()=>{const f=fixture(mode),cents=Math.round(f.plan[0].profit*100),a=Math.floor(cents/2)/100,b=(cents-Math.floor(cents/2))/100;const s=run(f,[trade(1,a),trade(2,b)]);assert.equal(s.liveBalance,f.plan[0].end);assert.equal(s.activeLevel,1);assert.notEqual(s.statuses[1],'Pass');});
 test(`${mode}: exactly the profit and balance thresholds on one close pass once`,()=>{const f=fixture(mode),s=run(f,[trade(1,f.plan[0].profit)]);assert.equal(s.activeLevel,2);assert.equal(s.statuses[1],'Pass');assert.equal(s.liveBalance,f.plan[0].end);});
 test(`${mode}: the next qualifying trade must independently satisfy both requirements`,()=>{const f=fixture(mode),target=f.plan[0].profit,first=[trade(1,target,target-.01),trade(2,.01)];const needed=f.plan[0].profit;const s=run(f,[...first,trade(3,needed)]);assert.equal(s.activeLevel,2);assert.equal(s.statuses[1],'Pass');});
 test(`${mode}: editing net costs and deleting a trade recomputes actual progress without changing source records`,()=>{const f=fixture(mode),winner=trade(1,f.plan[0].profit),records=[winner],raw=JSON.stringify(records);assert.equal(run(f,records).activeLevel,2);assert.equal(run(f,[{...winner,pnl:winner.pnl-.01,commission:.01}]).activeLevel,1);assert.equal(run(f,[]).activeLevel,1);assert.equal(JSON.stringify(records),raw);});
}
test('the reported 611.20 / 629.15 checkpoint displays Level 10, in both fixed modes',()=>{for(const mode of ['risk','streak']){const baseline=resetAutomation({...emptyChallenge(),automation:{rewardRatio:3.1}},[],mode,11,new Date(at),30,611.2);const original=JSON.stringify(baseline);const state=replayChallenge(baseline,{id:'account',balance:611.2,challengeEnabled:true,challengeReward:3.1,trades:[]});assert.equal(state.activeLevel,10);assert.equal(state.statuses[10],'In progress');assert.notEqual(state.statuses[10],'Pass');assert.equal(state.currentBalanceTarget,629.15);assert.equal(state.currentProfitTarget,148.8);assert.equal(JSON.stringify(baseline),original);}});
test('Adaptive keeps the earned level and its ending target after the first loss',()=>{
  const state=run(fixture('adaptive'),[trade(1,30),trade(2,39),trade(3,-9)]);
  assert.equal(state.liveBalance,160);
  assert.equal(state.activeLevel,3);
  assert.equal(state.statuses[2],'Pass');
  assert.equal(state.statuses[3],'In progress');
  assert.equal(state.lossStreak,1);
  assert.equal(state.currentProfitTarget,50.7);
  assert.equal(state.currentBalanceTarget,219.7);
});

function adaptiveRun(rule,amounts,movements=[]){
  const f=fixture('adaptive');
  const baseline=structuredClone(f.baseline);
  Object.assign(baseline.automation,{adaptiveRiskPct:15,adaptiveStepBack:rule});
  return replayChallenge(baseline,{...f.account,trades:[45,...amounts].map((n,i)=>trade(i+1,n)),financeMovements:movements});
}
test('Adaptive at $145 holds the first loss and steps back exactly once on the second',()=>{
  const first=adaptiveRun('two',[-21.75]);
  assert.deepEqual([first.liveBalance,first.activeLevel,first.lossStreak,first.stepBacks],[123.25,2,1,0]);
  const second=adaptiveRun('two',[-21.75,-21.75]);
  assert.deepEqual([second.liveBalance,second.activeLevel,second.lossStreak,second.stepBacks],[101.5,1,0,1]);
  assert.equal(adaptiveRun('two',[-1,0,0.5,-0.01]).activeLevel,1);
});
test('Adaptive net offsets a win and uses the level starting balance to the cent',()=>{
  const short=adaptiveRun('net',[-10,5,-16.74]);
  assert.deepEqual([short.activeLevel,short.levelPnl,short.stepBacks],[2,-21.74,0]);
  const hit=adaptiveRun('net',[-10,5,-16.75]);
  assert.deepEqual([hit.activeLevel,hit.levelPnl,hit.stepBacks],[1,0,1]);
});
test('Adaptive drawdown overrides pending losses, and one loss moves just one level',()=>{
  assert.equal(adaptiveRun('two',[-95]).failed,true);
  assert.equal(adaptiveRun('two',[-94.99]).failed,false);
  assert.equal(adaptiveRun('one',[65.25,-110]).activeLevel,2);
});
test('Adaptive deposits preserve pending losses while withdrawals still enforce funding',()=>{
  const move=(type,amount)=>[{type,amount,source:'trading',createdAt:'2026-11-01T11:02:30Z'}];
  for(const amount of [1,10,11]){
    const state=adaptiveRun('two',[-10],move('deposit',amount));
    assert.deepEqual([state.activeLevel,state.lossStreak],[2,1]);
    assert.equal(adaptiveRun('two',[-10,-1],move('deposit',amount)).activeLevel,1);
  }
  const out=adaptiveRun('two',[-10],move('withdrawal',1));
  assert.deepEqual([out.activeLevel,out.stepBacks],[1,1]);
});
test('the two-loss rule still works when the first small loss leaves the level funded',()=>{const baseline=resetAutomation({...emptyChallenge(),automation:{rewardRatio:3.1}},[],'streak',1,new Date(at),30,55.99);const account={id:'account',balance:55.99,challengeEnabled:true,challengeReward:3.1};const one=replayChallenge(baseline,{...account,trades:[trade(1,-.01)]});const two=replayChallenge(baseline,{...account,trades:[trade(1,-.01),trade(2,-.01)]});assert.equal(one.activeLevel,3);assert.equal(one.lossStreak,1);assert.equal(two.activeLevel,2);assert.equal(two.lossStreak,0);});
test('the balance-scoped shared replay uses its own net results, not the parent trade total',()=>{const f=fixture('streak');const balance={id:'balance',startingBalance:20,isActive:true,challengeEnabled:true,challengeMode:'streak',challengeReward:3.1};const workspace={balances:[balance],trades:[{...trade(1,1000,1000),balanceResults:[{balanceId:'balance',grossPnl:13.95,commission:.01,swap:0,status:'closed'}]}]};const scoped=scopeChallengeAccount(workspace,balance);const s=replayChallenge(f.baseline,scoped);assert.equal(s.activeLevel,1);assert.equal(s.liveBalance,33.94);});
test('the shared pass gate rejects missing/nonfinite values and uses cent-accurate equality',()=>{assert.equal(challengeTradePasses({netPnl:10,profitTarget:10,netBalance:500,balanceTarget:500}),true);assert.equal(challengeTradePasses({netPnl:10,profitTarget:10,netBalance:499.99,balanceTarget:500}),false);assert.equal(challengeTradePasses({netPnl:9.99,profitTarget:10,netBalance:500,balanceTarget:500}),false);for(const value of [null,undefined,'',NaN,Infinity])assert.equal(challengeTradePasses({netPnl:10,profitTarget:10,netBalance:value,balanceTarget:500}),false);});

test('Adaptive deposits do not buy levels, even before trading or above the halfway cap',()=>{
  const f=fixture('adaptive');
  const deposit={id:'cash',type:'deposit',source:'trading',amount:10000,createdAt:'2026-11-01T12:00:00Z'};
  const runWith=trades=>replayChallenge(f.baseline,{...f.account,trades,financeMovements:[deposit]});
  assert.equal(runWith([]).activeLevel,1);
  const result=runWith([trade(1,30),trade(2,-1)]);
  assert.deepEqual([result.activeLevel,result.levelPnl,result.lossStreak,result.stepBacks],[2,-1,1,0]);
  assert.deepEqual([result.liveBalance,result.currentRisk,result.currentProfitTarget,result.currentBalanceTarget],[10129,13,39,169]);
  assert.deepEqual(result.fundingJumps,{});
  const paused=runWith([trade(1,30),trade(2,-80)]);
  assert.equal(paused.failed,false);
  assert.equal(paused.activeLevel,2);
});
test('Adaptive settings replay old trades once, preserve the earned pass and only switch rules going forward',()=>{
  const f=fixture('adaptive');
  const account={...f.account,trades:[trade(1,30),trade(2,-5),trade(3,0,0,{status:'open'})]};
  const change={rewardRatio:3,levelCount:15,adaptiveRiskPct:20,adaptiveDrawdownPct:40,adaptiveStepBack:'net'};
  const saved=JSON.parse(JSON.stringify(reviseChallengePlan(f.baseline,account,change)));
  const result=replayChallenge(saved,account);
  assert.deepEqual([result.activeLevel,result.levelPnl,result.lossStreak,result.currentRisk,result.currentProfitTarget],[2,-5,0,32,96]);
  assert.equal(result.statuses[1],'Pass');
  assert.equal(result.automation.adaptiveDrawdownPct,40);
  const next=pnl=>replayChallenge(saved,{...account,trades:[...account.trades.slice(0,2),trade(3,pnl)]});
  assert.equal(next(-31.99).activeLevel,2);
  assert.equal(next(-32).activeLevel,1);
  assert.equal(next(-65).failed,true);
  assert.equal(next(-64.99).failed,false);
  const again=reviseChallengePlan(saved,account,{...change,adaptiveStepBack:'one'});
  assert.equal(replayChallenge(again,{...account,trades:[...account.trades,trade(4,-1)]}).activeLevel,1);
  assert.equal(replayChallenge(saved,account).activeLevel,2);
});
test('Adaptive risk-only edit retains a pending loss and rejects a drawdown already reached',()=>{
  const f=fixture('adaptive');
  const account={...f.account,trades:[trade(1,30),trade(2,-40)]};
  const patch={rewardRatio:3,levelCount:10,adaptiveRiskPct:20};
  const state=replayChallenge(reviseChallengePlan(f.baseline,account,patch),account);
  assert.deepEqual([state.activeLevel,state.lossStreak,state.currentRisk],[2,1,32]);
  assert.throws(()=>reviseChallengePlan(f.baseline,account,{...patch,adaptiveDrawdownPct:10}),/pause/);
});

test('AD keeps Level 2 risk at $32 and the 3R target at $96 even with $210 available', () => {
  const f = fixture('adaptive');
  f.baseline.automation.adaptiveRiskPct = 20;
  const trades = [trade(1,60), trade(2,-30), trade(3,80)];
  const current = run(f, trades);
  assert.deepEqual([current.activeLevel, current.liveBalance, current.currentRisk, current.currentProfitTarget, current.currentBalanceTarget],
    [2,210,32,96,256]);
  assert.equal(run(f, [...trades, trade(4,95.99)]).activeLevel, 2);
  assert.equal(run(f, [...trades, trade(4,96)]).activeLevel, 3);
});
