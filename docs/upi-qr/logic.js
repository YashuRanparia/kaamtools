// UPI payment link.
export const validVpa = (s) => /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,63}$/.test(s);

export function upiLink({ vpa, name, amount, note }) {
  if (!validVpa(vpa)) return null;
  // encodeURIComponent (not URLSearchParams): UPI apps expect %20 for spaces, and a literal @.
  const enc = (v) => encodeURIComponent(v).replace(/%40/g, '@');
  const parts = [`pa=${enc(vpa)}`];
  if (name) parts.push(`pn=${enc(name)}`);
  const n = Number(amount);
  if (n > 0) parts.push(`am=${n.toFixed(2)}`);
  parts.push('cu=INR');
  if (note) parts.push(`tn=${enc(note)}`);
  return `upi://pay?${parts.join('&')}`;
}
