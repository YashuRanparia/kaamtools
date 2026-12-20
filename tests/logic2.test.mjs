import test from 'node:test';
import assert from 'node:assert/strict';
import { emi, schedule, rateChange, duration } from '../docs/home-loan/logic.js';
import { receiptPeriods, lastDay, hraExemption, validPan } from '../docs/rent-receipt/logic.js';
import { makePdf, fitPdf, STEPS } from '../docs/image-to-pdf/logic.js';

const near = (a, b, eps = 1) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);

test('emi matches the standard formula', () => {
  near(emi(1000000, 12, 12), 88848.79, 0.01);
  assert.equal(emi(1200, 0, 12), 100);
});

test('schedule repays exactly in the tenure', () => {
  const e = emi(5000000, 8.5, 240);
  const s = schedule(5000000, 8.5, e);
  assert.equal(s.months, 240);
  near(s.interest, e * 240 - 5000000);
  near(s.years.reduce((a, y) => a + y.principal, 0), 5000000);
});

test('rate hike and prepayment', () => {
  const r = rateChange(4000000, 7.75, 8.5, 216);
  assert.ok(r.newEmi > r.oldEmi && r.sameEmi.months > 216 && r.sameEmi.interest > r.sameTenure.interest);
  assert.equal(r.sameTenure.months, 216);
  const lump = schedule(4000000, 8.5, r.newEmi, { lumpSum: 500000 });
  const extra = schedule(4000000, 8.5, r.newEmi, { extraMonthly: 5000 });
  assert.ok(lump.months < 216 && extra.months < 216);
  assert.equal(schedule(100000, 12, 500), null);
  assert.equal(schedule(100000, 12, 9000, { lumpSum: 200000 }).months, 0);
  assert.equal(duration(25), '2 yr 1 mo');
  assert.equal(duration(24), '2 yr');
  assert.equal(duration(0), '0 mo');
});

test('receipt periods', () => {
  assert.equal(receiptPeriods('2026-04', '2027-03').length, 12);
  const q = receiptPeriods('2026-04', '2027-02', 3);
  assert.deepEqual(q.map((p) => p.months), [3, 3, 3, 2]);
  assert.equal(q[3].label, 'January 2027 to February 2027');
  assert.equal(lastDay(2028, 2), '2028-02-29');
  assert.deepEqual(receiptPeriods('2027-01', '2026-01'), []);
  assert.deepEqual(receiptPeriods('', '2026-01'), []);
});

test('hra exemption takes the least limit', () => {
  const a = { salary: 600000, hra: 240000, rent: 180000 };
  assert.equal(hraExemption({ ...a, metro: true }).exempt, 120000);
  assert.equal(hraExemption({ ...a, rent: 600000, metro: false }).exempt, 240000);
  assert.equal(hraExemption({ ...a, rent: 600000, hra: 400000, metro: false }).taxable, 160000);
  assert.equal(hraExemption({ ...a, rent: 30000 }).exempt, 0);
  assert.ok(validPan('ABCDE1234F') && !validPan('ABC'));
});

test('pdf structure: xref offsets point at their objects', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const pdf = makePdf([{ jpeg, width: 100, height: 200 }, { jpeg, width: 300, height: 100 }]);
  const text = Buffer.from(pdf).toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4') && text.endsWith('%%EOF\n'));
  const at = Number(/startxref\n(\d+)/.exec(text)[1]);
  assert.ok(text.slice(at).startsWith('xref'));
  const rows = [...text.slice(at).matchAll(/(\d{10}) 00000 n/g)];
  assert.equal(rows.length, 8);
  rows.forEach((m, i) => assert.ok(text.slice(Number(m[1])).startsWith(`${i + 1} 0 obj`), `object ${i + 1}`));
  assert.match(text, /\/Count 2/);
  assert.throws(() => makePdf([]));
});

test('fitPdf steps down until it fits', async () => {
  const build = async (s, q) => new Uint8Array(Math.round(s * q * 1000));
  assert.equal((await fitPdf(build, 0)).bytes.length, 900);
  assert.ok((await fitPdf(build, 500)).bytes.length <= 500);
  const none = await fitPdf(build, 10);
  assert.equal(none.fits, false);
  assert.equal(none.bytes.length, Math.round(STEPS.at(-1)[0] * STEPS.at(-1)[1] * 1000));
});
