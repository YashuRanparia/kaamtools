// Pure helpers for the photo / signature resizer. No DOM, so they are testable in Node.
// "KB" is treated as 1024 bytes. Targets keep a margin inside the range so that portals
// counting 1000 bytes per KB also accept the file.

export const IBPS_SOURCE = 'https://www.ibps.in/wp-content/uploads/Notification_CRP_CSA_XVI-Final.pdf';

export const PRESETS = [
  { id: 'ibps-photo', label: 'IBPS photo (200×230, 20–50 KB)', w: 200, h: 230, minKB: 20, maxKB: 50, dpi: 200, verified: true },
  { id: 'ibps-signature', label: 'IBPS signature (140×60, 10–20 KB)', w: 140, h: 60, minKB: 10, maxKB: 20, dpi: 200, verified: true, ink: true },
  { id: 'ibps-thumb', label: 'IBPS left thumb impression (240×240, 20–50 KB)', w: 240, h: 240, minKB: 20, maxKB: 50, dpi: 200, verified: true, ink: true },
  { id: 'ibps-declaration', label: 'IBPS handwritten declaration (800×400, 50–100 KB)', w: 800, h: 400, minKB: 50, maxKB: 100, dpi: 200, verified: true, ink: true },
  { id: 'photo-50', label: 'Any photo under 50 KB (200×230)', w: 200, h: 230, minKB: 20, maxKB: 50, dpi: 200 },
  { id: 'sign-20', label: 'Any signature under 20 KB (140×60)', w: 140, h: 60, minKB: 10, maxKB: 20, dpi: 200, ink: true },
  { id: 'custom', label: 'Custom size', w: 300, h: 300, minKB: 0, maxKB: 100, dpi: 200 },
];

export function kbRange(minKB, maxKB) {
  const min = Math.ceil(minKB * 1024);
  // Stay at or below maxKB*1000 bytes so both KB definitions pass.
  const max = Math.floor(maxKB * 1000);
  return { min, max: Math.max(max, min) };
}

// Find the highest quality whose encoded size fits under max.
// encode(q) resolves to a Uint8Array.
export async function fitQuality(encode, max) {
  let lo = 0.05;
  let hi = 1;
  const top = await encode(hi);
  if (top.length <= max) return { bytes: top, quality: hi };
  let best = null;
  for (let i = 0; i < 9; i++) {
    const mid = (lo + hi) / 2;
    const bytes = await encode(mid);
    if (bytes.length <= max) {
      best = { bytes, quality: mid };
      lo = mid;
    } else {
      hi = mid;
    }
  }
  if (best) return best;
  const bytes = await encode(0.05);
  return bytes.length <= max ? { bytes, quality: 0.05 } : null;
}

function assertJpeg(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) throw new Error('Not a JPEG file');
}

const hasJfif = (b) => b[2] === 0xff && b[3] === 0xe0 && b[6] === 0x4a && b[7] === 0x46 && b[8] === 0x49 && b[9] === 0x46;

// Write the DPI into the JFIF header (adding the header if the encoder left it out).
export function setJpegDpi(bytes, dpi) {
  assertJpeg(bytes);
  const density = [1, dpi >> 8, dpi & 0xff, dpi >> 8, dpi & 0xff];
  if (hasJfif(bytes)) {
    const out = bytes.slice();
    out.set(density, 13);
    return out;
  }
  const app0 = [0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, ...density, 0x00, 0x00];
  const out = new Uint8Array(bytes.length + app0.length);
  out.set([0xff, 0xd8, ...app0]);
  out.set(bytes.subarray(2), 2 + app0.length);
  return out;
}

// Grow a JPEG to at least `target` bytes with comment segments (ignored by image viewers).
export function padJpeg(bytes, target) {
  assertJpeg(bytes);
  if (bytes.length >= target) return bytes;
  const at = hasJfif(bytes) ? 4 + ((bytes[4] << 8) | bytes[5]) : 2;
  const segments = [];
  let need = target - bytes.length;
  while (need > 0) {
    const payload = Math.min(Math.max(need - 4, 0), 65533);
    const len = payload + 2;
    const seg = new Uint8Array(payload + 4).fill(0x20);
    seg.set([0xff, 0xfe, len >> 8, len & 0xff]);
    segments.push(seg);
    need -= seg.length;
  }
  const extra = segments.reduce((n, s) => n + s.length, 0);
  const out = new Uint8Array(bytes.length + extra);
  out.set(bytes.subarray(0, at));
  let pos = at;
  for (const s of segments) {
    out.set(s, pos);
    pos += s.length;
  }
  out.set(bytes.subarray(at), pos);
  return out;
}

// Source rectangle offset that keeps the image covering the whole frame.
export function placeImage(imgW, imgH, frameW, frameH, zoom, panX, panY) {
  const scale = Math.max(frameW / imgW, frameH / imgH) * zoom;
  const w = imgW * scale;
  const h = imgH * scale;
  const clamp = (v, limit) => Math.min(limit, Math.max(-limit, v));
  const px = clamp(panX, Math.max(0, (w - frameW) / 2));
  const py = clamp(panY, Math.max(0, (h - frameH) / 2));
  return { x: (frameW - w) / 2 + px, y: (frameH - h) / 2 + py, w, h, panX: px, panY: py };
}

// Turn light paper pixels pure white and darken ink. Mutates an RGBA array.
export function cleanPaper(data, threshold = 160) {
  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    if (lum >= threshold) {
      data[i] = data[i + 1] = data[i + 2] = 255;
    } else {
      data[i] *= 0.8;
      data[i + 1] *= 0.8;
      data[i + 2] *= 0.8;
    }
  }
}
