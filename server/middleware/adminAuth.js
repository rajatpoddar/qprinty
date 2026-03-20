/**
 * Admin Authentication Middleware
 * Simple static token check for the Super Admin dashboard.
 */

exports.adminAuth = (req, res, next) => {
  // In production, use a strong ADMIN_SECRET env variable
  const adminSecret = process.env.ADMIN_SECRET || 'poddar-super-secret-2026';
  const token = req.headers['authorization'];
  
  if (token === `Bearer ${adminSecret}`) {
    return next();
  }
  
  return res.status(401).json({ error: 'Unauthorized Access' });
};
