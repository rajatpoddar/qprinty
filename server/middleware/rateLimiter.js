/**
 * Rate Limiter Middleware
 * Prevents abuse by limiting upload requests per IP.
 */

const rateLimit = require('express-rate-limit');

const uploadRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute window
  max: 10, // 10 uploads per minute per IP
  message: {
    error: 'Too many upload requests. Please try again in a minute.',
    retryAfter: 60,
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const generalRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { error: 'Too many requests.' },
});

module.exports = { uploadRateLimiter, generalRateLimiter };
