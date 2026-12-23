const express = require('express');
const { many, one, query } = require('../db');
const util = require('../util');
const sitemap = require('../sitemap');
const { h, leaves, str, isEmail, intOr, like, formLimiter, lookupLimiter, pager } = require('./helpers');
const { renderLeaf, isEn, crumbHome } = require('./common');

const router = express.Router();
const custom = {}; // path sitemap -> handler khusus (sisanya memakai halaman CMS generik)
const leaf = (path, fn) => { custom[path] = h(fn); };
const P = (si, ci) => sitemap[si].children[ci].path;
const secOf = (path) => sitemap.find((s) => path.indexOf(s.path) === 0);
const crumbsTo = (L, path, last) => {
  const s = secOf(path); const i = L ? 1 : 0; const out = [crumbHome(L)];
  if (s) { out.push({ label: s.title[i], href: util.u(s.path) }); const c = s.children.find((x) => x.path === path); if (c && last) out.push({ label: c.title[i], href: util.u(c.path) }); else if (c) out.push({ label: c.title[i] }); }
  if (last) out.push({ label: last });
  return out;
};
const EVT_TYPES = ['akademik', 'kemahasiswaan', 'seminar', 'pmb', 'humas', 'kunjungan', 'libur', 'lainnya'];
const dayKey = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: util.TZ });
const safeUrl = (u) => (/^https?:\/\//i.test(u || '') || /^\/uploads\//.test(u || '') ? u : null);

// Alamat halaman (sitemap) yang dipakai ulang
const S = { tim: P(0, 1), berita: P(1, 0), agenda: P(1, 1), press: P(1, 2), foto: P(2, 0), video: P(2, 1), podcast: P(2, 2), cerita: P(3, 0), ortu: P(3, 1), tokoh: P(3, 2),
  pmb: P(4, 0), promo: P(4, 1), spmb: P(4, 2), brand: P(6, 0), templ: P(6, 1), laporan: P(6, 2), kritik: P(7, 0), keluhan: P(7, 1), kontak: P(7, 2) };
const REQ_PAGES = [[P(5, 0), 'audiensi'], [P(5, 1), 'peliputan'], [P(5, 2), 'campus_visit'], [P(5, 3), 'dokumentasi'], [P(5, 4), 'izin_kegiatan'], [P(5, 5), 'izin_publikasi']];
const NEWS_DETAIL = '/info-terbaru/baca';

// ------------------------------------------------------------------ bahasa, robots, sitemap.xml
router.get('/bahasa/:code', (req, res) => {
  const code = req.params.code === 'en' ? 'en' : 'id';
  res.setHeader('Set-Cookie', `humas_lang=${code}; Path=${util.getBasePath() || '/'}; Max-Age=31536000; SameSite=Lax${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
  res.redirect(util.safeNext(req.query.next, util.u('/')));
});
router.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(`User-agent: *\nDisallow: ${util.u('/admin')}\nDisallow: ${util.u('/masuk')}\nDisallow: ${util.u('/akun')}\nDisallow: ${util.u('/captcha.svg')}\nDisallow: ${util.u('/cari')}\nSitemap: ${res.locals.baseUrl}/sitemap.xml\n`);
});
router.get('/sitemap.xml', h(async (req, res) => {
  const base = res.locals.baseUrl;
  const urls = ['/', '/peta-situs'];
  sitemap.forEach((s) => { urls.push(s.path); s.children.forEach((c) => urls.push(c.path)); });
  (await many('SELECT slug FROM events WHERE published')).forEach((x) => urls.push(`${S.agenda}/${x.slug}`));
  (await many('SELECT slug FROM news WHERE published')).forEach((x) => urls.push(`${NEWS_DETAIL}/${x.slug}`));
  const esc = (s) => s.replace(/&/g, '&amp;');
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${esc(base + u)}</loc></url>`).join('\n')}\n</urlset>`);
}));
router.get('/kalender', (req, res) => res.redirect(301, util.u(S.agenda)));
router.get('/peta-situs', (req, res) => {
  const L = isEn(req);
  res.render('public/sitemap-html', { title: L ? 'Site Map' : 'Peta Situs', lead: '', crumbs: [crumbHome(L), { label: L ? 'Site Map' : 'Peta Situs' }] });
});

// ------------------------------------------------------------------ pencarian (berita, agenda, halaman)
router.get('/cari', h(async (req, res) => {
  const q = str(req.query.q, 80); const L = isEn(req);
  let news = []; let events = []; let pages = [];
  if (q.length >= 2) {
    const p = [like(q)];
    [news, events, pages] = await Promise.all([
      many(`SELECT slug, kind, title_id, title_en, summary_id, summary_en, published_at FROM news WHERE published AND (title_id ILIKE $1 OR title_en ILIKE $1 OR summary_id ILIKE $1 OR body_id ILIKE $1) ORDER BY published_at DESC LIMIT 20`, p),
      many(`SELECT slug, type, title_id, title_en, start_at FROM events WHERE published AND (title_id ILIKE $1 OR title_en ILIKE $1 OR description_id ILIKE $1 OR location ILIKE $1) ORDER BY start_at DESC LIMIT 20`, p),
      many(`SELECT slug, title_id, title_en, summary_id, summary_en FROM pages WHERE published AND (title_id ILIKE $1 OR title_en ILIKE $1 OR summary_id ILIKE $1 OR body_id ILIKE $1) ORDER BY title_id LIMIT 20`, p),
    ]);
  }
  res.render('public/search', { q, news, events, pages, title: L ? 'Search' : 'Pencarian', lead: '', crumbs: [crumbHome(L), { label: L ? 'Search' : 'Pencarian' }] });
}));

// ------------------------------------------------------------------ unduhan aset (hitung unduhan, lalu arahkan)
router.get('/aset/:id/unduh', h(async (req, res, next) => {
  const id = intOr(req.params.id);
  const a = id ? await one('SELECT id, file, url FROM assets WHERE id = $1 AND published', [id]) : null;
  const target = a && safeUrl(a.file || a.url);
  if (!target) return next();
  await query('UPDATE assets SET downloads = downloads + 1 WHERE id = $1', [a.id]);
  res.redirect(target.startsWith('/') ? util.u(target) : target);
}));

// ------------------------------------------------------------------ beranda
router.get('/', h(async (req, res) => {
  const [quick, news, events, photos, videos, testi, pmb] = await Promise.all([
    many(`SELECT * FROM quick_links WHERE published AND grp = 'akses_cepat' ORDER BY sort, id`),
    many(`SELECT * FROM news WHERE published ORDER BY pinned DESC, published_at DESC LIMIT 6`),
    many(`SELECT * FROM events WHERE published AND COALESCE(end_at, start_at) >= now() ORDER BY start_at LIMIT 4`),
    many(`SELECT * FROM gallery_items WHERE published AND kind = 'foto' AND image IS NOT NULL ORDER BY taken_on DESC NULLS LAST, id DESC LIMIT 6`),
    many(`SELECT * FROM gallery_items WHERE published AND kind IN ('video','reels','promo') AND video_url IS NOT NULL ORDER BY taken_on DESC NULLS LAST, id DESC LIMIT 3`),
    many(`SELECT * FROM testimonials WHERE published AND featured ORDER BY sort, id LIMIT 3`),
    many(`SELECT * FROM pmb_items WHERE published AND kind = 'gelombang' AND (close_date IS NULL OR close_date >= CURRENT_DATE) ORDER BY open_date NULLS LAST, sort LIMIT 3`),
  ]);
  res.render('public/home', { quick, news, events, photos, videos, testi, pmb, spmb: S.spmb, title: '', lead: '', crumbs: null, bodyClass: 'home' });
}));

// ------------------------------------------------------------------ TENTANG KAMI
leaf(S.tim, async (req, res) => {
  const [pimpinan, tim] = await Promise.all([
    many(`SELECT * FROM staff WHERE published AND kind = 'pimpinan' ORDER BY sort, id`),
    many(`SELECT * FROM staff WHERE published AND kind = 'tim' ORDER BY sort, id`),
  ]);
  await renderLeaf(req, res, 'public/structure', { pimpinan, tim });
});

// ------------------------------------------------------------------ INFO TERBARU
async function newsList(req, res, kinds, view, extra = {}) {
  const per = 9; const page = Math.max(1, intOr(req.query.page, 1));
  const kind = kinds.includes(str(req.query.jenis, 16)) ? str(req.query.jenis, 16) : '';
  const use = kind ? [kind] : kinds;
  const total = (await one(`SELECT count(*)::int AS n FROM news WHERE published AND kind = ANY($1)`, [use])).n;
  const pg = pager(total, page, per);
  const rows = await many(`SELECT * FROM news WHERE published AND kind = ANY($1) ORDER BY pinned DESC, published_at DESC LIMIT ${per} OFFSET ${(pg.page - 1) * per}`, [use]);
  const upcoming = await many(`SELECT slug, type, title_id, title_en, start_at FROM events WHERE published AND COALESCE(end_at, start_at) >= now() ORDER BY start_at LIMIT 5`);
  await renderLeaf(req, res, view, { rows, pg, kinds, flt: { jenis: kind }, upcoming, ...extra });
}
leaf(S.berita, (req, res) => newsList(req, res, ['berita', 'update'], 'public/news'));
leaf(S.press, (req, res) => newsList(req, res, ['press_release', 'klarifikasi'], 'public/news'));
router.get(`${NEWS_DETAIL}/:slug`, h(async (req, res, next) => {
  const n = await one('SELECT * FROM news WHERE slug = $1 AND published', [req.params.slug]);
  if (!n) return next();
  const L = isEn(req);
  const back = ['press_release', 'klarifikasi'].includes(n.kind) ? S.press : S.berita;
  const related = await many(`SELECT slug, title_id, title_en, published_at FROM news WHERE published AND kind = $1 AND id <> $2 ORDER BY published_at DESC LIMIT 4`, [n.kind, n.id]);
  res.render('public/news-detail', { n, back, related, title: (L && n.title_en) || n.title_id, lead: '', crumbs: crumbsTo(L, back, (L && n.title_en) || n.title_id), metaDescription: (L && n.summary_en) || n.summary_id || '' });
}));

// ---- agenda kampus (kalender)
async function calendarItems(from, to, tipe) {
  const ev = await many(`SELECT id, slug, type, title_id, title_en, start_at, end_at, all_day, location, mode FROM events
      WHERE published AND start_at < $2 AND COALESCE(end_at, start_at) >= $1 ${tipe ? 'AND type = $3' : ''} ORDER BY start_at`, tipe ? [from, to, tipe] : [from, to]);
  return ev.map((e) => ({ ...e, href: util.u(`${S.agenda}/${e.slug}`) }));
}
leaf(S.agenda, async (req, res) => {
  const nowKey = dayKey(new Date());
  let ym = str(req.query.bulan, 7);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ym)) ym = nowKey.slice(0, 7);
  const [y, m] = ym.split('-').map(Number);
  const tipe = EVT_TYPES.includes(str(req.query.jenis, 16)) ? str(req.query.jenis, 16) : '';
  const mode = str(req.query.tampil, 8) === 'daftar' ? 'daftar' : 'bulan';
  const dow = new Date(Date.UTC(y, m - 1, 1, 12)).getUTCDay();
  const lead = (dow + 6) % 7; // pekan dimulai Senin
  const dim = new Date(Date.UTC(y, m, 0, 12)).getUTCDate();
  const weeksN = Math.ceil((lead + dim) / 7);
  const cellDate = (i) => new Date(Date.UTC(y, m - 1, 1 - lead + i, 12)).toISOString().slice(0, 10);
  const gridStart = cellDate(0); const gridEndEx = cellDate(weeksN * 7);
  const items = await calendarItems(new Date(`${gridStart}T00:00:00+07:00`), new Date(`${gridEndEx}T00:00:00+07:00`), tipe);
  const cells = [];
  for (let i = 0; i < weeksN * 7; i++) { const d = cellDate(i); cells.push({ date: d, day: Number(d.slice(8)), out: d.slice(0, 7) !== ym, today: d === nowKey, items: [] }); }
  const idx = new Map(cells.map((c, i) => [c.date, i]));
  items.forEach((it) => {
    let k = dayKey(it.start_at); const last = dayKey(it.end_at || it.start_at);
    for (let guard = 0; guard < 40 && k <= last; guard++) {
      if (idx.has(k)) cells[idx.get(k)].items.push(it);
      k = new Date(new Date(k + 'T12:00:00Z').getTime() + 86400000).toISOString().slice(0, 10);
    }
  });
  const weeks = []; for (let i = 0; i < weeksN; i++) weeks.push(cells.slice(i * 7, i * 7 + 7));
  const shift = (n) => new Date(Date.UTC(y, m - 1 + n, 1, 12)).toISOString().slice(0, 7);
  const inMonth = items.filter((it) => dayKey(it.start_at).slice(0, 7) === ym || dayKey(it.end_at || it.start_at).slice(0, 7) === ym);
  const monthName = new Date(Date.UTC(y, m - 1, 1, 12)).toLocaleDateString(isEn(req) ? 'en-GB' : 'id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  await renderLeaf(req, res, 'public/calendar', { weeks, ym, prev: shift(-1), next: shift(1), monthName, flt: { tipe, tampil: mode }, list: inMonth, types: EVT_TYPES, todayYm: nowKey.slice(0, 7) });
});
const fmtIcs = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
router.get('/info-terbaru/kalender.ics', h(async (req, res) => {
  const items = await calendarItems(new Date(Date.now() - 30 * 86400000), new Date(Date.now() + 400 * 86400000), '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Humas UIKA//ID', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Agenda Kampus UIKA'];
  items.forEach((e) => {
    lines.push('BEGIN:VEVENT', `UID:humas-${e.id}@uika-bogor.ac.id`, `DTSTAMP:${fmtIcs(new Date())}`, `DTSTART:${fmtIcs(e.start_at)}`, `DTEND:${fmtIcs(e.end_at || new Date(new Date(e.start_at).getTime() + 3600000))}`,
      `SUMMARY:${util.icsEscape(e.title_id)}`, `LOCATION:${util.icsEscape(e.location || '')}`, `URL:${res.locals.baseUrl}${S.agenda}/${e.slug}`, 'END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  res.type('text/calendar; charset=utf-8').send(lines.join('\r\n'));
}));
router.get(`${S.agenda}/:slug`, h(async (req, res, next) => {
  const e = await one('SELECT * FROM events WHERE slug = $1 AND published', [req.params.slug]);
  if (!e) return next();
  const L = isEn(req);
  const photos = await many(`SELECT * FROM gallery_items WHERE published AND event_id = $1 AND image IS NOT NULL ORDER BY sort, id LIMIT 12`, [e.id]);
  res.render('public/event-detail', { e, photos, title: (L && e.title_en) || e.title_id, lead: '', crumbs: crumbsTo(L, S.agenda, (L && e.title_en) || e.title_id), metaDescription: (L && e.description_en) || e.description_id || '' });
}));
router.get(`${S.agenda}/:slug/ics`, h(async (req, res, next) => {
  const e = await one('SELECT * FROM events WHERE slug = $1 AND published', [req.params.slug]);
  if (!e) return next();
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Humas UIKA//ID', 'BEGIN:VEVENT', `UID:humas-event-${e.id}@uika-bogor.ac.id`, `DTSTAMP:${fmtIcs(new Date())}`, `DTSTART:${fmtIcs(e.start_at)}`, `DTEND:${fmtIcs(e.end_at || new Date(new Date(e.start_at).getTime() + 3600000))}`,
    `SUMMARY:${util.icsEscape(e.title_id)}`, `LOCATION:${util.icsEscape(e.location || e.online_url || '')}`, 'END:VEVENT', 'END:VCALENDAR'];
  res.type('text/calendar; charset=utf-8').set('Content-Disposition', `attachment; filename="${e.slug}.ics"`).send(lines.join('\r\n'));
}));

// ------------------------------------------------------------------ GALERI KAMPUS
leaf(S.foto, async (req, res) => {
  const rows = await many(`SELECT * FROM gallery_items WHERE published AND kind = 'foto' ORDER BY taken_on DESC NULLS LAST, sort, id DESC LIMIT 300`);
  const albums = {};
  rows.forEach((g) => { const k = g.album || (isEn(req) ? 'Other photos' : 'Foto lainnya'); (albums[k] = albums[k] || []).push(g); });
  await renderLeaf(req, res, 'public/gallery', { albums, mode: 'foto' });
});
const videoLeaf = (path, kinds, mode) => leaf(path, async (req, res) => {
  const rows = await many(`SELECT * FROM gallery_items WHERE published AND kind = ANY($1) ORDER BY taken_on DESC NULLS LAST, sort, id DESC LIMIT 200`, [kinds]);
  await renderLeaf(req, res, 'public/videos', { rows, mode });
});
videoLeaf(S.video, ['video', 'reels'], 'video');
videoLeaf(S.podcast, ['podcast'], 'podcast');
videoLeaf(S.promo, ['promo'], 'promo');

// ------------------------------------------------------------------ TESTIMONI
const testiLeaf = (path, kinds) => leaf(path, async (req, res) => {
  const rows = await many(`SELECT * FROM testimonials WHERE published AND kind = ANY($1) ORDER BY featured DESC, sort, id`, [kinds]);
  await renderLeaf(req, res, 'public/testimonials', { rows, kinds });
});
testiLeaf(S.cerita, ['alumni', 'mahasiswa']);
testiLeaf(S.ortu, ['orang_tua']);
testiLeaf(S.tokoh, ['tokoh', 'mitra']);

// ------------------------------------------------------------------ PROMOSI & PMB
leaf(S.pmb, async (req, res) => {
  const rows = await many(`SELECT * FROM pmb_items WHERE published ORDER BY array_position(ARRAY['gelombang','jalur','beasiswa','biaya','info'], kind), sort, open_date NULLS LAST, id`);
  const today = dayKey(new Date());
  const dk = (d) => (d ? dayKey(d) : null);
  rows.forEach((r) => { r.isOpen = !dk(r.close_date) || dk(r.close_date) >= today; });
  await renderLeaf(req, res, 'public/pmb', { rows, spmb: S.spmb });
});
leaf(S.spmb, async (req, res) => {
  await renderLeaf(req, res, 'public/spmb', { spmbUrl: safeUrl(res.locals.setting('spmb_url')), linktree: safeUrl(res.locals.setting('linktree_pmb')) });
});

// ------------------------------------------------------------------ BRAND & PUBLIKASI
leaf(S.brand, async (req, res) => {
  const rows = await many(`SELECT * FROM assets WHERE published AND kind IN ('logo','warna','font') ORDER BY array_position(ARRAY['logo','warna','font'], kind), sort, id`);
  await renderLeaf(req, res, 'public/brand', { logos: rows.filter((r) => r.kind === 'logo'), colors: rows.filter((r) => r.kind === 'warna'), fonts: rows.filter((r) => r.kind === 'font') });
});
leaf(S.templ, async (req, res) => {
  const rows = await many(`SELECT * FROM assets WHERE published AND kind IN ('template','aset') ORDER BY kind, sort, id`);
  await renderLeaf(req, res, 'public/assets', { rows, heading: null });
});
leaf(S.laporan, async (req, res) => {
  const rows = await many(`SELECT * FROM assets WHERE published AND kind IN ('laporan','infografis') ORDER BY year DESC NULLS LAST, kind, sort, id`);
  await renderLeaf(req, res, 'public/assets', { rows, heading: 'year' });
});

// ------------------------------------------------------------------ LAYANAN PUBLIK (6 formulir permohonan + pelacakan)
// bantuan: data judul/crumb saat render ulang dari POST
async function rl(req, res, path) {
  const L = isEn(req); const hit = sitemap.flatMap((s) => s.children).find((c) => c.path === path);
  const page = await one('SELECT * FROM pages WHERE slug = $1 AND published', [path.replace(/^\//, '')]);
  return { page, slug: path.replace(/^\//, ''), title: page ? ((L && page.title_en) || page.title_id) : hit.title[L ? 1 : 0], lead: hit.desc[L ? 1 : 0], crumbs: crumbsTo(L, path) };
}
REQ_PAGES.forEach(([path, kind]) => {
  leaf(path, async (req, res) => {
    const kode = str(req.query.kode, 20).toUpperCase(); const email = str(req.query.email, 160).toLowerCase();
    let tracking = null; let trackMiss = false;
    if (kode && email) {
      tracking = await one(`SELECT code, kind, subject, status, reply, scheduled_at, created_at, updated_at FROM service_requests WHERE code = $1 AND lower(email) = $2`, [kode, email]);
      trackMiss = !tracking;
    }
    await renderLeaf(req, res, 'public/request', { kind, form: {}, errors: [], tracking, trackMiss, flt: { kode, email } });
  });
  router.get(path, lookupLimiter);
  router.post(path, formLimiter, h(async (req, res) => {
    const L = isEn(req); const t = (a, b) => (L ? b : a);
    if (str(req.body.website)) { req.flash('success', t('Permohonan diterima.', 'Request received.')); return res.redirect(util.u(path)); }
    const form = { name: str(req.body.name, 120), email: str(req.body.email, 160).toLowerCase(), phone: str(req.body.phone, 30), organization: str(req.body.organization, 160),
      subject: str(req.body.subject, 160), details: str(req.body.details, 3000), preferred_date: str(req.body.preferred_date, 10), preferred_time: str(req.body.preferred_time, 30),
      attendees: intOr(req.body.attendees), location: str(req.body.location, 160) };
    const errors = [];
    if (form.name.length < 3) errors.push(t('Nama wajib diisi.', 'Name is required.'));
    if (!isEmail(form.email)) errors.push(t('Email tidak valid.', 'Invalid email.'));
    if (form.phone && !/^[0-9+\-\s]{8,20}$/.test(form.phone)) errors.push(t('Nomor telepon tidak valid.', 'Invalid phone number.'));
    if (form.subject.length < 5) errors.push(t('Perihal wajib diisi (min. 5 karakter).', 'Subject is required (min. 5 characters).'));
    if (form.details.length < 20) errors.push(t('Uraian kebutuhan minimal 20 karakter.', 'Please describe your need (min. 20 characters).'));
    if (form.preferred_date && !/^\d{4}-\d{2}-\d{2}$/.test(form.preferred_date)) errors.push(t('Tanggal tidak valid.', 'Invalid date.'));
    if (form.attendees !== null && (form.attendees < 1 || form.attendees > 5000)) errors.push(t('Jumlah peserta tidak valid.', 'Invalid number of attendees.'));
    if (errors.length) return res.status(422).render('public/request', { ...(await rl(req, res, path)), kind, form, errors, tracking: null, trackMiss: false, flt: { kode: '', email: '' } });
    let code = null;
    for (let k = 0; k < 5 && !code; k++) {
      const c = util.randomCode(7, 'HUM');
      try {
        await query(`INSERT INTO service_requests (code, kind, name, email, phone, organization, subject, details, preferred_date, preferred_time, attendees, location) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
          [c, kind, form.name, form.email, form.phone || null, form.organization || null, form.subject, form.details, form.preferred_date || null, form.preferred_time || null, form.attendees, form.location || null]);
        code = c;
      } catch (err) { if (err.code !== '23505') throw err; }
    }
    req.flash('success', t(`Permohonan terkirim. Kode pelacakan Anda: ${code}. Simpan kode ini bersama email Anda untuk melihat status.`, `Request sent. Your tracking code: ${code}. Keep it together with your email to check the status.`));
    res.redirect(util.u(path));
  }));
});

