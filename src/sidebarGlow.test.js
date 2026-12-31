import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');

test('every sidebar page has its own fine-line icon, drawn in an <i> so the rail never hides it', () => {
  const glyphs = read('./sidebarGlyphs.jsx');
  for (const id of ['dashboard','markups','tradelog','reviews','analytics','calendar','psychology','news','case-studies','goals','challenge','finance','backtest','management','settings']) {
    assert.match(glyphs, new RegExp(`(^|\\s|')${id}'?: `, 'm'), id);
  }
  assert.match(glyphs, /<i className="tj-nav-glyph" aria-hidden="true">/);
  assert.match(glyphs, /strokeWidth="1\.5"/);
  const journal = read('./TradingJournal.jsx');
  assert.match(journal, /function SidebarIcon\(\{id\}\) \{ return <SidebarGlyph id=\{id\}\/>; \}/);
  assert.match(journal, /<SidebarIcon id="settings"\/> <span>Settings<\/span>/);
});

test('only the active page gets the glowing accent circle, with no pill behind the row', () => {
  const css = read('./sidebarGlow.css');
  assert.match(css, /\.tj-nav-item\.tj-nav-active:is\(:hover,:focus-visible\) \{background:transparent!important;box-shadow:none!important;/);
  assert.match(css, /\.tj-nav-active \.tj-nav-glyph \{background:var\(--accent\);color:var\(--on-accent\);box-shadow:0 0 0 4px/);
  assert.match(css, /border-radius:50%/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgba?\(/i);
  assert.doesNotMatch(css, /outline/);
});

test('the slide is a clip reveal: the rail width changes once, not every frame', () => {
  const css = read('./sidebarGlow.css');
  const shell = read('./SidebarShell.jsx');
  assert.match(shell, /import '\.\/sidebarGlow\.css';/);
  assert.match(shell, /setSlide\('is-sliding is-opening'\)/);
  assert.match(shell, /setSlide\('is-sliding is-closing'\);\n\s*const timer=setTimeout\(\(\)=>\{setShown\(false\);setSlide\(''\);\},210\);/);
  assert.match(shell, /prefers-reduced-motion: reduce/);
  assert.match(css, /@keyframes tj-glow-reveal \{from \{clip-path:inset\(0 calc\(100% - 78px\) 0 0\);\} to \{clip-path:inset\(0 0 0 0\);\}\}/);
  assert.match(css, /\.is-sliding\.is-closing \{width:236px!important;[^}]*tj-glow-hide \.2s/);
  assert.match(css, /tj-glow-reveal \.22s/);
  assert.match(css, /\.tj-sidebar-shown \{width:236px!important;/);
});

test('the sidebar has no bottom controls: theme sits in the top bar, Log out in the account menu', () => {
  const journal = read('./TradingJournal.jsx');
  assert.doesNotMatch(journal, /className=\{`tj-sb-foot/);
  assert.match(journal, /\{!phoneViewport && <button type="button" className="tj-amount-toggle tj-theme-toggle" onClick=\{handleQuickThemeToggle\}/);
  assert.match(journal, /className="tj-account-logout" onClick=\{\(\) => \{ setShowAccountMenu\(false\); onLogout\(\); \}\}/);
});
