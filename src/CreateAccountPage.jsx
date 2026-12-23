import { useState } from 'react';
import { ArrowLeft, ArrowLeftRight, Check, CircleDot, FileUp, Layers, Plus } from 'lucide-react';
import { ThemeSelect } from './JournalControls.jsx';
import { NameField, accountInitials } from './AccountSheet.jsx';
import { LiveSyncChecklist } from './NewAccountLiveSync.jsx';
import './accountSheet.css';
import './createAccountPage.css';

// Desktop "Create a new account" page, and the first-account page after sign-up (welcome).
// Same look as Settings › Accounts. AddAccountModal owns every value; this only lays it out.
export default function CreateAccountPage({ welcome = false, displayName = '', draft, currencies, moneyShort, symbol, allowImport = true, importState, onImportFile, onCreate, onCancel, creating = false, canCreate = false, takenNames = [], limitReached = false, liveSync = null }) {
  const { type, setType, name, setName, baseCurrency, setBaseCurrency, balance, setBalance, base, breakevenCap, setBreakevenCap, commission, setCommission, positionOn, setPositionOn, risk, setRisk, stopLoss, setStopLoss } = draft;
  const [dragging, setDragging] = useState(false);
  const multi = type === 'multi';
  const sym = baseCurrency ? symbol(baseCurrency) : '';
  const basicsDone = !!String(name || '').trim() && !!baseCurrency;
  const nameTaken = takenNames.some((item) => String(item || '').trim().toLowerCase() === String(name || '').trim().toLowerCase());
  const ready = canCreate && !nameTaken;
  const importing = importState.progress != null;
  const live = liveSync?.source === 'live' ? liveSync.live : null;
  const linked = !!live?.snapshot;
  const button = creating ? (importing ? `Importing ${importState.progress}%` : 'Creating…') : linked ? 'Create & link MT5' : importState.summary ? 'Create & import' : 'Create account';
  return <div className="tj-ca tj-as-root">
    {welcome ? <section className="tj-ca-welcome">
      <div><span className="tj-ca-eb">Welcome{displayName ? `, ${displayName}` : ''}</span><h1>Let's set up your first account</h1><p>Two things are needed: a name and a currency. Everything else can wait.</p></div>
      <ol>
        <li><i><Check size={14}/></i><span><b>Profile created</b>You're signed in.</span></li>
        <li className={basicsDone ? '' : 'is-now'}><i>{basicsDone ? <Check size={14}/> : 2}</i><span><b>Your first account</b>Below, about a minute.</span></li>
        <li className="is-next"><i>3</i><span><b>Log your first trade</b>Or import your history.</span></li>
      </ol>
    </section> : <header className="tj-ca-hero">
      <div><span className="tj-ca-eb">Accounts</span><h1>Create a new account</h1><p>The card on the right builds as you fill it in.</p></div>
      {onCancel && <button type="button" className="tj-as-ghost" onClick={onCancel} disabled={creating}><ArrowLeft size={14}/>Back</button>}
    </header>}

    {limitReached ? <div className="tj-ca-limit"><b>You've reached your account limit.</b><span>Remove an account in Settings, or ask your admin for more room.</span></div> : <div className="tj-ca-grid">
      <section className="tj-as-sheet tj-ca-sheet" style={{ '--c': 'var(--accent)' }}>
        <div className="tj-as-body">
          <div className="tj-as-sec tj-ca-done">
            <span className="tj-as-node"><Check size={16}/></span>
            <div className="tj-as-lab"><b>Account type</b><span>Single for one account, Multiple for up to 5 side by side.</span></div>
            <div className="tj-as-ctl">
              <div className="tj-as-full tj-ca-types" role="radiogroup" aria-label="Account type">
                {[['single', 'Single', 'One trading account with its own trades and settings.', CircleDot, 1], ['multi', 'Multiple', 'Up to 5 accounts side by side, each with its own balance.', Layers, 3]].map(([value, label, text, Icon, dots]) => <button key={value} type="button" role="radio" aria-checked={type === value} className={`tj-ca-type${type === value ? ' is-on' : ''}`} onClick={() => setType(value)}>
                  <span className="tj-ca-type-ic"><Icon size={18}/></span>
                  <span><b>{label}</b><small>{text}</small><span className="tj-ca-mini">{Array.from({ length: dots }, (_, index) => <i key={index} style={{ '--c': `var(--as-c${index})` }}/>)}</span></span>
                </button>)}
              </div>
              <div className="tj-as-full tj-ca-note"><ArrowLeftRight size={15}/><span><b>You can switch later</b> in Settings › Accounts. Single → Multiple keeps everything. Multiple → Single keeps only the first account.</span></div>
            </div>
          </div>
          <div className={`tj-as-sec${basicsDone ? ' tj-ca-done' : ''}`}>
            <span className="tj-as-node">{basicsDone ? <Check size={16}/> : 2}</span>
            <div className="tj-as-lab"><b>Basics</b><span>{multi ? 'The first account in this group: its name, the money it starts with and the currency.' : 'Name, the money it starts with and its currency.'}</span></div>
            <div className="tj-as-ctl">
              <div className="tj-as-full"><NameField label={multi ? 'First account name' : 'Account name'} value={name} onChange={setName} taken={takenNames} autoFocus/></div>
              <label className="tj-as-field"><span className="tj-as-label">Starting balance{linked && live.snapshot.starting != null && <span className="tj-ca-from">From MT5</span>}</span><span className="tj-as-in">{sym && <em>{sym}</em>}<input aria-label="Starting balance" type="number" min="0" step="0.01" placeholder="0.00" value={balance} onChange={(event) => setBalance(event.target.value)}/></span><small className="tj-as-hint">Later deposits go in Finance.</small></label>
              <div className="tj-as-field"><span className="tj-as-label">Currency</span><ThemeSelect required className="tj-input" value={baseCurrency} onChange={(event) => setBaseCurrency(event.target.value)}><option value="" disabled>Select a currency</option>{currencies.map((currency) => <option key={currency.code} value={currency.code}>{currency.code} — {currency.label} ({currency.symbol})</option>)}</ThemeSelect></div>
            </div>
          </div>
          <div className="tj-as-sec is-shared">
            <span className="tj-as-node">3</span>
            <div className="tj-as-lab"><b>Costs & sizing</b><span>Breakeven, commission and lot suggestions.</span><em>Optional · or later in Settings</em></div>
            <div className="tj-as-ctl">
              <label className="tj-as-field"><span className="tj-as-label">Breakeven cap</span><span className="tj-as-in"><em>±{sym}</em><input aria-label="Breakeven cap" type="number" min="0" value={breakevenCap} onChange={(event) => setBreakevenCap(event.target.value)}/></span></label>
              <label className="tj-as-field"><span className="tj-as-label">Default commission</span><span className="tj-as-in">{sym && <em>{sym}</em>}<input aria-label="Default commission" type="number" min="0" value={commission} onChange={(event) => setCommission(event.target.value)}/></span></label>
              <div className="tj-as-switch tj-as-full"><span><b>Suggest lot sizes</b><small>Shows a lot size while you log a trade.</small></span><button type="button" role="switch" aria-checked={positionOn} aria-label="Suggest lot sizes" className={`tj-as-tog${positionOn ? ' is-on' : ''}`} onClick={() => setPositionOn(!positionOn)}><i/></button></div>
              {positionOn && <>
                <label className="tj-as-field"><span className="tj-as-label">Risk per trade</span><span className="tj-as-in"><input aria-label="Default risk percent per trade" type="number" min="0" step="0.1" value={risk} onChange={(event) => setRisk(event.target.value)}/><em>% of balance</em></span></label>
                <label className="tj-as-field"><span className="tj-as-label">Default stop loss</span><span className="tj-as-in"><input aria-label="Default stop loss in pips" type="number" min="0" placeholder="Optional" value={stopLoss} onChange={(event) => setStopLoss(event.target.value)}/><em>pips</em></span></label>
              </>}
            </div>
          </div>
          {allowImport && <div className="tj-as-sec is-shared">
            <span className="tj-as-node">4</span>
            <div className="tj-as-lab"><b>Bring your history</b><span>{liveSync ? 'Upload a broker export, or link MT5 with Live sync.' : 'Import a broker export so the account starts full.'}</span><em>Optional</em></div>
            <div className="tj-as-ctl">
              {liveSync && <div className="tj-as-full"><div className="tj-ca-src" role="tablist" aria-label="How to bring your history">{[['file', 'Upload a file'], ['live', 'Live sync']].map(([value, label]) => <button key={value} type="button" role="tab" aria-selected={liveSync.source === value} className={liveSync.source === value ? 'is-on' : ''} disabled={creating} onClick={() => liveSync.setSource(value)}>{label}</button>)}</div></div>}
              {live ? <div className="tj-as-full"><LiveSyncChecklist live={live} money={moneyShort}/></div> : <>
              <label className={`tj-as-full tj-ca-drop${dragging ? ' is-over' : ''}`} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); void onImportFile(event.dataTransfer.files?.[0] || null); }}>
                <input type="file" accept=".html,.htm,.csv,.txt,.tsv" disabled={creating} onChange={async (event) => { await onImportFile(event.target.files?.[0] || null); event.target.value = ''; }}/>
                <FileUp size={16}/><span><b>Choose a file</b> or drop a CSV here</span>
              </label>
              {importState.fileName && <small className="tj-as-hint tj-as-full">{importState.fileName}{importState.summary ? ` · ${importState.summary}` : ''}</small>}
              {importState.error && <small className="tj-as-hint tj-as-full is-warn">{importState.error}</small>}
              </>}
            </div>
          </div>}
        </div>
        <footer className="tj-ca-foot">
          <span>{nameTaken ? 'That name is already used by another account.' : ready ? (linked ? 'Ready. MT5 is linked; past trades come in right after you create it.' : 'Ready. Costs and import can be done now or later.') : 'Add a name and currency to create the account.'}</span>
          {onCancel && <button type="button" className="tj-as-ghost" onClick={onCancel} disabled={creating}>Cancel</button>}
          <button type="button" className="tj-as-solid tj-ca-go" disabled={!ready || creating} onClick={onCreate}>{!creating && <Plus size={14}/>}{button}</button>
        </footer>
      </section>

      <aside className="tj-ca-live" aria-live="polite">
        <div className="tj-ca-card">
          <small>{multi ? 'Your new group' : 'Your new account'}</small>
          <div className="tj-ca-card-row"><span className="tj-as-big" style={{ '--c': 'var(--accent)' }}>{String(name || '').trim() ? accountInitials(name, 0) : '?'}</span><div><h3 className={String(name || '').trim() ? '' : 'is-empty'}>{String(name || '').trim() || 'Your account name'}</h3><p>{multi ? 'Multiple · first account' : 'Single account'}</p></div></div>
          <div className="tj-ca-bal">{linked ? moneyShort(live.snapshot.current, live.snapshot.currency) : moneyShort(base, baseCurrency)}</div>
          {linked && <span className="tj-ca-livebadge"><i/>LIVE · MT5</span>}
          <div className="tj-as-chips tj-ca-chips"><span className="tj-as-chip">Currency <b>{baseCurrency || '—'}</b></span><span className="tj-as-chip">Type <b>{multi ? 'Multiple' : 'Single'}</b></span></div>
          <div className="tj-ca-slots">{(multi ? [0, 1, 2] : [0]).map((index) => <i key={index} className={index === 0 ? 'is-on' : ''}/>)}</div>
        </div>
        <ol className="tj-ca-steps">
          <li className="is-ok"><i><Check size={12}/></i>Type picked</li>
          <li className={basicsDone ? 'is-ok' : ''}><i>{basicsDone ? <Check size={12}/> : 2}</i>Name and currency</li>
          <li><i>3</i>Costs & sizing · optional</li>
          {allowImport && <li className={importState.summary || linked ? 'is-ok' : ''}><i>{importState.summary || linked ? <Check size={12}/> : 4}</i>{live ? 'Live sync · optional' : 'Import · optional'}</li>}
        </ol>
      </aside>
    </div>}
  </div>;
}
