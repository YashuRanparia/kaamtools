// A minimal PDF writer: one JPEG per page. No DOM, no dependencies.

const A4 = { w: 595.28, h: 841.89 };

/**
 * images: [{ jpeg: Uint8Array (baseline RGB), width, height }] in pixels.
 * pageSize: 'a4' (image centred with a margin, portrait or landscape to suit) or 'fit' (page = image).
 */
export function makePdf(images, pageSize = 'a4') {
  if (!images.length) throw new Error('Add at least one image.');
  const enc = new TextEncoder();
  const chunks = [];
  const offsets = [];
  let length = 0;
  const push = (data) => {
    const bytes = typeof data === 'string' ? enc.encode(data) : data;
    chunks.push(bytes);
    length += bytes.length;
  };
  const object = (n, body, stream) => {
    offsets[n] = length;
    push(`${n} 0 obj\n${body}\n`);
    if (stream) {
      push('stream\n');
      push(stream);
      push('\nendstream\n');
    }
    push('endobj\n');
  };

  push('%PDF-1.4\n');
  push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
  // Objects: 1 catalog, 2 page tree, then page / content / image for each picture.
  const kids = images.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, `<< /Type /Pages /Count ${images.length} /Kids [${kids}] >>`);
  const f = (n) => Number(n.toFixed(2));
  images.forEach((img, i) => {
    const page = 3 + i * 3;
    let pw;
    let ph;
    let w;
    let h;
    if (pageSize === 'fit') {
      // Treat pixels as 150 DPI.
      pw = w = f((img.width * 72) / 150);
      ph = h = f((img.height * 72) / 150);
    } else {
      const landscape = img.width > img.height;
      pw = landscape ? A4.h : A4.w;
      ph = landscape ? A4.w : A4.h;
      const scale = Math.min((pw - 36) / img.width, (ph - 36) / img.height);
      w = f(img.width * scale);
      h = f(img.height * scale);
    }
    const content = enc.encode(`q ${w} 0 0 ${h} ${f((pw - w) / 2)} ${f((ph - h) / 2)} cm /Im0 Do Q`);
    object(page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 ${page + 2} 0 R >> >> /Contents ${page + 1} 0 R >>`);
    object(page + 1, `<< /Length ${content.length} >>`, content);
    object(page + 2, `<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.jpeg.length} >>`, img.jpeg);
  });

  const count = 3 + images.length * 3;
  const xref = length;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let n = 1; n < count; n++) push(`${String(offsets[n]).padStart(10, '0')} 00000 n \n`);
  push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const out = new Uint8Array(length);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

// Quality/scale steps from best to smallest.
export const STEPS = [
  [1, 0.9], [1, 0.8], [1, 0.65], [0.8, 0.75], [0.8, 0.6], [0.65, 0.65], [0.65, 0.5], [0.5, 0.6], [0.5, 0.45], [0.4, 0.45], [0.3, 0.4],
];

// build(scale, quality) resolves to PDF bytes. Returns the first that fits, else the smallest.
export async function fitPdf(build, maxBytes) {
  let last;
  for (const [scale, quality] of STEPS) {
    last = await build(scale, quality);
    if (!maxBytes || last.length <= maxBytes) return { bytes: last, fits: true, scale, quality };
  }
  return { bytes: last, fits: false };
}
