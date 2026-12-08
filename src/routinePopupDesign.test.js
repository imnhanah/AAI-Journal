import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('./DailyRoutine.jsx',import.meta.url),'utf8');
const css=readFileSync(new URL('./dailyRoutine.css',import.meta.url),'utf8');
test('routine popup uses settings-scale two columns and live detail cards without celebration',()=>{
  assert.match(css,/width:min\(920px,calc\(100vw - 48px\)\);max-height:97vh/);
  assert.match(css,/\.tj-routine-columns \{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(source,/tj-routine-account-detail/);
  assert.match(source,/tj-routine-news-detail/);
  assert.match(source,/ROUTINE_ICONS/);
  assert.doesNotMatch(css,/confetti|celebration/);
  assert.match(source,/phone&&done&&<div className="tj-routine-phone-confetti"/);
});
test('routine redesign keeps save, dismissal and UTC day semantics',()=>{
  assert.match(source,/await onSave\(checked\)/);
  assert.match(source,/REQUIRE_ALL&&!done/);
  assert.match(source,/timeZone:'UTC'/);
  assert.match(source,/activeRoutineItems\(routine\)/);
});
const week=readFileSync(new URL('./WeeklyChallengePanel.jsx',import.meta.url),'utf8');
const weekCss=readFileSync(new URL('./weeklyChallenge.css',import.meta.url),'utf8');
test('desktop routine is a side panel, not a modal popup',()=>{
  assert.match(source,/<SetupPanel label="Daily routine" panelKey="routine" defaultWidth=\{hasWeek\?760:480\} busy=\{busy\} onClose=\{onClose\}>/);
  assert.match(source,/tj-routine-popup tj-routine-panel/);
  assert.match(source,/onClick=\{close\}/);
  assert.doesNotMatch(source,/tj-routine-overlay|aria-modal|node\.inert/);
  assert.doesNotMatch(css,/tj-routine-overlay/);
  assert.match(css,/\.tj-routine-popup\.tj-routine-panel \{[^}]*height:100%/);
  assert.ok(source.indexOf('<WeeklyChallengePanel')<source.indexOf('ref={bindList}'),'last week sits above the checklist');
});
test('your week always tells last week, with fixed green and red and the theme colour for holding',()=>{
  assert.doesNotMatch(week,/firstOfWeek/);
  assert.match(week,/Last week you moved up/);
  assert.match(week,/Last week you stepped back/);
  assert.match(week,/Last week you held your levels/);
  assert.match(weekCss,/--wk-up:var\(--progress-up\);--wk-down:var\(--progress-down\)/);
  assert.match(weekCss,/\.tj-wk-card\{--tone:var\(--wk-accent\)/);
  assert.match(weekCss,/\.tj-wk-card\.is-up\{--tone:var\(--wk-up\)/);
  assert.match(weekCss,/\.tj-wk-card\.is-down\{--tone:var\(--wk-down\)/);
  assert.match(weekCss,/\.tj-wk-new\.is-up\{--tone:var\(--wk-up\)/);
  assert.match(readFileSync(new URL('./themeTokens.css',import.meta.url),'utf8'),/--progress-up: #22c55e;\s+--progress-down: #ef4444;/);
  assert.match(weekCss,/\.tj-wk-new\.is-down\{--tone:var\(--wk-down\)/);
});
test('routine panel finds its checklist after the panel mounts instead of crashing on a missing node',()=>{
  assert.match(source,/const list=listEl;\s+if\(!list\)return undefined;/);
  assert.match(source,/const bindList=useCallback\(el=>\{checklist.current=el;setListEl\(el\);\},\[\]\)/);
});
test('panel keeps the old two columns when wide, stacks when narrow, and cards and card footers read right',()=>{
  assert.match(css,/@container sp-panel \(min-width:640px\) \{[^@]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css,/\.tj-routine-panel \.tj-routine-body \.tj-routine-row \{border:1px solid color-mix\(in srgb,var\(--tj-text\) 13%/);
  assert.match(css,/\.tj-routine-panel \.tj-wk-card footer \{display:flex;justify-content:space-between/);
  assert.match(week,/<ArrowUp size=\{12\}/);
  assert.match(week,/<ArrowDown size=\{12\}/);
  assert.match(weekCss,/\.tj-wk-change\{flex:none;display:inline-flex/);
});
test('panel checklist cards stretch to the column instead of shrinking to their text',()=>{
  assert.match(css,/\.tj-routine-panel \.tj-routine-body \.tj-routine-columns \{align-items:stretch;\}/);
});
test('week card puts Now below the line with a tick and keeps start and last week above',()=>{
  assert.match(week,/className="tj-wk-tick"/);
  assert.match(week,/const shift = at =>/);
  assert.match(weekCss,/\.tj-wk-tag\.is-now\{top:35px/);
  assert.match(weekCss,/\.tj-wk-tick\{top:31px/);
  assert.match(weekCss,/\.tj-wk-track\{position:relative;height:58px/);
});
test('each week card shows the active level risk and target', () => {
  assert.match(week,/Level \{row\.now\} risk/);
  assert.match(week,/Level \{row\.now\} target/);
  assert.match(week,/row\.risk != null && row\.target != null/);
  assert.match(weekCss,/\.tj-wk-risk\{display:grid;grid-template-columns:repeat\(2/);
  assert.match((readFileSync(new URL('./TradingJournal.jsx',import.meta.url),'utf8')+'\n'+readFileSync(new URL('./DesktopPages.jsx', import.meta.url), 'utf8')),/money: value => fmtMoney\(value\)\.replace\(\/\^\[\+-\]\/, ''\)/);
});
test('week card colours last week and this week separately, with this week drawn on top', () => {
  assert.match(week,/const was = !moved \? 'was-flat' : row\.lastDelta > 0 \? 'was-up' : 'was-down'/);
  assert.match(week,/width: `\$\{Math\.abs\(startAt - lastAt\)\}%`/);
  assert.match(week,/row\.delta !== 0 && <i className="tj-wk-fill"/);
  assert.match(week,/className="tj-wk-was"/);
  assert.match(week,/className="tj-wk-is"/);
  assert.match(weekCss,/\.tj-wk-card\.was-up\{--tl:var\(--wk-up\)\}/);
  assert.match(weekCss,/\.tj-wk-card\.was-down\{--tl:var\(--wk-down\)\}/);
  assert.match(weekCss,/\.tj-wk-past\{[^}]*var\(--tl\)/);
  assert.match(weekCss,/\.tj-wk-fill\{top:19px;height:6px;[^}]*z-index:1/);
  assert.match(weekCss,/\.tj-wk-was b\{color:var\(--tl\)\}/);
  assert.match(weekCss,/\.tj-wk-is b\{color:var\(--tone\)\}/);
});
