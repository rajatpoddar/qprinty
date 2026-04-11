/**
 * Print Queue Manager (PocketBase-backed)
 * Replaces Mongoose + S3 with PocketBase collections and file storage.
 */

const { pb } = require('../config/pocketbase');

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

  const expiresAt = new Date(Date.now() + FILE_EXPIRY_MS).toISOString().replace('T', ' ');

  const fileMeta = files.map((f) => ({
    originalName: f.originalname,
    size: f.size,
    mimetype: f.mimetype,
  }));

  // PocketBase Node SDK: use FormData from undici (bundled with Node 18+)
  const { FormData, File } = await import('undici');
  const fd = new FormData();
  fd.append('jobId', jobId);
  fd.append('cafeId', cafeId);
  fd.append('tokenNumber', tokenNumber);
  fd.append('status', 'queued');
  fd.append('copies', '1');
  fd.append('totalPages', '0');
  fd.append('totalPrice', '0');
  fd.append('expiresAt', expiresAt);
  fd.append('fileMeta', JSON.stringify(fileMeta));

  for (const f of files) {
    fd.append('files', new File([f.buffer], f.originalname, { type: f.mimetype }));
  }

  // Build FormData using Node.js built-in globals (available in Node 18+)
  const fd = new FormData();
  fd.append('jobId', jobId);
  fd.append('cafeId', cafeId);
  fd.append('tokenNumber', tokenNumber);
  fd.append('status', 'queued');
  fd.append('copies', '1');
  fd.append('totalPages', '0');
  fd.append('totalPrice', '0');
  fd.append('expiresAt', expiresAt);
  fd.append('fileMeta', JSON.stringify(fileMeta));

  for (const f of files) {
    fd.append('files', new File([f.buffer], f.originalname, { type: f.mimetype }));
  }

  const record = await pb.collection('jobs').create(fd);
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
  const job = await getJob(jobId);
  if (!job) return -1;

  const pending = await pb.collection('jobs').getFullList({
    filter: `cafeId="${job.cafeId}" && (status="queued" || status="accepted")`,
    sort: 'created',
    fields: 'jobId',
  });

  const idx = pending.findIndex((j) => j.jobId === jobId);
  return idx + 1;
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
  } catch { /* ignore */ }

  // Merge stored filenames with metadata
  const storedFiles = record.files || [];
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
