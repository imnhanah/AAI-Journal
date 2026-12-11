import React, {createContext,useCallback,useContext,useEffect,useMemo,useRef,useState} from 'react';
import {usePageState} from './NavigationSession.jsx';
import {initializeChallengeExpansion,normalizeChallengeExpansion,setChallengeExpanded} from './challengeExpansionState.js';
import {MOBILE_MEDIA} from './mobileNavigation.js';
import {MobileChallengePlan} from './MobileChallengePlan.jsx';
import MobileChallengesV6 from './MobileChallengesV6.jsx';
import DesktopChallengeCard, {ChallengeHero} from './DesktopChallenge.jsx';

const CHALLENGE_V2 = true;
import {Trophy,Trash2,ArrowDown,Target,Settings,X,Save,ChevronDown,Plus} from 'lucide-react';
import {ThemeSelect} from './JournalControls';
import {targetAmount,changeSetupTarget} from './challengeSetupTargets';
import {activeBalances,isMultiBalanceWorkspace} from './balanceModel';
import {buildChallengePlan, challengeFailureFloor, isAdaptiveBalanceMode, defaultChallengeReward, isChallengeEnabled, emptyChallenge, challengeSetupFits} from './challengeModel';
import {scopeChallengeAccount,challengeLifecycle,linkedChallengeTrades,challengeStartingBalance,closedChallengeTrade,challengeTradingDays,challengeMoney,liveChallengeBalance} from './challengeLifecycle';
import {accountLossGuardrails} from './accountRisk';
import useBalanceChallenge from './useBalanceChallenge';
import './challengeSync.css';
import {challengeDisplay} from './challengeDisplay.js';
import {challengeTradeStats} from './challengeLifecycle.js';
import JournalSignalHeader from './JournalSignalHeader';
import ChallengeCelebration, {useCompletionCelebration, TraderNameContext} from './ChallengeCelebration';
import ChallengeCompletePopup from './ChallengeCompletePopup.jsx';
import { postNotice } from './appNotices.js';
import {challengeRulesFor,normaliseAdaptiveStepBack} from './challengeRules.js';
import ChallengeSetupWindow from './ChallengeSetupWindow.jsx';

