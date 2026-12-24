import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowDownUp, BadgeDollarSign, Banknote, Bot, Calculator, Check, Clock3, Lock, Palette, PanelRight, ShieldAlert, Target, Trash2, UserRound } from 'lucide-react';
import './settingsPage.css';

// Desktop Settings: one page for the trading accounts and the profile, in place of the two side panels.
// AccountSettingsModal and ProfileSettingsModal still own every value, check and save; in page mode they
// render into the slots below and report their state through onBind, so this page only lays them out and
// runs Save / Discard for both. Goals and loss limits live on the Goals page.
const ACCOUNT_NAV = [['set-account', 'Basics', Banknote], ['set-fees', 'Costs & breakeven', BadgeDollarSign], ['set-sizing', 'Position sizing', Calculator], ['set-currency', 'Bring in trades', ArrowDownUp], ['set-danger', 'Account danger zone', ShieldAlert]];
const YOU_NAV = [['set-profile', 'Profile', UserRound], ['set-look', 'Appearance', Palette], ['set-region', 'Region & display', Clock3], ['set-panels', 'Panels', PanelRight], ['set-aai', 'AAI', Bot], ['set-privacy', 'Privacy & security', Lock], ['set-delete', 'Delete profile', Trash2]];

export default function SettingsPage({ section = 'accounts', jump = 0, accountLocked = false, onOpenGoals, renderAccount, renderProfile }) {
  const [hero, setHero] = useState(null), [editSlot, setEditSlot] = useState(null), [accSlot, setAccSlot] = useState(null), [youSlot, setYouSlot] = useState(null);
  const [keys, setKeys] = useState({ account: 0, profile: 0 });
  const bound = useRef({ account: null, profile: null });
  const [, setTick] = useState(0);
  const [busy, setBusy] = useState(false), [flash, setFlash] = useState('');
  const [active, setActive] = useState(section === 'you' ? 'set-profile' : 'set-account');
  const onBind = useCallback((group, state) => {
    const prev = bound.current[group];
    bound.current[group] = state;
    if (!prev || prev.dirty !== state.dirty || prev.saving !== state.saving || prev.canSave !== state.canSave) setTick((n) => n + 1);
  }, []);
  const acc = bound.current.account, pro = bound.current.profile;
  const dirty = !!(acc?.dirty || pro?.dirty);
  const canSave = dirty && (!acc?.dirty || acc.canSave) && (!pro?.dirty || pro.canSave);
  useEffect(() => { if (!flash) return undefined; const timer = setTimeout(() => setFlash(''), 2800); return () => clearTimeout(timer); }, [flash]);

  // Open on the part the sidebar asked for.
  const scroller = () => hero?.closest('.tj-content') || document.scrollingElement;
  const go = (id) => { const el = document.getElementById(id); if (!el) return; setActive(id); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  useEffect(() => { if (!youSlot) return undefined; const timer = setTimeout(() => (section === 'you' ? go('set-you') : scroller()?.scrollTo?.({ top: 0, behavior: 'smooth' })), 80); return () => clearTimeout(timer); }, [youSlot, jump]); // eslint-disable-line react-hooks/exhaustive-deps
  // Highlight the section on screen.
  useEffect(() => {
    if (!hero) return undefined;
    const ids = [...ACCOUNT_NAV, ...YOU_NAV].map(([id]) => id).filter((id) => id !== 'set-profile');
    // The lowest section whose top has passed the line wins; the You group's own header counts as Profile.
    const spy = () => {
      let current = ids[0]; let best = -Infinity;
      [...ids, 'set-you'].forEach((id) => { const el = document.getElementById(id); const top = el?.getBoundingClientRect().top; if (top !== undefined && top < 110 && top > best) { best = top; current = id === 'set-you' ? 'set-profile' : id; } });
      setActive(current);
    };
    spy();
    document.addEventListener('scroll', spy, { passive: true, capture: true });
    return () => document.removeEventListener('scroll', spy, { capture: true });
  }, [hero]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    if (!canSave || busy) return;
    setBusy(true);
    try {
      let ok = true;
      if (acc?.dirty) { const done = await acc.save(); if (done === true) setKeys((k) => ({ ...k, account: k.account + 1 })); else ok = false; }
      if (pro?.dirty) { const done = await pro.save(); if (done === true) setKeys((k) => ({ ...k, profile: k.profile + 1 })); else ok = false; }
      if (ok) setFlash('Changes saved');
    } finally { setBusy(false); }
  };
  const discard = () => {
    if (acc?.dirty) setKeys((k) => ({ ...k, account: k.account + 1 }));
    // The profile form reloads one frame later, after the restored theme reaches the app, so it reads the saved values.
    if (pro?.dirty) { pro.discard?.(); requestAnimationFrame(() => setKeys((k) => ({ ...k, profile: k.profile + 1 }))); }
  };
  const nav = (items) => items.map(([id, label, Icon]) => <button type="button" key={id} className={`${active === id ? 'is-on' : ''}${/danger|delete/.test(id) ? ' is-dng' : ''}`} aria-current={active === id ? 'true' : undefined} onClick={() => go(id)}><i><Icon size={14}/></i>{label}</button>);

  return <div className="tj-setp">
    <section className="tj-setp-hero" id="set-profile">
      <div className="tj-setp-hslot" ref={setHero}/>
      <div className="tj-setp-side">
        <div className="tj-setp-eslot" ref={setEditSlot}/>
        <div className={`tj-setp-save${dirty ? ' is-dirty' : ''}`}>
          <span className="tj-setp-st" role="status">{flash ? <><Check size={14}/>{flash}</> : dirty ? <><i/>Unsaved changes</> : <><i/>All changes saved</>}</span>
          <button type="button" className="tj-setp-btn" disabled={!dirty || busy} onClick={discard}>Discard</button>
          <button type="button" className="tj-setp-btn is-pri" disabled={!canSave || busy} onClick={save}>{busy ? 'Saving…' : 'Save changes'}</button>
        </div>
        {dirty && !canSave && <span className="tj-setp-warn"><AlertTriangle size={14}/>Check the highlighted fields</span>}
      </div>
    </section>
    <div className="tj-setp-lay">
      <nav className="tj-setp-nav" aria-label="Settings sections"><h4>Accounts</h4>{nav(ACCOUNT_NAV)}<h4>You</h4>{nav(YOU_NAV)}</nav>
      <div className="tj-setp-main">
        <header className="tj-setp-group"><span className="tj-setp-eb">Accounts</span><h2>Trading accounts</h2><p>Pick an account. Everything in this group applies to that account only.</p>
          <button type="button" className="tj-setp-moved" onClick={onOpenGoals}><Target size={15}/><span><b>Goals and loss limits live on the Goals page</b><small>Each account’s targets and its daily and monthly loss limits, under Goals › Accounts.</small></span><em>Open Goals ›</em></button></header>
        {/* The account switcher, the account card and its danger row render into this slot (AccountSettingsModal, page mode). */}
        {accountLocked ? <section className="tj-setp-locked" id="set-account"><Lock size={18}/><div><b>Account settings are locked</b><p>This account is paused by its loss limit. Its settings open again after the limit resets.</p></div></section>
          : <div className="tj-setp-slot" ref={setAccSlot}/>}
        <header className="tj-setp-group" id="set-you"><span className="tj-setp-eb">You</span><h2>Profile &amp; app</h2><p>Applies to you and the whole app, on every account.</p></header>
        <div className="tj-setp-slot" ref={setYouSlot}/>
      </div>
    </div>
    {hero && youSlot && editSlot && renderProfile({ key: `profile-${keys.profile}`, slots: { header: hero, you: youSlot, edit: editSlot }, onBind: (state) => onBind('profile', state) })}
    {accSlot && !accountLocked && renderAccount({ key: `account-${keys.account}`, slot: accSlot, onBind: (state) => onBind('account', state) })}
  </div>;
}
