/**
 * Cafe Model
 * Represents a cyber cafe / print shop tenant.
 * Each cafe has a unique cafeId (formerly deviceId) and owner details.
 */

const mongoose = require('mongoose');

const cafeSchema = new mongoose.Schema(
  {
    cafeId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      default: 'My Cyber Cafe',
    },
    ownerName: {
      type: String,
      trim: true,
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    totalPrints: {
      type: Number,
      default: 0,
      min: 0,
    },
    // Pricing settings (used by the pricing calculator in Task 4)
    priceBW: {
      type: Number,
      default: 2.0, // ₹2 per page B/W
    },
    priceColor: {
      type: Number,
      default: 10.0, // ₹10 per page Color
    },
    // Daily token counter (resets each day)
    lastTokenDate: {
      type: String, // YYYY-MM-DD format
      default: '',
    },
    lastTokenNumber: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true, // createdAt, updatedAt
  }
);

/**
 * Generate the next daily-resetting token number for this cafe.
 * Returns a 3-digit string like '001', '002', etc.
 */
cafeSchema.methods.getNextToken = async function () {
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

  if (this.lastTokenDate !== today) {
    // New day — reset counter
    this.lastTokenDate = today;
    this.lastTokenNumber = 1;
  } else {
    this.lastTokenNumber += 1;
  }

  await this.save();
  return String(this.lastTokenNumber).padStart(3, '0');
};

/**
 * Increment total prints counter.
 */
cafeSchema.methods.incrementPrints = async function (count = 1) {
  this.totalPrints += count;
  await this.save();
  return this.totalPrints;
};

const Cafe = mongoose.model('Cafe', cafeSchema);

module.exports = Cafe;
