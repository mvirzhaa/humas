-- =====================================================================
-- Skema database Humas UIKA Bogor - PostgreSQL
-- Idempoten: aman dijalankan berulang kali (npm run migrate)
-- =====================================================================

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL,
  phone TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('admin','editor','petugas','pimpinan'));
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx ON users (lower(email));

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value_id TEXT,
  value_en TEXT
);

-- Halaman teks (sitemap): slug = path tanpa "/" depan
CREATE TABLE IF NOT EXISTS pages (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  section TEXT,
  title_id TEXT NOT NULL,
  title_en TEXT,
  summary_id TEXT,
  summary_en TEXT,
  body_id TEXT,
  body_en TEXT,
  image TEXT,
  sort INT NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tautan cepat beranda dan tautan footer
CREATE TABLE IF NOT EXISTS quick_links (
  id SERIAL PRIMARY KEY,
  grp TEXT NOT NULL DEFAULT 'akses_cepat' CHECK (grp IN ('akses_cepat','footer')),
  title_id TEXT NOT NULL,
  title_en TEXT,
  desc_id TEXT,
  desc_en TEXT,
  url TEXT NOT NULL,
  icon TEXT,
  sort INT NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true
);

-- Tim & struktur Humas
CREATE TABLE IF NOT EXISTS staff (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'tim' CHECK (kind IN ('pimpinan','tim')),
  position_id TEXT,
  position_en TEXT,
  email TEXT,
  photo TEXT,
  bio_id TEXT,
  bio_en TEXT,
  sort INT NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true
);

-- Agenda kampus
CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('akademik','kemahasiswaan','seminar','pmb','humas','kunjungan','libur','lainnya')),
  title_id TEXT NOT NULL,
  title_en TEXT,
  description_id TEXT,
  description_en TEXT,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ,
  all_day BOOLEAN NOT NULL DEFAULT false,
  location TEXT,
  mode TEXT NOT NULL DEFAULT 'offline' CHECK (mode IN ('offline','online','hybrid')),
  online_url TEXT,
  organizer TEXT,
  image TEXT,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS events_start_idx ON events (start_at);

-- Berita, press release, klarifikasi
CREATE TABLE IF NOT EXISTS news (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL DEFAULT 'berita' CHECK (kind IN ('berita','update','press_release','klarifikasi')),
  title_id TEXT NOT NULL,
  title_en TEXT,
  summary_id TEXT,
  summary_en TEXT,
  body_id TEXT,
  body_en TEXT,
  image TEXT,
  source TEXT,
  pinned BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published BOOLEAN NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS news_pub_idx ON news (kind, published_at DESC);

-- Galeri: foto, video, reels, podcast/talkshow, video promosi
CREATE TABLE IF NOT EXISTS gallery_items (
  id SERIAL PRIMARY KEY,
  kind TEXT NOT NULL DEFAULT 'foto' CHECK (kind IN ('foto','video','reels','podcast','promo')),
  album TEXT,
  title_id TEXT NOT NULL,
  title_en TEXT,
  description_id TEXT,
  description_en TEXT,
  image TEXT,
  video_url TEXT,
  event_id INT REFERENCES events(id) ON DELETE SET NULL,
  taken_on DATE,
  sort INT NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true
);

-- Testimoni
CREATE TABLE IF NOT EXISTS testimonials (
  id SERIAL PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('alumni','mahasiswa','orang_tua','tokoh','mitra')),
  name TEXT NOT NULL,
  role_id TEXT,
  role_en TEXT,
  quote_id TEXT NOT NULL,
  quote_en TEXT,
  photo TEXT,
  video_url TEXT,
  featured BOOLEAN NOT NULL DEFAULT false,
  sort INT NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true
);

-- Info PMB & beasiswa
CREATE TABLE IF NOT EXISTS pmb_items (
  id SERIAL PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('gelombang','jalur','beasiswa','biaya','info')),
  title_id TEXT NOT NULL,
  title_en TEXT,
  body_id TEXT,
  body_en TEXT,
  open_date DATE,
  close_date DATE,
  url TEXT,
  sort INT NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true
);

-- Brand guideline, template, aset promosi, laporan & infografis
CREATE TABLE IF NOT EXISTS assets (
  id SERIAL PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('logo','warna','font','template','aset','laporan','infografis')),
  title_id TEXT NOT NULL,
  title_en TEXT,
  description_id TEXT,
  description_en TEXT,
  hex TEXT,
  year INT,
  file TEXT,
  url TEXT,
  preview TEXT,
  downloads INT NOT NULL DEFAULT 0,
  sort INT NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true
);

-- Layanan publik: audiensi, peliputan, campus visit, dokumentasi, izin kegiatan, izin publikasi medsos
CREATE TABLE IF NOT EXISTS service_requests (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('audiensi','peliputan','campus_visit','dokumentasi','izin_kegiatan','izin_publikasi')),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  organization TEXT,
  subject TEXT NOT NULL,
  details TEXT NOT NULL,
  preferred_date DATE,
  preferred_time TEXT,
  attendees INT,
  location TEXT,
  status TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru','diverifikasi','dijadwalkan','selesai','ditolak')),
  reply TEXT,
  internal_note TEXT,
  scheduled_at TIMESTAMPTZ,
  handled_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Kritik & saran
CREATE TABLE IF NOT EXISTS feedbacks (
  id SERIAL PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('kritik','saran','apresiasi','pertanyaan')),
  name TEXT,
  email TEXT,
  message TEXT NOT NULL,
  rating INT CHECK (rating IS NULL OR rating BETWEEN 1 AND 5),
  status TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru','dibaca','ditindaklanjuti','arsip')),
  internal_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Pelaporan keluhan: boleh anonim, dilacak lewat kode
CREATE TABLE IF NOT EXISTS complaints (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL CHECK (category IN ('layanan_humas','informasi_keliru','media_sosial','fasilitas','lainnya')),
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  evidence_url TEXT,
  reporter_name TEXT,
  reporter_contact TEXT,
  status TEXT NOT NULL DEFAULT 'diterima' CHECK (status IN ('diterima','diproses','selesai','ditutup')),
  handling_note TEXT,                      -- catatan internal, tidak tampil ke pelapor
  public_reply TEXT,                       -- tampil ke pelapor lewat kode
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_log (
  id BIGSERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity TEXT,
  entity_id TEXT,
  detail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
