const { many } = require('./db');

let cache = null;
let loadedAt = 0;

async function load(force = false) {
  if (!force && cache && Date.now() - loadedAt < 30000) return cache;
  const rows = await many('SELECT key, value_id, value_en FROM settings');
  cache = {};
  for (const r of rows) cache[r.key] = { id: r.value_id || '', en: r.value_en || '' };
  loadedAt = Date.now();
  return cache;
}

let fl = null; let flAt = 0;
async function footerLinks() {
  if (fl && Date.now() - flAt < 30000) return fl;
  fl = await many(`SELECT title_id, title_en, url FROM quick_links WHERE published AND grp = 'footer' ORDER BY sort, id`);
  flAt = Date.now();
  return fl;
}
function clear() { cache = null; fl = null; }

module.exports = { load, clear, footerLinks };
