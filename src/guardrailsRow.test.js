import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');

test('All accounts shows one guardrails card per account, up to four, on desktop and phone', () => {
  const journal = (read('./TradingJournal.jsx')+'\n'+read('./DesktopPages.jsx'));
  assert.match(journal, /function scopeAccountToBalance\(/);
  assert.match(journal, /\.slice\(0, 4\)/);
  // Desktop Analytics no longer shows the goals-and-guardrails row at the top (Dashboard and Goals keep it).
  assert.doesNotMatch(journal, /<GuardrailsRow cards=\{guardrailCards\}\/>/);
  assert.match(journal, /guardrailCards=\{guardrailCards\}/);
  assert.match(read('./MobileAnalyticsPulse.jsx'), /<GuardrailsRow phone cards=\{guardrailCards\}\/>/);
  assert.match(read('./MobileAnalyticsTabs.jsx'), /<GuardrailsRow phone cards=\{guardrailCards\}\/>/);
});

test('guardrails row opens the full card for the tapped account', () => {
  const row = read('./GuardrailsRow.jsx');
  assert.match(row, /shown = cards\.slice\(0, 4\)/);
  assert.match(row, /PhoneSheet/);
  assert.match(row, /shown\.length === 1/);
  assert.doesNotMatch(read('./guardrailsRow.css'), /#[0-9a-fA-F]{3,8}\b/);
});
