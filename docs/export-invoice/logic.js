// Export-of-services invoice and payout-cost arithmetic.

export const ENDORSEMENTS = {
  lut: 'SUPPLY MEANT FOR EXPORT UNDER BOND OR LETTER OF UNDERTAKING WITHOUT PAYMENT OF INTEGRATED TAX',
  igst: 'SUPPLY MEANT FOR EXPORT ON PAYMENT OF INTEGRATED TAX',
  unregistered: '',
};

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export function invoiceTotals(items, mode, igstRate = 18) {
  const lines = items.map((i) => ({ ...i, amount: round2((Number(i.qty) || 0) * (Number(i.rate) || 0)) }));
  const subtotal = round2(lines.reduce((s, l) => s + l.amount, 0));
  const tax = mode === 'igst' ? round2(subtotal * (Number(igstRate) || 0) / 100) : 0;
  return { lines, subtotal, tax, total: round2(subtotal + tax) };
}

// Rule 46: serial number of at most 16 characters (letters, digits, "-" and "/").
export const validInvoiceNumber = (s) => /^[A-Za-z0-9\/-]{1,16}$/.test(s);

export const validGstin = (s) => /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(s);

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function under1000(n) {
  const parts = [];
  if (n >= 100) parts.push(`${ONES[Math.floor(n / 100)]} Hundred`);
  const r = n % 100;
  if (r >= 20) parts.push(TENS[Math.floor(r / 10)] + (r % 10 ? `-${ONES[r % 10]}` : ''));
  else if (r) parts.push(ONES[r]);
  return parts.join(' ');
}

export function amountInWords(amount, currency) {
  const cents = Math.round(amount * 100);
  let whole = Math.floor(cents / 100);
  const frac = cents % 100;
  if (!Number.isFinite(cents) || cents < 0 || whole >= 1e12) return '';
  const parts = [];
  for (const [size, name] of [[1e9, 'Billion'], [1e6, 'Million'], [1e3, 'Thousand']]) {
    if (whole >= size) {
      parts.push(`${under1000(Math.floor(whole / size))} ${name}`);
      whole %= size;
    }
  }
  if (whole) parts.push(under1000(whole));
  const words = parts.join(' ') || 'Zero';
  return `${currency} ${words}${frac ? ` and ${String(frac).padStart(2, '0')}/100` : ''} only`;
}

/**
 * What actually lands in your bank for one payout option.
 * option: { feePct, feeFlat (foreign currency), rate (INR per unit offered), gstOnFee }
 * GST at 18% is applied to the fee (converted to INR) when gstOnFee is true.
 */
export function payout(amount, midRate, option) {
  const fee = Math.min(amount, amount * (Number(option.feePct) || 0) / 100 + (Number(option.feeFlat) || 0));
  const rate = Number(option.rate) || midRate;
  const gst = option.gstOnFee ? fee * rate * 0.18 : 0;
  const received = round2(Math.max(0, (amount - fee) * rate - gst));
  const ideal = amount * midRate;
  const cost = round2(ideal - received);
  return { received, cost, costPct: ideal > 0 ? round2((cost / ideal) * 100) : 0 };
}
