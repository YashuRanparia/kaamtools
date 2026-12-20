import { $, el, todayISO } from '../assets/common.js';
import { BANK_RATES, RATES_CHECKED, computeAll, parsePayments, demandLetter, inr } from './logic.js';

let count = 0;

function addInvoice() {
  count++;
  const field = (label, name, attrs) => el('label', {}, label, el('input', { name, ...attrs }));
  const box = el('fieldset', { class: 'card invoice' },
    el('legend', {}, `Invoice ${count}`),
    el('div', { class: 'grid' },
      field('Invoice number', 'number', { placeholder: 'INV-001' }),
      field('Invoice amount (₹)', 'amount', { type: 'number', min: '0', step: '0.01' }),
      field('Goods/services accepted on', 'acceptedOn', { type: 'date' }),
      field('Credit days agreed in writing (blank = none)', 'agreedDays', { type: 'number', min: '0', step: '1' }),
    ),
    el('label', {}, 'Part payments received (optional, one per line: yyyy-mm-dd, amount)', el('textarea', { name: 'payments', rows: '2', placeholder: '2026-09-15, 20000' })),
    el('div', { class: 'row' }, el('button', { type: 'button', class: 'ghost', onclick: () => { if (document.querySelectorAll('.invoice').length > 1) box.remove(); } }, 'Remove')),
  );
  $('#invoices').append(box);
}

function readInvoices() {
  return [...document.querySelectorAll('.invoice')].map((box) => {
    const v = (n) => box.querySelector(`[name=${n}]`).value.trim();
    return { number: v('number'), amount: v('amount'), acceptedOn: v('acceptedOn'), agreedDays: v('agreedDays'), payments: parsePayments(v('payments')) };
  });
}

function calculate() {
  $('#error').textContent = '';
  let result;
  const asOf = $('#asOf').value;
  try {
    result = computeAll(readInvoices(), asOf);
  } catch (err) {
    $('#output').hidden = true;
    $('#error').textContent = err.message;
    return;
  }
  $('#total').textContent = inr(result.total);
  $('#split').textContent = `Principal ${inr(result.outstanding)} + interest ${inr(result.interest)}, up to ${asOf}`;
  $('#rows').replaceChildren(...result.rows.map((r) => el('tr', {},
    el('td', {}, r.number || '—'),
    el('td', {}, r.dueDate),
    el('td', { class: 'num' }, String(r.days)),
    el('td', { class: 'num' }, inr(r.outstanding)),
    el('td', { class: 'num' }, inr(r.interest)),
  )));
  $('#letter').value = demandLetter({
    supplier: $('#supplier').value.trim(), udyam: $('#udyam').value.trim(),
    buyer: $('#buyer').value.trim(), buyerAddress: $('#buyerAddress').value.trim(), result, asOf,
  });
  $('#output').hidden = false;
}

$('#asOf').value = todayISO();
$('#add').addEventListener('click', addInvoice);
$('#calc').addEventListener('click', calculate);
$('#copy').addEventListener('click', async () => {
  await navigator.clipboard.writeText($('#letter').value);
  $('#copy').textContent = 'Copied';
  setTimeout(() => { $('#copy').textContent = 'Copy letter'; }, 1500);
});
window.addEventListener('beforeprint', () => { $('#letterPrint').textContent = $('#letter').value; });
$('#print').addEventListener('click', () => window.print());
$('#rates').replaceChildren(...[...BANK_RATES].reverse().map(([from, rate]) => el('tr', {},
  el('td', {}, from), el('td', { class: 'num' }, `${rate.toFixed(2)}%`), el('td', { class: 'num' }, `${(rate * 3).toFixed(2)}%`))));
$('#checked').textContent = RATES_CHECKED;
addInvoice();
