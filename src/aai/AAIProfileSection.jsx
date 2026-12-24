import { createContext, useContext } from 'react';
import { Bot, ChevronRight, GraduationCap, Volume2 } from 'lucide-react';
import AAICharacter from './AAICharacter.jsx';
import { AAI_SOUND_LIST, previewSound } from './aaiSounds.js';
import './aaiSoundSettings.css';

// Shared AAI settings for Profile (desktop Settings → You, and the phone Profile page).
// value: { show, onToggle, blocked, isOwner, onOpenTeach, cardStyle, onCardStyle, coach, onCoach, soundOn, sound, onSound }
export const AAIContext = createContext(null);

// Tapping a sound picks it and plays it, so the member hears what they chose.
const pickSound = (aai, id) => { previewSound(id); if (aai.sound !== id) aai.onSound?.({ sound: id }); };

const note = aai => aai.blocked ? 'AAI isn’t available on your account right now.' : aai.show ? 'On. Find AAI in the sidebar under Journal Setup, or the bubble on your phone.' : 'Off. AAI is hidden on this account.';

// Desktop: a card in the Profile settings, using the page's own Card and Switch.
export function AAIProfileCard({ Card, Switch }) {
  const aai = useContext(AAIContext);
  if (!aai) return null;
  return <Card id="set-aai" icon={Bot} title="AAI" sub="Your journal coach. Changes here save right away.">
    <div className="pf2-row"><div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><AAICharacter mood={aai.show && !aai.blocked ? 'idle' : 'calm'} size={40}/><div><b>Show AAI</b><p>{note(aai)}</p></div></div>
      <Switch on={aai.show && !aai.blocked} disabled={aai.blocked} label="Show AAI" onChange={() => aai.onToggle(!aai.show)}/></div>
    {aai.show && !aai.blocked && <div className="pf2-row is-line"><div><b>AAI card style</b><p>How AAI shows your numbers: glowing tiles or clean lines.</p></div>
      <div className="sp-seg pf2-w190" role="radiogroup" aria-label="AAI card style">{[['glow', 'Glow'], ['slim', 'Slim']].map(([value, label]) => <button key={value} type="button" role="radio" aria-checked={aai.cardStyle === value} aria-pressed={aai.cardStyle === value} onClick={() => aai.onCardStyle(value)}>{label}</button>)}</div></div>}
    {aai.show && !aai.blocked && <div className="pf2-row is-line"><div><b>Coach moments</b><p>Short tips beside AAI: your day, your trades, your challenge.</p></div>
      <Switch on={aai.coach !== false} label="Coach moments" onChange={() => aai.onCoach?.(aai.coach === false)}/></div>}
    {aai.show && !aai.blocked && aai.onSound && <div className="pf2-row is-line"><div><b>AAI sounds</b><p>A soft sound when AAI pops up with something for you. Never in the chat.</p></div>
      <Switch on={aai.soundOn !== false} label="AAI sounds" onChange={() => aai.onSound({ on: aai.soundOn === false })}/></div>}
    {aai.show && !aai.blocked && aai.onSound && <div className={`pf2-row is-line aais-wrap${aai.soundOn === false ? ' is-off' : ''}`}><div><b>Pop-up sound</b><p>Tap one to hear it. It follows your device volume.</p></div>
      <div className="aais-grid" role="radiogroup" aria-label="Pop-up sound">{AAI_SOUND_LIST.map(item => <button key={item.id} type="button" role="radio" aria-checked={aai.sound === item.id} disabled={aai.soundOn === false} className={`aais-tile${aai.sound === item.id ? ' is-on' : ''}`} onClick={() => pickSound(aai, item.id)}>
        <span className="aais-dot" aria-hidden="true"><Volume2 size={15}/></span><span className="aais-copy"><b>{item.name}</b><small>{item.hint}</small></span>{item.isDefault && <em className="aais-def">Default</em>}
      </button>)}</div></div>}
    {aai.isOwner && <div className="pf2-row is-line"><div><b>Teach AAI</b><p>Answer questions AAI couldn’t, for every member.</p></div>
      <button type="button" className="pf2-btn" onClick={aai.onOpenTeach}><GraduationCap size={15}/>Open Teach AAI</button></div>}
  </Card>;
}

