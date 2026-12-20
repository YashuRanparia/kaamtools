export default async ({ open, set, js, shot, noOverflow, assert }) => {
  await open('/income-tax/');
  await set('#salary', '1800000');
  assert.match(await js('document.querySelector("#verdict").textContent'), /New regime saves ₹/);
  assert.match(await js('document.querySelector("#even").textContent'), /reach about ₹/);
  await noOverflow('tax');
  await shot('income-tax');
  await open('/gratuity/');
  await set('#basic', '26000');
  await set('#years', '10');
  assert.equal(await js('document.querySelector("#amount").textContent'), '₹1,50,000');
  await open('/age-calculator/');
  await set('#dob', '2000-01-15');
  await set('#on', '2026-07-01');
  await set('#min', '20');
  await set('#max', '30');
  assert.match(await js('document.querySelector("#result").innerText'), /26 years[\s\S]*Within the age limit/);
};