const symbols={USD:'$',EUR:'€',GBP:'£',GHS:'₵'};
const money=(value,currency='USD')=>`${symbols[currency] || currency+' '}${Number(value || 0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}`;
const statusClass=status=>status==='Pass'?'pass':status==='Step back'?'back':status==='In progress'?'progress':status==='Jumped'?'jumped':'';
function ChallengeRules({id,mode,stepBack}) {
  const rules=challengeRulesFor(mode,stepBack);
  return <section id={id} className="tj-challenge-rules" aria-label={rules.title}>
    <div className="tj-challenge-rules-heading"><small>HOW THIS CHALLENGE WORKS</small><h4>{rules.title}</h4></div>
    <ol>{rules.items.map(([label,description],index)=><li key={label}><span>{index+1}</span><p><strong>{label}</strong>{description}</p></li>)}</ol>
  </section>;
}
function ChallengeRulesPopover({mode,stepBack,onClose}) {
  const rules=challengeRulesFor(mode,stepBack);
  return <section className="tj-cs-rules-popover" role="dialog" aria-label={rules.title}>
    <header><strong>{rules.title}</strong><button type="button" aria-label="Close challenge rules" onClick={onClose}><X size={14}/></button></header>
    <ol>{rules.items.map(([label,description])=><li key={label}><strong>{label}</strong><span>{description}</span></li>)}</ol>
  </section>;
}
// Phone layout: every challenge card shares one swipe row, and the plan below follows the selected card.
const PhoneChallengeRail=createContext(null);
// A feature switched off by an administrator keeps progress readable; every change does nothing.
const CHANGERS=['setStatus','setNote','setMode','setLevel','setLevelCount','setReward','acknowledgeCompletion'];
const lockChallenge=(challenge,readOnly)=>readOnly&&challenge?{...challenge,...Object.fromEntries(CHANGERS.map(name=>[name,()=>false]))}:challenge;
export default function ChallengeLifecyclePage({account,challenge,userId,onDeposit,loginQuote,onDelete:onDeleteRaw,onSaveSetup:onSaveSetupRaw,onComplete:onCompleteRaw,challengeProgress,progressReady=false,readOnly=false}) {
  const onDelete=readOnly?async()=>false:onDeleteRaw;
  const onSaveSetup=readOnly?async()=>false:onSaveSetupRaw;
  const onComplete=readOnly?undefined:onCompleteRaw;
  const multi=isMultiBalanceWorkspace(account);
  const standardOn=!multi && isChallengeEnabled(account);
  const challengeBalances=multi?activeBalances(account).filter(balance=>balance.challengeEnabled):[];
  // Accounts without a challenge each get a "+ Start" entry. Every challenge,
  // new or restarted, goes through the same setup window.
  const startable=multi
    ? activeBalances(account).filter(balance=>!balance.challengeEnabled).map(balance=>{
        const live=liveChallengeBalance(scopeChallengeAccount(account,balance));
        return live!=null&&live>0?{id:balance.id,name:balance.name||'Account',balance:live}:null;
      }).filter(Boolean)
    : (!standardOn && Number(liveChallengeBalance(account))>0 ? [{id:null,name:account.name || 'Account',balance:Number(liveChallengeBalance(account))}] : []);
  const [starting,setStarting]=useState(null);
  const [startDraft,setStartDraft]=useState(null);
  const [startBusy,setStartBusy]=useState(false);
  const openStart=target=>{
    if(readOnly)return;
    const fit=challengeSetupFits({balance:target.balance})[0];
    setStarting(target);
    setStartDraft({name:target.name,startingBalance:target.balance,mode:null,levelCount:fit?.levelCount || 30,reward:'',adaptiveRiskPct:10,adaptiveDrawdownPct:50,adaptiveStepBack:'one'});
  };
  const closeStart=()=>{if(!startBusy){setStarting(null);setStartDraft(null);}};
  const saveStart=async data=>{setStartBusy(true);try{if(await onSaveSetup(starting.id,emptyChallenge(),{...data,startingBalance:Number(data.startingBalance),levelCount:Number(data.levelCount)})){setStarting(null);setStartDraft(null);}}finally{setStartBusy(false);}};
  const startWindow=startDraft&&<ChallengeSetupWindow setup={startDraft} setSetup={setStartDraft} account={account} balance={starting?.balance} locked={false} isNew saving={startBusy} deleting={false} onCancel={closeStart} onSave={saveStart} onDelete={()=>{}}/>;
  const firstBalance=challengeBalances[0] || null;
  const firstChallengeLive=useBalanceChallenge(firstBalance?{...firstBalance,trades:account.trades,balances:account.balances,financeMovements:account.financeMovements}:null,userId,firstBalance ? challengeProgress?.balance?.[firstBalance.id] : null,progressReady);
  const firstChallenge=lockChallenge(firstChallengeLive,readOnly);
  const cardIds=multi?challengeBalances.map(balance=>balance.id):standardOn?[account.id]:[];
  const cardKey=cardIds.join('|');
  const [expansion,setExpansion]=usePageState('challenge','tj-challenge-expandedCards',()=>({initialized:false,ids:[]}));
  const [activity,setActivity]=useState({});
  const reportActivity=useCallback((id,next)=>setActivity(current=>current[id]?.ready===next.ready&&current[id]?.active===next.active&&current[id]?.planned===next.planned&&current[id]?.level===next.level&&current[id]?.total===next.total&&current[id]?.name===next.name?current:{...current,[id]:next}),[]);
  useEffect(()=>{setExpansion(current=>{
    const next=normalizeChallengeExpansion(current,cardIds);
    return next.initialized===current?.initialized&&next.ids.length===(current?.ids||[]).length&&next.ids.every((id,index)=>id===current.ids[index])?current:next;
  });},[cardKey,setExpansion]);
  const challengeCards=cardIds.map(id=>({id,ready:activity[id]?.ready===true,active:activity[id]?.active===true}));
  useEffect(()=>{
    const next=initializeChallengeExpansion(expansion,challengeCards);
    if(next.initialized!==expansion?.initialized||next.ids.length!==(expansion?.ids||[]).length||next.ids.some((id,index)=>id!==expansion.ids[index]))setExpansion(next);
  },[challengeCards,expansion,cardKey,setExpansion]);
  const expanded=id=>normalizeChallengeExpansion(expansion,cardIds).ids.includes(id);
  const setExpanded=(id,next)=>setExpansion(current=>setChallengeExpanded(current,cardIds,id,next));
  const [phonePage,setPhonePage]=useState(()=>window.matchMedia(MOBILE_MEDIA).matches);
  useEffect(()=>{const media=window.matchMedia(MOBILE_MEDIA),change=()=>setPhonePage(media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change);},[]);
  const [railEl,setRailEl]=useState(null);
  const [lowerEl,setLowerEl]=useState(null);
  const [swipedId,setSwipedId]=useState(null);
  const userMoved=useRef(false),swipeTimer=useRef(0);
  const railIds=cardIds.filter(id=>activity[id]?.planned!==false);
  const selectedId=railIds.includes(swipedId)?swipedId:normalizeChallengeExpansion(expansion,cardIds).ids.find(id=>railIds.includes(id))||railIds[0];
  const onRailScroll=()=>{clearTimeout(swipeTimer.current);swipeTimer.current=setTimeout(()=>{
    if(!railEl)return;
    const middle=railEl.getBoundingClientRect().left+railEl.clientWidth/2;
    let closest=null,distance=Infinity;
    [...railEl.children].forEach(card=>{const box=card.getBoundingClientRect(),gap=Math.abs(box.left+box.width/2-middle);if(gap<distance){distance=gap;closest=card.dataset.cardId;}});
    if(closest&&closest!==selectedId){userMoved.current=true;setSwipedId(closest);}
  },90);};
  useEffect(()=>()=>clearTimeout(swipeTimer.current),[]);
  const [deskSel,setDeskSel]=useState(null);
  const deskV2=CHALLENGE_V2&&!phonePage;
  const deskId=railIds.includes(deskSel)?deskSel:railIds[0];
  const deskCards=railIds.map(id=>({id,name:activity[id]?.name || '',level:activity[id]?.level || 0,total:activity[id]?.total || 0}));
  const railValue=useMemo(()=>phonePage?{railEl,lowerEl,selectedId,userMoved,orderOf:id=>Math.max(0,cardIds.indexOf(id))}:null,[phonePage,railEl,lowerEl,selectedId,cardKey]);
  if(deskV2) return <section className="tj-challenge tj-challenge-split-page"><JournalSignalHeader page="challenge" challenge={multi?{...firstChallenge.state,loading:firstChallenge.loading,error:firstChallenge.error}: {...challenge.state,loading:challenge.loading,error:challenge.error}} loginQuote={loginQuote}/><div className="ch2-page"><ChallengeHero cards={deskCards} selectedId={deskId} onSelect={setDeskSel} startable={startable} onStart={openStart}/>{!deskCards.length&&<ChallengeEmpty startable={startable} onStart={openStart}/>}{multi?challengeBalances.map(balance=><div key={balance.id} hidden={balance.id!==deskId}><BalanceCard onDeposit={readOnly ? undefined : onDeposit} readOnly={readOnly} workspace={account} balance={balance} userId={userId} startupProgress={challengeProgress?.balance?.[balance.id]} progressReady={progressReady} expanded={true} setExpanded={()=>{}} onActivityChange={reportActivity} onDelete={onDelete} onSaveSetup={onSaveSetup} onComplete={onComplete}/></div>):standardOn&&<ChallengeCard onDeposit={!readOnly && onDeposit ? amount=>onDeposit(null,amount) : undefined} account={account} challenge={challenge} expanded={true} setExpanded={()=>{}} onActivityChange={reportActivity} onDelete={()=>onDelete(null,challenge.state)} onSaveSetup={patch=>onSaveSetup(null,challenge.state,patch)} onComplete={facts=>onComplete?.(null,challenge,facts,account)}/>}</div>{startWindow}</section>;
  return <section className="tj-challenge tj-challenge-split-page"><JournalSignalHeader page="challenge" challenge={multi?{...firstChallenge.state,loading:firstChallenge.loading,error:firstChallenge.error}: {...challenge.state,loading:challenge.loading,error:challenge.error}} loginQuote={loginQuote}/><PhoneChallengeRail.Provider value={railValue}><div className="tj-balance-challenge-stack">{phonePage&&<><div className="tj-mc6-rail" ref={setRailEl} data-scroll-row="true" onScroll={onRailScroll}/>{railIds.length>1&&<div className="tj-mc6-rail-dots" aria-hidden="true">{railIds.map(id=><i key={id} className={id===selectedId?'is-on':''}/>)}</div>}<div ref={setLowerEl}/></>}{multi?challengeBalances.map(balance=><BalanceCard onDeposit={readOnly ? undefined : onDeposit} readOnly={readOnly} key={balance.id} workspace={account} balance={balance} userId={userId} startupProgress={challengeProgress?.balance?.[balance.id]} progressReady={progressReady} expanded={expanded(balance.id)} setExpanded={next=>setExpanded(balance.id,next)} onActivityChange={reportActivity} onDelete={onDelete} onSaveSetup={onSaveSetup} onComplete={onComplete}/>):standardOn&&<ChallengeCard onDeposit={!readOnly && onDeposit ? amount=>onDeposit(null,amount) : undefined} account={account} challenge={challenge} expanded={expanded(account.id)} setExpanded={next=>setExpanded(account.id,next)} onActivityChange={reportActivity} onDelete={()=>onDelete(null,challenge.state)} onSaveSetup={patch=>onSaveSetup(null,challenge.state,patch)} onComplete={facts=>onComplete?.(null,challenge,facts,account)}/>}{!cardIds.length&&<ChallengeEmpty startable={startable} onStart={openStart} phone/>}{startable.length>0&&cardIds.length>0&&<div className="tj-mc6-startrow">{startable.map(item=><button type="button" key={item.id||'main'} onClick={()=>openStart(item)}><Plus size={15}/>Start {item.name}</button>)}</div>}</div></PhoneChallengeRail.Provider>{startWindow}</section>;
}
function BalanceCard({workspace,balance,onDeposit,userId,startupProgress,progressReady,expanded,setExpanded,onActivityChange,onDelete,onSaveSetup,onComplete,readOnly=false}) {
  const liveChallenge=useBalanceChallenge({...balance,trades:workspace.trades,balances:workspace.balances,financeMovements:workspace.financeMovements},userId,startupProgress,progressReady);
  const challenge=lockChallenge(liveChallenge,readOnly);
  return <ChallengeCard onDeposit={onDeposit ? amount=>onDeposit(balance.id,amount) : undefined} account={scopeChallengeAccount(workspace,balance)} challenge={challenge} expanded={expanded} setExpanded={setExpanded} onActivityChange={onActivityChange} onDelete={()=>onDelete(balance.id,challenge.state)} onSaveSetup={patch=>onSaveSetup(balance.id,challenge.state,patch)} onComplete={facts=>onComplete?.(balance.id,challenge,facts,balance)}/>;
}
function ChallengeCard({account,challenge,onDeposit,expanded,setExpanded,onActivityChange,onDelete,onSaveSetup,onComplete}) {
  const [percent,setPercent]=usePageState('challenge',`challenge-view-${account.id}`,false);
  const rail=useContext(PhoneChallengeRail);
  const traderName=useContext(TraderNameContext);
  const [phone,setPhone]=useState(()=>window.matchMedia(MOBILE_MEDIA).matches);
  useEffect(()=>{const media=window.matchMedia(MOBILE_MEDIA),change=()=>setPhone(media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change);},[]);
  const {state,loading,saving,error}=challenge;
  const life=challengeLifecycle(state,account);
  const failed=state.failed || (!state.automation?.planChanges?.length && life.failed);
  const guardrails=accountLossGuardrails(account);
  const locked=failed || guardrails.tradeEntryLocked;
  const mode=state.automation?.mode || account.challengeMode || 'risk';
  const reward=state.automation?.rewardRatio ?? account.challengeReward;
  const challengeBalance=challengeStartingBalance(state,account);
  const plan=buildChallengePlan(challengeBalance,mode,state.automation?.levelCount || account.challengeLevelCount,reward,state.automation);
  const adaptive=isAdaptiveBalanceMode(mode);
  const failureFloor=challengeFailureFloor(challengeBalance,mode,state.automation);
  const [details,setDetails]=usePageState('challenge',`tj-challenge-${account.id}:details`,false);
  const [planRange,setPlanRange]=usePageState('challenge',`tj-challenge-${account.id}:planRange`,()=>window.matchMedia(MOBILE_MEDIA).matches?0:null);
  const [setup,setSetup]=useState(null);
  const [savingSetup,setSavingSetup]=useState(false);
  const [deleting,setDeleting]=useState(false);
  const complete=!failed && (state.automation?.planChanges?.length ? Boolean(state.completion) : state.activeLevel===plan.length+1 || Object.values(state.statuses || {}).filter(status=>status==='Pass'||status==='Jumped').length===plan.length);
  // The certificate archive is the durable record of a completed challenge.
  // The acknowledgement timestamp is only a convenience marker: it may be
  // absent if the archive write succeeded but its follow-up state write did
  // not.  Never replay a celebration for an already archived run.
  const certificateId=`AF-${String(account.id || account.name || '').replace(/[^a-z0-9]/gi,'').slice(0,6).toUpperCase()}-${plan.length}`;
  const runStartedAt=Date.parse(state.automation?.startedAt || '');
  const completionArchived=(account.challengeCertificates || []).some(certificate=>{
    if (certificate?.certificateId !== certificateId) return false;
    const completedAt=Date.parse(certificate.completedAt || certificate.archivedAt || '');
    return !Number.isFinite(runStartedAt) || !Number.isFinite(completedAt) || completedAt >= runStartedAt;
  });
  const [certOpen,setCertOpen]=useState(false);
  const [celebrating,setCelebrating]=useCompletionCelebration(!loading && complete && plan.length>0 && !completionArchived && !state.automation?.completionAcknowledgedAt);
  // The bell tells the member how the run ended. One notice per run; failed runs get a calm note, not a celebration.
  useEffect(()=>{
    if(loading || !plan.length)return;
    const run=`${certificateId}:${Number.isFinite(runStartedAt)?runStartedAt:0}`;
    if(complete && !completionArchived)postNotice({key:`claim:${run}`,kind:'claim',urgent:true,to:'challenge',label:'View',title:`${account.name} challenge complete`,text:'Every level is passed. Your certificate is ready.'});
    else if(failed)postNotice({key:`fail:${run}`,kind:'fail',to:'challenge',title:`${account.name} challenge ended`,text:'Open it to see what happened and what to carry forward.'});
  },[loading,complete,completionArchived,failed,plan.length,certificateId,runStartedAt,account.name]);
  const activeRow=useRef(null);
  useEffect(()=>{onActivityChange?.(account.id,{ready:!loading,active:!loading&&plan.length>0&&!failed&&!complete,planned:plan.length>0,level:loading||!plan.length?0:Math.min(Math.max(state.activeLevel || 1,1),plan.length),total:plan.length,name:account.name});},[account.id,account.name,complete,failed,loading,onActivityChange,plan.length,state.activeLevel]);
  if(!plan.length)return null;
  // Do not render a made-up Level 1 while the saved challenge state is still
  // arriving. A stable loading card is preferable to a visible level jump.
  if(loading)return <article className="tj-panel tj-balance-challenge-panel tj-challenge-reference"><header><div><h3>{account.name}</h3><p>{mode==='streak'?'Mode 2 — Two-Loss Streak':'Mode 1 — Risk Limit'} · {plan.length} levels</p></div></header><div role="status" aria-label="Loading saved challenge progress" className="tj-challenge-loading-state tj-challenge-skeleton"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div></article>;
  const passed=Object.values(state.statuses || {}).filter(status=>status==='Pass'||status==='Jumped').length;
  const funded=Object.values(state.statuses || {}).filter(status=>status==='Jumped').length;
  const current=plan[Math.min(Math.max(state.activeLevel || 1,1),plan.length)-1];
  const fmt=value=>money(value,account.baseCurrency);
  const nextLevel=plan[current.level] || null;
  const amountToNext=nextLevel ? Math.max(0,nextLevel.start-life.liveBalance) : 0;
  const linked=linkedChallengeTrades(state,account).length;
  const rangeStart=planRange ?? Math.floor((current.level-1)/10)*10;
  const visiblePlan=rangeStart==='all'?plan:plan.slice(rangeStart,rangeStart+10);
  const modeName=adaptive?'Mode 3 — Adaptive Balance':mode==='streak'?'Mode 2 — Two-Loss Streak':'Mode 1 — Risk Limit';
  const rewardLabel=adaptive?`${state.automation?.adaptiveRiskPct ?? 1}% risk · ${reward}R`:reward?`1:${reward}`:'';
  // Challenge growth is earned trading performance, not a change in funded
  // capital. Deposits and withdrawals can advance the plan, but never inflate
  // the achievement percentage shown in the completion card or certificate.
  const challengeTradingPnl=linkedChallengeTrades(state,account)
    .filter(closedChallengeTrade)
    .reduce((sum,trade)=>sum+Number(trade.pnl || 0),0);
  // Facts for the desktop celebration and certificate, all from this challenge's own record.
  const celebrationFacts=()=>{
    const trades=linkedChallengeTrades(state,account).filter(closedChallengeTrade);
    const lastClose=trades.map(trade=>Date.parse(trade.closeDate||trade.date)).filter(Number.isFinite).sort((a,b)=>b-a)[0];
    const completion=state.completion;
    const completedAt=completion?.completedAt || lastClose || Date.now();
    return {traderName, accountName:account.name, totalLevels:plan.length, modeName, rewardLabel,
      // Preserve the actual equity that completed this run. The plan target is
      // still retained for reference, but an over-target final trade must be
      // recognised as the achievement on both the trophy and certificate.
      completionBalance:completion?.completionBalance ?? life.liveBalance, finalTarget:completion?.finalTarget ?? plan.at(-1)?.end ?? life.liveBalance, finalProfitTarget:completion?.finalProfitTarget, trades:completion?.trades ?? state.counted ?? trades.length,
      daysTaken:challengeTradingDays(trades),
      stepBacks:state.stepBacks ?? Object.values(state.statuses || {}).filter(status=>status==='Step back').length,
      growth:challengeBalance>0?challengeTradingPnl/challengeBalance*100:null, completedAt,
      certificateId, startingBalance:challengeBalance, ...(challengeMoney(state,account)?{depositsAfterStart:challengeMoney(state,account).depositsAfterStart,totalDeposited:challengeMoney(state,account).totalDeposited,netProfit:challengeMoney(state,account).netProfit}:{})};
  };
  // Continuing with Adaptive never starts anything by itself: it opens the same
  // setup window every challenge uses, with Mode 3 preselected. The run starts
  // only when the trader presses Start there (restartCompleted keeps the old
  // trades from locking the new setup).
  const continueWithAdaptive=()=>setSetup({name:account.name || '',startingBalance:life.liveBalance || challengeBalance,mode:'adaptive',levelCount:plan.length,reward:3,adaptiveRiskPct:10,adaptiveDrawdownPct:50,adaptiveStepBack:'one',restartCompleted:true,monthlyGoalPct:account.monthlyGoalPct || 0,yearlyGoalPct:account.yearlyGoalPct || 0,dailyLossLimitPct:account.dailyLossLimitPct || 0,monthlyLossLimitPct:account.monthlyLossLimitPct || 0});
  const jumpToActive=()=>{setExpanded(true);setPlanRange(Math.floor((current.level-1)/10)*10);setTimeout(()=>activeRow.current?.scrollIntoView({behavior:'smooth',block:'center'}),0);};
  const openSetup=()=>setSetup({activeLevel:Math.min(state.activeLevel,plan.length),highestLevel:state.highestLevel,planCompleted:complete,name:account.name || '',startingBalance:challengeBalance || account.balance || '',mode,levelCount:plan.length,reward:reward ?? (mode==='adaptive'?3:defaultChallengeReward(mode)),adaptiveRiskPct:state.automation?.adaptiveRiskPct ?? 10,adaptiveDrawdownPct:state.automation?.adaptiveDrawdownPct ?? 50,adaptiveStepBack:normaliseAdaptiveStepBack(state.automation?.adaptiveStepBack),monthlyGoalPct:account.monthlyGoalPct || 0,yearlyGoalPct:account.yearlyGoalPct || 0,dailyLossLimitPct:account.dailyLossLimitPct || 0,monthlyLossLimitPct:account.monthlyLossLimitPct || 0,...(!isMultiBalanceWorkspace(account)&&account.monthlyGoalSource==='amount'?{monthlyGoalPctAmount:account.monthlyGoalAmount || 0}:{}),...(!isMultiBalanceWorkspace(account)&&account.yearlyGoalSource==='amount'?{yearlyGoalPctAmount:account.yearlyGoalAmount || 0}:{})});
  const saveSetup=async(next)=>{const data=next&&next.name!==undefined?next:setup;setSavingSetup(true);try{if(await onSaveSetup({...data,startingBalance:Number(data.startingBalance),levelCount:Number(data.levelCount)}))setSetup(null);}finally{setSavingSetup(false);}};
  // The split component deliberately owns the visual composition only.  The
  // plan, lifecycle, status and persistence handlers above remain the single
  // source of truth for challenge calculations.
  const display=challengeDisplay(percent,challengeBalance,fmt);
  const tradeStats=challengeTradeStats(state,account);
  const viewProps = {
    display,tradeStats,
    unitToggle:<button type="button" className="tj-ch-units" aria-label="Show challenge percentages" aria-pressed={percent}
      onClick={()=>setPercent(value=>!value)}>
      <span>{symbols[account.baseCurrency || 'USD'] || account.baseCurrency}</span><span>%</span>
    </button>,
    depositControl:adaptive && !complete && !error && onDeposit
      ? <AdaptiveDeposit account={account} record={onDeposit} fmt={fmt} balance={life.liveBalance} /> : null,
    money:challengeMoney(state,account), account, plan, current, state, life, failed, complete, mode, modeName,
    rewardLabel, reward, adaptive, failureFloor, linked, fmt, expanded,
    setExpanded, challenge, openSetup, setup, setSetup, saveSetup,
    savingSetup, deleting, setDeleting, onDelete, onSaveSetup, locked,
    settingsLocked:state.settingsLocked, completionArchived, onContinueAdaptive:continueWithAdaptive, onViewCertificate:()=>setCertOpen(true),
  };
  return phone ? <><MobileChallengesV6 {...viewProps} rules={challengeRulesFor(mode,state.automation?.adaptiveStepBack)} rail={rail} order={rail?.orderOf(account.id) ?? 0} onOpenSettings={openSetup} saving={saving} error={error} onRetry={challenge.retry}/>{(celebrating||certOpen)&&<ChallengeCompletePopup facts={celebrationFacts()} money={fmt} initialView={certOpen?'certificate':'popup'} onViewJourney={()=>{setCelebrating(false);setCertOpen(false);jumpToActive();}} onComplete={onComplete} onClose={()=>{setCelebrating(false);setCertOpen(false);}}/>}{setup&&<ChallengeSetupWindow setup={setup} setSetup={setSetup} account={account} balance={challengeBalance} locked={state.settingsLocked} saving={savingSetup} deleting={deleting} onCancel={()=>setSetup(null)} onSave={saveSetup} onDelete={async()=>{setDeleting(true);try{if(await onDelete())setSetup(null);}finally{setDeleting(false);}}}/>}</> : CHALLENGE_V2 ? <><DesktopChallengeCard {...viewProps} rules={challengeRulesFor(mode,state.automation?.adaptiveStepBack)} saving={saving} error={error}/>{(celebrating||certOpen)&&<ChallengeCompletePopup facts={celebrationFacts()} money={fmt} initialView={certOpen?'certificate':'popup'} onViewJourney={()=>{setCelebrating(false);setCertOpen(false);jumpToActive();}} onComplete={onComplete} onClose={()=>{setCelebrating(false);setCertOpen(false);}}/>}</> : <ChallengeSplitVisual {...viewProps}/>;
  /* Legacy layout retained below as a reference during the migration. */
  return <article className={`tj-panel tj-balance-challenge-panel tj-challenge-reference ${expanded?'':'tj-balance-challenge-collapsed'}`}>
    <header role="button" tabIndex={0} aria-expanded={expanded} aria-label={`${expanded?'Collapse':'Expand'} ${account.name} challenge`} onClick={()=>setExpanded(value=>!value)} onKeyDown={event=>{if(event.target===event.currentTarget && (event.key==='Enter'||event.key===' ')){event.preventDefault();setExpanded(value=>!value);}}}><div className="tj-challenge-card-title"><h3>{account.name}</h3><span>{modeName}</span>{rewardLabel&&<span>{rewardLabel}</span>}<span>{plan.length} levels</span></div><div className="tj-challenge-header-actions"><span className={`tj-challenge-state-badge ${failed?'failed':complete?'passed':'active'}`} aria-label={`${account.name} challenge ${failed?'Failed':complete?'Passed':'Active'}`}>{failed?'Failed':complete?'Passed':'Active'}</span><button type="button" className="tj-icon-btn" aria-label={`Settings for ${account.name}`} title="Challenge settings" onClick={event=>{event.stopPropagation();openSetup();}} disabled={loading}><Settings size={12}/> Settings</button></div></header>
    {error&&<div role="alert">{error} <button onClick={challenge.retry}>Retry</button></div>}
    {(failed||guardrails.tradeEntryLocked)&&<div className="tj-challenge-lock-message" role={failed?'alert':'status'}>{failed?<><strong>Challenge failed.</strong> Your live balance of {fmt(life.liveBalance)} is below the {fmt(failureFloor)} minimum required to continue. Deposit at least {fmt(Math.max(0,failureFloor-life.liveBalance))} in Finance to reactivate this challenge, or delete the failed run and start a new one.</>:'This account is paused until its loss-limit reset. Deposits do not clear this guardrail.'}</div>}
    <div className="tj-challenge-summary-layout"><section className="tj-challenge-progress-summary"><div className="tj-challenge-progress-heading"><div><small>CHALLENGE PROGRESS</small><h2>{complete?'Complete':`Level ${current.level}`} <span>of {plan.length}</span></h2></div><div><small>THIS LEVEL</small><strong>{fmt(current.start)} → {fmt(current.end)}</strong></div></div><LevelRail plan={plan} statuses={state.statuses} currentLevel={current.level} onSelect={level=>{setExpanded(true);setPlanRange(Math.floor((level-1)/10)*10);}}/><button type="button" className="tj-phone-jump-active" onClick={jumpToActive}><ArrowDown size={14}/>Jump to active level</button><p>{passed} of {plan.length} levels reached{funded?` · ${funded} deposit-funded`:''}</p></section><section className="tj-challenge-balance-summary"><div className="tj-challenge-balance-pair"><div className="tj-challenge-balance-value"><small>AVAILABLE TRADING CAPITAL</small><strong className={life.liveBalance < failureFloor ? 'tj-challenge-negative' : 'tj-challenge-live-balance'}>{fmt(life.liveBalance)}</strong></div><div className="tj-challenge-balance-value"><small>FULL CHALLENGE TARGET</small><strong className="tj-challenge-positive">{fmt(plan.at(-1).end)}</strong></div></div><div><span>Challenge position</span><b>{complete?'Complete':`Level ${current.level} of ${plan.length}`}</b></div><div><span>{nextLevel?'Next level':'Challenge target'}</span><b>{nextLevel?`${fmt(nextLevel.start)} · ${fmt(amountToNext)} away`:fmt(plan.at(-1).end)}</b></div></section></div>
    <div className="tj-challenge-summary-metrics">{[['RISK AT LEVEL START',fmt(current.risk),'tj-challenge-negative'],['PROFIT TARGET',complete?'—':fmt(state.currentProfitTarget ?? current.profit),'tj-challenge-positive'],[adaptive?'MAX DRAWDOWN':'LOSS STREAK',adaptive?`${state.automation?.adaptiveDrawdownPct ?? 10}%`:state.lossStreak||0,''],['TRADES TAKEN',linked,''],['STEP-BACKS',state.stepBacks||0,'']].map(([label,value,tone])=><div key={label}><small>{label}</small><b className={tone}>{value}</b></div>)}</div>
    {!expanded&&<button type="button" className="tj-challenge-open-plan" onClick={()=>setExpanded(true)}><span>Compounding plan</span><small>{plan.length} levels · Milestone at level {Math.min(10,plan.length)} · {fmt(plan[Math.min(9,plan.length-1)].end)}</small><ArrowDown size={16}/></button>}
    {(guardrails.dailyLossLimitPct>0 || guardrails.monthlyLossLimitPct>0)&&<section className="tj-panel tj-challenge-account-guardrails"><strong>{account.name} guardrails</strong><div>{guardrails.dailyLossLimitPct>0&&<span><small>DAILY LOSS LIMIT · {guardrails.dailyLossLimitPct}%</small><b>{fmt(Math.max(0,-guardrails.dailyPnl))} / {fmt(guardrails.dailyLossCap)}</b><em>{guardrails.dailyLossHit?'Locked until next day':'Open'}</em></span>}{guardrails.monthlyLossLimitPct>0&&<span><small>MONTHLY LOSS LIMIT · {guardrails.monthlyLossLimitPct}%</small><b>{fmt(Math.max(0,-guardrails.monthlyPnl))} / {fmt(guardrails.monthlyLossCap)}</b><em>{guardrails.monthlyLossHit?'Locked until next month':'Open'}</em></span>}</div></section>}
    <section className="tj-challenge-plan-reference">
      <div className="tj-challenge-table-head"><div><h3>Compounding plan</h3><p>One step at a time, build the life you once only imagined.</p></div></div>
      <div className="tj-challenge-plan-tools"><label><input type="checkbox" checked={details} onChange={event=>setDetails(event.target.checked)}/> Sizing details</label><button type="button" onClick={jumpToActive}>Go to current level <ArrowDown size={10}/></button></div>
      <LevelRail plan={plan} statuses={state.statuses} currentLevel={current.level} onSelect={level=>setPlanRange(Math.floor((level-1)/10)*10)}/>
      <div className="tj-challenge-plan-stats">{[['LEVELS',plan.length],['PASSED',passed],['CURRENTLY ACTIVE',`Level ${current.level}`],['PLANNED FINAL BALANCE',fmt(plan.at(-1).end)]].map(([label,value])=><div key={label}><small>{label}</small><b className={label==='PLANNED FINAL BALANCE'?'tj-challenge-positive':label==='CURRENTLY ACTIVE'?'tj-amber':''}>{value}</b></div>)}</div>
      <div className="tj-challenge-range-tools"><nav aria-label={account.name+' plan levels'}>{Array.from({length:Math.ceil(plan.length/10)},(_,index)=>index*10).map(first=><button type="button" key={first} aria-pressed={rangeStart===first} onClick={()=>setPlanRange(first)}><span className="tj-challenge-desktop-range">Levels </span>{first+1}–{Math.min(first+10,plan.length)}</button>)}<button type="button" aria-pressed={rangeStart==='all'} onClick={()=>setPlanRange('all')}>All {plan.length}</button></nav>{rangeStart!=='all'&&<span>Milestone at level {visiblePlan.at(-1).level} · {fmt(visiblePlan.at(-1).end)}</span>}</div>
      {loading?<p role="status">Loading challenge…</p>:phone?<MobileChallengePlan rows={visiblePlan} current={current} state={state} challenge={challenge} fmt={fmt} details={details} locked={locked} activeRow={activeRow} loading={loading} saving={saving} accountName={account.name}/>:<div className="tj-challenge-scroll" role="region" aria-label={account.name+' compounding plan'} tabIndex={0}><table><thead><tr><th>Level</th><th>Balance · Growth</th><th>Risk</th><th>Profit</th>{details&&<th>Sizing</th>}<th>Status</th><th>Notes</th></tr></thead><tbody>{visiblePlan.map(row=><tr data-milestone={[10,20,30].includes(row.level)?row.level:undefined} key={row.level} ref={row.level===current.level?activeRow:null} className={row.level===current.level?'tj-challenge-active':''}><th scope="row"><div className="tj-challenge-level-label">{row.level}{row.level===current.level?<span className="tj-challenge-current-badge">CURRENT</span>:[10,20,30].includes(row.level)?<span className="tj-challenge-milestone-badge">MILESTONE</span>:null}</div></th><td><div className="tj-challenge-growth">{fmt(row.start)} → <b>{fmt(row.end)}</b><span>×{(row.start?row.end/row.start:0).toFixed(2)}</span></div></td><td className="tj-challenge-negative">{fmt(row.risk)}</td><td className="tj-challenge-positive">{fmt(row.profit)}</td>{details&&<td><div className="tj-challenge-sizing-chips"><span>{row.riskPct.toFixed(2)}% risk</span><span>{row.profitPct.toFixed(2)}% profit</span><span>SL {row.sl.toFixed(2)}</span><span>TP {row.tp}</span><span>{row.lots.toFixed(2)} lots</span></div></td>}<td><div className={'tj-challenge-status-picker '+statusClass(state.statuses?.[row.level])}><ThemeSelect disabled={loading||saving||locked||state.settingsLocked} label={account.name+' level '+row.level+' status'} value={state.statuses?.[row.level] || ''} onChange={event=>challenge.setStatus(row.level,event.target.value)}><option value="">Not started</option><option>Pass</option><option>In progress</option><option>Step back</option><option value="Jumped" disabled>Jumped</option></ThemeSelect></div></td><td><input className="tj-input" aria-label={account.name+' level '+row.level+' notes'} disabled={saving} placeholder="Add a note…" maxLength={2000} key={row.level+':'+(state.statuses?.[row.level] || '')+':'+(state.fundingJumps?.[row.level] || '')} defaultValue={state.notes?.[row.level] || (state.statuses?.[row.level]==='Jumped' ? state.fundingJumps?.[row.level] || 'Jumped due to balance' : '')} onBlur={event=>{if(event.target.value!==(state.notes?.[row.level] || (state.statuses?.[row.level]==='Jumped' ? state.fundingJumps?.[row.level] || 'Jumped due to balance' : '')))challenge.setNote(row.level,event.target.value);}}/></td></tr>)}</tbody></table></div>}
    </section>
    {setup&&<div className="tj-modal-overlay tj-modal-overlay-centered" onMouseDown={event=>{if(event.target===event.currentTarget&&!savingSetup&&!deleting)setSetup(null);}} role="dialog" aria-modal="true" aria-label={`Challenge settings for ${account.name}`}><section className="tj-panel tj-challenge-setup"><header><div><small>EDIT CHALLENGE SETUP</small><h3>{account.name}</h3></div><span>These settings affect only this challenge account.</span></header><div className="tj-challenge-setup-body"><section className="tj-challenge-setup-section tj-challenge-setup-plan"><h4>Account & plan</h4><p>The starting point and rules for this challenge.</p><div className="tj-challenge-setup-grid">
      <label>Account name<input className="tj-input" value={setup.name} onChange={event=>setSetup({...setup,name:event.target.value})}/></label>
      <label>Challenge starting balance<input className="tj-input" type="number" value={setup.startingBalance} readOnly aria-describedby="challenge-live-balance-hint"/></label>
      <div className="tj-challenge-setup-field"><span>Mode</span><ThemeSelect label="Challenge mode" disabled={state.settingsLocked} value={setup.mode} onChange={event=>setSetup({...setup,mode:event.target.value})}><option value="risk">Mode 1 — Risk Limit</option><option value="streak" disabled={Number(setup.reward)<=2.8}>Mode 2 — Two-Loss Streak</option><option value="adaptive">Mode 3 — Adaptive Balance</option></ThemeSelect></div>
      <div className="tj-challenge-setup-field"><span>Plan length</span><ThemeSelect label="Plan length" disabled={state.settingsLocked} value={setup.levelCount} onChange={event=>setSetup({...setup,levelCount:event.target.value})}>{[10,15,20,30].map(count=><option key={count} value={count}>{count} levels</option>)}</ThemeSelect></div>
      <label>{setup.mode==='adaptive'?'Target (R)':'Risk to reward'}<input className="tj-input" type="number" min="0.01" step="0.01" disabled={state.settingsLocked} value={setup.reward} onChange={event=>setSetup({...setup,reward:event.target.value,mode:setup.mode==='streak'&&Number(event.target.value)<=2.8?'risk':setup.mode})}/></label>
      {setup.mode==='adaptive'&&<><label>Risk per trade (%)<input className="tj-input" type="number" min="0.01" max="100" step="0.01" disabled={state.settingsLocked} value={setup.adaptiveRiskPct} onChange={event=>setSetup({...setup,adaptiveRiskPct:event.target.value})}/></label><label>Maximum drawdown (%)<input className="tj-input" type="number" min="0" max="99.99" step="0.01" disabled={state.settingsLocked} value={setup.adaptiveDrawdownPct} onChange={event=>setSetup({...setup,adaptiveDrawdownPct:event.target.value})}/></label></>}
    </div><p id="challenge-live-balance-hint" className="tj-settings-hint">Captured from this account’s live trading balance when this challenge starts. Change the account balance in Account Settings, not here.</p>{setup.mode==='adaptive'&&<p className="tj-settings-hint">Each level targets {Number(setup.adaptiveRiskPct || 0)*Number(setup.reward || 0)}%. A losing trade steps back one level; at Level 1 you remain there. The challenge fails below {fmt(Number(setup.startingBalance || 0)*(1-Number(setup.adaptiveDrawdownPct || 0)/100))}.</p>}{state.settingsLocked&&<p className="tj-challenge-setup-lock">Starting balance, mode, plan length and reward are locked because this challenge has linked trades. Account name, goals and guardrails remain editable.</p>}</section>
    <section className="tj-challenge-setup-section"><h4>Goals</h4><p>Optional targets for this account. Set 0 to turn off.</p><div className="tj-challenge-setup-grid">
      <LinkedChallengeTarget label="Monthly goal" field="monthlyGoalPct" setup={setup} setSetup={setSetup} currency={account.baseCurrency}/>
      <LinkedChallengeTarget label="Yearly goal" field="yearlyGoalPct" setup={setup} setSetup={setSetup} currency={account.baseCurrency}/>
    </div></section>
    <section className="tj-challenge-setup-section"><h4>Risk Guardrails</h4><p>Loss caps pause trading for this account only. Set 0 to turn off.</p><div className="tj-challenge-setup-grid">
      <LinkedChallengeTarget label="Daily loss limit" field="dailyLossLimitPct" setup={setup} setSetup={setSetup} currency={account.baseCurrency} limit/>
      <LinkedChallengeTarget label="Monthly loss limit" field="monthlyLossLimitPct" setup={setup} setSetup={setSetup} currency={account.baseCurrency} limit/>
    </div></section></div><footer>
      <button type="button" className="tj-icon-btn tj-challenge-setup-delete" aria-label={deleting?'Deleting challenge':'Delete challenge'} title="Delete challenge" disabled={deleting || savingSetup} onClick={async()=>{setDeleting(true);try{if(await onDelete())setSetup(null);}finally{setDeleting(false);}}}><Trash2 size={18}/></button><span/>
      <button type="button" className="tj-btn-outline" aria-label="Cancel" title="Cancel" disabled={deleting || savingSetup} onClick={()=>setSetup(null)}>Cancel</button>
      <button type="button" className="tj-btn-primary" aria-label={savingSetup?'Saving challenge':'Save challenge'} title="Save challenge" disabled={deleting || savingSetup || !setup.name.trim() || !(Number(setup.startingBalance)>0)} onClick={saveSetup}><Save size={16}/>{savingSetup?'Saving…':'Save changes'}</button>
    </footer></section></div>}
    {celebrating&&<ChallengeCelebration accountName={account.name} totalLevels={plan.length} startingBalance={challengeBalance} finalBalance={life.liveBalance} tradingPnl={challengeTradingPnl} currency={account.baseCurrency || 'USD'} onViewJourney={()=>{setCelebrating(false);jumpToActive();}} onClose={()=>setCelebrating(false)}/>}
  </article>;
}
// A deposit can place an account at a higher level, but it is never an earned
// trading pass. Keep that state visible without overriding a later pass or
// step-back for the same level.
function challengeLevelVisualState(state,level) {
  const status=state.statuses?.[level] || '';
  if(status==='Pass') return 'passed';
  if(status==='Step back') return 'back';
  if(status==='Jumped' || state.fundingJumps?.[level]) return 'funded';
  if(status==='In progress') return 'progress';
  return 'not-started';
}
function challengeLevelVisualLabel(state,level) {
  return challengeLevelVisualState(state,level)==='funded'
    ? 'Deposit-funded'
    : state.statuses?.[level] || 'Not started';
}

