import test from 'node:test';
import assert from 'node:assert/strict';
import {challengeDisplay,rate} from './challengeDisplay.js';
import {challengeTradeStats} from './challengeLifecycle.js';
import {buildChallengePlan} from './challengeModel.js';

const money=n=>'$'+n.toFixed(2);
const pct=n=>n.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})+'%';
test('Adaptive summary and plan share a starting balance while risk and reward use live sizing',()=>{
  const plan=buildChallengePlan(100,'adaptive',15,3,{adaptiveRiskPct:20});
  const row=Object.freeze(plan[1]);
  const values=challengeDisplay(false,100,money),rates=challengeDisplay(true,100,money);
  assert.equal(values.balance(row.start),'$160.00');
  assert.equal(rates.balance(row.start),'+'+pct(60));
  assert.equal(rates.balance(row.end),'+'+pct(156));
  assert.equal(rates.balance(plan.at(-1).end),'+'+pct(115192.7));
  assert.equal(values.risk(row,40.96),'$40.96');
  assert.equal(values.profit(row,122.88),'$122.88');
  assert.equal(rates.risk(row,40.96),pct(20));
  assert.equal(rates.profit(row,122.88),pct(60));
  assert.equal(values.balance(row.end),'$256.00');
});
test('Fixed plans show the level percentages and preserve execution units',()=>{
  for (const mode of ['risk','streak']){
    const row=Object.freeze(buildChallengePlan(20,mode,10)[1]);
    const display=challengeDisplay(true,20,money);
    assert.equal(display.risk(row),pct(row.risk/row.start*100));
    assert.equal(display.profit(row),pct(row.profit/row.start*100));
    assert.equal(display.balance(row.start),'+'+pct((row.start-20)/20*100));
  }
});
test('Closed trades determine outcome rates and trading growth independently of funding',()=>{
  const state={automation:{startedAt:'2026-01-01',excludedIds:[4]}};
  const account={id:'sample',challengeEnabled:true,financeMovements:[{type:'deposit',amount:10000}],
    trades:[60,-32,0,99,50].map((pnl,id)=>({id,pnl,status:id===3?'open':'closed',createdAt:'2026-01-02'}))};
  const stats=challengeTradeStats(state,account);
  assert.deepEqual(stats,{wins:1,losses:1,closed:3,net:28});
  const display=challengeDisplay(true,100,money);
  assert.equal(display.growth(stats.net),'+'+pct(28));
  assert.equal(display.count(stats.wins,stats.closed),pct(100/3));
  assert.equal(display.count(0,0),'—');
  assert.equal(rate(1,0),'—');
  assert.equal(display.growth(-10),pct(-10));
});
