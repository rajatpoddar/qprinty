/**
 * Super Admin Routes
 * Manages the ezPrint SaaS infrastructure.
 */

const express = require('express');
const router = express.Router();
const { adminAuth } = require('../middleware/adminAuth');
const Cafe = require('../models/Cafe');
const Job = require('../models/Job');

// Protect all admin routes
router.use(adminAuth);

/**
 * GET /api/admin/stats
 * Global KPI stats & 30-day print trends
 */
router.get('/stats', async (req, res) => {
  try {
    const totalCafes = await Cafe.countDocuments();
    const activeCafes = await Cafe.countDocuments({ isActive: true });
    
    // Total jobs in the entire system historically (estimated by summing top queries or count)
    const totalJobsProcessed = await Job.countDocuments();
    
    // Get 30-day trend
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    // Group by Day
    const trends = await Job.aggregate([
      { 
        $match: { 
          createdAt: { $gte: thirtyDaysAgo } 
        } 
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          jobs: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Format for Recharts
    const chartData = trends.map(t => ({
      date: t._id,
      jobs: t.jobs
    }));

    res.json({
      success: true,
      stats: {
        totalCafes,
        activeCafes,
        totalJobsProcessed,
      },
      trends: chartData
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    res.status(500).json({ error: 'Failed to fetch admin statistics' });
  }
});

/**
 * GET /api/admin/cafes
 * Fetch all cafes across the platform
 */
router.get('/cafes', async (req, res) => {
  try {
    // Return all cafes (newest first)
    const cafes = await Cafe.find().sort({ createdAt: -1 });
    res.json({ success: true, cafes });
  } catch (err) {
    console.error('Admin Cafe fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch cafes' });
  }
});

/**
 * PUT /api/admin/cafes/:cafeId/toggle
 * Toggle IsActive setting to suspend/reactivate a cafe
 */
router.put('/cafes/:cafeId/toggle', async (req, res) => {
  try {
    const { cafeId } = req.params;
    const cafe = await Cafe.findOne({ cafeId });
    if (!cafe) return res.status(404).json({ error: 'Cafe not found' });

    cafe.isActive = !cafe.isActive;
    await cafe.save();

    res.json({ success: true, cafe, message: `Cafe toggled to ${cafe.isActive ? 'Active' : 'Suspended'}` });
  } catch (err) {
    console.error('Admin Cafe Toggle error:', err);
    res.status(500).json({ error: 'Failed to toggle cafe access' });
  }
});

module.exports = router;
