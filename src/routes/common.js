const { one, many } = require('../db');
const util = require('../util');
const sitemap = require('../sitemap');
const { view, byPath, str, like } = require('./helpers');

const sec = (i) => sitemap[i];
const isEn = (req) => req.lang === 'en';
const crumbHome = (L) => ({ label: L ? 'Home' : 'Beranda', href: util.u('/') });

// Render halaman bersitemap: memuat isi CMS (pages) + data tambahan; judul & lead mengikuti halaman CMS bila ada
async function renderLeaf(req, res, name, data = {}) {
  const slug = req.path.replace(/^\//, '');
  const page = await one('SELECT * FROM pages WHERE slug = $1 AND published', [slug]);
  const L = isEn(req);
  const hit = byPath.get(req.path);
  view(req, res, name, {
    page, slug, ...data,
    title: page ? ((L && page.title_en) || page.title_id) : undefined,
    lead: page ? ((L && page.summary_en) || page.summary_id || (hit && hit.desc[L ? 1 : 0])) : undefined,
  });
}

const DOC_COLS = 'd.id, d.kind, d.spmi_stage, d.doc_number, d.doc_year, d.title_id, d.title_en, d.description_id, d.description_en, d.status, d.effective_date, d.downloads, (d.file IS NOT NULL OR d.url IS NOT NULL) AS has_link, d.unit_id, COALESCE(u.code, u.name_id) AS unit_name';

// Daftar dokumen terpublikasi dengan filter opsional
async function queryDocs({ kinds, stage, unitId, q, year, status, number, limit = 200, offset = 0, order }) {
  const params = []; const where = ['d.published'];
  if (kinds) { params.push(kinds); where.push(`d.kind = ANY($${params.length})`); }
  if (stage) { params.push(stage); where.push(`d.spmi_stage = $${params.length}`); }
  if (unitId) { params.push(unitId); where.push(`d.unit_id = $${params.length}`); }
  if (q) { params.push(like(q)); where.push(`(d.title_id ILIKE $${params.length} OR d.title_en ILIKE $${params.length} OR d.description_id ILIKE $${params.length})`); }
  if (number) { params.push(like(number)); where.push(`d.doc_number ILIKE $${params.length}`); }
  if (year) { params.push(year); where.push(`d.doc_year = $${params.length}`); }
  if (status && ['berlaku', 'arsip', 'dicabut'].includes(status)) { params.push(status); where.push(`d.status = $${params.length}`); }
  const from = 'documents d LEFT JOIN units u ON u.id = d.unit_id';
  const total = (await one(`SELECT count(*)::int AS n FROM ${from} WHERE ${where.join(' AND ')}`, params)).n;
  const rows = await many(`SELECT ${DOC_COLS} FROM ${from} WHERE ${where.join(' AND ')} ORDER BY ${order || `CASE d.status WHEN 'berlaku' THEN 0 WHEN 'arsip' THEN 1 ELSE 2 END, d.doc_year DESC NULLS LAST, d.title_id`} LIMIT ${Number(limit)} OFFSET ${Number(offset)}`, params);
  return { rows, total };
}

module.exports = { sec, isEn, crumbHome, renderLeaf, queryDocs, str, one, many };
