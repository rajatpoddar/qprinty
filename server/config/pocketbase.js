/**
 * PocketBase Client Configuration
 * Replaces MongoDB + S3 with PocketBase's built-in DB and file storage.
 */

const PocketBase = require('pocketbase/cjs');

const PB_URL = process.env.POCKETBASE_URL || 'http://127.0.0.1:8090';
const PB_ADMIN_EMAIL = process.env.POCKETBASE_ADMIN_EMAIL;
const PB_ADMIN_PASSWORD = process.env.POCKETBASE_ADMIN_PASSWORD;

// Singleton PocketBase client
const pb = new PocketBase(PB_URL);

// Disable auto-cancellation for server-side usage
pb.autoCancellation(false);

/**
 * Authenticate as admin and return the client.
 */
async function connectDatabase() {
  try {
    await pb.collection('_superusers').authWithPassword(PB_ADMIN_EMAIL, PB_ADMIN_PASSWORD);
    console.log('✅ PocketBase connected and authenticated');
    console.log(`   URL: ${PB_URL}`);

    // Keep admin auth fresh by re-authenticating before expiry
    setInterval(async () => {
      try {
        await pb.collection('_superusers').authWithPassword(PB_ADMIN_EMAIL, PB_ADMIN_PASSWORD);
      } catch (err) {
        console.error('PocketBase re-auth error:', err.message);
      }
    }, 30 * 60 * 1000); // every 30 minutes

    return pb;
  } catch (error) {
    console.error('❌ PocketBase connection failed:', error.message);
    throw error;
  }
}

module.exports = { pb, connectDatabase };
