import { $, el } from '../assets/common.js';
import { payout } from '../export-invoice/logic.js';
import { inr } from '../msme-interest/logic.js';

const NAMES = ['Option A', 'Option B', 'Option C'];

for (const [i, name] of NAMES.entries()) {
  const input = (label, key, attrs = {}) => el('label', {}, label, el('input', { name: key, type: 'number', min: '0', step: 'any', ...attrs }));
  $('#options').append(el('fieldset', { class: 'card option' },
    el('legend', {}, name),
    el('label', {}, 'Provider name', el('input', { name: 'name', placeholder: ['My bank', 'Payment platform', 'Another platform'][i] })),
    input('Fee (% of amount)', 'feePct'),
    input('Fixed fee (in foreign currency)', 'feeFlat'),
    input('Exchange rate they give (₹ per unit)', 'rate', { placeholder: 'blank = mid-market' }),
    el('label', {}, el('input', { name: 'gstOnFee', type: 'checkbox', checked: true }), 'Add 18% GST on the fee'),
  ));
}

function render() {
  const amount = Number($('#amount').value);
  const mid = Number($('#mid').value);
  const rows = $('#rows');
  if (!(amount > 0 && mid > 0)) {
    $('#result').hidden = true;
    return;
  }
  const results = [...document.querySelectorAll('.option')].map((box, i) => {
    const get = (n) => box.querySelector(`[name=${n}]`);
    const opt = { feePct: get('feePct').value, feeFlat: get('feeFlat').value, rate: get('rate').value, gstOnFee: get('gstOnFee').checked };
    const used = opt.feePct !== '' || opt.feeFlat !== '' || opt.rate !== '';
    return used ? { name: get('name').value.trim() || NAMES[i], ...payout(amount, mid, opt) } : null;
  }).filter(Boolean).sort((a, b) => b.received - a.received);
  $('#result').hidden = !results.length;
  rows.replaceChildren(...results.map((r, i) => el('tr', {},
    el('td', {}, r.name + (i === 0 && results.length > 1 ? ' ★ best' : '')),
    el('td', { class: 'num' }, inr(r.received)),
    el('td', { class: 'num' }, inr(r.cost)),
    el('td', { class: 'num' }, `${r.costPct}%`),
  )));
}
document.querySelector('main').addEventListener('input', render);
