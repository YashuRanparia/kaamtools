import { $, el } from '../assets/common.js';
import { analyse } from './logic.js';

const VERDICTS = {
  high: ['Very likely a scam', 'धोखाधड़ी की बहुत आशंका है'],
  some: ['Be careful: warning signs found', 'सावधान रहें: चेतावनी के संकेत मिले हैं'],
  none: ['No strong warning signs found. This does NOT mean it is safe.', 'कोई बड़ा संकेत नहीं मिला। इसका मतलब यह नहीं कि संदेश सुरक्षित है।'],
};

function render() {
  const hindi = $('#lang').value === 'hi';
  const { level, found } = analyse($('#message').value);
  $('#result').hidden = level === 'empty';
  if (level === 'empty') return;
  $('#verdict').textContent = VERDICTS[level][hindi ? 1 : 0];
  $('#verdict').className = level === 'none' ? 'big' : 'big error';
  $('#signs').replaceChildren(...found.map((s) => el('li', {}, el('strong', {}, hindi ? s.hi : s.title), el('div', { class: 'mute', lang: 'en' }, s.why))));
}

$('#message').addEventListener('input', render);
$('#lang').addEventListener('change', render);
$('#clear').addEventListener('click', () => { $('#message').value = ''; render(); });
render();
