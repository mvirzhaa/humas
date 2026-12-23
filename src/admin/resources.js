// Konfigurasi semua resource yang dikelola lewat Admin CMS Humas UIKA.
// Peran: admin = semua; editor = konten (default); petugas = layanan & aspirasi; pimpinan = hanya dasbor (baca).
// Resource tanpa `roles` dapat dikelola admin + editor.
const settings = require('../settings');

const F = (name, label, type = 'text', o = {}) => ({ name, label, type, ...o });
const C = (key, label, type = 'text', o = {}) => ({ key, label, type, ...o });
const now = (values) => { values.updated_at = new Date(); };
const PUB = F('published', 'Tampilkan di situs', 'checkbox', { default: true });
const SORT = F('sort', 'Urutan', 'number', { default: 0, help: 'Angka kecil tampil lebih dulu.' });
const SERVICE_ROLES = ['admin', 'petugas'];

const EVENT_TYPES = [['akademik', 'Akademik'], ['kemahasiswaan', 'Kemahasiswaan'], ['seminar', 'Seminar & Kuliah Umum'], ['pmb', 'PMB'], ['humas', 'Humas & Protokoler'], ['kunjungan', 'Kunjungan'], ['libur', 'Libur & Cuti Bersama'], ['lainnya', 'Lainnya']];
const MODES = [['offline', 'Tatap muka'], ['online', 'Daring'], ['hybrid', 'Hybrid']];
const NEWS_KINDS = [['berita', 'Berita'], ['update', 'Update'], ['press_release', 'Press Release'], ['klarifikasi', 'Klarifikasi']];
const GAL_KINDS = [['foto', 'Foto kegiatan'], ['video', 'Video'], ['reels', 'Reels'], ['podcast', 'Podcast & Talkshow'], ['promo', 'Video promosi']];
const TESTI_KINDS = [['alumni', 'Alumni'], ['mahasiswa', 'Mahasiswa'], ['orang_tua', 'Orang tua'], ['tokoh', 'Tokoh'], ['mitra', 'Mitra']];
const PMB_KINDS = [['gelombang', 'Gelombang pendaftaran'], ['jalur', 'Jalur masuk'], ['beasiswa', 'Beasiswa'], ['biaya', 'Biaya studi'], ['info', 'Informasi umum']];
const ASSET_KINDS = [['logo', 'Logo'], ['warna', 'Warna'], ['font', 'Font'], ['template', 'Template'], ['aset', 'Aset promosi'], ['laporan', 'Laporan kinerja'], ['infografis', 'Infografis']];
const REQ_KINDS = [['audiensi', 'Audiensi'], ['peliputan', 'Peliputan'], ['campus_visit', 'Kunjungan kampus'], ['dokumentasi', 'Dokumentasi'], ['izin_kegiatan', 'Izin kegiatan di kampus'], ['izin_publikasi', 'Izin publikasi di medsos']];
const REQ_STATUS = [['baru', 'Baru'], ['diverifikasi', 'Diverifikasi'], ['dijadwalkan', 'Dijadwalkan'], ['selesai', 'Selesai'], ['ditolak', 'Ditolak']];
const FB_KINDS = [['kritik', 'Kritik'], ['saran', 'Saran'], ['apresiasi', 'Apresiasi'], ['pertanyaan', 'Pertanyaan']];
const FB_STATUS = [['baru', 'Baru'], ['dibaca', 'Dibaca'], ['ditindaklanjuti', 'Ditindaklanjuti'], ['arsip', 'Arsip']];
const C_CATS = [['layanan_humas', 'Layanan Humas'], ['informasi_keliru', 'Informasi keliru / hoaks'], ['media_sosial', 'Media sosial UIKA'], ['fasilitas', 'Fasilitas kampus'], ['lainnya', 'Lainnya']];
const C_STATUS = [['diterima', 'Diterima'], ['diproses', 'Diproses'], ['selesai', 'Selesai'], ['ditutup', 'Ditutup']];

const R = {};

