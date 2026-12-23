const express = require('express');
const { many, one } = require('../db');
const util = require('../util');
const { createCrud } = require('../admin/crud');
const { resources, menuFor } = require('../admin/resources');
const { h, str } = require('./helpers');

const router = express.Router();
const BASE = util.u('/admin');
router.use((req, res, next) => { res.locals.layout = 'layouts/dashboard'; res.locals.nav = 'admin'; res.locals.adminMenu = menuFor(req.user.role); res.locals.adminBase = BASE; next(); });
const contentRoles = (req, res, next) => (['admin', 'editor', 'petugas'].includes(req.user.role) ? next() : res.status(403).render('error', { layout: 'layouts/public', code: 403, message: 'Peran Pimpinan hanya dapat melihat dasbor dan laporan.' }));
const adminOnly = (req, res, next) => (req.user.role === 'admin' ? next() : res.status(403).render('error', { layout: 'layouts/public', code: 403, message: 'Halaman ini hanya untuk Admin Humas.' }));

// ------------------------------------------------------------------ ringkasan
router.get('/', h(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const [inbox, upcoming, scheduled, recentAudit] = await Promise.all([
    one(`SELECT (SELECT count(*) FROM service_requests WHERE status = 'baru')::int AS requests,
                (SELECT count(*) FROM service_requests WHERE status IN ('diverifikasi','dijadwalkan'))::int AS requests_open,
                (SELECT count(*) FROM complaints WHERE status IN ('diterima','diproses'))::int AS complaints,
                (SELECT count(*) FROM feedbacks WHERE status = 'baru')::int AS feedbacks,
                (SELECT count(*) FROM news WHERE published)::int AS news,
                (SELECT count(*) FROM events WHERE published AND start_at >= now())::int AS events`),
    many(`SELECT title_id AS title, start_at, type, slug FROM events WHERE start_at >= now() ORDER BY start_at LIMIT 6`),
    many(`SELECT id, code, kind, subject, name, scheduled_at FROM service_requests WHERE status = 'dijadwalkan' AND scheduled_at >= now() ORDER BY scheduled_at LIMIT 6`),
    isAdmin ? many(`SELECT l.*, u.name AS user_name FROM audit_log l LEFT JOIN users u ON u.id = l.user_id ORDER BY l.id DESC LIMIT 8`) : [],
  ]);
  res.render('admin/home', { title: 'Ringkasan', inbox, upcoming, scheduled, recentAudit, isAdmin });
}));

// ------------------------------------------------------------------ laporan layanan (cetak/CSV) - semua peran admin
async function reportData() {
  const byKind = await many(`SELECT kind, count(*)::int AS total, count(*) FILTER (WHERE status = 'baru')::int AS baru, count(*) FILTER (WHERE status = 'selesai')::int AS selesai, count(*) FILTER (WHERE status = 'ditolak')::int AS ditolak FROM service_requests GROUP BY kind ORDER BY kind`);
  const byCat = await many(`SELECT category, count(*)::int AS total, count(*) FILTER (WHERE status IN ('selesai','ditutup'))::int AS selesai FROM complaints GROUP BY category ORDER BY category`);
  const fb = await many(`SELECT kind, count(*)::int AS total, round(avg(rating)::numeric, 1) AS rating FROM feedbacks GROUP BY kind ORDER BY kind`);
  const top = await many(`SELECT title_id, kind, downloads FROM assets WHERE downloads > 0 ORDER BY downloads DESC LIMIT 10`);
  const totals = await one(`SELECT (SELECT count(*) FROM service_requests)::int AS requests, (SELECT count(*) FROM complaints)::int AS complaints, (SELECT count(*) FROM feedbacks)::int AS feedbacks, (SELECT count(*) FROM news WHERE published)::int AS news, (SELECT count(*) FROM events WHERE published)::int AS events`);
  return { byKind, byCat, fb, top, totals };
}
router.get('/laporan', h(async (req, res) => {
  const d = await reportData();
  res.render('admin/report', { title: 'Laporan Layanan', ...d, print: false });
}));
router.get('/laporan/cetak', h(async (req, res) => {
  const d = await reportData();
  res.render('admin/report', { layout: 'layouts/print', title: 'Laporan Layanan Humas UIKA', ...d, print: true });
}));
router.get('/laporan/permohonan.csv', h(async (req, res) => {
  const rows = await many(`SELECT code, kind, status, name, organization, subject, preferred_date, scheduled_at, created_at FROM service_requests ORDER BY created_at DESC`);
  const out = rows.map((r) => ({ Kode: r.code, Jenis: r.kind, Status: r.status, Pemohon: r.name, Instansi: r.organization || '', Perihal: r.subject, 'Tanggal diminta': r.preferred_date || '', Jadwal: r.scheduled_at || '', Masuk: r.created_at }));
  res.type('text/csv; charset=utf-8').set('Content-Disposition', `attachment; filename="permohonan-layanan-${new Date().toISOString().slice(0, 10)}.csv"`).send(util.toCsv(out, ['Kode', 'Jenis', 'Status', 'Pemohon', 'Instansi', 'Perihal', 'Tanggal diminta', 'Jadwal', 'Masuk']));
}));

// ------------------------------------------------------------------ jejak audit (admin)
router.get('/audit', adminOnly, h(async (req, res) => {
  const act = str(req.query.aksi, 20);
  const rows = await many(`SELECT l.*, u.name AS user_name FROM audit_log l LEFT JOIN users u ON u.id = l.user_id ${act ? 'WHERE l.action = $1' : ''} ORDER BY l.id DESC LIMIT 300`, act ? [act] : []);
  res.render('admin/audit', { title: 'Jejak Audit', rows, act });
}));

// ------------------------------------------------------------------ CMS (admin & editor)
router.use('/konten', contentRoles, createCrud({ resources, base: BASE + '/konten', nav: 'admin', canExport: true }));

module.exports = router;
