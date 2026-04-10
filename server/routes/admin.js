/**
 * Super Admin Routes
 */

const express = require('express');
const router = express.Router();
const { adminAuth } = require('../middleware/adminAuth');
const { pb } = require('../config/pocketbase');

router.use(adminAuth);

/**
 * GET /api/admin/stats
 */
router.get('/stats', async (req, res) => {
  try {
    const allCafes = await pb.collection('cafes').getFullList({ fields: 'id,isActive' });
    const totalCafes = allCafes.length;
    const activeCafes = allCafes.filter((c) => c.isActive).length;
    const totalJobsProcessed = await pb.collection('jobs').getList(1, 1, { fields: 'id' })
      .then((r) => r.totalItems);

    // 30-day trend — group by day
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const isoDate = thirtyDaysAgo.toISOString().replace('T', ' ');

    const jobs = await pb.collection('jobs').getFullList({
      filter: `created>="${isoDate}"`,
      fields: 'created',
    });

    // Group by date
    const grouped = {};
    for (const job of jobs) {
      const date = job.created.split(' ')[0];
      grouped[date] = (grouped[date] || 0) + 1;
    }
    const trends = Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date, jobs: count }));

    res.json({ success: true, stats: { totalCafes, activeCafes, totalJobsProcessed }, trends });
  } catch (err) {
    console.error('Admin stats error:', err);
    res.status(500).json({ error: 'Failed to fetch admin statistics' });
  }
});

/**
 * GET /api/admin/cafes
 */
router.get('/cafes', async (req, res) => {
  try {
    const cafes = await pb.collection('cafes').getFullList({ sort: '-created' });
    res.json({ success: true, cafes });
  } catch (err) {
    console.error('Admin Cafe fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch cafes' });
  }
});

/**
 * PUT /api/admin/cafes/:cafeId/toggle
 */
router.put('/cafes/:cafeId/toggle', async (req, res) => {
  try {
    const { cafeId } = req.params;
    const record = await pb.collection('cafes').getFirstListItem(`cafeId="${cafeId}"`);
    const updated = await pb.collection('cafes').update(record.id, { isActive: !record.isActive });
    res.json({
      success: true,
      cafe: updated,
      message: `Cafe toggled to ${updated.isActive ? 'Active' : 'Suspended'}`,
    });
  } catch (err) {
    console.error('Admin Cafe Toggle error:', err);
    res.status(500).json({ error: 'Failed to toggle cafe access' });
  }
});

module.exports = router;
