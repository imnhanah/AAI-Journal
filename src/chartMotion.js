// Only presentation changes: the data, final geometry and tooltips are intact.
export const CHART_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
// Layout changes (opening or closing the sidebar) resize every chart. Replaying their motion then
// re-renders the whole page for about a second, so charts drawn in that window skip it.
let pausedUntil = 0;
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
export function pauseChartMotion(ms = 1500) { pausedUntil = Math.max(pausedUntil, now() + ms); }
export function getChartAnimation(kind, reducedMotion = typeof window !== 'undefined' && window.matchMedia?.(CHART_MOTION_QUERY).matches) {
  return {
    isAnimationActive: !reducedMotion && now() >= pausedUntil,
    animationBegin: 0,
    animationDuration: kind === 'line' ? 700 : 500,
    animationEasing: 'ease-out',
  };
}