function ChallengeSplitVisual({account,plan,current,state,life,failed,complete,mode,modeName,rewardLabel,reward,adaptive,failureFloor,linked,fmt,expanded,setExpanded,challenge,openSetup,setup,setSetup,saveSetup,savingSetup,deleting,setDeleting,onDelete,locked,settingsLocked}) {
  const [tab,setTab]=useState('plan');
  const [range,setRange]=useState('1-10');
  const [selected,setSelected]=useState(current.level);
  const [rulesOpen,setRulesOpen]=useState(false);
  const rulesMenuRef=useRef(null);
  const [showSizing,setShowSizing]=useState(true);
  useEffect(()=>{if(expanded)setSelected(current.level);},[expanded,current.level]);
  const passed=Object.values(state.statuses || {}).filter(status=>status==='Pass'||status==='Jumped').length;
  const funded=Object.values(state.statuses || {}).filter(status=>status==='Jumped').length;
  const milestone=plan[Math.min(Math.ceil(plan.length / 2)-1,plan.length-1)];
  const levelRanges=Array.from({length:Math.ceil(plan.length/10)},(_,index)=>{
    const start=index*10+1;
    const end=Math.min(plan.length,start+9);
    return {key:`${start}-${end}`,label:`Levels ${start}–${end}`,start,end};
  });
  const shown=range==='all'?plan:plan.filter(row=>{
    const [start,end]=range.split('-').map(Number);
    return row.level>=start&&row.level<=end;
  });
  const selectedRow=plan.find(row=>row.level===selected) || current;
  const visualState=level=>challengeLevelVisualState(state,level);
  const visualLabel=level=>challengeLevelVisualLabel(state,level);
  const selectStatus=(level,status)=>challenge.setStatus(level,status==='passed'?'Pass':status==='progress'?'In progress':status==='back'?'Step back':'');
  const levelRiskRate=row=>row.start?row.risk/row.start:0;
  const close=()=>setExpanded(false);
  const open=()=>setExpanded(true);
  useEffect(()=>{
    if(!rulesOpen)return undefined;
    const dismiss=event=>{if(!rulesMenuRef.current?.contains(event.target))setRulesOpen(false);};
    const escape=event=>{if(event.key==='Escape')setRulesOpen(false);};
    document.addEventListener('pointerdown',dismiss);
    document.addEventListener('keydown',escape);
    return()=>{document.removeEventListener('pointerdown',dismiss);document.removeEventListener('keydown',escape);};
  },[rulesOpen]);
  return <article className={`tj-challenge-split ${expanded?'is-open':''}`}>
    <header
      className="tj-cs-header tj-cs-card"
      role="button"
      tabIndex={0}
      aria-expanded={expanded}
      aria-label={`${expanded?'Collapse':'Expand'} ${account.name} compounding plan`}
      onClick={()=>setExpanded(value=>!value)}
      onKeyDown={event=>{
        if(event.key==='Enter'||event.key===' '){
          event.preventDefault();
          setExpanded(value=>!value);
        }
      }}
    >
      <div className="tj-cs-header-main"><h2>{account.name}</h2><span>{modeName}</span>{rewardLabel&&<span>{rewardLabel}</span>}<span>{plan.length} levels</span></div>
      <div className="tj-cs-header-actions"><div className="tj-cs-rules-menu" ref={rulesMenuRef} onClick={event=>event.stopPropagation()} onKeyDown={event=>event.stopPropagation()}><button type="button" className="tj-cs-rule-link" aria-expanded={rulesOpen} aria-haspopup="dialog" onClick={()=>setRulesOpen(value=>!value)}>Rules <ChevronDown size={14} aria-hidden="true"/></button>{rulesOpen&&<ChallengeRulesPopover mode={mode} stepBack={state.automation?.adaptiveStepBack} onClose={()=>setRulesOpen(false)}/>}</div><b className={failed?'is-failed':complete?'is-complete':'is-active'}>{failed?'Failed':complete?'Complete':'Active'}</b><button type="button" className="tj-cs-settings" onClick={event=>{event.stopPropagation();openSetup();}}><Settings size={15}/>Settings</button></div>
    </header>
    {failed&&<p className="tj-cs-alert">Challenge is paused. Live capital is below {fmt(failureFloor)}.</p>}
    <div className="tj-cs-layout">
      <aside className="tj-cs-summary" onClick={event=>{if(!expanded&&!event.target.closest('button'))open();}}>
        <section className="tj-cs-card tj-cs-progress">
          <div className="tj-cs-row"><div><small>CHALLENGE PROGRESS</small><h3>{complete?'Complete':`Level ${current.level}`} <em>of {plan.length}</em></h3></div><div className="tj-cs-current-level"><small>THIS LEVEL</small><strong>{fmt(current.start)} → {fmt(current.end)}</strong></div></div>
                <div className="tj-cs-segments" aria-label={`Level ${current.level} of ${plan.length}`}>{plan.map(row=><i key={row.level} className={`${visualState(row.level)==='passed'?'is-passed':''} ${visualState(row.level)==='funded'?'is-funded':''} ${(visualState(row.level)==='progress'||(row.level===current.level&&visualState(row.level)==='not-started'))?'is-progress':''} ${row.level===current.level?'is-current':''} ${expanded&&row.level===selected?'is-selected':''}`}/>)}</div>
          <div className="tj-cs-ticks"><span>1</span><span>{milestone.level}</span><span>{plan.length}</span></div>
          <p>{passed} of {plan.length} levels reached{funded?` · ${funded} deposit-funded`:''}</p>
        </section>
        <div className="tj-cs-money"><section className="tj-cs-card"><small>AVAILABLE TRADING CAPITAL</small><strong>{fmt(life.liveBalance)}</strong></section><section className="tj-cs-card"><small>FULL CHALLENGE TARGET</small><strong>{fmt(plan.at(-1).end)}</strong></section></div>
        <div className="tj-cs-stats">
          <CsStat label="RISK AT LEVEL START" value={fmt(current.risk)} tone="danger"/><CsStat label="PROFIT TARGET" value={complete?'—':fmt(state.currentProfitTarget ?? current.profit)} tone="success"/><CsStat label={adaptive?'MAX DRAWDOWN':'LOSS STREAK'} value={adaptive?`${state.automation?.adaptiveDrawdownPct ?? 10}%`:state.lossStreak||0}/><CsStat label="TRADES TAKEN" value={linked}/><CsStat label="STEP-BACKS" value={state.stepBacks||0}/>
        </div>
        {!expanded&&<button type="button" className="tj-cs-open" onClick={open}><span>Compounding plan <em>{plan.length} levels · Milestone at level {milestone.level} · {fmt(milestone.end)}</em></span>›</button>}
      </aside>
      {expanded&&<section className="tj-cs-plan tj-cs-card" aria-label="Compounding plan">
        <div className="tj-cs-plan-head"><div className="tj-cs-tabs"><button type="button" className={tab==='plan'?'is-selected':''} onClick={()=>setTab('plan')}>Compounding plan</button><button type="button" className={tab==='list'?'is-selected':''} onClick={()=>setTab('list')}>Level list view</button></div><span>Milestone at level {milestone.level} · {fmt(milestone.end)}</span></div>
        {tab==='list'?<LevelListView plan={plan} shown={shown} selected={selected} setSelected={setSelected} current={current} state={state} levelRiskRate={levelRiskRate} reward={reward} fmt={fmt} locked={locked} settingsLocked={settingsLocked} selectStatus={selectStatus} showSizing={showSizing} setShowSizing={setShowSizing} levelRanges={levelRanges} range={range} setRange={setRange}/>:<>
          <p className="tj-cs-lede">One step at a time, build the life you once only imagined.</p>
          <div className="tj-cs-plan-stats"><CsStat label="LEVELS" value={plan.length}/><CsStat label="PASSED" value={passed}/><CsStat label="CURRENTLY ACTIVE" value={`Level ${current.level}`} tone="amber"/><CsStat label="PLANNED FINAL BALANCE" value={fmt(plan.at(-1).end)} tone="success"/></div>
          <div className="tj-cs-plan-controls"><div>{levelRanges.map(({key,label})=><button type="button" key={key} className={range===key?'is-selected':''} onClick={()=>setRange(key)}>{label}</button>)}{levelRanges.length>1&&<button type="button" className={range==='all'?'is-selected':''} onClick={()=>setRange('all')}>All {plan.length}</button>}</div><button type="button" onClick={()=>{setSelected(current.level);const activeRange=levelRanges.find(({start,end})=>current.level>=start&&current.level<=end);setRange(activeRange?.key||'all');}}>Go to current level ↓</button></div>
          <div className="tj-cs-nodes">{shown.map(row=><button key={row.level} type="button" className={`${row.level===current.level?'is-current':''} ${row.level===selected?'is-selected':''} ${visualState(row.level)}`} onClick={()=>setSelected(row.level)}>{row.level}</button>)}</div>
          <div className="tj-cs-detail"><div><div className="tj-cs-row"><h3>Level {selectedRow.level}</h3><b className={`tj-cs-status ${visualState(selectedRow.level)}`}>{visualLabel(selectedRow.level)}</b></div>{visualState(selectedRow.level)==='funded'&&<p className="tj-cs-funded-note">Deposit-funded jump — this level was not passed by trading.</p>}<div className="tj-cs-balance-pair"><div><small>Balance at start</small><strong>{fmt(selectedRow.start)}</strong></div><i>×{(selectedRow.start?selectedRow.end/selectedRow.start:0).toFixed(2)}</i><div><small>Balance at target</small><strong>{fmt(selectedRow.end)}</strong></div></div><div className="tj-cs-detail-tiles"><CsStat label="RISK" value={fmt(selectedRow.risk)} tone="danger" sub={`${(levelRiskRate(selectedRow)*100).toFixed(2)}% of balance`}/><CsStat label="PROFIT TARGET" value={fmt(selectedRow.profit)} tone="success" sub={`${reward}R reward`}/><CsStat label="GROWTH THIS LEVEL" value={`+${(selectedRow.start?((selectedRow.end-selectedRow.start)/selectedRow.start)*100:0).toFixed(0)}%`} sub={`×${(selectedRow.start?selectedRow.end/selectedRow.start:0).toFixed(2)}`}/></div><b className="tj-cs-section-title">Status</b><div className="tj-cs-statuses">{[['','Not started'],['In progress','In progress'],['Pass','Passed'],['Step back','Step back']].map(([value,label])=><button type="button" key={label} className={state.statuses?.[selectedRow.level]===value?'is-selected':''} onClick={()=>selectStatus(selectedRow.level,value==='Pass'?'passed':value==='In progress'?'progress':value==='Step back'?'back':'not-started')} disabled={locked||settingsLocked}>{label}</button>)}</div></div><div><b className="tj-cs-section-title">Notes</b><textarea key={selectedRow.level} defaultValue={state.notes?.[selectedRow.level]||''} onBlur={event=>challenge.setNote(selectedRow.level,event.target.value)} placeholder="Add a note about this level"/><b className="tj-cs-section-title">Sizing details</b><dl><div><dt>Risk percentage</dt><dd>{selectedRow.riskPct.toFixed(2)}%</dd></div><div><dt>Reward ratio</dt><dd>{reward}R</dd></div><div><dt>Profit percentage</dt><dd>{selectedRow.profitPct.toFixed(2)}%</dd></div><div><dt>Stop loss</dt><dd>{selectedRow.sl.toFixed(2)}</dd></div><div><dt>Take profit</dt><dd>{selectedRow.tp}</dd></div><div><dt>Lot size</dt><dd>{selectedRow.lots.toFixed(2)} lots</dd></div></dl></div></div>
        </>}
      </section>}
    </div>
    {setup&&<ChallengeSplitSettingsModal setup={setup} setSetup={setSetup} account={account} locked={settingsLocked} saving={savingSetup} deleting={deleting} onCancel={()=>setSetup(null)} onSave={saveSetup} onDelete={async()=>{setDeleting(true);try{if(await onDelete())setSetup(null);}finally{setDeleting(false);}}}/>} 
  </article>;
}
function CsStat({label,value,tone='',sub}) { return <div className={`tj-cs-stat ${tone}`}><small>{label}</small><strong>{value}</strong>{sub&&<em>{sub}</em>}</div>; }
function LevelListView({plan,shown,selected,setSelected,current,state,levelRiskRate,reward,fmt,locked,settingsLocked,selectStatus,showSizing,setShowSizing,levelRanges,range,setRange}) {
  const selectedRow=plan.find(row=>row.level===selected) || current;
  const status=state.statuses?.[selectedRow.level] || '';
  const visualState=level=>challengeLevelVisualState(state,level);
  const visualLabel=level=>challengeLevelVisualLabel(state,level);
  const classFor=row=>['tj-cs-level-node',row.level===current.level&&'is-current',row.level===selected&&'is-selected',visualState(row.level)].filter(Boolean).join(' ');
  return <div className="tj-cs-level-list">
    <p className="tj-cs-lede">Review each level’s sizing and progress without adding level notes.</p>
    <div className="tj-cs-plan-controls tj-cs-list-controls"><div>{levelRanges.map(({key,label})=><button type="button" key={key} className={range===key?'is-selected':''} onClick={()=>setRange(key)}>{label}</button>)}{levelRanges.length>1&&<button type="button" className={range==='all'?'is-selected':''} onClick={()=>setRange('all')}>All {plan.length}</button>}</div><button type="button" className={showSizing?'is-selected':''} aria-pressed={showSizing} onClick={()=>setShowSizing(value=>!value)}>{showSizing?'✓ ':''}Sizing check</button></div>
    <div className="tj-cs-nodes tj-cs-level-nodes">{shown.map(row=><button key={row.level} type="button" className={classFor(row)} onClick={()=>setSelected(row.level)}><span>{row.level}</span><small>{row.level===current.level?'Current':visualLabel(row.level)}</small></button>)}</div>
    <section className="tj-cs-list-detail">
      <div className="tj-cs-list-overview"><div className="tj-cs-row"><h3>Level {selectedRow.level}</h3><b className={['tj-cs-status',visualState(selectedRow.level)].join(' ')}>{visualLabel(selectedRow.level)}</b></div>{visualState(selectedRow.level)==='funded'&&<p className="tj-cs-funded-note">Deposit-funded jump — this level was not passed by trading.</p>}<div className="tj-cs-balance-pair"><div><small>Balance at start</small><strong>{fmt(selectedRow.start)}</strong></div><i>×{(selectedRow.start?selectedRow.end/selectedRow.start:0).toFixed(2)}</i><div><small>Balance at target</small><strong>{fmt(selectedRow.end)}</strong></div></div><b className="tj-cs-section-title">Status</b><div className="tj-cs-statuses">{[['','Not started'],['In progress','In progress'],['Pass','Passed'],['Step back','Step back']].map(([value,label])=><button type="button" key={label} className={status===value?'is-selected':''} onClick={()=>selectStatus(selectedRow.level,value==='Pass'?'passed':value==='In progress'?'progress':value==='Step back'?'back':'not-started')} disabled={locked||settingsLocked}>{label}</button>)}</div></div>
      <div className="tj-cs-list-sizing"><div className="tj-cs-row"><h3>Sizing check</h3><button type="button" className={showSizing?'is-selected':''} aria-pressed={showSizing} onClick={()=>setShowSizing(value=>!value)}>{showSizing?'On':'Off'}</button></div>{showSizing?<dl><div><dt>Risk percentage</dt><dd>{selectedRow.riskPct.toFixed(2)}%</dd></div><div><dt>Reward ratio</dt><dd>{reward}R</dd></div><div><dt>Profit percentage</dt><dd>{selectedRow.profitPct.toFixed(2)}%</dd></div><div><dt>Stop loss</dt><dd>{selectedRow.sl.toFixed(2)}</dd></div><div><dt>Take profit</dt><dd>{selectedRow.tp}</dd></div><div><dt>Lot size</dt><dd>{selectedRow.lots.toFixed(2)} lots</dd></div></dl>:<p>Sizing details are hidden. Turn the check on to review this level’s values.</p>}</div>
    </section>
  </div>;
}
function ChallengeSplitSettingsModal({setup,setSetup,account,locked,saving:savingSetup,deleting,onCancel,onSave,onDelete}) {
  const modeLocked = locked;
  return <div className="tj-modal-overlay tj-modal-overlay-centered" onMouseDown={event=>{if(event.target===event.currentTarget&&!savingSetup&&!deleting)setSetup(null);}} role="dialog" aria-modal="true" aria-label="Challenge settings">
    <section className="tj-panel tj-challenge-setup">
      <header><div><small>EDIT CHALLENGE SETUP</small><h3>{account.name}</h3></div></header>
      <div className="tj-challenge-setup-body">
        <section className="tj-challenge-setup-section"><h4>Account & plan</h4><div className="tj-challenge-setup-grid">
          <label>Account name<input className="tj-input" value={setup.name} onChange={event=>setSetup({...setup,name:event.target.value})}/></label>
          <label>Challenge starting balance<input className="tj-input" value={setup.startingBalance} readOnly/></label>
          <label>Mode<ThemeSelect label="Challenge mode" disabled={modeLocked} value={setup.mode} onChange={event=>setSetup({...setup,mode:event.target.value})}><option value="risk">Mode 1 — Risk Limit</option><option value="streak" disabled={Number(setup.reward)<=2.8}>Mode 2 — Two-Loss Streak</option><option value="adaptive">Mode 3 — Adaptive Balance</option></ThemeSelect></label>
          <label>Plan length<ThemeSelect label="Plan length" disabled={modeLocked} value={setup.levelCount} onChange={event=>setSetup({...setup,levelCount:event.target.value})}>{[10,15,20,30].map(value=><option key={value} value={value}>{value} levels</option>)}</ThemeSelect></label>
          <label>{setup.mode==='adaptive'?'Target (R)':'Risk to reward'}<input className="tj-input" type="number" min="0.01" step="0.01" disabled={modeLocked} value={setup.reward} onChange={event=>setSetup({...setup,reward:event.target.value,mode:setup.mode==='streak'&&Number(event.target.value)<=2.8?'risk':setup.mode})}/></label>
          {setup.mode==='adaptive'&&<><label>Risk per trade (%)<input className="tj-input" type="number" min="0.01" max="100" step="0.01" disabled={modeLocked} value={setup.adaptiveRiskPct} onChange={event=>setSetup({...setup,adaptiveRiskPct:event.target.value})}/></label><label>Maximum drawdown (%)<input className="tj-input" type="number" min="0" max="99.99" step="0.01" disabled={modeLocked} value={setup.adaptiveDrawdownPct} onChange={event=>setSetup({...setup,adaptiveDrawdownPct:event.target.value})}/></label></>}
        </div></section>
        <section className="tj-challenge-setup-section"><h4>Goals</h4><div className="tj-challenge-setup-grid"><LinkedChallengeTarget label="Monthly goal" field="monthlyGoalPct" setup={setup} setSetup={setSetup} currency={account.baseCurrency}/><LinkedChallengeTarget label="Yearly goal" field="yearlyGoalPct" setup={setup} setSetup={setSetup} currency={account.baseCurrency}/></div></section>
        <section className="tj-challenge-setup-section"><h4>Risk Guardrails</h4><div className="tj-challenge-setup-grid"><LinkedChallengeTarget label="Daily loss limit" field="dailyLossLimitPct" setup={setup} setSetup={setSetup} currency={account.baseCurrency} limit/><LinkedChallengeTarget label="Monthly loss limit" field="monthlyLossLimitPct" setup={setup} setSetup={setSetup} currency={account.baseCurrency} limit/></div></section>
      </div>
      <footer><button type="button" className="tj-icon-btn tj-challenge-setup-delete" onClick={onDelete} disabled={savingSetup||deleting}><Trash2 size={18}/></button><span/><button type="button" className="tj-btn-outline" onClick={onCancel} disabled={savingSetup||deleting}>Cancel</button><button type="button" className="tj-btn-primary" onClick={onSave} disabled={savingSetup||deleting||!setup.name.trim()}><Save size={16}/>{savingSetup?'Saving…':'Save changes'}</button></footer>
    </section>
  </div>;
}

