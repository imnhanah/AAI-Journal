import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');

test('growth chart lives on the Analytics Discipline & Risk tab, not Psychology', () => {
  const pages = read('./DesktopPages.jsx');
  assert.match(pages, /import GrowthGoalsCard from "\.\/GrowthGoalsCard\.jsx";/);
  assert.match(pages, /\{growth && <div className="an2-g">\{growth\}<\/div>\}/);
  assert.match(pages, /<GrowthGoalsCard workspace=\{workspace \|\| account\} selectedBalanceId=\{selectedBalanceId\} userId=\{userId\} challengeProgress=\{challengeProgress\} year=\{pickerYear\}/);
  assert.doesNotMatch(pages, /<AccountGuardrailsPanel account=\{account\} guardrails=\{liveGuardrails\}/);
  const journal = read('./TradingJournal.jsx');
  assert.match(journal, /<AnalyticsPage account=\{dashboardAccount\} workspace=\{account\} userId=\{user\.id\} challengeProgress=\{challengeProgress\}/);
  const psych = read('./DesktopPsychology.jsx');
  assert.doesNotMatch(psych, /refs\.risk|function GrowthChart/);
});
