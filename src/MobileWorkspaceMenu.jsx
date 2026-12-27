import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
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
  const [editMode, setEditMode] = useState(false);
  useNavStep('workspace-menu', true, onClose);
  useEffect(() => { document.documentElement.classList.add('tj-sheet-open'); return () => document.documentElement.classList.remove('tj-sheet-open'); }, []);
  const panel = useRef(null), close = useRef(onClose);
  close.current = onClose;
  // Drag the handle down to close; a short drag springs back.
  const drag = useRef(null);
  const grab = {
    down: event => { drag.current = event.clientY; event.currentTarget.setPointerCapture?.(event.pointerId); if (panel.current) panel.current.style.transition = 'none'; },
    move: event => { if (drag.current == null || !panel.current) return; panel.current.style.transform = `translateY(${Math.max(0, event.clientY - drag.current)}px)`; },
    up: event => {
      if (drag.current == null) return;
      const moved = event.clientY - drag.current; drag.current = null;
      if (moved > 80) { close.current(); return; }
      if (panel.current) { panel.current.style.transition = ''; panel.current.style.transform = ''; }
    },
  };
  useEffect(() => {
    const key = event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close.current(); } };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);
  const editing = accounts.find(item => item.id === editingId);

  // Drawn at the app's root, above the page, so no card or button can sit on top of it.
  const host = typeof document === 'undefined' ? null : document.querySelector('.tj-root') || document.body;
  const layer = <div className="tj-wm-layer">
    <button type="button" className="tj-wm-shade" aria-label="Close accounts" onClick={onClose}/>
    <section className="tj-wm" ref={panel} role="dialog" aria-label="Accounts">
      <i aria-hidden="true" className="tj-sheet-handle tj-wm-grab" onPointerDown={grab.down} onPointerMove={grab.move} onPointerUp={grab.up} onPointerCancel={grab.up}/>
      <div className="tj-wm-head">
        <div><h3>Accounts</h3><small>{editMode ? 'Tap one to rename' : `${accounts.length} available`}</small></div>
        <button type="button" className="tj-wm-edit" aria-pressed={editMode} onClick={() => setEditMode(value => !value)}>{editMode ? 'Done' : 'Edit'}</button>
      </div>
      <div className={`tj-wm-list${editMode ? ' is-editing' : ''}`}>{accounts.map(item => {
        const current = item.id === activeId, {balance, pnl, pnlTone} = figures(item);
        // In edit mode a tap renames; otherwise it switches.
        const choose = () => editMode ? setEditingId(item.id) : onSelect(item);
        const on = current && !editMode;
        return <button type="button" key={item.id} className={`tj-wm-row${on ? ' is-current' : ''}`} aria-current={current ? 'true' : undefined} aria-haspopup={editMode ? 'dialog' : undefined}
          aria-label={editMode ? `Rename ${item.name}` : `${current ? 'Current account' : 'Switch to'} ${item.name}`} onClick={choose}>
          {on && <em className="tj-wm-tick" aria-hidden="true"><Check size={12} strokeWidth={4}/></em>}
          <span className="tj-wm-top"><span className="tj-wm-avatar" aria-hidden="true">{initial(item.name)}</span>{editMode && <span className="tj-wm-pen" aria-hidden="true"><Pencil size={15}/></span>}</span>
          <strong className="tj-wm-name">{item.name}</strong>
          <span className="tj-wm-fig"><b className="tj-blurred-amount">{balance}</b><small className={`is-${pnlTone} tj-blurred-amount`}>{pnl}</small></span>
        </button>;
      })}
      {!editMode && <button type="button" className="tj-wm-add" onClick={onCreate}><span aria-hidden="true"><Plus size={18}/></span>Add account</button>}
      </div>
    </section>
    {editing && <EditSheet workspace={editing} accounts={accounts} onClose={() => setEditingId(null)} onRename={onRename} onDelete={async workspace => { const deleted = await onDelete(workspace); if (deleted !== false) setEditingId(null); }}/>}
  </div>;
  return host ? createPortal(layer, host) : layer;
}
