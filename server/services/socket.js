/**
 * WebSocket Service
 * Handles real-time communication between desktop apps and mobile clients.
 * Updated to work with async MongoDB-backed queue functions.
 */

const {
  updateJobStatus,
  getJob,
  getQueuePosition,
  removeJob,
  updateJobCopies,
  updateJobPricing,
} = require('./queue');

// Active device connections: cafeId -> socket
const activeDevices = new Map();
// Mobile client connections: jobId -> [sockets]
const mobileClients = new Map();

let ioInstance = null;

/**
 * Initialize the Socket.IO service.
 */
function initSocketService(io) {
  ioInstance = io;

  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // ────── Desktop Device Registration ──────
    socket.on('device:register', (data) => {
      const { deviceId } = data;
      if (!deviceId) return;

      activeDevices.set(deviceId, socket);
      socket.deviceId = deviceId;
      socket.clientType = 'desktop';

      console.log(`🖥️  Desktop device registered: ${deviceId}`);
      socket.emit('device:registered', { deviceId, success: true });
    });

    // ────── Mobile Client Registration ──────
    socket.on('mobile:track', async (data) => {
      const { jobId } = data;
      if (!jobId) return;

      socket.clientType = 'mobile';
      socket.trackingJobId = jobId;

      if (!mobileClients.has(jobId)) {
        mobileClients.set(jobId, []);
      }
      mobileClients.get(jobId).push(socket);

      // Send current job status
      try {
        const job = await getJob(jobId);
        if (job) {
          const position = await getQueuePosition(jobId);
          socket.emit('job:status', {
            jobId,
            status: job.status,
            tokenNumber: job.tokenNumber || '',
            queuePosition: position,
            files: job.files.map((f) => ({ name: f.originalName, size: f.size })),
            totalPages: job.totalPages || 0,
            totalPrice: job.totalPrice || 0,
            createdAt: job.createdAt,
          });
        } else {
          socket.emit('job:error', { jobId, message: 'Job not found' });
        }
      } catch (err) {
        console.error('Error tracking job:', err.message);
        socket.emit('job:error', { jobId, message: 'Failed to load job status' });
      }
    });

    // ────── Desktop: Job Accepted ──────
    socket.on('job:accepted', async (data) => {
      const { jobId, copies, totalPages, totalPrice } = data;

      try {
        const job = await updateJobStatus(jobId, 'accepted');
        if (!job) return;

        if (copies) await updateJobCopies(jobId, copies);
        if (totalPages || totalPrice) {
          await updateJobPricing(jobId, totalPages || 0, totalPrice || 0);
        }

        notifyMobileClients(jobId, 'job:status', {
          jobId,
          status: 'accepted',
          tokenNumber: job.tokenNumber || '',
          message: 'Print job accepted by operator',
          totalPages: totalPages || job.totalPages || 0,
          totalPrice: totalPrice || job.totalPrice || 0,
        });

        console.log(`✅ Job ${jobId} accepted`);
      } catch (err) {
        console.error('Error accepting job:', err.message);
      }
    });

    // ────── Desktop: Job Printing ──────
    socket.on('job:printing', async (data) => {
      const { jobId } = data;

      try {
        const job = await updateJobStatus(jobId, 'printing');
        if (!job) return;

        notifyMobileClients(jobId, 'job:status', {
          jobId,
          status: 'printing',
          tokenNumber: job.tokenNumber || '',
          message: 'Your document is being printed',
        });

        console.log(`🖨️  Job ${jobId} printing`);
      } catch (err) {
        console.error('Error updating job to printing:', err.message);
      }
    });

    // ────── Desktop: Job Completed ──────
    socket.on('job:completed', async (data) => {
      const { jobId } = data;

      try {
        const job = await updateJobStatus(jobId, 'completed');
        if (!job) return;

        // Increment cafe print counter
        try {
          const Cafe = require('../models/Cafe');
          await Cafe.findOneAndUpdate(
            { cafeId: job.cafeId },
            { $inc: { totalPrints: 1 } }
          );
        } catch (cafeErr) {
          console.error('Failed to increment cafe prints:', cafeErr.message);
        }

        notifyMobileClients(jobId, 'job:status', {
          jobId,
          status: 'completed',
          tokenNumber: job.tokenNumber || '',
          message: 'Your document has been printed successfully!',
        });

        console.log(`🎉 Job ${jobId} completed`);

        // Remove job files after a short delay
        setTimeout(async () => {
          try {
            await removeJob(jobId);
            cleanupMobileClients(jobId);
          } catch (err) {
            console.error('Cleanup error:', err.message);
          }
        }, 30000); // 30 seconds grace period
      } catch (err) {
        console.error('Error completing job:', err.message);
      }
    });

    // ────── Desktop: Job Rejected ──────
    socket.on('job:rejected', async (data) => {
      const { jobId, reason } = data;

      try {
        const job = await updateJobStatus(jobId, 'rejected');
        if (!job) return;

        notifyMobileClients(jobId, 'job:status', {
          jobId,
          status: 'rejected',
          tokenNumber: job.tokenNumber || '',
          message: reason || 'Print job was rejected by operator',
        });

        // Clean up files
        setTimeout(async () => {
          try {
            await removeJob(jobId);
            cleanupMobileClients(jobId);
          } catch (err) {
            console.error('Cleanup error:', err.message);
          }
        }, 5000);

        console.log(`❌ Job ${jobId} rejected: ${reason}`);
      } catch (err) {
        console.error('Error rejecting job:', err.message);
      }
    });

    // ────── Disconnect ──────
    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);

      // Remove desktop device
      if (socket.clientType === 'desktop' && socket.deviceId) {
        activeDevices.delete(socket.deviceId);
        console.log(`🖥️  Desktop device unregistered: ${socket.deviceId}`);
      }

      // Remove mobile client
      if (socket.clientType === 'mobile' && socket.trackingJobId) {
        const clients = mobileClients.get(socket.trackingJobId);
        if (clients) {
          const idx = clients.indexOf(socket);
          if (idx !== -1) clients.splice(idx, 1);
          if (clients.length === 0) mobileClients.delete(socket.trackingJobId);
        }
      }
    });
  });

  console.log('🔌 WebSocket service initialized');
}

/**
 * Notify the desktop app of a new print job.
 */
function notifyDesktop(deviceId, event, data) {
  const socket = activeDevices.get(deviceId);
  if (socket) {
    socket.emit(event, data);
    return true;
  }
  return false;
}

/**
 * Notify all mobile clients tracking a specific job.
 */
function notifyMobileClients(jobId, event, data) {
  const clients = mobileClients.get(jobId);
  if (clients) {
    clients.forEach((socket) => socket.emit(event, data));
  }
}

/**
 * Clean up mobile client connections for a job.
 */
function cleanupMobileClients(jobId) {
  mobileClients.delete(jobId);
}

/**
 * Check if a device is online.
 */
function isDeviceOnline(deviceId) {
  return activeDevices.has(deviceId);
}

module.exports = {
  initSocketService,
  notifyDesktop,
  notifyMobileClients,
  isDeviceOnline,
};
