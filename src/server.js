require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const session = require('express-session');
const PgStore = require('connect-pg-simple')(session);
const expressLayouts = require('express-ejs-layouts');
const rateLimit = require('express-rate-limit');
const { pool } = require('./db');
const locals = require('./middleware/locals');
const csrf = require('./middleware/csrf');
const { loadUser, requireRole } = require('./middleware/auth');
const util = require('./util');

const isProd = process.env.NODE_ENV === 'production';
const basePath = util.getBasePath();
const app = express();

if (isProd && !process.env.SESSION_SECRET) { console.error('SESSION_SECRET wajib diisi di produksi'); process.exit(1); }
if (isProd && (process.env.SESSION_SECRET || '').length < 32) { console.error('SESSION_SECRET minimal 32 karakter'); process.exit(1); }

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layouts/public');

app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      'default-src': ["'self'"],
      'script-src': ["'self'"],
      'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
      'img-src': ["'self'", 'data:', 'https:'],
      'frame-src': ['https://www.youtube-nocookie.com', 'https://www.openstreetmap.org', 'https://open.spotify.com'],
      'object-src': ["'none'"],
      'form-action': ["'self'"],
      'upgrade-insecure-requests': isProd ? [] : null,
    },
  },
  crossOriginEmbedderPolicy: false,
  referrerPolicy: { policy: 'same-origin' },
}));

const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'public', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const sub = express.Router();
sub.use('/uploads', express.static(uploadDir, { maxAge: '7d', index: false, setHeaders: (res) => res.setHeader('Content-Disposition', 'inline') }));
sub.use(express.static(path.join(__dirname, '..', 'public'), { maxAge: isProd ? '1d' : 0, index: false }));

sub.use(express.urlencoded({ extended: false, limit: '200kb' }));
sub.use(express.json({ limit: '100kb' }));

sub.use(session({
  store: new PgStore({ pool, createTableIfMissing: true, tableName: 'session' }),
  name: 'humas.sid',
  secret: process.env.SESSION_SECRET || 'dev-secret-hanya-untuk-pengembangan',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: isProd, maxAge: 1000 * 60 * 60 * 8, path: basePath || '/' },
}));

sub.use(rateLimit({ windowMs: 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false, skip: () => process.env.NODE_ENV === 'test' }));
sub.use(locals);
sub.use(loadUser);
sub.use(csrf);

// ---- rute
sub.use('/', require('./routes/public'));
sub.use('/', require('./routes/auth'));
sub.use('/admin', requireRole('admin', 'editor', 'petugas', 'pimpinan'), require('./routes/admin'));

sub.use((req, res) => {
  res.status(404).render('error', { layout: 'layouts/public', code: 404, message: res.locals.t('Halaman tidak ditemukan.', 'Page not found.') });
});

if (basePath) {
  app.get(basePath, (req, res, next) => (req.originalUrl === basePath ? res.redirect(301, basePath + '/') : next()));
}
app.use(basePath || '/', sub);
if (basePath) {
  app.get('/', (req, res) => res.redirect(basePath + '/'));
  app.use(locals, loadUser, csrf, (req, res) => {
    res.status(404).render('error', { layout: 'layouts/public', code: 404, message: res.locals.t('Halaman tidak ditemukan.', 'Page not found.') });
  });
}

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[error]', req.method, req.originalUrl, err);
  if (res.headersSent) return;
  const code = err.status || (err.code === 'LIMIT_FILE_SIZE' ? 413 : 500);
  const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran berkas terlalu besar.'
    : (code < 500 || !isProd ? err.message : 'Terjadi kesalahan pada server.');
  if (!res.locals.t) return res.status(code).type('text/plain').send(msg);
  res.status(code).render('error', { layout: 'layouts/public', code, message: msg });
});

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(PORT, () => console.log(`Humas UIKA berjalan di http://localhost:${PORT}${basePath ? basePath + '/' : ''}`));
}
module.exports = app;
