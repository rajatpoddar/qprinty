/**
 * Cafe Registration Routes
 * Handles cafe onboarding and profile management.
 */

const express = require('express');
const { v4: uuidv4 } = require('uuid');
const Cafe = require('../models/Cafe');

const router = express.Router();

/**
 * POST /api/cafe/register
 * Register a new cafe or return existing one.
 * Called on first launch of the Desktop app.
 *
 * Body: { cafeId?, name, ownerName, phone, email, address }
 * - If cafeId is provided, tries to find existing cafe (re-registration)
 * - If no cafeId, creates a new cafe with a generated ID
 */
router.post('/register', async (req, res) => {
  try {
    const { cafeId, name, ownerName, phone, email, address } = req.body;

    // If cafeId is provided, attempt to find existing cafe
    if (cafeId) {
      const existing = await Cafe.findOne({ cafeId });
      if (existing) {
        console.log(`☕ Cafe re-registered: ${existing.name} (${cafeId})`);
        return res.json({
          success: true,
          cafe: existing,
          isNew: false,
          message: 'Welcome back!',
        });
      }
    }

    // Create new cafe
    const newCafeId = cafeId || uuidv4();
    const cafe = new Cafe({
      cafeId: newCafeId,
      name: name || 'My Cyber Cafe',
      ownerName: ownerName || '',
      phone: phone || '',
      email: email || '',
      address: address || '',
    });

    await cafe.save();

    console.log(`☕ New cafe registered: ${cafe.name} (${newCafeId})`);

    res.status(201).json({
      success: true,
      cafe,
      isNew: true,
      message: 'Cafe registered successfully!',
    });
  } catch (error) {
    console.error('Cafe registration error:', error.message);

    if (error.code === 11000) {
      // Duplicate key error
      return res.status(409).json({
        error: 'A cafe with this ID already exists.',
      });
    }

    res.status(500).json({
      error: 'Failed to register cafe. Please try again.',
    });
  }
});

/**
 * GET /api/cafe/:cafeId
 * Get cafe details.
 */
router.get('/:cafeId', async (req, res) => {
  try {
    const cafe = await Cafe.findOne({ cafeId: req.params.cafeId });
    if (!cafe) {
      return res.status(404).json({ error: 'Cafe not found' });
    }
    res.json({ success: true, cafe });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch cafe details' });
  }
});

/**
 * PUT /api/cafe/:cafeId
 * Update cafe settings (name, pricing, etc.).
 */
router.put('/:cafeId', async (req, res) => {
  try {
    const allowedUpdates = ['name', 'ownerName', 'phone', 'email', 'address', 'priceBW', 'priceColor'];
    const updates = {};

    for (const key of allowedUpdates) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    const cafe = await Cafe.findOneAndUpdate(
      { cafeId: req.params.cafeId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!cafe) {
      return res.status(404).json({ error: 'Cafe not found' });
    }

    res.json({ success: true, cafe });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update cafe' });
  }
});

/**
 * GET /api/cafe/:cafeId/stats
 * Get cafe statistics.
 */
router.get('/:cafeId/stats', async (req, res) => {
  try {
    const cafe = await Cafe.findOne({ cafeId: req.params.cafeId });
    if (!cafe) {
      return res.status(404).json({ error: 'Cafe not found' });
    }

    const Job = require('../models/Job');
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [totalJobs, todayJobs, activeJobs] = await Promise.all([
      Job.countDocuments({ cafeId: req.params.cafeId }),
      Job.countDocuments({ cafeId: req.params.cafeId, createdAt: { $gte: today } }),
      Job.countDocuments({
        cafeId: req.params.cafeId,
        status: { $in: ['queued', 'accepted', 'printing'] },
      }),
    ]);

    res.json({
      success: true,
      stats: {
        totalPrints: cafe.totalPrints,
        totalJobs,
        todayJobs,
        activeJobs,
        lastTokenNumber: cafe.lastTokenNumber,
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

module.exports = router;
