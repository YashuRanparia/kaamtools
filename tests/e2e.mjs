// Browser smoke test using the installed Edge/Chrome over the DevTools protocol (no packages).
// Usage: node tests/e2e.mjs [baseUrl] [screenshotDir]   (no baseUrl: serves ./docs locally)
import { createServer } from 'node:http';
import { readFile, writeFile, mkdtemp, rm, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const docs = fileURLToPath(new URL('../docs/', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.xml': 'application/xml', '.txt': 'text/plain' };
let base = process.argv[2];
const shots = process.argv[3];
let server;
if (!base) {
  server = createServer(async (req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    try {
      const body = await readFile(join(docs, p));
      res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
}
base = base.replace(/\/$/, '');

const browser = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find(existsSync);
assert.ok(browser, 'no Edge or Chrome found');
const profile = await mkdtemp(join(tmpdir(), 'e2e-'));
const proc = spawn(browser, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let ws;
const errors = [];
try {
  let port;
  for (let i = 0; i < 100 && !port; i++) {
    await sleep(100);
    port = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '')).split('\n')[0];
  }
  const target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) pending.get(m.id)?.(m);
    else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(`${m.params.entry.text} ${m.params.entry.url || ''}`);
    else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value || a.description).join(' '));
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id;
    pending.set(n, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)));
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  const js = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const until = async (expr, what) => {
    for (let i = 0; i < 150; i++) {
      if (await js(`Boolean(${expr})`).catch(() => false)) return;
      await sleep(100);
    }
    throw new Error(`timed out: ${what}; errors: ${errors.join(' | ')}`);
  };
  const open = async (path) => {
    await send('Page.navigate', { url: base + path });
    await until(`location.href === ${JSON.stringify(base + path)} && document.readyState === 'complete'`, `load ${path}`);
    await sleep(150);
  };
  const set = (sel, value) => js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.value = ${JSON.stringify(value)}; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  const click = (sel) => js(`document.querySelector(${JSON.stringify(sel)}).click()`);
  const shot = async (name) => {
    if (!shots) return;
    const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    await writeFile(join(shots, `${name}.png`), Buffer.from(data, 'base64'));
  };
  const noOverflow = async (path) => assert.ok(await js('document.documentElement.scrollWidth <= innerWidth'), `horizontal overflow on ${path}`);

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('DOM.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });

  const sitemap = await readFile(join(docs, 'sitemap.xml'), 'utf8');
  const paths = [...sitemap.matchAll(/<loc>[^<]*?\/kaamtools(\/[^<]*)<\/loc>/g)].map((m) => m[1]);
  assert.ok(paths.length > 8, 'sitemap paths');
  for (const p of paths) {
    await open(p);
    await noOverflow(p);
    assert.equal(await js('document.querySelectorAll("h1").length'), 1, `one h1 on ${p}`);
  }

  // Resizer: every preset must produce a file of the right pixels and size.
  await open('/photo-resizer/ibps.html');
  const png = join(profile, 'in.png');
  const data = await js(`(() => { const c = document.createElement('canvas'); c.width = 1200; c.height = 900; const x = c.getContext('2d'); for (let i = 0; i < 1500; i++) { x.fillStyle = 'hsl(' + (i * 47 % 360) + ',60%,' + (20 + i % 60) + '%)'; x.fillRect(i * 131 % 1200, i * 71 % 900, 60, 40); } return c.toDataURL().split(',')[1]; })()`);
  await writeFile(png, Buffer.from(data, 'base64'));
  const { root } = await send('DOM.getDocument');
  const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector: '#file' });
  await send('DOM.setFileInputFiles', { nodeId, files: [png] });
  await until('!document.querySelector("#make").disabled', 'image loaded');
  const presets = await js('[...document.querySelectorAll("#preset option")].map(o => o.value)');
  for (const preset of presets) {
    await set('#preset', preset);
    await click('#make');
    await until('!document.querySelector("#result").hidden || document.querySelector("#error").textContent', `make ${preset}`);
    const out = await js(`(async () => { const b = await (await fetch(document.querySelector('#download').href)).blob(); const i = await createImageBitmap(b); return { size: b.size, w: i.width, h: i.height, err: document.querySelector('#error').textContent, minKB: +document.querySelector('#minKB').value, maxKB: +document.querySelector('#maxKB').value, W: +document.querySelector('#w').value, H: +document.querySelector('#h').value }; })()`);
    assert.equal(out.err, '', preset);
    assert.equal(out.w, out.W, preset);
    assert.equal(out.h, out.H, preset);
    assert.ok(out.size >= out.minKB * 1024 && out.size <= out.maxKB * 1000, `${preset}: ${out.size} bytes outside ${out.minKB}-${out.maxKB} KB`);
  }
  await set('#preset', 'ibps-photo');
  await click('#make');
  await until('!document.querySelector("#result").hidden', 'final make');
  await shot('resizer');

  // MSME
  await open('/msme-interest/');
  await click('#calc');
  assert.match(await js('document.querySelector("#error").textContent'), /amount/);
  await set('#supplier', 'Acme Works');
  await set('#asOf', '2026-12-21');
  await set('[name=number]', 'INV-7');
  await set('[name=amount]', '100000');
  await set('[name=acceptedOn]', '2026-08-01');
  await click('#calc');
  assert.equal(await js('document.querySelector("#error").textContent'), '');
  assert.match(await js('document.querySelector("#total").textContent'), /^₹1,0\d,\d{3}\.\d{2}$/);
  assert.match(await js('document.querySelector("#letter").value'), /INV-7/);
  await noOverflow('msme result');
  await shot('msme');
  await send('Emulation.setEmulatedMedia', { media: 'print' });
  await js('window.dispatchEvent(new Event("beforeprint"))');
  assert.match(await js('document.body.innerText'), /Subject: Demand for delayed payment/);
  assert.doesNotMatch(await js('document.body.innerText'), /How this is calculated|Questions/);
  await send('Emulation.setEmulatedMedia', { media: '' });

  // Invoice
  await open('/export-invoice/');
  await set('#supplier', 'Asha Dev Studio');
  await set('#client', 'Globex <b>Inc</b>');
  await set('#invoiceNo', '2026-27/001');
  await set('[name=desc]', 'Web development');
  await set('[name=rate]', '1500');
  const paper = await js('document.querySelector("#paper").innerText');
  assert.match(paper, /USD One Thousand Five Hundred only/);
  assert.match(paper, /WITHOUT PAYMENT OF INTEGRATED TAX/);
  assert.match(paper, /Globex <b>Inc<\/b>/);
  assert.doesNotMatch(paper, /null|undefined|NaN/);
  await set('#mode', 'unregistered');
  assert.doesNotMatch(await js('document.querySelector("#paper").innerText'), /INTEGRATED TAX|TAX INVOICE/);
  await set('#mode', 'lut');
  await noOverflow('invoice filled');
  await shot('invoice');
  await open('/export-invoice/');
  assert.equal(await js('document.querySelector("#supplier").value'), 'Asha Dev Studio', 'profile remembered');

  // Payout
  await open('/payout-calculator/');
  await set('#amount', '1000');
  await set('#mid', '90');
  await set('.option:nth-child(1) [name=feePct]', '4');
  await set('.option:nth-child(2) [name=feePct]', '1');
  assert.match(await js('document.querySelector("#rows tr").textContent'), /Option B ★ best/);
  await noOverflow('payout filled');
  await shot('payout');

  // Per-tool checks.
  const upload = async (sel, files) => {
    const { root } = await send('DOM.getDocument');
    const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector: sel });
    await send('DOM.setFileInputFiles', { nodeId, files });
  };
  const makePng = async (name, w, h) => {
    const b64 = await js(`(() => { const c = document.createElement('canvas'); c.width = ${w}; c.height = ${h}; const x = c.getContext('2d'); for (let i = 0; i < 3000; i++) { x.fillStyle = 'hsl(' + (i * 47 % 360) + ',60%,' + (20 + i % 60) + '%)'; x.fillRect(i * 131 % ${w}, i * 71 % ${h}, 30, 20); } return c.toDataURL().split(',')[1]; })()`);
    const file = join(profile, name);
    await writeFile(file, Buffer.from(b64, 'base64'));
    return file;
  };
  const helpers = { open, set, click, js, until, shot, noOverflow, upload, makePng, send, assert, shots };
  const checksDir = fileURLToPath(new URL('./checks/', import.meta.url));
  for (const name of (await readdir(checksDir)).sort()) {
    const { default: check } = await import(`./checks/${name}`);
    try {
      await check(helpers);
      await noOverflow(name);
    } catch (err) {
      err.message = `${name}: ${err.message}`;
      throw err;
    }
  }

  await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 800, deviceScaleFactor: 1, mobile: false });
  await open('/');
  await shot('home-desktop');

  assert.deepEqual(errors, [], 'console errors');
  console.log(`E2E passed against ${base} (${paths.length} pages, ${presets.length} presets)`);
} finally {
  ws?.close();
  const exited = new Promise((r) => proc.once('exit', r));
  proc.kill();
  await exited;
  server?.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(() => {});
}
