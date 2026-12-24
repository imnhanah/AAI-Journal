// Themes come in light and dark pairs. A pair sets both saved palette ids at once,
// so the stored shape ({ light, dark }) and every member's current look stay as they are.
// Rose and Dreamy join the two palettes that only existed in one mode before.
export const THEME_PAIRS = [
  { id: 'default', name: 'Default', sub: 'Brand green', light: 'default', dark: 'default' },
  { id: 'calm', name: 'Calm', sub: 'Sage and moss', light: 'calm', dark: 'calm' },
  { id: 'focus', name: 'Focus', sub: 'Slate and blue hour', light: 'focus', dark: 'focus' },
  { id: 'warm', name: 'Warm', sub: 'Sandstone and ember', light: 'warm', dark: 'warm' },
  { id: 'rose', name: 'Rose', sub: 'Rose paper and signal', light: 'soft', dark: 'signal' },
  { id: 'dreamy', name: 'Dreamy', sub: 'Lilac and plum', light: 'dreamy', dark: 'soft' },
  { id: 'bold', name: 'Bold', sub: 'Iris and indigo', light: 'bold', dark: 'bold' },
  { id: 'fresh', name: 'Fresh', sub: 'Sea glass and ocean ink', light: 'fresh', dark: 'fresh' },
  { id: 'neutral', name: 'Neutral', sub: 'Graphite and smoke', light: 'neutral', dark: 'neutral' },
  { id: 'prestige', name: 'Prestige', sub: 'Gold ledger', light: 'prestige', dark: 'prestige', isNew: true },
  { id: 'volt', name: 'Volt', sub: 'Electric lime', light: 'volt', dark: 'volt', isNew: true },
  { id: 'ink', name: 'Ink', sub: 'True black and white', light: 'ink', dark: 'ink', isNew: true },
  { id: 'harbor', name: 'Harbor', sub: 'Navy and sky', light: 'harbor', dark: 'harbor', isNew: true },
  { id: 'orchid', name: 'Orchid', sub: 'Vivid orchid', light: 'orchid', dark: 'orchid', isNew: true },
  { id: 'wine', name: 'Wine', sub: 'Burgundy and rosé', light: 'wine', dark: 'wine', isNew: true },
  { id: 'sage', name: 'Sage', sub: 'Grey-green sage', light: 'sage', dark: 'sage' },
  { id: 'copper', name: 'Copper', sub: 'Toned-down copper', light: 'copper', dark: 'copper' },
  { id: 'slate', name: 'Slate', sub: 'Cool blue-grey', light: 'slate', dark: 'slate' },
  { id: 'mocha', name: 'Mocha', sub: 'Warm coffee brown', light: 'mocha', dark: 'mocha' },
  { id: 'dusk', name: 'Dusk', sub: 'Muted mauve-grey', light: 'dusk', dark: 'dusk' },
];
export const VISIBLE_THEMES = 9;

// The pair shown as selected: the one whose palette for the current mode is in use.
export function pairFor(palettes, mode = 'dark') {
  const key = mode === 'light' ? 'light' : 'dark';
  const id = palettes?.[key] || 'default';
  return THEME_PAIRS.find(pair => pair[key] === id) || THEME_PAIRS[0];
}

export const palettesFor = (pair, palettes = {}) => ({ ...palettes, light: pair.light, dark: pair.dark });
