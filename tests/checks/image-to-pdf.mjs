import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export default async ({ open, set, js, click, until, upload, makePng, shot, assert, shots }) => {
  await open('/image-to-pdf/');
  const files = [await makePng('a.png', 1600, 1200), await makePng('b.png', 900, 1300)];
  await upload('#files', files);
  await until('document.querySelectorAll("#list li").length === 2', 'images listed');
  await set('#maxKB', '300');
  await click('#make');
  await until('!document.querySelector("#result").hidden', 'pdf made');
  const b64 = await js(`(async () => { const b = new Uint8Array(await (await fetch(document.querySelector('#download').href)).arrayBuffer()); let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); })()`);
  const pdf = Buffer.from(b64, 'base64');
  assert.ok(pdf.subarray(0, 5).toString() === '%PDF-' && pdf.length <= 300000, `pdf ${pdf.length}`);
  if (shots) await writeFile(join(shots, 'out.pdf'), pdf);
  await shot('image-to-pdf');
};
