const { one } = require('../db');
const util = require('../util');

const HOME = { admin: '/admin', editor: '/admin', pimpinan: '/admin', petugas: '/admin' };

async function loadUser(req, res, next) {
  res.locals.user = null;
  req.user = null;
  try {
    const id = req.session && req.session.userId;
    if (id) {
      const u = await one('SELECT id, name, email, role, phone, active FROM users WHERE id = $1', [id]);
      if (u && u.active) { req.user = u; res.locals.user = u; }
      else { delete req.session.userId; }
    }
    next();
  } catch (e) { next(e); }
}

function requireLogin(req, res, next) {
  if (req.user) return next();
  if (req.method === 'GET') req.session.returnTo = req.originalUrl;
  req.flash('warn', 'Silakan masuk terlebih dahulu.');
  return res.redirect(util.u('/masuk'));
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      if (req.method === 'GET') req.session.returnTo = req.originalUrl;
      req.flash('warn', 'Silakan masuk terlebih dahulu.');
      return res.redirect(util.u('/masuk'));
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).render('error', { layout: 'layouts/public', code: 403, message: 'Anda tidak memiliki akses ke halaman ini.' });
    }
    next();
  };
}

module.exports = { loadUser, requireLogin, requireRole, HOME };
