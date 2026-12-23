# Website Humas UIKA Bogor

Website Hubungan Masyarakat Universitas Ibn Khaldun Bogor — **Node.js (Express + EJS) + PostgreSQL**, dua bahasa (ID/EN), tampilan sama dengan website unit UIKA lainnya (INCO/UPB/UCC/KPMAI), dilengkapi **CMS admin**, **kalender agenda**, dan **captcha pada login**.

## Struktur situs (sesuai dokumen sitemap)
Beranda (Hero Video, Akses Cepat, Feed Terbaru) · Tentang Kami · Info Terbaru (Berita & Update, Agenda Kampus, Press Release & Klarifikasi) · Galeri Kampus · Testimoni · Promosi & PMB · Layanan Publik (6 formulir) · Brand & Publikasi · Aspirasi & Bantuan · Footer Links.
Semua 27 halaman sitemap berada di `src/sitemap.js` dan isinya dapat diedit dari CMS.

## Pemasangan
```bash
npm install
cp .env.example .env          # isi DATABASE_URL, SESSION_SECRET, ADMIN_EMAIL
createdb humas                # atau buat role & database sesuai DATABASE_URL
npm run setup                 # migrasi + data awal (halaman, pengaturan, akun admin)
npm run setup:demo            # (opsional) tambah data contoh & akun demo
npm start                     # http://localhost:3000
npm run smoke                 # uji otomatis (membutuhkan data demo)
```
Kata sandi admin awal dicetak di konsol bila `ADMIN_PASSWORD` kosong. Di belakang nginx/HTTPS gunakan `NODE_ENV=production` (trust proxy sudah aktif), dan untuk subpath (mis. `https://s.uika-bogor.ac.id/humas-uika`) atur `BASE_PATH=/humas-uika` serta `BASE_URL=https://s.uika-bogor.ac.id/humas-uika`.

## Login & captcha
Satu pintu masuk: `/masuk` untuk **semua peran** (admin, editor, petugas, pimpinan). Setiap login wajib captcha:
- Dibuat sendiri oleh server (`src/captcha.js`), **tanpa layanan pihak ketiga**; gambar SVG berupa jalur (bukan teks) dengan distorsi dan gangguan.
- Jawaban hanya tersimpan di sesi sebagai HMAC, **sekali pakai** (dihapus pada setiap percobaan, benar atau salah) dan **kedaluwarsa 5 menit**; tidak peka huruf besar/kecil.
- Captcha diperiksa **sebelum** email/kata sandi, sehingga tidak bisa dipakai untuk menebak akun. Tombol segarkan tersedia; dibatasi 40 permintaan gambar/menit per IP.
- Batasan: belum ada alternatif audio.

## Peran
| Peran | Hak akses |
|---|---|
| admin | semua menu, pengguna, jejak audit |
| editor | konten: halaman, berita, agenda, galeri, testimoni, PMB, aset, tautan, staf, pengaturan |
| petugas | permohonan layanan, kritik & saran, keluhan (menanggapi) |
| pimpinan | dasbor dan laporan (hanya baca) |

## CMS (menu Kelola)
Pengaturan situs (alamat, kontak, video hero, tautan SPMB/Linktree, peta) · Halaman (27 halaman sitemap) · Tautan Akses Cepat & Footer · Tim & Struktur · Berita/Press Release/Klarifikasi · Agenda Kampus · Galeri (foto/video/reels/podcast/promo) · Testimoni · PMB & Beasiswa · Aset Brand · Permohonan Layanan · Kritik & Saran · Keluhan · Pengguna.

## Yang perlu diisi/diganti sebelum live
- Semua data contoh (berawalan "CONTOH:") — hapus lewat CMS.
- Pengaturan: `spmb_url`, `linktree_pmb`, `hero_video_url` (YouTube atau `/uploads/…mp4`), `whatsapp`, `map_embed` (hanya embed OpenStreetMap), tautan footer (Sosial Media, YouTube UIKA TV, Portal UIKA Pusat) di menu Tautan.
- Akun demo `editor/petugas/pimpinan@contoh.test` (kata sandi `Demo#2026humas`) hanya untuk percobaan — hapus di produksi.

## Keamanan
CSRF di setiap formulir, CSP ketat (tanpa skrip inline), sanitasi HTML dari editor, rate limit (login, formulir publik, pelacakan), honeypot pada formulir publik, bcrypt, sesi di PostgreSQL, jejak audit. Pelacakan permohonan memakai kode + email; catatan internal tidak pernah tampil ke publik; laporan keluhan dapat anonim.
