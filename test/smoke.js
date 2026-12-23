// Uji asap Humas UIKA: menjalankan aplikasi pada port acak dan memeriksa rute, alur formulir, captcha login, peran, dan aturan bisnis.
// Jalankan setelah `npm run setup:demo`. Idempoten & membersihkan data ujinya sendiri.
process.env.NODE_ENV = 'test';
require('dotenv').config();
process.env.NODE_ENV = 'test';
const http = require('http');
const bcrypt = require('bcryptjs');
const sitemap = require('../src/sitemap');
const { resources } = require('../src/admin/resources');
const { many, one, query, pool } = require('../src/db');
const util = require('../src/util');
const app = require('../src/server');
const bp = util.getBasePath();

const PW = 'Demo#2026humas';
let base; let fails = 0; let passes = 0;

function client() {
  const jar = {};
  const cookie = () => Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ');
  async function req(method, path, form) {
    const headers = { cookie: cookie() };
    let body;
    if (form) { body = new URLSearchParams(form).toString(); headers['content-type'] = 'application/x-www-form-urlencoded'; }
    const r = await fetch(base + path, { method, headers, body, redirect: 'manual' });
    (r.headers.getSetCookie ? r.headers.getSetCookie() : []).forEach((c) => { const [kv] = c.split(';'); const i = kv.indexOf('='); jar[kv.slice(0, i)] = kv.slice(i + 1); });
    const text = r.status >= 300 && r.status < 400 ? '' : await r.text();
    return { status: r.status, text, loc: r.headers.get('location'), type: r.headers.get('content-type') || '', headers: r.headers };
  }
  const csrf = (html) => (html.match(/name="_csrf" value="([^"]+)"/) || [])[1];
  return { req, csrf, jar };
}
function check(name, ok, info = '') { if (ok) passes++; else { fails++; console.log('  ✗ ' + name + (info ? ' — ' + info : '')); } }
const BADRE = /undefined|\[object Object\]|NaN|Cannot read|ReferenceError|is not defined/;
const strip = (t) => t.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
const bad = (t) => BADRE.test(strip(t));
const snippet = (t) => (strip(t).match(/.{0,70}(undefined|\[object Object\]|NaN|Cannot read|ReferenceError|is not defined).{0,50}/) || [''])[0].replace(/\s+/g, ' ');
async function get(c, path, want = 200) {
  const r = await c.req('GET', path);
  const ok = r.status === want && (want !== 200 || !bad(r.text));
  check('GET ' + path + ' → ' + want, ok, `status ${r.status}${r.status === 200 && bad(r.text) ? ' | ' + snippet(r.text) : ''}`);
  return r;
}
// Ambil gambar captcha pada sesi klien ini dan kembalikan jawabannya (header uji hanya ada saat NODE_ENV=test).
async function captchaCode(c) { const r = await c.req('GET', '/captcha.svg'); return { code: r.headers.get('x-captcha-test'), r }; }
async function tryLogin(c, email, pw, opts = {}) {
  const g = await c.req('GET', '/masuk');
  let cap = opts.captcha;
  if (cap === undefined) cap = (await captchaCode(c)).code;
  return c.req('POST', '/masuk', { _csrf: c.csrf(g.text), email, password: pw, captcha: cap, next: opts.next || '' });
}
async function login(email, pw = PW) {
  const c = client();
  const r = await tryLogin(c, email, pw);
  check('login ' + email, r.status === 302, 'status ' + r.status + ' ' + (r.loc || ''));
  return c;
}
async function post(c, page, action, data, want = 302, label = '') {
  const g = await c.req('GET', page);
  const r = await c.req('POST', action || page, { _csrf: c.csrf(g.text), ...data });
  check((label || 'POST ' + (action || page)) + ' → ' + want, r.status === want, `status ${r.status} ${r.loc || ''} ${r.status >= 400 ? strip(r.text).replace(/\s+/g, ' ').slice(0, 160) : ''}`);
  return r;
}

async function cleanup() {
  await query(`DELETE FROM service_requests WHERE name LIKE 'Uji Smoke%'`);
  await query(`DELETE FROM feedbacks WHERE message LIKE 'Uji Smoke%'`);
  await query(`DELETE FROM complaints WHERE description LIKE 'Uji Smoke%'`);
  await query(`DELETE FROM events WHERE slug LIKE 'uji-smoke%'`);
  await query(`DELETE FROM news WHERE slug LIKE 'uji-smoke%'`);
  await query(`DELETE FROM assets WHERE title_id LIKE 'Uji Smoke%'`);
  await query(`DELETE FROM gallery_items WHERE title_id LIKE 'Uji Smoke%'`);
  await query(`DELETE FROM testimonials WHERE name LIKE 'Uji Smoke%'`);
  await query(`DELETE FROM users WHERE email LIKE 'smoke-%@contoh.test'`);
}