function LevelRail({plan,statuses,currentLevel,onSelect}) {
  return <div className="tj-challenge-level-rail" style={{'--level-count':plan.length}} aria-label="Challenge level progress">{plan.map(row=><div key={row.level}><button type="button" aria-label={'View level '+row.level} aria-current={row.level===currentLevel?'step':undefined} className={[statuses?.[row.level]==='Pass'?'is-passed':'',[10,20,30].includes(row.level)?'is-milestone':'',row.level===currentLevel?'is-current':''].join(' ')} onClick={()=>onSelect(row.level)}/><span aria-hidden="true" className={["tj-phone-level-segment",statuses?.[row.level]==="Pass"?"is-passed":"",[10,20,30].includes(row.level)?"is-milestone":"",row.level===currentLevel?"is-current":""].join(" " )}/><small>{row.level===1||[10,20,30].includes(row.level)?row.level:''}</small></div>)}</div>;
}
function LinkedChallengeTarget({label,field,setup,setSetup,currency='USD',limit=false}) {
  const base=Number(setup.startingBalance) || 0;
  const amount=setup[`${field}Amount`] ?? targetAmount(setup[field],base);
  return <div className="tj-challenge-linked-target">
    <label>{label} (%)<input className="tj-input" type="number" min="0" max={limit?100:undefined} step="0.01" value={setup[field]} onChange={event=>setSetup(current=>changeSetupTarget(current,field,event.target.value,'percentage'))}/></label>
    <label>{label} ({currency})<input className="tj-input" type="number" min="0" max={limit?base:undefined} step="0.01" value={amount} onChange={event=>setSetup(current=>changeSetupTarget(current,field,event.target.value,'amount'))}/></label>
  </div>;
}