// ------------------------------------------------------------------ ASPIRASI & BANTUAN
leaf(S.kritik, async (req, res) => { await renderLeaf(req, res, 'public/feedback', { form: {}, errors: [] }); });
router.post(S.kritik, formLimiter, h(async (req, res) => {
  const L = isEn(req); const t = (a, b) => (L ? b : a);
  if (str(req.body.website)) { req.flash('success', t('Terima kasih atas masukan Anda.', 'Thank you for your feedback.')); return res.redirect(util.u(S.kritik)); }
  const rating = intOr(req.body.rating);
  const form = { kind: str(req.body.kind, 12), name: str(req.body.name, 120), email: str(req.body.email, 160).toLowerCase(), message: str(req.body.message, 3000), rating: rating >= 1 && rating <= 5 ? rating : null };
  const errors = [];
  if (!['kritik', 'saran', 'apresiasi', 'pertanyaan'].includes(form.kind)) errors.push(t('Pilih jenis masukan.', 'Select the type of feedback.'));
  if (form.email && !isEmail(form.email)) errors.push(t('Email tidak valid.', 'Invalid email.'));
  if (form.message.length < 10) errors.push(t('Pesan minimal 10 karakter.', 'Message must be at least 10 characters.'));
  if (errors.length) return res.status(422).render('public/feedback', { ...(await rl(req, res, S.kritik)), form, errors });
  await query('INSERT INTO feedbacks (kind, name, email, message, rating) VALUES ($1,$2,$3,$4,$5)', [form.kind, form.name || null, form.email || null, form.message, form.rating]);
  req.flash('success', t('Terima kasih. Masukan Anda telah kami terima.', 'Thank you. Your feedback has been received.'));
  res.redirect(util.u(S.kritik));
}));

