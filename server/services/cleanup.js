/**
 * Auto-Cleanup Service
 * Periodically cleans up expired jobs from MongoDB and S3.
 * Works alongside MongoDB TTL index and S3 lifecycle as a safety net.
 */

const { getExpiredJobs, removeJob } = require('./queue');

let cleanupInterval = null;

/**
 * Start the periodic cleanup service.
 * @param {number} intervalMs - How often to run cleanup (default 60s)
 */
function startCleanupService(intervalMs = 60000) {
  console.log(`🧹 Cleanup service started (interval: ${intervalMs / 1000}s)`);

  cleanupInterval = setInterval(async () => {
    try {
      const expired = await getExpiredJobs();

      if (expired.length > 0) {
        console.log(`🧹 Cleaning up ${expired.length} expired/completed job(s)`);
        for (const job of expired) {
          try {
            console.log(`   - Removing job ${job.jobId} (status: ${job.status})`);
            await removeJob(job.jobId);
          } catch (err) {
            console.error(`   - Failed to remove job ${job.jobId}:`, err.message);
          }
        }
      }
    } catch (err) {
      console.error('🧹 Cleanup service error:', err.message);
    }
  }, intervalMs);

  return cleanupInterval;
}

/**
 * Stop the cleanup service.
 */
function stopCleanupService() {
  if (cleanupInterval) {
    clearInterval(cleanupInterval);
    cleanupInterval = null;
    console.log('🧹 Cleanup service stopped');
  }
}

module.exports = { startCleanupService, stopCleanupService };
