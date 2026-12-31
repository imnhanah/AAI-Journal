import PhoneSkeleton from './PhoneSkeleton.jsx';
import PhoneHeaderSlot from './PhoneHeaderSlot.jsx';
import {useNavStep} from './useBackNavigation.js';
import {caseStudySharedImageIntegration, isCaseStudySharedImageReference} from './caseStudySharedImageIntegration.js';
import {resolveJournalMembership} from './membership.js';
import {isDocumentImageReference,readCaseStudyDocumentImage} from './caseStudyDocumentImages.js';
import RichDocumentEditor from './RichDocumentEditor.jsx';
import {caseStudyV8Preview} from './caseStudyRichFormat.js';
import {isLocalJournal} from './localJournalDb.js';
import {useMobileCaseStudyDraftController} from './mobileCaseStudyDraftHook.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Archive, BookOpen, Check, ChevronLeft, ChevronRight, Download, Edit3, FileText,
  Image as ImageIcon, Link2, List as ListIcon, MoreHorizontal,
  Network, Pin, Plus, Search, ShieldCheck, Star, X,
} from 'lucide-react';
import { normaliseCaseStudyWorkspace } from './caseStudyWorkspace.js';
import { BUILT_IN_CASE_STUDY_TEMPLATES, templateSectionNames } from './caseStudyTemplates.js';
import { CASE_STUDY_CONNECTION_RELATIONSHIPS } from './caseStudyConnections.js';
import CaseStudyBacktest from './CaseStudyBacktest.jsx';
import { migrateSectionRichDocument, patchSectionRichDocument, richDocumentText } from './studyRichDocument.js';
import { reportCaseStudyImageDecodeFailure, useEvidenceImageUrl } from './caseStudyEvidenceImages.js';
import { evidenceImageReference } from './caseStudyCover.js';
import { caseStudyBackup } from './caseStudyWorkspace.js';
import { CaseStudyReconciliationDialog } from './CaseStudyLibrary.jsx';
import './mobileCaseStudies.css';

const RICH_DOCUMENT_VERSION = 1;
const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const dateLabel = value => value
  ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value))
  : '';
const studyTitle = study => study.title?.trim() || 'Untitled study';
const sectionText = (study, name, idx) => richDocumentText(migrateSectionRichDocument(study, name, idx));
const hasSectionContent = (study, name, idx) => sectionText(study, name, idx).length > 10;
const doneSections = study =>
  (Array.isArray(study.sections) ? study.sections : []).filter((name, idx) => hasSectionContent(study, name, idx)).length;
const totalSections = study => (Array.isArray(study.sections) ? study.sections : []).length;
const connectionLabel = id => CASE_STUDY_CONNECTION_RELATIONSHIPS.find(r => r.id === id)?.label || 'Related to';
const connectionRelClass = id => {
  if (id === 'supports' || id === 'builds-on') return 'supports';
  if (id === 'contradicts') return 'contradicts';
  if (id === 'alternative-approach') return 'alternative-approach';
  return 'related-to';
};
const textToDoc = text => {
  const lines = String(text || '').replace(/\r\n?/g, '\n').split(/\n{2,}/)
    .map(block => block.trim()).filter(Boolean);
  return {
    version: RICH_DOCUMENT_VERSION,
    content: {
      type: 'doc',
      content: lines.length
        ? lines.map(line => ({ type: 'paragraph', content: [{ type: 'text', text: line }] }))
        : [{ type: 'paragraph' }],
    },
  };
};

function EvidenceThumb({ evidence, sessionOwner, className = '' }) {
  // Shared assets resolve from this browser first, with a verified cloud copy
  // as the authenticated cross-device fallback.
  const ref = evidenceImageReference(evidence);
  const { url,observeRef } = useEvidenceImageUrl(ref, { userId: sessionOwner, cloudRef: evidence?.cloudRef || '',localOnly:evidence?.localOnly===true,defer:true });
  if (!url) return <div ref={observeRef} className={`mcs-nocov ${className}`}><ImageIcon size={20} /></div>;
  return <img ref={observeRef} src={url} alt="" className={className} onError={reportCaseStudyImageDecodeFailure} />;
}

function StudyCover({ study, workspace, sessionOwner, className = '' }) {
  const evidenceId = study?.evidenceIds?.[0];
  const evidence = evidenceId ? workspace.evidence.find(e => e.id === evidenceId) : null;
  return <EvidenceThumb evidence={evidence} sessionOwner={sessionOwner} className={className} />;
}

function StatusBadge({ status }) {
  const cls = (status || '').toLowerCase().replace(/\s+/g, '-');
  return <span className={`mcs-st ${cls}`}>{status === 'Validated' && <Check size={10} strokeWidth={3} />}{status || 'Draft'}</span>;
}

