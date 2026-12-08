import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('AccentPicker has named pressed-state swatches and theme-aware colors', () => {
  const source = readFileSync(new URL('./AccentPicker.jsx', import.meta.url), 'utf8');
  assert.match(source, /aria-label=\{accent.label\}/);
  assert.match(source, /aria-pressed=\{selected === accent.id\}/);
  assert.match(source, /selected === id \? DEFAULT_ACCENT : id/);
  assert.match(source, /theme === 'light' \? accent.light : accent.dark/);
  assert.doesNotMatch(source, /localStorage/);
});
test('Profile picks a theme pair that sets both modes, with hover preview', () => {
  const journal = (readFileSync(new URL('./TradingJournal.jsx', import.meta.url), 'utf8')+'\n'+readFileSync(new URL('./DesktopPages.jsx', import.meta.url), 'utf8'));
  const picker = readFileSync(new URL('./ThemePairPicker.jsx', import.meta.url), 'utf8');
  const pairs = readFileSync(new URL('./themePairs.js', import.meta.url), 'utf8');
  assert.match(journal, /<ThemePairPicker mode=\{appearanceMode\} palettes=\{palettes\}/);
  assert.match(journal, /onPair:pair => \{const next = palettesFor\(pair, palettes\);setPalettes\(next\);preview\(theme, next\);\}/);
  assert.match(pairs, /export const palettesFor = \(pair, palettes = \{\}\) => \(\{ \.\.\.palettes, light: pair\.light, dark: pair\.dark \}\)/);
  assert.match(picker, /aria-pressed=\{on\}/);
  assert.match(picker, /onMouseEnter=\{\(\) => onPreview\?\.\(pair\)\}/);
});
