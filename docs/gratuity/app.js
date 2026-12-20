import { $ } from '../assets/common.js';
import { gratuity } from './logic.js';

const money = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const n = (id) => Math.max(0, Number($(`#${id}`).value) || 0);

function render() {
  const ready = n('basic') > 0 && ($('#years').value !== '' || n('months') > 0);
  $('#result').hidden = !ready;
  if (!ready) return;
  const r = gratuity({
    basicDa: n('basic'), totalPay: n('total'), years: Math.floor(n('years')), months: Math.min(11, Math.floor(n('months'))),
    type: $('#type').value, deathOrDisability: $('#death').checked,
  });
  $('#amount').textContent = r.eligible ? money(r.amount) : 'Not yet eligible';
  $('#detail').textContent = r.eligible
    ? `Wages used ${money(r.wages)} × 15 ÷ 26 × ${r.counted} year(s).${r.capped ? ' Limited to the ₹20 lakh ceiling.' : ''}`
    : `You normally need ${r.needed} year(s) of continuous service.`;
}

document.querySelector('main').addEventListener('input', render);
render();
