import { $, el, todayISO } from '../assets/common.js';
import { ENDORSEMENTS, invoiceTotals, validInvoiceNumber, validGstin, amountInWords } from './logic.js';

const PROFILE = ['supplier', 'supplierAddress', 'gstin', 'pan', 'lut', 'bank'];
const KEY = 'kaamtools.invoiceProfile';

function addItem() {
  const input = (name, attrs) => el('input', { name, ...attrs, oninput: render });
  const row = el('div', { class: 'grid item' },
    el('label', {}, 'Description', input('desc', { placeholder: 'Software development services' })),
    el('label', {}, 'SAC code', input('sac', { placeholder: '998314', inputmode: 'numeric' })),
    el('label', {}, 'Quantity', input('qty', { type: 'number', min: '0', step: 'any', value: '1' })),
    el('label', {}, 'Rate', input('rate', { type: 'number', min: '0', step: 'any' })),
    el('div', { class: 'row' }, el('button', { type: 'button', class: 'ghost', onclick: () => { if (document.querySelectorAll('.item').length > 1) { row.remove(); render(); } } }, 'Remove line')),
  );
  $('#items').append(row);
}

const val = (id) => $(`#${id}`).value.trim();
const money = (n) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const block = (title, ...lines) => el('div', {}, el('strong', {}, title), ...lines.filter(Boolean).map((l) => el('div', { class: 'pre' }, l)));

function render() {
  const mode = val('mode');
  const currency = val('currency');
  const items = [...document.querySelectorAll('.item')].map((row) => Object.fromEntries(
    [...row.querySelectorAll('input')].map((i) => [i.name, i.value.trim()])));
  const t = invoiceTotals(items, mode, val('igstRate'));

  const warnings = [];
  if (val('invoiceNo') && !validInvoiceNumber(val('invoiceNo'))) warnings.push('Invoice number: use at most 16 letters, digits, "-" or "/".');
  if (mode !== 'unregistered' && val('gstin') && !validGstin(val('gstin').toUpperCase())) warnings.push('That GSTIN does not look valid.');
  if (mode !== 'unregistered' && !val('gstin')) warnings.push('A GST invoice needs your GSTIN.');
  if (mode === 'lut' && !val('lut')) warnings.push('Add your LUT reference (ARN) for this financial year.');
  $('#warnings').textContent = warnings.join(' ');
  $('#warnings').hidden = !warnings.length;
  $('#lutRow').hidden = mode !== 'lut';
  $('#igstRow').hidden = mode !== 'igst';

  const rate = Number(val('fx'));
  const summary = [['Subtotal', t.subtotal]];
  if (mode === 'lut') summary.push(['IGST (export under LUT)', 0]);
  if (mode === 'igst') summary.push([`IGST @ ${val('igstRate') || 0}%`, t.tax]);
  summary.push([`Total (${currency})`, t.total]);

  const parts = [
    el('h2', {}, mode === 'unregistered' ? 'INVOICE' : 'TAX INVOICE'),
    el('div', { class: 'cols' },
      block(val('supplier') || 'Your name', val('supplierAddress'), mode !== 'unregistered' && val('gstin') ? `GSTIN: ${val('gstin').toUpperCase()}` : '', val('pan') ? `PAN: ${val('pan').toUpperCase()}` : ''),
      block(`Invoice ${val('invoiceNo') || '—'}`, `Date: ${val('date')}`, val('dueDate') ? `Due: ${val('dueDate')}` : '', `Currency: ${currency}`),
    ),
    el('div', { class: 'cols' },
      block('Bill to', val('client') || 'Client name', val('clientAddress')),
      block('Supply details', `Country of destination: ${val('country') || '—'}`, mode !== 'unregistered' ? 'Place of supply: Outside India' : ''),
    ),
    el('div', { class: 'scroll' }, el('table', {},
      el('thead', {}, el('tr', {}, ...['Description', 'SAC', 'Qty', 'Rate', 'Amount'].map((h, i) => el('th', { class: i > 1 ? 'num' : '' }, h)))),
      el('tbody', {}, ...t.lines.map((l) => el('tr', {},
        el('td', {}, l.desc || '—'), el('td', {}, l.sac || ''), el('td', { class: 'num' }, l.qty || '0'),
        el('td', { class: 'num' }, money(Number(l.rate) || 0)), el('td', { class: 'num' }, money(l.amount))))),
      el('tfoot', {}, ...summary.map(([k, v]) => el('tr', {}, el('th', { colspan: '4', class: 'num' }, k), el('td', { class: 'num' }, money(v))))),
    )),
    el('p', {}, amountInWords(t.total, currency)),
    rate > 0 && currency !== 'INR' ? el('p', {}, `Exchange rate: 1 ${currency} = ₹${rate}. Value in INR: ₹${(t.total * rate).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`) : null,
    ENDORSEMENTS[mode] ? el('p', {}, el('strong', {}, ENDORSEMENTS[mode])) : null,
    mode === 'lut' && val('lut') ? el('p', {}, `LUT ARN: ${val('lut')}`) : null,
    val('bank') ? block('Payment details', val('bank')) : null,
    el('p', {}, el('br'), el('br'), 'Authorised signatory'),
  ];
  $('#paper').replaceChildren(...parts.filter(Boolean));
}

function loadProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    for (const id of PROFILE) if (typeof saved[id] === 'string') $(`#${id}`).value = saved[id];
  } catch { /* storage blocked or corrupt: start empty */ }
}

function saveProfile() {
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(PROFILE.map((id) => [id, val(id)]))));
  } catch { /* storage blocked */ }
}

$('#date').value = todayISO();
loadProfile();
addItem();
$('#addItem').addEventListener('click', () => { addItem(); render(); });
$('#form').addEventListener('input', () => { saveProfile(); render(); });
$('#print').addEventListener('click', () => window.print());
$('#forget').addEventListener('click', () => {
  try { localStorage.removeItem(KEY); } catch { /* nothing stored */ }
  for (const id of PROFILE) $(`#${id}`).value = '';
  render();
});
render();
