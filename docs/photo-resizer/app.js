import { $, el } from '../assets/common.js';
import { PRESETS, IBPS_SOURCE, kbRange, fitQuality, setJpegDpi, padJpeg, placeImage, cleanPaper } from './logic.js';

const stage = $('#stage');
const ctx = stage.getContext('2d');
let img = null;
let pan = { x: 0, y: 0 };
let fileUrl = null;
let version = 0;

for (const p of PRESETS) $('#preset').append(el('option', { value: p.id }, p.label));

function settings() {
  const num = (id) => Number($(id).value);
  return { w: num('#w'), h: num('#h'), minKB: num('#minKB'), maxKB: num('#maxKB'), dpi: num('#dpi') };
}

function applyPreset() {
  const p = PRESETS.find((x) => x.id === $('#preset').value);
  for (const k of ['w', 'h', 'minKB', 'maxKB', 'dpi']) $(`#${k}`).value = p[k];
  $('#clean').checked = false;
  $('#cleanRow').hidden = !p.ink && p.id !== 'custom';
  const src = $('#source');
  src.replaceChildren();
  if (p.verified) {
    src.append('Size taken from the ', el('a', { href: IBPS_SOURCE, target: '_blank', rel: 'noopener' }, 'IBPS CRP CSA-XVI notification'), ' (checked 21 Dec 2026). Confirm it in the notice for your own exam.');
  } else {
    src.append('Always check the size and KB limit printed in your exam or form notice.');
  }
  pan = { x: 0, y: 0 };
  draw();
}

function valid(s) {
  const int = (n) => Number.isInteger(n) && n >= 10 && n <= 4000;
  return int(s.w) && int(s.h) && s.maxKB > 0 && s.minKB >= 0 && s.minKB < s.maxKB && s.maxKB <= 5000 && s.dpi >= 1 && s.dpi <= 1200;
}

function draw() {
  version++;
  $('#result').hidden = true;
  const s = settings();
  $('#make').disabled = !img || !valid(s);
  $('#error').textContent = valid(s) ? '' : 'Enter a width and height of 10–4000 px, and a minimum KB smaller than the maximum.';
  if (!valid(s)) return;
  stage.width = s.w;
  stage.height = s.h;
  stage.style.width = `${s.w < 320 ? s.w * Math.min(2, 320 / s.w) : s.w}px`;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, s.w, s.h);
  if (!img) return;
  const r = placeImage(img.width, img.height, s.w, s.h, Number($('#zoom').value), pan.x, pan.y);
  pan = { x: r.panX, y: r.panY };
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, r.x, r.y, r.w, r.h);
  if ($('#clean').checked) {
    const data = ctx.getImageData(0, 0, s.w, s.h);
    cleanPaper(data.data, Number($('#threshold').value));
    ctx.putImageData(data, 0, 0);
  }
}

function encode(quality) {
  return new Promise((resolve, reject) => {
    stage.toBlob(async (blob) => {
      if (!blob) return reject(new Error('Your browser could not create the image.'));
      resolve(new Uint8Array(await blob.arrayBuffer()));
    }, 'image/jpeg', quality);
  });
}

async function make() {
  const s = settings();
  const started = version;
  const { min, max } = kbRange(s.minKB, s.maxKB);
  // Leave room for the header bytes added when setting DPI.
  const fit = await fitQuality(encode, max - 20);
  if (started !== version) return;
  if (!fit) {
    $('#error').textContent = 'This size cannot go that low. Raise the maximum KB or use smaller dimensions.';
    return;
  }
  const bytes = padJpeg(setJpegDpi(fit.bytes, s.dpi), min);
  if (fileUrl) URL.revokeObjectURL(fileUrl);
  fileUrl = URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' }));
  $('#preview').src = fileUrl;
  $('#preview').width = Math.min(s.w, 320);
  $('#download').href = fileUrl;
  $('#download').download = `${$('#preset').value}-${s.w}x${s.h}.jpg`;
  $('#info').textContent = `${s.w} × ${s.h} px · ${(bytes.length / 1024).toFixed(1)} KB (${bytes.length} bytes) · JPEG · ${s.dpi} DPI`;
  $('#result').hidden = false;
}

$('#file').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  $('#error').textContent = '';
  try {
    img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    img = null;
    draw();
    $('#error').textContent = 'Could not open this file. Use a JPG, PNG or WEBP image.';
    return;
  }
  pan = { x: 0, y: 0 };
  $('#zoom').value = 1;
  draw();
});

let drag = null;
stage.addEventListener('pointerdown', (e) => {
  drag = { x: e.clientX, y: e.clientY };
  stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const k = stage.width / stage.clientWidth;
  pan.x += (e.clientX - drag.x) * k;
  pan.y += (e.clientY - drag.y) * k;
  drag = { x: e.clientX, y: e.clientY };
  draw();
});
for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, () => { drag = null; });

$('#preset').addEventListener('change', applyPreset);
for (const id of ['#w', '#h', '#minKB', '#maxKB', '#dpi', '#zoom', '#clean', '#threshold']) $(id).addEventListener('input', draw);
$('#make').addEventListener('click', () => make().catch((err) => { $('#error').textContent = err.message; }));

const wanted = document.body.dataset.preset || new URLSearchParams(location.search).get('preset');
if (PRESETS.some((p) => p.id === wanted)) $('#preset').value = wanted;
applyPreset();
