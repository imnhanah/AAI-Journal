import React, {useLayoutEffect, useRef, useState} from 'react';
import {Eye, EyeOff} from 'lucide-react';
import {maskMoneyText} from './displayPreferences';
import './balancePrivacy.css';

// A screen-sharing preference belongs to the current login on this device.
export function useAmountVisibility(userId, profileDefault) {
  const key = 'aaicorefx:blur-amounts:' + userId;
  const [choice, setChoice] = useState(() => ({key, hidden: readPreference(key, null)}));
  const hidden = choice?.key === key ? (choice.hidden ?? profileDefault) : readPreference(key, profileDefault);
  useLayoutEffect(() => {
    const sync = event => {
      if (event.key === key || event.key === null) setChoice({key, hidden: readPreference(key, null)});
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [key]);
  return [hidden, () => {
    setChoice({key, hidden: !hidden});
    try { localStorage.setItem(key, String(!hidden)); } catch { /* Session only. */ }
  }];
}

function readPreference(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    if (value === 'true' || value === 'false') return value === 'true';
  } catch { /* Fall back to the existing profile preference. */ }
  return fallback;
}

export function BalancePrivacyButton({hidden, onToggle}) {
  const Icon = hidden ? EyeOff : Eye;
  return <button type="button" className="tj-amount-toggle" aria-label="Blur trade amounts"
    aria-pressed={hidden} title={hidden ? 'Show trade amounts' : 'Blur trade amounts'} onClick={onToggle}>
    <Icon size={18} aria-hidden="true"/>
  </button>;
}

// Mask only the rendered presentation, never account data, form values, export
// payloads or calculation formatters. Portalled dialogs inside the root and
// dynamically inserted chart tooltips are included by the observer.
export function installBalancePrivacy(root) {
  const originals = new WeakMap();
  const attributes = new WeakMap();
  const fields = new WeakMap();

  // Only blur standalone figures. In sentences the existing inline mask keeps
  // the surrounding labels, counts and percentages legible.
  const styleAmount = el => {
    if (!el) return;
    const standalone = el.childNodes.length === 1 && el.firstChild.nodeType === 3 &&
      /^[^0-9\s]{0,3}••••$/.test(el.firstChild.nodeValue.trim());
    if (standalone) {
      el.classList.add('tj-blurred-amount');
    } else if (el.classList.contains('tj-blurred-amount')) el.classList.remove('tj-blurred-amount');
  };
  const maskNode = node => {
    if (node.nodeType === 3 && !node.parentElement?.closest('script,style,textarea,select,option,[contenteditable=true]')) {
      const masked = maskMoneyText(node.nodeValue);
      if (masked !== node.nodeValue) { originals.set(node, {original: node.nodeValue, masked}); node.nodeValue = masked; }
      styleAmount(node.parentElement);
    }
    if (node.nodeType !== 1) return;
    for (const name of ['title', 'aria-label', 'alt']) {
      const value = node.getAttribute(name); if (!value) continue;
      const masked = maskMoneyText(value);
      if (masked !== value) {
        const saved = attributes.get(node) || new Map(); saved.set(name, {original: value, masked}); attributes.set(node, saved); node.setAttribute(name, masked);
      }
    }
    const label = node.getAttribute('aria-label') || node.closest('.tj-field')?.querySelector('.tj-field-label')?.textContent || node.closest('label')?.textContent || '';
    const monetaryInput = node.matches('input') && (node.closest('.tj-settings-unit-prefix') || (!/%|percentage|allocation|pips/i.test(label) && /balance|capital|commission|swap|amount|savings target|breakeven cap|loss cap|profit target|P&L|PnL|gross profit|net profit|\((USD|EUR|GBP|GHS)\)/i.test(label)));
    if (monetaryInput) {
      if (!fields.has(node)) fields.set(node, {hidden: node.getAttribute('aria-hidden'), tab: node.getAttribute('tabindex')});
      node.classList.add('tj-private-money-input'); node.setAttribute('aria-hidden', 'true'); node.setAttribute('tabindex', '-1');
    }
  };
  const restore = node => {
    const original = originals.get(node);
    if (original && node.nodeValue === original.masked) node.nodeValue = original.original;
    if (node.nodeType !== 1) return;
    node.classList.remove('tj-blurred-amount');
    attributes.get(node)?.forEach(({original, masked}, name) => {
      if (node.getAttribute(name) === masked) node.setAttribute(name, original);
    });
    const field = fields.get(node);
    if (field) {
      node.classList.remove('tj-private-money-input');
      for (const [name, value] of [['aria-hidden', field.hidden], ['tabindex', field.tab]]) {
        if (value === null) node.removeAttribute(name);
        else node.setAttribute(name, value);
      }
    }
    node.childNodes.forEach(restore);
  };
  const scan = node => { maskNode(node); for (const child of node.childNodes || []) scan(child); };
  root.classList.add('tj-money-private'); scan(root);
  const observer = new MutationObserver(records => {
    observer.disconnect();
    for (const record of records) {
      if (record.type === 'childList') {
        record.removedNodes.forEach(node => { if (!root.contains(node)) restore(node); });
        record.addedNodes.forEach(scan);
        styleAmount(record.target);
      }
      else maskNode(record.target);
    }
    observer.observe(root, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:['title','aria-label','alt','value']});
  });
  observer.observe(root, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:['title','aria-label','alt','value']});
  return () => {
    observer.disconnect(); root.classList.remove('tj-money-private');
    restore(root);
  };
}
export function useBalancePrivacy(enabled, rootRef) {
  // Keep the observer through normal renders, including live price updates.
  const active = useRef(null);
  useLayoutEffect(() => {
    const root = enabled ? rootRef.current : null;
    if (active.current?.root === root) return;
    active.current?.dispose();
    active.current = root ? {root, dispose: installBalancePrivacy(root)} : null;
  });
  useLayoutEffect(() => () => {
    active.current?.dispose();
    active.current = null;
  }, []);
}
