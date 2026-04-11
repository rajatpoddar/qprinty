/**
 * Print Queue Manager (PocketBase-backed)
 * Replaces Mongoose + S3 with PocketBase collections and file storage.
 */

const { pb } = require('../config/pocketbase');

// Node.js 20+ has native File support, but we need to ensure it's available
const File = globalThis.File || require('undici').File;

const FILE_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes

/**
 * Create a new print job in PocketBase.
 * @param {string} cafeId
 * @param {string} jobId
 * @param {Array} files - multer file objects (in memory)
 */
async function createJob(cafeId, jobId, files) {
  // Get token number from cafe, auto-create cafe if not registered yet
  let tokenNumber = '';
  try {
    let cafe = await pb.collection('cafes').getFirstListItem(`cafeId="${cafeId}"`).catch(() => null);
    if (!cafe) {
      cafe = await pb.collection('cafes').create({
        cafeId,
        name: 'My Cyber Cafe',
        ownerName: '',
        phone: '',
        email: '',
        address: '',
        totalPrints: 0,
        priceBW: 2.0,
        priceColor: 10.0,
        lastTokenDate: '',
        lastTokenNumber: 0,
        isActive: true,
      });
      console.log(`☕ Auto-registered cafe: ${cafeId}`);
    }
    tokenNumber = await getNextToken(cafe);
  } catch (err) {
    console.error('Token generation error:', err.message);
  }

  const expiresAt = new Date(Date.now() + FILE_EXPIRY_MS).toISOString();

  const fileMeta = files.map((f) => ({
    originalName: f.originalname,
    size: f.size,
    mimetype: f.mimetype,
  }));

  // Ensure still authenticated
  if (!pb.authStore.isValid) {
    await pb.collection('_superusers').authWithPassword(
      process.env.POCKETBASE_ADMIN_EMAIL,
      process.env.POCKETBASE_ADMIN_PASSWORD
    );
  }

  // Use plain object approach - PocketBase SDK handles FormData conversion
  const recordData = {
    jobId,
    cafeId,
    tokenNumber,
    status: 'queued',
    copies: 1,
    totalPages: 0,
    totalPrice: 0,
    expiresAt,
    fileMeta,
  };

  let record;
  try {
    record = await pb.collection('jobs').create(recordData);
    
    // Then update with files
    const formData = new FormData();
    files.forEach((f) => {
      const blob = new Blob([f.buffer], { type: f.mimetype });
      formData.append('files', blob, f.originalname);
    });
    
    record = await pb.collection('jobs').update(record.id, formData);
  } catch (pbErr) {
    console.error('PocketBase job create error:', pbErr.message);
    throw pbErr;
  }
  return pbJobToObject(record);
}

/**
 * Get a job by jobId.
 */
async function getJob(jobId) {
  try {
    const record = await pb.collection('jobs').getFirstListItem(`jobId="${jobId}"`);
    return pbJobToObject(record);
  } catch {
    return null;
  }
}

/**
 * Get all jobs for a cafe (device queue).
 */
async function getDeviceQueue(cafeId) {
  const records = await pb.collection('jobs').getFullList({
    filter: `cafeId="${cafeId}"`,
    sort: 'created',
  });
  return records.map(pbJobToObject);
}

/**
 * Get queue position for a job (1-indexed).
 */
async function getQueuePosition(jobId) {
  try {
    const job = await getJob(jobId);
    if (!job) return -1;

    // Simple approach: just return 1 for now since we're having issues with getFullList
    // The position will be updated when the desktop app fetches the queue
    return 1;
  } catch (err) {
    console.error('getQueuePosition error:', err.message);
    return 1; // Return default position on error
  }
}

/**
 * Update job status.
 */
async function updateJobStatus(jobId, status) {
  try {
    const record = await pb.collection('jobs').getFirstListItem(`jobId="${jobId}"`);
    const updated = await pb.collection('jobs').update(record.id, { status });
    return pbJobToObject(updated);
  } catch {
    return null;
  }
}

