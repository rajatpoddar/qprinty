/**
 * Job Model
 * Represents a single print job linked to a cafe (tenant).
 * Files are stored in S3/R2 with references kept in the files array.
 */

const mongoose = require('mongoose');

const fileSubSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    storedName: { type: String, required: true },
    s3Key: { type: String, required: true }, // S3 object key for cloud storage
    size: { type: Number, required: true },
    mimetype: { type: String, required: true },
  },
  { _id: false }
);

const jobSchema = new mongoose.Schema(
  {
    jobId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    cafeId: {
      type: String,
      required: true,
      index: true,
    },
    tokenNumber: {
      type: String,
      default: '', // e.g., '001', '042'
    },
    files: [fileSubSchema],
    status: {
      type: String,
      enum: ['queued', 'accepted', 'printing', 'completed', 'rejected', 'expired'],
      default: 'queued',
      index: true,
    },
    totalPages: {
      type: Number,
      default: 0,
    },
    totalPrice: {
      type: Number,
      default: 0,
    },
    copies: {
      type: Number,
      default: 1,
      min: 1,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true, // createdAt, updatedAt
  }
);

// TTL index: MongoDB will auto-delete documents after expiresAt
// This is a safety net; S3 lifecycle handles file deletion
jobSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Compound index for cafe queue queries
jobSchema.index({ cafeId: 1, status: 1, createdAt: 1 });

const Job = mongoose.model('Job', jobSchema);

module.exports = Job;
