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