// ---------------------------------------------------------------- SITUS
R.settings = {
  group: 'Situs', label: 'Pengaturan Situs', singular: 'Pengaturan', table: 'settings', pk: 'key', orderBy: 't.key',
  search: ['t.key', 't.value_id'],
  list: [C('key', 'Kunci'), C('value_id', 'Nilai (ID)', 'trunc'), C('value_en', 'Nilai (EN)', 'trunc')],
  fields: [F('key', 'Kunci', 'text', { required: true, readonlyOnEdit: true, help: 'mis. address, email, phone, whatsapp, hours, hero_title, hero_subtitle, hero_video_url, hero_poster, footer_about, map_embed, map_link, spmb_url, spmb_label, instagram, youtube' }),
    F('value_id', 'Nilai (ID)', 'textarea'), F('value_en', 'Nilai (EN)', 'textarea')],
  after: () => settings.clear(),
};
R.pages = {
  group: 'Situs', label: 'Halaman Teks (semua bagian sitemap)', singular: 'Halaman', table: 'pages', orderBy: 't.slug', search: ['t.slug', 't.title_id', 't.title_en'],
  list: [C('slug', 'Alamat'), C('title_id', 'Judul'), C('updated_at', 'Diubah', 'datetime'), C('published', 'Tampil', 'bool')],
  fields: [F('slug', 'Alamat (slug)', 'slug', { required: true, allowSlash: true, help: 'Harus sama dengan alamat di sitemap tanpa "/" depan, mis. tentang-kami/siapa-kami' }),
    F('section', 'Bagian'), F('title_id', 'Judul (ID)', 'text', { required: true }), F('title_en', 'Judul (EN)'),
    F('summary_id', 'Ringkasan (ID)', 'textarea', { rows: 2 }), F('summary_en', 'Ringkasan (EN)', 'textarea', { rows: 2 }),
    F('body_id', 'Isi (ID)', 'html', { help: 'HTML diperbolehkan (h2, h3, p, ul, ol, table, a, img). Skrip dibuang otomatis.' }),
    F('body_en', 'Isi (EN)', 'html'), F('image', 'Gambar sampul', 'image'), SORT, PUB],
  before: (v) => now(v),
};
R.quick_links = {
  group: 'Situs', label: 'Akses Cepat (Beranda) & Tautan Footer', singular: 'Tautan', table: 'quick_links', orderBy: 't.grp, t.sort, t.id', search: ['t.title_id', 't.url'],
  list: [C('title_id', 'Judul'), C('grp', 'Kelompok', 'badge'), C('url', 'Alamat', 'trunc'), C('published', 'Tampil', 'bool')],
  filters: [{ name: 'grp', label: 'Kelompok', options: [['akses_cepat', 'Akses cepat'], ['footer', 'Tautan footer']] }],
  fields: [F('grp', 'Kelompok', 'select', { required: true, default: 'akses_cepat', options: [['akses_cepat', 'Akses cepat (beranda)'], ['footer', 'Tautan footer (sosial media, YouTube, Linktree, portal)']] }),
    F('title_id', 'Judul (ID)', 'text', { required: true }), F('title_en', 'Judul (EN)'), F('desc_id', 'Keterangan singkat (ID)'), F('desc_en', 'Keterangan singkat (EN)'),
    F('url', 'Alamat tujuan', 'url', { required: true, help: 'Alamat internal (mis. /layanan-publik/ajukan-audiensi) atau https://…' }), F('icon', 'Ikon (emoji)'), SORT, PUB],
  after: () => settings.clear(),
};

// ---------------------------------------------------------------- PROFIL
R.staff = {
  group: 'Profil', label: 'Tim & Struktur Humas', singular: 'Anggota', table: 'staff', orderBy: `t.kind, t.sort, t.name`, search: ['t.name', 't.position_id'],
  list: [C('name', 'Nama'), C('kind', 'Kelompok', 'badge'), C('position_id', 'Jabatan'), C('published', 'Tampil', 'bool')],
  filters: [{ name: 'kind', label: 'Kelompok', options: [['pimpinan', 'Pimpinan'], ['tim', 'Tim']] }],
  fields: [F('name', 'Nama', 'text', { required: true }), F('kind', 'Kelompok', 'select', { required: true, default: 'tim', options: [['pimpinan', 'Pimpinan'], ['tim', 'Tim Humas']] }),
    F('position_id', 'Jabatan / bidang (ID)'), F('position_en', 'Jabatan / bidang (EN)'), F('email', 'Email', 'email'), F('photo', 'Foto', 'image'),
    F('bio_id', 'Keterangan (ID)', 'textarea', { rows: 3 }), F('bio_en', 'Keterangan (EN)', 'textarea', { rows: 3 }), SORT, PUB],
};

