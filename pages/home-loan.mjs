import { num } from './_util.mjs';

export default [{
  path: 'home-loan/index.html', depth: 1, tool: 'home-loan', script: './app.js',
  card: ['Money', 'Home loan rate-hike calculator', 'New EMI or longer tenure, and what prepaying saves.'],
  title: 'Home Loan Rate Hike Calculator — new EMI, tenure and prepayment savings',
  description: 'See how a repo rate hike changes your home loan EMI or tenure, and how much interest a prepayment saves.',
  faq: [
    ['Does my EMI change as soon as the repo rate changes?', 'Floating-rate loans linked to an external benchmark reset on the dates in your loan agreement, which is at least once every three months. Check your lender’s reset date and revised rate.'],
    ['Is it better to raise the EMI or extend the tenure?', 'Keeping the old EMI feels easier but usually costs much more interest, because the loan runs longer. The table shows both.'],
  ],
  body: `<h1>Home loan rate-hike calculator</h1>
<p class="lead">The RBI raised the repo rate from 5.25% to 6.00% in two steps (October and December 2026). See what a higher rate does to your loan.</p>
<section class="card"><div class="grid">
${num('balance', 'Outstanding loan (₹)', 'value="4000000"')}
${num('years', 'Years left', 'value="18"')}
${num('oldRate', 'Old interest rate (% a year)', 'value="7.75"')}
${num('newRate', 'New interest rate (% a year)', 'value="8.5"')}
</div></section>
<section class="card"><h2>Prepayment (optional)</h2><div class="grid">
${num('extra', 'Extra every month (₹)')}
${num('lump', 'One-time prepayment now (₹)')}
</div></section>
<div id="result" hidden>
<section class="card"><div class="big" id="headline"></div>
<div class="scroll"><table><tbody id="compare"></tbody></table></div>
<p class="note" id="never" hidden>Your old EMI would not even cover the interest at the new rate, so keeping it is not possible.</p>
<p id="saving"></p></section>
<section class="card"><h2>Year by year (keeping tenure, with your prepayments)</h2>
<div class="scroll"><table><thead><tr><th>Year</th><th class="num">Principal</th><th class="num">Interest</th><th class="num">Balance</th></tr></thead><tbody id="yearly"></tbody></table></div></section>
</div>
<p class="mute">Assumes monthly reducing balance. Your lender may round or date things differently. The rates in the boxes are examples: enter your own.</p>`,
}];
