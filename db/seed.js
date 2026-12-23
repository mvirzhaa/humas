// Seed dasar (konten referensi) + opsional data contoh (--demo).
// SEMUA isi di sini adalah CONTOH — ganti lewat CMS Admin sebelum situs dipublikasikan.
require('dotenv').config();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { pool, query, one } = require('../src/db');
const sitemap = require('../src/sitemap');

const DEMO = process.argv.includes('--demo');
const setting = (key, id, en) => query(`INSERT INTO settings (key, value_id, value_en) VALUES ($1,$2,$3) ON CONFLICT (key) DO NOTHING`, [key, id, en === undefined ? id : en]);
const randomPassword = () => crypto.randomBytes(9).toString('base64').replace(/[^A-Za-z0-9]/g, '').slice(0, 12) + '#7';
const NOTE_ID = '<p><em>Catatan: teks ini contoh. Ganti dengan teks resmi melalui CMS Admin.</em></p>';
const NOTE_EN = '<p><em>Note: sample text. Replace it with the official text via the CMS.</em></p>';

// [teks ID, teks EN] per halaman (slug = alamat tanpa "/")
const BODY = {
  'tentang-kami/siapa-kami': ['<h3>Profil</h3><p>Humas (Hubungan Masyarakat) Universitas Ibn Khaldun Bogor adalah unit yang membangun komunikasi dua arah antara kampus dengan mahasiswa, orang tua, alumni, mitra, media, dan masyarakat.</p><h3>Visi</h3><p>Menjadi pusat informasi dan citra kampus yang terpercaya, cepat, dan santun.</p><h3>Misi</h3><ul><li>Menyajikan informasi kampus yang akurat dan terkini.</li><li>Mengelola hubungan baik dengan media dan mitra.</li><li>Mempromosikan program studi dan prestasi sivitas akademika.</li><li>Melayani permohonan publik secara tertib dan transparan.</li></ul>' + NOTE_ID, '<h3>Profile</h3><p>The Public Relations Office of Ibn Khaldun University Bogor builds two-way communication between the campus and students, parents, alumni, partners, the media and the public.</p><h3>Vision</h3><p>To be a trusted, fast and courteous centre for campus information and image.</p><h3>Mission</h3><ul><li>Provide accurate and current campus information.</li><li>Maintain good relations with the media and partners.</li><li>Promote study programmes and achievements of the academic community.</li><li>Serve public requests in an orderly and transparent way.</li></ul>' + NOTE_EN],
  'tentang-kami/tim-dan-struktur-humas': ['<p>Berikut pimpinan dan tim Humas UIKA beserta bidang tugasnya.</p>', '<p>Below are the leadership and team of the UIKA PR Office and their areas of responsibility.</p>'],
  'tentang-kami/apa-yang-kami-lakukan': ['<h3>Tugas Kehumasan</h3><p>Menyusun dan menyebarkan informasi resmi kampus, mengelola media sosial dan situs, serta menangani hubungan media dan klarifikasi.</p><h3>Protokoler</h3><p>Mengatur tata acara, penerimaan tamu, dan pendampingan kunjungan pimpinan serta tamu kehormatan.</p><h3>Promosi</h3><p>Merancang materi promosi, mendukung penerimaan mahasiswa baru, dan mengelola identitas visual kampus.</p>' + NOTE_ID, '<h3>Public relations</h3><p>Drafting and distributing official campus information, managing social media and the website, and handling media relations and clarifications.</p><h3>Protocol</h3><p>Arranging event programmes, receiving guests and escorting visits by leaders and distinguished guests.</p><h3>Promotion</h3><p>Designing promotional materials, supporting new-student admissions and managing the campus visual identity.</p>' + NOTE_EN],
  'info-terbaru/berita-dan-update': ['<p>Kabar terbaru seputar kegiatan, prestasi, dan informasi akademik UIKA.</p>', '<p>Latest news on UIKA activities, achievements and academic information.</p>'],
  'info-terbaru/agenda-kampus': ['<p>Kalender kegiatan kampus: akademik, kemahasiswaan, seminar, PMB, dan kunjungan. Anda dapat berlangganan agenda lewat berkas .ics.</p>', '<p>The campus calendar: academic, student affairs, seminars, admissions and visits. You can subscribe to the agenda via an .ics file.</p>'],
  'info-terbaru/press-release-dan-klarifikasi': ['<p>Siaran pers resmi dan klarifikasi atas pemberitaan atau informasi yang beredar.</p>', '<p>Official press releases and clarifications of reports or circulating information.</p>'],
  'galeri-kampus/foto-kegiatan': ['<p>Dokumentasi foto kegiatan kampus per album.</p>', '<p>Photo documentation of campus activities by album.</p>'],
  'galeri-kampus/video-dan-reels': ['<p>Video kegiatan dan reels pendek dari kanal resmi UIKA.</p>', '<p>Activity videos and short reels from UIKA’s official channels.</p>'],
  'galeri-kampus/podcast-dan-talkshow': ['<p>Podcast dan talkshow bersama narasumber dari sivitas akademika dan mitra.</p>', '<p>Podcasts and talk shows with guests from the academic community and partners.</p>'],
  'testimoni/cerita-alumni-dan-mahasiswa': ['<p>Pengalaman alumni dan mahasiswa selama belajar di UIKA.</p>', '<p>Experiences of alumni and students studying at UIKA.</p>'],
  'testimoni/suara-orang-tua': ['<p>Kesan dan harapan para orang tua mahasiswa.</p>', '<p>Impressions and hopes of students’ parents.</p>'],
  'testimoni/tokoh-dan-mitra': ['<p>Pandangan tokoh dan mitra tentang UIKA.</p>', '<p>Views of public figures and partners on UIKA.</p>'],
  'promosi-dan-pmb/info-pmb-dan-beasiswa': ['<p>Informasi gelombang pendaftaran, jalur masuk, biaya studi, dan beasiswa. Pendaftaran dilakukan lewat situs SPMB resmi.</p>' + NOTE_ID, '<p>Information on admission intakes, entry pathways, tuition and scholarships. Registration is done through the official SPMB site.</p>' + NOTE_EN],
  'promosi-dan-pmb/video-promosi': ['<p>Video promosi UIKA dan program studi.</p>', '<p>UIKA and study-programme promotional videos.</p>'],
  'promosi-dan-pmb/link-ke-spmb-resmi': ['<p>Gunakan tautan resmi berikut untuk mendaftar sebagai mahasiswa baru. Waspadai penipuan: UIKA tidak memungut biaya di luar kanal resmi.</p>', '<p>Use the official link below to apply as a new student. Beware of scams: UIKA does not collect fees outside official channels.</p>'],
  'layanan-publik/ajukan-audiensi': ['<p>Ajukan permohonan audiensi dengan pimpinan UIKA. Cantumkan maksud, peserta, dan waktu yang diharapkan.</p>', '<p>Request an audience with UIKA leadership. State the purpose, attendees and preferred time.</p>'],
  'layanan-publik/ajukan-peliputan': ['<p>Untuk jurnalis dan media yang ingin meliput kegiatan di kampus. Sertakan nama media, kegiatan, dan kebutuhan liputan.</p>', '<p>For journalists and media outlets wishing to cover campus events. Include the outlet, the event and your coverage needs.</p>'],
  'layanan-publik/kunjungan-kampus': ['<p>Ajukan kunjungan kampus (campus visit) untuk sekolah, instansi, atau rombongan. Kami menyiapkan pemandu dan jadwal.</p>', '<p>Request a campus visit for schools, institutions or groups. We prepare guides and a schedule.</p>'],
  'layanan-publik/permohonan-dokumentasi': ['<p>Ajukan permintaan foto atau video dokumentasi untuk kegiatan di UIKA.</p>', '<p>Request photo or video documentation for activities at UIKA.</p>'],
  'layanan-publik/izin-kegiatan-di-kampus': ['<p>Pihak luar yang akan menyelenggarakan kegiatan di kampus wajib mengajukan izin melalui formulir ini.</p>', '<p>External parties planning an event on campus must apply for permission through this form.</p>'],
  'layanan-publik/izin-publikasi-di-medsos-uika': ['<p>Ajukan permohonan agar konten Anda dipublikasikan atau di-repost di kanal media sosial resmi UIKA.</p>', '<p>Request that your content be published or reposted on UIKA’s official social media channels.</p>'],
  'brand-dan-publikasi/brand-guideline-uika': ['<p>Pedoman penggunaan identitas visual UIKA: logo, warna, dan huruf. Gunakan sesuai ketentuan agar identitas kampus tetap konsisten.</p>' + NOTE_ID, '<p>Guidelines for using the UIKA visual identity: logo, colours and typefaces. Follow them to keep the campus identity consistent.</p>' + NOTE_EN],
  'brand-dan-publikasi/template-dan-asset-promosi': ['<p>Unduh template dan aset promosi resmi (poster, presentasi, banner, dan lainnya).</p>', '<p>Download official templates and promotional assets (posters, presentations, banners and more).</p>'],
  'brand-dan-publikasi/laporan-dan-infografis-kinerja-humas': ['<p>Laporan kinerja dan infografis Humas per tahun.</p>', '<p>PR performance reports and infographics by year.</p>'],
  'aspirasi-dan-bantuan/form-kritik-dan-saran': ['<p>Sampaikan kritik, saran, apresiasi, atau pertanyaan untuk Humas UIKA. Nama dan email bersifat opsional.</p>', '<p>Send criticism, suggestions, appreciation or questions to the UIKA PR Office. Name and email are optional.</p>'],
  'aspirasi-dan-bantuan/pelaporan-keluhan': ['<p>Laporkan keluhan terkait layanan Humas, informasi keliru atau hoaks tentang UIKA, media sosial kampus, atau fasilitas. Laporan dapat anonim.</p>', '<p>Report complaints about PR services, incorrect information or hoaxes about UIKA, campus social media or facilities. Reports may be anonymous.</p>'],
  'aspirasi-dan-bantuan/kontak-kami': ['<p>Hubungi Humas UIKA melalui kanal berikut pada jam layanan.</p>', '<p>Contact the UIKA PR Office through the channels below during service hours.</p>'],
};

