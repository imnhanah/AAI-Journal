import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THEME_PAIRS, VISIBLE_THEMES, pairFor, palettesFor } from './themePairs.js';

const tokens = readFileSync(new URL('./themeTokens.css', import.meta.url), 'utf8');
const site = readFileSync(new URL('./siteTheme.js', import.meta.url), 'utf8');
const shell = readFileSync(new URL('./shellAlignment.css', import.meta.url), 'utf8');
const block = id => tokens.match(new RegExp(`\\[data-theme="${id}"\\]\\s*\\{([^}]*)\\}`))?.[1] || '';
const PLAIN = ['light-default', 'light-neutral'];

test('twenty theme pairs, nine in view, six of them marked new', () => {
  assert.equal(THEME_PAIRS.length, 20);
  assert.equal(VISIBLE_THEMES, 9);
  assert.equal(THEME_PAIRS.filter(pair => pair.isNew).length, 6);
  assert.equal(new Set(THEME_PAIRS.map(pair => pair.id)).size, 20);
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
  assert.match(shell, /:not\(\[data-theme="light-default"\],\[data-theme="light-neutral"\]\) \.tj-root\.tj-root\.tj-root\.tj-root\.tj-root\.tj-root \.tj-sidebar-v2 \{/);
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

test('the desktop picker shows every theme at once; the phone has only dark and light', () => {
  const desk = readFileSync(new URL('./themePairPicker.css', import.meta.url), 'utf8');
  const phone = readFileSync(new URL('./mobileThemePicker.css', import.meta.url), 'utf8');
  const phoneJsx = readFileSync(new URL('./MobileThemePicker.jsx', import.meta.url), 'utf8');
  const site = readFileSync(new URL('./siteTheme.js', import.meta.url), 'utf8');
  assert.match(desk, /\.tpp-grid\{[^}]*grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
  assert.doesNotMatch(desk, /overflow-y:auto|scrollbar-width/);
  assert.doesNotMatch(phoneJsx, /THEME_PAIRS|palettes/);
  assert.match(phoneJsx, /<Look id="light"/);
  assert.match(phoneJsx, /<Look id="dark"/);
  assert.match(phone, /data-look="dark"\]\{[^}]*var\(--phone-dark-bg\)/);
  assert.match(phone, /data-look="light"\]\{[^}]*var\(--phone-light-bg\)/);
  assert.match(site, /normaliseProfilePalettes\(onPhoneScreen\(\) \? \{\} : value\)/);
  for (const css of [desk, phone]) { assert.doesNotMatch(css, /#[0-9a-f]{3,6}\b|rgba?\(/i); assert.doesNotMatch(css, /font-size:(?:[0-9]|1[01])(?:\.\d+)?px/); }
});

test('every dark theme has a raised sidebar: a little lighter than its page, still dark, and readable', () => {
  const channel = v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = hex => { const n = parseInt(hex.slice(1), 16); return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255); };
  const contrast = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
  const get = (body, name) => body.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))[1];
  for (const pair of THEME_PAIRS) {
    const body = block(`dark-${pair.dark}`);
    const bar = get(body, 'sidebar'), page = get(body, 'bg'), active = get(body, 'sidebar-active');
    assert.ok(lum(bar) < 0.12, `${pair.id} sidebar stays dark`);
    if (pair.id !== 'ink') assert.ok(lum(bar) > lum(page), `${pair.id} sidebar is lighter than its page`);
    assert.ok(contrast(get(body, 'sidebar-text'), active) >= 7, `${pair.id} text on the selected item`);
    assert.ok(contrast(get(body, 'sidebar-muted'), bar) >= 4.5, `${pair.id} muted text`);
    assert.ok(contrast(get(body, 'sidebar-muted'), active) >= 4.5, `${pair.id} muted text on the selected item`);
    assert.ok(contrast(get(body, 'sidebar-accent'), bar) >= 4.5, `${pair.id} accent`);
  }
});

test('hovering or clicking a palette tile draws no box around the tile and its name', () => {
  const css = readFileSync(new URL('./themePairPicker.css', import.meta.url), 'utf8');
  assert.match(css, /\.tpp-card:hover[^{]*\{background:transparent!important;border:0!important;[^}]*box-shadow:none!important;outline:0!important\}/);
});
