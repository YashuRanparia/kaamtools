import { field, num } from './_util.mjs';

export default [{
  path: 'age-calculator/index.html', depth: 1, tool: 'age-calculator', script: './app.js',
  card: ['Exams & forms', 'Age on cut-off date', 'Exact age for an exam notice, with category relaxation.'],
  title: 'Age Calculator for Exams — age as on cut-off date, with relaxation',
  description: 'Find your exact age on an exam’s cut-off date and check it against the age limits and category relaxation in the notice.',
  faq: [
    ['Which date should I use?', 'The “age as on” or “crucial date” printed in the recruitment notice, not today’s date.'],
    ['How much relaxation do I get?', 'It depends on the exam and your category. Enter the number of years stated in your notice.'],
  ],
  body: `<h1>Age calculator for exam eligibility</h1>
<p class="lead">Your exact age on the date the notice uses.</p>
<section class="card"><div class="grid">
${field('dob', 'Date of birth', 'type="date"')}
${field('on', 'Age as on', 'type="date"')}
${num('min', 'Minimum age (optional)')}
${num('max', 'Maximum age (optional)')}
${num('relax', 'Relaxation in years (optional)')}
</div></section>
<div id="result" hidden><section class="card"><div class="big" id="age"></div><p><strong id="verdict"></strong></p><p class="mute" id="window"></p></section></div>
<p class="note">Notices differ by a day in how they treat birthdays on the boundary. If your date of birth is at either end of the window, rely on the dates printed in the notice.</p>`,
}];