(async () => {
  await cleanup();
  const hash = await bcrypt.hash(PW, 10);
  for (const [n, e, r] of [['Smoke Admin', 'smoke-admin@contoh.test', 'admin'], ['Smoke Editor', 'smoke-editor@contoh.test', 'editor'], ['Smoke Petugas', 'smoke-petugas@contoh.test', 'petugas'], ['Smoke Pimpinan', 'smoke-pimpinan@contoh.test', 'pimpinan']])
    await query('INSERT INTO users (name, email, password_hash, role) VALUES ($1,$2,$3,$4)', [n, e, hash, r]);
  const server = http.createServer(app).listen(0);
  base = 'http://127.0.0.1:' + server.address().port + bp;
  const anon = client();
  const A = '/info-terbaru/agenda-kampus';

  console.log('· halaman publik (ID & EN)');
  const paths = ['/', '/peta-situs'];
  sitemap.forEach((s) => { paths.push(s.path); s.children.forEach((c) => paths.push(c.path)); });
  paths.push('/sitemap.xml', '/robots.txt', '/info-terbaru/kalender.ics',
    `${A}?bulan=2026-12`, `${A}?bulan=2027-01&tampil=daftar`, `${A}?jenis=seminar`, `${A}?bulan=salah`, `${A}?jenis=ngawur`,
    '/info-terbaru/berita-dan-update?jenis=update', '/info-terbaru/press-release-dan-klarifikasi?jenis=klarifikasi', '/info-terbaru/berita-dan-update?page=99',
    '/cari?q=contoh', '/cari?q=a', '/cari', '/masuk');
  (await many(`SELECT slug FROM events WHERE published`)).forEach((v) => paths.push(`${A}/${v.slug}`));
  (await many(`SELECT slug FROM news WHERE published`)).forEach((v) => paths.push(`/info-terbaru/baca/${v.slug}`));
  for (const p of paths) await get(anon, p);
  await anon.req('GET', '/bahasa/en');
  for (const p of paths.filter((x) => !/\.(xml|txt|ics)$/.test(x))) await get(anon, p);
  await anon.req('GET', '/bahasa/id');
  await get(anon, '/halaman-tidak-ada', 404);
  await get(anon, `${A}/tidak-ada`, 404);
  await get(anon, '/info-terbaru/baca/tidak-ada', 404);
  await get(anon, '/aset/999999/unduh', 404);
  await get(anon, '/admin', 302); await get(anon, '/admin/konten/news', 302); await get(anon, '/admin/laporan', 302);
  const redir = await anon.req('GET', '/kalender'); check('/kalender → 301 ke agenda kampus', redir.status === 301 && /agenda-kampus/.test(redir.loc || ''));
  const open = await anon.req('GET', '/bahasa/en?next=//evil.example'); check('open redirect pada ganti bahasa ditolak', open.loc === util.u('/'), open.loc);
  await anon.req('GET', '/bahasa/id');
  const xml = await anon.req('GET', '/sitemap.xml'); check('sitemap.xml memuat 35+ URL', (xml.text.match(/<loc>/g) || []).length >= 35, String((xml.text.match(/<loc>/g) || []).length));
  const home = await anon.req('GET', '/');
  check('beranda memuat hero, akses cepat, feed, footer link', /hero-video/.test(home.text) && /Akses Cepat/.test(home.text) && /Feed Terbaru/.test(home.text) && /Sosial Media UIKA/.test(home.text) && /YouTube UIKA TV/.test(home.text) && /Linktree PMB/.test(home.text) && /Portal UIKA Pusat/.test(home.text));
  const nav = home.text;
  check('menu utama memuat 8 bagian sitemap', sitemap.every((s) => nav.includes(`href="${util.u(s.path)}"`)));

  console.log('· aturan publik');
  {
    const cal = await anon.req('GET', `${A}?bulan=${(await one(`SELECT to_char(start_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') AS m FROM events WHERE slug = 'contoh-seminar-nasional'`)).m}`);
    check('kalender memuat event demo', /Seminar Nasional/.test(cal.text) && /class="cal"/.test(cal.text), 'status ' + cal.status);
    const ics = await anon.req('GET', '/info-terbaru/kalender.ics');
    check('.ics valid dan memuat event', /BEGIN:VCALENDAR/.test(ics.text) && /BEGIN:VEVENT/.test(ics.text) && ics.type.includes('calendar'));
    const ev1 = await anon.req('GET', `${A}/contoh-seminar-nasional/ics`);
    check('.ics per kegiatan', /SUMMARY:CONTOH: Seminar Nasional/.test(ev1.text) && ev1.status === 200);
    const flt = await anon.req('GET', `${A}?jenis=libur&tampil=daftar&bulan=${(await one(`SELECT to_char(start_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') AS m FROM events WHERE slug = 'contoh-cuti-bersama'`)).m}`);
    check('filter jenis agenda bekerja', /Cuti Bersama/.test(flt.text) && !/Seminar Nasional/.test(flt.text));
    const bt = await anon.req('GET', '/info-terbaru/berita-dan-update');
    check('berita: hanya berita & update (bukan press release)', /Mahasiswa UIKA Juara/.test(bt.text) && /Pembaruan Layanan/.test(bt.text) && !/Siaran Pers Kerja Sama/.test(bt.text));
    const pr = await anon.req('GET', '/info-terbaru/press-release-dan-klarifikasi');
    check('press release & klarifikasi terpisah', /Siaran Pers Kerja Sama/.test(pr.text) && /Klarifikasi atas Informasi/.test(pr.text) && !/Mahasiswa UIKA Juara/.test(pr.text));
    const pmb = await anon.req('GET', '/promosi-dan-pmb/info-pmb-dan-beasiswa');
    check('PMB: gelombang dibuka/ditutup & beasiswa tampil', /Gelombang 1/.test(pmb.text) && /Beasiswa Hafiz/.test(pmb.text) && /Ditutup/.test(pmb.text) && /Dibuka/.test(pmb.text));
    const sp = await anon.req('GET', '/promosi-dan-pmb/link-ke-spmb-resmi');
    check('halaman SPMB tanpa tautan menampilkan pemberitahuan', /belum diatur/.test(sp.text));
    await query(`UPDATE settings SET value_id = 'https://spmb.example.org/daftar' WHERE key = 'spmb_url'`);
    require('../src/settings').clear();
    const sp2 = await anon.req('GET', '/promosi-dan-pmb/link-ke-spmb-resmi');
    check('halaman SPMB memuat tautan resmi dari pengaturan', /href="https:\/\/spmb\.example\.org\/daftar"/.test(sp2.text) && /noopener/.test(sp2.text));
    await query(`UPDATE settings SET value_id = 'javascript:alert(1)' WHERE key = 'spmb_url'`); require('../src/settings').clear();
    const sp3 = await anon.req('GET', '/promosi-dan-pmb/link-ke-spmb-resmi');
    check('tautan SPMB non-http(s) tidak dirender', !/javascript:alert/.test(sp3.text));
    await query(`UPDATE settings SET value_id = '' WHERE key = 'spmb_url'`); require('../src/settings').clear();
    const br = await anon.req('GET', '/brand-dan-publikasi/brand-guideline-uika');
    check('brand guideline: logo, warna (hex), font', /#0E6A58/.test(br.text) && /Roboto/.test(br.text) && /Logo UIKA/.test(br.text));
    const tmpl = await one(`SELECT id, downloads FROM assets WHERE title_id LIKE 'CONTOH: Template Presentasi'`);
    const dl = await anon.req('GET', `/aset/${tmpl.id}/unduh`);
    check('unduh aset → redirect & hitung unduhan', dl.status === 302 && /example\.org/.test(dl.loc || '') && (await one('SELECT downloads FROM assets WHERE id = $1', [tmpl.id])).downloads === tmpl.downloads + 1, 'status ' + dl.status);
    const lp = await anon.req('GET', '/brand-dan-publikasi/laporan-dan-infografis-kinerja-humas');
    check('laporan & infografis tampil', /Laporan Kinerja Humas/.test(lp.text) && /Infografis Capaian/.test(lp.text));
    const gv = await anon.req('GET', '/galeri-kampus/video-dan-reels');
    check('galeri video: embed YouTube nocookie', /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/.test(gv.text) && /Reels/.test(gv.text));
    const gp = await anon.req('GET', '/galeri-kampus/podcast-dan-talkshow');
    check('podcast: embed Spotify', /open\.spotify\.com\/embed\/episode\//.test(gp.text));
    const ts = await anon.req('GET', '/testimoni/tokoh-dan-mitra');
    check('testimoni tokoh & mitra dikelompokkan', /Contoh Tokoh Masyarakat/.test(ts.text) && /Contoh Mitra Industri/.test(ts.text) && !/Contoh Alumni/.test(ts.text));
    const ct = await anon.req('GET', '/aspirasi-dan-bantuan/kontak-kami');
    check('kontak: email & jam layanan dari pengaturan', /humas@uika-bogor\.ac\.id/.test(ct.text) && /Senin/.test(ct.text));
    const se = await anon.req('GET', '/cari?q=Seminar');
    check('pencarian menemukan agenda', /Seminar Nasional/.test(se.text));
    const sx = await anon.req('GET', '/cari?q=' + encodeURIComponent('<script>alert(1)</script>'));
    check('pencarian meng-escape input', !/<script>alert\(1\)<\/script>/.test(sx.text));
  }

  console.log('· layanan publik (6 formulir) & pelacakan');
  const SVC = [['/layanan-publik/ajukan-audiensi', 'audiensi'], ['/layanan-publik/ajukan-peliputan', 'peliputan'], ['/layanan-publik/kunjungan-kampus', 'campus_visit'], ['/layanan-publik/permohonan-dokumentasi', 'dokumentasi'], ['/layanan-publik/izin-kegiatan-di-kampus', 'izin_kegiatan'], ['/layanan-publik/izin-publikasi-di-medsos-uika', 'izin_publikasi']];
  for (const [path, kind] of SVC) {
    const g = await anon.req('GET', path);
    check(`${kind}: formulir memuat CSRF & honeypot`, !!anon.csrf(g.text) && /name="website"/.test(g.text));
    const bad1 = await anon.req('POST', path, { _csrf: anon.csrf(g.text), name: 'Uji Smoke ' + kind, email: 'bukan-email', subject: 'x', details: 'pendek' });
    check(`${kind}: isian tidak valid → 422`, bad1.status === 422, 'status ' + bad1.status);
    const noCsrf = await anon.req('POST', path, { name: 'Uji Smoke tanpa csrf', email: 'smoke@contoh.test', subject: 'Perihal uji smoke', details: 'Uraian uji smoke yang cukup panjang.' });
    check(`${kind}: tanpa CSRF ditolak`, noCsrf.status === 403, 'status ' + noCsrf.status);
    const hp = await anon.req('POST', path, { _csrf: anon.csrf(g.text), website: 'http://spam', name: 'Uji Smoke bot', email: 'smokebot@contoh.test', subject: 'Perihal uji smoke bot', details: 'Uraian uji smoke bot yang cukup panjang.' });
    check(`${kind}: honeypot tidak menyimpan`, hp.status === 302 && !(await one(`SELECT 1 FROM service_requests WHERE name = 'Uji Smoke bot'`)));
    const ok = await anon.req('POST', path, { _csrf: anon.csrf(g.text), name: 'Uji Smoke ' + kind, email: `smoke-${kind}@contoh.test`, phone: '08123456789', organization: 'Instansi Uji', subject: `Perihal uji smoke ${kind}`, details: 'Uraian uji smoke yang cukup panjang untuk lolos validasi.', preferred_date: '2030-06-01', preferred_time: '09.00', attendees: '12', location: 'Aula' });
    check(`${kind}: kirim → 302`, ok.status === 302, 'status ' + ok.status);
    const row = await one(`SELECT * FROM service_requests WHERE name = $1`, ['Uji Smoke ' + kind]);
    check(`${kind}: tersimpan dengan jenis & kode HUM-`, row && row.kind === kind && /^HUM-/.test(row.code) && row.status === 'baru', JSON.stringify(row && { kind: row.kind, code: row.code }));
    if (row) {
      await query(`UPDATE service_requests SET status = 'diverifikasi', reply = 'Balasan Humas uji', internal_note = 'CATATAN-INTERNAL-RAHASIA' WHERE id = $1`, [row.id]);
      const tr = await anon.req('GET', `${path}?kode=${row.code}&email=smoke-${kind}@contoh.test`);
      check(`${kind}: pelacakan menampilkan status & balasan, bukan catatan internal`, /Diverifikasi/.test(tr.text) && /Balasan Humas uji/.test(tr.text) && !/CATATAN-INTERNAL-RAHASIA/.test(tr.text));
      const trBad = await anon.req('GET', `${path}?kode=${row.code}&email=orang-lain@contoh.test`);
      check(`${kind}: email salah → tidak ditemukan`, /tidak ditemukan/.test(trBad.text) && !/Balasan Humas uji/.test(trBad.text));
    }
  }
  const wrongPath = await anon.req('GET', `${SVC[0][0]}?kode=${(await one(`SELECT code FROM service_requests WHERE name = 'Uji Smoke peliputan'`)).code}&email=smoke-peliputan@contoh.test`);
  check('pelacakan lintas-formulir tetap hanya dengan kode+email yang cocok', wrongPath.status === 200);

  console.log('· kritik & saran, keluhan');
  {
    const FB = '/aspirasi-dan-bantuan/form-kritik-dan-saran';
    const g = await anon.req('GET', FB);
    const b1 = await anon.req('POST', FB, { _csrf: anon.csrf(g.text), kind: 'ngawur', message: 'pendek' });
    check('masukan tidak valid → 422', b1.status === 422, 'status ' + b1.status);
    const o1 = await anon.req('POST', FB, { _csrf: anon.csrf(g.text), kind: 'saran', message: 'Uji Smoke masukan anonim yang cukup panjang.', rating: '4' });
    check('masukan tanpa nama/email → 302', o1.status === 302, 'status ' + o1.status);
    const fb = await one(`SELECT * FROM feedbacks WHERE message LIKE 'Uji Smoke masukan%'`);
    check('masukan tersimpan (rating 4, nama kosong)', fb && fb.rating === 4 && !fb.name && !fb.email);
    const o2 = await anon.req('POST', FB, { _csrf: anon.csrf(g.text), kind: 'kritik', message: 'Uji Smoke rating liar', rating: '99' });
    check('rating di luar 1–5 diabaikan', o2.status === 302 && (await one(`SELECT rating FROM feedbacks WHERE message = 'Uji Smoke rating liar'`)).rating === null);
    const CK = '/aspirasi-dan-bantuan/pelaporan-keluhan';
    const cg = await anon.req('GET', CK);
    const c1 = await anon.req('POST', CK, { _csrf: anon.csrf(cg.text), category: 'lainnya', subject: 'x', description: 'pendek' });
    check('keluhan tidak valid → 422', c1.status === 422);
    const c2 = await anon.req('POST', CK, { _csrf: anon.csrf(cg.text), category: 'lainnya', subject: 'Perihal uji', description: 'Uji Smoke keluhan', evidence_url: 'javascript:alert(1)' });
    check('tautan bukti non-http ditolak', c2.status === 422);
    const c3 = await anon.req('POST', CK, { _csrf: anon.csrf(cg.text), category: 'informasi_keliru', subject: 'Perihal uji anonim', description: 'Uji Smoke keluhan anonim yang cukup panjang.', anonim: '1', reporter_name: 'Nama Rahasia', reporter_contact: 'rahasia@contoh.test' });
    check('keluhan anonim → 302', c3.status === 302, 'status ' + c3.status);
    const cr = await one(`SELECT * FROM complaints WHERE description LIKE 'Uji Smoke keluhan anonim%'`);
    check('anonim: nama & kontak tidak disimpan; kode KLH-', cr && !cr.reporter_name && !cr.reporter_contact && /^KLH-/.test(cr.code), JSON.stringify(cr));
    await query(`UPDATE complaints SET status = 'diproses', handling_note = 'CATATAN-INTERNAL-RAHASIA', public_reply = 'Laporan sedang diverifikasi' WHERE id = $1`, [cr.id]);
    const tr = await anon.req('GET', `${CK}?kode=${cr.code}`);
    check('pelacakan keluhan: tanggapan publik tampil, catatan internal tidak', /Laporan sedang diverifikasi/.test(tr.text) && !/CATATAN-INTERNAL-RAHASIA/.test(tr.text));
    check('kode keluhan tak dikenal → tidak ditemukan', /tidak ditemukan|not found/i.test((await anon.req('GET', `${CK}?kode=KLH-TIDAKADA`)).text));
  }

  console.log('· CAPTCHA pada login');
  {
    const lg = client();
    const page = await lg.req('GET', '/masuk');
    check('halaman login memuat gambar captcha & kolom jawaban', /captcha\.svg/.test(page.text) && /name="captcha"/.test(page.text) && /data-captcha-refresh/.test(page.text));
    check('halaman login tanpa skrip inline (CSP)', !/<script(?![^>]*src=)[^>]*>/.test(page.text));
    const svg1 = await lg.req('GET', '/captcha.svg');
    const code1 = svg1.headers.get('x-captcha-test');
    check('captcha.svg: image/svg+xml, no-store', /image\/svg\+xml/.test(svg1.type) && /no-store/.test(svg1.headers.get('cache-control') || ''), svg1.type);
    check('captcha: kode 5 karakter tanpa huruf/angka ambigu', /^[ABCDEFGHJKLMNPRSTUVWXYZ2-9]{5}$/.test(code1 || ''), String(code1));
    check('SVG tidak memuat <text> maupun kodenya', !/<text/i.test(svg1.text) && !svg1.text.includes(code1) && /<path/.test(svg1.text));
    const svg2 = await lg.req('GET', '/captcha.svg');
    check('setiap permintaan menghasilkan gambar berbeda', svg2.text !== svg1.text);
    // kode pertama sudah tergantikan oleh kode kedua → jawaban lama ditolak
    const stale = await tryLogin(lg, 'smoke-admin@contoh.test', PW, { captcha: code1 });
    check('kode lama (sudah tergantikan) ditolak, 422 meski kata sandi benar', stale.status === 422 && /Kode keamanan salah/.test(stale.text), 'status ' + stale.status);
    // tanpa captcha
    const c2 = client(); await c2.req('GET', '/masuk');
    const none = await tryLogin(c2, 'smoke-admin@contoh.test', PW, { captcha: '' });
    check('tanpa isian captcha → 422', none.status === 422 && !none.loc, 'status ' + none.status);
    const noField = await (async () => { const c = client(); const g = await c.req('GET', '/masuk'); await c.req('GET', '/captcha.svg'); return c.req('POST', '/masuk', { _csrf: c.csrf(g.text), email: 'smoke-admin@contoh.test', password: PW }); })();
    check('parameter captcha tidak dikirim → 422', noField.status === 422, 'status ' + noField.status);
    // captcha salah
    const c3 = client(); const cc3 = (await (async () => { await c3.req('GET', '/masuk'); return captchaCode(c3); })());
    const wrongCode = cc3.code === 'AAAAA' ? 'BBBBB' : 'AAAAA';
    const wrong = await tryLogin(c3, 'smoke-admin@contoh.test', PW, { captcha: wrongCode });
    check('captcha salah → 422, pesan tidak membocorkan akun', wrong.status === 422 && !/kata sandi salah/i.test(wrong.text), 'status ' + wrong.status);
    // setelah salah, kode benar sebelumnya sudah dikonsumsi (sekali pakai)
    const reuse = await tryLogin(c3, 'smoke-admin@contoh.test', PW, { captcha: cc3.code });
    check('kode dikonsumsi setelah percobaan gagal (tidak bisa dicoba ulang)', reuse.status === 422, 'status ' + reuse.status);
    // captcha benar + sandi salah → 401 dan kode terkonsumsi
    const c4 = client(); await c4.req('GET', '/masuk');
    const cc4 = await captchaCode(c4);
    const badpw = await tryLogin(c4, 'smoke-admin@contoh.test', 'salah-salah', { captcha: cc4.code });
    check('captcha benar + kata sandi salah → 401', badpw.status === 401, 'status ' + badpw.status);
    const badpw2 = await tryLogin(c4, 'smoke-admin@contoh.test', PW, { captcha: cc4.code });
    check('captcha tidak dapat dipakai ulang setelah kata sandi salah', badpw2.status === 422, 'status ' + badpw2.status);
    // captcha benar & huruf kecil → berhasil
    const c5 = client(); await c5.req('GET', '/masuk');
    const cc5 = await captchaCode(c5);
    const okLow = await tryLogin(c5, 'smoke-admin@contoh.test', PW, { captcha: cc5.code.toLowerCase() });
    check('captcha benar (tak peka huruf besar/kecil) + sandi benar → 302 ke /admin', okLow.status === 302 && okLow.loc === util.u('/admin'), 'status ' + okLow.status + ' ' + okLow.loc);
    const adm = await c5.req('GET', '/admin'); check('sesi hasil login valid', adm.status === 200);
    // replay: sesi lain memakai kode yang sama → ditolak (kode terikat sesi)
    const c6 = client(); await c6.req('GET', '/masuk'); await captchaCode(c6);
    const replay = await tryLogin(c6, 'smoke-admin@contoh.test', PW, { captcha: cc5.code });
    check('kode dari sesi lain ditolak (terikat sesi)', replay.status === 422, 'status ' + replay.status);
    // tanpa sesi captcha sama sekali
    const c7 = client(); const g7 = await c7.req('GET', '/masuk');
    const noSess = await c7.req('POST', '/masuk', { _csrf: c7.csrf(g7.text), email: 'smoke-admin@contoh.test', password: PW, captcha: 'ABCDE' });
    check('login tanpa menerbitkan captcha lebih dulu → 422', noSess.status === 422, 'status ' + noSess.status);
    // kedaluwarsa
    const c8 = client(); await c8.req('GET', '/masuk'); const cc8 = await captchaCode(c8);
    await query(`UPDATE session SET sess = jsonb_set(sess::jsonb, '{captcha,exp}', to_jsonb((extract(epoch from now()) * 1000 - 1000)::bigint))::json WHERE sess::text LIKE '%"captcha"%' AND (sess::jsonb->'captcha'->>'h') IS NOT NULL`);
    const expd = await tryLogin(c8, 'smoke-admin@contoh.test', PW, { captcha: cc8.code });
    check('captcha kedaluwarsa ditolak', expd.status === 422, 'status ' + expd.status);
    // semua peran memakai captcha yang sama (satu pintu /masuk)
    for (const e of ['editor', 'petugas', 'pimpinan']) {
      const c = client(); await c.req('GET', '/masuk');
      const wr = await tryLogin(c, `smoke-${e}@contoh.test`, PW, { captcha: 'ZZZZZ' });
      check(`peran ${e}: login tanpa captcha benar ditolak`, wr.status === 422, 'status ' + wr.status);
    }
    // XSS pada email yang dipantulkan
    const cx = client(); await cx.req('GET', '/masuk'); const ccx = await captchaCode(cx);
    const xs = await tryLogin(cx, '"><script>alert(1)</script>', 'x', { captcha: ccx.code });
    check('email dipantulkan dengan escape', !/<script>alert\(1\)<\/script>/.test(xs.text));
    // header uji hanya saat NODE_ENV=test
    const saved = process.env.NODE_ENV; process.env.NODE_ENV = 'production';
    const prod = await client().req('GET', '/captcha.svg');
    process.env.NODE_ENV = saved;
    check('header jawaban captcha TIDAK ada di produksi', !prod.headers.get('x-captcha-test'));
    // open redirect tetap aman bersama captcha
    const cr = client(); await cr.req('GET', '/masuk'); const ccr = await captchaCode(cr);
    const lo = await tryLogin(cr, 'smoke-admin@contoh.test', PW, { captcha: ccr.code, next: '//evil.example' });
    check('open redirect pada login ditolak', lo.status === 302 && !/evil/.test(lo.loc || ''), lo.loc);
  }

  console.log('· peran & hak akses');
  const admin = await login('smoke-admin@contoh.test');
  const editor = await login('smoke-editor@contoh.test');
  const petugas = await login('smoke-petugas@contoh.test');
  const pim = await login('smoke-pimpinan@contoh.test');
  for (const c of [admin, editor, petugas, pim]) { await get(c, '/admin'); await get(c, '/admin/laporan'); await get(c, '/admin/laporan/cetak'); await get(c, '/akun'); }
  await get(admin, '/admin/audit'); await get(admin, '/admin/laporan/permohonan.csv');
  await get(editor, '/admin/audit', 403); await get(petugas, '/admin/audit', 403); await get(pim, '/admin/audit', 403);
  await get(pim, '/admin/konten/news', 403); await get(pim, '/admin/konten/service_requests', 403);
  await get(editor, '/admin/konten/users', 403); await get(editor, '/admin/konten/service_requests', 403); await get(editor, '/admin/konten/complaints', 403); await get(editor, '/admin/konten/feedbacks', 403);
  await get(petugas, '/admin/konten/news', 403); await get(petugas, '/admin/konten/events', 403); await get(petugas, '/admin/konten/users', 403); await get(petugas, '/admin/konten/pages', 403);
  await get(editor, '/admin/konten/news'); await get(editor, '/admin/konten/events'); await get(editor, '/admin/konten/pages');
  await get(petugas, '/admin/konten/service_requests'); await get(petugas, '/admin/konten/complaints'); await get(petugas, '/admin/konten/feedbacks');
  await get(admin, '/admin/konten/users');
  const menuEd = (await editor.req('GET', '/admin')).text;
  check('menu editor: konten ya; layanan & pengguna tidak', /konten\/news/.test(menuEd) && !/konten\/complaints/.test(menuEd) && !/konten\/users/.test(menuEd));
  const menuPt = (await petugas.req('GET', '/admin')).text;
  check('menu petugas: hanya layanan & aspirasi', /konten\/service_requests/.test(menuPt) && /konten\/complaints/.test(menuPt) && !/konten\/news/.test(menuPt) && !/konten\/users/.test(menuPt));
  const menuAd = (await admin.req('GET', '/admin')).text;
  check('menu admin memuat semua kelompok', /konten\/users/.test(menuAd) && /konten\/complaints/.test(menuAd) && /konten\/news/.test(menuAd));
  const pimPost = await pim.req('POST', '/admin/konten/news/1/hapus', { _csrf: pim.csrf((await pim.req('GET', '/akun')).text) || 'x' });
  check('pimpinan tidak dapat menghapus (403)', pimPost.status === 403, 'status ' + pimPost.status);
  const csv = await admin.req('GET', '/admin/laporan/permohonan.csv');
  check('CSV permohonan berisi data', /Kode/.test(csv.text) && csv.type.includes('csv'));

  console.log('· CMS: sapuan seluruh resource');
  const B = '/admin/konten';
  for (const [key, r] of Object.entries(resources)) {
    const u = `${B}/${key}`;
    const l = await get(admin, u);
    check(key + ' export.csv', (await admin.req('GET', u + '/export.csv')).status === 200);
    await get(admin, u + '?q=a');
    if (!r.noCreate) { const nf = await get(admin, u + '/baru'); check(key + ' form baru memuat _csrf', !!admin.csrf(nf.text)); }
    const first = (l.text.match(new RegExp(`href="${util.u(u).replace(/\//g, '\\/')}\\/([^"\\/]+)\\/edit"`)) || [])[1];
    if (first) await get(admin, `${u}/${first}/edit`);
  }

  console.log('· CMS: buat → ubah → hapus');
  {
    const tokOf = async (c, p) => c.csrf((await c.req('GET', p)).text);
    // berita
    let tok = await tokOf(editor, `${B}/news/baru`);
    const cr = await editor.req('POST', `${B}/news/baru?_csrf=${tok}`, { _csrf: tok, kind: 'berita', title_id: 'Uji Smoke Berita <script>alert(1)</script>', slug: 'uji-smoke-berita', summary_id: 'Ringkasan uji', body_id: '<p>Isi uji</p><script>alert(1)</script><img src=x onerror=alert(1)>', published_at: '2030-01-05T10:00', published: '1' });
    check('editor membuat berita → 302', cr.status === 302, 'status ' + cr.status + ' ' + strip(cr.text).replace(/\s+/g, ' ').slice(0, 160));
    const pubn = await anon.req('GET', '/info-terbaru/baca/uji-smoke-berita');
    check('berita baru tampil di situs, HTML disanitasi', /Isi uji/.test(pubn.text) && !/<script>alert\(1\)/.test(pubn.text) && !/onerror/.test(pubn.text), 'status ' + pubn.status);
    const lst = await anon.req('GET', '/info-terbaru/berita-dan-update?jenis=berita');
    check('judul berita di-escape pada daftar', /Uji Smoke Berita/.test(lst.text) && !/<script>alert\(1\)<\/script>/.test(lst.text));
    const nrow = await one(`SELECT id FROM news WHERE slug = 'uji-smoke-berita'`);
    if (nrow) {
      tok = await tokOf(editor, `${B}/news/${nrow.id}/edit`);
      const up = await editor.req('POST', `${B}/news/${nrow.id}/edit?_csrf=${tok}`, { _csrf: tok, kind: 'klarifikasi', title_id: 'Uji Smoke Berita diubah', slug: 'uji-smoke-berita', published_at: '2030-01-05T10:00', published: '1' });
      check('ubah jenis berita → 302', up.status === 302 && (await one('SELECT kind FROM news WHERE id = $1', [nrow.id])).kind === 'klarifikasi', 'status ' + up.status);
      check('klarifikasi baru muncul di halaman press release', /Uji Smoke Berita diubah/.test((await anon.req('GET', '/info-terbaru/press-release-dan-klarifikasi')).text));
      const noTok = await editor.req('POST', `${B}/news/${nrow.id}/hapus`, {});
      check('hapus tanpa CSRF ditolak', noTok.status === 403 && !!(await one('SELECT 1 FROM news WHERE id = $1', [nrow.id])), 'status ' + noTok.status);
      const del = await editor.req('POST', `${B}/news/${nrow.id}/hapus`, { _csrf: tok });
      check('hapus berita → 302', del.status === 302 && !(await one('SELECT 1 FROM news WHERE id = $1', [nrow.id])), 'status ' + del.status);
    }
    // halaman CMS generik
    const pg = await one(`SELECT id, body_id FROM pages WHERE slug = 'tentang-kami/siapa-kami'`);
    tok = await tokOf(admin, `${B}/pages/${pg.id}/edit`);
    const full = await one('SELECT * FROM pages WHERE id = $1', [pg.id]);
    const ed = await admin.req('POST', `${B}/pages/${pg.id}/edit?_csrf=${tok}`, { _csrf: tok, slug: full.slug, section: full.section || '', title_id: full.title_id, title_en: full.title_en || '', summary_id: full.summary_id || '', summary_en: full.summary_en || '', body_id: '<p>Isi uji smoke halaman</p><script>alert(1)</script>', body_en: '', sort: '0', published: '1' });
    check('admin mengubah halaman CMS → 302', ed.status === 302, 'status ' + ed.status);
    const pubp = await anon.req('GET', '/tentang-kami/siapa-kami');
    check('isi halaman CMS tampil & disanitasi', /Isi uji smoke halaman/.test(pubp.text) && !/<script>alert\(1\)/.test(pubp.text));
    await query('UPDATE pages SET body_id = $1 WHERE id = $2', [pg.body_id, pg.id]);
    // semua 27 halaman sitemap punya halaman CMS
    const miss = [];
    for (const s of sitemap) for (const c of s.children) if (!(await one('SELECT 1 FROM pages WHERE slug = $1', [c.path.slice(1)]))) miss.push(c.path);
    check('setiap halaman sitemap punya konten CMS', miss.length === 0, miss.join(', '));
    // event
    tok = await tokOf(editor, `${B}/events/baru`);
    const ev = await editor.req('POST', `${B}/events/baru?_csrf=${tok}`, { _csrf: tok, title_id: 'Uji Smoke Agenda CMS', slug: 'uji-smoke-agenda-cms', type: 'seminar', start_at: '2030-05-10T09:00', end_at: '2030-05-10T11:00', mode: 'offline', location: 'Ruang Uji', published: '1' });
    check('editor membuat agenda → 302', ev.status === 302, 'status ' + ev.status + ' ' + strip(ev.text).replace(/\s+/g, ' ').slice(0, 160));
    const evBad = await editor.req('POST', `${B}/events/baru?_csrf=${tok}`, { _csrf: tok, title_id: 'Uji Smoke Agenda Salah', slug: 'uji-smoke-salah', type: 'seminar', start_at: '2030-05-10T11:00', end_at: '2030-05-10T09:00', mode: 'offline', published: '1' });
    check('agenda dengan selesai < mulai ditolak', evBad.status === 422 && !(await one(`SELECT 1 FROM events WHERE slug = 'uji-smoke-salah'`)), 'status ' + evBad.status);
    const cm = await anon.req('GET', `${A}?bulan=2030-05`);
    check('agenda baru muncul di kalender bulan terkait', /Uji Smoke Agenda CMS/.test(cm.text));
    const cm2 = await anon.req('GET', `${A}?bulan=2030-05&jenis=libur`);
    check('agenda tidak muncul pada filter jenis lain', !/Uji Smoke Agenda CMS/.test(cm2.text));
    // galeri: validasi
    tok = await tokOf(editor, `${B}/gallery_items/baru`);
    const g1 = await editor.req('POST', `${B}/gallery_items/baru?_csrf=${tok}`, { _csrf: tok, kind: 'foto', title_id: 'Uji Smoke foto tanpa gambar', published: '1' });
    check('galeri foto tanpa gambar ditolak', g1.status === 422 && !(await one(`SELECT 1 FROM gallery_items WHERE title_id LIKE 'Uji Smoke foto%'`)), 'status ' + g1.status);
    const g2 = await editor.req('POST', `${B}/gallery_items/baru?_csrf=${tok}`, { _csrf: tok, kind: 'video', title_id: 'Uji Smoke video', video_url: 'https://www.youtube.com/watch?v=abcdefghijk', published: '1' });
    check('galeri video dengan tautan → 302', g2.status === 302, 'status ' + g2.status + ' ' + strip(g2.text).replace(/\s+/g, ' ').slice(0, 120));
    check('video baru tampil di halaman video', /Uji Smoke video/.test((await anon.req('GET', '/galeri-kampus/video-dan-reels')).text));
    // aset: validasi warna & berkas
    tok = await tokOf(editor, `${B}/assets/baru`);
    const a1 = await editor.req('POST', `${B}/assets/baru?_csrf=${tok}`, { _csrf: tok, kind: 'warna', title_id: 'Uji Smoke warna', hex: 'merah', published: '1' });
    check('aset warna dengan hex tidak valid ditolak', a1.status === 422, 'status ' + a1.status);
    const a2 = await editor.req('POST', `${B}/assets/baru?_csrf=${tok}`, { _csrf: tok, kind: 'template', title_id: 'Uji Smoke template tanpa berkas', published: '1' });
    check('aset template tanpa berkas/tautan ditolak', a2.status === 422, 'status ' + a2.status);
    const a3 = await editor.req('POST', `${B}/assets/baru?_csrf=${tok}`, { _csrf: tok, kind: 'warna', title_id: 'Uji Smoke warna ok', hex: '#112233', published: '1' });
    check('aset warna valid → 302 dan tampil di brand guideline', a3.status === 302 && /#112233/.test((await anon.req('GET', '/brand-dan-publikasi/brand-guideline-uika')).text), 'status ' + a3.status);
    // permohonan layanan: validasi status & akses petugas
    const rq = await one(`SELECT id FROM service_requests WHERE name = 'Uji Smoke audiensi'`);
    tok = await tokOf(petugas, `${B}/service_requests/${rq.id}/edit`);
    const r1 = await petugas.req('POST', `${B}/service_requests/${rq.id}/edit?_csrf=${tok}`, { _csrf: tok, status: 'dijadwalkan', reply: 'Ok' });
    check('status dijadwalkan tanpa jadwal ditolak', r1.status === 422, 'status ' + r1.status);
    const r2 = await petugas.req('POST', `${B}/service_requests/${rq.id}/edit?_csrf=${tok}`, { _csrf: tok, status: 'ditolak', reply: '' });
    check('status ditolak tanpa alasan ditolak', r2.status === 422, 'status ' + r2.status);
    const r3 = await petugas.req('POST', `${B}/service_requests/${rq.id}/edit?_csrf=${tok}`, { _csrf: tok, status: 'dijadwalkan', scheduled_at: '2030-07-01T09:00', reply: 'Jadwal disetujui uji', internal_note: 'rahasia' });
    check('petugas menjadwalkan permohonan → 302', r3.status === 302 && (await one('SELECT status, handled_by FROM service_requests WHERE id = $1', [rq.id])).status === 'dijadwalkan', 'status ' + r3.status);
    const trk = await anon.req('GET', `/layanan-publik/ajukan-audiensi?kode=${(await one('SELECT code FROM service_requests WHERE id = $1', [rq.id])).code}&email=smoke-audiensi@contoh.test`);
    check('pemohon melihat jadwal & balasan, bukan catatan internal', /Jadwal disetujui uji/.test(trk.text) && /Dijadwalkan/.test(trk.text) && !/rahasia/.test(trk.text));
    // keluhan: petugas menanggapi
    const cp = await one(`SELECT id FROM complaints WHERE description LIKE 'Uji Smoke keluhan anonim%'`);
    tok = await tokOf(petugas, `${B}/complaints/${cp.id}/edit`);
    const cu = await petugas.req('POST', `${B}/complaints/${cp.id}/edit?_csrf=${tok}`, { _csrf: tok, status: 'selesai', public_reply: 'Sudah ditindaklanjuti uji', handling_note: 'ditangani' });
    check('petugas menanggapi keluhan → 302', cu.status === 302 && (await one('SELECT status FROM complaints WHERE id = $1', [cp.id])).status === 'selesai', 'status ' + cu.status);
    // pengguna
    const me = await one(`SELECT id FROM users WHERE email = 'smoke-admin@contoh.test'`);
    tok = await tokOf(admin, `${B}/users`);
    await admin.req('POST', `${B}/users/${me.id}/hapus`, { _csrf: tok });
    check('admin tidak dapat menghapus akunnya sendiri', !!(await one('SELECT 1 FROM users WHERE id = $1', [me.id])));
    tok = await tokOf(admin, `${B}/users/baru`);
    const nu = await admin.req('POST', `${B}/users/baru?_csrf=${tok}`, { _csrf: tok, name: 'Smoke Baru', email: 'smoke-baru@contoh.test', role: 'petugas', password: 'pendek', active: '1' });
    check('pengguna baru dengan sandi < 8 karakter ditolak', nu.status === 422 && !(await one(`SELECT 1 FROM users WHERE email = 'smoke-baru@contoh.test'`)), 'status ' + nu.status);
    const nu2 = await admin.req('POST', `${B}/users/baru?_csrf=${tok}`, { _csrf: tok, name: 'Smoke Baru', email: 'smoke-baru@contoh.test', role: 'petugas', password: 'KataSandiKuat#1', active: '1' });
    check('admin membuat pengguna petugas → 302', nu2.status === 302, 'status ' + nu2.status);
    const au = await get(admin, '/admin/audit');
    check('jejak audit tidak kosong', !/Belum ada catatan/.test(au.text));
  }

  console.log('· laporan layanan');
  {
    const rep = await get(admin, '/admin/laporan');
    check('laporan memuat rekap permohonan, keluhan, masukan', /Permohonan per Jenis/.test(rep.text) && /Keluhan per Kategori/.test(rep.text) && /Kritik/.test(rep.text));
    const pr = await get(pim, '/admin/laporan/cetak');
    check('versi cetak memuat tombol cetak', /data-print/.test(pr.text));
    await get(anon, '/admin/laporan/cetak', 302);
    const dash = await get(petugas, '/admin');
    check('dasbor memuat antrean (permohonan/keluhan)', /Permohonan layanan baru/.test(dash.text) && /Keluhan perlu ditangani/.test(dash.text));
  }

  await cleanup();
  server.close();
  console.log(`\nSelesai: ${passes} lolos, ${fails} gagal.`);
  await pool.end();
  process.exit(fails ? 1 : 0);
})().catch(async (e) => { console.error('Uji berhenti karena galat:', e); try { await cleanup(); await pool.end(); } catch (_) {} process.exit(2); });
