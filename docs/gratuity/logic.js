// Gratuity estimate under the Code on Social Security, 2020.
export const CEILING = 2000000;

// Wages: basic + DA, but never below half of total pay (the "50% rule").
export const gratuityWages = (basicDa, totalPay) => Math.max(basicDa, totalPay / 2);

/**
 * years/months: continuous service. type: 'permanent' | 'fixed'. ended: death or disablement.
 */
export function gratuity({ basicDa, totalPay = 0, years, months = 0, type = 'permanent', deathOrDisability = false }) {
  const wages = gratuityWages(basicDa, totalPay);
  const served = years + months / 12;
  const needed = type === 'fixed' ? 1 : 5;
  const eligible = deathOrDisability || served >= needed;
  const counted = years + (months > 6 ? 1 : 0);
  const full = Math.round((wages * 15 * counted) / 26);
  return { wages, counted, eligible, needed, amount: eligible ? Math.min(full, CEILING) : 0, capped: eligible && full > CEILING };
}
