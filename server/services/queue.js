/**
 * Print Queue Manager (MongoDB-backed)
 * Replaces the in-memory Map() with Mongoose queries.
 * Maintains the same API surface for backward compatibility.
 * All functions are now async.
 */

const Job = require('../models/Job');
const Cafe = require('../models/Cafe');
const { deleteS3Object } = require('../config/s3');

const FILE_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes

/**
 * Create a new print job and persist it to MongoDB.
 * @param {string} cafeId - The cafe (tenant) ID (formerly deviceId)
 * @param {string} jobId - Unique job ID
 * @param {Array} files - Array of file info objects from multer-s3
 * @returns {Object} The created job document
 */
async function createJob(cafeId, jobId, files) {
  // Generate token number for this cafe
  let tokenNumber = '';
  try {
    const cafe = await Cafe.findOne({ cafeId });
    if (cafe) {
      tokenNumber = await cafe.getNextToken();
    }
  } catch (err) {
    console.error('Token generation error:', err.message);
  }

  const job = new Job({
    jobId,
    cafeId,
    tokenNumber,
    files: files.map((f) => ({
      originalName: f.originalname,
      storedName: f.key ? f.key.split('/').pop() : f.filename,
      s3Key: f.key || '', // S3 object key
      size: f.size,
      mimetype: f.mimetype,
    })),
    status: 'queued',
    copies: 1,
    expiresAt: new Date(Date.now() + FILE_EXPIRY_MS),
  });

  await job.save();
  return job.toObject();
}

/**
 * Get a job by job ID.
 */
async function getJob(jobId) {
  const job = await Job.findOne({ jobId }).lean();
  return job || null;
}

/**
 * Get all jobs for a cafe (device queue).
 */
async function getDeviceQueue(cafeId) {
  return Job.find({ cafeId })
    .sort({ createdAt: 1 })
    .lean();
}

/**
 * Get queue position for a job (1-indexed).
 */
async function getQueuePosition(jobId) {
  const job = await Job.findOne({ jobId }).lean();
  if (!job) return -1;

  const pendingJobs = await Job.find({
    cafeId: job.cafeId,
    status: { $in: ['queued', 'accepted'] },
  })
    .sort({ createdAt: 1 })
    .select('jobId')
    .lean();

  const idx = pendingJobs.findIndex((j) => j.jobId === jobId);
  return idx + 1; // 1-indexed
}

/**
 * Update job status.
 */
async function updateJobStatus(jobId, status) {
  const job = await Job.findOneAndUpdate(
    { jobId },
    { $set: { status, updatedAt: new Date() } },
    { new: true }
  ).lean();

  return job || null;
}

/**
 * Update job copies count.
 */
async function updateJobCopies(jobId, copies) {
  const job = await Job.findOneAndUpdate(
    { jobId },
    { $set: { copies } },
    { new: true }
  ).lean();

  return job || null;
}

/**
 * Update total pages and price for a job.
 */
async function updateJobPricing(jobId, totalPages, totalPrice) {
  const job = await Job.findOneAndUpdate(
    { jobId },
    { $set: { totalPages, totalPrice } },
    { new: true }
  ).lean();

  return job || null;
}

/**
 * Remove a job and clean up its S3 files.
 */
async function removeJob(jobId) {
  const job = await Job.findOne({ jobId });
  if (!job) return;

  // Delete files from S3
  for (const f of job.files) {
    if (f.s3Key) {
      await deleteS3Object(f.s3Key);
    }
  }

  // Remove from database
  await Job.deleteOne({ jobId });
}

/**
 * Get all expired jobs (past expiresAt or completed).
 */
async function getExpiredJobs() {
  const now = new Date();
  return Job.find({
    $or: [
      { expiresAt: { $lte: now } },
      { status: 'completed' },
    ],
  }).lean();
}

/**
 * Get the count of active cafes (cafes with queued/active jobs).
 */
async function getActiveDeviceCount() {
  const result = await Job.distinct('cafeId', {
    status: { $in: ['queued', 'accepted', 'printing'] },
  });
  return result.length;
}

module.exports = {
  createJob,
  getJob,
  getDeviceQueue,
  getQueuePosition,
  updateJobStatus,
  updateJobCopies,
  updateJobPricing,
  removeJob,
  getExpiredJobs,
  getActiveDeviceCount,
};
