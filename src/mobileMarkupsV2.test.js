import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');

test('Mobile Markups V2 uses existing lifecycle, link, image and navigation primitives', () => {
  const source = read('./MobileMarkupsV2.jsx');
  assert.match(source, /import \{markupStatus\} from '\.\/markupLifecycle\.js'/);
  assert.match(source, /import \{loadJournalImage\} from '\.\/journalCloudCache\.js'/);
  assert.match(source, /premarketMarkupId/);
  for (const slot of ['preHTF', 'preH4', 'preM15', 'postH4', 'postM15']) assert.ok(source.includes(slot));
  assert.match(source, /usePageState\('markups-mobile-v2'/);
  assert.match(source, /onViewImage/);
  assert.match(source, /ConfirmDeleteButton/);
});

test('Mobile Markups V2 groups records by month and keeps search, status and date ordering local to the active account data', () => {
  const source = read('./MobileMarkupsV2.jsx');
  assert.match(source, /monthLabel\(markup\.date\)/);
  assert.match(source, /markup\.instrument, markup\.market, markup\.bias, status, markup\.date/);
  assert.match(source, /filter === 'Linked' \? linked\.length > 0 : status === filter/);
  assert.match(source, /return descending \? -comparison : comparison/);
  assert.doesNotMatch(source, /balanceId/);
});

test('TradingJournal mounts exactly one Markups surface per breakpoint and preserves the desktop redesign', () => {
  const source = (read('./TradingJournal.jsx')+'\n'+read('./DesktopPages.jsx'));
  assert.match(source, /phoneCalendar \? <MobileMarkupsV2/);
  assert.match(source, /: <MarkupsRedesign markups=\{markups\.filter/);
  assert.match(source, /markups\.filter\(\(markup\)=>markup\.accountId===account\.id\)/);
  assert.match(source, /premarketMarkupId: markup\.id/);
});

test('Mobile Markups V2 styling is scoped, token-based, touch-sized and does not create a second scroll owner', () => {
  const css = read('./mobileMarkupsV2.css');
  assert.match(css, /@media \(max-width:767px\)/);
  assert.match(css, /\.tj-content:has\(\.tj-mk2\)\{padding-inline:0\}/);
  assert.match(css, /\.tj-root \.tj-mk2/);
  assert.match(css, /env\(safe-area-inset-bottom,0px\)/);
  assert.match(css, /color:var\(--on-accent\)/);
  assert.doesNotMatch(css, /--tj-on-accent/);
  assert.match(css, /min-height:46px/);
  assert.doesNotMatch(css, /overflow-y:\s*(?:auto|scroll)/);
  assert.doesNotMatch(css, /#[\da-f]{3,8}\b/i);
});

test('Mobile Markups places New markup in the page under the summary, not as a floating button', () => {
  const source = read('./MobileMarkupsV2.jsx');
  const css = read('./mobileMarkupsV2.css');
  assert.ok(source.indexOf('tj-mk2-new') > source.indexOf('tj-mk2-card3'));
  assert.match(source, /className="tj-mk2-new" disabled=\{readOnly\} onClick=\{onNew\}><Plus/);
  assert.doesNotMatch(source, /tj-mk2-fab/);
  assert.match(css, /\.tj-mk2-new,\.tj-root \.tj-mk2 \.tj-mk2-primary \{[^}]*min-height:50px/);
});

test('Mobile Markups: calm header, All / Executed / Not executed switch, compact rows, one-page details', () => {
  const source = read('./MobileMarkupsV2.jsx');
  const css = read('./mobileMarkupsV2.css');
  assert.match(source, /PhoneHeaderSlot/);
  assert.match(source, /\[\['All', 'All'\], \['Executed', 'Executed'\], \['Not executed', 'Not Executed'\]\]/);
  assert.match(source, /className="tj-mk2-row"/);
  assert.match(source, /Log trade from this trade plan/);
  assert.match(css, /\.tj-root:has\(\.tj-mk2-head\) \.tj-topbar-actions :is\(\.tj-amount-toggle,\.tj-bell-wrap\)\{display:none!important\}/);
  for (const size of css.matchAll(/font-size:([\d.]+)px/g)) assert.ok(Number(size[1]) >= 12);
});
