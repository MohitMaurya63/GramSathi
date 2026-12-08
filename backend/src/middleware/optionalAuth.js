const jwt = require('jsonwebtoken');

// Optional auth - attaches user data if token exists, but doesn't reject if missing
module.exports = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // No token - continue without user data (public access)
      req.userData = null;
      return next();
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret', {
      algorithms: ['HS256']
    });
    req.userData = { userId: decoded.userId, role: decoded.role };
    next();
  } catch (error) {
    // Invalid/expired token - still allow access, just without user data
    req.userData = null;
    next();
  }
};
