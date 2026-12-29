import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mt5EaRules, mt5EaRulesKey} from './mt5EaRules.js';

const now = new Date(2026, 11, 24, 12, 0, 0);
const base = {balance:10000, trades:[], financeMovements:[], dailyLossLimitPct:3, monthlyLossLimitPct:6, riskSettings:{defaultRiskPct:1}};

test('normal account: guards and usual risk, no challenge', () => {
  const rules = mt5EaRules({scope:base, now});
  assert.equal(rules.challenge, false);
  assert.equal(rules.lock, '');
  assert.equal(rules.risk_pct, 1);
  assert.equal(rules.day_cap, 300);
  assert.equal(rules.month_cap, 600);
});

test('daily loss limit reached locks the panel', () => {
  const scope = {...base, trades:[{id:'a', date:'2026-12-24', time:'09:00', pnl:-320, status:'closed'}]};
  const rules = mt5EaRules({scope, now});
  assert.equal(rules.lock, 'Daily loss limit reached');
  assert.equal(rules.day_pnl, -320);
});

test('challenge: level risk and target come from the live challenge state', () => {
  const scope = {...base, challengeEnabled:true, challengeReward:2};
  const resolved = {activeLevel:2, currentProfitTarget:41.6, liveBalance:10412, currentBalanceTarget:10620, failed:false, automation:{rewardRatio:2, levelCount:30}};
  const rules = mt5EaRules({scope, resolved, now});
  assert.equal(rules.challenge, true);
  assert.equal(rules.level, 2);
  assert.equal(rules.levels, 30);
  assert.equal(rules.reward_r, 2);
  assert.equal(rules.risk_usd, 20.8);
  assert.equal(rules.next_at, 10620);
  assert.equal(rules.mode, 'risk');
  assert.equal(rules.one_trade, true);
});

test('finished or failed challenges', () => {
  const scope = {...base, challengeEnabled:true};
  const done = mt5EaRules({scope, resolved:{activeLevel:31, currentProfitTarget:null, automation:{rewardRatio:2, levelCount:30}}, now});
  assert.equal(done.challenge, false);
  const failed = mt5EaRules({scope, resolved:{activeLevel:3, currentProfitTarget:50, failed:true, automation:{rewardRatio:2, levelCount:30}}, now});
  assert.equal(failed.lock, 'Challenge failed');
});

test('rules stay flat and small for the EA', () => {
  const rules = mt5EaRules({scope:{...base, challengeEnabled:true}, resolved:{activeLevel:2, currentProfitTarget:41.6, automation:{rewardRatio:2, levelCount:30}}, now});
  for (const value of Object.values(rules)) assert.ok(['number','string','boolean'].includes(typeof value));
  assert.ok(mt5EaRulesKey(rules).length < 600);
});

test('edge function returns rules and the SQL keeps them owner-only', () => {
  const fn = readFileSync(new URL('../supabase/functions/mt5-sync/index.ts', import.meta.url), 'utf8');
  assert.match(fn, /rules: rulesFor\(link\)/);
  assert.match(fn, /withRules\.error \?/); // still works before the column exists
  const sql = readFileSync(new URL('../supabase/mt5_sync_rules.sql', import.meta.url), 'utf8');
  assert.match(sql, /user_id = auth\.uid\(\)/);
  assert.match(sql, /revoke all on function public\.mt5_sync_set_rules\(uuid, jsonb\) from public, anon/);
});

test('EA 1.12: challenge target window, lot rounds down, missed closes are sent', () => {
  const ea = readFileSync(new URL('../public/downloads/AAI_Sync.mq5', import.meta.url), 'utf8');
  assert.match(ea, /c_rMin=R_reward; c_rMax=R_reward\+0\.5;/);
  assert.match(ea, /MathFloor\(c_target\/perLot\/step/);
  assert.match(ea, /void TrackOpen\(\)/);
  assert.match(ea, /GlobalVariableDel\(OpenName\(pos\)\)/);
  assert.match(ea, /if\(R_has && R_lock!=""\)/);
  assert.match(ea, /PanelStartSide = LeftSide/);   // 1.13: starts on the left; folded it sits at the bottom
  // lines only while the panel is open; redraws only touch what changed (no flicker)
  assert.match(ea, /bool show=!g_folded;/);
  assert.match(ea, /if\(g_dirty\) ChartRedraw\(\);/);
  // keys remembered per MT5 account; a key from another account is never used (trades can't go to the wrong journal account)
  assert.match(ea, /if\(owner!="" && owner!=login\)\{/);
  assert.match(ea, /ChooseKey\(\);\n   ArrayResize\(g_pending,0\);/);
  assert.doesNotMatch(ea, /Esc\(SyncKey\)/);
  // one chart syncs per account; the others read the shared rules
  assert.match(ea, /bool ClaimLead\(\)/);
  assert.match(ea, /if\(!Syncing\(\) \|\| !g_lead\) return;/);
  assert.match(ea, /GlobalVariableSetOnCondition\(LeadName\(\),g_me,cur\)/);
  // one trade at a time in Challenge (open trades and waiting orders)
  assert.match(ea, /One trade at a time in the challenge/);
  // Normal is locked while a challenge is running
  assert.match(ea, /void   FollowChallenge\(\)\{ if\(R_ch\)\{ if\(g_mode!=1\)/);
  assert.match(ea, /Seg\("m",x,y,w,"Normal","Challenge",ch\?1:0,!R_ch,R_ch\);/);
  // Calculator / Trade: starts on Calculator, two clicks to turn Trade on, and no order is sent in Calculator
  assert.match(ea, /void Place\(\)\{\n   if\(!TradeOn\(\)\) return;/);
  assert.match(ea, /if\(!TradeOn\(\)\)\{ g_confirm=""; Draw\(\); return; \}/);
  assert.match(ea, /if\(g_place==1 && TimeCurrent\(\)-g_armAt<=5\)\{ g_place=2;/);
  assert.match(ea, /GlobalVariableGet\(TradeKey\(\)\)==1 \? 2 : 0/);
});

test('Live sync card shows the panel rules, and reading them needs only the read grant', () => {
  const card = readFileSync(new URL('./MT5LiveSync.jsx', import.meta.url), 'utf8');
  assert.match(card, /<PanelRules rules=\{link\.ea_rules\} at=\{link\.ea_rules_at\}/);
  assert.match(card, /Risk per trade is \{share\.toFixed\(1\)\}% of the balance/);
  const db = readFileSync(new URL('./db.js', import.meta.url), 'utf8');
  assert.match(db, /\+',ea_rules,ea_rules_at'\);if\(error&&\['42703','PGRST204','42501'\]/);
  const sql = readFileSync(new URL('../supabase/mt5_sync_rules_read.sql', import.meta.url), 'utf8');
  assert.match(sql, /grant select \(ea_rules, ea_rules_at\) on public\.mt5_sync_links to authenticated/);
});
