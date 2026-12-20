/* global qrcode */
import { $ } from '../assets/common.js';
import { upiLink } from './logic.js';

qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
const canvas = $('#qr');

function render() {
  const vpa = $('#vpa').value.trim();
  const name = $('#payee').value.trim();
  const amount = $('#amount').value;
  const link = upiLink({ vpa, name, amount, note: $('#note').value.trim() });
  $('#error').textContent = vpa && !link ? 'A UPI ID looks like name@bank.' : '';
  $('#result').hidden = !link;
  if (!link) return;

  const qr = qrcode(0, 'M');
  qr.addData(link);
  qr.make();
  const count = qr.getModuleCount();
  const scale = Math.floor(800 / (count + 8));
  canvas.width = canvas.height = (count + 8) * scale;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#000';
  for (let y = 0; y < count; y++) {
    for (let x = 0; x < count; x++) {
      if (qr.isDark(y, x)) ctx.fillRect((x + 4) * scale, (y + 4) * scale, scale, scale);
    }
  }
  $('#title').textContent = name || 'Pay me';
  $('#amountLine').textContent = Number(amount) > 0 ? `₹${Number(amount).toLocaleString('en-IN')}` : '';
  $('#vpaLine').textContent = vpa;
  $('#download').href = canvas.toDataURL('image/png');
}

document.querySelector('main').addEventListener('input', render);
$('#print').addEventListener('click', () => window.print());
render();
