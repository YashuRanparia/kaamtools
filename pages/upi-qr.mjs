import { field, num } from './_util.mjs';

export default [{
  path: 'upi-qr/index.html', depth: 1, tool: 'upi-qr', script: './app.js', scripts: ['../vendor/qrcode.js'],
  card: ['Business & freelancing', 'UPI QR poster', 'A printable “scan to pay” sign for a shop, stall or event.'],
  title: 'UPI QR Code Generator with printable shop poster — free, private',
  description: 'Make a UPI QR code from your UPI ID, with optional amount and note, and print a scan-to-pay poster. Nothing is uploaded.',
  faq: [
    ['Is my UPI ID stored?', 'No. The QR code is drawn in your browser.'],
    ['Should a shop use this?', 'It works for receiving person-to-person payments. For business volumes, ask your bank or payment app for a merchant QR, which has different limits and settlement.'],
  ],
  body: `<h1 class="noprint">UPI QR poster maker</h1>
<p class="lead noprint">Enter your UPI ID, check the preview with your own phone, then print.</p>
<section class="card noprint"><div class="grid">
${field('vpa', 'UPI ID', 'placeholder="name@bank" autocomplete="off" autocapitalize="off"')}
${field('payee', 'Name shown', 'placeholder="Sharma General Store"')}
${num('amount', 'Fixed amount (optional)')}
${field('note', 'Note (optional)', 'maxlength="50"')}
</div><p class="error" id="error" role="alert"></p></section>
<div id="result" hidden>
<div class="paper poster"><h2 id="title"></h2><p class="big" id="amountLine"></p><canvas id="qr"></canvas><p><strong>Scan with any UPI app</strong></p><p id="vpaLine"></p></div>
<div class="row noprint"><button type="button" id="print">Print poster</button><a class="btn" id="download" download="upi-qr.png">Download QR</a></div>
<p class="note noprint">Scan it yourself before using it and confirm the payee name your app shows.</p>
</div>
<style>.poster{text-align:center}.poster canvas{width:min(100%,320px);height:auto}@media print{.poster h2{font-size:2.4rem}.poster canvas{width:14cm}}</style>`,
}];
