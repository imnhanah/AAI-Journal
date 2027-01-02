import { normaliseProfilePalettes } from './siteTheme.js';
import {LOCAL_IMAGE_WARNING} from './imagePolicy.js';
import { createPortal } from 'react-dom';
import { Component, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {ConfirmationContext, useAlert, useConfirmation, usePrompt} from './ConfirmationDialog.jsx';
import {useNavStep} from './useBackNavigation.js';
import {useStepMotion} from './MobilePageStage.jsx';
import { ArrowRight, Bold, ChevronRight, ClipboardCheck, Eye, Focus, Heading1, Heading2, Heading3, ImagePlus, Italic, LayoutGrid, List, ListOrdered, Minus, Quote, Redo2, RemoveFormatting, ShieldCheck, Strikethrough, Underline as UnderlineIcon, Undo2, Unlink, Upload } from 'lucide-react';
import { ArrowDown, ArrowUp, GripVertical, ArrowLeftRight, BarChart3, CircleX, FlaskConical, Infinity as InfinityIcon, Play, RefreshCw, Shuffle, Sparkles, Target, TrendingUp, Wrench } from 'lucide-react';
import { Archive, ArrowLeft, Moon, Sun, BookOpen, Check, ChevronDown, Copy, Download, FileText, Image as ImageIcon, Link2, Maximize2, Network, Pin, Plus, Search, Star, Trash2, X, LayoutTemplate, LibraryBig, MoreHorizontal, NotebookTabs, SlidersHorizontal, FolderOpen, Clock3 } from 'lucide-react';
import './caseStudyLibrary.css';
import './caseStudyLibraryRedesign.css';
import './caseStudyEditor.css';
import './desktopCaseStudies.css';
import ChartViewer from './ChartViewer.jsx';
import CaseStudyConnectionsExplorer from './CaseStudyConnectionsExplorer.jsx';
import CaseStudyBacktest, { BacktestSummaryRow } from './CaseStudyBacktest.jsx';
import { emptyBacktest } from './caseStudyBacktest.js';
import RichDocumentEditor, { insertImageInView } from './RichDocumentEditor.jsx';
import { addEvidenceRecords, attachDocumentImageEvidence, caseStudyBackup, linkEvidence, linkRelatedStudy, mergeCaseStudyWorkspace, normaliseCaseStudyWorkspace, unlinkEvidence, validateEvidenceImage } from './caseStudyWorkspace.js';
import { CASE_STUDY_CONNECTION_GROUPS, CASE_STUDY_CONNECTION_RELATIONSHIPS, CaseStudyConnectionError, caseStudyConnectionSuggestions, caseStudyConnectionsForStudy, createCaseStudyConnection, isDirectionalCaseStudyRelationship, removeCaseStudyConnection, removeConnectionsForCaseStudy, updateCaseStudyConnection } from './caseStudyConnections.js';
import { reportCaseStudyImageDecodeFailure, useEvidenceImageUrl } from './caseStudyEvidenceImages.js';
import { isDocumentImageReference, readCaseStudyDocumentImage } from './caseStudyDocumentImages.js';
import { activeEvidenceId as resolveActiveEvidenceId, outlineHasVirtualEvidence } from './caseStudyPresentation.js';
import { emptyRichDocument, isSafeLink, migrateSectionRichDocument, patchSectionRichDocument, richDocumentFromSections, richDocumentText } from './studyRichDocument.js';
import { auditRecoveredCaseStudyBackup, auditRecoveredCaseStudyWorkspace } from './recoveredCaseStudyIntegrity.js';
import {continuingCaseStudies, filterCaseStudies, pinnedCaseStudies, sortCaseStudies, studyInstruments, studyTags} from './caseStudyLibraryView.js';
import {caseStudyDraftError, createCaseStudyDraft, hasCaseStudyDraftChanges, initialCaseStudyDraft} from './caseStudyCreation.js';
import { REVIEW_STEPS, normaliseCaseStudyReview, patchStudyReview, reviewReadiness } from './caseStudyReview.js';
import { clearCaseStudyNavigation, readCaseStudyNavigation, writeCaseStudyNavigation } from './caseStudyNavigation.js';
import { evidenceImageReference, resolveCaseStudyCover } from './caseStudyCover.js';
import { applyVerifiedCaseStudyImageReferences, caseStudySharedImageIntegration, isCaseStudySharedImageReference } from './caseStudySharedImageIntegration.js';
import { resolveJournalMembership } from './membership.js';
import { BUILT_IN_CASE_STUDY_TEMPLATES, applyTemplateToStudy, templateSectionNames, templateSections } from './caseStudyTemplates.js';
import CaseStudyV8Toolbar from './CaseStudyV8Toolbar.jsx';
import { caseStudyV8Preview } from './caseStudyRichFormat.js';
import { isLocalJournal } from './localJournalDb.js';
import { caseStudyReconciliationCounts, createCaseStudyReconciliationProposal } from './caseStudyReconciliation.js';

const now = () => new Date().toISOString();
// Dialogs render into the app root: a transformed ancestor (the tab body animation) would otherwise trap position:fixed and push them off screen.
const cs2Portal = (node) => typeof document === 'undefined' ? node : createPortal(node, document.querySelector('.tj-root') || document.body);
const CaseStudyImageOwnerContext = createContext('');
const useCaseStudyEvidenceImage = (item, options={}) => {
  const ownerUserId = useContext(CaseStudyImageOwnerContext);
  return useEvidenceImageUrl(evidenceImageReference(item), { userId: ownerUserId, cloudRef: item?.cloudRef || '',localOnly:item?.localOnly===true,...options });
};
const uid = (prefix) => globalThis.crypto?.randomUUID?.() || `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
const NOTEBOOKS = [
  ['structure', 'Market Structure'], ['liquidity', 'Liquidity'], ['entries', 'Entries & Setups'],
  ['risk', 'Risk Management'], ['psychology', 'Trading Psychology'], ['playbook', 'My Strategy Playbook'],
  ['lessons', 'Trade Lessons'], ['notes', 'Personal Notes'],
];
const TEMPLATES = BUILT_IN_CASE_STUDY_TEMPLATES;
const STATUSES = ['Draft', 'Researching', 'Needs validation', 'Validated'];
const baseWorkspace = () => ({
  notebooks: NOTEBOOKS.map(([id, name]) => ({ id, name, builtIn:true })),
  studies: [], evidence: [], personalTemplates: [], settings:{ view:'grid', query:'', status:'All', notebook:'All', instrument:'All', tag:'All' },
});
const normalise = (raw) => ({
  ...baseWorkspace(),
  ...(raw && typeof raw === 'object' ? raw : {}),
  notebooks: Array.isArray(raw?.notebooks) ? raw.notebooks : baseWorkspace().notebooks,
  studies: normaliseCaseStudyWorkspace(raw).studies,
  evidence: normaliseCaseStudyWorkspace(raw).evidence,
  personalTemplates: normaliseCaseStudyWorkspace(raw).personalTemplates,
  settings: { ...baseWorkspace().settings, ...(raw?.settings || {}) },
});
const studyTitle = (study) => study.title?.trim() || 'Untitled study';
const connectionRelationship = id => CASE_STUDY_CONNECTION_RELATIONSHIPS.find(item=>item.id===id) || null;
const connectionLabel = id => connectionRelationship(id)?.label || 'Related to';
const dateLabel = (value) => value ? new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric'}).format(new Date(value)) : 'Not saved';
const CASE_STUDY_PANEL_WIDTH_KEY='aai-case-study-editor-panel-width';
const CASE_STUDY_PANEL_MIN_WIDTH=320;
const CASE_STUDY_PANEL_DEFAULT_WIDTH=360;
const CASE_STUDY_PANEL_MAX_WIDTH=480;
const clampCaseStudyPanelWidth = value => {
  const numeric=Number(value);
  return Number.isFinite(numeric) ? Math.max(CASE_STUDY_PANEL_MIN_WIDTH,Math.min(CASE_STUDY_PANEL_MAX_WIDTH,numeric)) : CASE_STUDY_PANEL_DEFAULT_WIDTH;
};
const readCaseStudyPanelWidth = () => {
  if (typeof window==='undefined') return 360;
  try {
    const stored=window.localStorage.getItem(CASE_STUDY_PANEL_WIDTH_KEY);
    const width=stored===null ? CASE_STUDY_PANEL_DEFAULT_WIDTH : clampCaseStudyPanelWidth(stored);
    // Old preferences predate the current 320px minimum. Persist the repaired
    // value so every later load and drag begins from the same valid width.
    if (stored!==null && String(width)!==stored) window.localStorage.setItem(CASE_STUDY_PANEL_WIDTH_KEY,String(width));
    return width;
  } catch { return CASE_STUDY_PANEL_DEFAULT_WIDTH; }
};
const writeCaseStudyPanelWidth = value => { try { window.localStorage.setItem(CASE_STUDY_PANEL_WIDTH_KEY,String(value)); } catch {} };
class ChartViewerBoundary extends Component { constructor(props){super(props);this.state={error:false};} static getDerivedStateFromError(){return {error:true};} componentDidCatch(error){console.error('Case Study chart viewer failed to render.', error);} render(){return this.state.error ? <main className="cv"><header><button onClick={this.props.onBack}><ArrowLeft/>Evidence</button></header><p className="cv-error">The chart viewer could not open this evidence safely. Return to the study and check the evidence image.</p></main> : this.props.children;} }
class RichDocumentBoundary extends Component {
  constructor(props) { super(props); this.state = { error:false }; }
  static getDerivedStateFromError() { return { error:true }; }
  render() {
    if (!this.state.error) return this.props.children;
    return <div className="cse-writing rde-protected"><p role="alert">The document editor could not open safely. This section is protected from changes.</p><p className="rde-protected-text">{this.props.value || ''}</p></div>;
  }
}

function CaseStudyDropdown({id,label,value,options,onChange,openId,setOpenId,className='',align='start'}) {
  const rootRef=useRef(null);
  const triggerRef=useRef(null);
  const listRef=useRef(null);
  const menuRef=useRef(null);
  const open=openId===id;
  const selectedIndex=Math.max(0,options.findIndex(option=>option.value===value));
  const [activeIndex,setActiveIndex]=useState(selectedIndex);
  const [placement,setPlacement]=useState('down');
  const [resolvedAlign,setResolvedAlign]=useState(align);
  const selected=options[selectedIndex] || options[0];
  const close=(restoreFocus=false)=>{
    setOpenId(current=>current===id?null:current);
    if(restoreFocus) queueMicrotask(()=>triggerRef.current?.focus());
  };
  const choose=(option)=>{
    onChange(option.value);
    close(true);
  };
  useEffect(()=>{
    if(!open)return undefined;
    setActiveIndex(selectedIndex);
    const position=()=>{
      const bounds=menuRef.current?.getBoundingClientRect();
      if(!bounds)return;
      setResolvedAlign(current=>bounds.right>window.innerWidth-12?'end':bounds.left<12?'start':current);
      setPlacement(bounds.bottom>window.innerHeight-12&&bounds.top>window.innerHeight-bounds.bottom?'up':'down');
    };
    const frame=window.requestAnimationFrame(()=>{listRef.current?.focus();position();});
    const outside=(event)=>{if(!rootRef.current?.contains(event.target))close();};
    document.addEventListener('pointerdown',outside);
    window.addEventListener('resize',position);
    return()=>{window.cancelAnimationFrame(frame);document.removeEventListener('pointerdown',outside);window.removeEventListener('resize',position);};
  },[open,selectedIndex]);
  const openWithKeyboard=(event)=>{
    if(!['ArrowDown','ArrowUp','Enter',' '].includes(event.key))return;
    event.preventDefault();
    if(open)return;
    setOpenId(id);
    setActiveIndex(event.key==='ArrowUp'?Math.max(0,options.length-1):selectedIndex);
  };
  const onListKeyDown=(event)=>{
    if(event.key==='Escape'){event.preventDefault();close(true);return;}
    if(event.key==='ArrowDown'){event.preventDefault();setActiveIndex(index=>(index+1)%options.length);return;}
    if(event.key==='ArrowUp'){event.preventDefault();setActiveIndex(index=>(index-1+options.length)%options.length);return;}
    if(event.key==='Home'){event.preventDefault();setActiveIndex(0);return;}
    if(event.key==='End'){event.preventDefault();setActiveIndex(options.length-1);return;}
    if(['Enter',' '].includes(event.key)){event.preventDefault();choose(options[activeIndex]);}
  };
  return <div ref={rootRef} className={`case-library-dropdown ${className}`} data-align={resolvedAlign} data-placement={placement}>
    <button ref={triggerRef} type="button" className="case-library-dropdown__trigger" aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-listbox`} onClick={()=>setOpenId(open?null:id)} onKeyDown={openWithKeyboard}><span>{selected?.label || value}</span><ChevronDown size={15} aria-hidden="true"/></button>
    {open&&<div ref={menuRef} id={`${id}-listbox`} className="case-library-dropdown__menu" role="listbox" aria-label={label} tabIndex={-1} aria-activedescendant={`${id}-option-${activeIndex}`} onKeyDown={onListKeyDown}>{options.map((option,index)=><button key={option.value} id={`${id}-option-${index}`} type="button" role="option" aria-selected={option.value===value} className={`${option.value===value?'is-selected':''}${index===activeIndex?' is-active':''}`} onMouseMove={()=>setActiveIndex(index)} onClick={()=>choose(option)}><span>{option.label}</span>{option.value===value&&<Check size={15} aria-hidden="true"/>}</button>)}</div>}
  </div>;
}

function CaseStudyLoadingShell({profileName}) {
  return <main className="case-library case-library--loading" aria-busy="true" aria-label="Loading Case Study Library">
    <header className="case-library__header">
      <div><p className="case-eyebrow">{profileName} · learning library</p><h1>Case Studies</h1><p>Your research workspace is opening.</p></div>
      <div className="case-header-actions"><span className="case-save-state">Loading saved research…</span></div>
    </header>
    <div className="case-library-layout case-library-loading-layout" aria-hidden="true">
      <aside className="case-library-sidebar"><i/><i/><i/><i/></aside>
      <div className="case-library-content"><section className="case-metrics">{Array.from({length:4},(_,index)=><div className="case-metric case-loading-block" key={index}/>)}</section><section className="case-loading-library"><i/><i/><i/></section></div>
    </div>
  </main>;
}

function CaseStudyLoadState({ libraryState, profileName, onRetryLoad }) {
  const workspace=normalise(libraryState.workspace);
  const integrity=libraryState.workspace ? auditRecoveredCaseStudyWorkspace(libraryState.workspace) : null;
  const backup=libraryState.workspace ? auditRecoveredCaseStudyBackup(libraryState.workspace) : null;
  const isRecovery=libraryState.status === 'recovery';
  const sourceIds=libraryState.sourceIds || [];
  return <main className="case-library case-library--recovery">
    <section className="case-empty" role="alert">
      <BookOpen size={30}/>
      <p className="case-eyebrow">{profileName} · learning library</p>
      <h1>{isRecovery ? 'Recovered legacy data preview' : 'Case Study Library unavailable'}</h1>
      <p>{libraryState.message || 'The Case Study Library could not be loaded.'}</p>
      <button className="case-button case-button--primary" onClick={onRetryLoad}>Retry Load</button>
    </section>
    {(isRecovery || libraryState.workspace) && <section className="case-recovery-preview" aria-label="Read-only Case Study recovery preview">
      <p><strong>Read-only:</strong> saving, creating, editing, evidence changes, and template changes are disabled until the authoritative profile library loads.</p>
      {sourceIds.length > 0 && <p>Recovered from {sourceIds.length} legacy workspace source{sourceIds.length === 1 ? '' : 's'}.</p>}
      <div><strong>{workspace.studies.length}</strong><span> studies</span><strong>{workspace.notebooks.length}</strong><span> notebooks</span><strong>{workspace.evidence.length}</strong><span> evidence items</span></div>
      {integrity && <details className="case-recovery-integrity"><summary>Integrity report: {integrity.valid ? 'all checks passed' : `${integrity.problems.length} issue${integrity.problems.length === 1 ? '' : 's'} found`}</summary><dl><div><dt>Templates</dt><dd>{integrity.counts.templates}</dd></div><div><dt>Evidence placements</dt><dd>{integrity.counts.placements}</dd></div><div><dt>Annotations</dt><dd>{integrity.counts.annotations}</dd></div><div><dt>Board drawings / text</dt><dd>{integrity.counts.boardDrawings} / {integrity.counts.textObjects}</dd></div><div><dt>Section notes / rich documents</dt><dd>{integrity.counts.sectionNotes} / {integrity.counts.richDocuments}</dd></div><div><dt>Captions / observations</dt><dd>{integrity.counts.captions} / {integrity.counts.observations}</dd></div><div><dt>Backup readiness</dt><dd>{backup?.valid ? `ready (${backup.descriptorCount} legacy source descriptor${backup.descriptorCount === 1 ? '' : 's'})` : 'needs review'}</dd></div></dl>{!integrity.valid && <ul>{integrity.problems.map((problem,index) => <li key={`${problem.kind}-${problem.studyId || ''}-${problem.id || ''}-${index}`}>{problem.kind.replaceAll('-', ' ')}</li>)}</ul>}<p>This report is read-only and does not include note content.</p></details>}
      {workspace.studies.length > 0 && <ul>{workspace.studies.map(study => <li key={study.id}><strong>{studyTitle(study)}</strong><span>Read-only recovered study</span></li>)}</ul>}
      {!workspace.studies.length && <p>No legacy studies were found in the available sources.</p>}
    </section>}
  </main>;
}

function CaseStudyRecoveryLibrary({ workspace: rawWorkspace, profileName, libraryState, onRetryLoad }) {
  const workspace=normalise(rawWorkspace);
  const studies=workspace.studies.filter(study => !study.archived);
  const integrity=auditRecoveredCaseStudyWorkspace(rawWorkspace);
  return <main className="case-library case-library--recovery-library">
    <header className="case-library__header">
      <div><p className="case-eyebrow">{profileName} · learning library</p><h1>Case Study Library</h1><p>Recovered legacy studies are shown in the normal library layout. Editing is disabled until profile storage is available.</p></div>
      <div className="case-header-actions"><span className="case-save-state">Read-only recovery preview</span><button className="case-button case-button--quiet" onClick={onRetryLoad}>Retry Load</button></div>
    </header>
    <div className="case-recovery-notice"><strong>Recovery protection is active.</strong><span>{libraryState.message}</span><span>{integrity.valid ? 'Integrity checks passed.' : `${integrity.problems.length} reference issue${integrity.problems.length === 1 ? '' : 's'} retained without changes.`}</span></div>
    <div className="case-library-layout">
      <aside className="case-library-sidebar case-library-sidebar--readonly" aria-label="Recovered library outline">
        <div className="is-active"><LibraryBig size={17}/>All studies <span>{studies.length}</span></div>
        <div><Star size={17}/>Favorites <span>{studies.filter(study=>study.favorite).length}</span></div>
        <div><Pin size={17}/>Pinned playbooks <span>{studies.filter(study=>study.pinned).length}</span></div>
        <p className="case-sidebar-label">Notebooks</p>
        {workspace.notebooks.map(notebook => <div key={notebook.id}><BookOpen size={16}/>{notebook.name}<span>{studies.filter(study=>study.notebookId===notebook.id).length}</span></div>)}
      </aside>
      <div className="case-library-content">
        <section className="case-metrics" aria-label="Recovered library overview"><div className="case-metric"><strong>{studies.length}</strong><span>Total studies</span></div><div className="case-metric"><strong>{workspace.evidence.length}</strong><span>Evidence items</span></div><div className="case-metric"><strong>{integrity.counts.placements}</strong><span>Evidence placements</span></div><div className="case-metric"><strong>{integrity.counts.annotations}</strong><span>Annotations</span></div></section>
        <section className="case-library-all"><div className="case-library-all__heading"><div><h2>Your recovered library</h2><p>{studies.length} recovered study{studies.length === 1 ? '' : 'ies'} · read-only</p></div><span className="case-save-state">Saving disabled</span></div>
          <section className="case-study-grid case-study-grid--grid">{studies.map(study => <article key={study.id} className="case-study-card case-study-card--readonly"><div className="case-study-card__preview"><BookOpen size={28}/><span>{workspace.notebooks.find(notebook=>notebook.id===study.notebookId)?.name || 'Study'}</span><i className={`case-status case-status--${(study.status || 'Draft').toLowerCase().replaceAll(' ','-')}`}>{study.status || 'Draft'}</i></div><div className="case-study-card__top"><span>{workspace.notebooks.find(notebook=>notebook.id===study.notebookId)?.name || 'Notebook'}</span><span>Read-only</span></div><h2>{studyTitle(study)}</h2><p>Recovered study content is protected until the authoritative profile library is available.</p><div className="case-card-tags"><span>{(study.evidenceIds || []).length} evidence</span><span>{Object.keys(study.evidencePlacements || {}).length} placements</span></div></article>)}</section>
        </section>
      </div>
    </div>
  </main>;
}

/* Desktop Case Studies v2 (aaicorefx-desktop-case-studies.html). Phones keep the layout below. */
const CASE_STUDIES_V2 = true;
const CS2_DESKTOP = '(min-width: 768px)';
const richText = (node) => !node || typeof node !== 'object' ? '' : (node.type === 'text' ? String(node.text || '') : Array.isArray(node.content) ? node.content.map(richText).join(' ') : '');
// Plain text of one section, from its saved rich document or its legacy note.
export const caseSectionText = (study, name, index = 0) => {
  const documentText = richText(study?.sectionDocuments?.[name]?.content);
  if (documentText.trim()) return documentText.replace(/\s+/g, ' ').trim();
  const note = typeof study?.sectionNotes?.[name] === 'string' ? study.sectionNotes[name] : '';
  if (note.trim()) return note.replace(/\s+/g, ' ').trim();
  return index === 0 ? String(study?.body || '').replace(/\s+/g, ' ').trim() : '';
};
// A section counts as written once it holds more than a short phrase.
export const caseStudyProgress = (study) => {
  const sections = Array.isArray(study?.sections) ? study.sections : [];
  const written = sections.filter((name, index) => caseSectionText(study, name, index).length > 20).length;
  return { written, total: sections.length };
};
const caseSummary = (study) => (study?.sections || []).map((name, index) => caseSectionText(study, name, index)).find(Boolean) || '';
// The first written section often starts with its own label and repeats the title; show the useful part.
const continueSummary = (study) => {
  const raw = caseSummary(study).replace(/\s+/g, ' ').trim();
  let text = raw.replace(/^[A-Za-z][A-Za-z ]{1,24}:\s*/, '');
  const title = String(study?.title || '').trim().toLowerCase();
  if (title && text.toLowerCase().startsWith(title)) text = text.slice(title.length).trim();
  return text || raw;
};
const statusKey = (status) => String(status || 'Draft').toLowerCase().replaceAll(' ', '-');
function Cs2Status({ status }) { return <span className={`cs2-st is-${statusKey(status)}`}>{status === 'Validated' && <Check size={11} strokeWidth={3} aria-hidden="true"/>}{status || 'Draft'}</span>; }
function Cs2Ring({ value, total, size = 44 }) { const r = 18, c = 2 * Math.PI * r; return <svg className="cs2-ring" width={size} height={size} viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r={r} className="cs2-ring-track"/><circle cx="22" cy="22" r={r} className="cs2-ring-value" strokeDasharray={`${total ? c * value / total : 0} ${c}`} transform="rotate(-90 22 22)"/></svg>; }
function Cs2Progress({ study }) { const { written, total } = caseStudyProgress(study); return <div className="cs2-prg"><i><s data-chart-fill="horizontal" style={{ width: `${total ? written / total * 100 : 0}%` }}/></i><span>{written}/{total} sections</span></div>; }
function Cs2StudyMenu({ study, onClose, onOpen, onPatch, onDuplicate, onExport, onDelete }) {
  const run = (action) => (event) => { event.stopPropagation(); onClose(); action(); };
  return <div className="cs2-menu" role="menu" onClick={(event) => event.stopPropagation()}>
    <button type="button" role="menuitem" onClick={run(onOpen)}><FileText size={15}/>Open study</button>
    <button type="button" role="menuitem" onClick={run(() => onPatch({ favorite: !study.favorite }))}><Star size={15}/>{study.favorite ? 'Remove favorite' : 'Mark as favorite'}</button>
    <button type="button" role="menuitem" onClick={run(() => onPatch({ pinned: !study.pinned }))}><Pin size={15}/>{study.pinned ? 'Unpin' : 'Pin to top'}</button>
    <button type="button" role="menuitem" onClick={run(onDuplicate)}><Copy size={15}/>Duplicate</button>
    <button type="button" role="menuitem" onClick={run(onExport)}><Download size={15}/>Export study</button>
    <button type="button" role="menuitem" onClick={run(() => onPatch({ archived: !study.archived }))}><Archive size={15}/>{study.archived ? 'Restore from archive' : 'Archive'}</button>
    <hr/>
    <button type="button" role="menuitem" className="is-danger" onClick={run(onDelete)}><Trash2 size={15}/>Delete study</button>
  </div>;
}
function Cs2StudyCard({ view, study, notebook, evidence, menuOpen, menuRootRef, onMenu, onOpen, menuActions }) {
  const { written, total } = caseStudyProgress(study);
  const summary = caseSummary(study);
  const meta = `${notebook?.name || 'Notebook'}${study.instrument ? ` · ${study.instrument}` : ''}`;
  const chips = <div className="cs2-chips"><span>{(study.tradeIds || []).length} trades</span><span>{(study.markupIds || []).length} markups</span><span>{(study.evidenceIds || []).length} evidence</span>{study.pinned && <span className="is-pin"><Pin size={11}/>Pinned</span>}</div>;
  const fav = <button type="button" className={`cs2-ic ${study.favorite ? 'is-on' : ''}`} aria-label={study.favorite ? 'Remove from favorites' : 'Add to favorites'} aria-pressed={!!study.favorite} onClick={(event) => { event.stopPropagation(); menuActions.onPatch({ favorite: !study.favorite }); }}><Star size={15} fill={study.favorite ? 'currentColor' : 'none'}/></button>;
  const more = <div className="cs2-more" ref={menuRootRef}><button type="button" className="cs2-ic is-sm" aria-label="Study menu" aria-haspopup="menu" aria-expanded={menuOpen} onClick={(event) => { event.stopPropagation(); onMenu(); }}><MoreHorizontal size={16}/></button>{menuOpen && <Cs2StudyMenu study={study} onClose={onMenu} onOpen={onOpen} {...menuActions}/>}</div>;
  const open = (event) => { if (event.target.closest('button,a,[role=menu]')) return; onOpen(); };
  const key = (event) => { if ((event.key === 'Enter' || event.key === ' ') && event.target === event.currentTarget) { event.preventDefault(); onOpen(); } };
  if (view === 'list') return <article className="cs2-row" tabIndex={0} role="button" aria-label={`Open ${studyTitle(study)}`} onClick={open} onKeyDown={key}>
    <div className="cs2-rth"><StudyCover study={study} evidence={evidence} notebook={notebook} compact/></div>
    <div className="cs2-rb"><small className="cs2-meta">{meta}</small><h3>{studyTitle(study)}</h3><p>{summary || 'No notes yet. Open the study to start writing.'}</p>{chips}</div>
    <div className="cs2-rr"><Cs2Status status={study.status}/><div className="cs2-rr-actions">{fav}{more}</div>{study.status !== 'Validated' && <div className="cs2-prg"><i><s data-chart-fill="horizontal" style={{ width: `${total ? written / total * 100 : 0}%` }}/></i><span>{written}/{total}</span></div>}<span className="cs2-dt">{dateLabel(study.updatedAt)}</span></div>
  </article>;
  return <article className="cs2-card" tabIndex={0} role="button" aria-label={`Open ${studyTitle(study)}`} onClick={open} onKeyDown={key}>
    <div className="cs2-th"><StudyCover study={study} evidence={evidence} notebook={notebook}/><div className="cs2-ov" aria-hidden="true"/><Cs2Status status={study.status}/>{fav}<span className="cs2-go">Open study <ArrowRight size={14}/></span></div>
    <div className="cs2-bd"><div className="cs2-mt"><small>{meta}</small>{more}</div><h3>{studyTitle(study)}</h3><p>{summary || 'No notes yet. Open the study to start writing.'}</p>{chips}
      <div className="cs2-ft">{study.status === 'Validated' ? <div className="cs2-vl"><ShieldCheck size={14}/>Validated</div> : <Cs2Progress study={study}/>}<span className="cs2-dt">{dateLabel(study.updatedAt)}</span></div></div>
  </article>;
}

