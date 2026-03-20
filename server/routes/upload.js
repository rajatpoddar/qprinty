/**
 * Upload Routes
 * Handles file upload to S3/R2, job creation, and queue status.
 * Files are streamed directly to S3 via multer-s3.
 */

const express = require('express');
const multer = require('multer');
const multerS3 = require('multer-s3');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { uploadRateLimiter } = require('../middleware/rateLimiter');
const { validateFiles, MAX_FILE_SIZE } = require('../middleware/fileValidator');
const { checkSuspended } = require('../middleware/checkSuspended');
const { createJob, getJob, getQueuePosition, getDeviceQueue } = require('../services/queue');
const { notifyDesktop, isDeviceOnline } = require('../services/socket');
const { s3Client, BUCKET_NAME, getPresignedDownloadUrl, deleteS3Object } = require('../config/s3');

const router = express.Router();

// ────── Multer S3 Storage Configuration ──────
const storage = multerS3({
  s3: s3Client,
  bucket: BUCKET_NAME,
  contentType: multerS3.AUTO_CONTENT_TYPE,
  metadata: (req, file, cb) => {
    cb(null, {
      originalName: file.originalname,
      uploadedBy: req.params.deviceId || 'unknown',
    });
  },
  key: (req, file, cb) => {
    const deviceId = req.params.deviceId || 'unknown';
    const uniqueName = `${Date.now()}-${uuidv4().slice(0, 8)}-${file.originalname}`;
    const key = `uploads/${deviceId}/${uniqueName}`;
    cb(null, key);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE, files: 10 },
});

/**
 * POST /api/upload/:deviceId
 * Upload files to S3 and create a print job for the device's queue.
 * Note: "deviceId" here acts as "cafeId" for backward compatibility with
 * the existing QR code flow. The Cafe model uses cafeId = deviceId.
 */
router.post(
  '/upload/:deviceId',
  checkSuspended,
  uploadRateLimiter,
  upload.array('files', 10),
  validateFiles,
  async (req, res) => {
    const { deviceId } = req.params;

    // Check if device is online
    if (!isDeviceOnline(deviceId)) {
      // Clean up uploaded S3 files
      if (req.files) {
        for (const f of req.files) {
          if (f.key) {
            await deleteS3Object(f.key).catch(() => {});
          }
        }
      }
      return res.status(404).json({
        error: 'Printer device is not online. Please try again later.',
      });
    }

    try {
      // Create job (deviceId == cafeId for now)
      const jobId = uuidv4();
      const job = await createJob(deviceId, jobId, req.files);
      const position = await getQueuePosition(jobId);

      // Notify desktop app
      const notified = notifyDesktop(deviceId, 'job:new', {
        jobId: job.jobId,
        tokenNumber: job.tokenNumber || '',
        files: job.files.map((f) => ({
          name: f.originalName,
          size: f.size,
          mimetype: f.mimetype,
          storedName: f.storedName,
          s3Key: f.s3Key,
        })),
        createdAt: job.createdAt,
      });

      console.log(
        `📄 New print job: ${jobId} [Token: #${job.tokenNumber}] for cafe: ${deviceId} (${req.files.length} file(s))`
      );

      res.status(201).json({
        success: true,
        jobId,
        tokenNumber: job.tokenNumber || '',
        deviceId,
        fileCount: req.files.length,
        queuePosition: position,
        status: 'queued',
        message: 'Files uploaded successfully! Track your print status.',
      });
    } catch (error) {
      console.error('Job creation error:', error.message);
      res.status(500).json({
        error: 'Failed to create print job. Please try again.',
      });
    }
  }
);

/**
 * GET /api/job/:jobId
 * Get the status of a print job.
 */
router.get('/job/:jobId', async (req, res) => {
  try {
    const job = await getJob(req.params.jobId);
    if (!job) {
      return res.status(404).json({ error: 'Job not found or has expired' });
    }

    const position = await getQueuePosition(req.params.jobId);

    res.json({
      jobId: job.jobId,
      cafeId: job.cafeId,
      deviceId: job.cafeId, // backward compat
      tokenNumber: job.tokenNumber || '',
      status: job.status,
      queuePosition: position,
      files: job.files.map((f) => ({ name: f.originalName, size: f.size })),
      copies: job.copies,
      totalPages: job.totalPages || 0,
      totalPrice: job.totalPrice || 0,
      createdAt: job.createdAt,
      expiresAt: job.expiresAt,
    });
  } catch (error) {
    console.error('Error fetching job:', error.message);
    res.status(500).json({ error: 'Failed to fetch job status' });
  }
});

/**
 * GET /api/device/:deviceId/status
 * Check if a device is online.
 */
router.get('/device/:deviceId/status', (req, res) => {
  const online = isDeviceOnline(req.params.deviceId);
  res.json({
    deviceId: req.params.deviceId,
    online,
  });
});

/**
 * GET /api/device/:deviceId/queue
 * Get the print queue for a device.
 */
router.get('/device/:deviceId/queue', async (req, res) => {
  try {
    const queue = await getDeviceQueue(req.params.deviceId);
    res.json({
      deviceId: req.params.deviceId,
      jobs: queue.map((j) => ({
        jobId: j.jobId,
        tokenNumber: j.tokenNumber || '',
        status: j.status,
        fileCount: j.files.length,
        totalPages: j.totalPages || 0,
        totalPrice: j.totalPrice || 0,
        createdAt: j.createdAt,
      })),
      totalJobs: queue.length,
    });
  } catch (error) {
    console.error('Error fetching queue:', error.message);
    res.status(500).json({ error: 'Failed to fetch queue' });
  }
});

/**
 * GET /api/download/:jobId/:fileIndex
 * Generate a pre-signed S3 download URL for a specific file.
 * Used by the desktop app to download files for printing.
 */
router.get('/download/:jobId/:fileIndex', async (req, res) => {
  try {
    const job = await getJob(req.params.jobId);
    if (!job) {
      return res.status(404).json({ error: 'Job not found or has expired' });
    }

    const fileIndex = parseInt(req.params.fileIndex);
    if (isNaN(fileIndex) || fileIndex < 0 || fileIndex >= job.files.length) {
      return res.status(400).json({ error: 'Invalid file index' });
    }

    const file = job.files[fileIndex];

    // Generate pre-signed URL (valid for 15 minutes)
    const downloadUrl = await getPresignedDownloadUrl(file.s3Key, 900);

    res.json({
      success: true,
      downloadUrl,
      fileName: file.originalName,
      size: file.size,
      mimetype: file.mimetype,
      expiresIn: 900, // seconds
    });
  } catch (error) {
    console.error('Download URL generation error:', error.message);
    res.status(500).json({ error: 'Failed to generate download link' });
  }
});

module.exports = router;
