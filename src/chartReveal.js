// Charts play their arrival motion (chartMotion.css) when they come into view, not while they
// are still below the fold. New charts are caught as the page renders them.
const SELECTOR = '[data-chart-line],[data-chart-area],[data-chart-bar],[data-chart-radar],[data-chart-ring],[data-chart-fill]';

export function installChartReveal(root = typeof document === 'undefined' ? null : document.body) {
  if (!root || typeof IntersectionObserver === 'undefined' || typeof MutationObserver === 'undefined') return () => {};
  const seen = new WeakSet();
  // A held fill sits at scaleX(0), which has no area to intersect, so its track is watched instead.
  const waiting = new Map();
  const io = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      for (const node of waiting.get(entry.target) || []) node.removeAttribute('data-cm-wait');
      waiting.delete(entry.target);
      io.unobserve(entry.target);
    }
  }, {rootMargin:'0px 0px -8% 0px'});
  const hold = node => {
    if (seen.has(node)) return;
    seen.add(node);
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * .92) return;
    node.setAttribute('data-cm-wait', '');
    const target = node.matches('[data-chart-fill]') && node.parentElement ? node.parentElement : node;
    if (!waiting.has(target)) { waiting.set(target, []); io.observe(target); }
    waiting.get(target).push(node);
  };
  let queued = [];
  let frame = 0;
  const flush = () => {
    frame = 0;
    const nodes = queued; queued = [];
    for (const node of nodes) {
      if (!node.isConnected) continue;
      if (node.matches?.(SELECTOR)) hold(node);
      node.querySelectorAll?.(SELECTOR).forEach(hold);
    }
  };
  const mo = new MutationObserver(records => {
    for (const record of records) record.addedNodes.forEach(node => { if (node.nodeType === 1) queued.push(node); });
    if (!frame && queued.length) frame = requestAnimationFrame(flush);
  });
  mo.observe(root, {childList:true, subtree:true});
  queued.push(root); frame = requestAnimationFrame(flush);
  return () => { mo.disconnect(); io.disconnect(); if (frame) cancelAnimationFrame(frame); };
}
