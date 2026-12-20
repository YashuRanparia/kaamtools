import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export default async ({ open, set, js, shot, assert, shots, noOverflow }) => {
  await open('/upi-qr/');
  await set('#vpa', 'shop@okbank');
  await set('#payee', 'शर्मा Store');
  await set('#amount', '150');
  assert.equal(await js('document.querySelector("#result").hidden'), false);
  const url = await js('document.querySelector("#download").href');
  assert.ok(url.startsWith('data:image/png'));
  if (shots) await writeFile(join(shots, 'qr.png'), Buffer.from(url.split(',')[1], 'base64'));
  await noOverflow('upi');
  await shot('upi');
  await set('#vpa', 'nonsense');
  assert.equal(await js('document.querySelector("#result").hidden'), true);

  await open('/scam-check/');
  await set('#message', 'Your account will be blocked today, share OTP immediately http://bit.ly/a');
  assert.match(await js('document.querySelector("#verdict").textContent'), /Very likely/);
  await set('#lang', 'hi');
  assert.match(await js('document.querySelector("#verdict").textContent'), /धोखाधड़ी/);
  await noOverflow('scam');
  await shot('scam');
};
