import {useEffect, useLayoutEffect, useState} from 'react';

// Figures count up from zero to their value (900ms, ease-out), the same as the web Dashboard.
// It runs on first show and again whenever the value changes, such as switching account.
// The first render holds the real value, so nothing but a browser ever sees a zero.
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function useCountUp(target, duration = 900) {
  const finalValue = Number(target) || 0;
  const [shown, setShown] = useState(finalValue);
  useIsoLayoutEffect(() => {
    if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setShown(finalValue); return undefined; }
    let frame = 0;
    const started = performance.now();
    const tick = now => {
      const progress = Math.min(1, (now - started) / duration);
      setShown(progress >= 1 ? finalValue : finalValue * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    setShown(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [finalValue, duration]);
  return shown;
}
