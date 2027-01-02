import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mt5EaRules } from './mt5EaRules.js';

const ea = readFileSync(new URL('../public/downloads/AAI_Sync.mq5', import.meta.url), 'utf8');

test('EA 1.14 names the challenge mode and its step-back rule in the challenge box', () => {
  assert.match(ea, /#property version   "1\.14"/);
  assert.match(ea, /R_mode=JStr\(r,"mode"\);/);
  for (const [mode, name] of [['risk', 'LOSS LIMIT'], ['streak', 'LOSS STREAK'], ['adaptive', 'ADAPTIVE RISK']]) {
    assert.match(ea, new RegExp(`if\\(mode=="${mode}"\\) return "${name}";`));
  }
  assert.match(ea, /return "";\s+\/\/ an older journal sends no mode: the box stays as before/);
  assert.match(ea, /"chB","ch0","ch1","ch2","ch3","ch4"/, 'folding hides the new lines too');
  assert.doesNotMatch(ea, /Mode [123]/);
});

test('the journal already sends the mode the EA reads, as a short flat string', () => {
  const rules = mt5EaRules({
    scope: { challengeEnabled: true, challengeMode: 'streak', challengeLevelCount: 30, challengeReward: 2.8, riskSettings: {} },
    resolved: { activeLevel: 3, currentProfitTarget: 10, currentRisk: 3, automation: { mode: 'streak', levelCount: 30, rewardRatio: 2.8 } },
  });
  assert.equal(rules.mode, 'streak');
});
