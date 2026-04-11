/**
 * PocketBase Collection Reset Script
 * Deletes existing collections and recreates them fresh.
 *
 * WARNING: This will delete ALL data in cafes and jobs collections!
 *
 * Usage: node scripts/reset-pocketbase.js
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const PocketBase = require('pocketbase/cjs');

const PB_URL = process.env.POCKETBASE_URL || 'http://127.0.0.1:8090';
const PB_ADMIN_EMAIL = process.env.POCKETBASE_ADMIN_EMAIL;
const PB_ADMIN_PASSWORD = process.env.POCKETBASE_ADMIN_PASSWORD;

async function reset() {
  const pb = new PocketBase(PB_URL);
  pb.autoCancellation(false);

  console.log(`Connecting to PocketBase at ${PB_URL}...`);
  await pb.collection('_superusers').authWithPassword(PB_ADMIN_EMAIL, PB_ADMIN_PASSWORD);
  console.log('✅ Authenticated\n');

  // ── Delete existing collections ──
  console.log('🗑️  Deleting existing collections...');

  for (const name of ['jobs', 'cafes']) {
    try {
      const col = await pb.collections.getOne(name);
      await pb.collections.delete(col.id);
      console.log(`✅ Deleted "${name}" collection`);
    } catch {
      console.log(`ℹ️  Collection "${name}" does not exist, skipping`);
    }
  }

  console.log('\n🔨 Creating fresh collections...\n');

  // ── cafes collection ──
  await pb.collections.create({
    name: 'cafes',
    type: 'base',
    fields: [
      { name: 'cafeId',          type: 'text',   required: true },
      { name: 'name',            type: 'text',   required: true },
      { name: 'ownerName',       type: 'text' },
      { name: 'phone',           type: 'text' },
      { name: 'email',           type: 'email' },
      { name: 'address',         type: 'text' },
      { name: 'totalPrints',     type: 'number' },
      { name: 'priceBW',         type: 'number' },
      { name: 'priceColor',      type: 'number' },
      { name: 'lastTokenDate',   type: 'text' },
      { name: 'lastTokenNumber', type: 'number' },
      { name: 'isActive',        type: 'bool' },
    ],
    indexes: ['CREATE UNIQUE INDEX idx_cafes_cafeId ON cafes (cafeId)'],
  });
  console.log('✅ Collection "cafes" created');

  // ── jobs collection ──
  await pb.collections.create({
    name: 'jobs',
    type: 'base',
    fields: [
      { name: 'jobId',             type: 'text',   required: true },
      { name: 'cafeId',            type: 'text',   required: true },
      { name: 'tokenNumber',       type: 'text' },
      { name: 'fileMeta',          type: 'json' },
      { name: 'files',             type: 'file',   options: { maxSelect: 10, maxSize: 20971520 } },
      { name: 'status',            type: 'select', required: true,
        values: ['queued', 'accepted', 'printing', 'completed', 'rejected', 'expired'],
        maxSelect: 1 },
      { name: 'copies',            type: 'number' },
      { name: 'totalPages',        type: 'number' },
      { name: 'totalPrice',        type: 'number' },
      { name: 'customerPrintType', type: 'text' },
      { name: 'expiresAt',         type: 'date',   required: true },
    ],
    indexes: [
      'CREATE UNIQUE INDEX idx_jobs_jobId ON jobs (jobId)',
      'CREATE INDEX idx_jobs_cafeId ON jobs (cafeId)',
      'CREATE INDEX idx_jobs_status ON jobs (status)',
    ],
  });
  console.log('✅ Collection "jobs" created');

  console.log('\n🎉 PocketBase reset complete! All collections recreated fresh.');
  console.log('⚠️  All previous data has been deleted.');
}

reset().catch((err) => {
  console.error('❌ Reset failed:', err.message);
  if (err.data) console.error('Details:', JSON.stringify(err.data, null, 2));
  process.exit(1);
});
