import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parse} from '@babel/parser';
import {runInNewContext} from 'node:vm';
import {createNavigationState} from './navigationState.js';

test('navigation memory preserves false, zero, null, filters and expanded views independently', () => {
  const store=createNavigationState('user');
  for(const [field,value] of Object.entries({tab:'risk',range:0,showAll:false,month:null,expanded:{one:true},filters:['London']})) {
    store.write('user','demo','analytics',field,value);
    assert.deepEqual(store.read('user','demo','analytics',field),value);
    assert.equal(store.read('user','demo','finance',field),undefined);
  }
});
test('workspace and user isolation survive navigation and session disposal', () => {
  const store=createNavigationState('user');
  store.write('user','demo','challenge','balance:progress',{activeLevel:29});
  assert.equal(store.read('user','live','challenge','balance:progress'),undefined);
  assert.equal(store.read('other','demo','challenge','balance:progress'),undefined);
  store.write('other','demo','challenge','balance:progress',{activeLevel:1});
  assert.equal(store.read('user','demo','challenge','balance:progress').activeLevel,29);
  store.clear();
  assert.equal(store.read('user','demo','challenge','balance:progress'),undefined);
  assert.equal(createNavigationState('user').read('user','demo','challenge','balance:progress'),undefined);
});
test('page memory covers navigation choices without retaining financial input drafts or dialogs', () => {
  const code=(readFileSync(new URL('./TradingJournal.jsx',import.meta.url),'utf8')+'\n'+readFileSync(new URL('./DesktopPages.jsx', import.meta.url), 'utf8'));
  for(const [page,field] of [['finance','balanceId'],['finance','movementFilter'],['analytics','analyticsTab'],['analytics','selectedAnalyticsMonths'],['tradelog','search'],['tradelog','balanceFilter'],['reviews','reviewYear'],['management','selected'],['calendar','insightView'],['news','weekOffset']]) assert.match(code,new RegExp(`usePageState\\(([\"'])${page}\\1,\\s*([\"'])tj-nav-${field}\\2,`),`${page}/${field}`);
  const mobileMarkups=readFileSync(new URL('./MobileMarkupsV2.jsx',import.meta.url),'utf8');
  assert.match(mobileMarkups,/usePageState\('markups-mobile-v2', 'selectedId', null\)/,'active Markups selection');
  assert.doesNotMatch(code,/usePageState\('finance', 'tj-nav-(?:amount|note|type|date)'/);
  assert.doesNotMatch(code,/usePageState\([^\n]*(?:'tj-nav-tradeEditor'|'tj-nav-selectedImage'|'tj-nav-selectedEvent')/);
  assert.match(code,/<NavigationSession owner=\{user.id\} workspace=\{account.id\}>/);
});
test('pagination and active Trade Logs filters reset without retaining legacy view state', () => {
  const code=(readFileSync(new URL('./TradingJournal.jsx',import.meta.url),'utf8')+'\n'+readFileSync(new URL('./DesktopPages.jsx', import.meta.url), 'utf8'));
  const markups=readFileSync(new URL('./MarkupsRedesign.jsx',import.meta.url),'utf8');
  assert.match(markups,/onChange=\{event=>\{setYearFilter\(event\.target\.value\);setMonthFilter\('All'\);setWeekFilter\('All'\);\}\}/);
  assert.match(markups,/onClick=\{\(\)=>\{resetFilters\(\);setFiltersOpen\(false\);setSortOpen\(false\);\}\}>Reset<\/button>/);
  assert.match(code,/className="tl2-small" onClick=\{\(\) => \{ setSearch\(""\); setBalanceFilter\(""\); setAssetFilter\("All"\); setSessionFilter\("All"\); setResultFilter\("All"\); setMonthFilters\(\[\]\); setYearFilter\("All"\); \}\}/);
  assert.match(code,/useWhenChanged\(\(\) => \{\s*setSelectedAnalyticsMonths\(\[\]\)/);
  assert.match(code,/preserveOnNavigation &&[\s\S]*?\.tj-sidebar, \.tj-mobile-bottom/);
});
test('news restores its archived feed synchronously and still checks for fresh data', () => {
  const code=(readFileSync(new URL('./TradingJournal.jsx',import.meta.url),'utf8')+'\n'+readFileSync(new URL('./DesktopPages.jsx', import.meta.url), 'utf8'));
  assert.match(code,/usePageState\('news', 'tj-nav-calendarWindow', \(\) => \(\{archive:readNewsArchive/);
  assert.match(code,/getCalendarWindow\(\(progress\) => \{ if \(!cancelled\)/);
});
test('Challenge retains only loaded or saved progress, rejects stale reads and surfaces failures', async () => {
  const code=readFileSync(new URL('./useBalanceChallenge.js',import.meta.url),'utf8');
  assert.match(code,/useNavigationCache\('challenge-progress'\)/);
  assert.match(code,/record.key === cacheKey \? record.state : preferChallengeProgress\(cache.read\(cacheKey\), seed\)/);
  assert.match(code,/ticket!==request.current \|\| currentKey.current!==cacheKey/);
  assert.match(code,/if \(failure\) throw failure;\s*if\(!mounted.current/);
  const ast=parse(code,{sourceType:'module',plugins:['jsx']});let callback;
  const visit=n=>{if(!n||typeof n!=='object')return;if(n.type==='VariableDeclarator'&&n.id?.name==='reload')callback=n.init.arguments[0];for(const[k,v]of Object.entries(n)){if(['loc','start','end'].includes(k))continue;if(Array.isArray(v))v.forEach(visit);else if(v&&typeof v==='object')visit(v);}};visit(ast);assert.ok(callback);
  for(const scenario of ['clean','dirty','failed','superseded']){
    const key='cloud:owner:balance',request={current:0},cached={notes:{1:'cached'}},local={notes:{1:'newer local draft'}},writes=[];let visible=cached,error='',verified=false;
    const reload=runInNewContext(`(${code.slice(callback.start,callback.end)})`,{request,recentBalanceReads:new Map(),hasSavedBalanceId:true,userId:'owner',balanceId:'balance',balance:{name:'Balance'},cacheKey:key,currentKey:{current:key},mounted:{current:true},latest:{current:scenario==='dirty'?{key,next:local}:null},setLoading:()=>{},setSyncing:()=>{},setError:value=>{error=value;},setReadVerified:value=>{verified=value;},setState:value=>{visible=value;},cache:{write:(k,v)=>writes.push([k,v])},emptyChallenge:()=>({}),challengeDb:{read:async()=>{if(scenario==='superseded')request.current++;return scenario==='failed'?{error:new Error('offline')}:{data:{active_level:2,statuses:{},notes:{1:'server'},automation:null}};}}});
    await reload();
    if(scenario==='failed'||scenario==='superseded'){assert.equal(visible,cached);assert.equal(writes.length,0);assert.equal(verified,false);if(scenario==='failed')assert.match(error,/offline/);}
    else {assert.equal(writes.length,1);assert.equal(writes[0][0],key);assert.equal(writes[0][1].notes[1],'server');assert.equal(visible.notes[1],scenario==='dirty'?'newer local draft':'server');assert.equal(verified,true);}
  }
  assert.match(code,/Could not load/);
  assert.match(code,/Could not save/);
  const page=readFileSync(new URL('./ChallengeLifecyclePage.jsx',import.meta.url),'utf8');
  for(const field of ['details','planRange'])assert.ok(page.includes('`tj-challenge-${account.id}:'+field+'`'));
  assert.match(page,/usePageState\('challenge','tj-challenge-expandedCards'/);
  assert.match(page,/initializeChallengeExpansion/);
});
test('collapsed sidebar exposes the themed page-label tooltip on hover and focus', () => {
  const code=readFileSync(new URL('./SidebarShell.jsx',import.meta.url),'utf8');
  const styles=readFileSync(new URL('./sidebarV2.css',import.meta.url),'utf8');
  // Shell v2 names collapsed icons through a themed tooltip. It is available to
  // pointer and keyboard users, and clears when focus or the pointer leaves.
  assert.match(code,/if\(!v2\|\|open\)return;/);
  assert.match(code,/onPointerOverCapture=\{showTip\}/);
  assert.match(code,/onPointerLeave=\{\(\)=>setTip\(null\)\}/);
  assert.match(code,/onFocusCapture=\{showTip\}/);
  assert.match(code,/onBlurCapture=.*setTip\(null\)/);
  assert.match(code,/tj-sidebar-tooltip.*role="tooltip"/);
  assert.match(styles,/tj-sidebar-collapsed[\s\S]*?\.tj-nav-label\s*\{\s*display:none/);
});
test('all Backtest custom chart dot branches have stable keys', () => {
  const code=readFileSync(new URL('./BacktestAccounts.jsx',import.meta.url),'utf8');
  const dot=code.split('const equityDot=')[1].split(';const baselineLabel')[0];
  const roots=[...dot.matchAll(/<(g|circle)\b([^>]*?)(?:\/?>)/g)].filter(([,tag,attributes],index)=>index===0 || tag==='g' || attributes.includes('stroke='));
  assert.equal(roots.length,3);
  for(const [, ,attributes] of roots)assert.match(attributes,/key=\{`bt-equity-dot-\$\{index\}`\}/);
});
