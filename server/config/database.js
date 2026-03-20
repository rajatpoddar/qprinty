/**
 * Database Configuration
 * Connects to MongoDB using Mongoose with retry logic.
 */

const mongoose = require('mongoose');

const RETRY_INTERVAL_MS = 5000;
const MAX_RETRIES = 5;

/**
 * Connect to MongoDB with automatic retry.
 * @returns {Promise<mongoose.Connection>}
 */
async function connectDatabase() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/ezprint';
  let retries = 0;

  while (retries < MAX_RETRIES) {
    try {
      await mongoose.connect(uri, {
        // Mongoose 7+ no longer needs these, but they're fine to keep for clarity
        autoIndex: true,
      });

      console.log('✅ MongoDB connected successfully');
      console.log(`   Database: ${mongoose.connection.db.databaseName}`);

      // Handle connection events
      mongoose.connection.on('error', (err) => {
        console.error('❌ MongoDB connection error:', err.message);
      });

      mongoose.connection.on('disconnected', () => {
        console.warn('⚠️  MongoDB disconnected. Attempting reconnect...');
      });

      mongoose.connection.on('reconnected', () => {
        console.log('✅ MongoDB reconnected');
      });

      return mongoose.connection;
    } catch (error) {
      retries++;
      console.error(
        `❌ MongoDB connection attempt ${retries}/${MAX_RETRIES} failed: ${error.message}`
      );

      if (retries >= MAX_RETRIES) {
        console.error('❌ Max retries reached. Could not connect to MongoDB.');
        throw error;
      }

      console.log(`   Retrying in ${RETRY_INTERVAL_MS / 1000}s...`);
      await new Promise((resolve) => setTimeout(resolve, RETRY_INTERVAL_MS));
    }
  }
}

/**
 * Gracefully disconnect from MongoDB.
 */
async function disconnectDatabase() {
  try {
    await mongoose.disconnect();
    console.log('🔌 MongoDB disconnected gracefully');
  } catch (error) {
    console.error('Error disconnecting MongoDB:', error.message);
  }
}

module.exports = { connectDatabase, disconnectDatabase };
