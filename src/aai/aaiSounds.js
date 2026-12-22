// AAI pop-up sounds: a soft sound when AAI pops up by itself (greeting bubble, coach moments, owner notices).
// Never in the chat, never for anything outside AAI's own pop-ups. Web Audio only, no audio files.
// Follows the device volume (no volume control). Skips silently when sound isn't allowed yet.

export const AAI_SOUND_LIST = Object.freeze([
  { id: 'bell', name: 'Soft bell', hint: 'Two bright, gentle notes', isDefault: true },
  { id: 'pluck', name: 'Gentle pluck', hint: 'A light, quick pluck' },
  { id: 'air', name: 'Warm air chime', hint: 'Soft chime with a breath of air' },
  { id: 'greet', name: 'Greeting chime', hint: 'A slow, warm two-note hello' },
]);
export const DEFAULT_AAI_SOUND = 'bell';
export const soundId = value => AAI_SOUND_LIST.some(item => item.id === value) ? value : DEFAULT_AAI_SOUND;
export const MIN_GAP_MS = 2000;

let ctx, mg;
function ensure(){ if(!ctx){ ctx=new (window.AudioContext||window.webkitAudioContext)(); mg=ctx.createGain(); mg.gain.value=0.4; mg.connect(ctx.destination);} ctx.resume(); }
function note(f,at,peak,len,type='sine'){ const t=ctx.currentTime+at,o=ctx.createOscillator(),g=ctx.createGain(); o.type=type; o.frequency.value=f; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(peak,t+.015); g.gain.exponentialRampToValueAtTime(.0001,t+len); o.connect(g); g.connect(mg); o.start(t); o.stop(t+len+.05); }
const AAI_SOUNDS = {
  bell:  ()=>{ note(659.25,0,.11,.42); note(1318.5,0,.025,.25); note(987.77,.09,.09,.4); note(1975.5,.09,.018,.2); },
  pluck: ()=>{ note(523.25,0,.14,.3,'triangle'); note(2093,0,.03,.05); note(783.99,.1,.12,.32,'triangle'); note(3136,.1,.02,.05); },
  air:   ()=>{ const lp=ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=2400; lp.connect(mg); const t=ctx.currentTime;
           [[783.99,0],[1174.66,.06],[787,0]].forEach(([f,d])=>{ const o=ctx.createOscillator(),g=ctx.createGain(); o.type='sine'; o.frequency.value=f; g.gain.setValueAtTime(0,t+d); g.gain.linearRampToValueAtTime(.07,t+d+.06); g.gain.exponentialRampToValueAtTime(.0001,t+d+.46); o.connect(g); g.connect(lp); o.start(t+d); o.stop(t+d+.5); });
           const n=ctx.createBuffer(1,ctx.sampleRate*.4,ctx.sampleRate), d=n.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*(1-i/d.length);
           const src=ctx.createBufferSource(),bp=ctx.createBiquadFilter(),ng=ctx.createGain(); src.buffer=n; bp.type='bandpass'; bp.frequency.value=3000; bp.Q.value=.8;
           ng.gain.setValueAtTime(0,t); ng.gain.linearRampToValueAtTime(.012,t+.05); ng.gain.exponentialRampToValueAtTime(.0001,t+.4); src.connect(bp); bp.connect(ng); ng.connect(mg); src.start(t); },
  greet: ()=>{ note(659.25,0,.06,1.6); note(987.77,.16,.06,1.6); }
};

// The member's choice, set by the journal from their profile.
const prefs = { on: true, sound: DEFAULT_AAI_SOUND };
export function setAAISoundPrefs({ on, sound } = {}) {
  if (on !== undefined) prefs.on = on !== false;
  if (sound !== undefined) prefs.sound = soundId(sound);
}
export const aaiSoundPrefs = () => ({ ...prefs });

// Browsers block sound until the page has been tapped once.
let tapped = false;
if (typeof window !== 'undefined') {
  const mark = () => { tapped = true; };
  window.addEventListener('pointerdown', mark, { capture: true, passive: true });
  window.addEventListener('keydown', mark, { capture: true });
}
const allowed = () => {
  if (typeof window === 'undefined' || !(window.AudioContext || window.webkitAudioContext)) return false;
  const activation = typeof navigator !== 'undefined' ? navigator.userActivation : null;
  return tapped || !!activation?.hasBeenActive;
};

let lastPlayed = 0;
function play(id) {
  try {
    ensure();
    if (ctx.state === 'closed') return false;
    AAI_SOUNDS[soundId(id)]();
    lastPlayed = Date.now();
    return true;
  } catch { return false; }
}

// Called only when AAI pops up by itself. Returns true when a sound played.
export function playPopSound(now = Date.now()) {
  if (!prefs.on) return false;
  if (typeof document !== 'undefined' && document.hidden) return false;
  if (now - lastPlayed < MIN_GAP_MS) return false;
  if (!allowed()) return false;
  return play(prefs.sound);
}

// Settings: tapping a sound plays it so the member can hear it (that tap is the permission).
export function previewSound(id) {
  tapped = true;
  return play(id);
}
