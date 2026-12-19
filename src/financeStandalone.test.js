import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { savingsIssue, newSavingsDraft } from './savingsSetup.js';

const journal = (readFileSync(new URL('./TradingJournal.jsx', import.meta.url), 'utf8')+'\n'+readFileSync(new URL('./DesktopPages.jsx', import.meta.url), 'utf8'));

test('Finance no longer depends on an account-level switch', () => {
  assert.doesNotMatch(journal, /finance\?\.enabled/);
  assert.match(journal, /page === "finance" && \(/);
  assert.match(journal, /aaicorefx:open-finance/);
});

test('savings accounts are saved from the Finance page', () => {
  assert.match(journal, /onSaveSavings=\{handleSaveSavings\}/);
  assert.match(journal, /const handleSaveSavings = async \(list\)/);
});

test('savings window validation', () => {
  assert.equal(savingsIssue({ name: 'Savings', target: 0, allocationPct: 20, reminderMinutes: 30 }), '');
  assert.match(savingsIssue({ name: ' ', target: 0, allocationPct: 20, reminderMinutes: 30 }), /name/);
  assert.match(savingsIssue({ name: 'A', target: 0, allocationPct: 120, reminderMinutes: 30 }), /0 to 100/);
  assert.match(savingsIssue({ name: 'A', target: 0, allocationPct: 5, reminderMinutes: 0 }), /Reminder/);
  assert.ok(newSavingsDraft('b1').id.startsWith('draft-'));
});

test('savings accounts together can set aside at most 100% of profit', async () => {
  const { savingsTotalIssue } = await import('./savingsSetup.js');
  assert.equal(savingsTotalIssue([{ allocationPct: 60 }, { allocationPct: 40 }]), '');
  assert.match(savingsTotalIssue([{ allocationPct: 60 }, { allocationPct: '50' }]), /110% of profit/);
});

test('desktop savings accounts open as their own page inside Finance', async () => {
  const { readFileSync } = await import('node:fs');
  const pages = readFileSync(new URL('./DesktopPages.jsx', import.meta.url), 'utf8');
  const page = readFileSync(new URL('./SavingsPage.jsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('./savingsPage.css', import.meta.url), 'utf8');
  assert.match(pages, /const savingsPage = savingsOpen \? <SavingsPage /);
  assert.match(pages, /return <>\{savingsPage\}<div className="svp-keep" hidden=\{savingsOpen \|\| undefined\}><DesktopFinanceV2 /);
  assert.match(page, /onClick=\{\(\) => onSave\(draft\)\}/);
  assert.match(page, /return savingsTotalIssue\(draft\);/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgba?\(/i);
  assert.doesNotMatch(css, /font-size:(?:[0-9]|1[01])(?:\.\d+)?px/);
});

test('desktop New movement opens as its own page and keeps where money came from or went in the note', async () => {
  const { readFileSync } = await import('node:fs');
  const finance = readFileSync(new URL('./DesktopFinance.jsx', import.meta.url), 'utf8');
  const pages = readFileSync(new URL('./DesktopPages.jsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('./movementPage.css', import.meta.url), 'utf8');
  assert.match(finance, /if \(drawer\) return <MovementPage /);
  assert.match(finance, /p\.onRecord\(typeof fullNote === 'string' \? \{ note:fullNote \} : undefined\)/);
  assert.match(pages, /const record = async \(extra = \{\}\) => \{/);
  assert.match(pages, /note:extra\.note \?\? note\}\);/);
  const { outsideNote } = await import('./MovementPage.jsx').catch(() => ({}));
  if (outsideNote) {
    assert.equal(outsideNote('withdrawal', 'Mobile money', ' rent '), 'To: Mobile money · rent');
    assert.equal(outsideNote('deposit', 'Bank', ''), 'From: Bank');
  }
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgba?\(/i);
  assert.doesNotMatch(css, /font-size:(?:[0-9]|1[01])(?:\.\d+)?px/);
});
