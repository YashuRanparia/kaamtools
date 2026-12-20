export const field = (id, label, attrs = '') => `<label>${label}<input id="${id}" ${attrs}></label>`;
export const num = (id, label, attrs = '') => field(id, label, `type="number" min="0" step="any" inputmode="decimal" ${attrs}`);
