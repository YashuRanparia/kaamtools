import { $, el } from '../assets/common.js';
import { schedule, rateChange, duration } from './logic.js';

const money = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const value = (id) => Number($(`#${id}`).value) || 0;
const row = (cells) => el('tr', {}, ...cells.map((c, i) => el(i ? 'td' : 'th', { class: i ? 'num' : '' }, c)));

function render() {
  const balance = value('balance');
  const oldRate = value('oldRate');
  const newRate = value('newRate');
  const months = Math.round(value('years') * 12);
  const ok = balance > 0 && months >= 1 && months <= 600 && $('#oldRate').value !== '' && $('#newRate').value !== '' && oldRate <= 50 && newRate <= 50;
  $('#result').hidden = !ok;
  if (!ok) return;

  const r = rateChange(balance, oldRate, newRate, months);
  const sameEmi = r.sameEmi;
  $('#headline').textContent = `New EMI ${money(r.newEmi)} (${r.newEmi >= r.oldEmi ? '+' : '−'}${money(Math.abs(r.newEmi - r.oldEmi))} a month)`;
  $('#compare').replaceChildren(
    row(['', 'Before', 'Keep tenure', 'Keep EMI']),
    row(['Monthly EMI', money(r.oldEmi), money(r.newEmi), money(r.oldEmi)]),
    row(['Time left', duration(r.before.months), duration(r.sameTenure.months), sameEmi ? duration(sameEmi.months) : 'Never ends']),
    row(['Interest still to pay', money(r.before.interest), money(r.sameTenure.interest), sameEmi ? money(sameEmi.interest) : '—']),
  );
  $('#never').hidden = Boolean(sameEmi);

  const extra = value('extra');
  const lump = value('lump');
  const base = r.sameTenure;
  const faster = (extra > 0 || lump > 0) ? schedule(balance, newRate, r.newEmi, { extraMonthly: extra, lumpSum: lump }) : null;
  $('#saving').textContent = faster
    ? `Prepaying saves ${money(base.interest - faster.interest)} in interest and finishes ${duration(base.months - faster.months)} sooner (in ${duration(faster.months)}).`
    : 'Enter an extra monthly amount or a one-time prepayment to see what it saves.';
  const shown = faster || base;
  $('#yearly').replaceChildren(...shown.years.map((y) => row([`Year ${y.year}`, money(y.principal), money(y.interest), money(y.balance)])));
}

document.querySelector('main').addEventListener('input', render);
render();
