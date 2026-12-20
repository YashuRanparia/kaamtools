import test from 'node:test';
import assert from 'node:assert/strict';
import { kbRange, fitQuality, setJpegDpi, padJpeg, placeImage, cleanPaper, PRESETS } from '../docs/photo-resizer/logic.js';
import { computeInvoice, computeAll, addMonths, parseDate, iso, bankRateOn, creditDays, parsePayments, demandLetter } from '../docs/msme-interest/logic.js';
import { invoiceTotals, amountInWords, validInvoiceNumber, validGstin, payout } from '../docs/export-invoice/logic.js';

const near = (a, b, eps = 0.01) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);

// --- resizer
test('kb range is safe for both KB definitions', () => {
  for (const p of PRESETS) {
    const { min, max } = kbRange(p.minKB, p.maxKB);
    assert.ok(min >= p.minKB * 1024 && max <= p.maxKB * 1000 && min <= max, p.id);
  }
});

test('fitQuality picks the largest size under the limit', async () => {
  const encode = async (q) => new Uint8Array(Math.round(q * 1000));
  const fit = await fitQuality(encode, 500);
  assert.ok(fit.bytes.length <= 500 && fit.bytes.length >= 497);
  assert.equal(await fitQuality(encode, 10), null);
  assert.equal((await fitQuality(encode, 2000)).quality, 1);
});

const jpeg = () => new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9]);

function segments(b) {
  const out = [];
  let i = 2;
  while (b[i + 1] !== 0xd9) {
    assert.equal(b[i], 0xff);
    out.push(b[i + 1]);
    i += 2 + ((b[i + 2] << 8) | b[i + 3]);
  }
  assert.equal(i, b.length - 2);
  return out;
}

test('padJpeg reaches the target and keeps a valid segment structure', () => {
  for (const target of [23, 100, 10240, 65559, 200000]) {
    const out = padJpeg(jpeg(), target);
    assert.ok(out.length >= target && out.length <= target + 4, `${target} -> ${out.length}`);
    const s = segments(out);
    assert.equal(s[0], 0xe0);
    assert.ok(s.slice(1).every((m) => m === 0xfe));
  }
});

test('setJpegDpi writes density, adding a header if missing', () => {
  const out = setJpegDpi(jpeg(), 200);
  assert.deepEqual([...out.slice(13, 18)], [1, 0, 200, 0, 200]);
  const bare = setJpegDpi(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), 300);
  assert.deepEqual([...bare.slice(13, 18)], [1, 1, 44, 1, 44]);
  assert.deepEqual(segments(bare), [0xe0]);
  assert.throws(() => setJpegDpi(new Uint8Array([1, 2, 3]), 200));
});

test('placeImage always covers the frame', () => {
  const r = placeImage(1000, 500, 200, 230, 1, 9999, 9999);
  assert.ok(r.x <= 1e-9 && r.y <= 1e-9 && r.x + r.w >= 200 - 1e-9 && r.y + r.h >= 230 - 1e-9);
});

test('cleanPaper whitens light pixels only', () => {
  const d = new Uint8ClampedArray([200, 200, 200, 255, 50, 50, 50, 255]);
  cleanPaper(d, 160);
  assert.deepEqual([...d], [255, 255, 255, 255, 40, 40, 40, 255]);
});

// --- MSME
test('rates and dates', () => {
  assert.equal(bankRateOn(parseDate('2026-12-03')), 5.75);
  assert.equal(bankRateOn(parseDate('2026-12-04')), 6.25);
  assert.equal(bankRateOn(parseDate('2022-01-01')), null);
  assert.equal(iso(addMonths(parseDate('2026-01-31'), 1)), '2026-02-28');
  assert.equal(iso(addMonths(parseDate('2026-01-31'), 2)), '2026-03-31');
  assert.equal(parseDate('2026-02-30'), null);
  assert.equal(creditDays(''), 15);
  assert.equal(creditDays(90), 45);
  assert.equal(creditDays(0), 0);
});

const inv = (over) => ({ amount: 100000, acceptedOn: '2026-01-01', agreedDays: '', ...over });

test('due dates: 15 days default, 45 day cap', () => {
  assert.equal(computeInvoice(inv(), '2026-01-16').interest, 0);
  const r = computeInvoice(inv(), '2026-01-17');
  assert.equal(r.dueDate, '2026-01-16');
  assert.equal(r.days, 1);
  near(r.interest, 100000 * 0.165 / 365);
  assert.equal(computeInvoice(inv({ agreedDays: 120 }), '2026-03-01').dueDate, '2026-02-15');
});

test('monthly compounding', () => {
  // Bank rate 5.5% all through: start 17 Jan, two full months to 16 Mar.
  const r = computeInvoice(inv(), '2026-03-16');
  const m1 = 100000 * 0.165 * 31 / 365;
  const m2 = (100000 + m1) * 0.165 * 28 / 365;
  near(r.interest, m1 + m2);
});