// Evidence tab (stage 2): searchable card grid with a details aside for the selected item.
function Cs2EvidenceThumb({ item }) {
  const image = useCaseStudyEvidenceImage(item,{defer:true});
  return image.url ? <img ref={image.observeRef} src={image.url} alt=""/> : <ImageIcon ref={image.observeRef} size={26} aria-hidden="true"/>;
}
function Cs2Field({ label, value, multiline = false, onCommit }) {
  const [draft, setDraft] = useState(value || '');
  useEffect(() => setDraft(value || ''), [value]);
  const commit = () => { if (draft.trim() !== (value || '').trim()) onCommit(draft.trim()); };
  return <label className="cs2-f"><small>{label}</small>{multiline
    ? <textarea rows={4} value={draft} onChange={(event) => setDraft(event.target.value)} onBlur={commit}/>
    : <input value={draft} onChange={(event) => setDraft(event.target.value)} onBlur={commit} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}/>}</label>;
}
function Cs2EvidenceLightbox({ item, onClose }) {
  const image = useCaseStudyEvidenceImage(item);
  useEffect(() => { const key = (event) => { if (event.key === 'Escape') { event.stopPropagation(); onClose(); } }; document.addEventListener('keydown', key, true); return () => document.removeEventListener('keydown', key, true); }, [onClose]);
  return cs2Portal(<div className="cs2 cs2-bk cs2-exlb" role="dialog" aria-modal="true" aria-label={item.title || 'Evidence'} onPointerDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    {image.url ? <img src={image.url} alt={item.title || ''}/> : <ImageIcon size={40}/>}
    <button type="button" className="cs2-ic cs2-exlbx" aria-label="Close full screen" onClick={onClose}><X size={18}/></button>
  </div>);
}
function Cs2EvidenceDownload({ item }) {
  const image = useCaseStudyEvidenceImage(item);
  const name = `${(item.title || 'evidence').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'evidence'}`;
  return <a className={`cs2-btn${image.url ? '' : ' is-off'}`} href={image.url || undefined} download={name} target="_blank" rel="noreferrer" aria-disabled={!image.url}><Download size={14}/>Download</a>;
}
const CS2_EV_SORTS = [['new', 'Newest first'], ['old', 'Oldest first'], ['title', 'Title A–Z'], ['used', 'Most used']];
function Cs2Evidence({ evidence, studies, selectedId, onSelect, onUpload, onPatch, onRemove, onOpenStudy, onOpenViewer, onAttach }) {
  const [query, setQuery] = useState('');
  const [tagDraft, setTagDraft] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [use, setUse] = useState('all');
  const [tag, setTag] = useState(null);
  const [sort, setSort] = useState('new');
  const [sortOpen, setSortOpen] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef(null);
  const usedIn = (id) => studies.filter((study) => (study.evidenceIds || []).includes(id));
  const needle = query.trim().toLowerCase();
  const stamp = (item) => String(item.updatedAt || item.createdAt || '');
  const tags = [...new Set(evidence.flatMap((item) => item.tags || []))].slice(0, 16);
  const counts = { all: evidence.length, used: evidence.filter((item) => usedIn(item.id).length).length };
  const list = [...evidence]
    .filter((item) => use === 'all' || (use === 'used') === usedIn(item.id).length > 0)
    .filter((item) => !tag || (item.tags || []).includes(tag))
    .filter((item) => !needle || [item.title, item.source, item.market, item.timeframe, ...(item.tags || [])].join(' ').toLowerCase().includes(needle))
    .sort((a, b) => sort === 'old' ? stamp(a).localeCompare(stamp(b)) : sort === 'title' ? String(a.title || '').localeCompare(String(b.title || '')) : sort === 'used' ? usedIn(b.id).length - usedIn(a.id).length : stamp(b).localeCompare(stamp(a)));
  const selected = list.find((item) => item.id === selectedId) || list[0] || null;
  const related = selected ? usedIn(selected.id) : [];
  const attachable = selected ? studies.filter((study) => !study.archived && !(study.evidenceIds || []).includes(selected.id)) : [];
  useEffect(() => { setAttachOpen(false); setZoom(false); }, [selected?.id]);
  const uploadFiles = async (files) => {
    if (!files.length) return;
    const invalid = files.map((file) => validateEvidenceImage(file)).find(Boolean);
    if (invalid) { setError(invalid); return; }
    setError(''); setBusy(true);
    try { await onUpload({ title: files[0].name.replace(/\.[^.]+$/, ''), files, tags: ['uploaded'], source: 'Uploaded image', kind: 'Chart' }); }
    catch (failure) { setError(failure?.message || 'The image could not be saved.'); }
    finally { setBusy(false); }
  };
  const upload = (event) => { const files = [...(event.target.files || [])]; event.target.value = ''; uploadFiles(files); };
  const drop = (event) => { event.preventDefault(); setDragging(false); if (!busy) uploadFiles([...(event.dataTransfer?.files || [])].filter((file) => file.type.startsWith('image/'))); };
  const addTag = () => {
    const value = tagDraft.trim();
    if (!value || !selected) return;
    if (!(selected.tags || []).some((item) => item.toLowerCase() === value.toLowerCase())) onPatch(selected.id, { tags: [...(selected.tags || []), value] });
    setTagDraft('');
  };
  const badge = (item) => [item.market, item.timeframe].filter((value) => String(value || '').trim()).join(' · ');
  const added = selected?.createdAt ? dateLabel(selected.createdAt) : null;
  return <div className={`cs2-ev cs2-ex${dragging ? ' is-drag' : ''}`} onDragOver={(event) => { if ([...(event.dataTransfer?.types || [])].includes('Files')) { event.preventDefault(); setDragging(true); } }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false); }} onDrop={drop}>
    <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={upload} disabled={busy}/>
    {!evidence.length ? <button type="button" className="cs2-exempty" onClick={() => fileRef.current?.click()}><span className="cs2-exup"><Upload size={20}/></span><h3>No evidence saved</h3><p>Drop chart images here or click to upload. Save them once, then reuse them in any study.</p></button>
      : <div className="cs2-exg">
        <section className="cs2-exl">
          <div className="cs2-exbar">
            <label className="cs2-sr"><Search size={16} aria-hidden="true"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search title, tag or source" aria-label="Search evidence"/></label>
            <div className="cs2-chp" role="group" aria-label="Show">{[['all', 'All', counts.all], ['used', 'In a study', counts.used], ['free', 'Not linked', counts.all - counts.used]].map(([id, label, count]) => <button type="button" key={id} aria-pressed={use === id} className={use === id ? 'is-on' : ''} onClick={() => setUse(id)}>{label}<b>{count}</b></button>)}</div>
            <span className="cs2-exgrow"/>
            <div className="cs2-exsort"><button type="button" className="cs2-btn" aria-haspopup="listbox" aria-expanded={sortOpen} onClick={() => setSortOpen(!sortOpen)}>{CS2_EV_SORTS.find(([id]) => id === sort)[1]}<ChevronDown size={14}/></button>
              {sortOpen && <div className="cs2-cdd" role="listbox" aria-label="Sort evidence"><div className="cs2-cdl">{CS2_EV_SORTS.map(([id, label]) => <button type="button" role="option" aria-selected={sort === id} key={id} className={sort === id ? 'is-on' : ''} onClick={() => { setSort(id); setSortOpen(false); }}><span className="cs2-cpt"><b>{label}</b></span>{sort === id && <Check size={14}/>}</button>)}</div></div>}
            </div>
            <button type="button" className={`cs2-btn is-pri${busy ? ' is-busy' : ''}`} onClick={() => fileRef.current?.click()} disabled={busy}><Upload size={15}/>{busy ? 'Saving…' : 'Upload evidence'}</button>
          </div>
          {tags.length > 0 && <div className="cs2-extags" role="group" aria-label="Filter by tag">{tags.map((item) => <button type="button" key={item} aria-pressed={tag === item} className={tag === item ? 'is-on' : ''} onClick={() => setTag(tag === item ? null : item)}># {item}</button>)}</div>}
          {error && <p className="cs2-err" role="alert">{error}</p>}
          <div className="cs2-exgrid">
            <button type="button" className="cs2-excard is-add" onClick={() => fileRef.current?.click()} disabled={busy}><span className="cs2-exup"><Upload size={20}/></span><b>Add chart evidence</b><small>Drop images here or click · PNG, JPG, WebP</small></button>
            {list.map((item) => { const count = usedIn(item.id).length; const on = selected?.id === item.id; const label = badge(item); return <button type="button" key={item.id} className={`cs2-excard${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => onSelect(item.id)}>
              <span className="cs2-exth"><Cs2EvidenceThumb item={item}/>{label && <em className="cs2-exbadge">{label}</em>}<i className={`cs2-excount${count ? '' : ' is-zero'}`} title={`Used in ${count} ${count === 1 ? 'study' : 'studies'}`}>{count}</i></span>
              <span className="cs2-exb"><b>{item.title || 'Untitled evidence'}</b><span className="cs2-expills">{(item.tags || []).slice(0, 3).map((value) => <span key={value}>{value}</span>)}{(item.tags || []).length > 3 && <span>+{item.tags.length - 3}</span>}</span></span>
            </button>; })}
          </div>
          {!list.length && <div className="cs2-empty is-sm">No evidence matches these filters.</div>}
        </section>
        {selected && <aside className="cs2-exd" aria-label="Evidence details">
          <div className="cs2-exbig">
            <button type="button" className="cs2-exbigimg" onClick={() => setZoom(true)} aria-label="View full screen"><Cs2EvidenceThumb item={selected}/></button>
            {badge(selected) && <em className="cs2-exbadge">{badge(selected)}</em>}
            <div className="cs2-exov"><button type="button" className="cs2-exob is-round" aria-label="Full screen" title="Full screen" onClick={() => setZoom(true)}><Maximize2 size={15}/></button>
              <button type="button" className="cs2-exob" onClick={() => onOpenViewer(selected.id, related[0]?.id || null)} disabled={!related.length} title={related.length ? 'Open the chart viewer' : 'Attach this evidence to a study to annotate it'}><Eye size={14}/>{related.length ? 'Open viewer' : 'Attach to annotate'}</button></div>
          </div>
          <div className="cs2-exbody">
            <Cs2Field key={`t-${selected.id}`} label="Title" value={selected.title} onCommit={(title) => onPatch(selected.id, { title: title || 'Untitled evidence' })}/>
            <div className="cs2-exmeta">{added && <span><Clock3 size={12}/>Added {added}</span>}{selected.source && <span><ImageIcon size={12}/>{selected.source}</span>}<span className={related.length ? 'is-on' : ''}>{related.length ? <><Check size={12}/>In {related.length} {related.length === 1 ? 'study' : 'studies'}</> : 'Not linked'}</span></div>
            <div className="cs2-ex2"><Cs2Field key={`m-${selected.id}`} label="Market" value={selected.market} onCommit={(market) => onPatch(selected.id, { market: market.toUpperCase() })}/><Cs2Field key={`f-${selected.id}`} label="Timeframe" value={selected.timeframe} onCommit={(timeframe) => onPatch(selected.id, { timeframe })}/></div>
            <Cs2Field key={`s-${selected.id}`} label="Source" value={selected.source} onCommit={(source) => onPatch(selected.id, { source })}/>
            <div className="cs2-f"><small>Tags</small>
              <div className="cs2-tags">{(selected.tags || []).map((value) => <span key={value}>{value}<button type="button" aria-label={`Remove tag ${value}`} onClick={() => onPatch(selected.id, { tags: (selected.tags || []).filter((item) => item !== value) })}><X size={11}/></button></span>)}
                <input value={tagDraft} onChange={(event) => setTagDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addTag(); } }} onBlur={addTag} placeholder="+ Add tag" aria-label="Add tag"/></div>
            </div>
            <Cs2Field key={`n-${selected.id}`} label="Research notes" value={selected.notes} multiline onCommit={(notes) => onPatch(selected.id, { notes })}/>
            <div className="cs2-f"><small>Used in {related.length} {related.length === 1 ? 'study' : 'studies'}</small>
              {related.map((study) => <button type="button" key={study.id} className="cs2-lk" onClick={() => onOpenStudy(study.id)}><FileText size={14}/><span>{studyTitle(study)}</span><Cs2Status status={study.status}/></button>)}
              {onAttach && attachable.length > 0 && <div className="cs2-exattach"><button type="button" className="cs2-btn is-full" onClick={() => setAttachOpen(!attachOpen)}><Plus size={14}/>Attach to a study<ChevronDown size={14}/></button>
                {attachOpen && <div className="cs2-cdd" role="listbox" aria-label="Attach to a study"><div className="cs2-cdl">{attachable.map((study) => <button type="button" role="option" aria-selected="false" key={study.id} onClick={() => { onAttach(selected.id, study.id); setAttachOpen(false); }}><FileText size={14}/><span className="cs2-cpt"><b>{studyTitle(study)}</b><small>{study.status || 'Draft'}</small></span></button>)}</div></div>}
              </div>}
              {!related.length && !attachable.length && <span className="cs2-mut">Not linked yet</span>}
            </div>
          </div>
          <footer className="cs2-exft"><button type="button" className="cs2-btn is-danger" onClick={() => onRemove(selected.id)}><Trash2 size={14}/>Delete</button><Cs2EvidenceDownload key={selected.id} item={selected}/></footer>
        </aside>}
      </div>}
    {dragging && <div className="cs2-exdrop" aria-hidden="true"><span className="cs2-exup"><Upload size={22}/></span><b>Drop to upload chart evidence</b></div>}
    {zoom && selected && <Cs2EvidenceLightbox item={selected} onClose={() => setZoom(false)}/>}
  </div>;
}
// Connections tab (stage 3): draggable study map with relationship filters, a details aside and a connect dialog.
const CS2_REL_TONE = { supports: 'gain', contradicts: 'loss', tests: 'blu', 'forward-tests': 'blu', 'builds-on': 'acc', refines: 'acc', replaces: 'warn', 'alternative-approach': 'warn', 'related-to': 'mut', uses: 'mut', 'follow-up-to': 'mut' };
const CS2_NODE_W = 240, CS2_NODE_H = 68, CS2_MAP_H = 560;
const CS2_POS_KEY = 'aai-case-study-map-positions';
const readMapPositions = () => { try { return JSON.parse(window.localStorage.getItem(CS2_POS_KEY) || '{}') || {}; } catch { return {}; } };
const writeMapPositions = (value) => { try { window.localStorage.setItem(CS2_POS_KEY, JSON.stringify(value)); } catch {} };
const relLabel = (id) => CASE_STUDY_CONNECTION_RELATIONSHIPS.find((item) => item.id === id)?.label || 'Related to';
const CS2_REL_ICON = { supports: Check, contradicts: CircleX, tests: FlaskConical, 'forward-tests': Play, 'builds-on': TrendingUp, refines: Target, replaces: RefreshCw, 'alternative-approach': Shuffle, 'related-to': InfinityIcon, uses: Wrench, 'follow-up-to': ArrowRight };
const CS2_AV_TONES = ['acc', 'blu', 'warn', 'gain', 'loss'];
const cs2ShortTitle = (study) => {
  const full = studyTitle(study || {});
  if (full.includes(':')) return full.split(':')[0].trim();
  const head = full.split(' — ')[0].trim();
  return head.length > 30 ? head.split(' · ').slice(0, 2).join(' · ') : head;
};
const cs2Initials = (study) => { const words = cs2ShortTitle(study).replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).filter(Boolean); return ((words.length > 1 ? words.map((word) => word[0]).join('') : words[0] || 'CS').slice(0, 2)).toUpperCase(); };
function Cs2StudyPick({ side, studies, value, other, openId, setOpenId, disabled, tone }) {
  const [query, setQuery] = useState('');
  const study = studies.find((item) => item.id === value);
  const open = openId === side && !disabled;
  const list = studies.filter((item) => !query.trim() || studyTitle(item).toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="cs2-cpk">
    <button type="button" className="cs2-cpb" aria-haspopup="listbox" aria-expanded={open} disabled={disabled} onClick={() => { setQuery(''); setOpenId(open ? null : side); }}>
      <span className={`cs2-cav is-${tone(value)}`}>{cs2Initials(study)}</span>
      <span className="cs2-cpt"><small>{side === 'from' ? 'From' : 'To'}</small><b title={studyTitle(study || {})}>{study ? studyTitle(study) : 'Choose a study'}</b></span>
      {!disabled && <ChevronDown size={15}/>}
    </button>
    {open && <div className="cs2-cdd" role="listbox" aria-label={side === 'from' ? 'From study' : 'To study'}>
      <label className="cs2-cds"><Search size={14}/><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search studies…"/></label>
      <div className="cs2-cdl">{list.length ? list.map((item) => <button type="button" role="option" aria-selected={item.id === value} key={item.id} disabled={item.id === other} className={item.id === value ? 'is-on' : ''} onClick={() => { side === 'from' ? setOpenId({ pick: item.id, side }) : setOpenId({ pick: item.id, side }); }}>
        <span className={`cs2-cav is-${tone(item.id)}`}>{cs2Initials(item)}</span><span className="cs2-cpt"><b>{studyTitle(item)}</b><small>{item.status || 'Draft'}</small></span>{item.id === value && <Check size={14}/>}
      </button>) : <p className="cs2-mut">No studies match.</p>}</div>
    </div>}
  </div>;
}
function Cs2ConnectDialog({ studies, fromId, connection = null, connections = [], onClose, onSave, onRemove }) {
  const editing = !!connection;
  const [source, setSource] = useState(connection?.source.id || fromId || studies[0]?.id || '');
  const [target, setTarget] = useState(connection?.target.id || studies.find((item) => item.id !== (fromId || studies[0]?.id))?.id || '');
  const [relationship, setRelationship] = useState(connection?.relationship || 'supports');
  const [explanation, setExplanation] = useState(connection?.explanation || '');
  const [touched, setTouched] = useState(editing);
  const [openId, setOpenIdRaw] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const toneIndex = useMemo(() => Object.fromEntries(studies.map((item, index) => [item.id, CS2_AV_TONES[index % CS2_AV_TONES.length]])), [studies]);
  const tone = (id) => toneIndex[id] || 'acc';
  const sourceStudy = studies.find((item) => item.id === source), targetStudy = studies.find((item) => item.id === target);
  const rel = CASE_STUDY_CONNECTION_RELATIONSHIPS.find((item) => item.id === relationship) || CASE_STUDY_CONNECTION_RELATIONSHIPS[0];
  const fromName = cs2ShortTitle(sourceStudy), toName = cs2ShortTitle(targetStudy);
  const suggestions = caseStudyConnectionSuggestions(relationship, fromName, toName);
  useEffect(() => { if (!touched) setExplanation(suggestions[0]); }, [touched, suggestions[0]]);
  useEffect(() => { const escape = (event) => { if (event.key !== 'Escape' || saving) return; if (typeof openId === 'string') setOpenIdRaw(null); else onClose(); }; document.addEventListener('keydown', escape); return () => document.removeEventListener('keydown', escape); }, [saving, onClose, openId]);
  const setOpenId = (value) => {
    if (value && typeof value === 'object') { (value.side === 'from' ? setSource : setTarget)(value.pick); setTouched(false); setError(''); setOpenIdRaw(null); return; }
    setOpenIdRaw(value);
  };
  const swap = () => { setSource(target); setTarget(source); setTouched(false); };
  const pickRelationship = (id) => { setRelationship(id); if (!editing) setTouched(false); setError(''); };
  const key = (item) => { const directional = isDirectionalCaseStudyRelationship(item.relationship); const ends = directional ? [item.source.id, item.target.id] : [item.source.id, item.target.id].sort(); return `${item.relationship}:${ends.join(':')}`; };
  const duplicate = !!source && !!target && connections.some((item) => item.id !== connection?.id && key(item) === key({ source: { id: source }, target: { id: target }, relationship }));
  const existing = connections.filter((item) => item.id !== connection?.id && (item.source.id === source || item.target.id === source) && studies.some((study) => study.id === (item.source.id === source ? item.target.id : item.source.id)));
  const submit = async (event) => {
    event.preventDefault();
    if (saving || duplicate) return;
    if (!editing && source === target) { setError('Choose two different studies.'); return; }
    if (!explanation.trim()) { setError('Explain why these studies are connected.'); return; }
    setSaving(true); setError('');
    try { await onSave(editing ? { relationship, explanation } : { source: { type: 'case-study', id: source }, target: { type: 'case-study', id: target }, relationship, explanation }); onClose(); }
    catch (reason) { setError(reason?.message || 'Connection could not be saved.'); }
    finally { setSaving(false); }
  };
  const sentence = rel.directional ? <><b>{fromName}</b> <em>{rel.verb}</em> <b>{toName}</b></> : <><b>{fromName}</b> and <b>{toName}</b> <em>{rel.verb}</em></>;
  return cs2Portal(<div className="cs2 cs2-bk" role="presentation" onPointerDown={(event) => { if (event.target === event.currentTarget && !saving) onClose(); }}>
    <form className="cs2-modal cs2-cm" role="dialog" aria-modal="true" aria-labelledby="cs2-connect-title" onSubmit={submit} onPointerDown={(event) => { if (typeof openId === 'string' && !event.target.closest('.cs2-cpk')) setOpenIdRaw(null); }}>
      <header><div><span className="cs2-eb">Case study connection</span><h2 id="cs2-connect-title">{editing ? 'Edit connection' : 'Connect studies'}</h2><p>Link related research without changing either study's content.</p></div><button type="button" className="cs2-ic" aria-label="Close" onClick={onClose} disabled={saving}><X size={18}/></button></header>
      <div className="cs2-mbody">
        <section className="cs2-csent" aria-label="Connection">
          <div className="cs2-cpair">
            <Cs2StudyPick side="from" studies={studies} value={source} other={target} openId={openId} setOpenId={setOpenId} disabled={editing} tone={tone}/>
            <button type="button" className="cs2-cswap" aria-label="Swap direction" title="Swap direction" onClick={swap} disabled={editing || !rel.directional}><ArrowLeftRight size={16}/></button>
            <Cs2StudyPick side="to" studies={studies} value={target} other={source} openId={openId} setOpenId={setOpenId} disabled={editing} tone={tone}/>
          </div>
          <p className="cs2-cread">{sentence}</p>
        </section>
        <div className="cs2-f"><small className="cs2-clbl">Relationship<span>{rel.directional ? 'One-way · the order matters' : 'Two-way · the order does not matter'}</span></small>
          {CASE_STUDY_CONNECTION_GROUPS.map((group) => <div className="cs2-cgrp" key={group} role="group" aria-label={group}><span className="cs2-cgn">{group}</span>
            <div className="cs2-crels">{CASE_STUDY_CONNECTION_RELATIONSHIPS.filter((item) => item.group === group).map((item) => { const Icon = CS2_REL_ICON[item.id] || Link2; return <button type="button" key={item.id} aria-pressed={relationship === item.id} className={`cs2-crel is-${CS2_REL_TONE[item.id]}${relationship === item.id ? ' is-on' : ''}`} onClick={() => pickRelationship(item.id)}><span className="cs2-cri"><Icon size={14}/></span><span className="cs2-cpt"><b>{item.label}</b><small>{item.hint}</small></span></button>; })}</div>
          </div>)}
        </div>
        <div className="cs2-f"><small className="cs2-clbl"><span className="cs2-clq">Why are these studies connected? <u>*</u></span><span>{explanation.length} / 280</span></small>
          <div className="cs2-cwhy"><textarea rows={3} maxLength={280} value={explanation} onChange={(event) => { setExplanation(event.target.value); setTouched(true); setError(''); }} placeholder="Describe how they relate…"/>
            <div className="cs2-csug"><span><Sparkles size={13}/>Suggestions</span>{suggestions.map((line, index) => <button type="button" key={index} aria-pressed={explanation === line} className={explanation === line ? 'is-on' : ''} onClick={() => { setExplanation(line); setTouched(true); setError(''); }}>{index ? 'Use other' : 'Use this'}</button>)}</div>
          </div>
        </div>
        {!editing && !!sourceStudy && <div className="cs2-f"><small className="cs2-clbl">{fromName} is already connected to ({existing.length})</small>
          <div className="cs2-cex">{existing.length ? existing.map((item) => { const other = studies.find((study) => study.id === (item.source.id === source ? item.target.id : item.source.id)); const info = CASE_STUDY_CONNECTION_RELATIONSHIPS.find((entry) => entry.id === item.relationship); const Icon = CS2_REL_ICON[item.relationship] || Link2; return <div className={`cs2-cexr is-${CS2_REL_TONE[item.relationship]}`} key={item.id}><span className="cs2-cri"><Icon size={13}/></span><span className="cs2-cpt"><b>{info?.label || 'Related to'} · {cs2ShortTitle(other)}</b><small>{item.explanation}</small></span>{onRemove && <button type="button" className="cs2-ic is-sm" aria-label={`Remove connection to ${studyTitle(other || {})}`} onClick={() => onRemove(item.id)}><X size={14}/></button>}</div>; }) : <p className="cs2-mut">No connections yet.</p>}</div>
        </div>}
        {(error || duplicate) && <p className="cs2-err" role="alert">{duplicate ? 'This connection already exists.' : error}</p>}
      </div>
      <footer><button type="button" className="cs2-btn" onClick={onClose} disabled={saving}>Cancel</button><button type="submit" className="cs2-btn is-pri" disabled={saving || duplicate || !explanation.trim()}>{saving ? 'Saving…' : editing ? 'Save connection' : 'Create connection'}</button></footer>
    </form>
  </div>);
}
// Connections map (v3): automatic layout like the Goals map. A study sits above the studies that point to it
// (a backtest below the research it supports); unconnected studies wait in a row at the bottom. Pan and zoom.
const CS2_MW = 250, CS2_MH = 66, CS2_MGX = 70, CS2_MGY = 120, CS2_MPAD = 40;
const cs2MapLayout = (studies, links) => {
  const ids = new Set(studies.map((study) => study.id));
  const usable = links.filter((item) => ids.has(item.source.id) && ids.has(item.target.id));
  const linked = new Set(usable.flatMap((item) => [item.source.id, item.target.id]));
  const out = new Map(); usable.filter((item) => isDirectionalCaseStudyRelationship(item.relationship)).forEach((item) => { if (!out.has(item.source.id)) out.set(item.source.id, []); out.get(item.source.id).push(item.target.id); });
  const memo = new Map();
  const level = (id, seen = new Set()) => { if (memo.has(id)) return memo.get(id); if (seen.has(id)) return 0; seen.add(id); const targets = out.get(id) || []; const value = targets.length ? 1 + Math.max(...targets.map((target) => level(target, new Set(seen)))) : 0; memo.set(id, value); return value; };
  const rows = [];
  studies.filter((study) => linked.has(study.id)).forEach((study) => { const lv = level(study.id); (rows[lv] ||= []).push(study.id); });
  const pos = {}; const filled = rows.filter(Boolean);
  const degree = (id) => usable.filter((item) => item.source.id === id || item.target.id === id).length;
  const neighbours = (id) => usable.flatMap((item) => item.source.id === id ? [item.target.id] : item.target.id === id ? [item.source.id] : []);
  filled.forEach((row, index) => {
    if (index === 0) row.sort((a, b) => degree(b) - degree(a));
    else row.sort((a, b) => { const centre = (id) => { const xs = neighbours(id).map((other) => pos[other]?.x).filter((x) => x !== undefined); return xs.length ? xs.reduce((t, x) => t + x, 0) / xs.length : Infinity; }; return centre(a) - centre(b); });
    row.forEach((id, i) => { pos[id] = { x: i * (CS2_MW + CS2_MGX), y: index * (CS2_MH + CS2_MGY) }; });
  });
  const loose = studies.filter((study) => !linked.has(study.id)).map((study) => study.id);
  const perRow = Math.max(3, ...filled.map((row) => row.length));
  const looseTop = filled.length ? filled.length * (CS2_MH + CS2_MGY) + 20 : 0;
  loose.forEach((id, i) => { pos[id] = { x: (i % perRow) * (CS2_MW + CS2_MGX), y: looseTop + Math.floor(i / perRow) * (CS2_MH + 34) }; });
  const allRows = [...filled.map((row) => row), ...Array.from({ length: Math.ceil(loose.length / perRow) }, (_, i) => loose.slice(i * perRow, (i + 1) * perRow))];
  const width = Math.max(CS2_MW, ...allRows.map((row) => row.length * CS2_MW + (row.length - 1) * CS2_MGX));
  allRows.forEach((row) => { const rowW = row.length * CS2_MW + (row.length - 1) * CS2_MGX; const shift = (width - rowW) / 2; row.forEach((id) => { pos[id].x += shift + CS2_MPAD; pos[id].y += CS2_MPAD + 20; }); });
  const height = Math.max(...Object.values(pos).map((at) => at.y + CS2_MH), 0) + CS2_MPAD;
  return { pos, width: width + CS2_MPAD * 2, height, looseTop: loose.length && filled.length ? looseTop + CS2_MPAD : null };
};
const cs2MapRoute = (a, b) => {
  const ax = a.x + CS2_MW / 2, bx = b.x + CS2_MW / 2;
  if (Math.abs(a.y - b.y) < CS2_MH) {
    if (Math.abs(a.x - b.x) <= CS2_MW + CS2_MGX + 1) {
      const left = a.x < b.x, x1 = left ? a.x + CS2_MW : a.x, x2 = left ? b.x : b.x + CS2_MW, y = a.y + CS2_MH / 2, mx = (x1 + x2) / 2;
      return { d: `M${x1} ${y}H${x2}`, p1: [x1, y], p2: [x2, y], m: [mx, y] };
    }
    // Same row but not side by side: arc over the top so the line never runs behind another study.
    const top = Math.min(a.y, b.y), over = top - 34, r = 12, dx = bx > ax ? 1 : -1;
    return { d: `M${ax} ${top}V${over + r}Q${ax} ${over} ${ax + dx * r} ${over}H${bx - dx * r}Q${bx} ${over} ${bx} ${over + r}V${top}`, p1: [ax, top], p2: [bx, top], m: [(ax + bx) / 2, over] };
  }
  const down = a.y < b.y, y1 = down ? a.y + CS2_MH : a.y, y2 = down ? b.y : b.y + CS2_MH, my = (y1 + y2) / 2;
  if (Math.abs(bx - ax) < 1) return { d: `M${ax} ${y1}V${y2}`, p1: [ax, y1], p2: [bx, y2], m: [ax, my] };
  const r = Math.min(14, Math.abs(bx - ax) / 2, Math.abs(y2 - y1) / 4), dx = bx > ax ? 1 : -1, dy = down ? 1 : -1;
  return { d: `M${ax} ${y1}V${my - dy * r}Q${ax} ${my} ${ax + dx * r} ${my}H${bx - dx * r}Q${bx} ${my} ${bx} ${my + dy * r}V${y2}`, p1: [ax, y1], p2: [bx, y2], m: [(ax + bx) / 2, my] };
};
const cs2Short = (study) => cs2ShortTitle(study);
function Cs2Connections({ studies, connections, evidence, onOpenStudy, onCreate, onEdit, onRemove }) {
  const [filter, setFilter] = useState('all');
  const [mode, setMode] = useState('map');
  const [selection, setSelection] = useState(() => ({ kind: 'study', id: connections[0]?.target.id || studies[0]?.id || null }));
  const [dialog, setDialog] = useState(null);
  const [view, setView] = useState({ z: 1, tx: 0, ty: 0 });
  const mapRef = useRef(null);
  const drag = useRef(null);
  const fitted = useRef(false);
  const ids = new Set(studies.map((study) => study.id));
  const usable = connections.filter((item) => ids.has(item.source.id) && ids.has(item.target.id));
  const visible = usable.filter((item) => filter === 'all' || item.relationship === filter);
  const layout = useMemo(() => cs2MapLayout(studies, usable), [studies, usable]);
  const linksOf = (id) => usable.filter((item) => item.source.id === id || item.target.id === id);
  const counts = Object.fromEntries(CASE_STUDY_CONNECTION_RELATIONSHIPS.map((item) => [item.id, usable.filter((link) => link.relationship === item.id).length]));
  const fit = () => { const node = mapRef.current; if (!node) return; const z = Math.min(1, (node.clientWidth - 24) / layout.width, (node.clientHeight - 24) / layout.height); const zoom = Math.max(0.45, z); setView({ z: zoom, tx: (node.clientWidth - layout.width * zoom) / 2, ty: Math.max(8, (node.clientHeight - layout.height * zoom) / 2) }); };
  // Re-fit whenever the layout changes size (a new connection moves studies into rows), not on every render.
  useEffect(() => { const size = `${mode}:${layout.width}x${layout.height}`; if (mode === 'map' && fitted.current !== size) { fitted.current = size; fit(); } }, [mode, layout.width, layout.height]);
  const zoomBy = (delta) => setView((current) => { const node = mapRef.current; const z = Math.min(1.6, Math.max(0.45, current.z + delta)); if (!node) return { ...current, z }; const cx = node.clientWidth / 2, cy = node.clientHeight / 2; return { z, tx: cx - (cx - current.tx) * z / current.z, ty: cy - (cy - current.ty) * z / current.z }; });
  useEffect(() => { const node = mapRef.current; if (!node) return undefined; const wheel = (event) => { event.preventDefault(); zoomBy(-event.deltaY * 0.0015); }; node.addEventListener('wheel', wheel, { passive: false }); return () => node.removeEventListener('wheel', wheel); }, [mode]);
  const selectedStudy = selection.kind === 'study' ? studies.find((study) => study.id === selection.id) || null : null;
  const selectedLink = selection.kind === 'link' ? usable.find((item) => item.id === selection.id) || null : null;
  const focusIds = selectedStudy && linksOf(selectedStudy.id).length ? new Set([selectedStudy.id, ...linksOf(selectedStudy.id).flatMap((item) => [item.source.id, item.target.id])]) : selectedLink ? new Set([selectedLink.source.id, selectedLink.target.id]) : null;
  const linkOn = (item) => !focusIds || (selectedLink ? item.id === selectedLink.id : item.source.id === selectedStudy?.id || item.target.id === selectedStudy?.id);
  const relIcon = (id) => CS2_REL_ICON[id] || Link2;
  const byId = (id) => studies.find((study) => study.id === id);
  const row = (item, otherId, outgoing) => { const info = connectionRelationship(item.relationship); const Icon = relIcon(item.relationship); const other = byId(otherId); return <button type="button" key={item.id} className={`cs2-cmr is-${CS2_REL_TONE[item.relationship]}`} onClick={() => setSelection({ kind: 'link', id: item.id })}><span className="cs2-cri"><Icon size={14}/></span><span className="cs2-cpt"><b>{studyTitle(other || {})}</b><small>{item.explanation}</small></span><em>{info?.directional ? (outgoing ? `${info.label} →` : `← ${info.label}`) : info?.label}</em></button>; };
  return <div className="cs2-cn cs2-cn3">
    <div className="cs2-cnh">
      <div className="cs2-cmseg" role="group" aria-label="View">{[['map', 'Map'], ['list', 'List']].map(([id, label]) => <button type="button" key={id} aria-pressed={mode === id} className={mode === id ? 'is-on' : ''} onClick={() => setMode(id)}>{label}</button>)}</div>
      <div className="cs2-chp" role="group" aria-label="Relationship filter">
        <button type="button" aria-pressed={filter === 'all'} className={filter === 'all' ? 'is-on' : ''} onClick={() => setFilter('all')}>All<b>{usable.length}</b></button>
        {CASE_STUDY_CONNECTION_RELATIONSHIPS.filter((item) => counts[item.id] || filter === item.id).map((item) => <button type="button" key={item.id} aria-pressed={filter === item.id} className={filter === item.id ? 'is-on' : ''} onClick={() => setFilter(item.id)}><i className={`cs2-dot is-${CS2_REL_TONE[item.id]}`} aria-hidden="true"/>{item.label}<b>{counts[item.id]}</b></button>)}
      </div>
      <span className="cs2-mut">{studies.length} {studies.length === 1 ? 'study' : 'studies'} · {usable.length} {usable.length === 1 ? 'connection' : 'connections'}</span>
      <button type="button" className="cs2-btn is-pri" onClick={() => setDialog({ fromId: selectedStudy?.id || selectedLink?.source.id })} disabled={studies.length < 2}><Link2 size={15}/>Connect studies</button>
    </div>
    {!studies.length ? <div className="cs2-empty"><Link2 size={28}/><h3>No studies to connect</h3><p>Create two studies, then link the research that supports or challenges each other.</p></div>
      : <div className="cs2-cng">
        {mode === 'map' ? <div className="cs2-map cs2-map3" ref={mapRef}
          onPointerDown={(event) => { if (event.button !== 0 || event.target.closest('.cs2-mnode,.cs2-mlbl,.cs2-mzoom')) return; drag.current = { x: event.clientX, y: event.clientY, tx: view.tx, ty: view.ty }; event.currentTarget.setPointerCapture?.(event.pointerId); }}
          onPointerMove={(event) => { const state = drag.current; if (!state) return; setView((current) => ({ ...current, tx: state.tx + event.clientX - state.x, ty: state.ty + event.clientY - state.y })); }}
          onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
          <span className="cs2-mhint">Drag to move around · scroll to zoom · click a study or a link</span>
          <div className="cs2-mplane" style={{ width: layout.width, height: layout.height, transform: `translate(${view.tx}px,${view.ty}px) scale(${view.z})` }}>
            {layout.looseTop !== null && <span className="cs2-mloose" style={{ top: layout.looseTop - 8, left: CS2_MPAD }}>Not connected yet</span>}
            <svg className="cs2-mlinks" width={layout.width} height={layout.height} aria-hidden="true">{visible.map((item) => { const a = layout.pos[item.source.id], b = layout.pos[item.target.id]; if (!a || !b) return null; const route = cs2MapRoute(a, b); const dashed = !isDirectionalCaseStudyRelationship(item.relationship); return <g key={item.id} className={`is-${CS2_REL_TONE[item.relationship]}${linkOn(item) ? '' : ' is-mute'}`}><path d={route.d} className={dashed ? 'is-dash' : ''}/><circle cx={route.p1[0]} cy={route.p1[1]} r="4.5"/><circle cx={route.p2[0]} cy={route.p2[1]} r={dashed ? 4.5 : 6.5}/></g>; })}</svg>
            {visible.map((item) => { const a = layout.pos[item.source.id], b = layout.pos[item.target.id]; if (!a || !b) return null; const route = cs2MapRoute(a, b); const Icon = relIcon(item.relationship); return <button type="button" key={item.id} className={`cs2-mlbl is-${CS2_REL_TONE[item.relationship]}${linkOn(item) ? '' : ' is-mute'}${selectedLink?.id === item.id ? ' is-on' : ''}`} style={{ left: route.m[0], top: route.m[1] }} onClick={() => setSelection({ kind: 'link', id: item.id })}><Icon size={12}/>{relLabel(item.relationship)}</button>; })}
            {studies.map((study) => { const at = layout.pos[study.id]; if (!at) return null; const links = linksOf(study.id).length; const on = selectedStudy?.id === study.id; return <button type="button" key={study.id} aria-pressed={on} className={`cs2-mnode${on ? ' is-on' : ''}${focusIds && !focusIds.has(study.id) ? ' is-mute' : ''}`} style={{ left: at.x, top: at.y, width: CS2_MW, height: CS2_MH }} onClick={() => setSelection({ kind: 'study', id: study.id })}>
              <span className="cs2-mnth"><StudyCover study={study} evidence={evidence} compact/></span>
              <span className="cs2-cpt"><b>{studyTitle(study)}</b><small><Cs2Status status={study.status}/>{links} {links === 1 ? 'link' : 'links'}</small></span>
            </button>; })}
          </div>
          {usable.length > 0 && <div className="cs2-mlegend">{CASE_STUDY_CONNECTION_RELATIONSHIPS.filter((item) => counts[item.id]).map((item) => <span key={item.id} className={`is-${CS2_REL_TONE[item.id]}`}><i/>{item.label}</span>)}</div>}
          <div className="cs2-mzoom"><button type="button" aria-label="Zoom out" onClick={() => zoomBy(-0.1)}><Minus size={15}/></button><span>{Math.round(view.z * 100)}%</span><button type="button" aria-label="Zoom in" onClick={() => zoomBy(0.1)}><Plus size={15}/></button><button type="button" aria-label="Fit to screen" title="Fit" onClick={fit}><Maximize2 size={14}/></button></div>
          {!usable.length && <div className="cs2-mnone"><Link2 size={18}/><span>No connections yet. Use <b>Connect studies</b> to link research, backtests and playbooks.</span></div>}
        </div>
        : <div className="cs2-mlist">{visible.length ? visible.map((item) => { const a = byId(item.source.id), b = byId(item.target.id); const Icon = relIcon(item.relationship); return <button type="button" key={item.id} className={`cs2-mlr is-${CS2_REL_TONE[item.relationship]}${selectedLink?.id === item.id ? ' is-on' : ''}`} onClick={() => setSelection({ kind: 'link', id: item.id })}>
            <span className="cs2-mls"><b>{studyTitle(a)}</b></span><span className="cs2-mlp"><Icon size={12}/>{relLabel(item.relationship)}{isDirectionalCaseStudyRelationship(item.relationship) ? ' →' : ''}</span><span className="cs2-mls"><b>{studyTitle(b)}</b></span><span className="cs2-mlw">{item.explanation}</span>
          </button>; }) : <div className="cs2-empty is-sm">No connections{filter === 'all' ? ' yet' : ' of this type'}.</div>}</div>}
        <aside className="cs2-mside cs2-mside3" aria-label={selectedLink ? 'Selected connection' : 'Selected study'}>
          {selectedLink ? (() => { const info = connectionRelationship(selectedLink.relationship); const Icon = relIcon(selectedLink.relationship); const a = byId(selectedLink.source.id), b = byId(selectedLink.target.id); return <>
            <header className={`cs2-msh3 is-${CS2_REL_TONE[selectedLink.relationship]}`}><span className="cs2-eb">Connection</span><h3><Icon size={18}/>{info?.label}</h3></header>
            <div className="cs2-msb">
              <p className={`cs2-msent is-${CS2_REL_TONE[selectedLink.relationship]}`}>{info?.directional ? <><b>{cs2Short(a)}</b> <em>{info.verb}</em> <b>{cs2Short(b)}</b></> : <><b>{cs2Short(a)}</b> and <b>{cs2Short(b)}</b> <em>{info?.verb}</em></>}</p>
              <div><span className="cs2-tplbl">Why they are connected</span><p className="cs2-mwhy">{selectedLink.explanation}</p></div>
              <div className="cs2-mrow"><button type="button" className="cs2-btn" onClick={() => setDialog({ connection: selectedLink })}><SlidersHorizontal size={14}/>Edit</button><button type="button" className="cs2-btn is-danger" onClick={() => onRemove(selectedLink.id)}><Trash2 size={14}/>Remove connection</button></div>
              <div className="cs2-mrow">{[a, b].map((study) => <button type="button" key={study.id} className="cs2-btn" onClick={() => setSelection({ kind: 'study', id: study.id })}><FileText size={14}/>{cs2Short(study)}</button>)}</div>
            </div>
          </>; })() : selectedStudy ? (() => { const out = linksOf(selectedStudy.id).filter((item) => item.source.id === selectedStudy.id); const inc = linksOf(selectedStudy.id).filter((item) => item.target.id === selectedStudy.id); return <>
            <header className="cs2-msh3 is-acc"><span className="cs2-eb">Case study</span><h3>{studyTitle(selectedStudy)}</h3><Cs2Status status={selectedStudy.status}/></header>
            <div className="cs2-msb">
              <button type="button" className="cs2-btn is-pri is-full" onClick={() => onOpenStudy(selectedStudy.id)}>Open study</button>
              <div><span className="cs2-tplbl">Points to ({out.length})</span>{out.length ? out.map((item) => row(item, item.target.id, true)) : <span className="cs2-mut">Nothing yet.</span>}</div>
              <div><span className="cs2-tplbl">Pointed to by ({inc.length})</span>{inc.length ? inc.map((item) => row(item, item.source.id, false)) : <span className="cs2-mut">Nothing yet.</span>}</div>
              <button type="button" className="cs2-btn is-full" onClick={() => setDialog({ fromId: selectedStudy.id })} disabled={studies.length < 2}><Link2 size={15}/>Connect to another study</button>
            </div>
          </>; })() : <div className="cs2-msb"><span className="cs2-mut">Click a study or a link to see its details.</span></div>}
        </aside>
      </div>}
    {dialog && <Cs2ConnectDialog studies={studies} fromId={dialog.fromId} connection={dialog.connection || null} connections={usable} onRemove={onRemove} onClose={() => setDialog(null)} onSave={(fields) => dialog.connection ? onEdit(dialog.connection.id, fields) : onCreate(fields)}/>}
  </div>;
}

// Templates tab (stage 4) plus the New Case Study and Add-from-template dialogs.
const templateGuidance = (template, title) => template?.guidance?.[title] || templateSections(template).find((item) => item.title === title)?.guidance || '';
function Cs2Dialog({ labelledBy, wide = false, small = false, className = '', role = 'dialog', onClose, busy = false, children }) {
  const backdrop = useRef(null);
  useEffect(() => {
    const escape = (event) => {
      if (event.key !== 'Escape' || busy) return;
      // Only the top-most Case Studies dialog closes, so a confirmation never takes its parent with it.
      const open = document.querySelectorAll('.cs2-bk');
      if (open[open.length - 1] !== backdrop.current) return;
      event.preventDefault(); onClose();
    };
    document.addEventListener('keydown', escape); return () => document.removeEventListener('keydown', escape);
  }, [busy, onClose]);
  return cs2Portal(<div ref={backdrop} className="cs2 cs2-bk" role="presentation" onPointerDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
    <div className={`cs2-modal${wide ? ' is-wide' : ''}${small ? ' is-sm' : ''}${className ? ` ${className}` : ''}`} role={role} aria-modal="true" aria-labelledby={labelledBy}>{children}</div>
  </div>);
}
function Cs2DialogHead({ id, eyebrow, title, intro, onClose, busy = false }) {
  return <header><div><span className="cs2-eb">{eyebrow}</span><h2 id={id}>{title}</h2><p>{intro}</p></div><button type="button" className="cs2-ic" aria-label="Close" onClick={onClose} disabled={busy}><X size={18}/></button></header>;
}
// Starting points: group, icon and colour for the built-in templates. Personal templates sit under "Your templates".
const CS2_STARTERS = {
  'trading-setup-research': ['Research', Target, 'acc'], 'strategy-validation': ['Research', ShieldCheck, 'gain'], 'market-structure-study': ['Research', Network, 'plum'], research: ['Research', FlaskConical, 'blu'],
  backtest: ['Testing', BarChart3, 'blu'], playbook: ['Quick', BookOpen, 'warn'], learning: ['Quick', NotebookTabs, 'warn'], blank: ['Quick', FileText, 'mut'],
};
const CS2_STARTER_GROUPS = ['Research', 'Testing', 'Quick', 'Your templates'];
const CS2_NOTEBOOK_TONES = ['acc', 'warn', 'blu', 'plum', 'gain', 'loss'];
const CS2_MARKET_CHIPS = ['GBPUSD', 'EURUSD', 'XAUUSD', 'USDJPY', 'GBPJPY'];
const CS2_TEMPLATE_ICONS = { target: Target, shield: ShieldCheck, network: Network, flask: FlaskConical, chart: BarChart3, book: BookOpen, notebook: NotebookTabs, file: FileText, sparkles: Sparkles, trend: TrendingUp, layers: LayoutTemplate, focus: Focus };
const CS2_TEMPLATE_TONES = ['acc', 'gain', 'blu', 'plum', 'warn', 'loss'];
const cs2Starter = (template) => template?.scope === 'Personal' ? ['Your templates', CS2_TEMPLATE_ICONS[template.icon] || LayoutTemplate, CS2_TEMPLATE_TONES.includes(template.tone) ? template.tone : 'acc'] : CS2_STARTERS[template?.id] || ['Quick', FileText, 'mut'];
const cs2Hint = (template, name) => { const text = templateGuidance(template, name).split(/(?<=\.)\s/)[0].replace(/\.$/, ''); return text.length > 64 ? `${text.slice(0, 61).trim()}…` : text; };
function Cs2NewStudyDialog({ templates, notebooks, studies = [], initialTemplateId, onCreate, onCreateNotebook, onClose }) {
  const initial = useMemo(() => ({ ...initialCaseStudyDraft({ notebooks, templates }), ...(initialTemplateId ? { templateId: initialTemplateId } : {}) }), []);
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');
  const [nbOpen, setNbOpen] = useState(false);
  const [nbName, setNbName] = useState(null);
  const template = templates.find((item) => item.id === draft.templateId) || templates[0];
  const sections = templateSectionNames(template);
  const outline = template?.id === 'backtest' ? [...sections.map((name) => ({ name, hint: cs2Hint(template, name) })), { name: 'Backtest results', hint: 'Import your trades · the report builds itself', backtest: true }] : sections.map((name) => ({ name, hint: cs2Hint(template, name) }));
  const [, StarterIcon, starterTone] = cs2Starter(template);
  const notebookTone = (id) => CS2_NOTEBOOK_TONES[Math.max(0, notebooks.findIndex((item) => item.id === id)) % CS2_NOTEBOOK_TONES.length];
  const notebook = notebooks.find((item) => item.id === draft.notebookId);
  const patch = (key, value) => { setDraft((current) => ({ ...current, [key]: value })); setError(''); };
  const close = () => onClose(hasCaseStudyDraftChanges(draft, initial));
  const visible = templates.filter((item) => !query.trim() || `${item.name} ${item.description}`.toLowerCase().includes(query.trim().toLowerCase()));
  const market = draft.instrument.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const addNotebook = async () => { const name = (nbName || '').trim(); if (!name || !onCreateNotebook) return; const id = await onCreateNotebook(name); if (id) patch('notebookId', id); setNbName(null); setNbOpen(false); };
  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const problem = caseStudyDraftError(draft);
    if (problem) { setError('Give your study a title to continue.'); return; }
    setBusy(true);
    try { if (!await onCreate(draft, template)) setError('The study could not be saved. Try again.'); }
    catch (reason) { setError(reason?.message || 'The study could not be saved. Try again.'); }
    finally { setBusy(false); }
  };
  return <Cs2Dialog labelledBy="cs2-new-title" wide className="cs2-nw" onClose={close} busy={busy}>
    <form className="cs2-nwg" onSubmit={submit} onPointerDown={(event) => { if (nbOpen && !event.target.closest('.cs2-nwnb')) { setNbOpen(false); setNbName(null); } }}>
      <aside className="cs2-nwrail">
        <div className="cs2-nwh"><span className="cs2-eb">Create research</span><h2 id="cs2-new-title">New Case Study</h2><p>Pick a starting point. You can add or rename sections later.</p></div>
        <label className="cs2-nws"><Search size={14}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search starting points…" aria-label="Search starting points"/></label>
        <div className="cs2-nwl" role="radiogroup" aria-label="Starting point">
          {CS2_STARTER_GROUPS.map((group) => { const items = visible.filter((item) => cs2Starter(item)[0] === group); return items.length ? <div key={group} className="cs2-nwgrp"><span className="cs2-cgn">{group}</span>
            {items.map((item) => { const [, Icon, tone] = cs2Starter(item); const on = item.id === template?.id; const count = templateSectionNames(item).length + (item.id === 'backtest' ? 1 : 0); return <button type="button" role="radio" aria-checked={on} key={item.id} className={`cs2-nwt is-${tone}${on ? ' is-on' : ''}`} onClick={() => patch('templateId', item.id)}>
              <span className="cs2-cri"><Icon size={16}/></span><span className="cs2-cpt"><b>{item.name}{item.id === 'backtest' && <em className="cs2-nwnew">New</em>}</b><small>{item.description}</small></span><i>{count}</i>
            </button>; })}</div> : null; })}
          {!visible.length && <p className="cs2-mut cs2-nwnone">No starting points match.</p>}
        </div>
      </aside>
      <div className="cs2-nwm">
        <button type="button" className="cs2-ic cs2-nwx" aria-label="Close" onClick={close} disabled={busy}><X size={18}/></button>
        <div className="cs2-nwb">
          <label className="cs2-nwf"><small className="cs2-clbl"><span className="cs2-clq">Case study title <u>*</u></span></small><input className="cs2-nwtitle" autoFocus value={draft.title} onChange={(event) => patch('title', event.target.value)} placeholder="e.g. NY AM liquidity sweep" aria-invalid={!!error && !draft.title.trim()}/></label>
          <div className="cs2-nw2">
            <div className="cs2-nwf cs2-nwnb"><small className="cs2-clbl">Notebook</small>
              <button type="button" className="cs2-nwpick" aria-haspopup="listbox" aria-expanded={nbOpen} onClick={() => { setNbOpen(!nbOpen); setNbName(null); }}><i className={`cs2-nwdot is-${notebookTone(draft.notebookId)}`}/><b>{notebook?.name || 'Choose a notebook'}</b><ChevronDown size={15}/></button>
              {nbOpen && <div className="cs2-cdd cs2-nwdd" role="listbox" aria-label="Notebook">
                <div className="cs2-cdl">{notebooks.map((item) => { const count = studies.filter((study) => study.notebookId === item.id && !study.archived).length; return <button type="button" role="option" aria-selected={item.id === draft.notebookId} key={item.id} className={item.id === draft.notebookId ? 'is-on' : ''} onClick={() => { patch('notebookId', item.id); setNbOpen(false); }}><i className={`cs2-nwdot is-${notebookTone(item.id)}`}/><span className="cs2-cpt"><b>{item.name}</b></span><small>{count} {count === 1 ? 'study' : 'studies'}</small>{item.id === draft.notebookId && <Check size={14}/>}</button>; })}</div>
                {onCreateNotebook && (nbName === null ? <button type="button" className="cs2-nwadd" onClick={() => setNbName('')}><Plus size={14}/>New notebook</button>
                  : <div className="cs2-nwnew2"><input autoFocus value={nbName} onChange={(event) => setNbName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addNotebook(); } if (event.key === 'Escape') { event.stopPropagation(); setNbName(null); } }} placeholder="Notebook name"/><button type="button" className="cs2-btn is-pri" disabled={!nbName.trim()} onClick={addNotebook}>Add</button></div>)}
              </div>}
            </div>
            <div className="cs2-nwf"><small className="cs2-clbl"><span className="cs2-clq">Instrument or market <i>optional</i></span></small><input className="cs2-nwin" value={draft.instrument} onChange={(event) => patch('instrument', event.target.value)} placeholder="e.g. EUR/USD"/>
              <div className="cs2-nwchips">{CS2_MARKET_CHIPS.map((chip) => <button type="button" key={chip} aria-pressed={market === chip} className={market === chip ? 'is-on' : ''} onClick={() => patch('instrument', chip)}>{chip}</button>)}</div>
            </div>
          </div>
          <label className="cs2-nwf"><small className="cs2-clbl"><span className="cs2-clq">Research context <i>optional</i></span></small><textarea className="cs2-nwctx" rows={3} value={draft.context} onChange={(event) => patch('context', event.target.value)} placeholder="What are you investigating? The setup, market context, or the question you want to test."/></label>
          <section className={`cs2-nwout is-${starterTone}`} aria-label="Sections in this study">
            <header><span className="cs2-cri"><StarterIcon size={15}/></span><b>What you'll get · {template?.name}</b><small>{outline.length} {outline.length === 1 ? 'section' : 'sections'}</small></header>
            <div className="cs2-nwsecs">{outline.map((item, index) => <div key={item.name} className={item.backtest ? 'is-bt' : ''}><i>{item.backtest ? <BarChart3 size={13}/> : String(index + 1).padStart(2, '0')}</i><span className="cs2-cpt"><b>{item.name}</b>{item.hint && <small>{item.hint}</small>}</span></div>)}</div>
          </section>
        </div>
        <footer className="cs2-nwft">
          {error ? <span className="cs2-err" role="alert">{error}</span> : <span className="cs2-nwsum"><i className={`cs2-nwdot is-${starterTone}`}/><b>{template?.name}</b> · {outline.length} sections · {notebook?.name || 'No notebook'}{market ? ` · ${market}` : ''}</span>}
          <button type="button" className="cs2-btn" onClick={close} disabled={busy}>Cancel</button><button type="submit" className="cs2-btn is-pri" disabled={busy}><Plus size={15}/>{busy ? 'Creating…' : 'Create draft'}</button>
        </footer>
      </div>
    </form>
  </Cs2Dialog>;
}
function Cs2AddTemplateDialog({ study, templates, onClose, onApply }) {
  const [selectedId, setSelectedId] = useState(templates[0]?.id || '');
  const [openId, setOpenId] = useState(null);
  const template = templates.find((item) => item.id === selectedId) || templates[0];
  const have = new Set((study.sections || []).map((name) => String(name).trim().toLocaleLowerCase()));
  const names = templateSectionNames(template);
  const adding = names.filter((name) => !have.has(name.toLocaleLowerCase()));
  return <Cs2Dialog labelledBy="cs2-add-title" onClose={onClose}>
    <Cs2DialogHead id="cs2-add-title" eyebrow="Extend this study" title="Add from template" intro="Only missing sections are added. Your notes and evidence stay untouched." onClose={onClose}/>
    <div className="cs2-mbody">
      <div className="cs2-f cse-connection-field"><small>Template</small><CaseStudyDropdown id="cs2-add-template" label="Template" value={template?.id} options={templates.map((item) => ({ value: item.id, label: item.name }))} openId={openId} setOpenId={setOpenId} onChange={setSelectedId}/></div>
      <div className="cs2-ap">{names.map((name) => { const present = have.has(name.toLocaleLowerCase()); return <div key={name} className={present ? 'is-has' : 'is-add'}><span>{name}</span><em>{present ? 'Already present' : 'Will add'}</em></div>; })}</div>
    </div>
    <footer><button type="button" className="cs2-btn" onClick={onClose}>Cancel</button><button type="button" className="cs2-btn is-pri" disabled={!adding.length} onClick={() => onApply(template)}>Add {adding.length} {adding.length === 1 ? 'section' : 'sections'}</button></footer>
  </Cs2Dialog>;
}
function Cs2TemplateDialog({ template, builtIns = [], onClose, onSave }) {
  const confirm = useConfirmation();
  const [name, setName] = useState(template.name || '');
  const [description, setDescription] = useState(template.description || '');
  const [icon, setIcon] = useState(template.icon || 'layers');
  const [tone, setTone] = useState(CS2_TEMPLATE_TONES.includes(template.tone) ? template.tone : 'acc');
  const [sections, setSections] = useState(() => templateEditorRows(template));
  const [focusId, setFocusId] = useState(null);
  const [dragId, setDragId] = useState(null);
  const inputs = useRef({});
  const initial = useRef(null);
  if (initial.current === null) initial.current = JSON.stringify({ name, description, icon, tone, sections });
  useEffect(() => { if (!focusId) return; inputs.current[focusId]?.focus(); setFocusId(null); }, [focusId]);
  const patch = (id, partial) => setSections((current) => current.map((section) => section.id === id ? { ...section, ...partial } : section));
  const move = (index, direction) => setSections((current) => { const next = [...current]; const target = index + direction; if (target < 0 || target >= next.length) return current; [next[index], next[target]] = [next[target], next[index]]; return next; });
  const add = () => { const next = { id: uid('template-section'), title: '', guidance: '' }; setSections((current) => [...current, next]); setFocusId(next.id); };
  const startFrom = async (source) => { const filled = sections.some((section) => section.guidance.trim() || (section.title.trim() && section.title.trim() !== 'Overview')) || sections.length > 1; if (filled && !await confirm({ title: `Start from ${source.name}?`, description: 'Your current sections are replaced with its sections and writing prompts.', confirmLabel: 'Replace sections' })) return; setSections(templateSections(source).filter((item) => item.title !== 'Backtest results').map((item) => ({ id: uid('template-section'), title: item.title, guidance: templateGuidance(source, item.title) }))); };
  const save = () => { const titles = sections.map((section) => section.title.trim()).filter(Boolean); const guidance = Object.fromEntries(sections.map((section) => [section.title.trim(), section.guidance.trim()]).filter(([title, value]) => title && value)); onSave({ name, description, sections: titles, guidance, icon, tone }); };
  const close = async () => { const changed = initial.current !== JSON.stringify({ name, description, icon, tone, sections }); if (!changed || await confirm({ title: 'Discard template changes?', description: 'Your unsaved template edits will be lost.', confirmLabel: 'Discard changes', tone: 'danger' })) onClose(); };
  const Icon = CS2_TEMPLATE_ICONS[icon] || LayoutTemplate;
  const named = sections.filter((section) => section.title.trim());
  return <Cs2Dialog labelledBy="cs2-tpl-title" wide className={`cs2-te is-${tone}`} onClose={close}>
    <form className="cs2-teg" onSubmit={(event) => { event.preventDefault(); if (name.trim()) save(); }}>
      <div className="cs2-tem">
        <header className="cs2-teh"><div><span className="cs2-eb">Personal template</span><h2 id="cs2-tpl-title">{template.id ? 'Edit template' : 'New template'}</h2></div><button type="button" className="cs2-ic" aria-label="Close" onClick={close}><X size={18}/></button></header>
        <div className="cs2-teb">
          <div className="cs2-teid"><span className="cs2-tpi"><Icon size={26}/></span><div><input className="cs2-tename" autoFocus required value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. London sweep study" aria-label="Template name"/><input className="cs2-tedesc" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What this structure is for (shown in the starting-point list)" aria-label="Description"/></div></div>
          <div className="cs2-te2">
            <div><span className="cs2-tplbl">Colour</span><div className="cs2-tepal" role="radiogroup" aria-label="Colour">{CS2_TEMPLATE_TONES.map((item) => <button type="button" role="radio" aria-checked={tone === item} aria-label={item} key={item} className={`is-${item}${tone === item ? ' is-on' : ''}`} onClick={() => setTone(item)}/>)}</div></div>
            <div><span className="cs2-tplbl">Icon</span><div className="cs2-teics" role="radiogroup" aria-label="Icon">{Object.entries(CS2_TEMPLATE_ICONS).map(([key, ItemIcon]) => <button type="button" role="radio" aria-checked={icon === key} aria-label={key} key={key} className={icon === key ? 'is-on' : ''} onClick={() => setIcon(key)}><ItemIcon size={15}/></button>)}</div></div>
          </div>
          <div><span className="cs2-tplbl">Start from <i>copies its sections in</i></span><div className="cs2-nwchips">{builtIns.map((item) => <button type="button" key={item.id} onClick={() => startFrom(item)}>{item.name}</button>)}</div></div>
          <div><span className="cs2-tplbl">Sections <i>{sections.length} · drag or use the arrows to reorder</i></span>
            <div className="cs2-tesecs">{sections.map((section, index) => <div key={section.id} className={`cs2-tesec${dragId === section.id ? ' is-drag' : ''}`} draggable onDragStart={(event) => { setDragId(section.id); event.dataTransfer.effectAllowed = 'move'; }} onDragEnd={() => setDragId(null)} onDragOver={(event) => { if (dragId) event.preventDefault(); }} onDrop={(event) => { event.preventDefault(); if (!dragId || dragId === section.id) return; setSections((current) => { const from = current.findIndex((item) => item.id === dragId); const next = [...current]; const [moved] = next.splice(from, 1); next.splice(index, 0, moved); return next; }); setDragId(null); }}>
              <span className="cs2-tegrip" aria-hidden="true"><GripVertical size={16}/></span>
              <span className="cs2-tenum">{String(index + 1).padStart(2, '0')}</span>
              <div className="cs2-tefields"><input ref={(node) => { inputs.current[section.id] = node; }} aria-label={`Section ${index + 1}`} required value={section.title} onChange={(event) => patch(section.id, { title: event.target.value })} placeholder="Section name"/><textarea rows={1} aria-label={`Writing prompt for ${section.title || `section ${index + 1}`}`} value={section.guidance} onChange={(event) => patch(section.id, { guidance: event.target.value })} placeholder="Optional writing prompt, e.g. what to write here"/></div>
              <span className="cs2-teacts"><button type="button" aria-label={`Move ${section.title || 'section'} up`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp size={14}/></button><button type="button" aria-label={`Move ${section.title || 'section'} down`} disabled={index === sections.length - 1} onClick={() => move(index, 1)}><ArrowDown size={14}/></button><button type="button" className="is-x" aria-label={`Remove ${section.title || 'section'}`} disabled={sections.length === 1} onClick={() => setSections((current) => current.filter((item) => item.id !== section.id))}><X size={14}/></button></span>
            </div>)}</div>
            <button type="button" className="cs2-teadd" onClick={add}><Plus size={15}/>Add section</button>
          </div>
        </div>
        <footer className="cs2-teft"><span>New studies start with these sections. Existing studies never change.</span><button type="button" className="cs2-btn" onClick={close}>Cancel</button><button type="submit" className="cs2-btn is-pri" disabled={!name.trim()}>Save template</button></footer>
      </div>
      <aside className="cs2-tepv"><span className="cs2-tplbl">Preview</span>
        <div className="cs2-tecard"><span className="cs2-cri"><Icon size={16}/></span><span className="cs2-cpt"><b>{name.trim() || 'Untitled template'}</b><small>{description.trim() || 'Your own structure'} · {named.length} {named.length === 1 ? 'section' : 'sections'}</small></span></div>
        <span className="cs2-tplbl">A new study's page</span>
        <div className="cs2-tepaper">{named.length ? named.map((section, index) => <div key={section.id}><b><i>{String(index + 1).padStart(2, '0')}</i>{section.title}</b>{section.guidance.trim() ? <p>{section.guidance}</p> : <><em/><em/></>}</div>) : <span className="cs2-mut">Add a section to see the page.</span>}</div>
        <p className="cs2-mut">Writing prompts show as grey hints in each section until you start typing.</p>
      </aside>
    </form>
  </Cs2Dialog>;
}
function Cs2Templates({ templates, studies = [], onUse, onDuplicate, onRemove, onNew, onEdit, onOpenStudy }) {
  const [scope, setScope] = useState('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(templates[0]?.id || '');
  const builtIn = templates.filter((item) => item.scope === 'Built-in'), mine = templates.filter((item) => item.scope !== 'Built-in');
  const needle = query.trim().toLowerCase();
  const list = (scope === 'built' ? builtIn : scope === 'mine' ? mine : templates).filter((item) => !needle || `${item.name} ${item.description}`.toLowerCase().includes(needle));
  const selected = list.find((item) => item.id === selectedId) || list[0] || null;
  const sections = templateSections(selected);
  const isMine = selected?.scope !== 'Built-in';
  const usedBy = (id) => studies.filter((study) => study.templateId === id && !study.archived);
  const using = selected ? usedBy(selected.id) : [];
  const outline = selected?.id === 'backtest' ? [...sections.map((item) => ({ ...item, guide: templateGuidance(selected, item.title) })), { id: 'backtest-results', title: 'Backtest results', guide: 'Import trades; the report, charts and findings build themselves.', backtest: true }] : sections.map((item) => ({ ...item, guide: templateGuidance(selected, item.title) }));
  const [group, Icon, tone] = cs2Starter(selected);
  return <div className="cs2-tg2">
    <section className="cs2-tl2" aria-label="Templates">
      <div className="cs2-chp" role="group" aria-label="Template filter">{[['all', 'All', templates.length], ['built', 'Built-in', builtIn.length], ['mine', 'Mine', mine.length]].map(([id, label, count]) => <button type="button" key={id} aria-pressed={scope === id} className={scope === id ? 'is-on' : ''} onClick={() => setScope(id)}>{label}<b>{count}</b></button>)}</div>
      <label className="cs2-nws"><Search size={14}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search templates…" aria-label="Search templates"/></label>
      <div className="cs2-tll">{CS2_STARTER_GROUPS.map((name) => { const items = list.filter((item) => cs2Starter(item)[0] === name); return items.length ? <div key={name} className="cs2-nwgrp"><span className="cs2-cgn">{name}</span>
        {items.map((item) => { const [, ItemIcon, itemTone] = cs2Starter(item); const on = selected?.id === item.id; return <button type="button" key={item.id} aria-pressed={on} className={`cs2-nwt is-${itemTone}${on ? ' is-on' : ''}`} onClick={() => setSelectedId(item.id)}><span className="cs2-cri"><ItemIcon size={16}/></span><span className="cs2-cpt"><b>{item.name}</b><small>{item.description}</small></span><i>{templateSections(item).length + (item.id === 'backtest' ? 1 : 0)}</i></button>; })}
      </div> : null; })}
        {!list.length && <p className="cs2-mut cs2-nwnone">{scope === 'mine' && !needle ? 'No templates of your own yet. Duplicate a built-in one or start a new one.' : 'No templates match.'}</p>}
      </div>
      <button type="button" className="cs2-btn cs2-tnew" onClick={onNew}><Plus size={15}/>New template</button>
    </section>
    {selected && <section className={`cs2-tp2 is-${tone}`} aria-label="Template preview">
      <header className="cs2-tph">
        <div className="cs2-tphr"><span className="cs2-tpi"><Icon size={24}/></span><div><span className="cs2-eb">{isMine ? 'My template' : `${group} template`}</span><h2>{selected.name}{!isMine && <em className="cs2-tplock"><ShieldCheck size={12}/>Built-in</em>}</h2>{selected.description && <p>{selected.description}</p>}</div></div>
        <div className="cs2-tpst"><div><b>{outline.length}</b><small>sections</small></div><div><b>{outline.filter((item) => item.guide).length}</b><small>with writing prompts</small></div><div><b>{using.length}</b><small>{using.length === 1 ? 'study uses it' : 'studies use it'}</small></div></div>
        <div className="cs2-tact">
          <button type="button" className="cs2-btn is-pri" onClick={() => onUse(selected.id)}><Plus size={15}/>Use template</button>
          <button type="button" className="cs2-btn" onClick={() => { const copy = onDuplicate(selected); if (copy?.id) { setScope('mine'); setSelectedId(copy.id); } }}><Copy size={15}/>{isMine ? 'Duplicate' : 'Duplicate & edit'}</button>
          {isMine && <><button type="button" className="cs2-btn" onClick={() => onEdit(selected)}><SlidersHorizontal size={15}/>Edit</button><button type="button" className="cs2-btn is-danger" onClick={() => onRemove(selected.id)}><Trash2 size={15}/>Delete</button></>}
        </div>
      </header>
      <div className="cs2-tpb">
        <div><span className="cs2-tplbl">Sections and writing prompts</span>
          <ol className="cs2-tptl">{outline.map((item, index) => <li key={item.id || item.title} className={item.backtest ? 'is-bt' : ''}><i>{item.backtest ? <BarChart3 size={14}/> : String(index + 1).padStart(2, '0')}</i><div><b>{item.title}</b><p className={item.guide ? '' : 'is-empty'}>{item.guide || 'No prompt · a blank page to write in'}</p></div></li>)}</ol>
        </div>
        <aside className="cs2-tpside">
          <div className="cs2-tpcard"><span className="cs2-tplbl">Page preview</span><div className="cs2-tppaper">{outline.slice(0, 5).map((item) => <span key={item.title}><i/><em/><em/></span>)}</div></div>
          <div className="cs2-tpcard"><span className="cs2-tplbl">Studies using it</span>{using.length ? using.slice(0, 6).map((study) => <button type="button" key={study.id} className="cs2-lk" onClick={() => onOpenStudy?.(study.id)}><FileText size={14}/><span>{studyTitle(study)}</span><Cs2Status status={study.status}/></button>) : <span className="cs2-mut">No studies use it yet.</span>}</div>
          <div className="cs2-tpcard"><span className="cs2-tplbl">{isMine ? 'Your template' : 'Built-in templates'}</span><span className="cs2-mut">{isMine ? 'Changes only affect new studies. Studies you already made from it keep their sections.' : 'Protected so they always stay the same. Duplicate one to make your own version you can rename, reorder and add prompts to.'}</span></div>
        </aside>
      </div>
    </section>}
  </div>;
}

// Study workspace (stage 5): top bar, outline, every section in one document with a shared
// formatting toolbar, and a side panel with Evidence, Links, Connections and Validate.
const cs2SectionText = (study, name, index) => richDocumentText(migrateSectionRichDocument(study, name, index));
const cs2Words = (text) => (String(text || '').trim().match(/\S+/g) || []).length;
const cs2Money = (value) => { const number = Number(value); if (!Number.isFinite(number)) return null; return `${number >= 0 ? '+' : '−'}$${Math.abs(number).toFixed(2)}`; };
const renameStudySection = (study, index, next) => {
  const sections = [...(study.sections || [])]; const old = sections[index]; sections[index] = next;
  const move = (map) => { if (!map || !Object.prototype.hasOwnProperty.call(map, old)) return map; const { [old]: value, ...rest } = map; return { ...rest, [next]: value }; };
  return { sections, sectionDocuments: move(study.sectionDocuments), sectionNotes: move(study.sectionNotes) };
};
const removeStudySection = (study, index) => {
  const sections = (study.sections || []).filter((_, position) => position !== index); const name = (study.sections || [])[index];
  const drop = (map) => { if (!map) return map; const { [name]: _removed, ...rest } = map; return rest; };
  const patch = { sections, sectionDocuments: drop(study.sectionDocuments), sectionNotes: drop(study.sectionNotes) };
  if (index === 0) {
    // The first section mirrors into the legacy overview fields; hand that role to the new first section.
    const next = { ...study, ...patch };
    const document = sections[0] ? migrateSectionRichDocument({ ...next, richDocument: null, body: '' }, sections[0], 1) : emptyRichDocument();
    Object.assign(patch, { richDocument: document, body: richDocumentText(document) });
  }
  return patch;
};
function Cs2Toolbar({ editor, meta, onStoreImage, sections, activeIndex, onSelectSection }) {
  const fileInput = useRef(null);
  const [notice, setNotice] = useState('');
  const insertImage = async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !editor || editor.isDestroyed) return;
    try { await insertImageInView(editor.view, file, undefined, { saveImage:onStoreImage }); }
    catch (error) { setNotice(error.message); }
  };
  return <>
    <CaseStudyV8Toolbar editor={editor} meta={meta} sections={sections} activeIndex={activeIndex} floating
      onSelectSection={onSelectSection} advanced={caseStudyV8Preview(isLocalJournal())}
      onInsertImage={() => fileInput.current?.click()}/>
    <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" onChange={insertImage} hidden/>
    {notice && <p role="alert" className="rde-notice">{notice}</p>}
  </>;
}
function Cs2SectionHeading({ name, index, words, onRename, onRemove }) {
  const [draft, setDraft] = useState(name);
  useEffect(() => setDraft(name), [name]);
  const commit = () => { const next = draft.trim().replace(/\s+/g, ' '); if (!next || next === name) { setDraft(name); return; } if (!onRename(index, next)) setDraft(name); };
  return <div className="cs2-sh2"><b className="cs2-num">{String(index + 1).padStart(2, '0')}</b>
    <input className="cs2-sht" value={draft} onChange={(event) => setDraft(event.target.value)} onBlur={commit} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur(); } if (event.key === 'Escape') { setDraft(name); event.currentTarget.blur(); } }} aria-label={`Section ${index + 1} title`}/>
    <span className="cs2-wc">{words} {words === 1 ? 'word' : 'words'}</span>
    <button type="button" className="cs2-ic is-sm" aria-label={`Remove section ${name}`} onClick={() => onRemove(index)}><Trash2 size={14}/></button>
  </div>;
}
// The ☀ / ☾ paper takes the chosen theme's own light or dark look, whichever mode the app is in.
// Themes are kept on this device; their tokens come from the [data-theme] rules in themeTokens.css.
const paperTheme = (paper) => {
  if (paper !== 'light' && paper !== 'dark') return undefined;
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('tj:profile-palettes') || '{}'); } catch { /* default theme */ }
  return `${paper}-${normaliseProfilePalettes(saved)[paper]}`;
};
function Cs2StudyWorkspace({ study, workspace, templates, trades = [], markups = [], saveState, onRetrySave, storageNotice, syncStatus, profileName, onBack, onUpdate, onRemove, onDuplicate, onToggle, onAddEvidence, onSaveDocumentImage, onStoreDocumentImage, imageOwnerUserId, onViewEvidence, onExport, onSaveTemplate, onCreateConnection, onEditConnection, onDeleteConnection, onOpenStudy, onOpenViewer, onOpenTemplates, onOpenReview }) {
  const confirm = useConfirmation();
  const notify = useCs2Toast();
  const toggleLink = (field, id, added, removed) => { const linked = (study[field] || []).includes(id); onToggle(field, id); notify(linked ? removed : added); };
  const [focus, setFocus] = useState(false);
  // Paper colour is chosen on its own, separately from the app theme ('' follows the app).
  const [paper, setPaperState] = useState(() => { try { return localStorage.getItem('aai-cs-paper') || ''; } catch { return ''; } });
  const setPaper = (value) => { const next = paper === value ? '' : value; setPaperState(next); try { if (next) localStorage.setItem('aai-cs-paper', next); else localStorage.removeItem('aai-cs-paper'); } catch { /* kept for this visit */ } };
  const [tab, setTab] = useState('evidence');
  const [evidencePick, setEvidencePick] = useState(0);
  const [picker, setPicker] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [activeEditor, setActiveEditor] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [connectDialog, setConnectDialog] = useState(false);
  const [notice, setNotice] = useState('');
  const menuRef = useRef(null);
  const sectionRefs = useRef({});
  const pendingFocus = useRef(null);
  const sections = study.sections || [];
  const texts = sections.map((name, index) => cs2SectionText(study, name, index));
  const written = texts.filter((text) => text.trim().length > 20).length;
  const totalWords = texts.reduce((sum, text) => sum + cs2Words(text), 0);
  const linkedEvidence = (study.evidenceIds || []).map((id) => workspace.evidence.find((item) => item.id === id)).filter(Boolean);
  const freeEvidence = workspace.evidence.filter((item) => !(study.evidenceIds || []).includes(item.id));
  const usedBy = (id) => workspace.studies.filter((item) => (item.evidenceIds || []).includes(id)).length;
  const connections = caseStudyConnectionsForStudy(workspace, study.id).filter((item) => workspace.studies.some((other) => other.id === (item.source.id === study.id ? item.target.id : item.source.id)));
  const connectedBacktests = [...new Map(connections.map((item) => workspace.studies.find((other) => other.id === (item.source.id === study.id ? item.target.id : item.source.id))).filter((other) => other?.backtest && !other.archived).map((other) => [other.id, other])).values()];
  const review = normaliseCaseStudyReview(study.review);
  const readiness = reviewReadiness(study.review);
  const validated = study.status === 'Validated';
  const documentEvidence = Object.fromEntries(workspace.evidence.filter((item) => item.documentImageRef).map((item) => [item.documentImageRef, item]));
  const linkedTrades = (study.tradeIds || []).map((id) => trades.find((item) => item.id === id)).filter(Boolean);
  const linkedMarkups = (study.markupIds || []).map((id) => markups.find((item) => item.id === id)).filter(Boolean);
  const tradeLabel = (trade) => `${trade.asset || trade.instrument || 'Trade'} · ${trade.date || 'Undated'}${trade.direction ? ` · ${trade.direction}` : ''}`;
  const markupLabel = (markup) => `${markup.instrument || markup.market || 'Trade plan'} · ${markup.date || 'Undated'}${markup.bias ? ` · ${markup.bias}` : ''}`;
  useEffect(() => { if (!menuOpen) return undefined; const close = (event) => { if (!menuRef.current?.contains(event.target)) setMenuOpen(false); }; const escape = (event) => { if (event.key === 'Escape') { event.preventDefault(); setMenuOpen(false); } }; document.addEventListener('pointerdown', close); document.addEventListener('keydown', escape); return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape); }; }, [menuOpen]);
  useEffect(() => { if (!focus) return undefined; const exit = (event) => { if (event.key === 'Escape' && !event.defaultPrevented) setFocus(false); }; document.addEventListener('keydown', exit); return () => document.removeEventListener('keydown', exit); }, [focus]);
  useEffect(() => { if (pendingFocus.current == null) return; const node = sectionRefs.current[pendingFocus.current]; pendingFocus.current = null; node?.scrollIntoView({ block: 'start', behavior: 'smooth' }); node?.querySelector('.cs2-sht')?.select(); }, [sections.length]);
  const goTo = (key) => { setActiveIndex(key); sectionRefs.current[key]?.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
  const rename = (index, next) => {
    if (sections.some((name, position) => position !== index && name.toLocaleLowerCase() === next.toLocaleLowerCase())) { setNotice(`A section called “${next}” already exists.`); return false; }
    setNotice(''); onUpdate((latest) => renameStudySection(latest, index, next)); return true;
  };
  const removeSection = async (index) => {
    const hasText = texts[index]?.trim();
    if (sections.length <= 1) { setNotice('A study needs at least one section.'); return; }
    if (hasText && !await confirm({ title: 'Remove this section?', description: `“${sections[index]}” and its notes will be removed from this study.`, confirmLabel: 'Remove section', tone: 'danger' })) return;
    onUpdate((latest) => removeStudySection(latest, index));
    notify('Section removed');
  };
  const addSection = () => {
    let number = sections.length + 1; let name = `New section ${number}`;
    while (sections.some((item) => item.toLocaleLowerCase() === name.toLocaleLowerCase())) { number += 1; name = `New section ${number}`; }
    pendingFocus.current = sections.length;
    onUpdate({ sections: [...sections, name] });
  };
  const patchReview = (patch) => onUpdate((latest) => patchStudyReview(latest, patch, now()));
  const markValidated = () => { if (!readiness.ready) return; onUpdate((current) => ({ ...patchStudyReview(current, {}, now()), status: 'Validated', validation: { ...(current.validation || {}), validatedAt: now(), summary: review.conclusion } })); notify('Study validated'); };
  const removeConnection = async (id) => { if (await confirm({ title: 'Remove this connection?', description: 'The two studies stay as they are; only the link between them is removed.', confirmLabel: 'Remove connection', tone: 'danger' })) { await onDeleteConnection(id); notify('Connection removed'); } };
  const menuItem = (Icon, label, action, danger = false) => <button type="button" role="menuitem" className={danger ? 'is-danger' : ''} onClick={() => { setMenuOpen(false); action(); }}><Icon size={15}/>{label}</button>;
  const saveLabel = saveState || 'Saved';
  const tabs = [['evidence', 'Evidence', linkedEvidence.length], ['links', 'Links', linkedTrades.length + linkedMarkups.length], ['connections', 'Connections', connections.length], ['validate', 'Validate', null]];
  return <main className={`cs2 cs2-w${focus ? ' is-focus' : ''}`} data-paper={paper || undefined}>
    <header className="cs2-wbar">
      <button type="button" className="cs2-btn" onClick={onBack}><ArrowLeft size={15}/>Library</button>
      <div className="cs2-wnb cse-connection-field"><CaseStudyDropdown id="cs2-ws-notebook" label="Notebook" value={study.notebookId} options={workspace.notebooks.map((item) => ({ value: item.id, label: item.name }))} openId={openId} setOpenId={setOpenId} onChange={(value) => onUpdate({ notebookId: value })}/></div>
      <input className="cs2-wtt" value={study.title} onChange={(event) => onUpdate({ title: event.target.value })} placeholder="Untitled study" aria-label="Study title"/>
      <div className="cs2-wst cse-connection-field"><CaseStudyDropdown id="cs2-ws-status" label="Status" value={study.status || 'Draft'} options={STATUSES.map((item) => ({ value: item, label: item }))} openId={openId} setOpenId={setOpenId} onChange={(value) => onUpdate({ status: value })}/></div>
      <span className={`cs2-sv${/fail/i.test(saveLabel) ? ' is-bad' : /saving/i.test(saveLabel) ? ' is-busy' : ''}`} role="status">{/fail/i.test(saveLabel) ? <button type="button" onClick={onRetrySave}>Save failed · Retry</button> : <><Check size={13} strokeWidth={3}/><em>{saveLabel}</em></>}</span>
      <button type="button" className={`cs2-ic${study.favorite ? ' is-on' : ''}`} aria-pressed={!!study.favorite} aria-label={study.favorite ? 'Remove favorite' : 'Mark as favorite'} title="Favorite" onClick={() => onUpdate({ favorite: !study.favorite })}><Star size={16} fill={study.favorite ? 'currentColor' : 'none'}/></button>
      <button type="button" className={`cs2-ic${study.pinned ? ' is-on' : ''}`} aria-pressed={!!study.pinned} aria-label={study.pinned ? 'Unpin' : 'Pin to top'} title="Pin" onClick={() => onUpdate({ pinned: !study.pinned })}><Pin size={16}/></button>
      <div className="cs2-paper-pick" role="group" aria-label="Paper colour">
        <button type="button" aria-pressed={paper === 'light'} title={paper === 'light' ? 'Light paper · click to follow the app theme' : 'Light paper'} onClick={() => setPaper('light')}><Sun size={15}/></button>
        <button type="button" aria-pressed={paper === 'dark'} title={paper === 'dark' ? 'Dark paper · click to follow the app theme' : 'Dark paper'} onClick={() => setPaper('dark')}><Moon size={15}/></button>
      </div>
      <button type="button" className={`cs2-btn${focus ? ' is-on' : ''}`} aria-pressed={focus} onClick={() => setFocus((value) => !value)}><Focus size={15}/>Focus</button>
      <div className="cs2-more" ref={menuRef}><button type="button" className="cs2-ic" aria-label="More actions" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((value) => !value)}><MoreHorizontal size={16}/></button>
        {menuOpen && <div className="cs2-menu is-end" role="menu">
          {menuItem(ClipboardCheck, 'Full review', onOpenReview)}
          {menuItem(Copy, 'Duplicate study', () => { onDuplicate(); notify('Study duplicated'); })}
          {menuItem(LayoutTemplate, 'Save as template', () => { onSaveTemplate(''); notify('Saved to My templates'); })}
          {menuItem(Download, 'Export study', () => { onExport(); notify('Study exported'); })}
          {menuItem(Archive, study.archived ? 'Restore from archive' : 'Archive', () => { onUpdate({ archived: !study.archived }); notify(study.archived ? 'Study restored' : 'Study archived'); })}
          <hr/>
          {menuItem(Trash2, 'Delete study', onRemove, true)}
        </div>}
      </div>
    </header>
    <div className="cs2-wg">
      <aside className="cs2-out" aria-label="Study outline">
        <div className="cs2-org"><Cs2Ring value={written} total={sections.length} size={44}/><div><b>{written} of {sections.length}</b><small>sections written</small></div></div>
        <div className="cs2-ol">{sections.map((name, index) => <button type="button" key={`${name}-${index}`} className={`${texts[index].trim().length > 20 ? 'is-ok' : ''}${activeIndex === index ? ' is-on' : ''}`} onClick={() => goTo(index)}><b>{String(index + 1).padStart(2, '0')}</b><span>{name}</span><i><Check size={11} strokeWidth={3.4}/></i></button>)}
          {study.backtest && <button type="button" className={`${study.backtest.trades?.length ? 'is-ok' : ''}${activeIndex === 'backtest' ? ' is-on' : ''}`} onClick={() => goTo('backtest')}><b><BarChart3 size={13}/></b><span>Backtest results</span><i><Check size={11} strokeWidth={3.4}/></i></button>}
          <button type="button" className={`${linkedEvidence.length ? 'is-ok' : ''}${activeIndex === 'evidence' ? ' is-on' : ''}`} onClick={() => goTo('evidence')}><b><ImageIcon size={13}/></b><span>Chart evidence</span><i><Check size={11} strokeWidth={3.4}/></i></button></div>
        <div className="cs2-oa"><button type="button" className="cs2-btn is-full" onClick={addSection}><Plus size={14}/>Add section</button><button type="button" className="cs2-btn is-full" onClick={onOpenTemplates}><LayoutTemplate size={14}/>Add from template</button>{!study.backtest && <button type="button" className="cs2-btn is-full" onClick={() => { onUpdate({ backtest: emptyBacktest() }); window.setTimeout(() => goTo('backtest'), 80); }}><BarChart3 size={14}/>Add backtest</button>}</div>
      </aside>
      <section className="cs2-doc" aria-label="Study document" data-theme={paperTheme(paper)}>
        <Cs2Toolbar editor={activeEditor} sections={sections} activeIndex={activeIndex} onSelectSection={goTo} onStoreImage={onStoreDocumentImage} meta={`${totalWords} ${totalWords === 1 ? 'word' : 'words'} · Updated ${dateLabel(study.updatedAt)}`}/>
        {notice && <p className="cs2-err cs2-docn" role="alert">{notice}</p>}
        {sections.map((name, index) => <section className="cs2-sec" key={`${study.id}:${name}`} ref={(node) => { sectionRefs.current[index] = node; }} onFocusCapture={() => setActiveIndex(index)}>
          <Cs2SectionHeading name={name} index={index} words={cs2Words(texts[index])} onRename={rename} onRemove={removeSection}/>
          <RichDocumentBoundary value={texts[index]} onChange={(value) => onUpdate((latest) => patchSectionRichDocument(latest, name, index, { version: 1, content: { type: 'doc', content: String(value).split(/\n{2,}/).map((block) => ({ type: 'paragraph', content: block ? [{ type: 'text', text: block }] : undefined })) } }))}>
            <RichDocumentEditor bare document={study.sectionDocuments?.[name] || (index === 0 && study.richDocument) || migrateSectionRichDocument(study, name, index)} advanced={caseStudyV8Preview(isLocalJournal())} placeholder={templateGuidance(templates.find((item) => item.id === study.templateId), name) || 'Write your notes here…'} onChange={(document) => onUpdate((latest) => patchSectionRichDocument(latest, name, index, document))} onFocusEditor={setActiveEditor} saveState={saveState} sectionName={name} documentEvidence={documentEvidence} onSaveImage={onSaveDocumentImage} onStoreImage={onStoreDocumentImage} imageOwnerUserId={imageOwnerUserId} onViewEvidence={onViewEvidence}/>
          </RichDocumentBoundary>
        </section>)}
        {study.backtest && <section className="cs2-sec" ref={(node) => { sectionRefs.current.backtest = node; }}>
          <CaseStudyBacktest value={study.backtest} liveTrades={linkedTrades} onLinkTrades={() => setTab('links')} onChange={(next) => onUpdate({ backtest: next })} onRemove={() => { onUpdate({ backtest: null }); notify('Backtest removed'); }}/>
        </section>}
        {connectedBacktests.length > 0 && <section className="cs2-sec">
          <div className="cs2-sh2"><b className="cs2-num"><BarChart3 size={15}/></b><h3>Backtests</h3><span className="cs2-wc">{connectedBacktests.length} connected</span></div>
          <div className="cs2-bts">{connectedBacktests.map((other) => <BacktestSummaryRow key={other.id} study={other} onOpen={() => onOpenStudy(other.id)}/>)}</div>
        </section>}
        <section className="cs2-sec" ref={(node) => { sectionRefs.current.evidence = node; }}>
          <div className="cs2-sh2"><b className="cs2-num"><ImageIcon size={15}/></b><h3>Chart evidence</h3><span className="cs2-wc">{linkedEvidence.length} attached</span></div>
          {linkedEvidence.length ? linkedEvidence.map((item) => <figure className="cs2-fig" key={item.id}><button type="button" className="cs2-fi" onClick={() => onOpenViewer(item.id)}><Cs2EvidenceThumb item={item}/><span className="cs2-go"><Eye size={14}/>Open viewer &amp; annotate</span></button><figcaption><b>{item.title}</b>{study.evidencePlacements?.[item.id]?.caption && <span>{study.evidencePlacements[item.id].caption}</span>}</figcaption></figure>)
            : <div className="cs2-empty is-sm">Attach a chart from the Evidence panel on the right.</div>}
        </section>
      </section>
      <aside className="cs2-pan" aria-label="Study tools">
        <h2 className="cs2-pth">Study tools</h2>
        <div className="cs2-ptabs" role="tablist">{tabs.map(([id, label, count]) => { const TabIcon = { evidence:ImageIcon, links:Link2, connections:Network, validate:ShieldCheck }[id]; return <button type="button" role="tab" key={id} aria-selected={tab === id} className={tab === id ? 'is-on' : ''} onClick={() => { setTab(id); setPicker(null); }}><span className="cs2-pti"><TabIcon size={17}/>{count ? <b>{count}</b> : null}</span>{label}</button>; })}</div>
        <div className="cs2-pb">
          {tab === 'evidence' && <>
            <button type="button" className="cs2-addev" aria-expanded={picker === 'evidence'} onClick={() => setPicker(picker === 'evidence' ? null : 'evidence')}><span className="cs2-addev-ic"><Plus size={17}/></span><span><b>Add evidence</b><small>Attach a chart from your library or upload one</small></span></button>
            {picker === 'evidence' && <div className="cs2-pick">{freeEvidence.length ? freeEvidence.map((item) => <button type="button" key={item.id} onClick={() => { toggleLink('evidenceIds', item.id, 'Evidence attached', 'Evidence detached'); setPicker(null); }}><span className="cs2-mini"><Cs2EvidenceThumb item={item}/></span><span>{item.title}</span><Plus size={14}/></button>) : <p className="cs2-mut">Everything in your library is attached.</p>}<button type="button" className="cs2-upl" onClick={() => { setPicker(null); onAddEvidence(); }}><Upload size={14}/>Upload a new image</button></div>}
            {linkedEvidence.length ? (() => { const index = Math.min(evidencePick, linkedEvidence.length - 1); const current = linkedEvidence[index]; const uses = usedBy(current.id); return <>
              <div className="cs2-msh"><b>Attached</b><small>{linkedEvidence.length} {linkedEvidence.length === 1 ? 'chart' : 'charts'}</small></div>
              <div className="cs2-evc">
                <button type="button" className="cs2-evshot" aria-label={`Open ${current.title} in the viewer`} onClick={() => onOpenViewer(current.id)}><Cs2EvidenceThumb item={current}/><span className="cs2-evzoom" aria-hidden="true"><Maximize2 size={15}/></span></button>
                {linkedEvidence.length > 1 && <div className="cs2-evstrip" role="tablist" aria-label="Attached charts">{linkedEvidence.map((item, position) => <button type="button" role="tab" key={item.id} aria-selected={position === index} className={position === index ? 'is-on' : ''} aria-label={`Show ${item.title}`} onClick={() => setEvidencePick(position)}><Cs2EvidenceThumb item={item}/></button>)}</div>}
                <div className="cs2-evb"><b>{current.title}</b>
                  <div className="cs2-evtags">{(current.tags || []).slice(0, 4).map((tag) => <span key={tag}>{tag}</span>)}<span>Used in {uses} {uses === 1 ? 'study' : 'studies'}</span></div>
                  <div className="cs2-evrow"><button type="button" className="cs2-btn is-pri is-sm" onClick={() => onOpenViewer(current.id)}>Open viewer</button><button type="button" className="cs2-ic is-sm" aria-label={`Detach ${current.title}`} title="Detach from this study" onClick={() => { setEvidencePick(0); toggleLink('evidenceIds', current.id, 'Evidence attached', 'Evidence detached'); }}><X size={14}/></button></div>
                </div>
              </div>
            </>; })()
              : <div className="cs2-empty is-sm">No evidence attached yet.</div>}
          </>}
          {tab === 'links' && [['trades', 'Trades', 'tradeIds', linkedTrades, trades, tradeLabel, 'a trade'], ['markups', 'Trade plans', 'markupIds', linkedMarkups, markups, markupLabel, 'a trade plan']].map(([key, title, field, linked, all, label, noun]) => <div className="cs2-lkg" key={key}>
            <div className="cs2-msh"><b>{title}</b><small>{linked.length} linked</small></div>
            {linked.length ? linked.map((item) => { const money = key === 'trades' ? cs2Money(item.netPnl ?? item.pnl) : null; const buy = /buy|long/i.test(item.direction || ''); const sell = /sell|short/i.test(item.direction || ''); const name = key === 'trades' ? item.asset || item.instrument || 'Trade' : item.instrument || item.market || 'Trade plan'; const detail = [item.date || 'Undated', key === 'markups' ? item.bias : item.session].filter(Boolean).join(' · '); return <div className="cs2-lkd" key={item.id}>{key === 'trades' ? <span className={`cs2-lks${buy ? ' is-buy' : sell ? ' is-sell' : ''}`}>{buy ? 'BUY' : sell ? 'SELL' : '—'}</span> : <span className="cs2-lks is-mk"><Pin size={14}/></span>}<span className="cs2-lkt"><b>{name}</b><small>{detail}</small></span>{money && <b className={money.startsWith('+') ? 'is-gain' : 'is-loss'}>{money}</b>}<button type="button" className="cs2-ic is-sm" aria-label={`Unlink ${label(item)}`} onClick={() => toggleLink(field, item.id, `${title.slice(0, -1)} linked`, `${title.slice(0, -1)} unlinked`)}><X size={13}/></button></div>; }) : <div className="cs2-empty is-sm">None linked.</div>}
            <button type="button" className="cs2-btn is-full" aria-expanded={picker === key} onClick={() => setPicker(picker === key ? null : key)}><Plus size={14}/>Link {noun}</button>
            {picker === key && <div className="cs2-pick">{all.filter((item) => !(study[field] || []).includes(item.id)).slice(0, 30).map((item) => <button type="button" key={item.id} onClick={() => { toggleLink(field, item.id, `${title.slice(0, -1)} linked`, `${title.slice(0, -1)} unlinked`); setPicker(null); }}><span>{label(item)}</span><Plus size={14}/></button>)}{!all.some((item) => !(study[field] || []).includes(item.id)) && <p className="cs2-mut">All linked.</p>}</div>}
          </div>)}
          {tab === 'connections' && <>
            <button type="button" className="cs2-btn is-pri is-full" onClick={() => setConnectDialog(true)} disabled={workspace.studies.filter((item) => !item.archived).length < 2}><Link2 size={15}/>Connect to a study</button>
            {connections.length ? connections.map((item) => { const outgoing = item.source.id === study.id; const other = workspace.studies.find((entry) => entry.id === (outgoing ? item.target.id : item.source.id)); const directional = isDirectionalCaseStudyRelationship(item.relationship); return <div className="cs2-con" key={item.id}>
              <b>{studyTitle(other)}</b><span className={`cs2-rel is-${CS2_REL_TONE[item.relationship]}`}>{directional ? (outgoing ? '→ ' : '← ') : ''}{relLabel(item.relationship)}</span>{item.explanation && <p>{item.explanation}</p>}
              <div className="cs2-row2"><button type="button" className="cs2-btn is-sm" onClick={() => onOpenStudy(other.id)}>Open study</button><button type="button" className="cs2-btn is-sm is-danger" onClick={() => removeConnection(item.id)}>Remove</button></div>
            </div>; }) : <div className="cs2-empty is-sm">No connected studies yet. Connect related research to build your knowledge network.</div>}
          </>}
          {tab === 'validate' && <>
            {validated && <div className="cs2-vok"><ShieldCheck size={26} strokeWidth={1.8}/><b>Validated</b><span>This study is marked as validated.</span><button type="button" className="cs2-btn is-full" onClick={() => onUpdate({ status: 'Researching' })}>Reopen for edits</button></div>}
            {(() => { const done = readiness.checks.filter((check) => check.complete).length; return <div className="cs2-vready"><span className="cs2-vring" style={{ '--p': `${Math.round(done / Math.max(1, readiness.checks.length) * 100)}%` }}><b>{done}/{readiness.checks.length}</b></span><div><b>{readiness.ready ? 'Ready to validate' : 'Not ready yet'}</b><small>{readiness.ready ? 'All required items are complete' : `${readiness.checks.length - done} ${readiness.checks.length - done === 1 ? 'item' : 'items'} left before you can validate`}</small></div></div>; })()}
            <div className="cs2-chk">{readiness.checks.map((check) => <div key={check.id} className={check.complete ? 'is-ok' : ''}><i><Check size={11} strokeWidth={3.4}/></i>{check.label}</div>)}</div>
            <div className="cs2-f"><small>Your assessment</small><div className="cs2-as" role="radiogroup" aria-label="Your assessment">{[['Supported', 'Evidence agrees with the hypothesis'], ['Inconclusive', 'Not enough clarity to decide'], ['Not Supported', 'Evidence contradicts it']].map(([value, hint]) => <button type="button" role="radio" key={value} aria-checked={review.assessment === value} className={review.assessment === value ? 'is-on' : ''} onClick={() => patchReview({ assessment: value })}><b>{value}</b><small>{hint}</small></button>)}</div></div>
            <label className="cs2-f"><small>Why did the evidence lead here?</small><textarea rows={3} value={review.explanation} onChange={(event) => patchReview({ explanation: event.target.value })} placeholder="Explain your assessment…"/></label>
            <label className="cs2-f"><small>Conclusion</small><textarea rows={3} value={review.conclusion} onChange={(event) => patchReview({ conclusion: event.target.value })} placeholder="What did you learn and what is next?"/></label>
            {!validated && <><button type="button" className="cs2-btn is-pri is-full" disabled={!readiness.ready} onClick={markValidated}><ShieldCheck size={15}/>Mark validated</button>{!readiness.ready && <p className="cs2-mut">Complete the three items above to validate.</p>}</>}
            <button type="button" className="cs2-btn is-full" onClick={onOpenReview}><ClipboardCheck size={15}/>Open full review</button>
          </>}
        </div>
        <p className="cs2-foot">{storageNotice || syncStatus || `Saved to ${profileName}'s profile library.`}</p>
      </aside>
    </div>
    {connectDialog && <Cs2ConnectDialog studies={workspace.studies.filter((item) => !item.archived)} fromId={study.id} connections={workspace.connections || []} onRemove={removeConnection} onClose={() => setConnectDialog(false)} onSave={async (fields) => { const created = await onCreateConnection(fields); notify('Connection created'); return created; }}/>}
  </main>;
}

// Stage 7: desktop confirmations, toasts and restore. On desktop every useConfirmation() call inside
// Case Studies gets the cs2 alert dialog; phones fall through to the app's own dialog unchanged.
const Cs2ToastContext = createContext(() => {});
const useCs2Toast = () => useContext(Cs2ToastContext);
function Cs2Feedback({ children }) {
  const appConfirm = useConfirmation();
  const [desktop, setDesktop] = useState(() => typeof window === 'undefined' || window.matchMedia(CS2_DESKTOP).matches);
  useEffect(() => { const media = window.matchMedia(CS2_DESKTOP), change = () => setDesktop(media.matches); media.addEventListener('change', change); return () => media.removeEventListener('change', change); }, []);
  const [ask, setAsk] = useState(null);
  const [toast, setToast] = useState(null);
  const pending = useRef(false);
  const lastFocus = useRef(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const confirm = useCallback((options) => {
    if (!desktop) return appConfirm(options);
    if (pending.current) return Promise.resolve(false);
    pending.current = true;
    lastFocus.current = document.activeElement;
    return new Promise((resolve) => setAsk({ title: 'Confirm action', description: '', confirmLabel: 'Confirm', cancelLabel: 'Cancel', ...options, resolve }));
  }, [desktop, appConfirm]);
  const settle = (value) => { if (!ask) return; pending.current = false; setAsk(null); ask.resolve(value); lastFocus.current?.focus?.(); };
  const notify = useCallback((message) => { if (!desktop || !message) return; clearTimeout(timer.current); setToast({ message, id: Date.now() }); timer.current = setTimeout(() => setToast(null), 2200); }, [desktop]);
  const danger = (ask?.tone || ask?.variant || 'danger') !== 'neutral';
  return <ConfirmationContext.Provider value={confirm}><Cs2ToastContext.Provider value={notify}>
    {children}
    {ask && <Cs2Dialog labelledBy="cs2-confirm-title" role="alertdialog" small onClose={() => settle(false)}>
      <header><div><h2 id="cs2-confirm-title">{ask.title}</h2>{ask.description && <p id="cs2-confirm-description">{ask.description}</p>}</div></header>
      <footer><button type="button" className="cs2-btn" autoFocus onClick={() => settle(false)}>{ask.cancelLabel}</button><button type="button" className={`cs2-btn is-pri${danger ? ' is-dng' : ''}`} onClick={() => settle(true)}>{ask.confirmLabel}</button></footer>
    </Cs2Dialog>}
    {toast && <div className="cs2 cs2-toast" role="status" key={toast.id}><Check size={15} strokeWidth={3}/>{toast.message}</div>}
  </Cs2ToastContext.Provider></ConfirmationContext.Provider>;
}
function Cs2RestoreDialog({ onClose, onImport }) {
  const [file, setFile] = useState(null);
  const [conflict, setConflict] = useState('copy');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!file) { setError('Choose a backup file first.'); return; }
    setBusy(true); setError('');
    const restored = await onImport(file, conflict);
    setBusy(false);
    if (!restored) setError('That file is not a Case Study Library backup from this journal.');
  };
  return <Cs2Dialog labelledBy="cs2-restore-title" onClose={onClose} busy={busy}>
    <Cs2DialogHead id="cs2-restore-title" eyebrow="Case Study Library backup" title="Restore library" intro="Import adds missing items. Studies, evidence and templates you already have are never overwritten unless you choose to replace them." onClose={onClose} busy={busy}/>
    <form className="cs2-mbody" onSubmit={submit}>
      <label className={`cs2-drop${file ? ' is-set' : ''}`}><Upload size={20}/><span><b>{file ? file.name : 'Choose a backup file'}</b><small>{file ? `${Math.max(1, Math.round(file.size / 1024))} KB · click to change` : 'A .json file exported from this journal'}</small></span><input type="file" accept="application/json,.json" onChange={(event) => { setFile(event.target.files?.[0] || null); setError(''); }}/></label>
      <div className="cs2-f"><small>If an item already exists</small><div className="cs2-as" role="radiogroup" aria-label="If an item already exists">
        <button type="button" role="radio" aria-checked={conflict === 'copy'} className={conflict === 'copy' ? 'is-on' : ''} onClick={() => setConflict('copy')}><b>Keep both as copies</b><small>Safe: your current work stays as it is.</small></button>
        <button type="button" role="radio" aria-checked={conflict === 'replace'} className={conflict === 'replace' ? 'is-on' : ''} onClick={() => setConflict('replace')}><b>Replace matching items</b><small>The backup version replaces items with the same ID.</small></button>
      </div></div>
      {error && <p className="cs2-err" role="alert">{error}</p>}
      <div className="cs2-mf"><span/><button type="button" className="cs2-btn" onClick={onClose} disabled={busy}>Cancel</button><button type="submit" className="cs2-btn is-pri" disabled={busy}><Upload size={15}/>{busy ? 'Restoring…' : 'Restore library'}</button></div>
    </form>
  </Cs2Dialog>;
}

const reconciliationCountLabel = counts => `${counts.notebooks} notebooks · ${counts.studies} studies · ${counts.evidence} evidence · ${counts.templates} templates · ${counts.connections} connections · ${counts.placements} placements · ${counts.annotations} annotations`;
const reconciliationRecordPreview = value => JSON.stringify(value, null, 2);
const reconciliationText = value => {
  if (value === undefined || value === null || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.length ? value.map(item => typeof item === 'string' ? item : item?.name || item?.title || item?.id || 'Untitled').join(', ') : 'None';
  if (typeof value === 'object') return `${Object.keys(value).length} item${Object.keys(value).length === 1 ? '' : 's'}`;
  return String(value);
};
function ReconciliationChoice({ choiceKey, choice, onChoose, label }) {
  return <div className="case-reconcile__choices" role="radiogroup" aria-label={label}><button type="button" role="radio" aria-checked={choice==='local'} className={choice==='local'?'is-selected':''} onClick={()=>onChoose(choiceKey,'local')}>Keep device version</button><button type="button" role="radio" aria-checked={choice==='cloud'} className={choice==='cloud'?'is-selected':''} onClick={()=>onChoose(choiceKey,'cloud')}>Keep cloud version</button></div>;
}
function StudyConflictComparison({ record, resolution, selections, onChoose }) {
  return <div className="case-reconcile__field-list">{(resolution?.fields || []).map(field => {
    const needsChoice=field.state==='different';
    return <details key={field.id} className={`case-reconcile__field is-${field.state}`} open={field.id==='title'||field.id==='objective'||field.id==='sections'||needsChoice}><summary><span><b>{field.label}</b><small>{field.state==='identical' ? 'Identical · retained automatically' : 'Different · choose a version'}</small></span></summary><div className="case-reconcile__field-values"><div><small>Device</small><p>{reconciliationText(field.device)}</p></div><div><small>Cloud</small><p>{reconciliationText(field.cloud)}</p></div></div>{needsChoice && <ReconciliationChoice choiceKey={`study:${record.id}:field:${field.id}`} choice={selections[`study:${record.id}:field:${field.id}`]} onChoose={onChoose} label={`Choose ${field.label}`}/>}</details>;
  })}<section className="case-reconcile__placements"><b>Evidence associations</b><small>Unique and identical links are retained automatically. Only different placement details need a choice.</small>{(resolution?.placements || []).map(placement => <article key={placement.evidenceId} className={placement.state==='conflict'?'is-conflict':''}><header><strong>{placement.evidenceId}</strong><small>{placement.state==='conflict' ? 'Placement details differ' : placement.state==='identical' ? 'Identical · retained automatically' : `${placement.state === 'device-only' ? 'Device' : 'Cloud'} only · retained automatically`}</small></header>{placement.state==='conflict' && <><div className="case-reconcile__field-values"><div><small>Device placement</small><p>{reconciliationText(placement.devicePlacement)}</p></div><div><small>Cloud placement</small><p>{reconciliationText(placement.cloudPlacement)}</p></div></div><ReconciliationChoice choiceKey={placement.key} choice={selections[placement.key]} onChoose={onChoose} label={`Choose evidence placement ${placement.evidenceId}`}/></>}</article>)}</section></div>;
}
export function CaseStudyReconciliationDialog({ conflict, onClose, onSave }) {
  const [selections, setSelections] = useState({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const proposal = useMemo(() => createCaseStudyReconciliationProposal({ local:conflict.local, cloud:conflict.cloud, selections }), [conflict, selections]);
  const choose = (key, side) => setSelections(current => ({ ...current, [key]:side }));
  const save = async () => {
    if (!proposal.canSave || busy) return;
    setBusy(true); setMessage('');
    try {
      const result=await onSave(selections);
      if (result?.kind === 'refreshed') {
        setMessage('The cloud library changed while this merge was open. The comparison was refreshed; review it again before saving. Your choices were retained where they still apply.');
        return;
      }
      if (result?.kind === 'saved') { onClose(); return; }
      setMessage('The merge could not be confirmed. Both device and cloud copies remain preserved.');
    } catch (error) { setMessage(error?.message || 'The merge could not be saved. Both copies remain preserved.'); }
    finally { setBusy(false); }
  };
  return <Cs2Dialog labelledBy="case-reconcile-title" busy={busy} onClose={onClose}>
    <Cs2DialogHead id="case-reconcile-title" eyebrow="Protected sync conflict" title="Review and merge libraries" intro="Nothing will be replaced automatically. Unique records from both copies are included; choose a version only where the same record changed on both browsers." onClose={onClose} busy={busy}/>
    <div className="cs2-mbody case-reconcile">
      <div className="case-reconcile__revisions"><div><small>Safari device copy</small><b>Revision {Number.isSafeInteger(conflict.localRevision) ? conflict.localRevision : 'saved locally'}</b><span>{reconciliationCountLabel(proposal.comparison.localCounts)}</span></div><div><small>Latest cloud copy</small><b>Revision {Number.isSafeInteger(conflict.cloudRevision) ? conflict.cloudRevision : 'unknown'}</b><span>{reconciliationCountLabel(proposal.comparison.cloudCounts)}</span></div><div><small>{proposal.unresolved.length ? 'Potential merge · choices pending' : 'Reviewed merge'}</small><b>{proposal.unresolved.length ? `${proposal.unresolved.length} decision${proposal.unresolved.length===1?'':'s'} needed` : proposal.canSave ? 'Ready to save' : 'Relationship review needed'}</b><span>{reconciliationCountLabel(proposal.unresolved.length ? proposal.possibleCounts : proposal.mergedCounts)}</span></div></div>
      <section className="case-reconcile__safety" aria-label="Merge safety summary"><b>Relationship safety summary</b><div><span>Study count <em>{proposal.comparison.localCounts.studies} device · {proposal.comparison.cloudCounts.studies} cloud · {proposal.unresolved.length ? proposal.possibleCounts.studies : proposal.mergedCounts.studies} proposed</em></span><span>Evidence count <em>{proposal.comparison.localCounts.evidence} device · {proposal.comparison.cloudCounts.evidence} cloud · {proposal.unresolved.length ? proposal.possibleCounts.evidence : proposal.mergedCounts.evidence} proposed</em></span><span>Placement count <em>{proposal.relationshipIntegrity.placements.local} device · {proposal.relationshipIntegrity.placements.cloud} cloud · {proposal.unresolved.length ? proposal.relationshipIntegrity.placements.sourceDistinct : proposal.relationshipIntegrity.placements.proposed} safe total</em></span><span>{proposal.unresolved.length} decision{proposal.unresolved.length===1?'':'s'} still required</span><span>{proposal.unresolvedReferences.length} missing or orphaned reference{proposal.unresolvedReferences.length===1?'':'s'}</span><span>{proposal.relationshipIntegrity.placements.pending.length + proposal.relationshipIntegrity.annotations.pending.length} relationship detail{proposal.relationshipIntegrity.placements.pending.length + proposal.relationshipIntegrity.annotations.pending.length===1?'':'s'} awaiting a choice</span></div></section>
      {proposal.comparison.collections.map(collection => <section className="case-reconcile__collection" key={collection.key}><header><b>{collection.label}s</b><span>{collection.counts['local-only'] || 0} local only · {collection.counts['cloud-only'] || 0} cloud only · {collection.counts.conflict || 0} conflict{(collection.counts.conflict || 0)===1?'':'s'}</span></header>{collection.records.filter(record => record.state !== 'same').map(record => record.state === 'conflict' ? <article className="case-reconcile__conflict" key={record.key}><div><b>{record.label}: {record.local?.title || record.local?.name || record.id}</b><small>{record.collection==='studies' ? 'Identical fields and unique evidence associations are retained automatically. Choose only where a field or placement actually differs.' : 'Both copies changed this record. Review both versions, then select the one to retain.'}</small></div>{record.collection==='studies' ? <StudyConflictComparison record={record} resolution={proposal.studyResolutions[record.id]} selections={selections} onChoose={choose}/> : <><div className="case-reconcile__versions"><details><summary>Device version (advanced)</summary><pre>{reconciliationRecordPreview(record.local)}</pre></details><details><summary>Cloud version (advanced)</summary><pre>{reconciliationRecordPreview(record.cloud)}</pre></details></div><ReconciliationChoice choiceKey={record.key} choice={selections[record.key]} onChoose={choose} label={`Choose ${record.label} ${record.id}`}/></>}<details className="case-reconcile__raw"><summary>Inspect original raw JSON</summary><pre>Device\n{reconciliationRecordPreview(record.local)}\n\nCloud\n{reconciliationRecordPreview(record.cloud)}</pre></details></article> : <div className="case-reconcile__unique" key={record.key}><Check size={14}/><span>{record.local?.title || record.local?.name || record.cloud?.title || record.cloud?.name || record.id}</span><small>{record.state === 'local-only' ? 'Included from this device' : 'Included from cloud'}</small></div>)}</section>)}
      {proposal.relationshipIntegrity.pendingPlacements.length > 0 && <p className="case-reconcile__warning">{proposal.relationshipIntegrity.pendingPlacements.length} placement{proposal.relationshipIntegrity.pendingPlacements.length===1?'':'s'} has different details. Both source versions remain protected until you choose one; none are being deleted.</p>}
      {proposal.unresolvedReferences.length > 0 && <p className="cs2-err">{proposal.unresolvedReferences.length} relationship reference{proposal.unresolvedReferences.length===1?'':'s'} is missing or orphaned. Saving is blocked; nothing will be deleted.</p>}
      {message && <p className="cs2-err" role="alert">{message}</p>}
      <p className="case-reconcile__note">Evidence image references, annotations, placements and connections are retained with their selected records. A missing local image binary never removes its evidence metadata.</p>
      <div className="cs2-mf"><span/><button type="button" className="cs2-btn" onClick={onClose} disabled={busy}>Keep copies for now</button><button type="button" className="cs2-btn is-pri" onClick={save} disabled={busy || !proposal.canSave}>{busy ? 'Saving reviewed merge…' : 'Save reviewed merge'}</button></div>
    </div>
  </Cs2Dialog>;
}

function CaseStudyLibraryReady({ profileWorkspace, sessionOwner='', allowCloudImages=true, temporaryNotice = '', syncStatus = '', onUploadDeviceLibrary = null, syncActionLabel='Upload device library', syncConflict = null, onReconcileConflict = null, profileName = 'Profile', trades = [], markups = [], onSaveWorkspace, gateMembership = null }) {
  const prompt=usePrompt();
  const alert=useAlert();
  const confirm=useConfirmation();
  const notify=useCs2Toast();
  const [cs2Desktop, setCs2Desktop] = useState(() => typeof window === 'undefined' || window.matchMedia(CS2_DESKTOP).matches);
  useEffect(() => { const media = window.matchMedia(CS2_DESKTOP), change = () => setCs2Desktop(media.matches); media.addEventListener('change', change); return () => media.removeEventListener('change', change); }, []);
  const [cs2Filter, setCs2Filter] = useState('all');
  const [cs2NewDialog, setCs2NewDialog] = useState(null);
  const [cs2TemplateEdit, setCs2TemplateEdit] = useState(null);
  // Writes from Tiptap can arrive before React has committed the preceding
  // render. Keep one authoritative in-memory snapshot so a later keystroke or
  // section change cannot build its save from an older study object.
  const workspaceRef = useRef(normalise(profileWorkspace));
  const [workspace, setWorkspace] = useState(() => workspaceRef.current);
  const restoredNavigation = useRef(readCaseStudyNavigation(sessionOwner));
  const [selectedId, setSelectedId] = useState(() => restoredNavigation.current?.studyId || null);
  const [screen, setScreen] = useState(() => restoredNavigation.current ? 'editor' : 'library');
  const [editorNavigation,setEditorNavigation] = useState(() => ({mode:restoredNavigation.current?.mode || 'Write',reviewStep:restoredNavigation.current?.reviewStep || 0}));
  const [saveState, setSaveState] = useState('All changes saved');
  const [libraryView, setLibraryView] = useState('library');
  useNavStep('case-screen', screen !== 'library', () => returnToLibrary());
  useNavStep('case-view', libraryView !== 'library', () => setLibraryView('library'));
  // An open study is deepest, then Evidence and Connections; the other collections are filters of the same list.
  useStepMotion(screen !== 'library' ? 2 : ['evidence', 'connections'].includes(libraryView) ? 1 : 0);
  const [sort, setSort] = useState('recent');
  const [libraryDropdown, setLibraryDropdown] = useState(null);
  const [cardMenu, setCardMenu] = useState(null);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [evidenceDialog, setEvidenceDialog] = useState(false);
  const [restoreDialog, setRestoreDialog] = useState(false);
  const [reconcileOpen, setReconcileOpen] = useState(false);
  const [evidenceSelection,setEvidenceSelection]=useState(null);
  const saveTimer = useRef();
  const saveVersion = useRef(0);
  const failedSave = useRef(null);
  const pendingSave = useRef(null);
  const saveWorkspaceRef = useRef(onSaveWorkspace);
  const cardMenuRoot = useRef(null);
  const headerMenuRoot = useRef(null);
  saveWorkspaceRef.current=onSaveWorkspace;
  const imageSyncOwner = useRef('');
  useEffect(() => {
    imageSyncOwner.current = sessionOwner;
    return () => { imageSyncOwner.current = ''; };
  }, [sessionOwner]);
  const [rawImageMembership,setImageMembership]=useState({status:'loading',membership:null});
  const gateRef=useRef(gateMembership); gateRef.current=gateMembership;
  const gateNow=value=>gateRef.current?gateRef.current(value):value;
  const imageMembership=gateNow(rawImageMembership);
  useEffect(()=>{ let live=true; resolveJournalMembership({authenticated:!!sessionOwner}).then(value=>{if(live)setImageMembership(value);}); return()=>{live=false;}; },[sessionOwner,allowCloudImages]);
  const syncSharedCaseStudyImages=async currentWorkspace=>{
    if (!sessionOwner || !allowCloudImages) return {processed:0,failed:0,workspace:currentWorkspace};
    const result=await caseStudySharedImageIntegration.synchronizeWorkspace({
      userId:sessionOwner,
      membership:imageMembership,
      getMembership:()=>resolveJournalMembership({authenticated:true}).then(gateNow),
      workspace:currentWorkspace,
    });
    if (imageSyncOwner.current !== sessionOwner) return result;
    const latest = workspaceRef.current;
    const updated = applyVerifiedCaseStudyImageReferences(latest, result.workspace.evidence,result.verifiedAssets);
    const referencesSaved = updated === latest || await save(updated, true);
    return { ...result, referencesSaved };
  };
  const libraryCounts = value => ({
    studies:Array.isArray(value?.studies) ? value.studies.length : 0,
    evidence:Array.isArray(value?.evidence) ? value.evidence.length : 0,
    connections:Array.isArray(value?.connections) ? value.connections.length : 0,
    templates:Array.isArray(value?.personalTemplates) ? value.personalTemplates.length : 0,
  });
  const countSummary = counts => `${counts.studies} ${counts.studies === 1 ? 'study' : 'studies'}, ${counts.evidence} evidence item${counts.evidence === 1 ? '' : 's'}, ${counts.connections} connection${counts.connections === 1 ? '' : 's'}, and ${counts.templates} personal template${counts.templates === 1 ? '' : 's'}`;
  const uploadDeviceLibrary = async () => {
    if (!onUploadDeviceLibrary) return;
    const prepared=await onUploadDeviceLibrary(workspaceRef.current);
    if (!prepared || prepared.kind==='nothing-to-upload' || prepared.kind==='already-synced') return;
    const localSummary=countSummary(libraryCounts(prepared.local));
    const cloudSummary=countSummary(libraryCounts(prepared.cloud));
    const replacesCloud=prepared.kind==='reconciliation-required';
    const confirmed=await confirm({
      title:replacesCloud ? 'Replace the cloud Case Study Library?' : 'Upload this device library?',
      description:replacesCloud
        ? `This device has ${localSummary}. The cloud already has ${cloudSummary}. Replacing the cloud copy is permanent for other browsers, but this device copy remains protected. Only continue if this device has the version you want to keep.`
        : `This device has ${localSummary}. Cloud storage is empty. Upload it so your signed-in browsers load the same library. Your device copy remains protected.`,
      confirmLabel:replacesCloud ? 'Replace cloud copy' : 'Upload device library',
      cancelLabel:'Keep current copies',
      variant:replacesCloud ? 'destructive' : 'default',
    });
    if (!confirmed) return;
    const result=await prepared.upload();
    if (result?.kind==='synced') notify('Case Study Library synced');
  };

  useEffect(() => {
    clearTimeout(saveTimer.current);
    saveVersion.current+=1;
    failedSave.current=null;
    workspaceRef.current=normalise(profileWorkspace);
    setWorkspace(workspaceRef.current);
    setSaveState('Saved');
    setSelectedId(current => {
      if (!current) return null;
      if (workspaceRef.current.studies.some(study=>study.id===current)) return current;
      clearCaseStudyNavigation(sessionOwner); setScreen('library'); return null;
    });
  }, [profileWorkspace,sessionOwner]);
  // Recover any evidence selected during the short membership-resolution
  // window. Run after the latest profile workspace is installed, so a
  // refresh can promote the original browser's local bytes without ever
  // replacing records from the cloud. Free and unresolved accounts remain
  // local-only.
  useEffect(()=>{
    if (!allowCloudImages || !sessionOwner || imageMembership?.imageAccessStatus !== 'ready' || !imageMembership?.imageUploadsAllowed) return;
    void syncSharedCaseStudyImages(workspaceRef.current);
  },[profileWorkspace,sessionOwner,allowCloudImages,imageMembership?.status,imageMembership?.membership,imageMembership?.imageAccessStatus,imageMembership?.imageUploadsAllowed,imageMembership?.cloudWritesAllowed,imageMembership?.imageUploadAllowed]);
  useEffect(() => {
    if (screen === 'editor' && selectedId) writeCaseStudyNavigation(sessionOwner,{studyId:selectedId,...editorNavigation});
    else clearCaseStudyNavigation(sessionOwner);
  }, [screen,selectedId,editorNavigation,sessionOwner]);
  useEffect(() => () => {
    clearTimeout(saveTimer.current);
    // Do not discard an image node (or a final text edit) simply because the
    // user leaves the editor before its short debounce completes.
    const pending=pendingSave.current;
    if (pending) void saveWorkspaceRef.current(pending.next).catch(() => {});
  }, []);
  useEffect(() => {
    if (!headerMenuOpen) return undefined;
    const close = (event) => { if (!headerMenuRoot.current?.contains(event.target)) setHeaderMenuOpen(false); };
    const closeOnEscape = (event) => { if (event.key === 'Escape') setHeaderMenuOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', closeOnEscape);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', closeOnEscape); };
  }, [headerMenuOpen]);
  useEffect(() => {
    if (!cardMenu) return undefined;
    const close = (event) => { if (!cardMenuRoot.current?.contains(event.target) && !event.target.closest?.(':is(.cs2-card,.cs2-row) .cs2-more')) setCardMenu(null); };
    const closeOnEscape = (event) => { if (event.key === 'Escape') setCardMenu(null); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', closeOnEscape);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', closeOnEscape); };
  }, [cardMenu]);
  useEffect(() => {
    setCardMenu(null);
    setHeaderMenuOpen(false);
    setLibraryDropdown(null);
  }, [screen, libraryView, sort, workspace.settings.query, workspace.settings.status, workspace.settings.instrument, workspace.settings.tag, workspace.settings.notebook]);

  const save = (next, immediate = false) => {
    next = applyVerifiedCaseStudyImageReferences(next, workspaceRef.current.evidence);
    const version=++saveVersion.current;
    workspaceRef.current=next;
    pendingSave.current={next,version};
    setWorkspace(next);
    setSaveState('Saving…');
    failedSave.current=null;
    clearTimeout(saveTimer.current);
    const commit = async () => {
      try {
        await onSaveWorkspace(next);
        if (saveVersion.current===version) pendingSave.current=null;
        if (saveVersion.current===version) setSaveState('Saved');
        return true;
      }
      catch (error) {
        if (saveVersion.current===version) { failedSave.current={next,version,error}; setSaveState('Save failed'); }
        return false;
      }
    };
    if (immediate) return commit();
    saveTimer.current = setTimeout(() => { void commit(); }, 550);
    return undefined;
  };
  const retrySave = () => {
    const failed=failedSave.current;
    if (!failed || failed.version!==saveVersion.current) return;
    save(failed.next, true);
  };
  const studies = useMemo(() => workspace.studies.filter((item) => !item.archived), [workspace.studies]);
  const archivedStudies = useMemo(() => workspace.studies.filter((item) => item.archived), [workspace.studies]);
  const selected = workspace.studies.find((item) => item.id === selectedId) || null;
  const collectionStudies = libraryView === 'archived' ? archivedStudies : studies;
  const visibleStudies = useMemo(() => sortCaseStudies(filterCaseStudies(collectionStudies, workspace.settings, {trades, markups, evidence:workspace.evidence}), sort), [collectionStudies, workspace.settings, sort, trades, markups, workspace.evidence]);
  const availableInstruments = useMemo(() => [...new Set(collectionStudies.flatMap(study => studyInstruments(study, trades, markups)))].sort((a,b) => a.localeCompare(b)), [collectionStudies, trades, markups]);
  const availableTags = useMemo(() => [...new Set(collectionStudies.flatMap(study => studyTags(study, workspace.evidence)))].sort((a,b) => a.localeCompare(b)), [collectionStudies, workspace.evidence]);
  const researchCandidates = useMemo(() => continuingCaseStudies(studies, Number.POSITIVE_INFINITY), [studies]);
  const pinnedCandidates = useMemo(() => pinnedCaseStudies(studies, Number.POSITIVE_INFINITY), [studies]);
  const activeResearch = useMemo(() => researchCandidates.slice(0,4), [researchCandidates]);
  const pinnedPlaybooks = useMemo(() => pinnedCandidates.slice(0,2), [pinnedCandidates]);
  const displayedStudies = useMemo(() => visibleStudies.filter(study => libraryView !== 'favorites' || study.favorite).filter(study => libraryView !== 'pinned' || study.pinned || study.templateId === 'playbook'), [visibleStudies, libraryView]);
  const creationTemplates = useMemo(() => [...TEMPLATES.map((template) => ({...template, scope:'Built-in'})), ...workspace.personalTemplates.map((template) => ({...template, scope:'Personal'}))], [workspace.personalTemplates]);
  const [editorViewer,setEditorViewer] = useState(null);
  const openEditor = (id, viewerId = null) => { setCardMenu(null); setHeaderMenuOpen(false); setEditorNavigation({mode:'Write',reviewStep:0}); setEditorViewer(viewerId); setSelectedId(id); setScreen('editor'); };
  const returnToLibrary = () => { setCardMenu(null); setHeaderMenuOpen(false); setScreen('library'); setSelectedId(null); };

  const updateSettings = (partial) => save({ ...workspace, settings:{...workspace.settings,...partial} });
  const createStudy = (template = TEMPLATES[0]) => {
    const created = { id:uid('study'), title:'Untitled study', notebookId:'notes', templateId:template.id, sections:template.sections, body:'', richDocument:template.richDocument || richDocumentFromSections(template.sections), status:'Draft', evidenceIds:[], tradeIds:[], markupIds:[], relatedStudyIds:[], favorite:false, pinned:false, archived:false, createdAt:now(), updatedAt:now(), revisionCount:1 };
    save({ ...workspace, studies:[created,...workspace.studies] }, true);
    openEditor(created.id);
  };
  const createStudyFromSetup = async (draft, template, id) => {
    const createdAt=now();
    const base=createCaseStudyDraft({draft,template,id:id || uid('study'),createdAt,richDocument:template.richDocument || richDocumentFromSections(template.sections)});
    const created=template?.id === 'backtest' ? { ...base, backtest:{ ...emptyBacktest(), market:(draft.instrument || '').trim() } } : base;
    const saved=await save({ ...workspace, studies:[created,...workspace.studies] }, true);
    if (!saved) { setWorkspace(workspace); return false; }
    openEditor(created.id);
    return true;
  };
  const updateStudy = (update) => {
    const currentWorkspace=workspaceRef.current;
    const currentStudy=currentWorkspace.studies.find((item) => item.id === selectedId);
    if (!currentStudy) return;
    const partial=typeof update === 'function' ? update(currentStudy) : update;
    const nextStudy = { ...currentStudy, ...partial, updatedAt:now(), revisionCount:(currentStudy.revisionCount || 0)+1 };
    save({ ...currentWorkspace, studies:currentWorkspace.studies.map((item) => item.id === currentStudy.id ? nextStudy : item) });
  };
  const removeStudy = async () => {
    if (!selected || !await confirm({title:'Delete study?',description:`Delete “${studyTitle(selected)}”? This cannot be undone.`,confirmLabel:'Delete study'})) return;
    save(removeConnectionsForCaseStudy({ ...workspace, studies:workspace.studies.filter((item) => item.id !== selected.id) }, selected.id), true);
    returnToLibrary();
  };
  const persistConnectionWorkspace = async (next, previous) => {
    const persisted=await save(next,true);
    if (persisted) return true;
    // An unsuccessful cloud/device write must not leave a dialog claiming the
    // relationship was saved. Restore the last confirmed in-memory workspace
    // while retaining the dialog's local field values for retry.
    workspaceRef.current=previous;
    pendingSave.current=null;
    setWorkspace(previous);
    throw new Error('Connection could not be saved. Your changes are still available to retry.');
  };
  const addConnection = async (fields) => {
    const previous=workspaceRef.current;
    const result=createCaseStudyConnection(previous,fields);
    await persistConnectionWorkspace(result.workspace,previous);
    return result.connection;
  };
  const editConnection = async (id, fields) => {
    const previous=workspaceRef.current;
    const result=updateCaseStudyConnection(previous,id,fields);
    await persistConnectionWorkspace(result.workspace,previous);
    return result.connection;
  };
  const deleteConnection = async (id) => {
    const previous=workspaceRef.current;
    await persistConnectionWorkspace(removeCaseStudyConnection(previous,id),previous);
  };
  const duplicateStudy = () => {
    if (!selected) return;
    const copy = { ...selected, id:uid('study'), title:`${studyTitle(selected)} copy`, createdAt:now(), updatedAt:now(), revisionCount:1, pinned:false };
    save({ ...workspace, studies:[copy,...workspace.studies] }, true);
    setSelectedId(copy.id);
  };
  const toggleSelection = (key, id) => {
    const current = selected?.[key] || [];
    if (key === 'evidenceIds') {
      if (current.includes(id)) { const placements={...(selected.evidencePlacements||{})}; delete placements[id]; updateStudy({ evidenceIds:current.filter((item)=>item!==id), evidencePlacements:placements }); }
      else updateStudy(linkEvidence(selected,id));
      return;
    }
    updateStudy({ [key]:current.includes(id) ? current.filter((item) => item !== id) : [...current,id] });
  };
  const addEvidence = async (fields, { linkToSelectedStudy = false } = {}) => {
    const files=Array.isArray(fields?.files) ? fields.files : [];
    if (!fields?.title?.trim() && !files.length) throw new Error('Add a title or choose at least one image.');
    const currentWorkspace=workspaceRef.current;
    const records=await Promise.all((files.length ? files : [null]).map(async(file,index)=>{
      const id=uid('evidence');
      const stored=file ? await caseStudySharedImageIntegration.saveEvidenceImage({userId:sessionOwner,membership:allowCloudImages ? imageMembership : null,file,sourceRecordId:id}) : null;
      return {
      id,
      title:(files.length > 1 ? (file?.name || `Evidence ${index+1}`).replace(/\.[^.]+$/,'') : fields.title.trim()) || `Evidence ${index+1}`,
      source:fields.source?.trim() || '', url:stored?.reference || fields.url?.trim() || '',localOnly:stored?.localOnly === true, notes:fields.notes?.trim() || '',
      tags:Array.isArray(fields.tags) ? fields.tags : [], kind:fields.kind || 'Chart', createdAt:now()
    };}));
    const next=addEvidenceRecords(currentWorkspace,records,{studyId:linkToSelectedStudy ? selectedId : null});
    const persisted=await save(next,true);
    if (!persisted) {
      workspaceRef.current=currentWorkspace;
      pendingSave.current=null;
      setWorkspace(currentWorkspace);
      const saveError=failedSave.current?.error;
      if (/sync conflict|reconcil/i.test(String(saveError?.message || ''))) {
        throw new Error('Evidence was saved on this device, but cloud synchronization needs reconciliation. Your files and details are preserved.');
      }
      throw new Error('Evidence could not be saved locally. Your selected files and details are still available to retry.');
    }
    const imageSync=await syncSharedCaseStudyImages(workspaceRef.current);
    if (records.some(item=>item.localOnly)) notify(LOCAL_IMAGE_WARNING);
    if (imageSync.failed) notify('Evidence saved locally. Its private cloud copy will retry when available.');
    setEvidenceDialog(false);
    return records;
  };
  const storeDocumentImage=async file=>{
    const stored=await caseStudySharedImageIntegration.saveDocumentImage({userId:sessionOwner,membership:allowCloudImages ? imageMembership : null,file,sourceRecordId:selectedId || ''});
    void syncSharedCaseStudyImages(workspaceRef.current);
    if(stored.localOnly)notify(LOCAL_IMAGE_WARNING);
    return {src:stored.reference,localOnly:stored.localOnly};
  };
  const saveDocumentImageToEvidence=async ({imageRef,title,source='',tags=[]})=>{
    if (!isDocumentImageReference(imageRef) && !isCaseStudySharedImageReference(imageRef)) throw new Error('This document image cannot be shared safely.');
    const currentWorkspace=workspaceRef.current;
    const id=uid('evidence');
    let reference=imageRef;
    if (isDocumentImageReference(imageRef)) {
      const blob=await readCaseStudyDocumentImage(imageRef);
      if (!blob) throw new Error('This image is unavailable in this browser. Your document was left unchanged.');
      const stored=await caseStudySharedImageIntegration.saveDocumentImage({userId:sessionOwner,membership:allowCloudImages ? imageMembership : null,file:new File([blob],`document-${id}.${blob.type==='image/png'?'png':'image'}`,{type:blob.type}),sourceRecordId:id});
      reference=stored.reference;
    }
    const evidence={id,title:title.trim(),source:source.trim(),url:reference,documentImageRef:imageRef,notes:'',tags,kind:'Chart',createdAt:now()};
    const attached=attachDocumentImageEvidence(currentWorkspace,selectedId,evidence);
    const persisted=await save(attached.workspace,true);
    if (!persisted) throw new Error('Evidence details are retained on this device. Retry saving before closing this dialog.');
    await syncSharedCaseStudyImages(attached.workspace);
    return attached.evidence;
  };
  const openEvidenceLibrary=(id)=>{setEvidenceSelection(id);returnToLibrary();setLibraryView('evidence');};
  const patchStudy = (id, partial) => save({ ...workspace, studies: workspace.studies.map((study) => study.id === id ? { ...study, ...partial, updatedAt:now() } : study) }, true);
  const createNotebookNamed = async (name) => { const id = uid('notebook'); const saved = await save({ ...workspaceRef.current, notebooks:[...workspaceRef.current.notebooks,{id,name:name.trim()}] }, true); return saved ? id : null; };
  const createNotebook = async () => {
    const name = await prompt({title:'New notebook',description:'Create a private place for related studies, evidence, and research notes.',label:'Notebook name',placeholder:'e.g. London session research',confirmLabel:'Create notebook',promptType:'notebook',hint:'You can rename it later. Existing studies stay where they are.'});
    if (name?.trim()) save({ ...workspace, notebooks:[...workspace.notebooks,{id:uid('notebook'),name:name.trim()}] }, true);
  };
  const exportStudy = () => {
    if (!selected) return;
    const blob = new Blob([JSON.stringify(selected,null,2)], {type:'application/json'});
    const url = URL.createObjectURL(blob); const link = document.createElement('a');
    link.href=url; link.download=`${studyTitle(selected).replace(/[^a-z0-9]+/gi,'-').toLowerCase()}.json`; link.click(); URL.revokeObjectURL(url);
  };
  const patchEvidence = (id, partial) => save({ ...workspace, evidence:workspace.evidence.map((item) => item.id === id ? {...item, ...partial, updatedAt:now()} : item) }, true);
  const removeEvidence = async (id) => {
    const references=workspaceRef.current.studies.filter(study=>(study.evidenceIds||[]).includes(id));
    const description=references.length ? `This shared image is linked to ${references.length} ${references.length===1?'study':'studies'} and will be unlinked everywhere. Study-specific captions, observations, and chart annotations for it will no longer be reachable.` : 'Delete this unlinked shared evidence item?';
    if (!await confirm({title:'Delete shared evidence?',description,confirmLabel:'Delete evidence',tone:'danger'})) return;
    const item=workspaceRef.current.evidence.find(entry=>entry.id===id);
    await save(unlinkEvidence(workspaceRef.current,id),true);
    // This is reversible locally and cancels a pending upload. A verified
    // private cloud object is deliberately retained for historical safety.
    await caseStudySharedImageIntegration.deleteReference({reference:item?.url,userId:sessionOwner});
  };
  const savePersonalTemplate = (fields, existingId = null) => {
    if (!fields?.name?.trim()) return;
    const sections=[...new Map((fields.sections || []).map(item=>String(item || '').trim()).filter(Boolean).map(item=>[item.toLocaleLowerCase(),item])).values()];
    const safeSections=sections.length ? sections : ['Overview'];
    const guidance=Object.fromEntries(safeSections.map(section=>[section, String(fields.guidance?.[section] || '').trim()]).filter(([,value])=>value));
    const template = { id:existingId || uid('template'), name:fields.name.trim(), description:fields.description?.trim() || 'A personal study structure.', sections:safeSections, guidance, ...(fields.icon ? { icon:fields.icon } : {}), ...(fields.tone ? { tone:fields.tone } : {}), updatedAt:now(), createdAt:existingId ? undefined : now() };
    save({ ...workspace, personalTemplates:existingId ? workspace.personalTemplates.map((item) => item.id===existingId ? {...item,...template} : item) : [template,...workspace.personalTemplates] }, true);
  };
  const duplicateTemplate = (template) => save({ ...workspace, personalTemplates:[{...template,id:uid('template'),name:`${template.name} copy`,createdAt:now(),updatedAt:now()},...workspace.personalTemplates] }, true);
  const removeTemplate = async (id) => { if (await confirm({title:'Delete template?',description:'Delete this personal template? Existing studies will not change.',confirmLabel:'Delete template'})) save({...workspace,personalTemplates:workspace.personalTemplates.filter((item)=>item.id!==id)},true); };
  const applyTemplate = (studyId,template) => {
    const current=workspaceRef.current.studies.find(item=>item.id===studyId);
    if (!current) return [];
    const result=applyTemplateToStudy(current,template);
    if (result.addedSections.length) save({...workspaceRef.current,studies:workspaceRef.current.studies.map(item=>item.id===studyId?{...result.study,updatedAt:now(),revisionCount:(item.revisionCount||0)+1}:item)},true);
    return result.addedSections;
  };
  const exportLibrary = () => {
    const blob = new Blob([JSON.stringify(caseStudyBackup(workspace), null, 2)], {type:'application/json'}); const url=URL.createObjectURL(blob); const link=document.createElement('a'); link.href=url; link.download=`case-study-library-${new Date().toISOString().slice(0,10)}.json`; link.click(); URL.revokeObjectURL(url);
  };
  const importLibrary = async (file, conflict) => {
    try { const parsed=JSON.parse(await file.text()); if (parsed?.kind !== 'aaicorefx-case-study-library' || !parsed.workspace) throw new Error(); save(mergeCaseStudyWorkspace(workspace, parsed.workspace, {conflict}), true); setRestoreDialog(false); return true; }
    catch { await alert({title:'That backup can’t be restored',description:'Choose a Case Study Library backup created by AAI Journal. Nothing in your current library has changed.',confirmLabel:'Choose another file'}); return false; }
  };
  if (screen === 'editor' && selected) return <>
    <StudyEditor study={selected} workspace={workspace} templates={creationTemplates} profileName={profileName} storageNotice={temporaryNotice ? 'Saved only on this device. Your recovered legacy library is unchanged.' : ''} syncStatus={syncStatus} trades={trades} markups={markups} saveState={saveState} onRetrySave={retrySave} initialMode={editorNavigation.mode} initialReviewStep={editorNavigation.reviewStep} initialViewerId={editorViewer} onNavigationChange={setEditorNavigation} onBack={returnToLibrary} onUpdate={updateStudy} onRemove={removeStudy} onDuplicate={duplicateStudy} onToggle={toggleSelection} onAddEvidence={()=>setEvidenceDialog(true)} onSaveDocumentImage={saveDocumentImageToEvidence} onStoreDocumentImage={storeDocumentImage} imageOwnerUserId={sessionOwner} onViewEvidence={openEvidenceLibrary} onExport={exportStudy} onApplyTemplate={template=>applyTemplate(selected.id,template)} onSaveTemplate={(name)=>savePersonalTemplate({name:name||`${studyTitle(selected)} template`,description:`Based on ${studyTitle(selected)}.`,sections:selected.sections||[]})} onCreateConnection={addConnection} onEditConnection={editConnection} onDeleteConnection={deleteConnection} onOpenStudy={openEditor}/>
    {evidenceDialog && <EvidenceDialog onClose={()=>setEvidenceDialog(false)} onSave={(fields)=>addEvidence(fields,{linkToSelectedStudy:true})}/>} 
  </>;
  if (screen === 'create') return <NewCaseStudyWorkspace templates={creationTemplates} notebooks={workspace.notebooks} saveState={syncStatus || saveState} onCreate={createStudyFromSetup} onBack={returnToLibrary} onOpenTemplates={()=>{returnToLibrary();setLibraryView('templates');}}/>;

  // Desktop Case Studies v2 library (stage 1). Evidence, Connections and Templates tabs reuse the
  // existing screens until their own v2 layouts land.
  if (CASE_STUDIES_V2 && cs2Desktop && screen === 'library') {
    const tabOf = libraryView === 'evidence' ? 'evidence' : libraryView === 'connections' ? 'connections' : libraryView === 'templates' ? 'templates' : 'studies';
    const validated = studies.filter((study) => study.status === 'Validated');
    const drafts = studies.filter((study) => study.status !== 'Validated');
    const chipCounts = { all: studies.length, drafts: drafts.length, validated: validated.length, favorites: studies.filter((study) => study.favorite).length, pinned: studies.filter((study) => study.pinned).length, archived: archivedStudies.length };
    const chipBase = cs2Filter === 'archived' ? archivedStudies : studies;
    const chipFiltered = sortCaseStudies(filterCaseStudies(chipBase, { ...workspace.settings, status: 'All' }, { trades, markups, evidence: workspace.evidence }), sort)
      .filter((study) => cs2Filter === 'drafts' ? study.status !== 'Validated' : cs2Filter === 'validated' ? study.status === 'Validated' : cs2Filter === 'favorites' ? study.favorite : cs2Filter === 'pinned' ? study.pinned : true);
    const current = researchCandidates[0];
    const currentProgress = current ? caseStudyProgress(current) : null;
    const pins = pinnedCandidates.slice(0, 4);
    const notebookOf = (study) => workspace.notebooks.find((item) => item.id === study.notebookId);
    const exportStudy = (study) => { const blob = new Blob([JSON.stringify(study, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `${(studyTitle(study) || 'study').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.json`; link.click(); URL.revokeObjectURL(url); };
    const menuActionsFor = (study) => ({
      onPatch: (partial) => { patchStudy(study.id, partial); notify('pinned' in partial ? (partial.pinned ? 'Pinned to top' : 'Unpinned') : 'favorite' in partial ? (partial.favorite ? 'Added to favorites' : 'Removed from favorites') : 'archived' in partial ? (partial.archived ? 'Study archived' : 'Study restored') : ''); },
      onDuplicate: () => { const copy = { ...study, id: uid('study'), title: `${studyTitle(study)} copy`, createdAt: now(), updatedAt: now(), revisionCount: 1, pinned: false, archived: false }; save({ ...workspace, studies: [copy, ...workspace.studies] }, true); notify('Study duplicated'); },
      onExport: () => { exportStudy(study); notify('Study exported'); },
      onDelete: async () => { if (await confirm({ title: 'Delete this study?', description: `Delete “${studyTitle(study)}”? This removes the study and its notes from your library. Evidence stays in the Evidence tab.`, confirmLabel: 'Delete study' })) { const latest = workspaceRef.current; save(removeConnectionsForCaseStudy({ ...latest, studies: latest.studies.filter((item) => item.id !== study.id) }, study.id), true); notify('Study deleted'); } },
    });
    const templateCount = TEMPLATES.length + workspace.personalTemplates.length;
    const duplicateTemplateV2 = (template) => {
      const { scope, ...rest } = template;
      const copy = { ...rest, id: uid('template'), name: `Copy of ${template.name}`, sections: templateSectionNames(template), createdAt: now(), updatedAt: now() };
      save({ ...workspace, personalTemplates: [copy, ...workspace.personalTemplates] }, true);
      notify('Template duplicated to My templates');
      return copy;
    };
    const tabs = [['studies', 'Studies', <BookOpen key="i" size={16}/>, studies.length], ['evidence', 'Evidence', <ImageIcon key="i" size={16}/>, workspace.evidence.length], ['connections', 'Connections', <Link2 key="i" size={16}/>, (workspace.connections || []).length], ['templates', 'Templates', <LayoutTemplate key="i" size={16}/>, templateCount]];
    const openTab = (id) => { setCardMenu(null); setLibraryView(id === 'studies' ? 'library' : id); };
    const chip = (id, label) => <button type="button" key={id} aria-pressed={cs2Filter === id} className={cs2Filter === id ? 'is-on' : ''} onClick={() => setCs2Filter(id)}>{label}<b>{chipCounts[id]}</b></button>;
    return <main className="cs2">
      <section className="cs2-hero">
        <div className="cs2-h1"><span className="cs2-eb">{profileName} · Research workspace</span><h1>Case Study Library</h1><p>Explore setups, continue your research, and turn observations into tested playbooks.</p></div>
        <div className="cs2-stats"><div><b>{studies.length}</b><small>Studies</small></div><div><b className="is-gain">{validated.length}</b><small>Validated</small></div><div><b className="is-warn">{drafts.length}</b><small>In draft</small></div><div><b>{workspace.evidence.length}</b><small>Evidence</small></div></div>
        <div className="cs2-ha">
          <div ref={headerMenuRoot} className="cs2-more"><button type="button" className="cs2-btn" aria-haspopup="menu" aria-expanded={headerMenuOpen} onClick={() => setHeaderMenuOpen((open) => !open)}><Download size={15}/>Backup</button>{headerMenuOpen && <div className="cs2-menu" role="menu"><button type="button" role="menuitem" onClick={() => { exportLibrary(); setHeaderMenuOpen(false); notify('Library exported'); }}><Download size={15}/>Export library</button><button type="button" role="menuitem" onClick={() => { setRestoreDialog(true); setHeaderMenuOpen(false); }}><Upload size={15}/>Restore library</button><button type="button" role="menuitem" onClick={() => { void (async()=>{const result=await syncSharedCaseStudyImages(workspaceRef.current); notify(result.failed ? 'Some images remain saved locally and will retry.' : result.referencesSaved === false ? 'Verified image references are waiting for library sync.' : result.processed ? 'Evidence images uploaded and verified.' : 'No pending evidence images were uploaded.');})(); setHeaderMenuOpen(false); }}><Upload size={15}/>Sync evidence images</button>{onUploadDeviceLibrary && <button type="button" role="menuitem" onClick={() => { void uploadDeviceLibrary(); setHeaderMenuOpen(false); }}><Upload size={15}/>{syncActionLabel}</button>}</div>}</div>
          <button type="button" className="cs2-btn is-pri is-lg" onClick={() => setCs2NewDialog({ templateId: null })}><Plus size={16}/>New Case Study</button>
        </div>
      </section>
      {(temporaryNotice || syncStatus) && <p className="cs2-sync" role="status">{temporaryNotice || (syncStatus === 'Synced' ? 'Library records synced' : syncStatus)}</p>}
      <nav className="cs2-tabs" aria-label="Case Study Library sections">{tabs.map(([id, label, icon, count]) => <button key={id} type="button" aria-current={tabOf === id ? 'page' : undefined} className={tabOf === id ? 'is-on' : ''} onClick={() => openTab(id)}>{icon}{label}<b>{count}</b></button>)}</nav>
      <div className="cs2-body">
      {tabOf === 'evidence' ? <Cs2Evidence evidence={workspace.evidence} studies={workspace.studies} selectedId={evidenceSelection} onSelect={setEvidenceSelection} onUpload={async (fields) => { await addEvidence(fields); notify('Evidence saved'); }} onPatch={patchEvidence} onRemove={removeEvidence} onOpenStudy={(id) => openEditor(id)} onOpenViewer={(evidenceId, studyId) => { if (studyId) openEditor(studyId, evidenceId); }} onAttach={async (evidenceId, studyId) => { const current = workspaceRef.current; await save({ ...current, studies: current.studies.map((study) => study.id === studyId ? { ...linkEvidence(study, evidenceId), updatedAt: now() } : study) }, true); notify('Evidence attached'); }}/>
        : tabOf === 'connections' ? <Cs2Connections studies={studies} connections={workspace.connections || []} evidence={workspace.evidence} onOpenStudy={(id) => openEditor(id)} onCreate={async (fields) => { const created = await addConnection(fields); notify('Connection created'); return created; }} onEdit={async (id, fields) => { const edited = await editConnection(id, fields); notify('Connection updated'); return edited; }} onRemove={async (id) => { if (await confirm({ title: 'Remove this connection?', description: 'The two studies stay as they are; only the link between them is removed.', confirmLabel: 'Remove connection', tone: 'danger' })) { await deleteConnection(id); notify('Connection removed'); } }}/>
        : tabOf === 'templates' ? <Cs2Templates templates={creationTemplates} studies={workspace.studies} onOpenStudy={(id) => openEditor(id)} onUse={(id) => setCs2NewDialog({ templateId: id })} onDuplicate={duplicateTemplateV2} onRemove={removeTemplate} onNew={() => setCs2TemplateEdit({ sections: ['Overview'] })} onEdit={(template) => setCs2TemplateEdit({ ...template, sections: templateSectionNames(template) })}/>
        : <>
          {(current || pins.length > 0) && <div className="cs2-top">
            {current ? <section className="cs2-cont"><div className="cs2-ctx"><span className="cs2-eb">Continue researching</span><h2>{studyTitle(current)}</h2><p>{continueSummary(current).slice(0, 140) || 'Pick up where you left off.'}{continueSummary(current).length > 140 ? '…' : ''}</p><div className="cs2-rg"><Cs2Ring value={currentProgress.written} total={currentProgress.total}/><div><b>{currentProgress.total && currentProgress.written >= currentProgress.total ? 'All sections written · ready to validate' : `${currentProgress.written} of ${currentProgress.total} sections written`}</b><span>Updated {dateLabel(current.updatedAt)}</span></div></div><button type="button" className="cs2-btn is-pri" onClick={() => openEditor(current.id)}>{currentProgress.total && currentProgress.written >= currentProgress.total ? 'Review study' : 'Resume study'} <ArrowRight size={15}/></button></div><div className="cs2-cimg"><StudyCover study={current} evidence={workspace.evidence} notebook={notebookOf(current)}/><i aria-hidden="true"/></div></section>
              : <section className="cs2-cont is-empty"><div className="cs2-ctx"><span className="cs2-eb">Continue researching</span><h2>No unfinished studies</h2><p>Start a new study when you have a question to test.</p></div></section>}
            <section className="cs2-pins"><div className="cs2-sh"><b>Pinned playbooks</b><small>Quick access to your key research</small></div>{pins.length ? pins.map((study) => <button type="button" key={study.id} className="cs2-pin" onClick={() => openEditor(study.id)}><span className="cs2-mini"><StudyCover study={study} evidence={workspace.evidence} notebook={notebookOf(study)} compact/></span><span><b>{studyTitle(study)}</b><small>{study.instrument || notebookOf(study)?.name || 'Study'} · {study.status}</small></span><ChevronRight size={15}/></button>) : <p className="cs2-empty is-sm">Pin a study to keep it here.</p>}</section>
          </div>}
          <div className="cs2-tb">
            <label className="cs2-sr"><Search size={16} aria-hidden="true"/><input value={workspace.settings.query} onChange={(event) => updateSettings({ query: event.target.value })} placeholder="Search studies, notes and insights" aria-label="Search studies"/></label>
            <div className="cs2-chp" role="group" aria-label="Study filter">{chip('all', 'All')}{chip('drafts', 'Drafts')}{chip('validated', 'Validated')}{chip('favorites', 'Favorites')}{chip('pinned', 'Pinned')}{chip('archived', 'Archived')}</div>
            <CaseStudyDropdown id="cs2-notebook" label="Filter by notebook" value={workspace.settings.notebook} options={[{ value: 'All', label: 'All notebooks' }, ...workspace.notebooks.map((notebook) => ({ value: notebook.id, label: notebook.name }))]} openId={libraryDropdown} setOpenId={setLibraryDropdown} onChange={(value) => updateSettings({ notebook: value })}/>
            {availableInstruments.length > 0 && <CaseStudyDropdown id="cs2-instrument" label="Filter by instrument" value={workspace.settings.instrument || 'All'} options={[{ value: 'All', label: 'All instruments' }, ...availableInstruments.map((value) => ({ value, label: value }))]} openId={libraryDropdown} setOpenId={setLibraryDropdown} onChange={(value) => updateSettings({ instrument: value })}/>}
            <CaseStudyDropdown id="cs2-sort" label="Sort studies" value={sort} options={[{ value: 'recent', label: 'Recently updated' }, { value: 'created', label: 'Created date' }, { value: 'title', label: 'A to Z' }]} openId={libraryDropdown} setOpenId={setLibraryDropdown} align="end" onChange={setSort}/>
            <div className="cs2-lay" role="group" aria-label="Layout"><button type="button" aria-label="Grid" aria-pressed={workspace.settings.view !== 'list'} className={workspace.settings.view !== 'list' ? 'is-on' : ''} onClick={() => updateSettings({ view: 'grid' })}><LayoutGrid size={15}/></button><button type="button" aria-label="List" aria-pressed={workspace.settings.view === 'list'} className={workspace.settings.view === 'list' ? 'is-on' : ''} onClick={() => updateSettings({ view: 'list' })}><List size={15}/></button></div>
          </div>
          {chipFiltered.length ? <div className={workspace.settings.view === 'list' ? 'cs2-list' : 'cs2-grid'}>{chipFiltered.map((study) => <Cs2StudyCard key={study.id} view={workspace.settings.view} study={study} notebook={notebookOf(study)} evidence={workspace.evidence} menuOpen={cardMenu === study.id} menuRootRef={cardMenu === study.id ? cardMenuRoot : null} onMenu={() => setCardMenu(cardMenu === study.id ? null : study.id)} onOpen={() => openEditor(study.id)} menuActions={{ ...menuActionsFor(study), onClose: () => setCardMenu(null) }}/>)}</div>
            : <div className="cs2-empty"><BookOpen size={30} strokeWidth={1.6} aria-hidden="true"/><b>{cs2Filter === 'archived' ? 'No archived studies' : 'No studies match'}</b><span>{cs2Filter === 'archived' ? 'Archived studies stay here until you restore them.' : 'Try another filter or start a new case study.'}</span>{cs2Filter !== 'archived' && <button type="button" className="cs2-btn is-pri" onClick={() => setScreen('create')}><Plus size={15}/>New Case Study</button>}</div>}
        </>}
      </div>
          {syncConflict && <p className="case-sync-conflict" role="alert">Sync conflict: both device and cloud versions are preserved. <button type="button" onClick={() => setReconcileOpen(true)}>Review and merge</button></p>}
          {evidenceDialog && <EvidenceDialog onClose={() => setEvidenceDialog(false)} onSave={(fields) => addEvidence(fields, { linkToSelectedStudy: true })}/>}
      {restoreDialog && <Cs2RestoreDialog onClose={() => setRestoreDialog(false)} onImport={async (file, conflict) => { const restored = await importLibrary(file, conflict); if (restored) notify('Library restored'); return restored; }}/>}
      {cs2NewDialog && <Cs2NewStudyDialog templates={creationTemplates} notebooks={workspace.notebooks} studies={workspace.studies} onCreateNotebook={createNotebookNamed} initialTemplateId={cs2NewDialog.templateId} onCreate={async (draft, template) => { const created = await createStudyFromSetup(draft, template); if (created) setCs2NewDialog(null); return created; }} onClose={async (dirty) => { if (!dirty || await confirm({ title: 'Discard this new study?', description: 'The title and notes you entered will be lost.', confirmLabel: 'Discard' })) setCs2NewDialog(null); }}/>}
      {cs2TemplateEdit && <Cs2TemplateDialog template={cs2TemplateEdit} builtIns={TEMPLATES} onClose={() => setCs2TemplateEdit(null)} onSave={(fields) => { savePersonalTemplate(fields, cs2TemplateEdit.id || null); setCs2TemplateEdit(null); }}/>}
      {reconcileOpen && syncConflict && onReconcileConflict && <CaseStudyReconciliationDialog conflict={syncConflict} onClose={() => setReconcileOpen(false)} onSave={onReconcileConflict}/>}
    </main>;
  }

  return <main className={`case-library case-library--phase-one${libraryView==='templates'?' case-library--templates':''}`}>
    {libraryView !== 'templates' && libraryView !== 'connections' && <header className="case-library__header">
      <div><p className="case-eyebrow">{profileName} · research workspace</p><h1>Case Study Library</h1><p>Explore setups, continue your research, and turn observations into tested playbooks.</p></div>
      <div className="case-header-actions"><button className="case-button case-button--quiet" onClick={() => setLibraryView('evidence')}><ImageIcon size={16}/>Evidence Library</button><button className="case-button case-button--quiet" onClick={() => setLibraryView('templates')}><LayoutTemplate size={16}/>Template Manager</button><div ref={headerMenuRoot} className="case-header-more"><button className="case-button case-button--quiet" aria-haspopup="menu" aria-expanded={headerMenuOpen} aria-controls="case-library-more-actions" onClick={()=>setHeaderMenuOpen(open=>!open)}><MoreHorizontal size={16}/>More</button>{headerMenuOpen&&<div id="case-library-more-actions" className="case-header-more__menu" role="menu"><button role="menuitem" onClick={()=>{setLibraryView('connections');setHeaderMenuOpen(false);}}><Link2 size={16}/>Connections Explorer</button><button role="menuitem" onClick={()=>{exportLibrary();setHeaderMenuOpen(false);}}><Download size={16}/>Export library</button><button role="menuitem" onClick={()=>{setRestoreDialog(true);setHeaderMenuOpen(false);}}>Restore library</button>{onUploadDeviceLibrary&&<button role="menuitem" onClick={()=>{onUploadDeviceLibrary();setHeaderMenuOpen(false);}}>{syncActionLabel}</button>}</div>}</div><button className="case-button case-button--primary" onClick={() => setScreen('create')}><Plus size={17}/>New Case Study</button></div>
    </header>}
    {syncConflict && <p className="case-sync-conflict" role="alert">Sync conflict: both device and cloud versions are preserved. <button type="button" onClick={() => setReconcileOpen(true)}>Review and merge</button></p>}
    <div className="case-library-content case-library-content--prototype">
      {libraryView === 'connections' ? <CaseStudyConnectionsExplorer workspace={workspace} onBack={()=>setLibraryView('library')} onOpenStudy={openEditor}/> : libraryView === 'evidence' ? <EvidenceLibrary evidence={workspace.evidence} studies={studies} selectedEvidenceId={evidenceSelection} onAdd={(fields)=>addEvidence(fields)} onPatch={patchEvidence} onRemove={removeEvidence} onBack={()=>setLibraryView('library')}/> : libraryView === 'templates' ? <TemplateManager templates={TEMPLATES} personalTemplates={workspace.personalTemplates} onChoose={createStudy} onSave={savePersonalTemplate} onDuplicate={duplicateTemplate} onRemove={removeTemplate} onBack={()=>setLibraryView('library')}/> : <>
        <nav className="case-library-nav" aria-label="Case Study Library navigation">
          <div className="case-library-nav__collections"><button className={libraryView==='library'?'is-active':''} onClick={()=>{setLibraryView('library');updateSettings({notebook:'All'});}}><LibraryBig size={16}/>All studies <span>{studies.length}</span></button><button className={libraryView==='favorites'?'is-active':''} onClick={()=>setLibraryView('favorites')}><Star size={16}/>Favorites <span>{studies.filter(s=>s.favorite).length}</span></button><button className={libraryView==='pinned'?'is-active':''} onClick={()=>setLibraryView('pinned')}><Pin size={16}/>Pinned <span>{studies.filter(s=>s.pinned).length}</span></button><button className={libraryView==='archived'?'is-active':''} onClick={()=>setLibraryView('archived')}><Archive size={16}/>Archived <span>{archivedStudies.length}</span></button></div>
          <div className="case-library-nav__notebook"><NotebookTabs size={16}/><span>Notebook</span><CaseStudyDropdown id="case-study-notebook" label="Filter by notebook" value={workspace.settings.notebook} options={[{value:'All',label:'All notebooks'},...workspace.notebooks.map(notebook=>({value:notebook.id,label:notebook.name}))]} openId={libraryDropdown} setOpenId={setLibraryDropdown} align="end" onChange={(value)=>{setLibraryView('notebooks');updateSettings({notebook:value});}}/></div>
          <button className="case-library-nav__add" onClick={createNotebook}><Plus size={16}/>New notebook</button>
        </nav>
        {(libraryView === 'library' || libraryView === 'notebooks') && <div className="case-research-panels"><LibraryShelf title="Continue researching" subtitle="Pick up where you left off." studies={activeResearch} total={researchCandidates.length} emptyMessage="No unfinished studies are ready to continue." notebooks={workspace.notebooks} evidence={workspace.evidence} onOpen={openEditor} onViewAll={()=>{setLibraryView('library');updateSettings({status:'All',notebook:'All'});}}/><LibraryShelf title="Pinned playbooks" subtitle="Quick access to your key research." studies={pinnedPlaybooks} total={pinnedCandidates.length} emptyMessage="Pin a study to keep it within reach." notebooks={workspace.notebooks} evidence={workspace.evidence} onOpen={openEditor} onViewAll={()=>setLibraryView('pinned')} compact/></div>}
        <section className="case-library-all"><div className="case-library-all__heading"><div><h2>{libraryView === 'favorites' ? 'Favorites' : libraryView === 'pinned' ? 'Pinned playbooks' : libraryView === 'archived' ? 'Archived studies' : 'All studies'}</h2><p>{displayedStudies.length} study{displayedStudies.length===1?'':'ies'} shown</p></div></div>
        <section className="case-toolbar"><label className="case-search"><Search size={17}/><input value={workspace.settings.query} onChange={(event)=>updateSettings({query:event.target.value})} placeholder="Search studies, notes, and insights"/></label><CaseStudyDropdown id="case-study-status" label="Filter by status" value={workspace.settings.status} options={['All',...STATUSES].map(value=>({value,label:value}))} openId={libraryDropdown} setOpenId={setLibraryDropdown} onChange={(value)=>updateSettings({status:value})}/>{availableInstruments.length > 0 && <CaseStudyDropdown id="case-study-instrument" label="Filter by instrument" value={workspace.settings.instrument} options={['All',...availableInstruments].map(value=>({value,label:value}))} openId={libraryDropdown} setOpenId={setLibraryDropdown} onChange={(value)=>updateSettings({instrument:value})}/>} {availableTags.length > 0 && <CaseStudyDropdown id="case-study-tag" label="Filter by tag" value={workspace.settings.tag} options={['All',...availableTags].map(value=>({value,label:value}))} openId={libraryDropdown} setOpenId={setLibraryDropdown} onChange={(value)=>updateSettings({tag:value})}/>}<CaseStudyDropdown id="case-study-sort" label="Sort studies" value={sort} options={[{value:'recent',label:'Recently updated'},{value:'created',label:'Created date'},{value:'title',label:'Title A–Z'}]} openId={libraryDropdown} setOpenId={setLibraryDropdown} align="end" onChange={setSort}/><div className="case-view-toggle"><button aria-pressed={workspace.settings.view==='grid'} className={workspace.settings.view==='grid'?'is-active':''} onClick={()=>updateSettings({view:'grid'})}>Grid</button><button aria-pressed={workspace.settings.view==='list'} className={workspace.settings.view==='list'?'is-active':''} onClick={()=>updateSettings({view:'list'})}>List</button></div></section>
        <section className={`case-study-grid case-study-grid--${workspace.settings.view}`}>
          {displayedStudies.map((study)=><StudyCard key={study.id} view={workspace.settings.view} study={study} notebook={workspace.notebooks.find(n=>n.id===study.notebookId)} evidence={workspace.evidence} menuOpen={cardMenu===study.id} menuRootRef={cardMenu===study.id?cardMenuRoot:null} onMenu={()=>setCardMenu(cardMenu===study.id?null:study.id)} onOpen={()=>openEditor(study.id)} onPatch={(partial)=>patchStudy(study.id,partial)} onDuplicate={()=>{const copy={...study,id:uid('study'),title:`${studyTitle(study)} copy`,createdAt:now(),updatedAt:now(),revisionCount:1,pinned:false,archived:false};save({...workspace,studies:[copy,...workspace.studies]},true);}} onDelete={async()=>{if(await confirm({title:'Delete study?',description:`Delete “${studyTitle(study)}”? This cannot be undone.`,confirmLabel:'Delete study'})) save(removeConnectionsForCaseStudy({...workspace,studies:workspace.studies.filter(item=>item.id!==study.id)},study.id),true)}}/>) }
          {!displayedStudies.length && <div className="case-empty"><FileText size={30}/><h2>{libraryView==='archived'?'No archived studies':'No studies here yet'}</h2><p>{libraryView==='archived'?'Archived Case Studies stay here until you restore them to your active Library.':'Start with a template, then attach trades, trade plans, and evidence as you learn.'}</p>{libraryView!=='archived'&&<button className="case-button case-button--primary" onClick={()=>setScreen('create')}><Plus size={17}/>Create a study</button>}</div>}
        </section></section>
      </>}
    </div>
    {evidenceDialog && <EvidenceDialog onClose={()=>setEvidenceDialog(false)} onSave={(fields)=>addEvidence(fields,{linkToSelectedStudy:true})}/>} 
    {restoreDialog && <RestoreDialog onClose={()=>setRestoreDialog(false)} onImport={importLibrary}/>} 
    {reconcileOpen && syncConflict && onReconcileConflict && <CaseStudyReconciliationDialog conflict={syncConflict} onClose={() => setReconcileOpen(false)} onSave={onReconcileConflict}/>}
  </main>;
}

export default function CaseStudyLibrary({ libraryState = { status:'ready', message:'' }, onRetryLoad = () => {}, profileName = 'Profile', temporaryNotice = '', syncStatus = '', onUploadDeviceLibrary = null, syncActionLabel='Upload device library', syncConflict = null, ...props }) {
  // Do not mount editable controls from an unconfirmed, failed, or recovery-only
  // load. This keeps every mutation path unreachable until the parent confirms
  // an authoritative library response.
  if (libraryState.status === 'loading') return <CaseStudyLoadingShell profileName={profileName}/>;
  if (libraryState.status === 'recovery') return <CaseStudyRecoveryLibrary workspace={libraryState.workspace} libraryState={libraryState} profileName={profileName} onRetryLoad={onRetryLoad}/>;
  if (libraryState.status !== 'ready') return <CaseStudyLoadState libraryState={libraryState} profileName={profileName} onRetryLoad={onRetryLoad}/>;
  return <CaseStudyImageOwnerContext.Provider value={props.sessionOwner || ''}><Cs2Feedback><CaseStudyLibraryReady {...props} profileName={profileName} temporaryNotice={temporaryNotice} syncStatus={syncStatus} onUploadDeviceLibrary={onUploadDeviceLibrary} syncActionLabel={syncActionLabel} syncConflict={syncConflict}/></Cs2Feedback></CaseStudyImageOwnerContext.Provider>;
}

function StudyCard({view='grid',study,notebook,evidence = [],onOpen,onPatch,onDuplicate,onDelete,onMenu,menuOpen,menuRootRef}) {
  const favorite=!!study.favorite;
  const toggleFavorite=event=>{event.stopPropagation();onPatch({favorite:!favorite});};
  const actions=<StudyCardActions favorite={favorite} onToggle={toggleFavorite} onMenu={onMenu} menuOpen={menuOpen} menuRootRef={menuRootRef} study={study} onPatch={onPatch} onDuplicate={onDuplicate} onDelete={onDelete}/>;
  if(view==='list') return <article className="case-study-card case-study-list-card" onClick={onOpen}>
    <div className="case-study-list-card__thumbnail"><StudyCover study={study} evidence={evidence} notebook={notebook}/></div>
    <div className="case-study-list-card__information"><div className="case-study-list-card__meta"><span>{notebook?.name || 'Notebook'}</span><span className={`case-status case-status--${study.status.toLowerCase().replaceAll(' ','-')}`}>{study.status}</span></div><h2>{studyTitle(study)}</h2><p>{study.body?.trim() || 'Open this study to start writing.'}</p><div className="case-card-tags"><span>{(study.tradeIds||[]).length} trades</span><span>{(study.markupIds||[]).length} markups</span><span>{(study.evidenceIds||[]).length} evidence</span></div><footer><span><Clock3 size={13}/>{dateLabel(study.updatedAt)}</span>{study.pinned && <Pin size={14}/>}</footer></div>
    <div className="case-study-list-card__action-column">{actions}</div>
  </article>;
  return <article className="case-study-card" onClick={onOpen}><div className="case-study-card__preview"><StudyCover study={study} evidence={evidence} notebook={notebook}/><span className={`case-status case-status--${study.status.toLowerCase().replaceAll(' ','-')}`}>{study.status}</span></div><div className="case-study-card__top"><span>{notebook?.name || 'Notebook'}</span>{actions}</div><h2>{studyTitle(study)}</h2><p>{study.body?.trim() || 'Open this study to start writing.'}</p><div className="case-card-tags"><span>{(study.tradeIds||[]).length} trades</span><span>{(study.markupIds||[]).length} markups</span><span>{(study.evidenceIds||[]).length} evidence</span></div><footer><span><Clock3 size={13}/>{dateLabel(study.updatedAt)}</span>{study.pinned && <Pin size={14}/>}</footer></article>;
}
function StudyCardActions({favorite,onToggle,onMenu,menuOpen,menuRootRef,study,onPatch,onDuplicate,onDelete}) {
  const menuId=`case-study-menu-${study.id}`;
  const runAction=(action)=>event=>{event.stopPropagation();action();onMenu();};
  return <div ref={menuRootRef} className="case-study-card__actions"><button type="button" className={`case-study-card__favorite${favorite?' is-favorite':''}`} aria-label={favorite?'Remove from favorites':'Add to favorites'} aria-pressed={favorite} onClick={onToggle}><Star size={17} fill={favorite?'currentColor':'none'}/></button><button type="button" aria-label="Study menu" aria-haspopup="menu" aria-expanded={menuOpen} aria-controls={menuId} onClick={event=>{event.stopPropagation();onMenu();}}><MoreHorizontal size={17}/></button>{menuOpen&&<div id={menuId} className="case-card-menu" role="menu" onClick={event=>event.stopPropagation()}><button type="button" role="menuitem" className={favorite?'is-favorite':''} aria-pressed={favorite} onClick={event=>{onToggle(event);onMenu();}}><Star size={15} fill={favorite?'currentColor':'none'}/>{favorite?'Remove favorite':'Favorite'}</button><button type="button" role="menuitem" onClick={runAction(()=>onPatch({pinned:!study.pinned}))}><Pin size={15}/>{study.pinned?'Unpin':'Pin playbook'}</button><button type="button" role="menuitem" onClick={runAction(onDuplicate)}><Copy size={15}/>Duplicate</button>{study.archived?<button type="button" role="menuitem" onClick={runAction(()=>onPatch({archived:false}))}><Archive size={15}/>Restore to Library</button>:<button type="button" role="menuitem" onClick={runAction(()=>onPatch({archived:true}))}><Archive size={15}/>Archive</button>}<button type="button" role="menuitem" className="is-danger" onClick={runAction(onDelete)}><Trash2 size={15}/>Delete</button></div>}</div>;
}
function LibraryShelf({title,subtitle,studies,total=studies.length,emptyMessage,notebooks,evidence = [],onOpen,onViewAll,compact=false}) { return <section className={`case-shelf ${compact?'case-shelf--compact':''}`}><div className="case-shelf__heading"><div><h2>{title}</h2><p>{subtitle}</p></div>{total > studies.length&&<button className="case-button case-button--quiet" onClick={onViewAll}>View all</button>}</div><div className={`case-shelf__items ${!studies.length?'is-empty':''}`}>{studies.length ? studies.map(study=>{const notebook=notebooks.find(item=>item.id===study.notebookId);return <button key={study.id} onClick={()=>onOpen(study.id)}><div className="case-shelf__preview" aria-hidden="true"><StudyCover study={study} evidence={evidence} notebook={notebook} compact/></div><div className="case-shelf__copy"><strong>{studyTitle(study)}</strong><small>{notebook?.name || 'Notebook'} · Updated {dateLabel(study.updatedAt)}</small></div><span><i className={`case-status case-status--${study.status.toLowerCase().replaceAll(' ','-')}`}>{study.status}</i>{study.pinned&&<Pin size={13} aria-label="Pinned"/>}</span></button>;}) : <p className="case-shelf__empty"><BookOpen size={17}/>{emptyMessage}</p>}</div></section>; }
function StudyCover({study,evidence,notebook,compact=false}) { const cover=resolveCaseStudyCover(study,evidence); const image=useCaseStudyEvidenceImage(cover,{defer:true}); const [failed,setFailed]=useState(false); useEffect(()=>setFailed(false),[cover?.url,cover?.cloudRef,image.url]); if(!cover || !image.url || failed) return <><BookOpen ref={image.observeRef} size={compact?17:28}/>{!compact&&<span>{notebook?.name || 'Study'}</span>}</>; return <img src={image.url} alt="" onError={()=>{reportCaseStudyImageDecodeFailure();setFailed(true);}}/>; }
function EvidenceImage({item,alt='',className=''}) { const image=useCaseStudyEvidenceImage(item); if(!image.url)return <div className={`case-evidence-image-placeholder ${className}`}>{image.loading?'Loading image…':<ImageIcon size={22}/>}</div>; return <img className={className} src={image.url} alt={alt} onError={event=>{event.currentTarget.style.display='none';}}/>; }
function EvidenceLibrary({evidence,studies,selectedEvidenceId=null,onAdd,onPatch,onRemove,onBack}) {
  const [query,setQuery]=useState(''),[kind,setKind]=useState('All'),[sort,setSort]=useState('recent'),[view,setView]=useState('grid'),[selectedId,setSelectedId]=useState(evidence[0]?.id||null),[uploadOpen,setUploadOpen]=useState(false);
  useEffect(()=>{if(!evidence.some(item=>item.id===selectedId))setSelectedId(evidence[0]?.id||null);},[evidence,selectedId]);
  useEffect(()=>{if(selectedEvidenceId&&evidence.some(item=>item.id===selectedEvidenceId))setSelectedId(selectedEvidenceId);},[selectedEvidenceId,evidence]);
  const filtered=evidence.filter(item=>{const haystack=[item.title,item.source,item.notes,item.kind,...(item.tags||[])].join(' ').toLowerCase();return (kind==='All'||(item.kind||'Reference')===kind)&&haystack.includes(query.toLowerCase());}).sort((a,b)=>sort==='title'?String(a.title).localeCompare(String(b.title)):sort==='oldest'?String(a.createdAt).localeCompare(String(b.createdAt)):String(b.updatedAt||b.createdAt).localeCompare(String(a.updatedAt||a.createdAt)));
  const selected=evidence.find(item=>item.id===selectedId)||filtered[0]; const related=selected?studies.filter(study=>(study.evidenceIds||[]).includes(selected.id)):[];
  return <section className="case-evidence-library">
    <header className="case-v2-resource__head"><button className="case-back" onClick={onBack}><ArrowLeft size={16}/>Library</button><div><p className="case-eyebrow">Research sourcebook</p><h2>Evidence Library</h2><p>Store image evidence once and reuse it across research without duplicating the source.</p></div><button className="case-button case-button--primary" onClick={()=>setUploadOpen(true)}><Plus size={16}/>Upload evidence</button></header>
    <section className="case-evidence-toolbar"><label className="case-search"><Search size={16}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search title, tag, or source"/></label><select aria-label="Filter evidence" value={kind} onChange={event=>setKind(event.target.value)}>{['All','Chart','Screenshot','Reference'].map(value=><option key={value}>{value}</option>)}</select><select aria-label="Sort evidence" value={sort} onChange={event=>setSort(event.target.value)}><option value="recent">Recently added</option><option value="oldest">Oldest first</option><option value="title">Title A–Z</option></select><div className="case-view-toggle"><button type="button" className={view==='grid'?'is-active':''} aria-pressed={view==='grid'} onClick={()=>setView('grid')}>Grid</button><button type="button" className={view==='list'?'is-active':''} aria-pressed={view==='list'} onClick={()=>setView('list')}>List</button></div></section>
    {!evidence.length?<div className="case-empty"><ImageIcon size={30}/><h2>No evidence saved</h2><p>Upload charts, screenshots, or reference images to make them reusable in any Case Study.</p><button className="case-button case-button--primary" onClick={()=>setUploadOpen(true)}><Plus size={16}/>Add evidence</button></div>:<div className="case-evidence-layout"><section className={`case-evidence-gallery case-evidence-gallery--${view}`} aria-label="Evidence gallery">{filtered.length?filtered.map(item=><button type="button" key={item.id} className={selected?.id===item.id?'is-selected':''} onClick={()=>setSelectedId(item.id)}><EvidenceImage item={item} className="case-evidence-card__image"/><span><strong>{item.title||'Untitled evidence'}</strong><small>{item.tags?.join(' · ')||item.kind||'Reference'}</small><em>{studies.filter(study=>(study.evidenceIds||[]).includes(item.id)).length} studies</em></span></button>):<div className="case-empty"><Search size={24}/><h2>No matching evidence</h2><p>Try another search, filter, or upload a new image.</p></div>}</section>{selected&&<EvidenceDetails evidence={selected} related={related} onPatch={onPatch} onRemove={onRemove}/>}</div>}
    {uploadOpen&&<EvidenceDialog onClose={()=>setUploadOpen(false)} onSave={async fields=>{await onAdd(fields);setUploadOpen(false);}}/>}
  </section>;
}
function EvidenceDetails({evidence,related,onPatch,onRemove}) { const [tags,setTags]=useState((evidence.tags||[]).join(', ')); const image=useCaseStudyEvidenceImage(evidence); useEffect(()=>setTags((evidence.tags||[]).join(', ')),[evidence.id]); return <aside className="case-evidence-details"><div className="case-evidence-details__preview">{image.url?<img src={image.url} alt={evidence.title}/>:<ImageIcon size={42}/>}</div><label>Title<input value={evidence.title||''} onChange={event=>onPatch(evidence.id,{title:event.target.value})}/></label><label>Source<input value={evidence.source||''} onChange={event=>onPatch(evidence.id,{source:event.target.value})} placeholder="Source or URL"/></label><label>Tags<input value={tags} onChange={event=>setTags(event.target.value)} onBlur={()=>onPatch(evidence.id,{tags:tags.split(',').map(tag=>tag.trim()).filter(Boolean)})} placeholder="EUR/USD, liquidity"/></label><label>Research notes<textarea value={evidence.notes||''} onChange={event=>onPatch(evidence.id,{notes:event.target.value})} placeholder="What does this support or challenge?"/></label><section className="case-v2-reference-list"><h3>Linked Case Studies · {related.length}</h3>{related.length?related.map(study=><div key={study.id}><FileText size={15}/><span>{studyTitle(study)}</span><small>{study.status}</small></div>):<p>Link this shared item from a Case Study’s Evidence tab.</p>}</section><footer><span>Uploaded {dateLabel(evidence.createdAt)}</span><button className="case-button case-button--danger" onClick={()=>onRemove(evidence.id)}><Trash2 size={15}/>Delete</button></footer></aside>; }
function TemplateManager({templates,personalTemplates,onChoose,onSave,onDuplicate,onRemove,onBack}) {
  const [scope,setScope]=useState('All');
  const [query,setQuery]=useState('');
  const [selectedId,setSelectedId]=useState(templates[0]?.id||'');
  const [editing,setEditing]=useState(null);
  const all=useMemo(()=>[...templates.map(template=>({...template,scope:'Built-in'})),...personalTemplates.map(template=>({...template,scope:'Personal'}))],[templates,personalTemplates]);
  const items=all.filter(template=>(scope==='All'||template.scope===scope)&&[template.name,template.description,...templateSectionNames(template)].join(' ').toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const selected=items.find(template=>template.id===selectedId)||all.find(template=>template.id===selectedId)||items[0]||null;
  useEffect(()=>{if(selected&&!items.some(template=>template.id===selected.id))setSelectedId(items[0]?.id||'');},[items,selected]);
  const beginPersonal=()=>setEditing({sections:['Overview']});
return <section className="case-v2-templates"><header className="case-v2-resource__head"><button className="case-back" onClick={onBack}><ArrowLeft size={16}/>Library</button><div><p className="case-eyebrow">Start with a proven structure</p><h1>Template Manager</h1><p>Built-ins are protected. Personal edits affect only future studies.</p></div><button className="case-button case-button--primary" onClick={beginPersonal}><Plus size={16}/>New template</button></header><div className="case-v2-template-layout"><aside className="case-v2-template-library"><div className="case-v2-template-library__head"><strong>Template library</strong></div><label className="case-search"><Search size={16}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search templates"/></label><div className="case-v2-template-tabs" role="tablist" aria-label="Template filters">{[['All','All templates'],['Built-in','Built-in'],['Personal','My templates']].map(([value,label])=><button type="button" role="tab" aria-selected={scope===value} key={value} className={scope===value?'is-active':''} onClick={()=>setScope(value)}>{label} <span>{value==='All'?all.length:all.filter(template=>template.scope===value).length}</span></button>)}</div><div className="case-v2-template-list">{items.map(template=><button type="button" key={template.id} className={selected?.id===template.id?'is-active':''} onClick={()=>setSelectedId(template.id)}><FileText size={17}/><span><strong>{template.name}</strong><small>{template.description||`${templateSectionNames(template).length} sections`}</small></span><em>{template.scope}</em></button>)}{!items.length&&<p className="case-v2-template-empty">No templates match this view.</p>}</div></aside>{selected&&<article className="case-v2-template-preview"><p className="case-eyebrow">{selected.scope} template</p><h2>{selected.name}</h2><p>{selected.description}</p><ol>{templateSectionNames(selected).map((section,index)=><li key={`${section}-${index}`}><span>{String(index+1).padStart(2,'0')}</span><div><strong>{section}</strong>{selected.guidance?.[section]&&<small>{selected.guidance[section]}</small>}</div></li>)}</ol><div className="case-template-actions"><button className="case-button case-button--primary" onClick={()=>onChoose(selected)}><Plus size={16}/>Use template</button><button className="case-button case-button--quiet" onClick={()=>onDuplicate(selected)}>Duplicate template</button>{selected.scope==='Personal'&&<><button className="case-button case-button--quiet" onClick={()=>setEditing(selected)}>Edit template</button><button className="case-button case-button--danger" onClick={()=>onRemove(selected.id)}>Delete template</button></>}</div></article>}{!selected&&<article className="case-empty"><LayoutTemplate size={30}/><h2>No template selected</h2><p>Choose a template or create your own structure.</p></article>}</div>{editing&&<PersonalTemplateDialog template={editing} onClose={()=>setEditing(null)} onSave={(fields)=>{onSave(fields,editing.id);setEditing(null)}}/>}</section>;
}
function EvidenceDialog({onClose,onSave}) {
  const [fields,setFields]=useState({title:'',kind:'Chart',source:'',url:'',notes:'',tags:''});
  const [files,setFiles]=useState([]);
  const [error,setError]=useState('');
  const [saving,setSaving]=useState(false);
  const savingRef=useRef(false);
  const fileInput=useRef(null);
  const previewUrls=useRef(new Set());
  useEffect(()=>()=>{previewUrls.current.forEach(url=>URL.revokeObjectURL(url));},[]);
  const patch=(key,value)=>setFields(current=>({...current,[key]:value}));
  const removeFile=id=>setFiles(current=>{
    const removed=current.find(item=>item.id===id);
    if(removed){URL.revokeObjectURL(removed.preview);previewUrls.current.delete(removed.preview);}
    return current.filter(item=>item.id!==id);
  });
  const addFiles=next=>{
    const selected=[...next];
    const rejected=selected.find(file=>validateEvidenceImage(file));
    const accepted=selected.filter(file=>!validateEvidenceImage(file)).map(file=>{
      const preview=URL.createObjectURL(file); previewUrls.current.add(preview);
      return {id:uid('evidence-file'),file,preview};
    });
    if(accepted.length)setFiles(current=>[...current,...accepted]);
    setError(rejected?validateEvidenceImage(rejected):'');
  };
  const submit=async event=>{
    event.preventDefault();
    if(savingRef.current)return;
    savingRef.current=true;
    setError('');setSaving(true);
    try{
      if(!files.length&&!fields.url.trim()&&!fields.source.trim())throw new Error('Attach one or more images, or provide a source URL.');
      await onSave({...fields,files:files.map(item=>item.file),tags:fields.tags.split(',').map(tag=>tag.trim()).filter(Boolean)});
    }catch(reason){
      setError(reason.message||'Evidence could not be saved. Your files and details are still here to retry.');
      savingRef.current=false;
      setSaving(false);
    }
  };
  return <div className="case-dialog-backdrop"><form className="case-form-dialog case-evidence-upload" onSubmit={submit} onPaste={event=>{const images=[...(event.clipboardData?.files||[])].filter(file=>file.type.startsWith('image/'));if(images.length){event.preventDefault();addFiles(images);}}}><button type="button" className="case-close" onClick={onClose}><X size={18}/></button><p className="case-eyebrow">Shared evidence</p><h2>Upload evidence</h2><label>Title <small>Optional for multiple uploads</small><input autoFocus value={fields.title} onChange={event=>patch('title',event.target.value)} placeholder="e.g. London sweep, 15m"/></label><input ref={fileInput} hidden type="file" multiple accept="image/png,image/jpeg,image/webp" onChange={event=>addFiles(event.target.files||[])}/><button type="button" className="case-evidence-dropzone" onClick={()=>fileInput.current?.click()} onDragOver={event=>event.preventDefault()} onDrop={event=>{event.preventDefault();addFiles(event.dataTransfer.files||[]);}}><ImageIcon size={23}/><strong>Drop images here or choose files</strong><span>Paste from clipboard also works · PNG, JPEG, or WebP · 3 MiB each</span></button>{files.length>0&&<ul className="case-evidence-upload-list">{files.map(({id,file,preview})=><li key={id}><img src={preview} alt="Selected evidence preview"/><span><strong>{file.name}</strong><small>{Math.ceil(file.size/1024)} KB</small></span><button type="button" onClick={()=>removeFile(id)}>Remove</button></li>)}</ul>}<label>Or image URL<input value={fields.url} onChange={event=>patch('url',event.target.value)} placeholder="https://…png"/></label><label>Source<input value={fields.source} onChange={event=>patch('source',event.target.value)} placeholder="Optional source"/></label><label>Tags<input value={fields.tags} onChange={event=>patch('tags',event.target.value)} placeholder="EUR/USD, M15"/></label><label>Research notes<textarea value={fields.notes} onChange={event=>patch('notes',event.target.value)} placeholder="What does this evidence support or challenge?"/></label>{error&&<p className="case-form-error" role="alert">{error}</p>}<footer><button type="button" className="case-button case-button--quiet" onClick={onClose}>Cancel</button><button disabled={saving} className="case-button case-button--primary">{saving?'Saving evidence…':files.length>1?`Save ${files.length} images`:'Save evidence'}</button></footer></form></div>;
}
const templateEditorRows=template=>{
  const source=templateSections(template);
  const sections=source.length ? source : [{id:'overview',title:'Overview',guidance:''}];
  return sections.map((section,index)=>({id:section.id || `template-section-${template?.id || 'new'}-${index}-${uid('row')}`,title:section.title,guidance:section.guidance || template?.guidance?.[section.title] || ''}));
};

export function PersonalTemplateDialog({template,onClose,onSave}) {
  const confirm=useConfirmation();
  const [name,setName]=useState(template.name||'');
  const [description,setDescription]=useState(template.description||'');
  const [sections,setSections]=useState(()=>templateEditorRows(template));
  const sectionInputs=useRef({});
  const [focusSectionId,setFocusSectionId]=useState(null);
  const initial=useRef(null);
  if(initial.current===null) initial.current=JSON.stringify({name,description,sections});
  useEffect(()=>{if(!focusSectionId)return;sectionInputs.current[focusSectionId]?.focus();setFocusSectionId(null);},[focusSectionId]);
  const patchSection=(id,partial)=>setSections(current=>current.map(section=>section.id===id?{...section,...partial}:section));
  const moveSection=(index,direction)=>setSections(current=>{const next=[...current];const target=index+direction;if(target<0||target>=next.length)return current;[next[index],next[target]]=[next[target],next[index]];return next;});
  const addSection=()=>{const next={id:uid('template-section'),title:'',guidance:''};setSections(current=>[...current,next]);setFocusSectionId(next.id);};
  const save=()=>{const titles=sections.map(section=>section.title.trim()).filter(Boolean);const guidance=Object.fromEntries(sections.map(section=>[section.title.trim(),section.guidance.trim()]).filter(([title,guidance])=>title&&guidance));onSave({name,description,sections:titles,guidance});};
  const requestClose=async()=>{const changed=initial.current!==JSON.stringify({name,description,sections});if(!changed||await confirm({title:'Discard template changes?',description:'Your unsaved template edits will be lost.',confirmLabel:'Discard changes',tone:'danger'}))onClose();};
  return <div className="case-dialog-backdrop"><form className="case-form-dialog case-template-dialog" onSubmit={event=>{event.preventDefault();save();}}><button type="button" className="case-close" onClick={requestClose}><X size={18}/></button><p className="case-eyebrow">Personal template</p><h2>{template.id?'Edit template':'New template'}</h2><label>Name<input autoFocus required value={name} onChange={event=>setName(event.target.value)} placeholder="e.g. London sweep study"/></label><label>Description<input value={description} onChange={event=>setDescription(event.target.value)} placeholder="What this structure is for"/></label><fieldset><legend>Sections</legend><p>Add the writing sections new studies should start with. Existing studies are never changed.</p>{sections.map((section,index)=><div className="case-template-section-row" key={section.id}><input ref={node=>{sectionInputs.current[section.id]=node;}} aria-label={`Section ${index+1}`} required value={section.title} onChange={event=>patchSection(section.id,{title:event.target.value})} placeholder="Section title"/><input aria-label={`Guidance for ${section.title || `section ${index+1}`}`} value={section.guidance} onChange={event=>patchSection(section.id,{guidance:event.target.value})} placeholder="Optional guidance"/><button type="button" aria-label="Move section up" disabled={index===0} onClick={()=>moveSection(index,-1)}>↑</button><button type="button" aria-label="Move section down" disabled={index===sections.length-1} onClick={()=>moveSection(index,1)}>↓</button><button type="button" aria-label="Remove section" disabled={sections.length===1} onClick={()=>setSections(current=>current.filter(item=>item.id!==section.id))}>Remove</button></div>)}<button type="button" className="case-button case-button--quiet" onClick={addSection}><Plus size={15}/>Add section</button></fieldset><footer><button type="button" className="case-button case-button--quiet" onClick={requestClose}>Cancel</button><button className="case-button case-button--primary">Save template</button></footer></form></div>;
}

function ApplyTemplateDialog({study,templates,onClose,onApply}) {
  const [selectedId,setSelectedId]=useState(templates[0]?.id||'');
  const [templateDropdown,setTemplateDropdown]=useState(null);
  const selected=templates.find(template=>template.id===selectedId)||templates[0];
  const existing=new Set((study.sections||[]).map(section=>String(section).trim().toLocaleLowerCase()));
  const additions=templateSectionNames(selected).filter(section=>!existing.has(section.toLocaleLowerCase()));
  return <div className="case-dialog-backdrop"><section className="case-form-dialog case-template-apply" role="dialog" aria-modal="true" aria-labelledby="apply-template-title"><button type="button" className="case-close" onClick={onClose}><X size={18}/></button><p className="case-eyebrow">Extend this study</p><h2 id="apply-template-title">Apply template</h2><p>Only sections that are not already present will be added. Notes, evidence, review answers, and existing section content remain unchanged.</p><label>Template<CaseStudyDropdown id="case-study-apply-template" label="Choose a template" value={selected?.id||''} options={templates.map(template=>({value:template.id,label:`${template.name}${template.scope==='Personal'?' · Personal':''}`}))} openId={templateDropdown} setOpenId={setTemplateDropdown} align="end" onChange={setSelectedId}/></label>{selected&&<><h3>{selected.name}</h3><p className="case-template-description">{selected.description}</p><ol className="case-template-apply__sections">{templateSectionNames(selected).map((section,index)=><li key={`${section}-${index}`} className={existing.has(section.toLocaleLowerCase())?'is-existing':''}><span>{existing.has(section.toLocaleLowerCase())?'Already present':'Will add'}</span>{section}</li>)}</ol></>}<footer><button type="button" className="case-button case-button--quiet" onClick={onClose}>Cancel</button><button type="button" className="case-button case-button--primary" disabled={!additions.length} onClick={()=>selected&&onApply(selected)}>{additions.length ? `Add ${additions.length} section${additions.length===1?'':'s'}` : 'No new sections'}</button></footer></section></div>;
}
function RestoreDialog({onClose,onImport}) { const [file,setFile]=useState(null); const [conflict,setConflict]=useState('copy'); return <div className="case-dialog-backdrop"><form className="case-form-dialog" onSubmit={e=>{e.preventDefault();if(file)onImport(file,conflict)}}><button type="button" className="case-close" onClick={onClose}><X size={18}/></button><p className="case-eyebrow">Case Study Library backup</p><h2>Restore library data</h2><p>Import adds missing items. Matching IDs become copies by default, protecting current work.</p><label>Backup file<input type="file" accept="application/json" required onChange={e=>setFile(e.target.files?.[0])}/></label><label>Matching IDs<select value={conflict} onChange={e=>setConflict(e.target.value)}><option value="copy">Keep both as copies (safe)</option><option value="replace">Replace matching library items</option></select></label><footer><button type="button" className="case-button case-button--quiet" onClick={onClose}>Cancel</button><button className="case-button case-button--primary">Import library</button></footer></form></div>; }
function ReviewWorkspace({study,linkedEvidence,onOpenViewer,onUpdate,saveState,initialStep=0,onStepChange=()=>{}}) {
  const [step,setStep] = useState(initialStep);
  const focusRefs = useRef({});
  const review = normaliseCaseStudyReview(study.review);
  const readiness = reviewReadiness(review);
  useEffect(()=>setStep(initialStep),[study.id,initialStep]);
  useEffect(()=>onStepChange(step),[step]);
  const update = patch => onUpdate(current => patchStudyReview(current,patch,now()));
  const goTo = (next, field) => { setStep(next); requestAnimationFrame(()=>focusRefs.current[field]?.focus({preventScroll:true})); };
  const validate = () => { if (readiness.ready) onUpdate(current => ({...patchStudyReview(current,{},now()),status:'Validated',validation:{...(current.validation||{}),validatedAt:now(),summary:review.conclusion}})); };
  const content = [
    <><p className="csr-note">Assess the original idea from the evidence you collected. Selecting an assessment never removes your explanation.</p><p className="csr-label">What is your assessment?</p><div className="csr-assessment">{[['Supported','Evidence generally agrees with the hypothesis'],['Inconclusive','Not enough clarity to decide yet'],['Not Supported','Evidence contradicts the hypothesis']].map(([value,detail])=><button key={value} type="button" className={review.assessment===value?'is-selected':''} onClick={()=>update({assessment:value})}><strong>{value}</strong><small>{detail}</small></button>)}</div><label className="csr-field"><strong>Assessment Explanation</strong><small>Explain why the evidence supports, contradicts, or does not conclusively establish your hypothesis.</small><textarea ref={node=>{focusRefs.current.explanation=node;}} value={review.explanation} onChange={event=>update({explanation:event.target.value})} placeholder="Explain why you reached this assessment. What did the research show?"/></label></>,
    <><p className="csr-note">Classify linked evidence for this study. These notes belong only to this Case Study and never change the shared source.</p>{linkedEvidence.length?<div className="csr-evidence">{linkedEvidence.map(item=>{const value=review.evidence[item.id]||{};const classify=classification=>update({evidence:{...review.evidence,[item.id]:{...value,classification}}});return <article key={item.id}><header><div><strong>{item.title}</strong><small>{value.classification||'Not classified'}</small></div><button type="button" className="csr-open-viewer" onClick={()=>onOpenViewer(item.id)}>Open viewer</button></header><button className="csr-evidence-image" type="button" onClick={()=>onOpenViewer(item.id)} aria-label={`Open ${item.title} in Chart Viewer`}><EvidenceImage item={item} alt={item.title}/></button><div className="csr-evidence-body"><span>Classification</span><div className="csr-classification" role="group" aria-label={`Classify ${item.title}`}>{['Supporting','Contradicting','Neutral'].map(classification=><button key={classification} type="button" className={value.classification===classification?'is-selected':''} aria-pressed={value.classification===classification} onClick={()=>classify(classification)}>{classification}</button>)}</div><label>Observation<textarea value={value.observation||''} onChange={event=>update({evidence:{...review.evidence,[item.id]:{...value,observation:event.target.value}}})} placeholder="What does this chart suggest?"/></label></div></article>;})}</div>:<div className="csr-empty"><ImageIcon size={24}/><strong>No linked evidence yet</strong><p>Link evidence in the Evidence panel when it is useful. Validation does not require a fixed number of charts.</p></div>}</>,
    <><p className="csr-note">A sound conclusion acknowledges conditions, sample limitations, and research that is still needed.</p><label className="csr-field"><strong>Limitations and uncertainties</strong><textarea value={review.limitations} onChange={event=>update({limitations:event.target.value})} placeholder="What could make this conclusion unreliable?"/></label><label className="csr-field"><strong>Lessons learned</strong><textarea value={review.lessons} onChange={event=>update({lessons:event.target.value})} placeholder="What did this research teach you?"/></label><label className="csr-field"><strong>Further testing or research needed</strong><textarea value={review.nextSteps} onChange={event=>update({nextSteps:event.target.value})} placeholder="What will you test or improve next?"/></label></>,
    <><p className="csr-note">Summarize what was discovered, whether the hypothesis was supported, what the evidence suggests, how this affects the strategy, and what remains uncertain.</p><label className="csr-field"><strong>Conclusion</strong><textarea ref={node=>{focusRefs.current.conclusion=node;}} className="csr-conclusion" value={review.conclusion} onChange={event=>update({conclusion:event.target.value})} placeholder="My research suggests that… This holds under… The main limitation is…"/></label><section className="csr-summary"><strong>Review summary</strong><p>Hypothesis: <b>{review.assessment||'Not selected'}</b></p><p>Evidence classified: <b>{linkedEvidence.filter(item=>review.evidence[item.id]?.classification).length} of {linkedEvidence.length}</b></p><p>Conclusion: <b>{readiness.checks[2].complete?'Recorded':'Not written'}</b></p></section></>,
  ][step];
  return <section className="csr" aria-label="Review and Validation"><header className="csr-hero"><div><p className="case-eyebrow">Research workspace / Phase 6</p><h2>Review &amp; Validation</h2><p>Evaluate your trading hypothesis, weigh the chart evidence, and record a conclusion you can revisit.</p></div><span className={`csr-status ${study.status==='Validated'?'is-validated':''}`}>{study.status==='Validated'?'Validated':'Needs validation'}</span></header><div className="csr-layout"><nav className="csr-steps" aria-label="Review workflow"><p>Review workflow</p>{REVIEW_STEPS.map((item,index)=>{const completed=index===0?readiness.checks[0].complete&&readiness.checks[1].complete:index===3?readiness.checks[2].complete:index===1?linkedEvidence.some(e=>review.evidence[e.id]?.classification):!!(review.limitations||review.lessons||review.nextSteps);return <button key={item.id} className={step===index?'is-active':''} onClick={()=>setStep(index)}><span>{completed?'✓':String(index+1).padStart(2,'0')}</span><div><strong>{item.title}</strong><small>{item.description}</small></div></button>;})}<footer><span>Validation readiness</span><b>{readiness.percentage}%</b><i><em style={{width:`${readiness.percentage}%`}}/></i><small>A clear assessment and conclusion are required to validate.</small></footer></nav><main className="csr-sheet"><header><p>STEP {String(step+1).padStart(2,'0')} / 04</p><h3>{REVIEW_STEPS[step].heading}</h3><span>{REVIEW_STEPS[step].helper}</span></header><div className="csr-content">{content}</div><footer><span>{saveState}</span><div><button disabled={step===0} onClick={()=>setStep(value=>value-1)}>Previous</button><button disabled={step===REVIEW_STEPS.length-1} onClick={()=>setStep(value=>value+1)}>Next</button></div></footer></main><aside className="csr-readiness"><h3>Validation readiness</h3><p>Complete the core reasoning before validating your study. This is a quality check, not a score.</p>{readiness.checks.map(check=><button key={check.id} className={check.complete?'is-complete':''} onClick={()=>goTo(check.step,check.id==='reasoning'?'explanation':check.id==='conclusion'?'conclusion':'explanation')}><span>{check.complete?'✓':'○'}</span><div><strong>{check.label}</strong><small>{check.complete?'Complete':check.detail}</small></div></button>)}<section><strong>{study.status==='Validated'?'Study validated':readiness.ready?'Ready to validate':'Review in progress'}</strong><p>{readiness.ready?'The required reasoning is complete. You can validate this study.':`Missing: ${readiness.checks.filter(check=>!check.complete).map(check=>check.label.toLowerCase()).join(', ')}.`}</p><button className="case-button case-button--primary" disabled={!readiness.ready||study.status==='Validated'} onClick={validate}>Mark validated</button>{study.status==='Validated'&&<button className="case-button case-button--quiet" onClick={()=>onUpdate({status:'Researching'})}>Return to researching</button>}</section></aside></div></section>;
}
function NewCaseStudyWorkspace({templates,notebooks,saveState,onCreate,onBack,onOpenTemplates}) {
  const confirm=useConfirmation();
  const initial=useMemo(() => initialCaseStudyDraft({notebooks,templates}), [notebooks,templates]);
  const [draft,setDraft]=useState(initial);
  const [error,setError]=useState('');
  const [saving,setSaving]=useState(false);
  const draftId=useRef(uid('study'));
  const selected=templates.find((template)=>template.id===draft.templateId) || templates[0];
  const dirty=hasCaseStudyDraftChanges(draft,initial);
  const patch=(key,value)=>{setDraft((current)=>({...current,[key]:value}));setError('');};
  const leave=async(next)=>{if(dirty&&!await confirm({title:'Discard new Case Study?',description:'Your setup details have not been saved. Discard this draft and leave the workspace?',confirmLabel:'Discard draft',tone:'danger'}))return;next();};
  const submit=async(event)=>{event.preventDefault();const validation=caseStudyDraftError(draft);if(validation){setError(validation);return;}if(!selected){setError('Choose a template before creating the draft.');return;}setSaving(true);const created=await onCreate(draft,selected,draftId.current);if(!created){setError('The draft could not be saved. Your setup remains here so you can try again.');setSaving(false);}};
  return <main className="case-study-create">
    <header className="case-study-create__header"><button className="case-back" onClick={()=>leave(onBack)}><ArrowLeft size={16}/>Back to Library</button><div><p className="case-eyebrow">Create research</p><h1>New Case Study</h1><p>Start with a focused question and a structure you can develop into a repeatable playbook.</p></div><span className="case-save-state"><Check size={14}/>{saving?'Creating draft…':saveState}</span></header>
    <form className="case-study-create__form" onSubmit={submit}>
      <section className="case-study-create__templates"><div className="case-study-create__section-heading"><div><h2>Starting point</h2><p>Choose a proven structure or begin with a clean page.</p></div><button type="button" className="case-button case-button--quiet" onClick={()=>leave(onOpenTemplates)}><LayoutTemplate size={16}/>Template Manager</button></div><div className="case-study-create__template-groups">{['Built-in','Personal'].map((scope)=><section key={scope} className="case-study-create__template-group"><h3>{scope === 'Built-in' ? 'Built-in templates' : 'Personal templates'}</h3><div>{templates.filter((template)=>template.scope===scope).map((template)=><button type="button" key={template.id} className={selected?.id===template.id?'is-selected':''} onClick={()=>patch('templateId',template.id)} aria-pressed={selected?.id===template.id}><FileText size={18}/><span><strong>{template.name}</strong><small>{template.description || `${template.sections?.length || 0} sections`}</small></span><Check size={16}/></button>)}{scope==='Personal'&&!templates.some((template)=>template.scope===scope)&&<p className="case-study-create__empty-template">No personal templates yet.</p>}</div></section>)}</div>{selected&&<aside className="case-study-create__template-preview"><p className="case-eyebrow">Selected template</p><h3>{selected.name}</h3><p>{selected.description || 'A reusable research structure.'}</p><ol>{(selected.sections||[]).map((section,index)=><li key={`${section}-${index}`}><span>{String(index+1).padStart(2,'0')}</span>{section}</li>)}</ol></aside>}</section>
      <section className="case-study-create__details"><div className="case-study-create__section-heading"><div><h2>Study details</h2><p>Name the idea and capture enough context to begin researching safely.</p></div></div><label><span>Case Study title <b>*</b></span><input autoFocus value={draft.title} onChange={(event)=>patch('title',event.target.value)} placeholder="e.g. NY AM liquidity sweep" aria-invalid={!!error} aria-describedby={error?'case-study-create-error':undefined}/></label><div className="case-study-create__field-row"><label><span>Notebook</span><select value={draft.notebookId} onChange={(event)=>patch('notebookId',event.target.value)}>{notebooks.map((notebook)=><option key={notebook.id} value={notebook.id}>{notebook.name}</option>)}</select></label><label><span>Instrument or market <em>optional</em></span><input value={draft.instrument} onChange={(event)=>patch('instrument',event.target.value)} placeholder="e.g. EUR/USD"/></label></div><label><span>Research context <em>optional</em></span><textarea value={draft.context} onChange={(event)=>patch('context',event.target.value)} placeholder="What are you investigating? Capture the setup, market context, or question you want to test."/></label>{error&&<p id="case-study-create-error" className="case-study-create__error" role="alert">{error}</p>}<footer><button type="button" className="case-button case-button--quiet" onClick={()=>leave(onBack)}>Cancel</button><button className="case-button case-button--primary" disabled={saving}><Plus size={17}/>{saving?'Creating draft…':'Create draft'}</button></footer></section>
    </form>
  </main>;
}

function ConnectionDialog({study,studies,connection=null,onClose,onSave}) {
  const [query,setQuery]=useState('');
  const [targetId,setTargetId]=useState(connection?.target?.id || '');
  const [relationship,setRelationship]=useState(connection?.relationship || 'supports');
  const [explanation,setExplanation]=useState(connection?.explanation || '');
  const [openId,setOpenId]=useState(null);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const editing=!!connection;
  useEffect(()=>{
    const escape=event=>{ if (event.key==='Escape' && !saving) onClose(); };
    document.addEventListener('keydown',escape);
    return()=>document.removeEventListener('keydown',escape);
  },[saving,onClose]);
  const sourceStudy=studies.find(item=>item.id===(editing ? connection.source.id : study.id)) || study;
  const target=studies.find(item=>item.id===(editing ? connection.target.id : targetId)) || null;
  const candidates=studies.filter(item=>item.id!==study.id && `${studyTitle(item)} ${item.status || ''} ${item.instrument || ''}`.toLowerCase().includes(query.trim().toLowerCase()));
  const submit=async event=>{
    event.preventDefault();
    if (saving) return;
    setError('');
    if (!target) { setError('Choose a Case Study to connect.'); return; }
    setSaving(true);
    try {
      await onSave(editing ? { relationship, explanation } : { source:{type:'case-study',id:study.id}, target:{type:'case-study',id:target.id}, relationship, explanation });
      onClose();
    } catch (reason) {
      setError(reason instanceof CaseStudyConnectionError ? reason.message : reason?.message || 'Connection could not be saved.');
    } finally { setSaving(false); }
  };
  const relationshipInfo=connectionRelationship(relationship);
  return <div className="case-dialog-backdrop" role="presentation"><form className="cse-connection-dialog" aria-modal="true" aria-labelledby="connection-dialog-title" onSubmit={submit}>
    <button type="button" className="case-close" onClick={onClose} aria-label="Close connection dialog" disabled={saving}><X size={18}/></button>
    <p className="case-eyebrow">Case Study connection</p><h2 id="connection-dialog-title">{editing?'Edit connection':'Connect Case Study'}</h2>
    <p className="cse-connection-dialog__intro">{editing?'Update the relationship and research reasoning. The connected studies stay fixed.':'Connect this research to another Case Study without changing either study’s content.'}</p>
    <section className="cse-connection-context"><span><small>From</small><strong>{studyTitle(sourceStudy)}</strong></span><span><small>{relationshipInfo?.directional ? 'Direction' : 'Relationship'}</small><strong>{relationshipInfo?.directional ? 'Source → target' : 'Mutual'}</strong></span><span><small>To</small><strong>{target ? studyTitle(target) : 'Choose a study'}</strong></span></section>
    {!editing && <label className="cse-connection-field"><span>Find Case Study</span><input autoFocus value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search titles, status, or instrument"/>{<div className="cse-connection-candidates" role="listbox" aria-label="Available Case Studies">{candidates.length ? candidates.map(item=><button key={item.id} type="button" role="option" aria-selected={targetId===item.id} className={targetId===item.id?'is-selected':''} onClick={()=>setTargetId(item.id)}><span><strong>{studyTitle(item)}</strong><small>{item.status || 'Draft'}{item.archived?' · Archived':''}</small></span><Check size={16}/></button>) : <p>No Case Studies match this search.</p>}</div>}</label>}
    {editing && <section className="cse-connection-locked"><small>Connected study</small><strong>{studyTitle(target)}</strong><span>{target?.status || 'Draft'}{target?.archived?' · Archived':''}</span></section>}
    <label className="cse-connection-field"><span>Relationship</span><CaseStudyDropdown id="case-study-connection-relationship" label="Connection relationship" value={relationship} options={CASE_STUDY_CONNECTION_RELATIONSHIPS.map(item=>({value:item.id,label:item.label}))} openId={openId} setOpenId={setOpenId} onChange={setRelationship}/></label>
    <label className="cse-connection-field"><span>Why are these studies connected? <b>*</b></span><textarea value={explanation} onChange={event=>setExplanation(event.target.value)} placeholder="Explain the research relationship, evidence, or alternative approach."/></label>
    {error&&<p className="cse-connection-error" role="alert">{error}</p>}
    <footer><button type="button" className="case-button case-button--quiet" disabled={saving} onClick={onClose}>Cancel</button><button className="case-button case-button--primary" disabled={saving}>{saving?'Saving…':editing?'Save connection':'Create connection'}</button></footer>
  </form></div>;
}

function StudyConnectionsPanel({study,workspace,onOpenStudy,onCreate,onEdit,onRemove}) {
  const confirm=useConfirmation();
  const [dialog,setDialog]=useState(null);
  const [actionError,setActionError]=useState('');
  const connections=caseStudyConnectionsForStudy(workspace,study.id).filter(connection=>workspace.studies.some(item=>item.id===connection.source.id)&&workspace.studies.some(item=>item.id===connection.target.id));
  const remove=async connection=>{
    if (!await confirm({title:'Remove connection?',description:'This removes only the relationship. Neither Case Study or its research will be deleted.',confirmLabel:'Remove connection',tone:'danger'})) return;
    try { setActionError(''); await onRemove(connection.id); } catch (error) { setActionError(error?.message || 'Connection could not be removed.'); }
  };
  return <div className="cse-panel-content cse-connections-panel"><button className="case-button case-button--primary" onClick={()=>setDialog({mode:'create'})}><Link2 size={15}/>Add Connection</button>
    {connections.length ? <div className="cse-connection-list">{connections.map(connection=>{
      const outgoing=connection.source.id===study.id;
      const counterpartId=outgoing ? connection.target.id : connection.source.id;
      const counterpart=workspace.studies.find(item=>item.id===counterpartId);
      const directional=isDirectionalCaseStudyRelationship(connection.relationship);
      const relation=connectionLabel(connection.relationship);
      const direction=directional ? outgoing ? `This study ${relation.toLowerCase()} connected study` : `Connected study ${relation.toLowerCase()} this study` : relation;
      return <article key={connection.id}><header><div><strong>{studyTitle(counterpart)}</strong><small>{counterpart?.status || 'Draft'}{counterpart?.archived?' · Archived':''}</small></div><span className={directional?'is-directional':''}>{directional ? `${outgoing?'→':'←'} ${relation}` : relation}</span></header><p>{connection.explanation}</p><footer><button type="button" className="cse-connection-open" onClick={()=>onOpenStudy(counterpartId)}>Open study</button><button type="button" className="cse-connection-edit" onClick={()=>setDialog({mode:'edit',connection})}>Edit</button><button type="button" className="is-danger" onClick={()=>remove(connection)}>Remove</button></footer></article>;
    })}</div> : <div className="cse-empty-panel"><Link2 size={26}/><strong>No connected studies yet</strong><p>Connect related research to build your knowledge network.</p></div>}
    {actionError&&<p className="cse-connection-error" role="alert">{actionError}</p>}
    {dialog&&<ConnectionDialog study={study} studies={workspace.studies} connection={dialog.connection || null} onClose={()=>setDialog(null)} onSave={fields=>dialog.mode==='edit' ? onEdit(dialog.connection.id,fields) : onCreate(fields)}/>} 
  </div>;
}

function StudyEditor({study,workspace,templates=[],profileName,storageNotice='',syncStatus='',trades,markups,saveState,onRetrySave,initialMode='Write',initialReviewStep=0,initialViewerId=null,onNavigationChange=()=>{},onBack,onUpdate,onRemove,onDuplicate,onToggle,onAddEvidence,onSaveDocumentImage,onStoreDocumentImage,imageOwnerUserId,onViewEvidence,onExport,onApplyTemplate,onSaveTemplate,onCreateConnection,onEditConnection,onDeleteConnection,onOpenStudy}) {
  const [mode,setMode] = useState(initialMode);
  const [panel,setPanel] = useState('Evidence');
  const [activeSection,setActiveSection] = useState(0);
  const [showOutline,setShowOutline] = useState(true);
  const [showPanel,setShowPanel] = useState(true);
  const [validationSummary,setValidationSummary] = useState(study.validation?.summary || '');
  const [viewerId,setViewerId] = useState(initialViewerId);
  useNavStep('case-viewer', !!viewerId, () => setViewerId(null));
  useStepMotion(viewerId ? 1 : 0);
  const [selectedEvidenceId,setSelectedEvidenceId] = useState(null);
  const [templatePickerOpen,setTemplatePickerOpen] = useState(false);
  const [panelWidth,setPanelWidth] = useState(readCaseStudyPanelWidth);
  const evidenceShelfRef = useRef(null);
  const panelRef = useRef(null);
  const sections = study.sections || [];
  const currentSection = sections[activeSection] || 'Research question';
  const linkedEvidence = (study.evidenceIds || []).map((id) => workspace.evidence.find((item) => item.id === id)).filter(Boolean);
  const activeEvidence = linkedEvidence.find((item) => item.id === resolveActiveEvidenceId(linkedEvidence, selectedEvidenceId));
  const reviewCanValidate = reviewReadiness(study.review).ready;

  useEffect(() => {
    setActiveSection(0);
    setMode(initialMode);
    setValidationSummary(study.validation?.summary || '');
  }, [study.id,initialMode]);
  useEffect(()=>onNavigationChange({mode,reviewStep:initialReviewStep}),[mode,initialReviewStep,onNavigationChange]);
  useEffect(() => { setSelectedEvidenceId((current) => resolveActiveEvidenceId(linkedEvidence, current)); }, [study.id, study.evidenceIds, workspace.evidence]);
  if (viewerId) return <ChartViewerBoundary onBack={()=>setViewerId(null)}><ChartViewer study={study} evidence={linkedEvidence} allEvidence={workspace.evidence} studies={workspace.studies} activeId={viewerId} accountId="profile" imageOwnerUserId={imageOwnerUserId} saveState={saveState} onRetrySave={onRetrySave} onBack={()=>setViewerId(null)} onUpdate={onUpdate}/></ChartViewerBoundary>;

  const currentDocument = study.sectionDocuments?.[currentSection] || (activeSection === 0 && study.richDocument) || migrateSectionRichDocument(study, currentSection, activeSection);
  const updateDocument = (document) => onUpdate((latestStudy) => patchSectionRichDocument(latestStudy, currentSection, activeSection, document));
  const addSection = () => {
    const section = `New section ${sections.length + 1}`;
    onUpdate({ sections: [...sections, section] });
    setActiveSection(sections.length);
  };
  const relatedStudies = (study.relatedStudyIds || []).map((id) => workspace.studies.find((item) => item.id === id)).filter(Boolean);
  const selectEvidence = (id) => { setSelectedEvidenceId(id); if (mode === 'Analyze') setViewerId(id); };
  const switchMode = (nextMode) => { setMode(nextMode); if (nextMode === 'Analyze' && activeEvidence) setViewerId(activeEvidence.id); };
  const openViewer = (id = activeEvidence?.id) => { if (id) setViewerId(id); };
  const panelMaximumWidth = () => {
    const layout=panelRef.current?.closest('.cse-layout');
    const layoutWidth=layout?.getBoundingClientRect().width || window.innerWidth;
    const outlineWidth=layout?.querySelector('.cse-outline')?.getBoundingClientRect().width || 0;
    const gap=layout ? Number.parseFloat(window.getComputedStyle(layout).columnGap) || 0 : 14;
    // Leave the center workspace at least 280px wide without guessing which
    // responsive outline width is currently active.
    return Math.max(CASE_STUDY_PANEL_MIN_WIDTH,Math.min(CASE_STUDY_PANEL_MAX_WIDTH,layoutWidth-outlineWidth-(gap*2)-280));
  };
  const setSafePanelWidth = (value,{persist=false}={}) => {
    const width=Math.min(clampCaseStudyPanelWidth(value),panelMaximumWidth());
    setPanelWidth(width);
    if (persist) writeCaseStudyPanelWidth(width);
    return width;
  };
  const beginPanelResize = event => {
    if (typeof window==='undefined' || window.matchMedia('(max-width: 940px)').matches) return;
    event.preventDefault();
    const startX=event.clientX, startWidth=panelWidth;
    document.body.classList.add('cse-panel-resizing');
    const move=moveEvent=>setSafePanelWidth(startWidth+(startX-moveEvent.clientX));
    const finish=()=>{
      document.body.classList.remove('cse-panel-resizing');
      document.removeEventListener('pointermove',move);
      document.removeEventListener('pointerup',finish);
      setPanelWidth(current=>{const width=Math.min(clampCaseStudyPanelWidth(current),panelMaximumWidth());writeCaseStudyPanelWidth(width);return width;});
    };
    document.addEventListener('pointermove',move);
    document.addEventListener('pointerup',finish,{once:true});
  };
  const resizePanelWithKeyboard = event => {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const next=event.key==='Home' ? CASE_STUDY_PANEL_MIN_WIDTH : event.key==='End' ? CASE_STUDY_PANEL_MAX_WIDTH : panelWidth+(event.key==='ArrowLeft' ? -16 : 16);
    setSafePanelWidth(next,{persist:true});
  };
  const documentEvidence=Object.fromEntries(workspace.evidence.filter(item=>item.documentImageRef).map(item=>[item.documentImageRef,item]));
  const writing = <div className="cse-writing"><RichDocumentEditor advanced={caseStudyV8Preview(isLocalJournal())} key={`${study.id}:${currentSection}:${Object.keys(documentEvidence).join('|')}:${imageOwnerUserId||''}`} document={currentDocument} onChange={updateDocument} saveState={saveState} sectionName={currentSection} documentEvidence={documentEvidence} onSaveImage={onSaveDocumentImage} onStoreImage={onStoreDocumentImage} imageOwnerUserId={imageOwnerUserId} onViewEvidence={onViewEvidence}/></div>;
  const editorHeader = <header className="cse-header">
    <button className="cse-crumb" onClick={onBack}><ArrowLeft size={16}/>Library</button><span className="cse-crumb-separator">/</span><select className="cse-notebook" value={study.notebookId} onChange={(e) => onUpdate({ notebookId: e.target.value })}>{workspace.notebooks.map((notebook) => <option key={notebook.id} value={notebook.id}>{notebook.name}</option>)}</select><input className="cse-title" value={study.title} onChange={(e) => onUpdate({ title: e.target.value })} aria-label="Study title"/><select className="cse-status" value={study.status || 'Draft'} onChange={(e) => onUpdate({ status: e.target.value })}>{STATUSES.map((status) => <option key={status} disabled={status==='Validated'&&study.status!=='Validated'&&!reviewCanValidate}>{status}</option>)}</select><div className="cse-mode-switch" aria-label="Editor mode">{['Write','Split','Analyze','Review'].map((item) => <button key={item} className={mode === item ? 'is-active' : ''} onClick={() => switchMode(item)}>{item}</button>)}</div><span className="cse-save"><Check size={14}/>{saveState}</span>{mode!=='Review'&&<><button className={showOutline ? 'cse-tool is-active' : 'cse-tool'} onClick={() => setShowOutline((value) => !value)}>Outline</button><button className={showPanel ? 'cse-tool is-active' : 'cse-tool'} onClick={() => setShowPanel((value) => !value)}>Panel</button></>}<div className="cse-overflow"><button className="case-icon-button" title="Duplicate study" onClick={onDuplicate}><Copy size={16}/></button><button className="case-icon-button" title="Export study" onClick={onExport}><Download size={16}/></button><button className="case-icon-button case-icon-button--danger" title="Delete study" onClick={onRemove}><Trash2 size={16}/></button></div>
  </header>;
  if (mode !== 'Review' && typeof window !== 'undefined' && window.matchMedia(CS2_DESKTOP).matches) return <>
    <Cs2StudyWorkspace study={study} workspace={workspace} templates={templates} trades={trades} markups={markups} saveState={saveState} onRetrySave={onRetrySave} storageNotice={storageNotice} syncStatus={syncStatus} profileName={profileName} onBack={onBack} onUpdate={onUpdate} onRemove={onRemove} onDuplicate={onDuplicate} onToggle={onToggle} onAddEvidence={onAddEvidence} onSaveDocumentImage={onSaveDocumentImage} onStoreDocumentImage={onStoreDocumentImage} imageOwnerUserId={imageOwnerUserId} onViewEvidence={onViewEvidence} onExport={onExport} onSaveTemplate={onSaveTemplate} onCreateConnection={onCreateConnection} onEditConnection={onEditConnection} onDeleteConnection={onDeleteConnection} onOpenStudy={onOpenStudy} onOpenViewer={(id) => setViewerId(id)} onOpenTemplates={() => setTemplatePickerOpen(true)} onOpenReview={() => setMode('Review')}/>
    {templatePickerOpen && <Cs2AddTemplateDialog study={study} templates={templates} onClose={() => setTemplatePickerOpen(false)} onApply={(template) => { onApplyTemplate?.(template); setTemplatePickerOpen(false); }}/>}
  </>;
  if (mode === 'Review') return <main className="case-study-editor case-study-editor--review">{editorHeader}<ReviewWorkspace study={study} linkedEvidence={linkedEvidence} onOpenViewer={openViewer} onUpdate={onUpdate} saveState={saveState} initialStep={initialReviewStep} onStepChange={reviewStep=>onNavigationChange({mode:'Review',reviewStep})}/></main>;
  const evidenceShelf = <section ref={evidenceShelfRef} className="cse-evidence-shelf" aria-label="Chart evidence"><header><div><p className="case-eyebrow">Chart evidence</p><h3>Linked chart evidence</h3></div><span>{linkedEvidence.length} attached</span></header>{linkedEvidence.length ? <div className="cse-evidence-cards">{linkedEvidence.map((item) => <article className={item.id === activeEvidence?.id ? 'is-selected' : ''} key={item.id}><button type="button" className="cse-evidence-preview" onClick={() => selectEvidence(item.id)} aria-label={`Select ${item.title}`}><EvidenceImage item={item} alt={item.title}/></button><div><strong>{item.title}</strong><p>{study.evidencePlacements?.[item.id]?.caption || 'No placement caption yet.'}</p><div><button type="button" onClick={() => selectEvidence(item.id)}>{item.id === activeEvidence?.id ? 'Selected' : 'Use this evidence'}</button><button type="button" className="cse-open-viewer" onClick={() => openViewer(item.id)}>Open viewer</button></div></div></article>)}</div> : <div className="cse-empty-panel"><ImageIcon size={26}/><strong>No chart evidence attached</strong><p>Attach shared evidence from the Evidence panel to use Write, Split, or Analyze.</p></div>}</section>;

  return <main className="case-study-editor">
    {editorHeader}
    <div className={`cse-layout${mode === 'Write' ? ' cse-layout--writing' : ''}${!showOutline ? ' cse-layout--no-outline' : ''}${!showPanel ? ' cse-layout--no-panel' : ''}`} style={{'--cse-panel-width':`${panelWidth}px`}}>
      {showOutline && <aside className="cse-outline">
        <div className="cse-outline-head"><div><p className="case-eyebrow">Study outline</p><strong>{study.status || 'Draft'}</strong></div><button type="button" className={`cse-favorite${study.favorite?' is-favorite':''}`} aria-label={study.favorite?'Remove from favorites':'Add to favorites'} aria-pressed={!!study.favorite} onClick={()=>onUpdate({favorite:!study.favorite})}><Star size={16} fill={study.favorite?'currentColor':'none'}/></button></div>
        <ol>{sections.map((section,index) => <li key={`${section}-${index}`}><button className={activeSection === index ? 'is-active' : ''} onClick={() => setActiveSection(index)}><span>{String(index + 1).padStart(2, '0')}</span>{section}</button></li>)}{outlineHasVirtualEvidence(sections) && <li><button onClick={() => evidenceShelfRef.current?.scrollIntoView({block:'start',behavior:'smooth'})}><span>↳</span>Chart evidence</button></li>}</ol>
        <div className="cse-outline-actions"><button className="cse-apply-template" onClick={()=>setTemplatePickerOpen(true)}><LayoutTemplate size={15}/>Apply template</button><button className="cse-add-section" onClick={addSection}><Plus size={15}/>Add section</button></div>
      </aside>}
      <section className={mode === 'Write' ? 'cse-document-workspace cse-workspace--write' : `cse-workspace cse-workspace--${mode.toLowerCase()}`}>
        <div className="cse-workspace-head"><div><p className="case-eyebrow">{mode === 'Analyze' ? 'Chart evidence' : currentSection}</p><h2>{mode === 'Analyze' ? 'Map the trade context' : currentSection}</h2></div><span>Revision {study.revisionCount || 1} · Updated {dateLabel(study.updatedAt)}</span></div>
        {mode === 'Write' && <>{writing}{evidenceShelf}</>}
        {mode === 'Split' && <div className="cse-split-workspace"><section className="cse-split-evidence">{activeEvidence ? <><header><p className="case-eyebrow">Selected evidence</p><strong>{activeEvidence.title}</strong></header><button type="button" className="cse-split-preview" onClick={() => openViewer(activeEvidence.id)}><EvidenceImage item={activeEvidence} alt={activeEvidence.title}/></button><p>{study.evidencePlacements?.[activeEvidence.id]?.caption || 'No placement caption yet.'}</p><button type="button" className="cse-open-viewer" onClick={() => openViewer(activeEvidence.id)}>Open viewer</button></> : <div className="cse-empty-panel"><ImageIcon size={26}/><strong>No chart evidence attached</strong><p>Attach and select evidence from the Evidence panel to use Split mode.</p></div>}</section>{writing}</div>}
        {mode === 'Analyze' && <div className="cse-analyze-empty">{activeEvidence ? <><ImageIcon size={28}/><strong>{activeEvidence.title}</strong><p>Analyze opens the full Freeform Drawing Board for this evidence placement.</p><button className="case-button case-button--primary" onClick={() => openViewer(activeEvidence.id)}>Open viewer</button></> : <><ImageIcon size={28}/><strong>No chart evidence attached</strong><p>Attach and select evidence from the Evidence panel before analyzing it.</p></>}</div>}
      </section>
      {showPanel && <aside ref={panelRef} className="cse-panel">
        <div className="cse-panel-resize-handle" role="separator" aria-label="Resize Case Study panel" aria-orientation="vertical" aria-valuemin={320} aria-valuemax={480} aria-valuenow={panelWidth} tabIndex={0} onPointerDown={beginPanelResize} onKeyDown={resizePanelWithKeyboard}/>
        <div className="cse-panel-tabs-viewport"><div className="cse-panel-tabs">{['Evidence','Trades','Links','Connections','Actions'].map((item) => <button key={item} className={panel === item ? 'is-active' : ''} onClick={() => setPanel(item)}>{item}</button>)}</div></div>
        {panel === 'Evidence' && <div className="cse-panel-content"><button className="case-button case-button--primary" onClick={onAddEvidence}><Plus size={15}/>Add shared evidence</button><details className="cse-evidence-linker"><summary>Link from Evidence Library</summary><div className="cse-picker-list">{workspace.evidence.map((item)=><label key={item.id}><input type="checkbox" checked={(study.evidenceIds||[]).includes(item.id)} onChange={()=>onToggle('evidenceIds',item.id)}/><span><strong>{item.title}</strong><small>{item.kind||'Reference'} · {item.source || 'Shared source'}</small></span></label>)}</div></details>{linkedEvidence.length ? <div className="cse-evidence-list">{linkedEvidence.map((item) => <article className={`cse-evidence-placement ${item.id === activeEvidence?.id ? 'is-selected' : ''}`} key={item.id}><button type="button" className="cse-evidence-thumb" onClick={() => selectEvidence(item.id)} aria-label={`Select ${item.title}`}><EvidenceImage item={item} alt=""/></button><div className="cse-evidence-summary"><strong>{item.title}</strong><small>{study.evidencePlacements?.[item.id]?.caption || item.notes || item.source || 'Shared evidence'}</small><small>{workspace.studies.filter((entry) => entry.evidenceIds?.includes(item.id)).length} studies use this evidence</small><div className="cse-evidence-actions">{item.id !== activeEvidence?.id && <button type="button" className="cse-evidence-choice" onClick={() => selectEvidence(item.id)}>Use for Split / Analyze</button>}<button type="button" className="cse-open-viewer" onClick={() => openViewer(item.id)}>Open viewer</button><details><summary>Study-specific details</summary><label>Placement caption<input value={study.evidencePlacements?.[item.id]?.caption||''} onChange={e=>onUpdate({evidencePlacements:{...(study.evidencePlacements||{}),[item.id]:{...(study.evidencePlacements?.[item.id]||{}),caption:e.target.value}}})} placeholder="Placement caption"/></label><label>Study-specific observation<textarea value={study.evidencePlacements?.[item.id]?.observation||''} onChange={e=>onUpdate({evidencePlacements:{...(study.evidencePlacements||{}),[item.id]:{...(study.evidencePlacements?.[item.id]||{}),observation:e.target.value}}})} placeholder="Study-specific observation"/></label></details></div></div><button onClick={() => onToggle('evidenceIds', item.id)} title="Unlink evidence"><X size={14}/></button></article>)}</div> : <div className="cse-empty-panel"><ImageIcon size={26}/><strong>No evidence attached</strong><p>Attach a shared source and add notes that belong only to this study.</p></div>}</div>}
        {panel === 'Trades' && <div className="cse-panel-content cse-picker-list">{trades.slice(0,10).map((trade) => <label key={trade.id}><input type="checkbox" checked={(study.tradeIds || []).includes(trade.id)} onChange={() => onToggle('tradeIds',trade.id)}/><span><strong>{trade.asset || trade.instrument || 'Trade'}</strong><small>{trade.date || 'Undated'} · {trade.direction || 'Trade'}</small></span></label>)}</div>}
        {panel === 'Links' && <div className="cse-panel-content"><div className="cse-picker-list">{markups.slice(0,10).map((markup) => <label key={markup.id}><input type="checkbox" checked={(study.markupIds || []).includes(markup.id)} onChange={() => onToggle('markupIds',markup.id)}/><span><strong>{markup.instrument || markup.market || 'Trade plan'}</strong><small>{markup.date || 'Undated'}</small></span></label>)}</div><h3>Related studies</h3><div className="cse-picker-list">{workspace.studies.filter(item=>item.id!==study.id&&!item.archived).map(item=><label key={item.id}><input type="checkbox" checked={(study.relatedStudyIds||[]).includes(item.id)} onChange={()=>onToggle('relatedStudyIds',item.id)}/><span><strong>{studyTitle(item)}</strong><small>{item.status||'Draft'}</small></span></label>)}</div></div>}
        {panel === 'Connections' && <StudyConnectionsPanel study={study} workspace={workspace} onOpenStudy={onOpenStudy} onCreate={onCreateConnection} onEdit={onEditConnection} onRemove={onDeleteConnection}/>} 
        {panel === 'Actions' && <div className="cse-panel-content cse-actions-panel"><button onClick={() => onUpdate({ pinned: !study.pinned })}><Pin size={16}/>{study.pinned ? 'Unpin study' : 'Pin to library'}</button><button className={study.favorite?'is-favorite':''} aria-pressed={!!study.favorite} onClick={() => onUpdate({ favorite: !study.favorite })}><Star size={16} fill={study.favorite?'currentColor':'none'}/>{study.favorite ? 'Remove favorite' : 'Mark as favorite'}</button><button onClick={()=>setTemplatePickerOpen(true)}><LayoutTemplate size={16}/>Apply template</button><label className="cse-validation"><strong>Validation summary <small>optional</small></strong><textarea value={validationSummary} onChange={e=>setValidationSummary(e.target.value)} placeholder="What evidence supports this conclusion?"/></label><button onClick={() => onUpdate({status:'Validated',validation:{summary:validationSummary,validatedAt:now()}})}><Check size={16}/>Mark validated</button><button onClick={onDuplicate}><Copy size={16}/>Duplicate study</button><button onClick={onExport}><Download size={16}/>Export study</button><button className="is-danger" onClick={onRemove}><Trash2 size={16}/>Delete study</button></div>}
        <p className="cse-account-scope">{storageNotice || syncStatus || `Saved to ${profileName}'s profile library.`}</p>
      </aside>}
    </div>{templatePickerOpen&&(typeof window!=='undefined'&&window.matchMedia(CS2_DESKTOP).matches ? <Cs2AddTemplateDialog study={study} templates={templates} onClose={()=>setTemplatePickerOpen(false)} onApply={template=>{onApplyTemplate?.(template);setTemplatePickerOpen(false);}}/> : <ApplyTemplateDialog study={study} templates={templates} onClose={()=>setTemplatePickerOpen(false)} onApply={template=>{onApplyTemplate?.(template);setTemplatePickerOpen(false);}}/>)}
  </main>;
}
