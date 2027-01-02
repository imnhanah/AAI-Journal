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

test('phone: the growth card sits on the Analytics Risk tab, Psychology drops it, and the year switch reaches the phone pages', () => {
  assert.match(read('./MobileAnalyticsTabs.jsx'), /\{growth && <div className="tj-at-growth">\{growth\}<\/div>\}/);
  assert.match(read('./MobileAnalyticsPulse.jsx'), /\{yearSwitch && <PhoneHeaderSlot>\{yearSwitch\}<\/PhoneHeaderSlot>\}/);
  assert.doesNotMatch(read('./MobilePsychologyLab.jsx'), /Monthly growth evolution|function GrowthChart/);
  const pages = read('./DesktopPages.jsx');
  assert.match(pages, /<MobileJournalTimeline yearSwitch=\{phoneYearSwitch\}/);
  assert.match(pages, /growth=\{growthCard\}\n\s+yearSwitch=\{<YearSwitch className="tj-phone-year-switch" years=\{analyticsDataYears\}/);
  assert.match(read('./MobileJournalTimeline.jsx'), /<div className="tj-jr-actions">\{yearSwitch\}/);
  const plans = read('./MobileMarkupsV2.jsx');
  assert.match(plans, /<YearSwitch asString className="tj-phone-year-switch" years=\{planYears\} value=\{year\}/);
  assert.match(plans, /String\(markup\.date \|\| ''\)\.startsWith\(String\(year\)\)/);
});
