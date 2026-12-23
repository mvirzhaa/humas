const express = require('express');
const bcrypt = require('bcryptjs');
const { one, query } = require('../db');
const util = require('../util');
const { HOME, requireLogin } = require('../middleware/auth');
const { h, str, formLimiter, loginLimiter } = require('./helpers');
const captcha = require('../captcha');
const rateLimit = require('express-rate-limit');

const captchaLimiter = rateLimit({ windowMs: 60 * 1000, limit: 40, standardHeaders: true, legacyHeaders: false, skip: () => process.env.NODE_ENV === 'test' });

const router = express.Router();
const DUMMY_HASH = bcrypt.hashSync('dummy-password-untuk-menyamakan-waktu', 10);

function startSession(req, user, next, done) {
  const returnTo = req.session.returnTo;
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.userId = user.id;
    if (returnTo) req.session.returnTo = returnTo;
    req.session.save((e2) => (e2 ? next(e2) : done()));
  });
}

// Gambar captcha: kode baru di setiap permintaan, tidak boleh disimpan di cache.
router.get('/captcha.svg', captchaLimiter, (req, res) => {
  const code = captcha.issue(req);
  res.set({ 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0', Pragma: 'no-cache', 'X-Content-Type-Options': 'nosniff' });
  if (process.env.NODE_ENV === 'test') res.set('X-Captcha-Test', code); // hanya untuk uji otomatis, tidak pernah aktif di produksi
  req.session.save(() => res.send(captcha.svg(code)));
});

const loginView = (res, o) => res.status(o.status || 200).render('auth/login', Object.assign({ title: res.locals.t('Masuk', 'Sign in'), lead: '', crumbs: [], next: '', email: '' }, o));

router.get('/masuk', (req, res) => {
  if (req.user) return res.redirect(util.u(HOME[req.user.role] || '/'));
  loginView(res, { next: util.safeNext(req.query.next, '') });
});

router.post('/masuk', loginLimiter, h(async (req, res, next) => {
  const email = str(req.body.email, 254).toLowerCase();
  const password = String(req.body.password || '').slice(0, 200);
  const nextUrl = util.safeNext(req.body.next, '');
  // Captcha diperiksa lebih dulu dan selalu dikonsumsi; jawaban salah tidak membocorkan info akun apa pun.
  if (!captcha.verify(req, req.body.captcha)) {
    return loginView(res, { status: 422, next: nextUrl, email, error: res.locals.t('Kode keamanan salah atau sudah kedaluwarsa. Silakan coba dengan gambar yang baru.', 'The security code is wrong or has expired. Please try again with the new image.') });
  }
  const u = await one('SELECT id, role, password_hash, active FROM users WHERE lower(email) = $1', [email]);
  const ok = await bcrypt.compare(password, u ? u.password_hash : DUMMY_HASH);
  if (!u || !ok || !u.active) {
    return loginView(res, { status: 401, next: nextUrl, email, error: res.locals.t('Email atau kata sandi salah.', 'Incorrect email or password.') });
  }
  await query('UPDATE users SET last_login = now() WHERE id = $1', [u.id]);
  const target = util.safeNext(req.body.next, '') || util.safeNext(req.session.returnTo, '') || util.u(HOME[u.role] || '/');
  startSession(req, u, next, () => { delete req.session.returnTo; res.redirect(target); });
}));

router.post('/keluar', (req, res) => {
  req.session.destroy(() => { res.clearCookie('humas.sid', { path: util.getBasePath() || '/' }); res.redirect(util.u('/')); });
});

// ---- akun (semua peran): ubah nama, telepon, kata sandi
router.get('/akun', requireLogin, (req, res) => {
  res.render('auth/account', { layout: 'layouts/dashboard', title: 'Akun Saya', errors: [], nav: 'admin' });
});

router.post('/akun', requireLogin, formLimiter, h(async (req, res) => {
  const b = req.body;
  const errors = [];
  const name = str(b.name, 120); const phone = str(b.phone, 30);
  if (name.length < 3) errors.push('Nama wajib diisi.');
  let hash = null;
  if (b.new_password) {
    const row = await one('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    if (!(await bcrypt.compare(String(b.current_password || ''), row.password_hash))) errors.push('Kata sandi saat ini salah.');
    if (String(b.new_password).length < 8) errors.push('Kata sandi baru minimal 8 karakter.');
    if (b.new_password !== b.new_password2) errors.push('Konfirmasi kata sandi baru tidak sama.');
    if (!errors.length) hash = await bcrypt.hash(String(b.new_password), 11);
  }
  if (errors.length) return res.status(422).render('auth/account', { layout: 'layouts/dashboard', title: 'Akun Saya', errors, nav: 'admin' });
  await query('UPDATE users SET name = $1, phone = $2' + (hash ? ', password_hash = $4' : '') + ' WHERE id = $3', hash ? [name, phone || null, req.user.id, hash] : [name, phone || null, req.user.id]);
  req.flash('success', 'Akun diperbarui.');
  res.redirect(util.u('/akun'));
}));

module.exports = router;
module.exports.startSession = startSession;
