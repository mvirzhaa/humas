// Sumber tunggal struktur situs Humas UIKA. Dipakai untuk menu, breadcrumb, halaman hub, sitemap.xml & peta situs HTML.
// title/desc: [Indonesia, English]. Beranda ("/") tidak termasuk di sini.
const S = (path, id, en, did, den) => ({ path, title: [id, en], desc: [did, den] });
module.exports = [
  {
    path: '/tentang-kami', title: ['Tentang Kami', 'About Us'],
    desc: ['Profil, visi misi, tim, dan tugas kehumasan UIKA Bogor.', 'Profile, vision and mission, team, and public relations duties of UIKA Bogor.'],
    children: [
      S('/tentang-kami/siapa-kami', 'Siapa Kami (Profil & Visi Misi)', 'Who We Are (Profile & Vision)', 'Profil Humas, visi, dan misi.', 'Profile, vision, and mission of the PR office.'),
      S('/tentang-kami/tim-dan-struktur-humas', 'Tim & Struktur Humas', 'Team & Structure', 'Pimpinan dan tim Humas UIKA.', 'Leadership and team of the UIKA PR office.'),
      S('/tentang-kami/apa-yang-kami-lakukan', 'Apa yang Kami Lakukan', 'What We Do', 'Tugas kehumasan, protokoler, dan promosi.', 'Public relations, protocol, and promotion duties.'),
    ],
  },
  {
    path: '/info-terbaru', title: ['Info Terbaru', 'Latest Updates'],
    desc: ['Berita, agenda kampus, press release, dan klarifikasi resmi.', 'News, campus agenda, press releases, and official clarifications.'],
    children: [
      S('/info-terbaru/berita-dan-update', 'Berita & Update', 'News & Updates', 'Kabar terbaru dari UIKA Bogor.', 'Latest news from UIKA Bogor.'),
      S('/info-terbaru/agenda-kampus', 'Agenda Kampus', 'Campus Agenda', 'Kalender kegiatan kampus: bulan, daftar, dan langganan .ics.', 'Campus event calendar: month, list, and .ics subscription.'),
      S('/info-terbaru/press-release-dan-klarifikasi', 'Press Release & Klarifikasi', 'Press Releases & Clarifications', 'Siaran pers dan klarifikasi resmi universitas.', 'Official press releases and clarifications.'),
    ],
  },
  {
    path: '/galeri-kampus', title: ['Galeri Kampus', 'Campus Gallery'],
    desc: ['Foto kegiatan, video, reels, podcast, dan talkshow.', 'Event photos, videos, reels, podcasts, and talk shows.'],
    children: [
      S('/galeri-kampus/foto-kegiatan', 'Foto Kegiatan', 'Event Photos', 'Dokumentasi foto kegiatan per album.', 'Event photo documentation by album.'),
      S('/galeri-kampus/video-dan-reels', 'Video & Reels', 'Videos & Reels', 'Video profil, liputan, dan reels kampus.', 'Campus videos, coverage, and reels.'),
      S('/galeri-kampus/podcast-dan-talkshow', 'Podcast & Talkshow', 'Podcasts & Talk Shows', 'Obrolan dan diskusi bersama tokoh kampus.', 'Conversations and discussions with campus figures.'),
    ],
  },
  {
    path: '/testimoni', title: ['Testimoni', 'Testimonials'],
    desc: ['Suara alumni, mahasiswa, orang tua, tokoh, dan mitra.', 'Voices of alumni, students, parents, figures, and partners.'],
    children: [
      S('/testimoni/cerita-alumni-dan-mahasiswa', 'Cerita Alumni & Mahasiswa', 'Alumni & Student Stories', 'Pengalaman alumni dan mahasiswa UIKA.', 'Experiences of UIKA alumni and students.'),
      S('/testimoni/suara-orang-tua', 'Suara Orang Tua', 'Parents\' Voices', 'Kesan orang tua mahasiswa.', 'Impressions from students\' parents.'),
      S('/testimoni/tokoh-dan-mitra', 'Tokoh & Mitra', 'Figures & Partners', 'Pandangan tokoh dan mitra kerja sama.', 'Views of figures and cooperation partners.'),
    ],
  },
  {
    path: '/promosi-dan-pmb', title: ['Promosi & PMB', 'Promotion & Admissions'],
    desc: ['Informasi penerimaan mahasiswa baru, beasiswa, dan video promosi.', 'New student admission information, scholarships, and promotional videos.'],
    children: [
      S('/promosi-dan-pmb/info-pmb-dan-beasiswa', 'Info PMB & Beasiswa', 'Admissions & Scholarships', 'Gelombang, jalur, biaya, dan beasiswa.', 'Intakes, pathways, fees, and scholarships.'),
      S('/promosi-dan-pmb/video-promosi', 'Video Promosi', 'Promotional Videos', 'Video promosi UIKA Bogor.', 'UIKA Bogor promotional videos.'),
      S('/promosi-dan-pmb/link-ke-spmb-resmi', 'Link ke SPMB Resmi', 'Official Admission Portal', 'Pintu masuk ke pendaftaran resmi.', 'Gateway to the official admission portal.'),
    ],
  },
  {
    path: '/layanan-publik', title: ['Layanan Publik', 'Public Services'],
    desc: ['Ajukan audiensi, peliputan, kunjungan, dokumentasi, dan izin kegiatan atau publikasi.', 'Request audiences, coverage, visits, documentation, and event or publication permits.'],
    children: [
      S('/layanan-publik/ajukan-audiensi', 'Ajukan Audiensi', 'Request an Audience', 'Bertemu pimpinan atau unit terkait.', 'Meet university leaders or relevant units.'),
      S('/layanan-publik/ajukan-peliputan', 'Ajukan Peliputan', 'Request Media Coverage', 'Permohonan peliputan kegiatan oleh media.', 'Media coverage requests for events.'),
      S('/layanan-publik/kunjungan-kampus', 'Kunjungan Kampus (Campus Visit)', 'Campus Visit', 'Jadwalkan kunjungan sekolah atau instansi.', 'Schedule a school or institution visit.'),
      S('/layanan-publik/permohonan-dokumentasi', 'Permohonan Dokumentasi', 'Documentation Request', 'Foto, video, atau liputan dokumentasi kegiatan.', 'Photo, video, or event documentation.'),
      S('/layanan-publik/izin-kegiatan-di-kampus', 'Izin Kegiatan di Kampus', 'Campus Event Permit', 'Izin penyelenggaraan kegiatan oleh pihak luar.', 'Permits for events held on campus.'),
      S('/layanan-publik/izin-publikasi-di-medsos-uika', 'Izin Publikasi di Medsos UIKA', 'Social Media Publication Permit', 'Permohonan publikasi di akun media sosial UIKA.', 'Requests to publish on UIKA social media.'),
    ],
  },
  {
    path: '/brand-dan-publikasi', title: ['Brand & Publikasi', 'Brand & Publications'],
    desc: ['Pedoman identitas visual, template, aset promosi, dan laporan kinerja.', 'Visual identity guidelines, templates, promotional assets, and performance reports.'],
    children: [
      S('/brand-dan-publikasi/brand-guideline-uika', 'Brand Guideline UIKA (Logo, Warna, Font)', 'UIKA Brand Guideline (Logo, Colour, Font)', 'Aturan pemakaian logo, warna, dan tipografi.', 'Rules for logo, colour, and typography.'),
      S('/brand-dan-publikasi/template-dan-asset-promosi', 'Template & Asset Promosi (Download)', 'Templates & Promotional Assets (Download)', 'Unduh template dan aset resmi.', 'Download official templates and assets.'),
      S('/brand-dan-publikasi/laporan-dan-infografis-kinerja-humas', 'Laporan & Infografis Kinerja Humas', 'PR Performance Reports & Infographics', 'Capaian kinerja Humas per tahun.', 'PR performance by year.'),
    ],
  },
  {
    path: '/aspirasi-dan-bantuan', title: ['Aspirasi & Bantuan', 'Feedback & Help'],
    desc: ['Sampaikan kritik, saran, keluhan, atau hubungi kami.', 'Send feedback, complaints, or contact us.'],
    children: [
      S('/aspirasi-dan-bantuan/form-kritik-dan-saran', 'Form Kritik & Saran', 'Feedback Form', 'Sampaikan kritik, saran, atau apresiasi.', 'Send criticism, suggestions, or appreciation.'),
      S('/aspirasi-dan-bantuan/pelaporan-keluhan', 'Pelaporan Keluhan', 'Complaint Reporting', 'Laporkan keluhan dan lacak tindak lanjutnya.', 'Report a complaint and track its follow-up.'),
      S('/aspirasi-dan-bantuan/kontak-kami', 'Kontak Kami (Email, WhatsApp, Maps)', 'Contact Us (Email, WhatsApp, Maps)', 'Alamat, email, WhatsApp, dan peta.', 'Address, email, WhatsApp, and map.'),
    ],
  },
];
