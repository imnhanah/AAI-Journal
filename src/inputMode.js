// Focus rings are for people using a keyboard. After a mouse click or a tap the app opens panels
// and moves focus for you, and the browser can then draw a box around a button or tile that you
// never aimed at. This marks the page as "pointer" until the Tab or an arrow key is pressed.
const KEYS = key => key === 'Tab' || key.startsWith('Arrow');

export function installInputMode(root = typeof document === 'undefined' ? null : document) {
  if (!root) return () => {};
  const html = root.documentElement;
  html.dataset.tjInput = 'pointer';
  const pointer = () => { if (html.dataset.tjInput !== 'pointer') html.dataset.tjInput = 'pointer'; };
  const keyboard = event => { if (KEYS(event.key || '') && html.dataset.tjInput !== 'keyboard') html.dataset.tjInput = 'keyboard'; };
  root.addEventListener('pointerdown', pointer, true);
  root.addEventListener('keydown', keyboard, true);
  return () => { root.removeEventListener('pointerdown', pointer, true); root.removeEventListener('keydown', keyboard, true); };
}
