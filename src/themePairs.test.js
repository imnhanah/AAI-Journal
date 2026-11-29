import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THEME_PAIRS, VISIBLE_THEMES, pairFor, palettesFor } from './themePairs.js';

const tokens = readFileSync(new URL('./themeTokens.css', import.meta.url), 'utf8');
const site = readFileSync(new URL('./siteTheme.js', import.meta.url), 'utf8');
const shell = readFileSync(new URL('./shellAlignment.css', import.meta.url), 'utf8');
const block = id => tokens.match(new RegExp(`\\[data-theme="${id}"\\]\\s*\\{([^}]*)\\}`))?.[1] || '';
const PLAIN = ['light-default', 'light-neutral', 'dark-default'];

test('fifteen theme pairs, nine in view, six of them new', () => {
  assert.equal(THEME_PAIRS.length, 15);
  assert.equal(VISIBLE_THEMES, 9);
  assert.equal(THEME_PAIRS.filter(pair => pair.isNew).length, 6);
  assert.equal(new Set(THEME_PAIRS.map(pair => pair.id)).size, 15);
});

test('every pair points at a registered palette with a full token block in both modes', () => {
  const live = site.slice(site.indexOf('export const PROFILE_THEME_OPTIONS'));
  for (const pair of THEME_PAIRS) for (const mode of ['light', 'dark']) {
    const id = `${mode}-${pair[mode]}`, body = block(id);
    assert.ok(body, `${id} has a token block`);
    if (!['light-default', 'dark-default'].includes(id)) for (const name of ['bg', 'surface', 'raised', 'border', 'text', 'muted', 'accent', 'on-accent', 'accent-soft', 'focus', 'profit', 'profit-soft', 'loss', 'loss-soft', 'warn', 'warn-soft']) assert.match(body, new RegExp(`--${name}:#`), `${id} --${name}`);
    assert.match(live, new RegExp(`themeChoice\\('${pair[mode]}'`), `${id} is selectable`);
  }
});

test('every tinted theme carries its own sidebar colours; the plain ones keep the standard rail', () => {
  for (const pair of THEME_PAIRS) for (const mode of ['light', 'dark']) {
    const id = `${mode}-${pair[mode]}`, body = block(id);
    if (PLAIN.includes(id)) { assert.match(body, /--sidebar:\s*initial;/, `${id} resets to the standard rail`); assert.doesNotMatch(body, /--sidebar:\s*#/, `${id} has no sidebar colour`); continue; }
    for (const name of ['sidebar', 'sidebar-text', 'sidebar-muted', 'sidebar-active', 'sidebar-border', 'sidebar-accent', 'sidebar-on-accent']) assert.match(body, new RegExp(`--${name}:#`), `${id} --${name}`);
  }
  assert.match(shell, /:not\(\[data-theme="light-default"\],\[data-theme="light-neutral"\],\[data-theme="dark-default"\]\) \.tj-root\.tj-root\.tj-root\.tj-root\.tj-root\.tj-root \.tj-sidebar-v2 \{/);
  for (const name of ['--text:var(--sidebar-text)', '--muted:var(--sidebar-muted)', '--accent:var(--sidebar-accent)', '--tj-text:var(--sidebar-text)', '--tj-accent:var(--sidebar-accent)']) assert.ok(shell.includes(name), name);
});

test('a pair sets both modes; existing one-mode choices still find their pair', () => {
  const rose = THEME_PAIRS.find(pair => pair.id === 'rose');
  assert.deepEqual(palettesFor(rose, { light: 'calm', dark: 'focus' }), { light: 'soft', dark: 'signal' });
  assert.equal(pairFor({ light: 'soft', dark: 'calm' }, 'light').id, 'rose');
  assert.equal(pairFor({ light: 'soft', dark: 'calm' }, 'dark').id, 'calm');
  assert.equal(pairFor({ dark: 'soft' }, 'dark').id, 'dreamy');
  assert.equal(pairFor({}, 'dark').id, 'default');
  assert.equal(pairFor({ dark: 'gone' }, 'dark').id, 'default');
});

test('the desktop picker hides its scrollbar but stays scrollable; the phone shows every theme at once', () => {
  const desk = readFileSync(new URL('./themePairPicker.css', import.meta.url), 'utf8');
  const phone = readFileSync(new URL('./mobileThemePicker.css', import.meta.url), 'utf8');
  const phoneJsx = readFileSync(new URL('./MobileThemePicker.jsx', import.meta.url), 'utf8');
  assert.match(desk, /\.tpp-grid\{[^}]*overflow-y:auto;[^}]*scrollbar-width:none/);
  assert.match(desk, /\.tpp-grid::-webkit-scrollbar\{display:none/);
  assert.match(phone, /\.mtp-grid\{[^}]*grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
  assert.doesNotMatch(phone, /overflow-x:auto|scroll-snap/);
  assert.match(phoneJsx, /className="mtp-now" data-theme=/);
  assert.match(phoneJsx, /className="mtp-sw" data-theme=/);
  assert.match(phoneJsx, /THEME_PAIRS\.map\(pair => <Swatch/);
  assert.doesNotMatch(phoneJsx, /See all|mtp-row|mtp-sheet/);
  for (const css of [desk, phone]) { assert.doesNotMatch(css, /#[0-9a-f]{3,6}\b|rgba?\(/i); assert.doesNotMatch(css, /font-size:(?:[0-9]|1[01])(?:\.\d+)?px/); }
});
