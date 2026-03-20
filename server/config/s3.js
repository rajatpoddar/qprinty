/**
 * S3/R2 Client Configuration
 * Works with both AWS S3 and Cloudflare R2 (S3-compatible).
 */

const { S3Client, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { GetObjectCommand } = require('@aws-sdk/client-s3');

/**
 * Create and configure the S3 client.
 * If S3_ENDPOINT is set, it targets R2/MinIO; otherwise defaults to AWS S3.
 */
function createS3Client() {
  const config = {
    region: process.env.S3_REGION || 'ap-south-1',
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
    },
  };

  // If a custom endpoint is provided (for Cloudflare R2 or MinIO)
  if (process.env.S3_ENDPOINT) {
    config.endpoint = process.env.S3_ENDPOINT;
    config.forcePathStyle = true; // Required for R2/MinIO
  }

  return new S3Client(config);
}

const s3Client = createS3Client();
const BUCKET_NAME = process.env.S3_BUCKET_NAME || 'ezprint-uploads';

/**
 * Generate a pre-signed download URL for a file.
 * @param {string} key - S3 object key
 * @param {number} expiresIn - URL validity in seconds (default: 15 minutes)
 * @returns {Promise<string>} Pre-signed URL
 */
async function getPresignedDownloadUrl(key, expiresIn = 900) {
  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
  });

  return getSignedUrl(s3Client, command, { expiresIn });
}

/**
 * Delete a file from S3/R2.
 * @param {string} key - S3 object key
 */
async function deleteS3Object(key) {
  try {
    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
      })
    );
    return true;
  } catch (error) {
    console.error(`Failed to delete S3 object ${key}:`, error.message);
    return false;
  }
}

module.exports = {
  s3Client,
  BUCKET_NAME,
  getPresignedDownloadUrl,
  deleteS3Object,
};
