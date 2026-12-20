import { $, el, todayISO } from '../assets/common.js';
import { receiptPeriods, lastDay, hraExemption, validPan } from './logic.js';
import { amountInWords } from '../export-invoice/logic.js';

const val = (id) => $(`#${id}`).value.trim();
const money = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

function receipts() {
  const rent = Number(val('rent')) || 0;
  const periods = receiptPeriods(val('from'), val('to'), Number(val('every')));
  const pan = val('landlordPan').toUpperCase();
  const warnings = [];
  if (val('from') && val('to') && !periods.length) warnings.push('Choose an end month on or after the start month, at most 36 months.');
  if (pan && !validPan(pan)) warnings.push('That PAN does not look valid.');
  if (rent * 12 > 100000 && !pan) warnings.push('Rent is above ₹1 lakh a year, so your employer will normally ask for the landlord’s PAN.');
  $('#warnings').textContent = warnings.join(' ');
  $('#warnings').hidden = !warnings.length;
  const ready = rent > 0 && periods.length > 0;
  $('#print').disabled = !ready;
  const cash = val('mode') === 'Cash';
  $('#receipts').replaceChildren(...(ready ? periods : []).map((p, i) => {
    const amount = rent * p.months;
    return el('div', { class: 'paper receipt' },
      el('h2', {}, 'RENT RECEIPT'),
      el('div', { class: 'cols' }, el('div', {}, `Receipt no. ${i + 1}`), el('div', {}, `Date: ${lastDay(p.year, p.month)}`)),
      el('p', {}, `Received from ${val('tenant') || '________'} the sum of ${money(amount)} (${amountInWords(amount, 'Rupees')}) by ${val('mode').toLowerCase()}, as rent for ${p.label}, for the property at ${val('address') || '________'}.`),
      el('div', { class: 'cols' },
        el('div', {}, el('div', {}, `Landlord: ${val('landlord') || '________'}`), pan ? el('div', {}, `PAN: ${pan}`) : null),
        el('div', { class: 'sign' }, cash && amount > 5000 ? el('div', { class: 'stamp' }, 'Revenue stamp') : null, el('div', {}, 'Landlord’s signature')),
      ),
    );
  }));
}

function exemption() {
  const n = (id) => Number($(`#${id}`).value) || 0;
  const ready = n('salary') > 0 && n('hra') > 0 && n('rentYear') > 0;
  $('#hraResult').hidden = !ready;
  if (!ready) return;
  const r = hraExemption({ salary: n('salary'), hra: n('hra'), rent: n('rentYear'), metro: $('#metro').value === 'yes' });
  $('#exempt').textContent = `${money(r.exempt)} exempt · ${money(r.taxable)} taxable`;
  $('#limits').textContent = `Least of: HRA received ${money(r.received)}; rent minus 10% of salary ${money(r.rentOverTenth)}; ${$('#metro').value === 'yes' ? '50%' : '40%'} of salary ${money(r.share)}.`;
}

const today = todayISO();
const year = Number(today.slice(0, 4)) - (Number(today.slice(5, 7)) < 4 ? 1 : 0);
$('#from').value = `${year}-04`;
$('#to').value = `${year + 1}-03`;
$('#receiptForm').addEventListener('input', receipts);
$('#hraForm').addEventListener('input', exemption);
$('#print').addEventListener('click', () => window.print());
receipts();
