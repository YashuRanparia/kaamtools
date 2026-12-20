// Generates the static HTML pages (shared header/footer, SEO tags, sitemap).
// Run `node build.mjs` after editing page content here. The output in docs/ is committed.
import { writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const SITE = process.env.SITE_URL || 'https://yashuranparia.github.io/kaamtools';
const DOCS = fileURLToPath(new URL('./docs/', import.meta.url));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function page({ path, title, description, body, script, depth, preset, tool, faq, scripts = [] }) {
  const up = depth ? '../' : './';
  const canonical = `${SITE}/${path.replace(/index\.html$/, '')}`;
  const ld = faq ? `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  }).replace(/</g, '\\u003c')}</script>\n` : '';
  const faqHtml = faq ? `<section class="card noprint"><h2>Questions</h2>${faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>` : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:type" content="website">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%230f6b52'/%3E%3Ctext x='16' y='22' font-size='18' font-family='sans-serif' font-weight='700' text-anchor='middle' fill='white'%3EK%3C/text%3E%3C/svg%3E">
<link rel="stylesheet" href="${up}assets/style.css">
${ld}</head>
<body${preset ? ` data-preset="${preset}"` : ''}>
<div class="wrap">
<header class="top"><a class="logo" href="${up}">KaamTools</a><a href="${up}">All tools</a><a href="${up}about.html">About</a></header>
<main>
${body}
${tool ? `<div id="support" data-tool="${tool}"></div>` : ''}
${faqHtml}
</main>
<footer>Free tools that run in your browser. Nothing you type or upload is sent to a server. Not legal, tax or financial advice. <a href="${up}privacy.html">Privacy</a></footer>
</div>
${scripts.map((x) => `<script src="${x}"></script>\n`).join('')}<script type="module" src="${script || `${up}assets/common.js`}"></script>
</body>
</html>
`;
}

const field = (id, label, attrs = '') => `<label>${label}<input id="${id}" ${attrs}></label>`;

const resizer = (h1, lead) => `<h1>${h1}</h1>
<p class="lead">${lead}</p>
<section class="card">
<div class="grid">
<label>What do you need?<select id="preset"></select></label>
<label>Choose your image<input id="file" type="file" accept="image/*"></label>
</div>
<div class="grid" style="margin-top:12px">
${field('w', 'Width (px)', 'type="number"')}
${field('h', 'Height (px)', 'type="number"')}
${field('minKB', 'Minimum KB', 'type="number"')}
${field('maxKB', 'Maximum KB', 'type="number"')}
${field('dpi', 'DPI', 'type="number"')}
</div>
<p class="mute" id="source"></p>
</section>
<section class="card">
<p class="mute">Drag the picture to position it.</p>
<canvas id="stage" class="stage"></canvas>
<label>Zoom<input id="zoom" type="range" min="1" max="5" step="0.01" value="1"></label>
<div id="cleanRow"><label><input id="clean" type="checkbox">Whiten the paper background</label>
<label>Whitening strength<input id="threshold" type="range" min="80" max="230" value="160"></label></div>
<div class="row"><button id="make" type="button" disabled>Create file</button></div>
<p class="error" id="error" role="alert"></p>
<div id="result" hidden><p id="info"></p><img id="preview" alt="Resized result"><div class="row"><a class="btn" id="download">Download JPG</a></div></div>
</section>`;

const resizerFaq = [
  ['Is my photo uploaded anywhere?', 'No. The image is resized inside your browser and never leaves your device.'],
  ['Why does my file meet the minimum size exactly?', 'Small images such as signatures can compress below a form’s minimum. The tool then adds harmless padding inside the JPEG so it meets the limit. The picture itself is unchanged.'],
  ['Will the portal accept it?', 'The tool matches the pixel size and KB range you select. Portals also check things such as background, face position and recency, so read your notice.'],
];

const pages = [
  {
    path: 'photo-resizer/index.html', depth: 1, card: ['Exams & forms', 'Exam photo & signature resizer', 'Exact pixels and KB for IBPS and any other form.'], tool: 'photo-resizer', script: './app.js', faq: resizerFaq,
    title: 'Exam Photo and Signature Resizer — exact pixels and KB, free',
    description: 'Resize a photo or signature to the exact width, height and KB range an exam or government form asks for. Runs in your browser.',
    body: resizer('Exam photo &amp; signature resizer', 'Crop, resize and compress to the exact pixels and file size a form asks for.'),
  },
  {
    path: 'photo-resizer/ibps.html', depth: 1, tool: 'photo-resizer', script: './app.js', preset: 'ibps-photo', faq: resizerFaq,
    title: 'IBPS Photo Resizer 200×230, 20–50 KB (signature, thumb, declaration too)',
    description: 'Make IBPS photo (200×230, 20–50 KB), signature (140×60, 10–20 KB), thumb and declaration files. Sizes from the IBPS notification.',
    body: resizer('IBPS photo, signature, thumb &amp; declaration resizer', 'Photo 200×230 (20–50 KB), signature 140×60 (10–20 KB), thumb 240×240 (20–50 KB), declaration 800×400 (50–100 KB).'),
  },
  {
    path: 'photo-resizer/signature-20kb.html', depth: 1, tool: 'photo-resizer', script: './app.js', preset: 'sign-20', faq: resizerFaq,
    title: 'Resize Signature to 10–20 KB online (140×60 JPG), free',
    description: 'Turn a photo of your signature into a clean 140×60 JPG between 10 and 20 KB. Whitens the paper. Nothing is uploaded.',
    body: resizer('Resize signature to under 20 KB', 'Photograph your signature on white paper, crop it here and download a 10–20 KB JPG.'),
  },
  {
    path: 'msme-interest/index.html', depth: 1, card: ['Business & freelancing', 'MSME late payment interest', 'What a late buyer owes you, plus a ready demand letter.'], tool: 'msme-interest', script: './app.js',
    title: 'MSME Delayed Payment Interest Calculator 2026 + demand letter',
    description: 'Calculate interest under section 16 of the MSMED Act (3× RBI bank rate, monthly compounding) for late invoices and create a demand letter.',
    faq: [
      ['Who can claim this interest?', 'Micro and small enterprises with Udyam registration, for goods or services supplied to a buyer. Medium enterprises are not covered. Government guidance also excludes wholesale and retail traders from the delayed-payment provisions.'],
      ['What if our agreement allows 90 days?', 'The Act caps the agreed period at 45 days from acceptance. With no written agreement the period is 15 days.'],
      ['Where do I file a claim?', 'The MSME SAMADHAAN portal directs new delayed-payment applications to odr.msme.gov.in.'],
    ],
    body: `<h1>MSME delayed payment interest calculator</h1>
<p class="lead">Section 16 of the MSMED Act: compound interest, monthly rests, three times the RBI bank rate. Currently <strong>18.75% a year</strong> (bank rate 6.25% since 4 December 2026).</p>
<section class="card noprint"><h2>Your details (used in the letter)</h2><div class="grid">
${field('supplier', 'Your business name')}
${field('udyam', 'Udyam registration number', 'placeholder="UDYAM-XX-00-0000000"')}
${field('buyer', 'Buyer name')}
<label>Buyer address<textarea id="buyerAddress" rows="2"></textarea></label>
${field('asOf', 'Calculate interest up to', 'type="date"')}
</div></section>
<div id="invoices" class="noprint"></div>
<div class="row noprint"><button type="button" class="ghost" id="add">Add another invoice</button><button type="button" id="calc">Calculate</button></div>
<p class="error" id="error" role="alert"></p>
<div id="output" hidden>
<section class="card noprint"><h2>Amount due</h2><div class="big" id="total"></div><p class="mute" id="split"></p>
<div class="scroll"><table><thead><tr><th>Invoice</th><th>Due date</th><th class="num">Days late</th><th class="num">Principal</th><th class="num">Interest</th></tr></thead><tbody id="rows"></tbody></table></div></section>
<section class="card noprint"><h2>Demand letter (edit as needed)</h2><textarea id="letter" rows="22"></textarea>
<div class="row"><button type="button" id="copy">Copy letter</button><button type="button" class="ghost" id="print">Print / save as PDF</button></div></section>
<div class="paper pre" id="letterPrint"></div>
</div>
<style>@media screen{#letterPrint{display:none}}</style>
<section class="card noprint"><h2>How this is calculated</h2>
<p>Interest starts the day after the due date. It accrues daily (365-day year) at three times the bank rate in force that day and is added to the balance once a month. Part payments reduce principal, and interest stops being added once the principal is fully paid. Courts and Facilitation Councils may compute details differently, so treat the figure as an estimate.</p>
<p class="note">Rates last checked <span id="checked"></span>. Source for the current rate: <a href="https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=13777&amp;Mode=0" target="_blank" rel="noopener">RBI notification, 4 December 2026</a>. Earlier changes come from secondary sources.</p>
<div class="scroll"><table><thead><tr><th>Effective from</th><th class="num">Bank rate</th><th class="num">Interest (3×)</th></tr></thead><tbody id="rates"></tbody></table></div></section>`,
  },
  {
    path: 'export-invoice/index.html', depth: 1, card: ['Business & freelancing', 'Export invoice generator', 'For freelancers billing foreign clients, with LUT wording.'], tool: 'export-invoice', script: './app.js',
    title: 'Export Invoice Generator for Indian Freelancers (GST, LUT) — free PDF',
    description: 'Create an export-of-services invoice with LUT or IGST wording, SAC code and foreign currency. Save as PDF. No sign-up.',
    faq: [
      ['Do I need a LUT?', 'A GST-registered exporter can supply without paying IGST after filing a Letter of Undertaking (form RFD-11) for the financial year. Without it, IGST is paid and may be claimed as a refund.'],
      ['I am not registered for GST.', 'Choose “Not GST registered” to make a plain invoice without GST wording. Check whether your turnover or activity requires registration.'],
    ],
    body: `<h1 class="noprint">Export invoice generator</h1>
<p class="lead noprint">For freelancers and small studios billing clients outside India. Your business details are remembered on this device only.</p>
<form id="form" class="noprint" onsubmit="return false">
<section class="card"><h2>You</h2><div class="grid">
${field('supplier', 'Your name / business')}
<label>Your address<textarea id="supplierAddress" rows="2"></textarea></label>
<label>GST status<select id="mode"><option value="lut">Registered, export under LUT</option><option value="igst">Registered, paying IGST</option><option value="unregistered">Not GST registered</option></select></label>
${field('gstin', 'GSTIN')}
${field('pan', 'PAN (optional)')}
<div id="lutRow">${field('lut', 'LUT ARN')}</div>
<div id="igstRow">${field('igstRate', 'IGST rate %', 'type="number" value="18"')}</div>
<label>Bank / payment details<textarea id="bank" rows="3" placeholder="Account name, number, IFSC, SWIFT"></textarea></label>
</div><div class="row"><button type="button" class="ghost" id="forget">Forget my saved details</button></div></section>
<section class="card"><h2>Client &amp; invoice</h2><div class="grid">
${field('client', 'Client name')}
<label>Client address<textarea id="clientAddress" rows="2"></textarea></label>
${field('country', 'Client country')}
${field('invoiceNo', 'Invoice number', 'maxlength="16" placeholder="2026-27/001"')}
${field('date', 'Invoice date', 'type="date"')}
${field('dueDate', 'Due date (optional)', 'type="date"')}
<label>Currency<select id="currency"><option>USD</option><option>EUR</option><option>GBP</option><option>AUD</option><option>CAD</option><option>SGD</option><option>AED</option><option>INR</option></select></label>
${field('fx', 'Exchange rate to ₹ (optional)', 'type="number" step="any"')}
</div></section>
<section class="card"><h2>Line items</h2><div id="items"></div><div class="row"><button type="button" class="ghost" id="addItem">Add line</button></div></section>
</form>
<p class="note noprint" id="warnings" hidden></p>
<div class="paper" id="paper"></div>
<div class="row noprint"><button type="button" id="print">Print / save as PDF</button><a href="../payout-calculator/">Check what the payment will cost you →</a></div>`,
  },
  {
    path: 'payout-calculator/index.html', depth: 1, card: ['Business & freelancing', 'Foreign payment cost', 'Compare what really reaches your bank.'], tool: 'export-invoice', script: './app.js',
    title: 'Foreign Payment Fee Calculator — how much INR actually reaches you',
    description: 'Compare banks and payment platforms: fees, GST and exchange-rate markup, and the rupees you finally receive.',
    faq: [
      ['What is the mid-market rate?', 'The midpoint between buy and sell rates, shown by most currency converters. A provider’s rate below it is a hidden cost.'],
    ],
    body: `<h1>What does a foreign payment really cost?</h1>
<p class="lead">Enter the fees and rate each provider quotes you. We don’t hard-code anyone’s prices because they change often.</p>
<section class="card"><div class="grid">
${field('amount', 'Amount you are paid (foreign currency)', 'type="number" step="any"')}
${field('mid', 'Mid-market rate today (₹ per unit)', 'type="number" step="any"')}
</div></section>
<div class="grid" id="options"></div>
<section class="card" id="result" hidden><div class="scroll"><table><thead><tr><th>Provider</th><th class="num">You receive</th><th class="num">Total cost</th><th class="num">Cost %</th></tr></thead><tbody id="rows"></tbody></table></div></section>`,
  },
  {
    path: 'privacy.html', depth: 0,
    title: 'Privacy — KaamTools',
    description: 'What KaamTools stores and sends: nothing is uploaded.',
    body: `<h1>Privacy</h1>
<section class="card"><p>The tools run entirely in your browser. Images, invoices and figures you enter are not sent to us or anyone else.</p>
<p>The export invoice tool saves your own business details in this browser’s local storage so you don’t retype them. “Forget my saved details” removes them.</p>
<p>There are no analytics or advertising cookies on the site today. Our host, GitHub Pages, may log visitor IP addresses for security. If ads or analytics are added, this page will say so first.</p></section>`,
  },
];

for (const f of readdirSync(new URL('./pages/', import.meta.url)).sort()) {
  if (f.endsWith('.mjs') && !f.startsWith('_')) pages.push(...(await import(`./pages/${f}`)).default);
}

const GROUPS = ['Money', 'Exams & forms', 'Business & freelancing', 'Safety'];
const cards = pages.filter((p) => p.card);
pages.unshift({
  path: 'index.html', depth: 0,
  title: 'KaamTools — free tools for money, exam forms and small businesses in India',
  description: 'Free calculators and generators for home loans, tax, rent receipts, exam photo resizing, MSME payments and more. Private, no sign-up.',
  body: `<h1>Small tools that get paperwork done</h1>
<p class="lead">Free, no sign-up, and everything stays on your device.</p>
` + GROUPS.map((g) => {
    const list = cards.filter((p) => p.card[0] === g);
    return list.length ? `<h2>${esc(g)}</h2><div class="grid tools">${list.map((p) => `<a class="card" href="./${p.path.replace(/index\.html$/, '')}"><h2>${esc(p.card[1])}</h2><p class="mute">${esc(p.card[2])}</p></a>`).join('')}</div>` : '';
  }).join('\n'),
});
if (cards.some((p) => !GROUPS.includes(p.card[0]))) throw new Error('unknown card group');

for (const p of pages) {
  const file = DOCS + p.path;
  mkdirSync(file.slice(0, file.lastIndexOf('/')), { recursive: true });
  writeFileSync(file, page(p));
}
writeFileSync(`${DOCS}sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `<url><loc>${SITE}/${p.path.replace(/index\.html$/, '')}</loc></url>`).join('\n')}
</urlset>
`);
writeFileSync(`${DOCS}robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
writeFileSync(`${DOCS}.nojekyll`, '');
console.log(`built ${pages.length} pages`);
