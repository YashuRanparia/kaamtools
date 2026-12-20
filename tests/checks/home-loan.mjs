export default async ({ open, set, js, shot, assert }) => {
  await open('/home-loan/');
  assert.match(await js('document.querySelector("#headline").textContent'), /^New EMI ₹[\d,]+ \(\+₹/);
  await set('#lump', '500000');
  assert.match(await js('document.querySelector("#saving").textContent'), /Prepaying saves ₹/);
  await set('#newRate', '40');
  assert.equal(await js('document.querySelector("#never").hidden'), false);
  await set('#newRate', '8.5');
  await set('#balance', '');
  assert.equal(await js('document.querySelector("#result").hidden'), true);
  await set('#balance', '4000000');
  await shot('home-loan');
};