// ---------------------------------------------------------------- INFO & AGENDA
R.news = {
  group: 'Info & Agenda', label: 'Berita, Update, Press Release & Klarifikasi', singular: 'Berita', table: 'news', orderBy: 't.pinned DESC, t.published_at DESC', search: ['t.title_id', 't.title_en'],
  list: [C('title_id', 'Judul', 'trunc'), C('kind', 'Jenis', 'badge'), C('published_at', 'Tanggal', 'datetime'), C('pinned', 'Disematkan', 'bool'), C('published', 'Tampil', 'bool')],
  filters: [{ name: 'kind', label: 'Jenis', options: NEWS_KINDS }],
  fields: [F('kind', 'Jenis', 'select', { required: true, default: 'berita', options: NEWS_KINDS }), F('title_id', 'Judul (ID)', 'text', { required: true }), F('title_en', 'Judul (EN)'),
    F('slug', 'Alamat (slug)', 'slug', { from: 'title_id', help: 'Dibuat otomatis dari judul bila dikosongkan.' }), F('summary_id', 'Ringkasan (ID)', 'textarea', { rows: 2 }), F('summary_en', 'Ringkasan (EN)', 'textarea', { rows: 2 }),
    F('body_id', 'Isi (ID)', 'html'), F('body_en', 'Isi (EN)', 'html'), F('image', 'Gambar', 'image'), F('source', 'Sumber / kontak redaksi'), F('published_at', 'Tanggal terbit', 'datetime', { required: true }),
    F('pinned', 'Sematkan di beranda', 'checkbox'), PUB],
  prefill: () => ({ published_at: new Date() }),
};
R.events = {
  group: 'Info & Agenda', label: 'Agenda Kampus (Kalender)', singular: 'Kegiatan', table: 'events', orderBy: 't.start_at DESC', search: ['t.title_id', 't.title_en', 't.location', 't.organizer'],
  list: [C('title_id', 'Kegiatan', 'trunc'), C('type', 'Jenis', 'badge'), C('start_at', 'Mulai', 'datetime'), C('location', 'Lokasi', 'trunc'), C('published', 'Tampil', 'bool')],
  filters: [{ name: 'type', label: 'Jenis', options: EVENT_TYPES }],
  fields: [F('title_id', 'Judul (ID)', 'text', { required: true }), F('title_en', 'Judul (EN)'), F('slug', 'Alamat (slug)', 'slug', { from: 'title_id', help: 'Dibuat otomatis dari judul bila dikosongkan.' }),
    F('type', 'Jenis kegiatan', 'select', { required: true, default: 'akademik', options: EVENT_TYPES }), F('start_at', 'Mulai', 'datetime', { required: true }), F('end_at', 'Selesai', 'datetime'),
    F('all_day', 'Sehari penuh (tanpa jam)', 'checkbox'), F('mode', 'Cara pelaksanaan', 'select', { required: true, default: 'offline', options: MODES }), F('location', 'Lokasi'), F('online_url', 'Tautan daring (Zoom/Meet)', 'url'),
    F('organizer', 'Penyelenggara / penanggung jawab'), F('description_id', 'Deskripsi (ID)', 'html'), F('description_en', 'Deskripsi (EN)', 'html'), F('image', 'Gambar / poster', 'image'), PUB],
  before: (v, { errors }) => { if (v.start_at && v.end_at && v.end_at < v.start_at) errors.push('Waktu selesai tidak boleh sebelum waktu mulai.'); },
};

