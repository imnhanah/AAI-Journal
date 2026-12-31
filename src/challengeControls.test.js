import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {challengePauses, isChallengePaused, challengePausedSince, loggedDuringPause, linkedChallengeTrades} from './challengeLifecycle.js';

const config = (pauses) => ({startedAt: '2026-11-01T00:00:00Z', mode: 'risk', pauses});

test('pause windows: open, closed and malformed', () => {
  assert.equal(isChallengePaused(config([])), false);
  assert.equal(isChallengePaused(config([{from: '2026-12-01T00:00:00Z', to: null}])), true);
  assert.equal(challengePausedSince(config([{from: '2026-12-01T00:00:00Z', to: null}])), '2026-12-01T00:00:00Z');
  assert.equal(challengePauses(config([{from: 'nope'}, null])).length, 0);
  const closed = config([{from: '2026-12-01T00:00:00Z', to: '2026-12-10T00:00:00Z'}]);
  assert.equal(loggedDuringPause(closed, Date.parse('2026-12-05T00:00:00Z')), true);
  assert.equal(loggedDuringPause(closed, Date.parse('2026-12-10T00:00:00Z')), false);
  assert.equal(loggedDuringPause(closed, Date.parse('2026-11-30T23:59:00Z')), false);
});

test('trades logged during a pause are not linked to the challenge', () => {
  const account = {challengeEnabled: true, trades: [
    {id: 'a', createdAt: '2026-11-20T10:00:00Z'},
    {id: 'b', createdAt: '2026-12-05T10:00:00Z'},
    {id: 'c', createdAt: '2026-12-12T10:00:00Z'},
  ]};
  const state = {automation: config([{from: '2026-12-01T00:00:00Z', to: '2026-12-10T00:00:00Z'}])};
  assert.deepEqual(linkedChallengeTrades(state, account).map((trade) => trade.id), ['a', 'c']);
  assert.deepEqual(linkedChallengeTrades({automation: config([])}, account).map((trade) => trade.id), ['a', 'b', 'c']);
});

test('Pause, Reset and Terminate are wired on desktop and phone, and a paused challenge does not size trades', () => {
  const journal = readFileSync(new URL('./TradingJournal.jsx', import.meta.url), 'utf8');
  const desk = readFileSync(new URL('./ChallengeDeskV3.jsx', import.meta.url), 'utf8');
  const phone = readFileSync(new URL('./ChallengeSetupWindow.jsx', import.meta.url), 'utf8');
  const mobile = readFileSync(new URL('./MobileChallengesV6.jsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('./challengeControls.css', import.meta.url), 'utf8');
  assert.match(journal, /patch\.pauseAction==='pause' \|\| patch\.pauseAction==='resume'/);
  assert.match(journal, /const resetRun = patch\.resetRun === true;/);
  assert.match(journal, /isChallengePaused\(\(multiBalance \? challengeStateFor\?\.\(challengeSource\.id\) : challengeState\)\?\.automation\)/);
  assert.match(journal, /!scoped\.challengeEnabled \|\| isChallengePaused\(challengeStateFor\?\.\(balance\.id\)\?\.automation\)/);
  assert.match(desk, /<ChallengeControls name=\{account\.name\}/);
  assert.match(desk, /<ChallengePausedBanner since=\{pausedSince\}/);
  assert.match(phone, /<ChallengeControls name=/);
  assert.match(mobile, /<ChallengePausedBanner since=\{pausedSince\}/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgba?\(/i);
  assert.doesNotMatch(css, /font-size:\s*(?:[0-9]|1[01])(?:\.\d+)?px/);
});
