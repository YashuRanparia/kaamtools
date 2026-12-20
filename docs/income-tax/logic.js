// Income tax for a resident individual with salary income, tax year 2026-27.
// Sources (checked 21 Dec 2026): slabs, rebate, surcharge and cess as on
// https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1
// (shown there for AY 2026-27; the Finance Act 2026 is reported to have left them unchanged).
// Special-rate income (capital gains etc.) is not handled.

const L = 100000;

const SLABS = {
  new: [[4 * L, 0], [8 * L, 0.05], [12 * L, 0.1], [16 * L, 0.15], [20 * L, 0.2], [24 * L, 0.25], [Infinity, 0.3]],
  under60: [[2.5 * L, 0], [5 * L, 0.05], [10 * L, 0.2], [Infinity, 0.3]],
  senior: [[3 * L, 0], [5 * L, 0.05], [10 * L, 0.2], [Infinity, 0.3]],
  super: [[5 * L, 0], [10 * L, 0.2], [Infinity, 0.3]],
};

export const STANDARD_DEDUCTION = { new: 75000, old: 50000 };

function slabTax(income, slabs) {
  let tax = 0;
  let from = 0;
  for (const [to, rate] of slabs) {
    if (income <= from) break;
    tax += (Math.min(income, to) - from) * rate;
    from = to;
  }
  return tax;
}

function afterRebate(income, regime, age) {
  const tax = slabTax(income, regime === 'new' ? SLABS.new : SLABS[age]);
  if (regime === 'new') {
    if (income <= 12 * L) return Math.max(0, tax - 60000);
    return Math.min(tax, income - 12 * L); // marginal relief just above 12 lakh
  }
  return income <= 5 * L ? Math.max(0, tax - 12500) : tax;
}

function surchargeSteps(regime) {
  const steps = [[50 * L, 0.1], [100 * L, 0.15], [200 * L, 0.25]];
  if (regime === 'old') steps.push([500 * L, 0.37]);
  return steps;
}

function withSurcharge(income, regime, age) {
  const tax = afterRebate(income, regime, age);
  let total = tax;
  let previousRate = 0;
  for (const [threshold, rate] of surchargeSteps(regime)) {
    if (income <= threshold) break;
    // Marginal relief: crossing a threshold cannot cost more than the income above it.
    const atThreshold = afterRebate(threshold, regime, age) * (1 + previousRate);
    total = Math.min(tax * (1 + rate), atThreshold + (income - threshold));
    previousRate = rate;
  }
  return total;
}

export function taxOnIncome(taxable, regime, age = 'under60') {
  const income = Math.max(0, taxable);
  const beforeCess = withSurcharge(income, regime, age);
  return Math.round(beforeCess * 1.04);
}

export function compare({ salary, age = 'under60', deductions = 0 }) {
  const calc = (regime, extra) => {
    const taxable = Math.max(0, salary - STANDARD_DEDUCTION[regime] - extra);
    const tax = taxOnIncome(taxable, regime, age);
    return { taxable, tax, monthlyTakeHome: Math.round((salary - tax) / 12) };
  };
  return { new: calc('new', 0), old: calc('old', Math.max(0, deductions)) };
}

// Smallest old-regime deductions at which the old regime costs no more than the new one.
export function breakEvenDeductions(salary, age = 'under60') {
  const target = compare({ salary, age }).new.tax;
  const oldTax = (d) => compare({ salary, age, deductions: d }).old.tax;
  if (oldTax(0) <= target) return 0;
  let lo = 0;
  let hi = Math.max(0, salary);
  if (oldTax(hi) > target) return null;
  while (hi - lo > 100) {
    const mid = (lo + hi) / 2;
    if (oldTax(mid) <= target) hi = mid;
    else lo = mid;
  }
  return Math.ceil(hi / 100) * 100;
}
