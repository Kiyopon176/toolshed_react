// Verifies that every language has exactly the same translation keys as English.
const load = async (l) => (await import(`../src/i18n/translations/${l}.js`)).default;
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => {
  const key = p ? `${p}.${k}` : k;
  if (v && typeof v === 'object' && !Array.isArray(v) && !('other' in v)) return flat(v, key);
  return [key];
});
const en = new Set(flat(await load('en')));
for (const l of ['ru', 'kk']) {
  const s = new Set(flat(await load(l)));
  const missing = [...en].filter((k) => !s.has(k));
  const extra = [...s].filter((k) => !en.has(k));
  console.log(l, 'keys:', s.size, '/', en.size, 'missing:', missing, 'extra:', extra);
}
