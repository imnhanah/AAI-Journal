import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';
import {JSDOM} from 'jsdom';

const require = createRequire(import.meta.url);
const source = fileURLToPath(new URL('./BalancePrivacy.jsx', import.meta.url));
const output = buildSync({entryPoints:[source], bundle:true, platform:'node', format:'cjs',
  write:false, loader:{'.css':'empty'}, external:['react','lucide-react']}).outputFiles[0].text;
const compiled = {exports:{}};
new Function('require','module','exports',output)(require,compiled,compiled.exports);

test('blur protects amounts through live updates and restores current values', async t => {
  const dom = new JSDOM('<main><b>$123.00</b><p>3 trades · 50% · 0.2 lots</p><input aria-label="Commission" value="3"></main>');
  const root = dom.window.document.querySelector('main');
  const previous = globalThis.MutationObserver;
  globalThis.MutationObserver = dom.window.MutationObserver;
  t.after(() => { globalThis.MutationObserver = previous; dom.window.close(); });
  const reveal = compiled.exports.installBalancePrivacy(root);
  const amount = root.querySelector('b');
  assert.ok(amount.classList.contains('tj-blurred-amount'));
  assert.equal(root.querySelector('p').textContent, '3 trades · 50% · 0.2 lots');
  assert.equal(root.querySelector('input').value, '3');
  amount.firstChild.nodeValue = '+£90.00';
  root.insertAdjacentHTML('beforeend','<span title="Loss -€12">-€12</span>');
  await Promise.resolve();
  assert.equal(amount.textContent,'£••••');
  assert.equal(root.querySelector('span').title,'Loss €••••');
  assert.ok(root.querySelector('span').classList.contains('tj-blurred-amount'));
  amount.textContent = '12%';
  await Promise.resolve();
  assert.equal(amount.classList.contains('tj-blurred-amount'),false);
  reveal();
  assert.equal(amount.textContent,'12%');
  assert.equal(root.querySelector('span').textContent,'-€12');
  assert.equal(root.querySelector('span').title,'Loss -€12');
  assert.equal(root.querySelector('input').hasAttribute('tabindex'),false);
});
