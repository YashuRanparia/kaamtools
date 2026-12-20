import { $, el } from '../assets/common.js';
import { makePdf, fitPdf } from './logic.js';

let images = [];
let url = null;
let version = 0;

function list() {
  version++;
  $('#result').hidden = true;
  $('#make').disabled = !images.length;
  $('#list').replaceChildren(...images.map((img, i) => el('li', {},
    `${img.name} (${img.bitmap.width}×${img.bitmap.height}) `,
    el('button', { type: 'button', class: 'ghost', 'aria-label': `Move ${img.name} up`, disabled: i === 0, onclick: () => { [images[i - 1], images[i]] = [images[i], images[i - 1]]; list(); } }, '↑'),
    el('button', { type: 'button', class: 'ghost', onclick: () => { images.splice(i, 1); list(); } }, 'Remove'),
  )));
}

async function toJpeg(bitmap, scale, quality) {
  const limit = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * limit * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * limit * scale));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  if (!blob) throw new Error('Your browser could not process this image.');
  return { jpeg: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height };
}

async function make() {
  const started = version;
  $('#error').textContent = '';
  $('#make').disabled = true;
  try {
    const maxKB = Number($('#maxKB').value) || 0;
    const size = $('#pageSize').value;
    const snapshot = [...images];
    const result = await fitPdf(async (scale, quality) => {
      const pages = [];
      for (const img of snapshot) pages.push(await toJpeg(img.bitmap, scale, quality));
      return makePdf(pages, size);
    }, maxKB * 1000);
    if (started !== version) return;
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(new Blob([result.bytes], { type: 'application/pdf' }));
    $('#download').href = url;
    $('#info').textContent = `${snapshot.length} page(s), ${(result.bytes.length / 1024).toFixed(0)} KB.` +
      (result.fits ? '' : ` Could not get under ${maxKB} KB and stay readable. Use fewer pages or a higher limit.`);
    $('#result').hidden = false;
  } finally {
    $('#make').disabled = !images.length;
  }
}

$('#files').addEventListener('change', async (e) => {
  $('#error').textContent = '';
  const failed = [];
  for (const file of e.target.files) {
    try {
      images.push({ name: file.name, bitmap: await createImageBitmap(file, { imageOrientation: 'from-image' }) });
    } catch {
      failed.push(file.name);
    }
  }
  if (failed.length) $('#error').textContent = `Could not open: ${failed.join(', ')}. Use JPG, PNG or WEBP.`;
  e.target.value = '';
  list();
});
for (const id of ['#maxKB', '#pageSize']) $(id).addEventListener('input', () => { version++; $('#result').hidden = true; });
$('#make').addEventListener('click', () => make().catch((err) => { $('#error').textContent = err.message; }));
list();