test('rate change applies from its effective date', () => {
  const r = computeInvoice(inv({ acceptedOn: '2026-11-17' }), '2026-12-04');
  // due 2 Dec; 3 Dec at 17.25%, 4 Dec at 18.75%
  near(r.interest, 100000 * (0.1725 + 0.1875) / 365);
});

test('payments', () => {
  const onTime = computeInvoice(inv({ payments: [{ date: '2026-01-16', amount: 100000 }] }), '2026-06-01');
  assert.equal(onTime.total, 0);
  const late = computeInvoice(inv({ payments: [{ date: '2026-01-26', amount: 100000 }] }), '2026-06-01');
  assert.equal(late.days, 10);
  assert.equal(late.outstanding, 0);
  near(late.interest, 100000 * 0.165 * 10 / 365);
  const part = computeInvoice(inv({ payments: [{ date: '2026-01-21', amount: 60000 }] }), '2026-01-26');
  near(part.interest, (100000 * 5 + 40000 * 5) * 0.165 / 365);
  assert.equal(part.outstanding, 40000);
  const future = computeInvoice(inv({ payments: [{ date: '2026-07-01', amount: 100000 }] }), '2026-01-26');
  assert.equal(future.outstanding, 100000);
});

test('bad input is rejected', () => {
  assert.throws(() => computeInvoice(inv({ amount: 0 }), '2026-02-01'));
  assert.throws(() => computeInvoice(inv({ acceptedOn: '' }), '2026-02-01'));
  assert.throws(() => computeInvoice(inv({ acceptedOn: '2022-01-01' }), '2026-02-01'), /not included/);
  assert.throws(() => computeInvoice(inv({ agreedDays: -1 }), '2026-02-01'));
  assert.throws(() => computeInvoice(inv({ payments: [{ date: '2026-02-01', amount: 200000 }] }), '2026-03-01'));
  assert.throws(() => computeInvoice(inv({ payments: parsePayments('nonsense') }), '2026-03-01'));
});

test('letter carries totals', () => {
  assert.deepEqual(parsePayments('2026-02-01, 5000\n\n2026-03-01 100'), [{ date: '2026-02-01', amount: 5000 }, { date: '2026-03-01', amount: 100 }]);
  const result = computeAll([inv({ number: 'A1' }), inv({ number: 'A2' })], '2026-03-16');
  near(result.total, result.outstanding + result.interest);
  const text = demandLetter({ supplier: 'Acme', result, asOf: '2026-03-16' });
  assert.match(text, /₹2,00,000\.00/);
  assert.match(text, /Invoice A2/);
});

test('letter leaves out invoices that are not overdue', () => {
  const result = computeAll([inv({ number: 'OLD' }), inv({ number: 'NEW', acceptedOn: '2026-03-10' })], '2026-03-16');
  const text = demandLetter({ result, asOf: '2026-03-16' });
  assert.match(text, /Invoice OLD/);
  assert.doesNotMatch(text, /Invoice NEW/);
  assert.match(text, /Total principal outstanding: ₹1,00,000\.00/);
  const none = computeAll([inv({ acceptedOn: '2026-03-10' })], '2026-03-16');
  assert.match(demandLetter({ result: none, asOf: '2026-03-16' }), /nothing to demand/);
});

// --- invoice & payout
test('invoice totals by GST mode', () => {
  const items = [{ qty: '2', rate: '150.555' }, { qty: '1', rate: '10' }];
  assert.equal(invoiceTotals(items, 'lut').total, 311.11);
  const igst = invoiceTotals(items, 'igst', 18);
  assert.equal(igst.tax, 56);
  assert.equal(igst.total, 367.11);
});

test('words, numbers, ids', () => {
  assert.equal(amountInWords(0, 'USD'), 'USD Zero only');
  assert.equal(amountInWords(1234567.05, 'USD'), 'USD One Million Two Hundred Thirty-Four Thousand Five Hundred Sixty-Seven and 05/100 only');
  assert.equal(amountInWords(115, 'EUR'), 'EUR One Hundred Fifteen only');
  assert.ok(validInvoiceNumber('2026-27/001'));
  assert.ok(!validInvoiceNumber('X'.repeat(17)));
  assert.ok(!validInvoiceNumber('A 1'));
  assert.ok(validGstin('29ABCDE1234F1Z5'));
  assert.ok(!validGstin('123'));
});

test('payout', () => {
  const r = payout(1000, 90, { feePct: 1, feeFlat: 0, rate: 89, gstOnFee: true });
  near(r.received, 990 * 89 - 10 * 89 * 0.18);
  near(r.cost, 90000 - r.received);
  assert.equal(payout(1000, 90, {}).cost, 0);
  assert.equal(payout(10, 90, { feeFlat: 50, gstOnFee: true }).received, 0);
});
