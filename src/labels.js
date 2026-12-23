// Label dua bahasa untuk nilai enumerasi: lbl('evt','akademik') -> 'Akademik' / 'Academic'
const M = {
  evt: { akademik: ['Akademik', 'Academic'], kemahasiswaan: ['Kemahasiswaan', 'Student affairs'], seminar: ['Seminar & Kuliah Umum', 'Seminar & Public Lecture'], pmb: ['PMB', 'Admissions'], humas: ['Humas & Protokoler', 'PR & Protocol'], kunjungan: ['Kunjungan', 'Visit'], libur: ['Libur & Cuti Bersama', 'Holiday'], lainnya: ['Lainnya', 'Other'] },
  mode: { offline: ['Tatap muka', 'In person'], online: ['Daring', 'Online'], hybrid: ['Hybrid', 'Hybrid'] },
  news: { berita: ['Berita', 'News'], update: ['Update', 'Update'], press_release: ['Press Release', 'Press Release'], klarifikasi: ['Klarifikasi', 'Clarification'] },
  gal: { foto: ['Foto', 'Photo'], video: ['Video', 'Video'], reels: ['Reels', 'Reels'], podcast: ['Podcast & Talkshow', 'Podcast & Talk show'], promo: ['Video Promosi', 'Promotional video'] },
  testi: { alumni: ['Alumni', 'Alumni'], mahasiswa: ['Mahasiswa', 'Student'], orang_tua: ['Orang tua', 'Parent'], tokoh: ['Tokoh', 'Figure'], mitra: ['Mitra', 'Partner'] },
  pmb: { gelombang: ['Gelombang pendaftaran', 'Admission intake'], jalur: ['Jalur masuk', 'Admission pathway'], beasiswa: ['Beasiswa', 'Scholarship'], biaya: ['Biaya studi', 'Tuition'], info: ['Informasi', 'Information'] },
  asset: { logo: ['Logo', 'Logo'], warna: ['Warna', 'Colour'], font: ['Font', 'Font'], template: ['Template', 'Template'], aset: ['Aset promosi', 'Promotional asset'], laporan: ['Laporan', 'Report'], infografis: ['Infografis', 'Infographic'] },
  req: { audiensi: ['Audiensi', 'Audience'], peliputan: ['Peliputan', 'Media coverage'], campus_visit: ['Kunjungan kampus', 'Campus visit'], dokumentasi: ['Dokumentasi', 'Documentation'], izin_kegiatan: ['Izin kegiatan di kampus', 'Campus event permit'], izin_publikasi: ['Izin publikasi di medsos', 'Social media publication permit'] },
  rstatus: { baru: ['Baru', 'New'], diverifikasi: ['Diverifikasi', 'Verified'], dijadwalkan: ['Dijadwalkan', 'Scheduled'], selesai: ['Selesai', 'Completed'], ditolak: ['Ditolak', 'Declined'] },
  fb: { kritik: ['Kritik', 'Criticism'], saran: ['Saran', 'Suggestion'], apresiasi: ['Apresiasi', 'Appreciation'], pertanyaan: ['Pertanyaan', 'Question'] },
  fstatus: { baru: ['Baru', 'New'], dibaca: ['Dibaca', 'Read'], ditindaklanjuti: ['Ditindaklanjuti', 'Followed up'], arsip: ['Arsip', 'Archived'] },
  ccat: { layanan_humas: ['Layanan Humas', 'PR services'], informasi_keliru: ['Informasi keliru / hoaks', 'Incorrect information / hoax'], media_sosial: ['Media sosial UIKA', 'UIKA social media'], fasilitas: ['Fasilitas kampus', 'Campus facilities'], lainnya: ['Lainnya', 'Other'] },
  cstatus: { diterima: ['Diterima', 'Received'], diproses: ['Diproses', 'In progress'], selesai: ['Selesai', 'Resolved'], ditutup: ['Ditutup', 'Closed'] },
  role: { admin: ['Admin', 'Admin'], editor: ['Editor', 'Editor'], petugas: ['Petugas layanan', 'Service officer'], pimpinan: ['Pimpinan', 'Leadership'] },
};
function lbl(group, key, lang) {
  const g = M[group]; if (!g) return String(key);
  const v = g[key]; if (!v) return String(key === null || key === undefined ? '' : key);
  return lang === 'en' ? v[1] : v[0];
}
module.exports = { lbl, M };