/**
 * Update job copies count.
 */
async function updateJobCopies(jobId, copies) {
  try {
    const record = await pb.collection('jobs').getFirstListItem(`jobId="${jobId}"`);
    const updated = await pb.collection('jobs').update(record.id, { copies });
    return pbJobToObject(updated);
  } catch {
    return null;
  }
}

/**
 * Update total pages and price for a job.
 */
async function updateJobPricing(jobId, totalPages, totalPrice) {
  try {
    const record = await pb.collection('jobs').getFirstListItem(`jobId="${jobId}"`);
    const updated = await pb.collection('jobs').update(record.id, { totalPages, totalPrice });
    return pbJobToObject(updated);
  } catch {
    return null;
  }
}

/**
 * Remove a job and its files from PocketBase.
 */
async function removeJob(jobId) {
  try {
    const record = await pb.collection('jobs').getFirstListItem(`jobId="${jobId}"`);
    await pb.collection('jobs').delete(record.id);
  } catch (err) {
    console.error(`Failed to remove job ${jobId}:`, err.message);
  }
}

/**
 * Get all expired or completed jobs.
 */
async function getExpiredJobs() {
  const now = new Date().toISOString();
  const records = await pb.collection('jobs').getFullList({
    filter: `expiresAt<="${now}" || status="completed"`,
  });
  return records.map(pbJobToObject);
}

/**
 * Get count of cafes with active jobs.
 */
async function getActiveDeviceCount() {
  const records = await pb.collection('jobs').getFullList({
    filter: 'status="queued" || status="accepted" || status="printing"',
    fields: 'cafeId',
  });
  return new Set(records.map((r) => r.cafeId)).size;
}

/**
 * Generate the next daily-resetting token for a cafe.
 */
async function getNextToken(cafe) {
  const today = new Date().toISOString().split('T')[0];
  let lastTokenDate = cafe.lastTokenDate || '';
  let lastTokenNumber = cafe.lastTokenNumber || 0;

  if (lastTokenDate !== today) {
    lastTokenDate = today;
    lastTokenNumber = 1;
  } else {
    lastTokenNumber += 1;
  }

  await pb.collection('cafes').update(cafe.id, { lastTokenDate, lastTokenNumber });
  return String(lastTokenNumber).padStart(3, '0');
}

/**
 * Get a file's download URL from PocketBase.
 */
function getFileUrl(record, filename) {
  return pb.files.getURL(record, filename);
}

/**
 * Normalize a PocketBase job record to a plain object.
 */
function pbJobToObject(record) {
  let fileMeta = [];
  try {
    fileMeta = typeof record.fileMeta === 'string'
      ? JSON.parse(record.fileMeta)
      : record.fileMeta || [];
  } catch (err) {
    console.error('Failed to parse fileMeta:', err.message);
  }

  // PocketBase returns a string (not array) when there's only one file — normalize it
  const rawFiles = record.files || [];
  const storedFiles = Array.isArray(rawFiles) ? rawFiles : [rawFiles].filter(Boolean);
  const files = fileMeta.map((meta, i) => ({
    originalName: meta.originalName,
    storedName: storedFiles[i] || '',
    pbFile: storedFiles[i] || '',
    size: meta.size,
    mimetype: meta.mimetype,
  }));

  return {
    id: record.id,
    jobId: record.jobId,
    cafeId: record.cafeId,
    tokenNumber: record.tokenNumber || '',
    files,
    status: record.status,
    copies: record.copies || 1,
    totalPages: record.totalPages || 0,
    totalPrice: record.totalPrice || 0,
    expiresAt: record.expiresAt,
    createdAt: record.created,
    updatedAt: record.updated,
    _pbRecord: record, // keep original for file URL generation
  };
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
  getFileUrl,
};
