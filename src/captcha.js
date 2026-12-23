// CAPTCHA gambar buatan sendiri (tanpa layanan pihak ketiga, tanpa dependensi biner).
// - Kode 5 karakter (tanpa huruf/angka yang membingungkan: I, O, Q, 0, 1) disimpan di sesi server sebagai HMAC.
// - Gambar SVG hanya berisi garis (path) dari font vektor buatan + distorsi gelombang + garis & titik pengganggu,
//   sehingga kode TIDAK pernah muncul sebagai teks di sumber gambar.
// - Sekali pakai: setiap verifikasi (berhasil atau gagal) menghapus kode; kedaluwarsa 5 menit.
const crypto = require('crypto');

const CHARS = 'ABCDEFGHJKLMNPRSTUVWXYZ23456789';
const LENGTH = 5;
const TTL_MS = 5 * 60 * 1000;
const W = 220; const H = 72;

// Glyph pada kisi 4 x 6; tiap glyph = daftar polyline.
const G = {
  A: [[[0, 6], [2, 0], [4, 6]], [[0.9, 3.9], [3.1, 3.9]]],
  B: [[[0, 6], [0, 0], [3, 0], [4, 1], [4, 2], [3, 3], [0, 3]], [[3, 3], [4, 4], [4, 5], [3, 6], [0, 6]]],
  C: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5]]],
  D: [[[0, 0], [0, 6], [2.5, 6], [4, 4.5], [4, 1.5], [2.5, 0], [0, 0]]],
  E: [[[4, 0], [0, 0], [0, 6], [4, 6]], [[0, 3], [3, 3]]],
  F: [[[4, 0], [0, 0], [0, 6]], [[0, 3], [3, 3]]],
  G: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 3.2], [2.2, 3.2]]],
  H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]],
  J: [[[4, 0], [4, 5], [3, 6], [1, 6], [0, 5]]],
  K: [[[0, 0], [0, 6]], [[4, 0], [0, 3.3]], [[1.2, 2.5], [4, 6]]],
  L: [[[0, 0], [0, 6], [4, 6]]],
  M: [[[0, 6], [0, 0], [2, 3.5], [4, 0], [4, 6]]],
  N: [[[0, 6], [0, 0], [4, 6], [4, 0]]],
  P: [[[0, 6], [0, 0], [3, 0], [4, 1], [4, 2], [3, 3], [0, 3]]],
  R: [[[0, 6], [0, 0], [3, 0], [4, 1], [4, 2], [3, 3], [0, 3]], [[2, 3], [4, 6]]],
  S: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 2], [1, 3], [3, 3], [4, 4], [4, 5], [3, 6], [1, 6], [0, 5]]],
  T: [[[0, 0], [4, 0]], [[2, 0], [2, 6]]],
  U: [[[0, 0], [0, 5], [1, 6], [3, 6], [4, 5], [4, 0]]],
  V: [[[0, 0], [2, 6], [4, 0]]],
  W: [[[0, 0], [1, 6], [2, 2.5], [3, 6], [4, 0]]],
  X: [[[0, 0], [4, 6]], [[4, 0], [0, 6]]],
  Y: [[[0, 0], [2, 3], [4, 0]], [[2, 3], [2, 6]]],
  Z: [[[0, 0], [4, 0], [0, 6], [4, 6]]],
  2: [[[0, 1], [1, 0], [3, 0], [4, 1], [4, 2], [0, 6], [4, 6]]],
  3: [[[0, 1], [1, 0], [3, 0], [4, 1], [4, 2], [3, 3], [1.5, 3]], [[3, 3], [4, 4], [4, 5], [3, 6], [1, 6], [0, 5]]],
  4: [[[3, 6], [3, 0], [0, 4], [4, 4]]],
  5: [[[4, 0], [0, 0], [0, 2.8], [3, 2.8], [4, 3.8], [4, 5], [3, 6], [1, 6], [0, 5]]],
  6: [[[3.5, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3], [1, 3], [0, 4]]],
  7: [[[0, 0], [4, 0], [1.5, 6]]],
  8: [[[1, 0], [3, 0], [4, 1], [4, 2], [3, 3], [1, 3], [0, 2], [0, 1], [1, 0]], [[1, 3], [0, 4], [0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3]]],
  9: [[[4, 2], [3, 3], [1, 3], [0, 2], [0, 1], [1, 0], [3, 0], [4, 1], [4, 5], [3, 6], [0.5, 6]]],
};

const rnd = () => crypto.randomBytes(4).readUInt32BE(0) / 4294967296;
const between = (a, b) => a + rnd() * (b - a);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const n1 = (x) => Math.round(x * 10) / 10;

