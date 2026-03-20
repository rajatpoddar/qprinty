/**
 * Cafe Suspension Check Middleware
 * Validates if the given cafeId (or deviceId) is active.
 * Blots incoming uploads or socket events if the cafe owner has been suspended.
 */
const Cafe = require('../models/Cafe');

exports.checkSuspended = async (req, res, next) => {
  try {
    const cafeId = req.params.deviceId || req.params.cafeId;
    
    if (!cafeId) return next();

    const cafe = await Cafe.findOne({ cafeId: String(cafeId) });
    
    if (cafe && !cafe.isActive) {
      return res.status(403).json({
        error: 'Terminal Suspended. Print access has been blocked by the Administrator.',
      });
    }

    next();
  } catch (err) {
    console.error('Check Suspended Error:', err.message);
    next();
  }
};