export default function MobileCaseStudies({
  profileWorkspace, onSaveWorkspace, profileName, draftContext, profileRevision, onSavePatch,
  trades = [], markups = [], libraryState, onRetryLoad,
  sessionOwner, gateMembership, allowCloudImages=false, syncConflict = null, onReconcileConflict = null,
}) {
  const studyDraft=useMobileCaseStudyDraftController({context:draftContext,confirmedWorkspace:profileWorkspace,confirmedRevision:profileRevision,submitPatch:onSavePatch,textToDoc});
  const workspace=studyDraft.workspace;
  const workspaceRef=useRef(workspace);
  workspaceRef.current=workspace;
  const imageOwner=useRef(sessionOwner);
  imageOwner.current=sessionOwner;
  const [imageError,setImageError]=useState('');
  const currentImageMembership=async()=>{
    const value=await resolveJournalMembership({authenticated:!!sessionOwner});
    if(imageOwner.current!==sessionOwner)throw new Error('The signed-in account changed.');
    return allowCloudImages ? (gateMembership ? gateMembership(value) : value) : null;
  };
  const onStoreDocumentImage=async(file,studyId)=>{
    const membership=await currentImageMembership();
    const saved=await caseStudySharedImageIntegration.saveDocumentImage({userId:sessionOwner,membership,file,sourceRecordId:studyId});
    return {src:saved.reference,localOnly:saved.localOnly};
  };
  const onSaveDocumentImage=async(fields,studyId)=>{
    if(!isDocumentImageReference(fields.imageRef)&&!isCaseStudySharedImageReference(fields.imageRef))throw new Error('This image cannot be added safely.');
    let reference=fields.imageRef;
    if(isDocumentImageReference(reference)){
      const blob=await readCaseStudyDocumentImage(reference);
      if(!blob)throw new Error('The image is unavailable on this device. Existing notes are preserved.');
      reference=(await onStoreDocumentImage(new File([blob],'Research image',{type:blob.type}),studyId)).src;
    }
    studyDraft.attachEvidence(studyId,{id:uid(),title:fields.title,source:fields.source,tags:fields.tags,
      documentImageRef:fields.imageRef,url:reference,kind:'Chart',createdAt:new Date().toISOString()});
    await studyDraft.flushLocal();
    if(!await studyDraft.flushCloud())throw new Error('Evidence is retained on this device and needs retry. Keep this dialog open.');
  };
  useEffect(()=>{
    if(!sessionOwner||!allowCloudImages)return undefined;
    let cancelled=false;
    const sync=async()=>{
      try{
        const membership=await currentImageMembership();
        const result=await caseStudySharedImageIntegration.synchronizeWorkspace({
          userId:sessionOwner,membership,getMembership:currentImageMembership,workspace:workspaceRef.current,
        });
        if(!cancelled&&imageOwner.current===sessionOwner)studyDraft.applyImageReferences(result.workspace.evidence,result.verifiedAssets);
      }catch(error){if(!cancelled)setImageError(error.message);}
    };
    void sync();
    return()=>{cancelled=true;};
  },[sessionOwner,profileRevision,allowCloudImages]);


  const [view, setView] = useState('lib');
  const [openStudyId, setOpenStudyId] = useState(null);
  const [tab, setTab] = useState('studies');
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('recent');
  const [evQuery, setEvQuery] = useState('');
  const [selEvId, setSelEvId] = useState(null);
  const [selTemplId, setSelTemplId] = useState(null);
  const [mapFilter, setMapFilter] = useState('All');
  const [selNodeId, setSelNodeId] = useState(null);
  const [reconcileOpen, setReconcileOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [moreFilters, setMoreFilters] = useState(false);
  // A study opens for reading; Edit turns on the writing tools.
  const [editing, setEditing] = useState(false);
  const docTopRef = useRef(null);

  // study editor
  const [editSecIdx, setEditSecIdx] = useState(0);
  const [sheet, setSheet] = useState(null);
  const [newTemplId, setNewTemplId] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [localSecs, setLocalSecs] = useState({});
  const saveTimerRef = useRef(null);

  const activeSections = useMemo(() =>
    view === 'study' && openStudyId
      ? workspace.studies.find(s => s.id === openStudyId)?.sections || []
      : [],
    [view, openStudyId, workspace.studies]);

  const openStudy = useCallback((id) => {
    setOpenStudyId(id);
    setEditSecIdx(0);
    setLocalSecs({});
    setSheet(null);
    setSelEvId(null);
    setEditing(false);
    setView('study');
    window.scrollTo(0, 0);
  }, []);

  const closeStudy = useCallback(() => {
    setView('lib');
    setOpenStudyId(null);
    setLocalSecs({});
    setSheet(null);
    setSelEvId(null);
    setEditing(false);
  }, []);

  // The header back button (and the phone's own back) closes the open study first.
  useNavStep('case-study', view === 'study' && !!openStudyId, closeStudy);

  // Counts for filter chips
  const counts = useMemo(() => {
    const active = workspace.studies.filter(s => !s.archived);
    return {
      all: active.length,
      Draft: active.filter(s => !s.status || s.status === 'Draft').length,
      Researching: active.filter(s => s.status === 'Researching' || s.status === 'Needs validation').length,
      Validated: active.filter(s => s.status === 'Validated').length,
      fav: active.filter(s => s.favorite).length,
      pin: active.filter(s => s.pinned).length,
      arch: workspace.studies.filter(s => s.archived).length,
    };
  }, [workspace.studies]);

  // Filtered + sorted studies
  const filteredStudies = useMemo(() => {
    let list = workspace.studies.filter(s => filter === 'arch' ? s.archived : !s.archived);
    if (filter === 'fav') list = list.filter(s => s.favorite);
    else if (filter === 'pin') list = list.filter(s => s.pinned);
    else if (filter === 'Draft') list = list.filter(s => !s.status || s.status === 'Draft');
    else if (filter === 'Validated') list = list.filter(s => s.status === 'Validated');
    if (query) {
      const q = query.toLowerCase();
      list = list.filter(s =>
        studyTitle(s).toLowerCase().includes(q) ||
        (s.instrument || '').toLowerCase().includes(q)
      );
    }
    if (sort === 'az') list = [...list].sort((a, b) => studyTitle(a).localeCompare(studyTitle(b)));
    else list = [...list].sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
    return list;
  }, [workspace.studies, filter, query, sort]);

  const continueStudy = filteredStudies.find(s => !s.status || s.status === 'Draft' || s.status === 'Researching');

  // Connections for map
  const connectionsForStudy = useCallback(studyId =>
    (workspace.connections || []).filter(c =>
      c.source?.id === studyId || c.target?.id === studyId
    ), [workspace.connections]);

  const filteredConnections = useMemo(() => {
    if (mapFilter === 'All') return workspace.connections || [];
    return (workspace.connections || []).filter(c => connectionLabel(c.relationship) === mapFilter);
  }, [workspace.connections, mapFilter]);

  const studyById = id => workspace.studies.find(s => s.id === id);

  // Save workspace helpers
  const saveStudyPatch=useCallback((studyId,patch)=>studyDraft.patchStudy(studyId,patch),[studyDraft.patchStudy]);

  const toggleFav = useCallback((e, studyId) => {
    e.stopPropagation();
    const study = workspace.studies.find(s => s.id === studyId);
    if (!study) return;
    saveStudyPatch(studyId, { favorite: !study.favorite });
  }, [workspace.studies, saveStudyPatch]);

  // Section text editing with auto-save
  const getSectionText = useCallback((study, name, idx) => {
    return studyDraft.sectionText(study.id,{name,index:idx});
  }, [studyDraft.sectionText,workspace]);

  const handleSectionChange = useCallback((name, idx, document) => {
    setLocalSecs(prev => ({ ...prev, [name]: richDocumentText(document) }));
    studyDraft.editSection(openStudyId,{name,index:idx,document});
  }, [openStudyId,studyDraft.editSection]);

  useEffect(()=>()=>studyDraft.detachView(),[studyDraft.detachView]);

  const scrollToSection = useCallback((idx) => {
    setEditSecIdx(idx);
    setSheet(null);
    // Start each section at its top, just under the app header.
    requestAnimationFrame(() => {
      const top = docTopRef.current?.getBoundingClientRect().top;
      if (typeof top === 'number' && top < 0) window.scrollBy({ top: top - 72, behavior: 'smooth' });
    });
  }, []);

  const handleBackup = useCallback(() => {
    try {
      const data = JSON.stringify(caseStudyBackup(workspace), null, 2);
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'case-study-library.json'; a.click();
      URL.revokeObjectURL(url);
    } catch {}
  }, [workspace]);

  const exportStudy = useCallback(study => {
    try {
      const evidence = workspace.evidence.filter(e => (study.evidenceIds || []).includes(e.id));
      const data = JSON.stringify({ exportedAt: new Date().toISOString(), study, evidence }, null, 2);
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const name = studyTitle(study).replace(/[^\w\- ]+/g, '').trim().slice(0, 60) || 'case-study';
      a.href = url; a.download = `${name}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {}
  }, [workspace.evidence]);

  const createNewStudy = useCallback((templateId) => {
    const allTemplates = [...BUILT_IN_CASE_STUDY_TEMPLATES, ...(workspace.personalTemplates || [])];
    const template = allTemplates.find(t => t.id === templateId) || allTemplates[0] || { id: 'blank', sections: ['Overview'] };
    const sections = templateSectionNames(template);
    const id = uid();
    const now = new Date().toISOString();
    const newStudy = {
      id, title: 'Untitled study',
      notebookId: workspace.notebooks?.[0]?.id || 'notes',
      templateId: template.id,
      instrument: '', sections,
      body: '', sectionNotes: {}, richDocument: undefined, sectionDocuments: {},
      status: 'Draft',
      evidenceIds: [], tradeIds: [], markupIds: [], relatedStudyIds: [],
      favorite: false, pinned: false, archived: false,
      createdAt: now, updatedAt: now, revisionCount: 1,
    };
    const updated = [newStudy, ...workspace.studies];
    onSaveWorkspace?.({ ...profileWorkspace, ...workspace, studies: updated });
    setTimeout(() => openStudy(id), 50);
  }, [workspace, profileWorkspace, onSaveWorkspace, openStudy]);

  // =========== Library view ===========
  const renderLibrary = () => {
    const allTemplates = [...BUILT_IN_CASE_STUDY_TEMPLATES, ...(workspace.personalTemplates || [])];
    const selTempl = allTemplates.find(t => t.id === selTemplId) || allTemplates[0];
    const relLabels = ['All', ...CASE_STUDY_CONNECTION_RELATIONSHIPS.map(r => r.label)];
    const evCount = workspace.evidence.filter(e => !e.archived).length;

    const isEv = tab === 'evidence';
    const closeSearch = () => { setSearching(false); setQuery(''); setEvQuery(''); };
    return (
      <div className="mcs-wrap">
        <PhoneHeaderSlot><div className="mcs-head">
          <button type="button" aria-label="Search case studies" aria-expanded={searching}
            onClick={() => (searching ? closeSearch() : setSearching(true))}><span><Search size={18} /></span></button>
          <button type="button" className="go" aria-label="New case study" onClick={() => setSheet('new')}><span><Plus size={20} strokeWidth={2.4} /></span></button>
        </div></PhoneHeaderSlot>

        {searching && (
          <label className="mcs-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search" autoFocus aria-label={isEv ? 'Search evidence' : 'Search studies'}
              placeholder={isEv ? 'Search title, tag or source' : 'Search studies'}
              value={isEv ? evQuery : query}
              onChange={e => (isEv ? setEvQuery(e.target.value) : setQuery(e.target.value))}
            />
            <button type="button" onClick={closeSearch}>Cancel</button>
          </label>
        )}

        <div className="mcs-seg" role="group" aria-label="Library sections">
          {[
            ['studies', 'Studies', counts.all],
            ['evidence', 'Evidence', evCount],
            ['map', 'Links', (workspace.connections || []).length],
            ['templates', 'Templates', allTemplates.length],
          ].map(([id, label, count]) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>
              {label}<small>{count}</small>
            </button>
          ))}
        </div>

        {tab === 'studies' && renderStudiesTab()}
        {tab === 'evidence' && renderEvidenceTab()}
        {tab === 'map' && renderMapTab(relLabels)}
        {tab === 'templates' && renderTemplatesTab(selTempl, allTemplates)}
      </div>
    );
  };

  const renderStudiesTab = () => {
    const extra = filter === 'pin' || filter === 'arch';
    const showMore = moreFilters || extra;
    return (
    <>
      <div className="mcs-card">
        <div className="mcs-big"><b>{counts.all}</b><span>{counts.all === 1 ? 'study' : 'studies'}</span></div>
        <div className="mcs-stats">
          <div><small>Validated</small><b className="ok">{counts.Validated}</b></div>
          <div><small>Researching</small><b>{counts.Researching}</b></div>
          <div><small>Draft</small><b className="wn">{counts.Draft}</b></div>
        </div>
        {continueStudy && (
          <button type="button" className="mcs-resume" onClick={() => openStudy(continueStudy.id)}>
            <span className="mcs-ring" aria-hidden="true">
              <svg viewBox="0 0 44 44">
                <circle cx="22" cy="22" r="18" fill="none" stroke="currentColor" strokeOpacity=".2" strokeWidth="4" />
                <circle cx="22" cy="22" r="18" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"
                  strokeDasharray={`${113 * doneSections(continueStudy) / Math.max(1, totalSections(continueStudy))} 113`} />
              </svg>
              <span>{doneSections(continueStudy)}/{totalSections(continueStudy)}</span>
            </span>
            <span className="mcs-resume-t">
              <small>Continue researching</small>
              <b>{studyTitle(continueStudy)}</b>
            </span>
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="mcs-quick" role="group" aria-label="Filter studies">
        {[
          ['all', 'All'],
          ['Draft', 'Drafts'],
          ['Validated', 'Validated'],
          ['fav', '★ Saved'],
        ].map(([k, label]) => (
          <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>{label}</button>
        ))}
      </div>

      <div className="mcs-sortline">
        <button type="button" className="mcs-more" aria-expanded={showMore} onClick={() => setMoreFilters(open => !open)}>
          {filteredStudies.length} shown · More filters
        </button>
        <button type="button" onClick={() => setSort(sort === 'recent' ? 'az' : 'recent')}>
          {sort === 'recent' ? 'Recently updated' : 'A to Z'}
        </button>
      </div>

      {showMore && (
        <div className="mcs-chips" role="group" aria-label="More filters">
          {[
            ['pin', 'Pinned', counts.pin],
            ['arch', 'Archived', counts.arch],
          ].map(([k, label, count]) => (
            <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(filter === k ? 'all' : k)}>
              {label}<b>{count}</b>
            </button>
          ))}
          <button type="button" onClick={handleBackup}><Download size={15} />Backup</button>
        </div>
      )}

      {filteredStudies.length === 0 ? (
        <div className="mcs-empty">
          <BookOpen size={30} strokeWidth={1.6} />
          <b>No studies match</b>
          <span>Try another filter or start a new case study.</span>
          <button type="button" className="mcs-btn pri" onClick={() => setSheet('new')}>
            <Plus size={15} strokeWidth={2.4} />New case study
          </button>
        </div>
      ) : (
        <div className="mcs-list">
          {filteredStudies.map(s => (
            <StudyRow key={s.id} study={s} workspace={workspace} sessionOwner={sessionOwner}
              onOpen={() => openStudy(s.id)} onFav={e => toggleFav(e, s.id)} />
          ))}
        </div>
      )}
    </>
    );
  };

  const renderEvidenceTab = () => {
    const evList = workspace.evidence.filter(e => !e.archived);
    const q = evQuery.toLowerCase();
    const filtered = q ? evList.filter(e => (e.title + (e.tags || []).join(' ')).toLowerCase().includes(q)) : evList;
    if (filtered.length === 0) {
      return <div className="mcs-empty"><ImageIcon size={28} strokeWidth={1.6} /><b>No evidence yet</b><span>Upload charts and annotated screenshots to build your evidence library.</span></div>;
    }
    return (
      <div className="mcs-egrid">
        {filtered.map(ev => (
          <button key={ev.id} type="button" className="mcs-etile" onClick={() => setSelEvId(ev.id)} aria-label={`Open ${ev.title || 'evidence'}`}>
            <span className="mcs-eimg"><EvidenceThumb evidence={ev} sessionOwner={sessionOwner} className="" /></span>
            <span className="mcs-ecap"><b>{ev.title || 'Untitled'}</b>{(ev.tags || []).length > 0 && <small>{ev.tags.slice(0, 2).join(' · ')}</small>}</span>
          </button>
        ))}
      </div>
    );
  };

  const renderEvidenceViewer = () => {
    const ev = workspace.evidence.find(e => e.id === selEvId);
    if (!ev) return null;
    const used = workspace.studies.filter(s => (s.evidenceIds || []).includes(ev.id));
    return (
      <Layer className="mcs-viewer" label={ev.title || 'Evidence'}>
        <div className="mcs-vtop">
          <button type="button" className="mcs-ic" onClick={() => setSelEvId(null)} aria-label="Close evidence"><X size={22} /></button>
        </div>
        <div className="mcs-vimg"><EvidenceThumb evidence={ev} sessionOwner={sessionOwner} className="" /></div>
        <div className="mcs-vcap">
          <b>{ev.title || 'Untitled'}</b>
          {(ev.tags || []).length > 0 && <div className="mcs-tags">{ev.tags.map(t => <span key={t}>{t}</span>)}</div>}
          {ev.notes && <p>{ev.notes}</p>}
          <div className="mcs-flabel">Used in</div>
          {used.map(s => (
            <button key={s.id} type="button" className="mcs-used" onClick={() => { setSelEvId(null); openStudy(s.id); }}>
              <FileText size={15} /><span>{studyTitle(s)}</span><StatusBadge status={s.status || 'Draft'} />
            </button>
          ))}
          {used.length === 0 && <span className="mcs-muted">Not linked yet</span>}
        </div>
      </Layer>
    );
  };

  const renderMapTab = relLabels => {
    const active = workspace.studies.filter(s => !s.archived);
    return (
      <>
        <div className="mcs-chips" role="group" aria-label="Filter links">
          {relLabels.map(r => (
            <button key={r} type="button" aria-pressed={mapFilter === r} onClick={() => setMapFilter(r)}>{r}</button>
          ))}
        </div>
        {active.length === 0 ? (
          <div className="mcs-empty"><Network size={28} strokeWidth={1.6} /><b>No studies yet</b><span>Create case studies to build your links map.</span></div>
        ) : (
          <div className="mcs-list">
            {active.map(s => {
              const conns = connectionsForStudy(s.id);
              const shown = mapFilter === 'All' ? conns : conns.filter(c => connectionLabel(c.relationship) === mapFilter);
              const open = selNodeId === s.id;
              return (
                <div key={s.id} className="mcs-node">
                  <button type="button" className="mcs-item mcs-node-h" aria-expanded={open} onClick={() => setSelNodeId(open ? null : s.id)}>
                    <span className="mcs-t">
                      <b>{studyTitle(s)}</b>
                      <span className="mcs-meta">{conns.length} {conns.length === 1 ? 'link' : 'links'}</span>
                    </span>
                    <ChevronRight size={18} className={open ? 'mcs-chev on' : 'mcs-chev'} aria-hidden="true" />
                  </button>
                  {open && (
                    <div className="mcs-conns">
                      {shown.length === 0 && <div className="mcs-no-conn">No {mapFilter !== 'All' ? mapFilter.toLowerCase() + ' ' : ''}links</div>}
                      {shown.map(c => {
                        const other = studyById(c.source?.id === s.id ? c.target?.id : c.source?.id);
                        if (!other) return null;
                        const isOut = c.source?.id === s.id;
                        return (
                          <button type="button" key={c.id} className="mcs-conn-item" onClick={() => openStudy(other.id)}>
                            <span>
                              <b>{studyTitle(other)}</b>
                              <span className={`mcs-rel ${connectionRelClass(c.relationship)}`}>{isOut ? 'Outgoing' : 'Incoming'} · {connectionLabel(c.relationship)}</span>
                              {c.explanation && <small>{c.explanation}</small>}
                            </span>
                            <ChevronRight size={16} aria-hidden="true" />
                          </button>
                        );
                      })}
                      <button type="button" className="mcs-btn full" onClick={() => openStudy(s.id)}><BookOpen size={15} />Open study</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </>
    );
  };

  const renderTemplatesTab = (selTempl, allTemplates) => (
    <div className="mcs-list">
      {allTemplates.map(t => {
        const open = selTempl?.id === t.id && selTemplId === t.id;
        return (
          <div key={t.id} className="mcs-node">
            <div className="mcs-tpl">
              <button type="button" className="mcs-tpl-main" aria-expanded={open} onClick={() => setSelTemplId(open ? null : t.id)}>
                <span className="mcs-tpl-icon">{(t.name || 'T').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()}</span>
                <span className="mcs-t">
                  <b>{t.name}</b>
                  <span className="mcs-meta">{templateSectionNames(t).length} sections · {t.builtIn !== false ? 'Built-in' : 'Mine'}</span>
                </span>
              </button>
              <button type="button" className="mcs-use" onClick={() => createNewStudy(t.id)}>Use</button>
            </div>
            {open && (
              <div className="mcs-tpl-secs">
                {t.description && <p>{t.description}</p>}
                {templateSectionNames(t).map((name, i) => (
                  <div key={name}>
                    <b>{String(i + 1).padStart(2, '0')}</b>
                    <span><strong>{name}</strong>{t.guidance?.[name] && <small>{t.guidance[name]}</small>}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  // =========== Sheets ===========
  const renderNewSheet = () => {
    const allTemplates = [...BUILT_IN_CASE_STUDY_TEMPLATES, ...(workspace.personalTemplates || [])];
    const chosen = newTemplId || allTemplates[0]?.id || null;
    return (
      <Sheet title="New case study" sub="Pick a starting template" onClose={() => setSheet(null)}>
        {allTemplates.map(t => (
          <button key={t.id} type="button" className="mcs-opt" aria-pressed={chosen === t.id} onClick={() => setNewTemplId(t.id)}>
            <span className="mcs-opt-t"><b>{t.name}</b><small>{templateSectionNames(t).length} sections</small></span>
            <i className="mcs-rad" aria-hidden="true" />
          </button>
        ))}
        <button type="button" className="mcs-btn pri lg full" onClick={() => { setSheet(null); createNewStudy(chosen); }}>
          <Plus size={16} strokeWidth={2.4} />Create study
        </button>
      </Sheet>
    );
  };

  const renderStudySheet = (study, studyEv, studyConns, sections) => {
    if (!sheet || sheet === 'new') return null;
    const close = () => setSheet(null);
    if (sheet === 'evidence') {
      return (
        <Sheet title="Evidence" sub={`${studyEv.length} linked`} onClose={close}>
          {studyEv.length === 0 ? (
            <div className="mcs-empty"><span>No evidence linked yet. Add evidence to this study on your computer.</span></div>
          ) : (
            <div className="mcs-egrid">
              {studyEv.map(ev => (
                <button key={ev.id} type="button" className="mcs-etile" onClick={() => { close(); setSelEvId(ev.id); }} aria-label={`Open ${ev.title || 'evidence'}`}>
                  <span className="mcs-eimg"><EvidenceThumb evidence={ev} sessionOwner={sessionOwner} className="" /></span>
                  <span className="mcs-ecap"><b>{ev.title || 'Untitled'}</b>{(ev.tags || []).length > 0 && <small>{ev.tags.slice(0, 2).join(' · ')}</small>}</span>
                </button>
              ))}
            </div>
          )}
        </Sheet>
      );
    }
    if (sheet === 'connections') {
      return (
        <Sheet title="Links" sub={`${studyConns.length} connected`} onClose={close}>
          {studyConns.length === 0 ? (
            <div className="mcs-empty"><span>No links yet.</span></div>
          ) : studyConns.map(c => {
            const other = studyById(c.source?.id === study.id ? c.target?.id : c.source?.id);
            if (!other) return null;
            return (
              <button type="button" key={c.id} className="mcs-conn-item" onClick={() => { close(); openStudy(other.id); }}>
                <span>
                  <b>{studyTitle(other)}</b>
                  <span className={`mcs-rel ${connectionRelClass(c.relationship)}`}>{connectionLabel(c.relationship)}</span>
                  {c.explanation && <small>{c.explanation}</small>}
                </span>
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            );
          })}
        </Sheet>
      );
    }
    if (sheet === 'validation') {
      return (
        <Sheet title="Validate" sub="Record your assessment" onClose={close}>
          {['Supported', 'Needs more evidence', 'Not supported'].map(opt => (
            <button key={opt} type="button" className="mcs-opt" aria-pressed={study.reviewAssessment === opt}
              onClick={() => saveStudyPatch(study.id, { reviewAssessment: opt })}>
              <span className="mcs-opt-t">
                <b>{opt}</b>
                <small>{opt === 'Supported' ? 'The evidence supports the hypothesis.' : opt === 'Needs more evidence' ? 'Collect more data before deciding.' : 'The hypothesis is not supported.'}</small>
              </span>
              <i className="mcs-rad" aria-hidden="true" />
            </button>
          ))}
          {study.reviewAssessment === 'Supported' && (
            <div className="mcs-val-ok">
              <Check size={22} strokeWidth={2.5} />
              <b>Assessment recorded</b>
              <span>Update status to Validated when ready.</span>
            </div>
          )}
          <div className="mcs-flabel">Status</div>
          <div className="mcs-status" role="group" aria-label="Study status">
            {['Draft', 'Researching', 'Needs validation', 'Validated'].map(st => (
              <button key={st} type="button" aria-pressed={(study.status || 'Draft') === st}
                onClick={() => saveStudyPatch(study.id, { status: st })}>{st}</button>
            ))}
          </div>
        </Sheet>
      );
    }
    if (sheet === 'menu') {
      return (
        <Sheet title="Study" sub={studyTitle(study)} onClose={close}>
          <div className="mcs-menu">
            <button type="button" onClick={() => { saveStudyPatch(study.id, { favorite: !study.favorite }); close(); }}>
              <Star size={18} />{study.favorite ? 'Remove from saved' : 'Save to ★ Saved'}
            </button>
            <button type="button" onClick={() => { saveStudyPatch(study.id, { pinned: !study.pinned }); close(); }}>
              <Pin size={18} />{study.pinned ? 'Unpin study' : 'Pin study'}
            </button>
            <button type="button" onClick={() => { exportStudy(study); close(); }}>
              <Download size={18} />Export study
            </button>
            <button type="button" onClick={() => { saveStudyPatch(study.id, { archived: !study.archived }); close(); }}>
              <Archive size={18} />{study.archived ? 'Move out of archive' : 'Archive study'}
            </button>
          </div>
          <p className="mcs-menu-note">Duplicate and delete stay on your computer, so a study can't be removed by a stray tap.</p>
        </Sheet>
      );
    }
    return (
      <Sheet title="Outline" sub={`${doneSections(study)} of ${sections.length} written`} onClose={close}>
        {sections.map((name, idx) => {
          const written = hasSectionContent(study, name, idx) || (localSecs[name] || '').length > 10;
          return (
            <button key={name} type="button" className={`mcs-ol${written ? ' f' : ''}${editSecIdx === idx ? ' c' : ''}`}
              aria-current={editSecIdx === idx ? 'step' : undefined}
              onClick={() => scrollToSection(idx)}>
              <span className="mcs-ol-n">{written ? <Check size={14} strokeWidth={3} /> : idx + 1}</span>
              <b>{name}</b>
              <em>{editSecIdx === idx ? 'Reading now' : written ? 'Written' : 'Empty'}</em>
            </button>
          );
        })}
      </Sheet>
    );
  };

  // =========== Study (read first, edit on request) ===========
  const renderStudyEditor = () => {
    const study = workspace.studies.find(s => s.id === openStudyId);
    if (!study) return <div className="mcs-loading">Study not found.</div>;

    const sections = Array.isArray(study.sections) ? study.sections : [];
    const cur = Math.min(editSecIdx, Math.max(0, sections.length - 1));
    const studyEv = workspace.evidence.filter(e => (study.evidenceIds || []).includes(e.id));
    const studyConns = connectionsForStudy(study.id);
    const notebook = workspace.notebooks?.find(n => n.id === study.notebookId);
    const written = (name, idx) => hasSectionContent(study, name, idx) || (localSecs[name] || '').length > 10;
    const guidance = (() => {
      const allTemplates = [...BUILT_IN_CASE_STUDY_TEMPLATES, ...(workspace.personalTemplates || [])];
      return allTemplates.find(t => t.id === study.templateId)?.guidance?.[sections[cur]] || '';
    })();
    const saveError = studyDraft.getSnapshot().error;

    return (
      <div className={`mcs-sw${editing ? ' is-editing' : ' is-reading'}`}>
        <PhoneHeaderSlot><div className="mcs-head">
          <button type="button" className={study.favorite ? 'star' : ''} aria-pressed={!!study.favorite} onClick={e => toggleFav(e, study.id)}
            aria-label={study.favorite ? 'Remove from saved' : 'Save study'}><span><Star size={18} /></span></button>
          <button type="button" aria-pressed={editing} onClick={() => setEditing(on => !on)}
            aria-label={editing ? 'Done editing' : 'Edit study'}><span>{editing ? <Check size={19} strokeWidth={2.6} /> : <Edit3 size={17} />}</span></button>
          <button type="button" aria-label="Study options" onClick={() => setSheet('menu')}><span><MoreHorizontal size={19} /></span></button>
        </div></PhoneHeaderSlot>

        <div className="mcs-shd">
          {editing ? (
            <textarea className="mcs-wt" rows={2} value={study.title || ''}
              onChange={e => saveStudyPatch(study.id, { title: e.target.value.replace(/\n/g, ' ') })}
              placeholder="Study title" aria-label="Study title" />
          ) : (
            <h1 className="mcs-title">{studyTitle(study)}</h1>
          )}
          <div className="mcs-wmeta">
            <StatusBadge status={study.status || 'Draft'} />
            {study.instrument && <span>{study.instrument}</span>}
            {notebook && <span>{notebook.name}</span>}
            {study.updatedAt && <span>Updated {dateLabel(study.updatedAt)}</span>}
            {study.archived && <span className="mcs-arch">Archived</span>}
          </div>

          {sections.length > 0 && (
            <div className="mcs-secbar" ref={docTopRef}>
              <div className="mcs-secbar-r">
                <button type="button" className="mcs-arrow" disabled={cur === 0} onClick={() => scrollToSection(cur - 1)} aria-label="Previous section"><ChevronLeft size={20} /></button>
                <button type="button" className="mcs-cur" onClick={() => setSheet('outline')} aria-label="Open outline">
                  <small>Section {cur + 1} of {sections.length}</small>
                  <b>{sections[cur]}</b>
                </button>
                <button type="button" className="mcs-arrow" disabled={cur >= sections.length - 1} onClick={() => scrollToSection(cur + 1)} aria-label="Next section"><ChevronRight size={20} /></button>
              </div>
              <div className="mcs-prog" aria-hidden="true">
                {sections.map((name, idx) => <i key={name} className={idx === cur ? 'c' : written(name, idx) ? 'f' : ''} />)}
              </div>
            </div>
          )}
        </div>

        <div className="mcs-doc">
          {imageError && <p className="mcs-note" role="status">{imageError}</p>}
          {saveError && <p className="mcs-note" role="status">Edits are saved on this device and need retry.
            <button type="button" onClick={() => void studyDraft.flushCloud()}>Retry saved edits</button>
          </p>}
          {sections.map((name, idx) => (
            <div key={name} className="mcs-sec" hidden={idx !== cur}>
              <div className="mcs-sh2">
                <h2>{name}</h2>
                {editing && idx === cur && guidance && <p>{guidance}</p>}
              </div>
              {!editing && !written(name, idx) && (
                <button type="button" className="mcs-blank" onClick={() => setEditing(true)}>
                  <Edit3 size={16} />Nothing written yet · Tap to write
                </button>
              )}
              <div hidden={!editing && !written(name, idx)}>
                <RichDocumentEditor document={study.sectionDocuments?.[name] || (idx === 0 && study.richDocument) || migrateSectionRichDocument(study, name, idx)}
                  sectionName={name} onChange={document => handleSectionChange(name, idx, document)}
                  onFocusEditor={() => setEditSecIdx(idx)} imageOwnerUserId={sessionOwner}
                  readOnly={!editing}
                  advanced={caseStudyV8Preview(isLocalJournal())}
                  onStoreImage={onStoreDocumentImage ? file => onStoreDocumentImage(file, study.id) : undefined}
                  onSaveImage={onSaveDocumentImage ? fields => onSaveDocumentImage(fields, study.id) : undefined}
                  documentEvidence={Object.fromEntries(workspace.evidence.filter(item => item.documentImageRef).map(item => [item.documentImageRef, item]))}
                  saveState={saveError ? 'Saved on device · retry needed' : 'Autosave'}
                  placeholder={`Write your ${name.toLowerCase()} here…`}/>
              </div>
            </div>
          ))}
          {sections.length === 0 && (
            <div className="mcs-empty"><FileText size={28} strokeWidth={1.6} /><b>No sections</b><span>This study has no sections yet.</span></div>
          )}
          {sections.length > 1 && (
            <div className="mcs-nextrow">
              {cur > 0 && <button type="button" className="mcs-prev" onClick={() => scrollToSection(cur - 1)}>
                <ChevronLeft size={18} /><span><small>Previous</small><b>{sections[cur - 1]}</b></span>
              </button>}
              {cur < sections.length - 1 && <button type="button" className="mcs-next" onClick={() => scrollToSection(cur + 1)}>
                <span><small>Next section</small><b>{sections[cur + 1]}</b></span><ChevronRight size={18} />
              </button>}
            </div>
          )}
          {study.backtest && cur === sections.length - 1 && <div className="mcs-bt"><CaseStudyBacktest value={study.backtest} readOnly liveTrades={(study.tradeIds || []).map((id) => trades.find((trade) => trade.id === id)).filter(Boolean)}/></div>}
        </div>

        <div className="mcs-tools" role="toolbar" aria-label="Study tools">
          {[
            ['evidence', 'Evidence', <ImageIcon size={20} />, studyEv.length],
            ['connections', 'Links', <Link2 size={20} />, studyConns.length],
            ['validation', 'Validate', <ShieldCheck size={20} />, 0],
            ['outline', 'Outline', <ListIcon size={20} />, 0],
          ].map(([id, label, icon, count]) => (
            <button key={id} type="button" onClick={() => setSheet(id)}>
              {icon}<span>{label}</span>{count > 0 && <b>{count}</b>}
            </button>
          ))}
        </div>
        {renderStudySheet(study, studyEv, studyConns, sections)}
        {selEvId && renderEvidenceViewer()}
      </div>
    );
  };

  if (libraryState?.status === 'loading') {
    return <div className="mcs-root"><PhoneSkeleton variant="list" rows={6} label="Loading case studies"/></div>;
  }
  if (libraryState?.status === 'error') {
    return (
      <div className="mcs-root mcs-wrap">
        <div className="mcs-empty">
          <b>Could not load case studies</b>
          <span>{libraryState.message || 'An error occurred.'}</span>
          {onRetryLoad && <button className="mcs-btn pri" onClick={onRetryLoad}>Retry</button>}
        </div>
      </div>
    );
  }

  return (
    <div className="mcs-root">
      {view === 'lib' && (
        <>
          {syncConflict && onReconcileConflict && <p className="mcs-sync-conflict" role="alert">Sync conflict: both device and cloud copies are protected. <button type="button" onClick={() => setReconcileOpen(true)}>Review and merge</button></p>}
          {renderLibrary()}
          {selEvId && renderEvidenceViewer()}
        </>
      )}
      {view === 'study' && renderStudyEditor()}
      {sheet === 'new' && renderNewSheet()}
      {reconcileOpen && syncConflict && onReconcileConflict && <CaseStudyReconciliationDialog conflict={syncConflict} onClose={() => setReconcileOpen(false)} onSave={onReconcileConflict}/>}
    </div>
  );
}

// Sheets and viewers render inside the themed app root so they cover the whole
// phone and read the active theme, whatever transform the page stage applies.
const layerHost = () => (typeof document === 'undefined' ? null : document.querySelector('.tj-root') || document.body);

function Layer({ className = '', label, children }) {
  const host = layerHost();
  if (!host) return null;
  return createPortal(<div className={`mcs-layer ${className}`} role="dialog" aria-modal="true" aria-label={label}>{children}</div>, host);
}

function Sheet({ title, sub, onClose, children }) {
  const host = layerHost();
  const sheetRef = useRef(null);
  const drag = useRef(null);
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  // Drag the handle or title down to close.
  const start = e => {
    if (e.target.closest?.('button')) return;
    drag.current = { y: e.clientY, dy: 0, id: e.pointerId };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    sheetRef.current?.classList.add('is-dragging');
  };
  const move = e => {
    if (!drag.current || drag.current.id !== e.pointerId) return;
    drag.current.dy = Math.max(0, e.clientY - drag.current.y);
    if (sheetRef.current) sheetRef.current.style.transform = `translateY(${drag.current.dy}px)`;
  };
  const end = e => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const el = sheetRef.current;
    if (!el) return;
    el.classList.remove('is-dragging');
    if (d.dy > Math.min(140, el.offsetHeight * 0.3)) { onClose(); return; }
    el.classList.add('is-settling');
    el.style.transform = '';
    setTimeout(() => el.classList.remove('is-settling'), 240);
  };
  const handle = { onPointerDown: start, onPointerMove: move, onPointerUp: end, onPointerCancel: end };
  if (!host) return null;
  return createPortal(
    <>
      <div className="mcs-dim" onClick={onClose} />
      <div ref={sheetRef} className="mcs-sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="mcs-grab" {...handle}><i /></div>
        <div className="mcs-sh" {...handle}>
          <div><h3>{title}</h3>{sub && <small>{sub}</small>}</div>
          <button type="button" className="mcs-ic" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        <div className="mcs-sb">{children}</div>
      </div>
    </>,
    host,
  );
}

function StudyRow({ study, workspace, sessionOwner, onOpen, onFav }) {
  const total = totalSections(study);
  const done = doneSections(study);
  const status = study.status || 'Draft';
  const tone = status === 'Validated' ? 'ok' : status === 'Draft' ? 'wn' : 'rs';
  const hasCover = (study.evidenceIds || []).some(id => workspace.evidence.some(e => e.id === id));
  return (
    <div className="mcs-item" role="button" tabIndex={0} onClick={onOpen}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(); } }}>
      {hasCover && <span className="mcs-thumb"><StudyCover study={study} workspace={workspace} sessionOwner={sessionOwner} className="" /></span>}
      <span className="mcs-t">
        {study.instrument && <small>{study.instrument}</small>}
        <b>{studyTitle(study)}</b>
        <span className="mcs-meta">
          <span className={`mcs-stat ${tone}`}>{status}</span>
          <span>{dateLabel(study.updatedAt)}</span>
          {study.pinned && <span>Pinned</span>}
        </span>
        {total > 0 && <span className="mcs-bar" aria-label={`${done} of ${total} sections written`}><i style={{ width: `${Math.round(100 * done / total)}%` }} data-chart-fill="horizontal" /></span>}
      </span>
      <button type="button" className={`mcs-star ${study.favorite ? 'on' : ''}`} onClick={onFav} aria-label={study.favorite ? 'Remove favorite' : 'Add favorite'}>
        <Star size={19} />
      </button>
    </div>
  );
}
