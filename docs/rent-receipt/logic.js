// Rent receipts and the HRA exemption (old tax regime).

export const METRO_CITIES = ['Mumbai', 'Delhi', 'Kolkata', 'Chennai', 'Bengaluru', 'Hyderabad', 'Pune', 'Ahmedabad'];

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// from/to are 'yyyy-mm'. Groups months into receipts of `every` months.
export function receiptPeriods(from, to, every = 1) {
  const parse = (s) => {
    const m = /^(\d{4})-(\d{2})$/.exec(s || '');
    return m && +m[2] >= 1 && +m[2] <= 12 ? +m[1] * 12 + +m[2] - 1 : null;
  };
  const a = parse(from);
  const b = parse(to);
  if (a === null || b === null || b < a || b - a >= 36) return [];
  const name = (i) => `${MONTHS[i % 12]} ${Math.floor(i / 12)}`;
  const out = [];
  for (let start = a; start <= b; start += every) {
    const end = Math.min(start + every - 1, b);
    out.push({
      label: start === end ? name(start) : `${name(start)} to ${name(end)}`,
      months: end - start + 1,
      year: Math.floor(end / 12),
      month: (end % 12) + 1,
    });
  }
  return out;
}

export function lastDay(year, month) {
  const d = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/**
 * Exempt HRA is the least of: HRA received; rent paid minus 10% of salary;
 * 50% of salary (listed cities) or 40% (elsewhere). Salary = basic + DA that counts for retirement.
 * All amounts are for the same period.
 */
export function hraExemption({ salary, hra, rent, metro }) {
  const limits = {
    received: Math.max(0, hra),
    rentOverTenth: Math.max(0, rent - 0.1 * salary),
    share: Math.max(0, salary * (metro ? 0.5 : 0.4)),
  };
  const exempt = Math.round(Math.min(...Object.values(limits)));
  return { ...limits, exempt, taxable: Math.max(0, Math.round(hra - exempt)) };
}

export const validPan = (s) => /^[A-Z]{5}\d{4}[A-Z]$/.test(s);
