import {useEffect, useRef} from 'react';

// Pages open on this year. Early in a new year that year is still empty, so a page shows the latest year
// that has records instead, until you pick a year yourself. Earlier years always stay in the year picker.
export function latestYearWith(records, current) {
  const years = (records || []).map(item => String(item?.date || '').slice(0, 4)).filter(year => /^\d{4}$/.test(year));
  if (!years.length || years.includes(String(current))) return current;
  const last = years.sort().pop();
  return typeof current === 'number' ? Number(last) : last;
}

export function useLatestYear(value, setValue, records, current) {
  const picked = useRef(false);
  const target = latestYearWith(records, current);
  useEffect(() => {
    if (!picked.current && String(value) === String(current) && String(target) !== String(current)) setValue(target);
  }, [target]); // eslint-disable-line react-hooks/exhaustive-deps
  return next => { picked.current = true; setValue(next); };
}

// Years that have records, plus the current year even when it is still empty. Oldest first, never past the current year.
export function dataYears(records, current) {
  const now = Number(current);
  return [...new Set([...(records || []).map(item => Number(String(item?.date || '').slice(0, 4))).filter(year => year >= 1990 && year <= now), now])].sort((a, b) => a - b);
}

// One step along the years that have data. Empty years are skipped. Returns null when there is nowhere to go.
// From "All" (no single year), back (‹) goes to the newest year with data.
export function stepYear(years, value, direction) {
  if (!years.length) return null;
  const year = Number(value);
  if (!Number.isFinite(year) || value === null || value === '' || value === 'All') return direction < 0 ? years[years.length - 1] : null;
  const found = direction < 0 ? [...years].reverse().find(item => item < year) : years.find(item => item > year);
  return found ?? null;
}
