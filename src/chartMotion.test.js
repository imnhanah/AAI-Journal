import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from '@babel/parser';
import { getChartAnimation } from './chartMotion.js';

test('line and bar motion is quick, finite and respects reduced motion', () => {
  assert.deepEqual(getChartAnimation('line',false), {isAnimationActive:true,animationBegin:0,animationDuration:700,animationEasing:'ease-out'});
  assert.equal(getChartAnimation('bar',false).animationDuration,500);
  assert.equal(getChartAnimation('line',true).isAnimationActive,false);
  assert.equal(getChartAnimation('bar',true).isAnimationActive,false);
});

test('every journal line/bar and percentage fill uses the shared entry motion', () => {
  const source=(readFileSync(new URL('./TradingJournal.jsx',import.meta.url),'utf8')+'\n'+readFileSync(new URL('./DesktopPages.jsx', import.meta.url), 'utf8'));
  let chartCount=0, fillCount=0;
  function visit(node) {
    if(!node||typeof node!=='object')return;
    if(node.type==='JSXOpeningElement') {
      const tag=node.name.name;
      if(['Area','Bar'].includes(tag)) {
        const opening=source.slice(node.start,node.end);chartCount++;
        assert.match(opening,/getChartAnimation\("(?:line|bar)"\)/);
        assert.doesNotMatch(opening,/isAnimationActive=\{false\}/);
      }
      const style=node.attributes.find(a=>a.name?.name==='style')?.value?.expression;
      const width=style?.properties?.find(p=>p.key?.name==='width')?.value;
      if(width?.type==='TemplateLiteral'&&width.quasis.at(-1)?.value?.cooked?.endsWith('%')) {
        fillCount++;assert.equal(node.attributes.find(a=>a.name?.name==='data-chart-fill')?.value?.value,'horizontal');
      }
    }
    for(const[key,value]of Object.entries(node)) {
      if(key==='loc')continue;
      if(Array.isArray(value))value.forEach(visit);else if(value&&typeof value==='object')visit(value);
    }
  }
  visit(parse(source,{sourceType:'module',plugins:['jsx'],errorRecovery:true}));
  // Savings goal progress now lives in the shared Orbit card, not this page's width fills.
  // Review period cards use reviewed counts instead of decorative progress fills.
  // The desktop side panel's rule progress bar is one more fill.
  // Removed unreachable Analytics and Markups fallbacks contained extra charts and
  // percentage fills; the active surfaces remain covered below.
  // Guardrail bars moved to GuardrailsCard.jsx, which uses the same marker.
  // The active per-account challenge and completion panels own
  // the remaining fills. Keep this inventory explicit so new animated fills
  // cannot bypass the shared marker above.
  // Trade Logs: the By account track gave way to the ticket's risk, reward and result bars (3 fills).
  // The Trade Logs pips strip adds one fill.
  // The phone Log trade's rules-kept bar adds one fill.
  assert.equal(chartCount,11);assert.equal(fillCount,40); // the two Dashboard challenge rows now share one DashboardChallengeRow
  assert.match(source,/key=\{`\$\{page\}-\$\{account.id\}`\}/);
});

test('chart motion preserves the active Analytics mix summary and theme-safe animation rules', () => {
  const source=(readFileSync(new URL('./TradingJournal.jsx',import.meta.url),'utf8')+'\n'+readFileSync(new URL('./DesktopPages.jsx', import.meta.url), 'utf8'));
  const css=readFileSync(new URL('./chartMotion.css',import.meta.url),'utf8');
  assert.doesNotMatch(source,/in rotation/);
  assert.match(source,/<span className="an2-eb2">Trade mix<\/span>/);
  assert.match(css,/\.tj-live-donut::after/);assert.match(css,/background: var\(--tj-allocation-gradient\)/);
  assert.match(css,/rotate\(-360deg\)/);assert.match(css,/@keyframes tj-chart-ring-turn \{[^}]+\}[^}]*to \{ transform: none;/);
  assert.match(css,/prefers-reduced-motion: reduce/);
  assert.match(css,/\.recharts-area/);
  assert.match(css,/clip-path: inset\(0 100% 0 0\)/);
  assert.match(css,/clip-path: inset\(0 0 0 0\)/);
  assert.match(css,/transform-origin: left center/);
  assert.match(css,/scaleX\(0\)/);assert.match(css,/@keyframes tj-chart-fill-x \{[^}]+\}[^}]*to \{ transform: none;/);
  assert.match(css,/progress::-webkit-progress-value/);assert.match(css,/progress::-moz-progress-bar/);
});

test('bars, lines, rings and the radar have shared arrival motion that respects reduced motion and low tier', () => {
  const css = readFileSync(new URL('./chartMotion.css', import.meta.url), 'utf8');
  for (const name of ['data-chart-line', 'data-chart-area', 'data-chart-bar', 'data-chart-radar', 'data-chart-ring']) assert.match(css, new RegExp(`\\[${name}\\]`));
  assert.match(css, /prefers-reduced-motion: reduce\)[\s\S]*\[data-chart-ring\] \{ animation:none; \}/);
  assert.match(css, /html\[data-perf="low"\]/);
  assert.match(css, /\[data-cm-wait\] \{ animation-play-state:paused !important; \}/);
  const main = readFileSync(new URL('./main.jsx', import.meta.url), 'utf8');
  assert.match(main, /installChartReveal\(\);/);
  for (const file of ['MobileDashboardV6.jsx', 'MobileAnalyticsPulse.jsx']) assert.match(readFileSync(new URL(`./${file}`, import.meta.url), 'utf8'), /data-chart-line/);
});
