import { num } from './_util.mjs';

const faq = [
  ['Are my documents uploaded?', 'No. The PDF is built inside your browser, so certificates and ID scans never leave your device.'],
  ['How does it meet the size limit?', 'It lowers JPEG quality and then resolution step by step until the file fits. Open the PDF and check the text is readable before you submit it.'],
];
const body = (h1, lead, max) => `<h1>${h1}</h1>
<p class="lead">${lead}</p>
<section class="card">
<label>Choose images (in page order)<input id="files" type="file" accept="image/*" multiple></label>
<ol id="list"></ol>
<div class="grid">
<label>Page size<select id="pageSize"><option value="a4">A4</option><option value="fit">Same shape as the image</option></select></label>
${num('maxKB', 'Maximum size in KB (blank = best quality)', `value="${max}"`)}
</div>
<div class="row"><button type="button" id="make" disabled>Create PDF</button></div>
<p class="error" id="error" role="alert"></p>
<div id="result" hidden><p id="info"></p><a class="btn" id="download" download="document.pdf">Download PDF</a></div>
</section>`;

export default [
  {
    path: 'image-to-pdf/index.html', depth: 1, tool: 'image-to-pdf', script: './app.js', faq,
    card: ['Exams & forms', 'Photos to PDF under a size limit', 'Certificates and ID scans as one small PDF, never uploaded.'],
    title: 'JPG to PDF under 500 KB / 200 KB — free, private, no upload',
    description: 'Combine photos of certificates or documents into one PDF below the size limit a portal asks for. Runs in your browser.',
    body: body('Images to PDF, under a size limit', 'Turn photos of certificates and documents into one PDF small enough to upload.', 500),
  },
];
