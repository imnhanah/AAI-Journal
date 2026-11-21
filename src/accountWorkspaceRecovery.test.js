import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';

const code = readFileSync(new URL('./journalCloudRecovery.js', import.meta.url), 'utf8');

test('recovery export resolves each account Case Study workspace and the profile library with one helper', () => {
  assert.match(code, /const portableWorkspace = async \(workspace\)/);
  assert.match(code, /const caseStudyWorkspace = await portableWorkspace\(account\.caseStudyWorkspace\)/);
  assert.match(code, /accounts\.push\(\{ \.\.\.account, profileImage, caseStudyWorkspace,/);
  assert.match(code, /const profileCaseStudyLibrary = await portableWorkspace\(library\.data\)/);
});

// Run the real helper against fake image readers.
function build(resolveCaseImage) {
  const rewrite = code.slice(code.indexOf('async function rewriteImages'), code.indexOf('// Only use the current account'));
  const helperStart = code.indexOf('const portableWorkspace = async');
  const helperEnd = code.indexOf('  const data = journal.data;');
  const helper = code.slice(helperStart, helperEnd);
  return runInNewContext(`${rewrite}\n${helper}\nportableWorkspace;`, {
    isLegacyImageSource: value => /^tj-/.test(value),
    resolveCaseImage,
  });
}

test('an unreadable cloud reference in an account workspace is reported, not skipped', async () => {
  const unresolved = new Set();
  const portable = build(async source => { if (/^tj-/.test(source)) { unresolved.add(source); } return source; });
  const out = await portable({ evidence: [{ id: 'e1', url: 'tj-case-study-cloud:user/img1' }] });
  assert.equal(unresolved.size, 1);
  assert.equal(out.evidence[0].url, 'tj-case-study-cloud:user/img1');
});

test('a readable reference becomes image bytes and a missing workspace is unchanged', async () => {
  const portable = build(async source => /^tj-/.test(source) ? 'data:image/png;base64,AAAA' : source);
  const out = await portable({ evidence: [{ id: 'e1', url: 'tj-case-study-cloud:user/img1', cloudRef: 'tj-case-study-cloud:user/img1' }] });
  assert.equal(out.evidence[0].url, 'data:image/png;base64,AAAA');
  assert.equal(out.evidence[0].cloudRef, undefined);
  assert.equal(await portable(null), null);
  assert.equal(await portable(undefined), undefined);
});
