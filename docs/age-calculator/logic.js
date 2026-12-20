// Age on a cut-off date, as exam notices count it. Dates are 'yyyy-mm-dd'.
import { parseDate, iso, addMonths } from '../msme-interest/logic.js';

const DAY = 86400000;

export function ageOn(dob, on) {
  const a = parseDate(dob);
  const b = parseDate(on);
  if (a === null || b === null || b < a) return null;
  const x = new Date(a);
  const y = new Date(b);
  let months = (y.getUTCFullYear() - x.getUTCFullYear()) * 12 + y.getUTCMonth() - x.getUTCMonth();
  if (addMonths(a, months) > b) months--;
  return { years: Math.floor(months / 12), months: months % 12, days: Math.round((b - addMonths(a, months)) / DAY) };
}

/**
 * Notices usually say "not below MIN and not above MAX years as on DATE", which they spell out as:
 * born not earlier than the day after (DATE - MAX years), and not later than the day after (DATE - MIN years).
 * Conventions differ by a day between notices, so the page shows the window for comparison.
 */
export function birthWindow(on, minAge, maxAge, relax = 0) {
  const b = parseDate(on);
  if (b === null || !(minAge >= 0) || !(maxAge >= minAge)) return null;
  return {
    earliest: iso(addMonths(b, -12 * (maxAge + relax)) + DAY),
    latest: iso(addMonths(b, -12 * minAge) + DAY),
  };
}

export function eligibility(dob, window) {
  if (parseDate(dob) === null || !window) return null;
  if (dob < window.earliest) return 'over';
  if (dob > window.latest) return 'under';
  return 'ok';
}
