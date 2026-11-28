import React, {useEffect, useRef, useState} from 'react';
import {Check, Pencil, X} from 'lucide-react';
import './accountNameEdit.css';

// Rename an account in place from the desktop account menu.
// `children` is the normal view; the pencil sits after it. While editing,
// the view is swapped for a field. Enter saves, Esc cancels.
export default function AccountNameEdit({workspace, accounts, onRename, className = '', children}) {
  const [editing, setEditing] = useState(false), [value, setValue] = useState(workspace.name || ''), [busy, setBusy] = useState(false);
  const field = useRef(null);
  const text = value.trim();
  const taken = accounts.some(item => item.id !== workspace.id && (item.name || '').trim().toLowerCase() === text.toLowerCase());
  const unchanged = text === (workspace.name || '').trim();
  useEffect(() => { if (editing) { field.current?.focus(); field.current?.select(); } }, [editing]);
  const open = event => { event.stopPropagation(); setValue(workspace.name || ''); setEditing(true); };
  const cancel = () => { setEditing(false); setValue(workspace.name || ''); };
  const save = async () => {
    if (busy || !text || taken) return;
    if (unchanged) { cancel(); return; }
    setBusy(true);
    const saved = await onRename(workspace, text);
    setBusy(false);
    if (saved !== false) setEditing(false);
  };
  if (!editing) return <>
    {children}
    <button type="button" className={`tj-ane-pen ${className}`} aria-label={`Rename ${workspace.name}`} title="Rename" onClick={open}><Pencil size={14} aria-hidden="true"/></button>
  </>;
  return <div className={`tj-ane-edit ${className}`} onClick={event => event.stopPropagation()}>
    <div className="tj-ane-row">
      <input ref={field} className="tj-ane-input" value={value} maxLength={60} aria-label="Account name" aria-invalid={taken || !text} disabled={busy}
        onChange={event => setValue(event.target.value)}
        onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); save(); } if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); cancel(); } }}/>
      <button type="button" className="tj-ane-ok" aria-label="Save name" title="Save" disabled={busy || !text || taken} onClick={save}><Check size={15} strokeWidth={2.6} aria-hidden="true"/></button>
      <button type="button" className="tj-ane-no" aria-label="Cancel rename" title="Cancel" disabled={busy} onClick={cancel}><X size={15} aria-hidden="true"/></button>
    </div>
    {taken && <p className="tj-ane-err" role="alert">You already have an account with this name.</p>}
  </div>;
}
