import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {latestYearWith} from './latestYear.js';

test('early in a new year, pages open on the latest year that has trades', () => {
  const trades = [{date: '2026-11-04'}, {date: '2026-12-30'}, {date: '2025-03-01'}];
  assert.equal(latestYearWith(trades, 2027), 2026);
  assert.equal(latestYearWith(trades, '2027'), '2026');
  assert.equal(latestYearWith([...trades, {date: '2027-01-05'}], 2027), 2027);
  assert.equal(latestYearWith([], 2027), 2027);
});

test('Trade Logs, Analytics and Review use it, and an empty Analytics period offers the years with trades', () => {
  const pages = readFileSync(new URL('./DesktopPages.jsx', import.meta.url), 'utf8');
  assert.match(pages, /const setYearFilter = useLatestYear\(yearFilter, setYearFilterRaw, account\.trades, currentYear\);/);
  assert.match(pages, /const setAnalyticsYear = useLatestYear\(analyticsYear, setAnalyticsYearRaw, allTrades, currentCalendarYear\);/);
  assert.match(pages, /const setReviewYear = useLatestYear\(reviewYear, setReviewYearRaw, workspaceTrades, currentYear\);/);
  assert.match(pages, /No trades in \{analyticsPeriodLabel\} yet\./);
});
