/**
 * Cafe Suspension Check Middleware
 */
const { pb } = require('../config/pocketbase');

exports.checkSuspended = async (req, res, next) => {
  try {
    const cafeId = req.params.deviceId || req.params.cafeId;
    if (!cafeId) return next();

    const cafe = await pb.collection('cafes').getFirstListItem(`cafeId="${cafeId}"`).catch(() => null);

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
