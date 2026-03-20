/**
 * ezPrint — End-to-End Integration Test
 * Tests the full flow: device register → upload → job tracking → status updates
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const SERVER = 'http://localhost:3000';
const DEVICE_ID = 'test-device-e2e-001';

let passed = 0;
let failed = 0;

function assert(condition, name) {
  if (condition) {
    console.log(`  ✅ ${name}`);
    passed++;
  } else {
    console.log(`  ❌ ${name}`);
    failed++;
  }
}

async function request(method, urlPath, body) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlPath, SERVER);
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {},
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function uploadFile(deviceId) {
  return new Promise((resolve, reject) => {
    const boundary = '----FormBoundary' + Date.now();
    const filename = 'test-document.txt';
    const fileContent = 'Hello from ezPrint integration test! This is a sample document.';

    const bodyParts = [
      `--${boundary}\r\n`,
      `Content-Disposition: form-data; name="files"; filename="${filename}"\r\n`,
      `Content-Type: text/plain\r\n\r\n`,
      fileContent,
      `\r\n--${boundary}--\r\n`,
    ];
    const bodyBuffer = Buffer.from(bodyParts.join(''));

    const url = new URL(`/api/upload/${deviceId}`, SERVER);
    const options = {
      method: 'POST',
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': bodyBuffer.length,
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, data });
        }
      });
    });

    req.on('error', reject);
    req.write(bodyBuffer);
    req.end();
  });
}

async function runTests() {
  console.log('\n🧪 ezPrint Integration Tests\n');
  console.log('━'.repeat(50));

  // Test 1: Health Check
  console.log('\n📋 Test 1: Server Health');
  try {
    const res = await request('GET', '/api/health');
    assert(res.status === 200, 'Health endpoint returns 200');
    assert(res.data.status === 'ok', 'Health status is "ok"');
  } catch (e) {
    assert(false, `Health check failed: ${e.message}`);
  }

  // Test 2: Device Status (no device registered)
  console.log('\n📋 Test 2: Device Status (offline)');
  try {
    const res = await request('GET', `/api/device/${DEVICE_ID}/status`);
    assert(res.status === 200, 'Device status endpoint returns 200');
    assert(res.data.online === false, 'Unregistered device shows offline');
  } catch (e) {
    assert(false, `Device status failed: ${e.message}`);
  }

  // Test 3: Upload without device online
  console.log('\n📋 Test 3: Upload to offline device');
  try {
    const res = await uploadFile(DEVICE_ID);
    assert(res.status === 404, 'Upload to offline device returns 404');
    assert(res.data.error && res.data.error.includes('not online'), 'Error message mentions device offline');
  } catch (e) {
    assert(false, `Upload test failed: ${e.message}`);
  }

  // Test 4: WebSocket device registration + upload
  console.log('\n📋 Test 4: WebSocket Registration + Upload Flow');
  try {
    // We need socket.io-client for this
    let ioClient;
    try {
      ioClient = require(path.join(__dirname, '..', 'server', 'node_modules', 'socket.io-client'));
    } catch {
      console.log('  ⏩ socket.io-client not available, installing...');
      const { execSync } = require('child_process');
      execSync('npm install socket.io-client --no-save', { cwd: path.join(__dirname, '..', 'server'), stdio: 'ignore' });
      ioClient = require(path.join(__dirname, '..', 'server', 'node_modules', 'socket.io-client'));
    }

    const socket = ioClient(SERVER, { reconnection: false, timeout: 5000 });

    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        socket.disconnect();
        reject(new Error('Socket connection timeout'));
      }, 5000);

      socket.on('connect', () => {
        assert(true, 'WebSocket connected');

        // Register device
        socket.emit('device:register', { deviceId: DEVICE_ID });
      });

      socket.on('device:registered', async (data) => {
        assert(data.success === true, 'Device registered successfully');
        assert(data.deviceId === DEVICE_ID, 'Device ID matches');

        // Check device is now online
        const statusRes = await request('GET', `/api/device/${DEVICE_ID}/status`);
        assert(statusRes.data.online === true, 'Device shows online after registration');

        // Now upload a file
        const uploadRes = await uploadFile(DEVICE_ID);
        assert(uploadRes.status === 201, 'Upload returns 201 Created');
        assert(uploadRes.data.success === true, 'Upload success is true');
        assert(uploadRes.data.jobId, 'Job ID returned');
        assert(uploadRes.data.fileCount === 1, 'File count is 1');
        assert(uploadRes.data.queuePosition === 1, 'Queue position is 1');

        // Check job status
        const jobRes = await request('GET', `/api/job/${uploadRes.data.jobId}`);
        assert(jobRes.status === 200, 'Job status returns 200');
        assert(jobRes.data.status === 'queued', 'Job status is "queued"');
        assert(jobRes.data.files.length === 1, 'Job has 1 file');

        // Check device queue
        const queueRes = await request('GET', `/api/device/${DEVICE_ID}/queue`);
        assert(queueRes.data.totalJobs >= 1, 'Device queue has jobs');

        clearTimeout(timeout);
        socket.disconnect();
        resolve();
      });

      socket.on('job:new', (data) => {
        assert(data.jobId, 'Desktop received job:new event with jobId');
        assert(data.files && data.files.length === 1, 'Desktop received file info');
      });

      socket.on('connect_error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });
    });
  } catch (e) {
    assert(false, `WebSocket test failed: ${e.message}`);
  }

  // Test 5: Job not found
  console.log('\n📋 Test 5: Invalid Job');
  try {
    const res = await request('GET', '/api/job/nonexistent-job-id');
    assert(res.status === 404, 'Nonexistent job returns 404');
  } catch (e) {
    assert(false, `Invalid job test failed: ${e.message}`);
  }

  // Test 6: Mobile page loads
  console.log('\n📋 Test 6: Mobile Page');
  try {
    const res = await new Promise((resolve, reject) => {
      http.get(`${SERVER}/m/?device=${DEVICE_ID}`, (res) => {
        let data = '';
        res.on('data', (chunk) => data += chunk);
        res.on('end', () => resolve({ status: res.statusCode, data }));
      }).on('error', reject);
    });
    assert(res.status === 200, 'Mobile page returns 200');
    assert(res.data.includes('ezPrint'), 'Page contains ezPrint branding');
    assert(res.data.includes('upload'), 'Page contains upload section');
  } catch (e) {
    assert(false, `Mobile page test failed: ${e.message}`);
  }

  // Summary
  console.log('\n' + '━'.repeat(50));
  console.log(`\n📊 Results: ${passed} passed, ${failed} failed, ${passed + failed} total`);

  if (failed === 0) {
    console.log('🎉 All tests passed!\n');
  } else {
    console.log('⚠️  Some tests failed.\n');
  }

  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch(err => {
  console.error('Test runner error:', err);
  process.exit(1);
});
