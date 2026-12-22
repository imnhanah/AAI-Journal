// Things AAI can do when asked: light/dark, themes by name, hide/show numbers, open pages.
// Each returns an answer block, or null when the question isn't an action.
import { AAI_GUIDE } from './aaiGuide.js';
import { bestMatch, normalise } from './aaiMatcher.js';

const titleCase = text => String(text || '').replace(/\b\w/g, letter => letter.toUpperCase());

export function parseAction(question) {
  const q = normalise(question);
  if (!q) return null;
  if (/\b(unblur|un blur|show (my |the )?(numbers|amounts|balances?|money)|privacy (mode )?off|stop (hiding|blurring))\b/.test(q)) return { type: 'privacy', hidden: false };
  if (/\b(blur|hide (my |the )?(numbers|amounts|balances?|money)|privacy mode|privacy on)\b/.test(q)) return { type: 'privacy', hidden: true };
  const mode = q.match(/\b(light|dark)( mode| theme)?\b/);
  if (mode && /\b(switch|change|turn|go|use|set|make|mode|put)\b/.test(q) && !/\btheme (to|called|named)\b/.test(q)) return { type: 'mode', mode: mode[1] };
  const theme = q.match(/\b(?:switch|change|set|use|apply)(?: the)?(?: theme| colou?rs?)?(?: over)? to (?:the )?([a-z][a-z ]{1,24}?)(?: theme| colou?rs?)?$/) || q.match(/\b(?:use|apply)(?: the)? ([a-z][a-z ]{1,24}?) theme\b/) || q.match(/\btheme (?:to|called|named) ([a-z][a-z ]{1,24})$/);
  if (theme) return { type: 'theme', name: theme[1].trim() };
  if (/^(please )?(take me to|go to|open|bring me to|show me the|navigate to|jump to)\b/.test(q) && !/\btheme\b/.test(q)) {
    const target = q.replace(/^(please )?(take me to|go to|open|bring me to|show me the|navigate to|jump to)\s*/, '');
    const hit = bestMatch(target, AAI_GUIDE.filter(entry => entry.page).map(entry => ({ ...entry, kind: 'guide' })), 2);
    return hit ? { type: 'open', page: hit.page, title: hit.title } : { type: 'open', page: null, target };
  }
  return null;
}

// handlers: { setMode(mode), themes: [{id,name}], setTheme(id) -> bool, setHidden(bool), openPage(page) -> bool }
export function runAction(action, handlers) {
  if (!action) return null;
  if (action.type === 'privacy') {
    handlers.setHidden?.(action.hidden);
    return action.hidden
      ? { mood: 'idle', lead: 'Done. Your numbers are hidden. Say “show numbers” to bring them back.', source: 'Action · privacy' }
      : { mood: 'idle', lead: 'Your numbers are showing again.', source: 'Action · privacy' };
  }
  if (action.type === 'mode') {
    handlers.setMode?.(action.mode);
    return { mood: 'win', lead: `Switched to ${action.mode} mode.`, source: 'Action · appearance' };
  }
  if (action.type === 'theme') {
    if (/^(light|dark)( mode)?$/.test(action.name)) { handlers.setMode?.(action.name.replace(' mode', '')); return { mood: 'win', lead: `Switched to ${action.name.replace(' mode', '')} mode.`, source: 'Action · appearance' }; }
    const name = normalise(action.name);
    const themes = handlers.themes || [];
    const hit = themes.find(theme => normalise(theme.name) === name || normalise(theme.id) === name) || themes.find(theme => normalise(theme.name).startsWith(name) && name.length >= 3);
    if (hit && handlers.setTheme?.(hit.id) !== false) return { mood: 'win', lead: `Switched to the ${hit.name} theme.`, source: 'Action · theme' };
    const page = bestMatch(action.name, AAI_GUIDE.filter(entry => entry.page && entry.id !== 'themes').map(entry => ({ ...entry, kind: 'guide' })), 4);
    if (page) return runAction({ type: 'open', page: page.page, title: page.title }, handlers);
    return { mood: 'calm', lead: `I can’t find a theme called “${titleCase(action.name)}”. Your themes are: ${themes.map(theme => theme.name).join(', ')}.`, source: 'Action · theme' };
  }
  if (action.type === 'open') {
    if (!action.page) return { mood: 'calm', lead: `I’m not sure which page “${action.target}” is. Try a page name like Goals, Trade Logs or Finance.`, source: 'Action · navigation' };
    const ok = handlers.openPage?.(action.page);
    return ok === false
      ? { mood: 'calm', lead: `${action.title} isn’t available for your account right now.`, source: 'Action · navigation' }
      : { mood: 'idle', lead: `Opening ${action.title}.`, source: 'Action · navigation' };
  }
  return null;
}
