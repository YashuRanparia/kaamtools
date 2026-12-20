import { field, num } from './_util.mjs';

export default [{
  path: 'rent-receipt/index.html', depth: 1, tool: 'rent-receipt', script: './app.js',
  card: ['Money', 'Rent receipts & HRA exemption', 'Printable receipts for your landlord to sign, and your exempt HRA.'],
  title: 'Rent Receipt Generator & HRA Calculator 2026-27 — free PDF',
  description: 'Make monthly or quarterly rent receipts for HRA proof and calculate your HRA exemption, including the eight 50% cities.',
  faq: [
    ['Which cities get the 50% limit?', 'For tax year 2026-27, tax publications report Mumbai, Delhi, Kolkata, Chennai, Bengaluru, Hyderabad, Pune and Ahmedabad. Other places get 40%.'],
    ['Can I claim HRA in the new tax regime?', 'No. The HRA exemption applies only if you choose the old regime.'],
    ['Do I need a revenue stamp?', 'It is customary on receipts for cash payments above ₹5,000. Payments by bank or UPI leave their own record.'],
  ],
  body: `<h1 class="noprint">Rent receipt generator &amp; HRA calculator</h1>
<p class="lead noprint">Make receipts only for rent you actually pay, and have your landlord sign them. A false claim can bring a tax penalty.</p>
<form id="receiptForm" class="card noprint" onsubmit="return false"><h2>Receipts</h2><div class="grid">
${field('tenant', 'Tenant (you)')}
${field('landlord', 'Landlord')}
${field('landlordPan', 'Landlord PAN', 'maxlength="10"')}
<label>Rented property address<textarea id="address" rows="2"></textarea></label>
${num('rent', 'Monthly rent (₹)')}
<label>Paid by<select id="mode"><option>Bank transfer</option><option>UPI</option><option>Cheque</option><option>Cash</option></select></label>
${field('from', 'From month', 'type="month"')}
${field('to', 'To month', 'type="month"')}
<label>One receipt per<select id="every"><option value="1">month</option><option value="3">quarter (3 months)</option></select></label>
</div></form>
<p class="note noprint" id="warnings" hidden></p>
<div class="row noprint"><button type="button" id="print" disabled>Print / save as PDF</button></div>
<div id="receipts"></div>
<form id="hraForm" class="card noprint" onsubmit="return false"><h2>How much HRA is exempt? (old regime)</h2><div class="grid">
${num('salary', 'Basic + DA for the year (₹)')}
${num('hra', 'HRA received for the year (₹)')}
${num('rentYear', 'Rent paid for the year (₹)')}
<label>City<select id="metro"><option value="no">Other city (40%)</option><option value="yes">Mumbai, Delhi, Kolkata, Chennai, Bengaluru, Hyderabad, Pune or Ahmedabad (50%)</option></select></label>
</div><div id="hraResult" hidden><p class="big" id="exempt"></p><p class="mute" id="limits"></p></div>
<p class="note">City list and PAN threshold come from tax publications (checked 21 Dec 2026), not from the rule text. Confirm with your employer’s proof-submission instructions.</p></form>
<style>.receipt{margin:12px 0;break-inside:avoid}.sign{text-align:right;margin-top:24px}.stamp{display:inline-block;border:1px dashed #888;padding:14px 8px;font-size:.75rem;margin-bottom:6px}@media print{.receipt{border:1px solid #999;padding:14px;margin:0 0 12px}}</style>`,
}];
