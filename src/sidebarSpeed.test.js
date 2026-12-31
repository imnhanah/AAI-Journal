import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getChartAnimation, pauseChartMotion} from './chartMotion.js';

test('charts skip their motion while the sidebar opens or closes, then animate again', async () => {
  assert.equal(getChartAnimation('line', false).isAnimationActive, true);
  pauseChartMotion(40);
  assert.equal(getChartAnimation('line', false).isAnimationActive, false);
  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(getChartAnimation('bar', false).isAnimationActive, true);
});

test('the sidebar toggle pauses chart motion, AAI measures at most once a frame, and the slide is short', () => {
  const journal = readFileSync(new URL('./TradingJournal.jsx', import.meta.url), 'utf8');
  const aai = readFileSync(new URL('./aai/AAIAssistant.jsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('./sidebarRedesign.css', import.meta.url), 'utf8');
  assert.match(journal, /const updateSidebarOpen = useCallback\(\(next\) => \{\n\s*pauseChartMotion\(1500\);/);
  assert.match(aai, /const place = \(\) => \{ if \(!sliding && !frame\) frame = window\.requestAnimationFrame\(measure\); \};/);
  assert.match(aai, /if \(key !== last\) \{ last = key; setDockAt\(next\); \}/);
  assert.doesNotMatch(aai, /new MutationObserver\(place\)/);
  const glow = readFileSync(new URL('./sidebarGlow.css', import.meta.url), 'utf8');
  assert.ok(css.length > 0);
  assert.match(glow, /\.tj-sidebar-v2 \{\n\s*background:[^\n]+\n\s*transition:none!important;/);
  assert.match(journal, /dockTarget=\{null\}/);
  assert.doesNotMatch(journal, /className="aai-dock-slot"/);
  assert.match(aai, /if \(saved && !saved\.docked && Number\.isFinite\(saved\.x\) && Number\.isFinite\(saved\.y\)\) return saved;/);
});
