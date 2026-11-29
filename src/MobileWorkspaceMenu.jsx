import React, {useEffect, useRef, useState} from 'react';
import {Check, Pencil, Plus} from 'lucide-react';
import {ConfirmDeleteButton} from './JournalControls';
import {Popup, TextField} from './MobileAccountSettings';
import {useNavStep} from './useBackNavigation.js';
import './mobileProfileSettings.css';
import './mobileDailyRoutine.css';
import './mobileSetupLists.css';
import './mobileWorkspaceMenu.css';

const initial = name => (name || '?').trim().charAt(0).toUpperCase();
const nameTaken = (accounts, name, except) => accounts.some(item => item.id !== except && item.name.trim().toLowerCase() === name.toLowerCase());

function EditSheet({workspace, accounts, onClose, onRename, onDelete}) {
  const [name, setName] = useState(workspace.name), [busy, setBusy] = useState(false);
  const text = name.trim(), taken = nameTaken(accounts, text, workspace.id);
  const save = async () => { setBusy(true); const saved = await onRename(workspace, text); setBusy(false); if (saved !== false) onClose(); };
  const canDelete = accounts.length > 1;
  return <Popup title="Edit account" hint={canDelete ? "Deleting an account removes all of its trades. This can't be undone." : 'Keep at least one account.'} onClose={onClose} dirty={text !== workspace.name.trim()} footer={<>
    <button type="button" disabled={busy || !text || taken} onClick={save}>{busy ? 'Saving…' : 'Save name'}</button>
    {canDelete && <ConfirmDeleteButton className="tj-mr-delete" title={`Delete ${workspace.name}`} onClick={() => onDelete(workspace)}>Delete account</ConfirmDeleteButton>}
  </>}>
    <TextField label="Account name" value={name} autoComplete="off" onChange={event => setName(event.target.value)}/>
    {taken && <p className="tj-mp-status is-error" role="alert">You already have an account with this name.</p>}
  </Popup>;
}

export default function MobileWorkspaceMenu({accounts, activeId, figures, onSelect, onClose, onRename, onDelete, onCreate}) {
  const [editingId, setEditingId] = useState(null);
  useNavStep('workspace-menu', true, onClose);
  useEffect(() => { document.documentElement.classList.add('tj-sheet-open'); return () => document.documentElement.classList.remove('tj-sheet-open'); }, []);
  const panel = useRef(null), close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const key = event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close.current(); } };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);
  const editing = accounts.find(item => item.id === editingId);

  return <>
    <button type="button" className="tj-wm-shade" aria-label="Close accounts" onClick={onClose}/>
    <section className="tj-wm" ref={panel} role="dialog" aria-label="Accounts">
      <i aria-hidden="true" className="tj-sheet-handle"/>
      <div className="tj-wm-head">
        <div><h3>Accounts</h3><small>{accounts.length} available</small></div>
      </div>
      <div className="tj-wm-list">{accounts.map(item => {
        const current = item.id === activeId, {balance, pnl, pnlTone} = figures(item);
        const choose = () => onSelect(item);
        return <div key={item.id} className={`tj-wm-row ${current ? 'is-current' : ''}`} role="button" tabIndex={0} aria-current={current ? 'true' : undefined} aria-label={`${current ? 'Current account' : 'Switch to'} ${item.name}`} onClick={choose} onKeyDown={event => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); choose(); } }}>
          <span className="tj-wm-avatar">{initial(item.name)}{current && <em className="tj-wm-tick" aria-hidden="true"><Check size={12} strokeWidth={4}/></em>}</span>
          <span className="tj-wm-copy"><strong>{item.name}</strong><span className="tj-wm-fig"><b>{balance}</b><small className={`is-${pnlTone}`}>{pnl} P&amp;L</small></span></span>
          <button type="button" className="tj-wm-pen" aria-label={`Edit ${item.name}`} aria-haspopup="dialog" onClick={event => { event.stopPropagation(); setEditingId(item.id); }}><Pencil size={18} aria-hidden="true"/></button>
        </div>;
      })}</div>
      <button type="button" className="tj-wm-add" onClick={onCreate}><Plus size={18} aria-hidden="true"/>Add account</button>
    </section>
    {editing && <EditSheet workspace={editing} accounts={accounts} onClose={() => setEditingId(null)} onRename={onRename} onDelete={async workspace => { const deleted = await onDelete(workspace); if (deleted !== false) setEditingId(null); }}/>}
  </>;
}
