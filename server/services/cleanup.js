/**
 * Auto-Cleanup Service
 * Periodically cleans up expired jobs from PocketBase.
 */

const { getExpiredJobs, removeJob } = require('./queue');

let cleanupInterval = null;

function startCleanupService(intervalMs = 60000) {
  console.log(`🧹 Cleanup service started (interval: ${intervalMs / 1000}s)`);

  cleanupInterval = setInterval(async () => {
    try {
      const expired = await getExpiredJobs();
      if (expired.length > 0) {
        console.log(`🧹 Cleaning up ${expired.length} expired/completed job(s)`);
        for (const job of expired) {
          try {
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

function stopCleanupService() {
  if (cleanupInterval) {
    clearInterval(cleanupInterval);
    cleanupInterval = null;
    console.log('🧹 Cleanup service stopped');
  }
}

module.exports = { startCleanupService, stopCleanupService };
