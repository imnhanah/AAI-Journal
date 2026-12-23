import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');

// A tiny fake Web Audio, enough to count notes.
let started = 0;
const param = () => ({value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}});
const node = () => ({connect() {}, start() { started += 1; }, stop() {}, gain: param(), frequency: param(), Q: param()});
class FakeContext { constructor() { this.currentTime = 0; this.sampleRate = 8000; this.state = 'running'; this.destination = {}; }
  resume() {} createGain() { return node(); } createOscillator() { return node(); } createBiquadFilter() { return node(); } createBufferSource() { return node(); }
  createBuffer(_c, length) { return {getChannelData: () => new Float32Array(length)}; } }
const listeners = {};
globalThis.window = {AudioContext: FakeContext, addEventListener: (type, fn) => { listeners[type] = fn; }};
globalThis.document = {hidden: false};

const sounds = await import('./aai/aaiSounds.js');

test('four sounds, Soft bell is the default', () => {
  assert.deepEqual(sounds.AAI_SOUND_LIST.map(item => [item.id, item.name]), [['bell', 'Soft bell'], ['pluck', 'Gentle pluck'], ['air', 'Warm air chime'], ['greet', 'Greeting chime']]);
  assert.equal(sounds.AAI_SOUND_LIST.find(item => item.isDefault).id, 'bell');
  assert.equal(sounds.soundId('nope'), 'bell');
});

test('pop-up sound: silent until the page is tapped, then plays, never twice in 2 seconds, never when hidden or off', () => {
  sounds.setAAISoundPrefs({on: true, sound: 'pluck'});
  assert.equal(sounds.playPopSound(10_000), false); // not tapped yet: skipped silently
  listeners.pointerdown();
  started = 0;
  assert.equal(sounds.playPopSound(Date.now()), true);
  assert.ok(started > 0);
  assert.equal(sounds.playPopSound(Date.now() + 500), false); // within 2 seconds
  document.hidden = true;
  assert.equal(sounds.playPopSound(Date.now() + 5000), false);
  document.hidden = false;
  sounds.setAAISoundPrefs({on: false});
  assert.equal(sounds.playPopSound(Date.now() + 9000), false);
  sounds.setAAISoundPrefs({on: true});
  assert.equal(sounds.playPopSound(Date.now() + 9000), true);
});

test('settings preview plays the tapped sound', () => {
  started = 0;
  assert.equal(sounds.previewSound('air'), true);
  assert.ok(started > 0);
});

test('only AAI pop-ups play a sound; the chat stays silent; the choice saves to the profile', () => {
  const coach = read('./aai/AAICoach.jsx');
  assert.match(coach, /if \(shownKey\.current !== current\.key\) playPopSound\(\)/);
  const assistant = read('./aai/AAIAssistant.jsx');
  // Two pop-ups make a sound: the owner's notice and the urgent bubble beside AAI.
  assert.equal((assistant.match(/playPopSound\(/g) || []).length, 2);
  assert.match(assistant, /if \(notice && !open\) playPopSound\(\)/);
  assert.match(assistant, /if \(!open\) playPopSound\(\)/);
  const store = read('./aai/aaiTeachStore.js');
  assert.match(store, /updateUser\(\{ data: \{ aai_sound_on: value\.on, aai_sound: value\.sound \} \}\)/);
  const settings = read('./aai/AAIProfileSection.jsx');
  assert.match(settings, /<b>AAI sounds<\/b>/);
  assert.match(settings, /aais-plist/);
  assert.doesNotMatch(settings, /volume/i.test(settings) ? /type="range"/ : /type="range"/);
});
