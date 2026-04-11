/**
 * Test script to debug PocketBase job creation
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const PocketBase = require('pocketbase/cjs');
const { v4: uuidv4 } = require('uuid');

const PB_URL = process.env.POCKETBASE_URL || 'http://127.0.0.1:8090';
const PB_ADMIN_EMAIL = process.env.POCKETBASE_ADMIN_EMAIL;
const PB_ADMIN_PASSWORD = process.env.POCKETBASE_ADMIN_PASSWORD;

async function test() {
  const pb = new PocketBase(PB_URL);
  pb.autoCancellation(false);

  console.log(`Connecting to PocketBase at ${PB_URL}...`);
  await pb.collection('_superusers').authWithPassword(PB_ADMIN_EMAIL, PB_ADMIN_PASSWORD);
  console.log('✅ Authenticated\n');

  // Check jobs collection schema
  try {
    const collection = await pb.collections.getOne('jobs');
    console.log('Jobs collection schema:');
    console.log('  Name:', collection.name);
    console.log('  Type:', collection.type);
    console.log('  Fields:');
    collection.schema?.forEach(field => {
      console.log(`    - ${field.name}: ${field.type}${field.required ? ' (required)' : ''}`);
      if (field.options) {
        console.log(`      Options:`, JSON.stringify(field.options));
      }
    });
    console.log();
  } catch (err) {
    console.error('Failed to get collection schema:', err.message);
    return;
  }

  // Test creating a simple job without files first
  const jobId = uuidv4();
  const cafeId = 'test-cafe-' + Date.now();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  console.log('Test 1: Creating job without files...');
  try {
    const record = await pb.collection('jobs').create({
      jobId,
      cafeId,
      tokenNumber: '001',
      status: 'queued',
      copies: 1,
      totalPages: 0,
      totalPrice: 0,
      expiresAt,
      fileMeta: JSON.stringify([]),
    });
    console.log('✅ Job created successfully:', record.id);
    
    // Clean up
    await pb.collection('jobs').delete(record.id);
    console.log('✅ Test job deleted\n');
  } catch (err) {
    console.error('❌ Failed to create job:');
    console.error('  Status:', err?.status);
    console.error('  Message:', err?.message);
    console.error('  Data:', JSON.stringify(err?.data, null, 2));
    return;
  }

  // Test 2: Create job with a file
  console.log('Test 2: Creating job with file...');
  const jobId2 = uuidv4();
  const testBuffer = Buffer.from('test file content');
  
  try {
    const formData = new FormData();
    formData.append('jobId', jobId2);
    formData.append('cafeId', cafeId);
    formData.append('tokenNumber', '002');
    formData.append('status', 'queued');
    formData.append('copies', '1');
    formData.append('totalPages', '0');
    formData.append('totalPrice', '0');
    formData.append('expiresAt', expiresAt);
    formData.append('fileMeta', JSON.stringify([{ originalName: 'test.txt', size: testBuffer.length, mimetype: 'text/plain' }]));
    
    const blob = new Blob([testBuffer], { type: 'text/plain' });
    formData.append('files', blob, 'test.txt');
    
    const record = await pb.collection('jobs').create(formData);
    console.log('✅ Job with file created successfully:', record.id);
    console.log('  Files:', record.files);
    
    // Clean up
    await pb.collection('jobs').delete(record.id);
    console.log('✅ Test job deleted\n');
  } catch (err) {
    console.error('❌ Failed to create job with file:');
    console.error('  Status:', err?.status);
    console.error('  Message:', err?.message);
    console.error('  Data:', JSON.stringify(err?.data, null, 2));
  }

  console.log('🎉 Tests complete!');
}

test().catch((err) => {
  console.error('Test failed:', err.message);
  process.exit(1);
});