async function baseSeed() {
  await setting('site_short', 'Humas UIKA', 'Humas UIKA');
  await setting('site_tagline', 'Hubungan Masyarakat Universitas Ibn Khaldun Bogor', 'Public Relations, Ibn Khaldun University Bogor');
  await setting('hero_title', 'Humas UIKA', 'UIKA Public Relations');
  await setting('hero_subtitle', 'Pusat informasi, agenda, galeri, dan layanan publik Universitas Ibn Khaldun Bogor.', 'The hub for information, agenda, gallery and public services of Ibn Khaldun University Bogor.');
  await setting('hero_video_url', '');
  await setting('hero_poster', '');
  await setting('address', 'Kampus UIKA, Jl. KH. Sholeh Iskandar Km. 2, Kedung Badak, Tanah Sareal, Kota Bogor 16162', 'UIKA Campus, Jl. KH. Sholeh Iskandar Km. 2, Kedung Badak, Tanah Sareal, Bogor 16162');
  await setting('email', 'humas@uika-bogor.ac.id');
  await setting('phone', '+62 251 8356884');
  await setting('whatsapp', '');
  await setting('hours', 'Senin–Jumat 08.00–16.00 WIB', 'Monday–Friday 08:00–16:00 WIB');
  await setting('footer_about', 'Humas UIKA melayani informasi, publikasi, protokoler, dan promosi Universitas Ibn Khaldun Bogor.', 'UIKA PR serves information, publication, protocol and promotion for Ibn Khaldun University Bogor.');
  await setting('spmb_url', '');
  await setting('spmb_label', 'Buka SPMB Resmi', 'Open Official SPMB');
  await setting('linktree_pmb', '');
  await setting('map_embed', '');
  await setting('map_link', '');

  const links = [
    ['akses_cepat', 'Ajukan Audiensi', 'Request an Audience', 'Bertemu pimpinan UIKA', 'Meet UIKA leadership', '/layanan-publik/ajukan-audiensi', '🤝', 1],
    ['akses_cepat', 'Ajukan Peliputan', 'Request Coverage', 'Untuk jurnalis & media', 'For journalists & media', '/layanan-publik/ajukan-peliputan', '🎤', 2],
    ['akses_cepat', 'Campus Visit', 'Campus Visit', 'Kunjungan sekolah & instansi', 'Visits for schools & institutions', '/layanan-publik/kunjungan-kampus', '🏫', 3],
    ['akses_cepat', 'Info PMB & Beasiswa', 'Admissions & Scholarships', 'Gelombang, jalur, biaya', 'Intakes, pathways, tuition', '/promosi-dan-pmb/info-pmb-dan-beasiswa', '🎓', 4],
    ['akses_cepat', 'Agenda Kampus', 'Campus Agenda', 'Kalender kegiatan', 'Activity calendar', '/info-terbaru/agenda-kampus', '📅', 5],
    ['akses_cepat', 'Template & Aset', 'Templates & Assets', 'Logo, poster, presentasi', 'Logos, posters, slides', '/brand-dan-publikasi/template-dan-asset-promosi', '🎨', 6],
    ['akses_cepat', 'Kritik & Saran', 'Feedback', 'Sampaikan masukan Anda', 'Send us your feedback', '/aspirasi-dan-bantuan/form-kritik-dan-saran', '💬', 7],
    ['akses_cepat', 'Kontak Kami', 'Contact Us', 'Email, WhatsApp, peta', 'Email, WhatsApp, map', '/aspirasi-dan-bantuan/kontak-kami', '📍', 8],
    ['footer', 'Sosial Media UIKA', 'UIKA Social Media', null, null, 'https://uika-bogor.ac.id', null, 1],
    ['footer', 'YouTube UIKA TV', 'UIKA TV on YouTube', null, null, 'https://www.youtube.com/', null, 2],
    ['footer', 'Linktree PMB', 'Admissions Linktree', null, null, 'https://linktr.ee/', null, 3],
    ['footer', 'Portal UIKA Pusat', 'UIKA Main Portal', null, null, 'https://uika-bogor.ac.id', null, 4],
  ];
  if (!(await one('SELECT 1 FROM quick_links LIMIT 1'))) {
    for (const [grp, ti, te, di, de, url, icon, sort] of links) await query(`INSERT INTO quick_links (grp, title_id, title_en, desc_id, desc_en, url, icon, sort) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [grp, ti, te, di, de, url, icon, sort]);
  }

  for (const s of sitemap) {
    for (const c of s.children) {
      const slug = c.path.slice(1); const b = BODY[slug];
      await query(`INSERT INTO pages (slug, section, title_id, title_en, summary_id, summary_en, body_id, body_en, sort) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,0) ON CONFLICT (slug) DO NOTHING`,
        [slug, s.path.slice(1), c.title[0], c.title[1], c.desc[0], c.desc[1], b ? b[0] : null, b ? b[1] : null]);
    }
  }
}

async function main() {
  await baseSeed();
  const email = (process.env.ADMIN_EMAIL || 'humas@uika-bogor.ac.id').toLowerCase();
  if (!(await one('SELECT 1 FROM users WHERE lower(email) = $1', [email]))) {
    const pw = process.env.ADMIN_PASSWORD || randomPassword();
    await query(`INSERT INTO users (name, email, password_hash, role) VALUES ($1,$2,$3,'admin')`, ['Administrator Humas', email, await bcrypt.hash(pw, 11)]);
    console.log(`[seed] akun admin dibuat: ${email}${process.env.ADMIN_PASSWORD ? ' (kata sandi dari .env)' : '  kata sandi: ' + pw + '   <-- catat & ganti segera'}`);
  }
  if (DEMO) await require('./seed-demo')();
  console.log('[seed] selesai' + (DEMO ? ' (+ data contoh)' : '') + '.');
  await pool.end();
}
main().catch((e) => { console.error('[seed] gagal:', e); process.exit(1); });
