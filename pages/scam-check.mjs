const faq = [
  ['Is my message sent anywhere?', 'No. The check runs on your device.'],
  ['The tool found nothing. Is the message safe?', 'Not necessarily. It only recognises common patterns. If money, an OTP or an app install is involved, verify through an official number first.'],
  ['I already paid. What now?', 'Call 1930 immediately and tell your bank. Then file a complaint at cybercrime.gov.in. Speed improves the chance of freezing the money.'],
];

export default [{
  path: 'scam-check/index.html', depth: 1, script: './app.js', faq,
  card: ['Safety', 'Is this message a scam?', 'Paste a suspicious SMS or WhatsApp message and see the warning signs. English and हिन्दी.'],
  title: 'Scam Message Checker — digital arrest, KYC, OTP and job scams (English & Hindi)',
  description: 'Paste a suspicious SMS or WhatsApp message to see fraud warning signs and what to do. Private and free.',
  body: `<h1>Is this message a scam?</h1>
<p class="lead">Paste the SMS, WhatsApp or email text. You can also type what a caller told you.</p>
<p class="note"><strong>Already lost money or shared an OTP?</strong> Call <a href="tel:1930">1930</a> now, inform your bank, and report at <a href="https://cybercrime.gov.in" target="_blank" rel="noopener">cybercrime.gov.in</a>.</p>
<section class="card">
<label>Message<textarea id="message" rows="7"></textarea></label>
<div class="row"><label>Result language<select id="lang"><option value="en">English</option><option value="hi">हिन्दी</option></select></label><button type="button" class="ghost" id="clear">Clear</button></div>
</section>
<section class="card" id="result" hidden aria-live="polite"><p id="verdict"></p><ul id="signs"></ul></section>
<section class="card"><h2>Three rules that stop most frauds</h2>
<ul><li>Never share an OTP or PIN. You never need a UPI PIN to receive money.</li>
<li>No police officer or agency can arrest you on a video call. Hang up.</li>
<li>Before paying anyone who is rushing you, call someone you trust.</li></ul></section>`,
}];