function newCode() {
  let s = '';
  for (let i = 0; i < LENGTH; i++) s += CHARS[crypto.randomInt(CHARS.length)];
  return s;
}
function key() { return process.env.SESSION_SECRET || 'dev-secret-hanya-untuk-pengembangan'; }
function mac(code) { return crypto.createHmac('sha256', key()).update('captcha:' + code).digest('hex'); }
const normalize = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);

/** Buat kode baru dan simpan (hash) di sesi. Mengembalikan kode (untuk digambar). */
function issue(req) {
  const code = newCode();
  req.session.captcha = { h: mac(code), exp: Date.now() + TTL_MS };
  return code;
}

/** Verifikasi jawaban. Kode selalu dihapus (sekali pakai), berhasil atau tidak. */
function verify(req, input) {
  const c = req.session && req.session.captcha;
  if (req.session) delete req.session.captcha;
  if (!c || Date.now() > c.exp) return false;
  const given = normalize(input);
  if (given.length !== LENGTH) return false;
  const a = Buffer.from(mac(given)); const b = Buffer.from(c.h);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const COLORS = ['#0b4f42', '#1c3f8c', '#7a2e0e', '#4a2377', '#0f5c6e', '#8a1c3b'];
const NOISE = ['#c97a1a', '#5c8f84', '#7b8dbf', '#b05a7a', '#8c8f3a'];

/** Gambar SVG untuk kode tertentu (hanya path, tanpa elemen teks). */
function svg(code) {
  const out = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Kode keamanan">`);
  out.push(`<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f7f5"/><stop offset="1" stop-color="#fff4e0"/></linearGradient></defs>`);
  out.push(`<rect width="${W}" height="${H}" rx="8" fill="url(#g)"/>`);
  // pita tipis latar
  for (let i = 0; i < 6; i++) {
    const y = between(4, H - 4);
    out.push(`<path d="M0 ${n1(y)} Q ${n1(W / 2)} ${n1(y + between(-14, 14))} ${W} ${n1(y + between(-10, 10))}" stroke="${pick(NOISE)}" stroke-opacity=".28" stroke-width="${n1(between(5, 9))}" fill="none"/>`);
  }
  // gelombang global (dipakai semua huruf agar distorsi menyatu)
  const wA = between(2.2, 3.6); const wF = between(0.05, 0.09); const wP = between(0, 6.28);
  const vA = between(1.2, 2.2); const vF = between(0.07, 0.12); const vP = between(0, 6.28);
  const cell = (W - 24) / code.length;
  [...code].forEach((ch, idx) => {
    const strokes = G[ch];
    const s = between(6.4, 7.6);
    const rot = between(-0.32, 0.32);
    const skew = between(-0.25, 0.25);
    const cx = 12 + cell * idx + cell / 2;
    const cy = H / 2 + between(-5, 5);
    const color = pick(COLORS);
    const sw = n1(between(2.5, 3.2));
    const d = [];
    strokes.forEach((poly) => {
      let first = true;
      for (let i = 0; i < poly.length - 1; i++) {
        const [x0, y0] = poly[i]; const [x1, y1] = poly[i + 1];
        const steps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.55));
        for (let k = (first ? 0 : 1); k <= steps; k++) {
          const t = k / steps;
          let gx = x0 + (x1 - x0) * t - 2; let gy = y0 + (y1 - y0) * t - 3;
          gx += between(-0.07, 0.07); gy += between(-0.07, 0.07);
          gx += skew * gy;
          let px = gx * s; let py = gy * s;
          const c = Math.cos(rot); const sn = Math.sin(rot);
          const rx = px * c - py * sn; const ry = px * sn + py * c;
          px = cx + rx; py = cy + ry;
          px += vA * Math.sin(py * vF + vP);
          py += wA * Math.sin(px * wF + wP);
          d.push(`${first && k === 0 ? 'M' : 'L'}${n1(px)} ${n1(py)}`);
        }
        first = false;
      }
    });
    out.push(`<path d="${d.join('')}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`);
  });
  // garis pengganggu yang memotong huruf
  for (let i = 0; i < 4; i++) {
    const y0 = between(8, H - 8); const y1 = between(8, H - 8);
    out.push(`<path d="M${n1(between(0, 20))} ${n1(y0)} C ${n1(W * 0.3)} ${n1(between(0, H))}, ${n1(W * 0.65)} ${n1(between(0, H))}, ${n1(W - between(0, 20))} ${n1(y1)}" stroke="${pick(COLORS)}" stroke-opacity=".55" stroke-width="${n1(between(1.2, 1.9))}" fill="none"/>`);
  }
  for (let i = 0; i < 46; i++) out.push(`<circle cx="${n1(between(2, W - 2))}" cy="${n1(between(2, H - 2))}" r="${n1(between(0.6, 1.5))}" fill="${pick(COLORS)}" fill-opacity=".5"/>`);
  out.push('</svg>');
  return out.join('');
}

module.exports = { issue, verify, svg, normalize, LENGTH, TTL_MS };
