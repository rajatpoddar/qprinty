/**
 * Cafe Registration Routes
 */

const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { pb } = require('../config/pocketbase');

const router = express.Router();

/**
 * POST /api/cafe/register
 */
router.post('/register', async (req, res) => {
  try {
    const { cafeId, name, ownerName, phone, email, address } = req.body;

    if (cafeId) {
      try {
        const existing = await pb.collection('cafes').getFirstListItem(`cafeId="${cafeId}"`);
        console.log(`☕ Cafe re-registered: ${existing.name} (${cafeId})`);
        return res.json({ success: true, cafe: existing, isNew: false, message: 'Welcome back!' });
      } catch { /* not found, create new */ }
    }

    const newCafeId = cafeId || uuidv4();
    const cafe = await pb.collection('cafes').create({
      cafeId: newCafeId,
      name: name || 'My Cyber Cafe',
      ownerName: ownerName || '',
      phone: phone || '',
      email: email || '',
      address: address || '',
      totalPrints: 0,
      priceBW: 2.0,
      priceColor: 10.0,
      lastTokenDate: '',
      lastTokenNumber: 0,
      isActive: true,
    });

    console.log(`☕ New cafe registered: ${cafe.name} (${newCafeId})`);
    res.status(201).json({ success: true, cafe, isNew: true, message: 'Cafe registered successfully!' });
  } catch (error) {
    console.error('Cafe registration error:', error.message);
    res.status(500).json({ error: 'Failed to register cafe. Please try again.' });
  }
});

/**
 * GET /api/cafe/:cafeId
 */
router.get('/:cafeId', async (req, res) => {
  try {
    const cafe = await pb.collection('cafes').getFirstListItem(`cafeId="${req.params.cafeId}"`);
    res.json({ success: true, cafe });
  } catch {
    res.status(404).json({ error: 'Cafe not found' });
  }
});

/**
 * PUT /api/cafe/:cafeId
 */
router.put('/:cafeId', async (req, res) => {
  try {
    const allowed = ['name', 'ownerName', 'phone', 'email', 'address', 'priceBW', 'priceColor'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const record = await pb.collection('cafes').getFirstListItem(`cafeId="${req.params.cafeId}"`);
    const cafe = await pb.collection('cafes').update(record.id, updates);
    res.json({ success: true, cafe });
  } catch {
    res.status(404).json({ error: 'Cafe not found' });
  }
});

/**
 * GET /api/cafe/:cafeId/stats
 */
router.get('/:cafeId/stats', async (req, res) => {
  try {
    const cafe = await pb.collection('cafes').getFirstListItem(`cafeId="${req.params.cafeId}"`);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayIso = today.toISOString().replace('T', ' ');

    const [totalResult, todayResult, activeResult] = await Promise.all([
      pb.collection('jobs').getList(1, 1, { filter: `cafeId="${req.params.cafeId}"`, fields: 'id' }),
      pb.collection('jobs').getList(1, 1, { filter: `cafeId="${req.params.cafeId}" && created>="${todayIso}"`, fields: 'id' }),
      pb.collection('jobs').getList(1, 1, {
        filter: `cafeId="${req.params.cafeId}" && (status="queued" || status="accepted" || status="printing")`,
        fields: 'id',
      }),
    ]);

    res.json({
      success: true,
      stats: {
        totalPrints: cafe.totalPrints,
        totalJobs: totalResult.totalItems,
        todayJobs: todayResult.totalItems,
        activeJobs: activeResult.totalItems,
        lastTokenNumber: cafe.lastTokenNumber,
      },
    });
  } catch {
    res.status(404).json({ error: 'Cafe not found' });
  }
});

module.exports = router;
