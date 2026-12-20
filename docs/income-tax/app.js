import { $, el } from '../assets/common.js';
import { compare, breakEvenDeductions } from './logic.js';

const money = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const n = (id) => Math.max(0, Number($(`#${id}`).value) || 0);
const row = (cells) => el('tr', {}, ...cells.map((c, i) => el(i ? 'td' : 'th', { class: i ? 'num' : '' }, c)));

function render() {
  const salary = n('salary');
  $('#result').hidden = !salary;
  if (!salary) return;
  const age = $('#age').value;
  const deductions = Math.min(n('c80'), 150000) + Math.min(n('nps'), 50000) + Math.min(n('homeInterest'), 200000) + n('d80') + n('hra') + n('other');
  const r = compare({ salary, age, deductions });
  const diff = r.old.tax - r.new.tax;
  $('#verdict').textContent = diff === 0 ? 'Both regimes cost the same' : `${diff > 0 ? 'New' : 'Old'} regime saves ${money(Math.abs(diff))}`;
  $('#rows').replaceChildren(
    row(['', 'New regime', 'Old regime']),
    row(['Taxable income', money(r.new.taxable), money(r.old.taxable)]),
    row(['Tax + cess', money(r.new.tax), money(r.old.tax)]),
    row(['Monthly, after tax', money(r.new.monthlyTakeHome), money(r.old.monthlyTakeHome)]),
  );
  const even = breakEvenDeductions(salary, age);
  $('#even').textContent = r.new.tax === 0
    ? 'No tax is due under the new regime.'
    : even === null ? '' : `The old regime matches the new one only when your deductions (beyond the ₹50,000 standard deduction) reach about ${money(even)}. You entered ${money(deductions)}.`;
}

document.querySelector('main').addEventListener('input', render);
render();