// Desktop Settings page: a 2x2 grid of controls and the pop-up sounds as one row of tiles.
// Same values and handlers as the card above. Controls that only apply while AAI is shown sit dimmed when it's off.
const PageSwitch = ({ on, label, disabled, onChange }) => <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className={`pf2-sw ${on ? 'is-on' : ''}`} onClick={onChange}><i/></button>;
export function AAISettingsCard({ Card }) {
  const aai = useContext(AAIContext);
  if (!aai) return null;
  const live = aai.show && !aai.blocked;
  const sounds = live && !!aai.onSound;
  return <Card id="set-aai" icon={Bot} title="AAI" sub="Your journal coach. Changes here save right away." className="tj-sy-aai"
    aside={aai.isOwner ? <button type="button" className="tj-sy-btn" onClick={aai.onOpenTeach}><GraduationCap size={14}/>Open Teach AAI</button> : null}>
    <div className="tj-sy-two">
      <div className="tj-sy-opt"><span className="tj-sy-opt-av"><AAICharacter mood={live ? 'idle' : 'calm'} size={34}/></span><div><b>Show AAI</b><small>{note(aai)}</small></div><PageSwitch on={live} disabled={aai.blocked} label="Show AAI" onChange={() => aai.onToggle(!aai.show)}/></div>
      <div className={`tj-sy-opt${live ? '' : ' is-dim'}`}><div><b>Coach moments</b><small>Short tips beside AAI: your day, your trades, your challenge.</small></div><PageSwitch on={live && aai.coach !== false} disabled={!live} label="Coach moments" onChange={() => aai.onCoach?.(aai.coach === false)}/></div>
      <div className={`tj-sy-opt${live ? '' : ' is-dim'}`}><div><b>AAI card style</b><small>Glowing tiles or clean lines.</small></div>
        <div className="sp-seg tj-sy-seg" role="radiogroup" aria-label="AAI card style">{[['glow', 'Glow'], ['slim', 'Slim']].map(([value, label]) => <button key={value} type="button" role="radio" disabled={!live} aria-checked={aai.cardStyle === value} aria-pressed={aai.cardStyle === value} onClick={() => aai.onCardStyle(value)}>{label}</button>)}</div></div>
      {aai.onSound && <div className={`tj-sy-opt${live ? '' : ' is-dim'}`}><div><b>AAI sounds</b><small>When AAI pops up for you. Never in the chat.</small></div><PageSwitch on={sounds && aai.soundOn !== false} disabled={!live} label="AAI sounds" onChange={() => aai.onSound({ on: aai.soundOn === false })}/></div>}
    </div>
    {aai.onSound && <div className={`tj-sy-sounds${sounds && aai.soundOn !== false ? '' : ' is-dim'}`}>
      <p><b>Pop-up sound</b><small>Tap one to hear it. It follows your device volume.</small></p>
      <div className="tj-sy-soundrow" role="radiogroup" aria-label="Pop-up sound">{AAI_SOUND_LIST.map(item => <button key={item.id} type="button" role="radio" aria-checked={aai.sound === item.id} disabled={!sounds || aai.soundOn === false} className={`tj-sy-snd${aai.sound === item.id ? ' is-on' : ''}`} onClick={() => pickSound(aai, item.id)}>
        <span className="tj-sy-snd-i" aria-hidden="true"><Volume2 size={13}/></span><span className="tj-sy-snd-c"><b>{item.name}{item.isDefault && <em>Default</em>}</b><small>{item.hint}</small></span>
      </button>)}</div>
    </div>}
  </Card>;
}

// Phone: a section in the Profile page, using the page's own row styles.
export function AAIProfilePhone() {
  const aai = useContext(AAIContext);
  if (!aai) return null;
  return <>
    <div className="tj-mp-sec"><h2>AAI</h2><span>Journal coach</span></div>
    <div className="tj-ma-group">
      <div className="tj-ma-row is-static"><span className="tj-ma-icon" style={{ background: 'transparent' }}><AAICharacter mood={aai.show && !aai.blocked ? 'idle' : 'calm'} size={30} still/></span>
        <span className="tj-ma-copy"><strong>Show AAI</strong><small>{note(aai)}</small></span>
        <button type="button" className="tj-ma-switch" role="switch" aria-label="Show AAI" aria-checked={aai.show && !aai.blocked} disabled={aai.blocked} onClick={() => aai.onToggle(!aai.show)}><i aria-hidden="true"/></button></div>
      {aai.show && !aai.blocked && <div className="tj-mp-week"><p>AAI card style</p><div className="tj-mp-seg" role="group" aria-label="AAI card style">{[['glow', 'Glow'], ['slim', 'Slim']].map(([value, label]) => <button type="button" key={value} aria-pressed={aai.cardStyle === value} onClick={() => aai.onCardStyle(value)}>{label}</button>)}</div></div>}
      {aai.show && !aai.blocked && <div className="tj-ma-row is-static"><span className="tj-ma-copy"><strong>Coach moments</strong><small>Short tips beside AAI</small></span>
        <button type="button" className="tj-ma-switch" role="switch" aria-label="Coach moments" aria-checked={aai.coach !== false} onClick={() => aai.onCoach?.(aai.coach === false)}><i aria-hidden="true"/></button></div>}
      {aai.show && !aai.blocked && aai.onSound && <div className="tj-ma-row is-static"><span className="tj-ma-copy"><strong>AAI sounds</strong><small>When AAI pops up by itself</small></span>
        <button type="button" className="tj-ma-switch" role="switch" aria-label="AAI sounds" aria-checked={aai.soundOn !== false} onClick={() => aai.onSound({ on: aai.soundOn === false })}><i aria-hidden="true"/></button></div>}
      {aai.isOwner && <button type="button" className="tj-ma-row" onClick={aai.onOpenTeach}><span className="tj-ma-icon"><GraduationCap size={19}/></span><span className="tj-ma-copy"><strong>Teach AAI</strong><small>Answer questions AAI couldn’t</small></span><ChevronRight className="tj-ma-chev" size={17} aria-hidden="true"/></button>}
    </div>
    {aai.show && !aai.blocked && aai.onSound && aai.soundOn !== false && <>
      <p className="aais-plabel">Pop-up sound</p>
      <div className="tj-ma-group aais-plist" role="radiogroup" aria-label="Pop-up sound">{AAI_SOUND_LIST.map(item => <button key={item.id} type="button" role="radio" aria-checked={aai.sound === item.id} className="tj-ma-row aais-prow" onClick={() => pickSound(aai, item.id)}>
        <span className="tj-ma-copy"><strong>{item.name}{item.isDefault && <em className="aais-def">Default</em>}</strong><small>{item.hint}</small></span>
        <span className={`aais-radio${aai.sound === item.id ? ' is-on' : ''}`} aria-hidden="true"/>
      </button>)}</div>
    </>}
  </>;
}
