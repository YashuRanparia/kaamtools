// Delayed-payment interest under sections 15 and 16 of the MSMED Act, 2006.
// All dates are 'yyyy-mm-dd' strings handled in UTC.

// RBI Bank Rate by effective date. Latest value: RBI notification of 4 Dec 2026
// https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=13777&Mode=0
export const BANK_RATES = [
  ['2023-02-08', 6.75],
  ['2025-02-07', 6.5],
  ['2025-04-09', 6.25],
  ['2025-06-06', 5.75],
  ['2025-12-05', 5.5],
  ['2026-10-07', 5.75],
  ['2026-12-04', 6.25],
];
export const RATES_CHECKED = '2026-12-21';

const DAY = 86400000;

export function parseDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  return new Date(t).toISOString().slice(0, 10) === s ? t : null;
}
export const iso = (t) => new Date(t).toISOString().slice(0, 10);

export function bankRateOn(t) {
  let rate = null;
  for (const [from, value] of BANK_RATES) {
    if (parseDate(from) <= t) rate = value;
  }
  return rate;
}

// n months after t, clamped to the end of shorter months.
export function addMonths(t, n) {
  const d = new Date(t);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + n;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return Date.UTC(y, m, Math.min(d.getUTCDate(), last));
}

// Days of credit allowed: agreed period capped at 45, or 15 with no written agreement.
export function creditDays(agreedDays) {
  if (agreedDays === null || agreedDays === undefined || agreedDays === '') return 15;
  return Math.min(Math.max(0, Math.floor(Number(agreedDays))), 45);
}

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * invoice: { number, amount, acceptedOn, agreedDays, payments: [{date, amount}] }
 * asOf: date up to which unpaid amounts earn interest (inclusive).
 * Interest accrues daily at 3 × the bank rate in force that day, is added to the balance
 * each month (monthly rests), and payments reduce principal.
 */
export function computeInvoice(invoice, asOf) {
  const amount = Number(invoice.amount);
  const accepted = parseDate(invoice.acceptedOn);
  const end = parseDate(asOf);
  if (!(amount > 0)) throw new Error('Invoice amount must be more than zero.');
  if (accepted === null) throw new Error('Enter the date goods or services were accepted.');
  if (end === null) throw new Error('Enter a valid "calculate up to" date.');
  if (invoice.agreedDays !== '' && invoice.agreedDays != null && !(Number(invoice.agreedDays) >= 0)) {
    throw new Error('Agreed credit days must be zero or more.');
  }
  const due = accepted + creditDays(invoice.agreedDays) * DAY;
  const start = due + DAY;

  const payments = (invoice.payments || []).map((p) => {
    const t = parseDate(p.date);
    if (t === null || !(Number(p.amount) > 0)) throw new Error('Each payment needs a valid date and an amount.');
    return { t, amount: Number(p.amount) };
  }).sort((a, b) => a.t - b.t);
  const totalPaid = payments.reduce((s, p) => s + p.amount, 0);
  if (totalPaid > amount + 0.005) throw new Error('Payments add up to more than the invoice amount.');

  let principal = amount;
  let next = 0;
  // Payments made on or before the due date carry no interest.
  while (next < payments.length && payments[next].t < start) principal -= payments[next++].amount;

  let capitalised = 0;
  let accrued = 0;
  let month = 1;
  let restAt = addMonths(start, month);
  let days = 0;
  if (principal > 0.005 && start <= end && bankRateOn(start) === null) {
    throw new Error(`Rates before ${BANK_RATES[0][0]} are not included in this calculator.`);
  }
  for (let t = start; t <= end; t += DAY) {
    if (principal <= 0.005) break; // interest stops once the principal is cleared
    if (t === restAt) {
      capitalised += accrued;
      accrued = 0;
      restAt = addMonths(start, ++month);
    }
    accrued += (principal + capitalised) * (3 * bankRateOn(t)) / 100 / 365;
    days++;
    while (next < payments.length && payments[next].t <= t) principal -= payments[next++].amount;
  }
  // Payments dated after the calculation date are ignored.
  const outstanding = Math.max(0, round2(principal));
  const interest = round2(capitalised + accrued);
  return {
    number: invoice.number || '',
    amount: round2(amount),
    acceptedOn: invoice.acceptedOn,
    dueDate: iso(due),
    interestFrom: iso(start),
    days,
    outstanding,
    interest,
    total: round2(outstanding + interest),
  };
}

export function computeAll(invoices, asOf) {
  const rows = invoices.map((inv) => computeInvoice(inv, asOf));
  const sum = (k) => round2(rows.reduce((s, r) => s + r[k], 0));
  return { rows, amount: sum('amount'), outstanding: sum('outstanding'), interest: sum('interest'), total: sum('total') };
}

// "2026-01-05, 5000" per line.
export function parsePayments(text) {
  return String(text || '').split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
    const [date, ...rest] = line.split(/[,\s]+/);
    return { date, amount: Number(rest.join('')) };
  });
}

export const inr = (n) => '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function demandLetter({ supplier, udyam, buyer, buyerAddress, result, asOf }) {
  // Only overdue invoices belong in a demand: late ones still unpaid, or paid late with interest due.
  const rows = result.rows.filter((r) => r.interest > 0);
  if (!rows.length) return 'No invoice is overdue on this date, so there is nothing to demand yet.';
  const sum = (k) => round2(rows.reduce((s, r) => s + r[k], 0));
  const due = { outstanding: sum('outstanding'), interest: sum('interest'), total: sum('total') };
  const lines = rows.map((r, i) =>
    `${i + 1}. Invoice ${r.number || '(no number)'} — accepted ${r.acceptedOn}, due ${r.dueDate}. Unpaid principal ${inr(r.outstanding)}, interest ${inr(r.interest)}.`);
  return `Date: ${asOf}

To:
${buyer || '[Buyer name]'}
${buyerAddress || '[Buyer address]'}

Subject: Demand for delayed payment with interest under the MSMED Act, 2006

Dear Sir/Madam,

We are ${supplier || '[Your business name]'}, a micro/small enterprise registered under Udyam Registration No. ${udyam || '[Udyam number]'}.

The following remains payable to us:

${lines.join('\n')}

Total principal outstanding: ${inr(due.outstanding)}
Interest up to ${asOf}: ${inr(due.interest)}
Total payable: ${inr(due.total)}

Section 15 of the Micro, Small and Medium Enterprises Development Act, 2006 requires payment by the agreed date, which cannot be more than 45 days from acceptance, or within 15 days where there is no written agreement. Section 16 makes a buyer who delays liable to pay compound interest with monthly rests at three times the bank rate notified by the Reserve Bank of India. This applies notwithstanding anything in any agreement. Under section 23, such interest is not allowed as a deduction in computing the buyer's income.

Please pay the total amount within 15 days of receiving this letter. Interest continues to accrue until payment. If payment is not received, we intend to file a reference before the Micro and Small Enterprises Facilitation Council under section 18 of the Act, through the MSME ODR portal, without further notice.

This letter is without prejudice to our other rights and remedies.

Yours faithfully,


Authorised signatory
${supplier || '[Your business name]'}`;
}
