// admin-only middleware: allows if JWT contains role 'admin' or userId is listed in ADMIN_IDS env
module.exports = function adminOnly(req, res, next) {
  try {
    const user = req.user || {};
    if (user.role === 'admin' || user.isAdmin) return next();
    const adminIds = (process.env.ADMIN_IDS || '').split(',').map(s => s.trim()).filter(Boolean);
    if (adminIds.length && adminIds.includes(user.userId)) return next();
    return res.status(403).json({ error: 'Admin privileges required' });
  } catch (err) {
    return res.status(403).json({ error: 'Admin privileges required' });
  }
};
