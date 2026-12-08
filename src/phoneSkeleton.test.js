import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = name => fs.readFileSync(new URL(`./${name}`, import.meta.url), 'utf8');

test('skeleton loading replaces spinners and plain loading text on phone screens', () => {
  assert.match(read('MobileNews.jsx'), /<PhoneSkeleton variant="list"/);
  assert.doesNotMatch(read('MobileNews.jsx'), /Loading calendar…<\/p>/);
  assert.match(read('MobileCaseStudies.jsx'), /<PhoneSkeleton variant="list"/);
  assert.match(read('main.jsx'), /<PhoneSkeleton variant="page"/);
});

test('skeleton is theme-token only, delayed, and respects reduced motion', () => {
  const css = read('phoneSkeleton.css');
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  assert.match(css, /animation:tj-sk-in \.25s ease \.15s forwards/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(read('PhoneSkeleton.jsx'), /role="status"/);
});
