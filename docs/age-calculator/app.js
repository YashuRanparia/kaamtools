import { $, todayISO } from '../assets/common.js';
import { ageOn, birthWindow, eligibility } from './logic.js';

function render() {
  const dob = $('#dob').value;
  const on = $('#on').value;
  const age = ageOn(dob, on);
  $('#result').hidden = !age;
  if (!age) return;
  $('#age').textContent = `${age.years} years, ${age.months} months, ${age.days} days`;
  const min = $('#min').value;
  const max = $('#max').value;
  const window = min !== '' && max !== '' ? birthWindow(on, Number(min), Number(max), Number($('#relax').value) || 0) : null;
  const state = eligibility(dob, window);
  $('#verdict').textContent = !window ? 'Add the minimum and maximum age from your notice to check eligibility.'
    : { ok: 'Within the age limit', over: 'Above the age limit', under: 'Below the minimum age' }[state];
  $('#window').textContent = window ? `Born from ${window.earliest} to ${window.latest} (both dates included).` : '';
}

$('#on').value = todayISO();
document.querySelector('main').addEventListener('input', render);
render();
