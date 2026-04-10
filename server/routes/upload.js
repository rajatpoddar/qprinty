/**
 * Upload Routes
 * Handles file upload to PocketBase, job creation, and queue status.
 */

const express = require('express');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const { pb } = require('../config/pocketbase');
const { uploadRateLimiter } = require('../middleware/rateLimiter');
const { validateFiles, MAX_FILE_SIZE } = require('../middleware/fileValidator');
const { checkSuspended } = require('../middleware/checkSuspended');
const { createJob, getJob, getQueuePosition, getDeviceQueue, getFileUrl } = require('../services/queue');
const { notifyDesktop, isDeviceOnline } = require('../services/socket');

const router = express.Router();

// Store files in memory so we can pass buffers to PocketBase
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 10 },
});

/**
 * POST /api/upload/:deviceId
 */
router.post(
  '/upload/:deviceId',
  checkSuspended,
  uploadRateLimiter,
  upload.array('files', 10),
  validateFiles,
  async (req, res) => {
    const { deviceId } = req.params;

    if (!isDeviceOnline(deviceId)) {
      return res.status(404).json({
        error: 'Printer device is not online. Please try again later.',
      });
    }

    try {
      const jobId = uuidv4();
      const job = await createJob(deviceId, jobId, req.files);
      const position = await getQueuePosition(jobId);

      notifyDesktop(deviceId, 'job:new', {
        jobId: job.jobId,
        tokenNumber: job.tokenNumber || '',
        files: job.files.map((f) => ({
          name: f.originalName,
          size: f.size,
          mimetype: f.mimetype,
          storedName: f.storedName,
          pbFile: f.pbFile,
        })),
        createdAt: job.createdAt,
      });

      console.log(`📄 New print job: ${jobId} [Token: #${job.tokenNumber}] for cafe: ${deviceId} (${req.files.length} file(s))`);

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
      res.status(500).json({ error: 'Failed to create print job. Please try again.' });
    }
  }
);

/**
 * GET /api/job/:jobId
 */
router.get('/job/:jobId', async (req, res) => {
  try {
    const job = await getJob(req.params.jobId);
    if (!job) return res.status(404).json({ error: 'Job not found or has expired' });

    const position = await getQueuePosition(req.params.jobId);

    res.json({
      jobId: job.jobId,
      cafeId: job.cafeId,
      deviceId: job.cafeId,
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
 */
router.get('/device/:deviceId/status', (req, res) => {
  const online = isDeviceOnline(req.params.deviceId);
  res.json({ deviceId: req.params.deviceId, online });
});

/**
 * GET /api/device/:deviceId/queue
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
 * Returns a PocketBase file URL for the desktop app to download.
 */
router.get('/download/:jobId/:fileIndex', async (req, res) => {
  try {
    const job = await getJob(req.params.jobId);
    if (!job) return res.status(404).json({ error: 'Job not found or has expired' });

    const fileIndex = parseInt(req.params.fileIndex);
    if (isNaN(fileIndex) || fileIndex < 0 || fileIndex >= job.files.length) {
      return res.status(400).json({ error: 'Invalid file index' });
    }

    const file = job.files[fileIndex];
    const downloadUrl = getFileUrl(job._pbRecord, file.pbFile);

    res.json({
      success: true,
      downloadUrl,
      fileName: file.originalName,
      size: file.size,
      mimetype: file.mimetype,
    });
  } catch (error) {
    console.error('Download URL error:', error.message);
    res.status(500).json({ error: 'Failed to generate download link' });
  }
});

module.exports = router;