leaf(S.keluhan, async (req, res) => {
  const kode = str(req.query.kode, 20).toUpperCase();
  const tracking = kode ? await one('SELECT code, category, subject, status, public_reply, created_at, updated_at FROM complaints WHERE code = $1', [kode]) : null;
  await renderLeaf(req, res, 'public/complaint', { tracking, trackMiss: !!kode && !tracking, flt: { kode }, form: {}, errors: [] });
});
router.get(S.keluhan, lookupLimiter);
router.post(S.keluhan, formLimiter, h(async (req, res) => {
  const L = isEn(req); const t = (a, b) => (L ? b : a);
  if (str(req.body.website)) { req.flash('success', t('Laporan diterima.', 'Report received.')); return res.redirect(util.u(S.keluhan)); }
  const anon = !!req.body.anonim;
  const form = { category: str(req.body.category, 24), subject: str(req.body.subject, 160), description: str(req.body.description, 4000), evidence_url: str(req.body.evidence_url, 300),
    reporter_name: anon ? '' : str(req.body.reporter_name, 120), reporter_contact: anon ? '' : str(req.body.reporter_contact, 160), anonim: anon };
  const errors = [];
  if (!['layanan_humas', 'informasi_keliru', 'media_sosial', 'fasilitas', 'lainnya'].includes(form.category)) errors.push(t('Pilih kategori keluhan.', 'Select a complaint category.'));
  if (form.subject.length < 5) errors.push(t('Perihal minimal 5 karakter.', 'Subject must be at least 5 characters.'));
  if (form.description.length < 20) errors.push(t('Uraian minimal 20 karakter.', 'Description must be at least 20 characters.'));
  if (form.evidence_url && !/^https?:\/\/\S+$/i.test(form.evidence_url)) errors.push(t('Tautan bukti harus berupa URL http(s).', 'Evidence link must be an http(s) URL.'));
  if (errors.length) return res.status(422).render('public/complaint', { ...(await rl(req, res, S.keluhan)), tracking: null, trackMiss: false, flt: { kode: '' }, form, errors });
  let code = null;
  for (let k = 0; k < 5 && !code; k++) {
    const c = util.randomCode(8, 'KLH');
    try {
      await query(`INSERT INTO complaints (code, category, subject, description, evidence_url, reporter_name, reporter_contact) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [c, form.category, form.subject, form.description, form.evidence_url || null, form.reporter_name || null, form.reporter_contact || null]);
      code = c;
    } catch (err) { if (err.code !== '23505') throw err; }
  }
  req.flash('success', t(`Laporan diterima. SIMPAN kode ini untuk memantau tindak lanjut: ${code}. Kode tidak dapat ditampilkan lagi.`, `Report received. KEEP this code to follow up: ${code}. It cannot be shown again.`));
  res.redirect(util.u(S.keluhan));
}));

leaf(S.kontak, async (req, res) => { await renderLeaf(req, res, 'public/contact', { reqLink: P(5, 0) }); });

// ------------------------------------------------------------------ halaman CMS generik + hub
const pageHandler = h(async (req, res) => renderLeaf(req, res, 'public/page', {}));
leaves.forEach((l) => router.get(l.path, custom[l.path] || pageHandler));
sitemap.forEach((s) => {
  router.get(s.path, (req, res) => {
    const L = isEn(req);
    res.render('public/hub', { sec: s, title: s.title[L ? 1 : 0], lead: s.desc[L ? 1 : 0], crumbs: [crumbHome(L), { label: s.title[L ? 1 : 0] }] });
  });
});

module.exports = router;
