import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const shell = readFileSync(new URL('./MobileShell.jsx', import.meta.url), 'utf8');

test('the Start day action opens or continues the routine from one hero', () => {
  assert.match(shell, /action\(onContinueRoutine\)/);
  assert.match(shell, /status\.unfinished\?'Continue Start day':'Start day'/);
});

test('Markup and Trade Logs lock only until Start day is first saved on a trading day', () => {
  assert.match(shell, /startDayLock=!journalReadOnly&&due&&!status\.started\?'Start your day first':''/);
  assert.match(shell, /quickTile\('markups',ClipboardList,'Trade plan','is-blue',\{lock:startDayLock/);
  assert.match(shell, /quickTile\('journal',NotebookText,'Trade Logs','is-purple',\{lock:startDayLock/);
  assert.match(shell, /lock\?showQuickNote\(\{type:'warning',title:'Action unavailable',message:lock\}\):go\(id\)/);
});

test('the Challenge tile is never locked and invites a start when no challenge runs; the centre button shows the daily workflow', () => {
  assert.doesNotMatch(shell, /lock:challengeEnabled/);
  assert.match(shell, /note:challengeEnabled\?'Build your account':'Start a challenge'/);
  assert.match(shell, /<WorkflowMark /);
});
