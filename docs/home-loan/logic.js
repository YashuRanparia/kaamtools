// Reducing-balance loan arithmetic with monthly rests.

export function emi(principal, annualRate, months) {
  const r = annualRate / 1200;
  if (!(principal > 0) || !(months > 0)) return 0;
  if (r === 0) return principal / months;
  const f = (1 + r) ** months;
  return (principal * r * f) / (f - 1);
}

/**
 * Month-by-month repayment.
 * extraMonthly is added to every instalment; lumpSum is prepaid after instalment number lumpMonth
 * (0 = right away). Returns null if the payment never covers the interest.
 */
export function schedule(principal, annualRate, payment, { extraMonthly = 0, lumpSum = 0, lumpMonth = 0 } = {}) {
  const r = annualRate / 1200;
  let balance = principal;
  let interest = 0;
  let months = 0;
  const years = [];
  if (lumpMonth === 0) balance = Math.max(0, balance - lumpSum);
  if (balance > 0 && payment + extraMonthly <= balance * r) return null;
  while (balance > 0.005) {
    if (months >= 1200) return null;
    const due = balance * r;
    const paid = Math.min(balance + due, payment + extraMonthly);
    let principalPart = paid - due;
    balance -= principalPart;
    months++;
    if (months === lumpMonth) {
      const lump = Math.min(balance, lumpSum);
      balance -= lump;
      principalPart += lump;
    }
    interest += due;
    const y = Math.floor((months - 1) / 12);
    years[y] ||= { year: y + 1, principal: 0, interest: 0, balance: 0 };
    years[y].principal += principalPart;
    years[y].interest += due;
    years[y].balance = Math.max(0, balance);
  }
  return { months, interest, years };
}

// What a rate change does, both ways a lender can apply it.
export function rateChange(balance, oldRate, newRate, monthsLeft) {
  const oldEmi = emi(balance, oldRate, monthsLeft);
  const newEmi = emi(balance, newRate, monthsLeft);
  const before = schedule(balance, oldRate, oldEmi);
  const sameTenure = schedule(balance, newRate, newEmi);
  const sameEmi = schedule(balance, newRate, oldEmi);
  return { oldEmi, newEmi, before, sameTenure, sameEmi };
}

export const duration = (months) => {
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y ? `${y} yr` : '', m || !y ? `${m} mo` : ''].filter(Boolean).join(' ');
};
