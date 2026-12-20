import { config } from './config.js';

export const $ = (sel, root = document) => root.querySelector(sel);

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children.filter((c) => c !== null && c !== undefined));
  return node;
}

// Local date as yyyy-mm-dd (toISOString would give the UTC date).
export function todayISO() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Renders support / affiliate links only when configured.
function renderMoney() {
  const slot = $('#support');
  if (!slot) return;
  const links = [];
  for (const a of config.affiliates.filter((x) => x.tool === slot.dataset.tool)) {
    links.push(el('a', { href: a.url, rel: 'sponsored noopener', target: '_blank' }, `${a.label} (affiliate)`));
  }
  if (config.upiId) {
    const q = new URLSearchParams({ pa: config.upiId, pn: config.upiName, cu: 'INR' });
    links.push(el('a', { href: `upi://pay?${q}` }, `Support via UPI: ${config.upiId}`));
  }
  if (config.supportUrl) links.push(el('a', { href: config.supportUrl, rel: 'noopener', target: '_blank' }, 'Support this tool'));
  if (!links.length) return;
  slot.classList.add('card', 'noprint');
  for (const link of links) slot.append(el('p', {}, link));
}
renderMoney();