// ---------------------------------------------------------------- GALERI & TESTIMONI
R.gallery_items = {
  group: 'Galeri & Testimoni', label: 'Galeri (Foto, Video, Reels, Podcast, Promo)', singular: 'Item galeri', table: 'gallery_items', orderBy: 't.taken_on DESC NULLS LAST, t.sort, t.id DESC', search: ['t.title_id', 't.album'],
  list: [C('title_id', 'Judul', 'trunc'), C('kind', 'Jenis', 'badge'), C('album', 'Album'), C('taken_on', 'Tanggal', 'date'), C('published', 'Tampil', 'bool')],
  filters: [{ name: 'kind', label: 'Jenis', options: GAL_KINDS }],
  fields: [F('kind', 'Jenis', 'select', { required: true, default: 'foto', options: GAL_KINDS }), F('album', 'Album (untuk foto)', 'text'), F('title_id', 'Judul / keterangan (ID)', 'text', { required: true }), F('title_en', 'Judul / keterangan (EN)'),
    F('description_id', 'Deskripsi (ID)', 'textarea', { rows: 2 }), F('description_en', 'Deskripsi (EN)', 'textarea', { rows: 2 }),
    F('image', 'Foto / gambar sampul', 'image'), F('video_url', 'Tautan video (YouTube, Instagram, TikTok, Spotify)', 'url'),
    F('event_id', 'Agenda terkait', 'fk', { type: 'fk', ref: { table: 'events', label: 'title_id', order: 'start_at DESC' } }), F('taken_on', 'Tanggal', 'date'), SORT, PUB],
  before: (v, { existing, errors }) => {
    const hasImg = v.image !== undefined ? !!v.image : !!(existing && existing.image);
    if (v.kind === 'foto' && !hasImg) errors.push('Item foto wajib punya gambar.');
    if (v.kind && v.kind !== 'foto' && !v.video_url) errors.push('Isi tautan video / podcast untuk jenis ini.');
  },
};
R.testimonials = {
  group: 'Galeri & Testimoni', label: 'Testimoni', singular: 'Testimoni', table: 'testimonials', orderBy: 't.kind, t.sort, t.id', search: ['t.name', 't.quote_id'],
  list: [C('name', 'Nama'), C('kind', 'Kelompok', 'badge'), C('quote_id', 'Kutipan', 'trunc'), C('featured', 'Sorotan', 'bool'), C('published', 'Tampil', 'bool')],
  filters: [{ name: 'kind', label: 'Kelompok', options: TESTI_KINDS }],
  fields: [F('kind', 'Kelompok', 'select', { required: true, default: 'alumni', options: TESTI_KINDS }), F('name', 'Nama', 'text', { required: true }), F('role_id', 'Keterangan (ID)', 'text', { help: 'mis. Alumni TI 2019, Direktur PT …' }), F('role_en', 'Keterangan (EN)'),
    F('quote_id', 'Kutipan (ID)', 'textarea', { required: true, rows: 4 }), F('quote_en', 'Kutipan (EN)', 'textarea', { rows: 4 }), F('photo', 'Foto', 'image'), F('video_url', 'Tautan video testimoni (YouTube)', 'url'),
    F('featured', 'Tampilkan di beranda', 'checkbox'), SORT, PUB],
};

// ---------------------------------------------------------------- PROMOSI & PMB
R.pmb_items = {
  group: 'Promosi & PMB', label: 'Info PMB & Beasiswa', singular: 'Item PMB', table: 'pmb_items', orderBy: 't.kind, t.sort, t.open_date NULLS LAST, t.id', search: ['t.title_id'],
  list: [C('title_id', 'Judul', 'trunc'), C('kind', 'Jenis', 'badge'), C('open_date', 'Buka', 'date'), C('close_date', 'Tutup', 'date'), C('published', 'Tampil', 'bool')],
  filters: [{ name: 'kind', label: 'Jenis', options: PMB_KINDS }],
  fields: [F('kind', 'Jenis', 'select', { required: true, default: 'gelombang', options: PMB_KINDS }), F('title_id', 'Judul (ID)', 'text', { required: true }), F('title_en', 'Judul (EN)'),
    F('body_id', 'Keterangan (ID)', 'html'), F('body_en', 'Keterangan (EN)', 'html'), F('open_date', 'Tanggal buka', 'date'), F('close_date', 'Tanggal tutup', 'date'),
    F('url', 'Tautan pendaftaran / info', 'url'), SORT, PUB],
  before: (v, { errors }) => { if (v.open_date && v.close_date && v.close_date < v.open_date) errors.push('Tanggal tutup tidak boleh sebelum tanggal buka.'); },
};

