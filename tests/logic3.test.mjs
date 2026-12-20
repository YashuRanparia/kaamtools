import test from 'node:test';
import assert from 'node:assert/strict';
import { taxOnIncome, compare, breakEvenDeductions } from '../docs/income-tax/logic.js';
import { gratuity } from '../docs/gratuity/logic.js';
import { ageOn, birthWindow, eligibility } from '../docs/age-calculator/logic.js';
import { upiLink, validVpa } from '../docs/upi-qr/logic.js';
import { analyse } from '../docs/scam-check/logic.js';

test('new regime slabs, rebate and marginal relief', () => {
  assert.equal(taxOnIncome(1200000, 'new'), 0);
  assert.equal(taxOnIncome(1210000, 'new'), 10400); // relief: 10,000 + cess
  assert.equal(taxOnIncome(1600000, 'new'), 124800); // 1,20,000 + cess
  assert.equal(taxOnIncome(2400000, 'new'), 312000);
  assert.equal(taxOnIncome(3000000, 'new'), 499200);
});

test('old regime by age', () => {
  assert.equal(taxOnIncome(500000, 'old'), 0);
  assert.equal(taxOnIncome(1000000, 'old'), 117000);
  assert.equal(taxOnIncome(1000000, 'old', 'senior'), 114400);
  assert.equal(taxOnIncome(1000000, 'old', 'super'), 104000);
});

test('surcharge with marginal relief never makes extra income cost more than itself', () => {
  for (const regime of ['new', 'old']) {
    for (const t of [5000000, 10000000, 20000000, 50000000]) {
      const step = taxOnIncome(t + 1000, regime) - taxOnIncome(t, regime);
      assert.ok(step >= 0 && step <= 1041, `${regime} ${t}: ${step}`);
    }
  }
  // Well above 50 lakh the full 10% applies: tax on 60L new = 13,80,000 → ×1.1×1.04
  assert.equal(taxOnIncome(6000000, 'new'), Math.round(1380000 * 1.1 * 1.04));
});

test('salary comparison and break-even', () => {
  assert.equal(compare({ salary: 1275000 }).new.tax, 0);
  const d = breakEvenDeductions(1800000);
  assert.ok(compare({ salary: 1800000, deductions: d }).old.tax <= compare({ salary: 1800000 }).new.tax);
  assert.ok(compare({ salary: 1800000, deductions: d - 200 }).old.tax > compare({ salary: 1800000 }).new.tax);
  assert.equal(breakEvenDeductions(400000), 0);
});

test('gratuity', () => {
  assert.equal(gratuity({ basicDa: 26000, years: 10, months: 7 }).amount, 165000);
  assert.equal(gratuity({ basicDa: 20000, totalPay: 52000, years: 5 }).amount, 75000);
  assert.equal(gratuity({ basicDa: 26000, years: 4, months: 11 }).eligible, false);
  assert.equal(gratuity({ basicDa: 26000, years: 1, type: 'fixed' }).amount, 15000);
  assert.equal(gratuity({ basicDa: 26000, years: 2, deathOrDisability: true }).eligible, true);
  assert.equal(gratuity({ basicDa: 1000000, years: 30 }).amount, 2000000);
});

test('age and eligibility window', () => {
  assert.deepEqual(ageOn('2000-01-15', '2026-03-20'), { years: 26, months: 2, days: 5 });
  assert.deepEqual(ageOn('2000-02-29', '2001-02-28'), { years: 1, months: 0, days: 0 });
  assert.equal(ageOn('2027-01-01', '2026-01-01'), null);
  // "20 to 30 as on 01.07.2026: born not earlier than 02.07.1996 and not later than 02.07.2006"
  const w = birthWindow('2026-07-01', 20, 30);
  assert.deepEqual(w, { earliest: '1996-07-02', latest: '2006-07-02' });
  assert.equal(eligibility('1996-07-01', w), 'over');
  assert.equal(eligibility('1996-07-02', w), 'ok');
  assert.equal(eligibility('2006-07-03', w), 'under');
  assert.equal(birthWindow('2026-07-01', 20, 30, 3).earliest, '1993-07-02');
});

test('upi link', () => {
  assert.equal(upiLink({ vpa: 'a.b@okbank', name: 'A & B Store', amount: '10', note: 'tea' }), 'upi://pay?pa=a.b@okbank&pn=A%20%26%20B%20Store&am=10.00&cu=INR&tn=tea');
  assert.equal(upiLink({ vpa: 'bad' }), null);
  assert.ok(!validVpa('a@b c'));
});

test('scam patterns catch common frauds', () => {
  const high = [
    'This is CBI. A parcel in your name has drugs, you are under digital arrest. Do not tell anyone.',
    'Dear customer your electricity power will be disconnected tonight. Call immediately and install AnyDesk.',
    'Part time job! Earn Rs 3000 daily by rating hotels. Join t.co/abc',
    'Your SBI account will be blocked today. Update your KYC: http://bit.ly/x1',
    'Mom this is my new number, please send money urgently, I am at the hospital',
    'आपका खाता बंद हो जाएगा, तुरंत OTP बताएं',
    'You won a KBC lottery of 25 lakh. Pay processing fee to claim.',
  ];
  for (const m of high) assert.equal(analyse(m).level, 'high', `${m} → ${JSON.stringify(analyse(m).found.map((f) => f.id))}`);
});

test('scam check does not flag ordinary messages', () => {
  const calm = [
    '482913 is your OTP for login. Do not share this OTP with anyone.',
    'आपका OTP 482913 है। इसे OTP किसी को न बताएं।',
    'अपना पिन किसी के साथ साझा न करें।',
    'Aapka OTP 1234 hai. OTP kisi ko mat batana.',
    'OTP for txn is 9911. Never disclose it to anyone.',
    'Are we still meeting for lunch tomorrow at 1?',
    'Your order has been shipped and will arrive on Friday.',
    'Rs 500 debited from your account on 12-Dec. Available balance Rs 10,200.',
  ];
  for (const m of calm) assert.equal(analyse(m).level, 'none', `${m} → ${JSON.stringify(analyse(m).found.map((f) => f.id))}`);
  assert.equal(analyse('  ').level, 'empty');
});
