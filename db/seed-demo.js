// Data CONTOH untuk demo. Seluruh isi fiktif/ilustratif — hapus sebelum produksi.
const bcrypt = require('bcryptjs');
const { query, one } = require('../src/db');

const DEMO_PW = 'Demo#2026humas';
const day = (n, h = 9) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(h, 0, 0, 0); return d.toISOString(); };
const ymd = (n) => day(n).slice(0, 10);

module.exports = async function demo() {
  if (await one(`SELECT 1 FROM users WHERE email = 'editor@contoh.test'`)) { console.log('[seed-demo] data contoh sudah ada, dilewati.'); return; }
  const hash = await bcrypt.hash(DEMO_PW, 10);
  await query(`INSERT INTO users (name, email, password_hash, role) VALUES ('Editor Contoh','editor@contoh.test',$1,'editor'), ('Petugas Layanan Contoh','petugas@contoh.test',$1,'petugas'), ('Pimpinan Contoh','pimpinan@contoh.test',$1,'pimpinan')`, [hash]);

  for (const [n, k, pos, posEn, s] of [['Dr. Contoh Kepala Humas, M.Si.', 'pimpinan', 'Kepala Humas', 'Head of PR', 1], ['Contoh Sekretaris, S.I.Kom.', 'pimpinan', 'Sekretaris', 'Secretary', 2],
    ['Contoh Staf Media Sosial', 'tim', 'Media Sosial & Konten', 'Social Media & Content', 3], ['Contoh Staf Protokoler', 'tim', 'Protokoler', 'Protocol', 4], ['Contoh Staf Dokumentasi', 'tim', 'Foto & Video', 'Photo & Video', 5]])
    await query(`INSERT INTO staff (name, kind, position_id, position_en, sort) VALUES ($1,$2,$3,$4,$5)`, [n, k, pos, posEn, s]);

  const news = [
    ['berita', 'contoh-mahasiswa-uika-juara-lomba-nasional', 'CONTOH: Mahasiswa UIKA Juara Lomba Nasional', 'SAMPLE: UIKA Students Win National Competition', 'Berita contoh tentang prestasi mahasiswa.', 'Sample news about student achievement.', '<p>Ini adalah <strong>berita contoh</strong>. Ganti dengan berita sebenarnya melalui CMS.</p>', '<p>This is a <strong>sample news item</strong>. Replace it with a real story via the CMS.</p>', -2, true],
    ['berita', 'contoh-kuliah-umum-bersama-praktisi', 'CONTOH: Kuliah Umum Bersama Praktisi', 'SAMPLE: Public Lecture with a Practitioner', 'Kuliah umum contoh untuk mahasiswa.', 'Sample public lecture for students.', '<p>Berita contoh.</p>', '<p>Sample news.</p>', -6, false],
    ['update', 'contoh-pembaruan-layanan-akademik', 'CONTOH: Pembaruan Layanan Akademik', 'SAMPLE: Academic Service Update', 'Update contoh.', 'Sample update.', '<p>Update contoh.</p>', '<p>Sample update.</p>', -9, false],
    ['press_release', 'contoh-siaran-pers-kerja-sama', 'CONTOH: Siaran Pers Kerja Sama Kampus', 'SAMPLE: Press Release on Campus Partnership', 'Siaran pers contoh.', 'Sample press release.', '<p>Siaran pers contoh.</p>', '<p>Sample press release.</p>', -4, false],
    ['klarifikasi', 'contoh-klarifikasi-informasi-beredar', 'CONTOH: Klarifikasi atas Informasi yang Beredar', 'SAMPLE: Clarification of Circulating Information', 'Klarifikasi contoh.', 'Sample clarification.', '<p>Klarifikasi contoh.</p>', '<p>Sample clarification.</p>', -12, false],
  ];
  for (const [kind, slug, ti, te, si, se, bi, be, d, pin] of news)
    await query(`INSERT INTO news (kind, slug, title_id, title_en, summary_id, summary_en, body_id, body_en, published_at, pinned, source) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'Humas UIKA (contoh)')`, [kind, slug, ti, te, si, se, bi, be, day(d), pin]);

  const events = [
    ['akademik', 'contoh-awal-perkuliahan', 'CONTOH: Awal Perkuliahan Semester Genap', 'SAMPLE: Start of Even Semester', 3, null, true, 'Seluruh kampus', 'offline'],
    ['seminar', 'contoh-seminar-nasional', 'CONTOH: Seminar Nasional', 'SAMPLE: National Seminar', 8, 4, false, 'Aula Utama', 'hybrid'],
    ['pmb', 'contoh-open-house-pmb', 'CONTOH: Open House PMB', 'SAMPLE: Admissions Open House', 14, 5, false, 'Gedung Rektorat', 'offline'],
    ['humas', 'contoh-kunjungan-sekolah', 'CONTOH: Kunjungan SMA Mitra', 'SAMPLE: Partner School Visit', 20, 3, false, 'Ruang Pertemuan', 'offline'],
    ['kemahasiswaan', 'contoh-pelantikan-bem', 'CONTOH: Pelantikan Pengurus BEM', 'SAMPLE: Student Council Inauguration', 28, 3, false, 'Aula Utama', 'offline'],
    ['libur', 'contoh-cuti-bersama', 'CONTOH: Cuti Bersama', 'SAMPLE: Collective Leave', 35, null, true, null, 'offline'],
    ['akademik', 'contoh-yudisium', 'CONTOH: Yudisium (kegiatan lampau)', 'SAMPLE: Graduation Review (past)', -10, 3, false, 'Aula Utama', 'offline'],
  ];
  for (const [type, slug, ti, te, d, dur, allDay, loc, mode] of events)
    await query(`INSERT INTO events (type, slug, title_id, title_en, description_id, description_en, start_at, end_at, all_day, location, mode, organizer) VALUES ($1,$2,$3,$4,'<p>Agenda contoh.</p>','<p>Sample agenda.</p>',$5,$6,$7,$8,$9,'Humas UIKA')`,
      [type, slug, ti, te, day(d, 9), dur ? day(d, 9 + dur) : null, allDay, loc, mode]);

  const ev = await one(`SELECT id FROM events WHERE slug = 'contoh-yudisium'`);
  const gal = [
    ['video', null, 'CONTOH: Profil Kampus UIKA', 'SAMPLE: UIKA Campus Profile', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
    ['reels', null, 'CONTOH: Reels Suasana Kampus', 'SAMPLE: Campus Life Reels', 'https://www.instagram.com/reel/contoh/'],
    ['podcast', null, 'CONTOH: Podcast Alumni Bercerita', 'SAMPLE: Alumni Stories Podcast', 'https://open.spotify.com/episode/0000000000000000000000'],
    ['promo', null, 'CONTOH: Video Promosi PMB', 'SAMPLE: Admissions Promo Video', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
  ];
  for (const [kind, album, ti, te, url] of gal) await query(`INSERT INTO gallery_items (kind, album, title_id, title_en, video_url, taken_on) VALUES ($1,$2,$3,$4,$5,$6)`, [kind, album, ti, te, url, ymd(-5)]);
  await query(`INSERT INTO gallery_items (kind, album, title_id, title_en, image, event_id, taken_on) VALUES ('foto','Yudisium (contoh)','CONTOH: Foto Yudisium','SAMPLE: Graduation Review Photo','/img/logo-uika.png',$1,$2)`, [ev.id, ymd(-10)]);

  for (const [kind, name, role, roleEn, q, qe, feat] of [
    ['alumni', 'Contoh Alumni', 'Alumni Teknik Informatika 2019', 'Informatics alumna, class of 2019', 'Dosen yang membimbing dan lingkungan kampus yang suportif membantu saya siap bekerja. (testimoni contoh)', 'Supportive lecturers and campus environment helped me get job-ready. (sample testimonial)', true],
    ['mahasiswa', 'Contoh Mahasiswa', 'Mahasiswa Manajemen 2024', 'Management student, 2024', 'Kegiatan kemahasiswaan di UIKA membuat saya aktif dan percaya diri. (testimoni contoh)', 'Student activities at UIKA made me active and confident. (sample testimonial)', true],
    ['orang_tua', 'Contoh Orang Tua', 'Orang tua mahasiswa', 'Parent of a student', 'Kami tenang karena lingkungan kampus Islami dan layanan yang ramah. (testimoni contoh)', 'We are at ease with the Islamic campus environment and friendly service. (sample testimonial)', false],
    ['tokoh', 'Contoh Tokoh Masyarakat', 'Tokoh masyarakat Bogor', 'Bogor community leader', 'UIKA berperan penting mencerdaskan masyarakat sekitar. (testimoni contoh)', 'UIKA plays an important role in educating the local community. (sample testimonial)', true],
    ['mitra', 'Contoh Mitra Industri', 'Direktur PT Contoh', 'Director, PT Contoh', 'Lulusan UIKA siap kerja dan beretika. (testimoni contoh)', 'UIKA graduates are job-ready and ethical. (sample testimonial)', false],
  ]) await query(`INSERT INTO testimonials (kind, name, role_id, role_en, quote_id, quote_en, featured) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [kind, name, role, roleEn, q, qe, feat]);

  for (const [kind, ti, te, bi, od, cd, url] of [
    ['gelombang', 'CONTOH: Gelombang 1', 'SAMPLE: Intake 1', '<p>Pendaftaran gelombang pertama (contoh).</p>', -10, 40, null],
    ['gelombang', 'CONTOH: Gelombang 2', 'SAMPLE: Intake 2', '<p>Pendaftaran gelombang kedua (contoh).</p>', 41, 90, null],
    ['gelombang', 'CONTOH: Gelombang lampau', 'SAMPLE: Past intake', '<p>Sudah ditutup (contoh).</p>', -120, -60, null],
    ['jalur', 'CONTOH: Jalur Prestasi', 'SAMPLE: Achievement Pathway', '<p>Untuk calon mahasiswa berprestasi (contoh).</p>', null, null, null],
    ['beasiswa', 'CONTOH: Beasiswa Hafiz Quran', 'SAMPLE: Quran Memorizer Scholarship', '<p>Potongan biaya studi (contoh, ganti dengan data resmi).</p>', null, null, null],
    ['biaya', 'CONTOH: Rincian Biaya Studi', 'SAMPLE: Tuition Breakdown', '<p>Isi rincian biaya resmi melalui CMS.</p>', null, null, null],
  ]) await query(`INSERT INTO pmb_items (kind, title_id, title_en, body_id, open_date, close_date, url) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [kind, ti, te, bi, od === null ? null : ymd(od), cd === null ? null : ymd(cd), url]);

  for (const [kind, ti, te, di, hex, year, url] of [
    ['logo', 'CONTOH: Logo UIKA (PNG)', 'SAMPLE: UIKA Logo (PNG)', 'Gunakan ruang bebas minimal sebesar tinggi huruf pada semua sisi logo.', null, null, '/img/logo-uika.png'],
    ['warna', 'Hijau UIKA (contoh)', 'UIKA Green (sample)', 'Warna utama.', '#0E6A58', null, null],
    ['warna', 'Emas (contoh)', 'Gold (sample)', 'Warna aksen.', '#F2B705', null, null],
    ['font', 'Roboto', 'Roboto', 'Huruf utama untuk materi digital dan cetak.', null, null, 'https://fonts.google.com/specimen/Roboto'],
    ['template', 'CONTOH: Template Presentasi', 'SAMPLE: Presentation Template', 'Template slide resmi.', null, null, 'https://example.org/template'],
    ['aset', 'CONTOH: Paket Poster', 'SAMPLE: Poster Pack', 'Poster promosi.', null, null, 'https://example.org/poster'],
    ['laporan', 'CONTOH: Laporan Kinerja Humas', 'SAMPLE: PR Performance Report', 'Laporan tahunan.', null, 2025, 'https://example.org/laporan'],
    ['infografis', 'CONTOH: Infografis Capaian', 'SAMPLE: Achievement Infographic', 'Infografis tahunan.', null, 2025, 'https://example.org/infografis'],
  ]) await query(`INSERT INTO assets (kind, title_id, title_en, description_id, hex, year, url, preview) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [kind, ti, te, di, hex, year, url, kind === 'logo' ? '/img/logo-uika.png' : null]);

  const reqs = [
    ['HUM-DEMO001', 'audiensi', 'Contoh Pemohon', 'pemohon@contoh.test', 'Audiensi dengan Rektor (contoh)', 'baru', null],
    ['HUM-DEMO002', 'peliputan', 'Contoh Jurnalis', 'jurnalis@contoh.test', 'Peliputan wisuda (contoh)', 'dijadwalkan', 'Silakan hadir di lobi Aula pukul 07.30 (balasan contoh).'],
    ['HUM-DEMO003', 'campus_visit', 'Contoh Guru', 'guru@contoh.test', 'Kunjungan SMA ke kampus (contoh)', 'selesai', 'Terima kasih atas kunjungannya (balasan contoh).'],
  ];
  for (const [code, kind, name, email, subject, status, reply] of reqs)
    await query(`INSERT INTO service_requests (code, kind, name, email, organization, subject, details, preferred_date, status, reply, scheduled_at) VALUES ($1,$2,$3,$4,'Instansi Contoh',$5,'Uraian kebutuhan contoh untuk keperluan demonstrasi sistem.',$6,$7,$8,$9)`,
      [code, kind, name, email, subject, ymd(10), status, reply, status === 'dijadwalkan' ? day(12, 8) : null]);
  await query(`INSERT INTO feedbacks (kind, name, message, rating) VALUES ('saran','Contoh Pengunjung','Mohon ditambah konten video kegiatan mahasiswa. (masukan contoh)',5), ('kritik',NULL,'Informasi jadwal PMB kurang jelas. (masukan contoh)',3)`);
  await query(`INSERT INTO complaints (code, category, subject, description, status, public_reply, handling_note) VALUES
    ('KLH-DEMO0001','informasi_keliru','Informasi biaya kuliah beredar tidak benar (contoh)','Ada pesan berantai yang menyebutkan biaya yang tidak sesuai. (laporan contoh)','diproses','Laporan sedang kami verifikasi (tanggapan contoh).','CATATAN INTERNAL CONTOH - jangan tampil ke publik')`);
  console.log(`[seed-demo] data contoh dibuat. Akun demo: editor@contoh.test / petugas@contoh.test / pimpinan@contoh.test, kata sandi: ${DEMO_PW}`);
};