// ---------------------------------------------------------------- BRAND & PUBLIKASI
R.assets = {
  group: 'Brand & Publikasi', label: 'Brand, Template, Aset, Laporan & Infografis', singular: 'Aset', table: 'assets', orderBy: 't.kind, t.sort, t.year DESC NULLS LAST, t.id', search: ['t.title_id', 't.title_en'],
  list: [C('title_id', 'Judul', 'trunc'), C('kind', 'Jenis', 'badge'), C('year', 'Tahun'), C('downloads', 'Unduhan'), C('published', 'Tampil', 'bool')],
  filters: [{ name: 'kind', label: 'Jenis', options: ASSET_KINDS }],
  fields: [F('kind', 'Jenis', 'select', { required: true, default: 'template', options: ASSET_KINDS }), F('title_id', 'Judul (ID)', 'text', { required: true }), F('title_en', 'Judul (EN)'),
    F('description_id', 'Keterangan (ID)', 'textarea', { rows: 3, help: 'Untuk logo/warna/font: aturan pemakaian singkat.' }), F('description_en', 'Keterangan (EN)', 'textarea', { rows: 3 }),
    F('hex', 'Kode warna (untuk jenis Warna)', 'text', { help: 'mis. #0E6A58' }), F('year', 'Tahun (laporan/infografis)', 'number'),
    F('file', 'Berkas unduhan', 'file'), F('url', 'atau tautan unduhan (Drive/Canva/dll.)', 'url'), F('preview', 'Gambar pratinjau', 'image'), SORT, PUB],
  before: (v, { existing, errors }) => {
    if (v.hex && !/^#[0-9a-fA-F]{6}$/.test(v.hex)) errors.push('Kode warna harus berformat #RRGGBB.');
    if (v.kind === 'warna' && !v.hex) errors.push('Isi kode warna untuk jenis Warna.');
    const hasFile = v.file !== undefined ? !!v.file : !!(existing && existing.file);
    if (!['warna', 'font'].includes(v.kind) && !hasFile && !v.url) errors.push('Unggah berkas atau isi tautan unduhan.');
  },
};

// ---------------------------------------------------------------- LAYANAN & ASPIRASI (admin + petugas)
R.service_requests = {
  group: 'Layanan & Aspirasi', label: 'Permohonan Layanan Publik', singular: 'Permohonan', table: 'service_requests', noCreate: true, roles: SERVICE_ROLES,
  orderBy: `CASE t.status WHEN 'baru' THEN 0 WHEN 'diverifikasi' THEN 1 WHEN 'dijadwalkan' THEN 2 ELSE 3 END, t.created_at DESC`, search: ['t.code', 't.name', 't.subject', 't.email', 't.organization'],
  list: [C('code', 'Kode', 'code'), C('kind', 'Jenis', 'badge'), C('subject', 'Perihal', 'trunc'), C('name', 'Pemohon'), C('preferred_date', 'Tgl diminta', 'date'), C('status', 'Status', 'badge'), C('created_at', 'Masuk', 'datetime')],
  filters: [{ name: 'status', label: 'Status', options: REQ_STATUS }, { name: 'kind', label: 'Jenis', options: REQ_KINDS }],
  fields: [F('status', 'Status', 'select', { required: true, options: REQ_STATUS }), F('scheduled_at', 'Jadwal pelaksanaan', 'datetime', { help: 'Wajib bila status Dijadwalkan.' }),
    F('reply', 'Balasan Humas (tampil ke pemohon lewat kode permohonan)', 'textarea', { rows: 4 }), F('internal_note', 'Catatan internal (tidak tampil ke pemohon)', 'textarea', { rows: 3 })],
  before: (v, { req, errors }) => {
    now(v); v.handled_by = req.user.id;
    if (v.status === 'dijadwalkan' && !v.scheduled_at) errors.push('Isi jadwal pelaksanaan untuk status Dijadwalkan.');
    if (v.status === 'ditolak' && !(v.reply || '').trim()) errors.push('Isi balasan yang menjelaskan alasan penolakan.');
  },
  showReadonly: ['code', 'kind', 'name', 'email', 'phone', 'organization', 'subject', 'details', 'preferred_date', 'preferred_time', 'attendees', 'location'],
};
R.feedbacks = {
  group: 'Layanan & Aspirasi', label: 'Kritik & Saran', singular: 'Masukan', table: 'feedbacks', noCreate: true, roles: SERVICE_ROLES,
  orderBy: `CASE t.status WHEN 'baru' THEN 0 ELSE 1 END, t.created_at DESC`, search: ['t.message', 't.name', 't.email'],
  list: [C('kind', 'Jenis', 'badge'), C('message', 'Isi', 'trunc'), C('name', 'Pengirim'), C('rating', 'Nilai'), C('status', 'Status', 'badge'), C('created_at', 'Masuk', 'datetime')],
  filters: [{ name: 'status', label: 'Status', options: FB_STATUS }, { name: 'kind', label: 'Jenis', options: FB_KINDS }],
  fields: [F('status', 'Status', 'select', { required: true, options: FB_STATUS }), F('internal_note', 'Catatan internal', 'textarea', { rows: 3 })],
  showReadonly: ['kind', 'name', 'email', 'rating', 'message'],
};
R.complaints = {
  group: 'Layanan & Aspirasi', label: 'Pelaporan Keluhan', singular: 'Keluhan', table: 'complaints', noCreate: true, roles: SERVICE_ROLES,
  orderBy: `CASE t.status WHEN 'diterima' THEN 0 WHEN 'diproses' THEN 1 ELSE 2 END, t.created_at DESC`, search: ['t.code', 't.subject', 't.description'],
  list: [C('code', 'Kode', 'code'), C('category', 'Kategori', 'badge'), C('subject', 'Perihal', 'trunc'), C('status', 'Status', 'badge'), C('created_at', 'Masuk', 'datetime')],
  filters: [{ name: 'status', label: 'Status', options: C_STATUS }, { name: 'category', label: 'Kategori', options: C_CATS }],
  fields: [F('status', 'Status', 'select', { required: true, options: C_STATUS }), F('public_reply', 'Tanggapan untuk pelapor (tampil lewat kode laporan)', 'textarea', { rows: 4 }),
    F('handling_note', 'Catatan penanganan internal (tidak pernah tampil ke publik)', 'textarea', { rows: 3 })],
  before: (v) => now(v),
  showReadonly: ['code', 'category', 'subject', 'description', 'evidence_url', 'reporter_name', 'reporter_contact'],
};

// ---------------------------------------------------------------- SISTEM
R.users = {
  group: 'Sistem', label: 'Pengguna CMS (khusus Admin)', singular: 'Pengguna', table: 'users', roles: ['admin'], protectSelf: true, orderBy: 't.role, t.name', search: ['t.name', 't.email'],
  list: [C('name', 'Nama'), C('email', 'Email'), C('role', 'Peran', 'badge'), C('active', 'Aktif', 'bool'), C('last_login', 'Login terakhir', 'datetime')],
  filters: [{ name: 'role', label: 'Peran', options: [['admin', 'Admin'], ['editor', 'Editor'], ['petugas', 'Petugas layanan'], ['pimpinan', 'Pimpinan']] }],
  fields: [F('name', 'Nama', 'text', { required: true }), F('email', 'Email', 'email', { required: true }),
    F('role', 'Peran', 'select', { required: true, default: 'editor', options: [['admin', 'Admin Humas (semua akses)'], ['editor', 'Editor (kelola konten)'], ['petugas', 'Petugas layanan (permohonan, kritik & saran, keluhan)'], ['pimpinan', 'Pimpinan (dasbor, baca saja)']] }),
    F('phone', 'Telepon'), F('password', 'Kata sandi', 'password', { target: 'password_hash', required: true, help: 'Minimal 8 karakter. Saat mengubah, kosongkan bila tidak diganti.' }), F('active', 'Aktif', 'checkbox', { default: true })],
  before: async (v, { req, isCreate, existing, errors }) => {
    if (!isCreate && existing && String(existing.id) === String(req.user.id)) {
      if (v.role && v.role !== 'admin') errors.push('Anda tidak dapat menurunkan peran akun yang sedang dipakai.');
      if (v.active === false) errors.push('Anda tidak dapat menonaktifkan akun yang sedang dipakai.');
    }
  },
};

const GROUP_ORDER = ['Situs', 'Profil', 'Info & Agenda', 'Galeri & Testimoni', 'Promosi & PMB', 'Brand & Publikasi', 'Layanan & Aspirasi', 'Sistem'];
const allowed = (r, role) => (r.roles || ['admin', 'editor']).includes(role);
const menuFor = (role) => GROUP_ORDER.map((g) => ({ group: g, items: Object.entries(R).filter(([, r]) => r.group === g && allowed(r, role)).map(([key, r]) => ({ key, label: r.label })) })).filter((g) => g.items.length);

module.exports = { resources: R, menuFor };
