import { num } from './_util.mjs';

export default [{
  path: 'gratuity/index.html', depth: 1, tool: 'gratuity', script: './app.js',
  card: ['Money', 'Gratuity calculator', 'Under the new labour code, including fixed-term staff.'],
  title: 'Gratuity Calculator 2026 — new labour code, 50% wage rule, fixed-term',
  description: 'Estimate gratuity under the Code on Social Security: 15/26 formula, 50% wages rule, one-year eligibility for fixed-term employees.',
  faq: [
    ['What is the 50% wage rule?', 'If allowances excluded from “wages” are more than half of total pay, the excess is counted as wages. In effect, wages are at least 50% of pay.'],
    ['Do fixed-term employees need five years?', 'No. Under the Code, fixed-term employees become eligible after one year, paid in proportion.'],
  ],
  body: `<h1>Gratuity calculator</h1>
<p class="lead">For employees covered by the Code on Social Security, 2020.</p>
<section class="card"><div class="grid">
${num('basic', 'Last monthly basic + DA (₹)')}
${num('total', 'Total monthly pay, excluding bonus and employer PF (₹)')}
${num('years', 'Completed years of service')}
${num('months', 'Extra months (0–11)', 'max="11"')}
<label>Employment<select id="type"><option value="permanent">Permanent</option><option value="fixed">Fixed-term contract</option></select></label>
<label><input type="checkbox" id="death">Ended by death or disablement</label>
</div></section>
<div id="result" hidden><section class="card"><div class="big" id="amount"></div><p class="mute" id="detail"></p></section></div>
<p class="note">An estimate based on secondary summaries of the Code (checked 21 Dec 2026); the official text could not be checked. A part year over six months is counted as a full year. Government employees and some employers follow different rules, and your employer may pay more than the legal minimum.</p>`,
}];
