import { num } from './_util.mjs';

export default [{
  path: 'income-tax/index.html', depth: 1, tool: 'income-tax', script: './app.js',
  card: ['Money', 'New vs old tax regime', 'Tax year 2026-27 salary tax, and the deductions needed to break even.'],
  title: 'Income Tax Calculator 2026-27 — new vs old regime for salaried',
  description: 'Compare new and old tax regime on your salary for tax year 2026-27, with rebate, marginal relief, surcharge and cess, plus the break-even deduction.',
  faq: [
    ['Is salary of ₹12.75 lakh tax-free?', 'Under the new regime, a salaried person’s ₹75,000 standard deduction brings ₹12.75 lakh down to ₹12 lakh, where the rebate removes the tax. This assumes no other income.'],
    ['What is marginal relief?', 'Just above ₹12 lakh of taxable income, the tax is limited to the amount by which your income exceeds ₹12 lakh.'],
    ['Does this cover capital gains?', 'No. It covers salary and other income taxed at normal slab rates.'],
  ],
  body: `<h1>New vs old tax regime, 2026-27</h1>
<p class="lead">For residents with salary income, April 2026 to March 2027.</p>
<section class="card"><div class="grid">
${num('salary', 'Gross salary for the year (₹)')}
<label>Age<select id="age"><option value="under60">Below 60</option><option value="senior">60 to 79</option><option value="super">80 or above</option></select></label>
</div></section>
<section class="card"><h2>Old-regime deductions (leave blank if none)</h2><div class="grid">
${num('c80', '80C: PF, PPF, ELSS, etc. (max ₹1.5 lakh)')}
${num('d80', 'Health insurance (80D), eligible amount')}
${num('nps', 'Own NPS, extra (max ₹50,000)')}
${num('homeInterest', 'Home loan interest, self-occupied (max ₹2 lakh)')}
${num('hra', 'Exempt HRA')}
${num('other', 'Other deductions and exemptions')}
</div><p><a href="../rent-receipt/">Work out your exempt HRA →</a></p></section>
<div id="result" hidden><section class="card"><div class="big" id="verdict"></div>
<div class="scroll"><table><tbody id="rows"></tbody></table></div><p id="even"></p></section></div>
<p class="note">Slabs, rebate, surcharge and cess follow the <a href="https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1" target="_blank" rel="noopener">Income Tax Department’s page</a> (which shows the previous year; the Finance Act 2026 is reported to have left them unchanged). Checked 21 Dec 2026. Employer NPS contributions and special-rate income are not included.</p>`,
}];