// Shown when an account has no challenge yet. Starting always opens the setup window.
function ChallengeEmpty({startable,onStart,phone}) {
  return <section className={phone?'tj-mc6-empty':'ch2-card ch2-empty'} aria-label="No challenge yet">
    <span className="ch2-empty-ic"><Trophy size={26}/></span>
    <h3>No challenge yet</h3>
    <p>Pick a mode, a plan length and a reward, and the app builds your level-by-level ladder from your live balance.</p>
    {startable.length>0 ? <div className="ch2-empty-go">{startable.map(item=><button type="button" key={item.id||'main'} className="ch2-btn is-pri" onClick={()=>onStart(item)}><Plus size={15}/>Start {startable.length>1?item.name:'a challenge'}</button>)}</div> : <p className="ch2-note">Add funds to this account to start a challenge.</p>}
  </section>;
}


function AdaptiveDeposit({account,record,fmt,balance}) {
  const dialog=useRef(null);
  const pending=useRef(false);
  const [amount,setAmount]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const value=Number(amount);
  const valid=Number.isFinite(value) && value>0 && Number.isSafeInteger(Math.round(value*100));
  const submit=async event=>{
    event.preventDefault();
    if (pending.current || !valid) return;
    pending.current=true;
    setBusy(true);
    setError('');
    try {
      if (await record(value)) {
        dialog.current?.close();
        setAmount('');
      } else setError('Deposit not confirmed. Check Finance before trying again.');
    } catch {
      setError('Could not confirm the deposit. Check Finance before trying again.');
    } finally {
      pending.current=false;
      setBusy(false);
    }
  };
  return <>
    <button type="button" className="ch2-btn" aria-haspopup="dialog" onClick={()=>{setError('');dialog.current.showModal();}}>Add funds</button>
    <dialog ref={dialog} className="tj-adaptive-deposit" aria-label="Add funds" onCancel={e=>{if(busy)e.preventDefault();}}>
      <form onSubmit={submit}>
        <h3>Add funds · {account.name}</h3>
        <label>Amount ({account.baseCurrency || 'USD'})
          <input className="tj-input" type="number" inputMode="decimal" min="0.01" step="0.01" required disabled={busy} value={amount} onChange={e=>setAmount(e.target.value)}/>
        </label>
        <p>{fmt(balance)} → {fmt(valid ? balance+value : balance)}</p>
        <p>This records a deposit in Finance. Your level and trading profit stay the same.</p>
        {error && <p role="alert">{error}</p>}
        <footer><button type="button" disabled={busy} onClick={()=>dialog.current.close()}>Cancel</button>
          <button type="submit" disabled={busy || !valid}>{busy?'Saving…':'Record deposit'}</button></footer>
      </form>
    </dialog>
  </>;
}
