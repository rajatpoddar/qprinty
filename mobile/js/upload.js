/**
 * ezPrint Mobile — Upload Logic
 * Handles file selection, validation, drag-and-drop, and upload to server.
 * Enhanced with localStorage session restoration.
 */

(function () {
  'use strict';

  // ── Config ──
  const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB
  const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.png', '.jpg', '.jpeg', '.webp'];
  const SESSION_KEY = 'ezprint_session';
  const SESSION_EXPIRY_MS = 15 * 60 * 1000; // 15 minutes

  // ── State ──
  let selectedFiles = [];
  let deviceId = null;
  let serverUrl = '';

  // ── DOM ──
  const $ = (sel) => document.querySelector(sel);
  const uploadZone = $('#upload-zone');
  const fileInput = $('#file-input');
  const filesPreview = $('#files-preview');
  const filesList = $('#files-list');
  const filesCount = $('#files-count');
  const uploadBtn = $('#upload-btn');
  const clearFilesBtn = $('#clear-files-btn');
  const uploadProgress = $('#upload-progress');
  const progressCircle = $('#progress-circle');
  const progressText = $('#progress-text');
  const progressLabel = $('#progress-label');
  const deviceBadge = $('#device-badge');
  const deviceDot = deviceBadge.querySelector('.device-dot');
  const deviceStatusText = $('#device-status-text');
  const errorBanner = $('#error-banner');
  const errorText = $('#error-text');
  const errorClose = $('#error-close');

  // ── LocalStorage Session Helpers ──
  function saveSession(jobId, deviceId, tokenNumber, fileCount) {
    try {
      const session = {
        jobId,
        deviceId,
        tokenNumber: tokenNumber || '',
        fileCount: fileCount || 0,
        savedAt: Date.now(),
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch (e) { /* localStorage may not be available */ }
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;

      const session = JSON.parse(raw);
      // Check if session is expired (15 min)
      if (Date.now() - session.savedAt > SESSION_EXPIRY_MS) {
        clearSession();
        return null;
      }
      return session;
    } catch (e) {
      return null;
    }
  }

  function clearSession() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch (e) { /* ignore */ }
  }

  // ── Initialise ──
  function init() {
    // Extract device ID and server URL from URL params
    const params = new URLSearchParams(window.location.search);
    deviceId = params.get('device');

    // Determine server URL (same origin when served by backend)
    serverUrl = window.location.origin;

    if (!deviceId) {
      showNoDeviceScreen();
      return;
    }

    // Check for existing session — if user closed browser & re-scanned QR
    const existingSession = getSession();
    if (existingSession && existingSession.deviceId === deviceId && existingSession.jobId) {
      console.log('🔄 Restoring existing session:', existingSession.jobId);
      restoreSession(existingSession);
      return;
    }

    // Check if device is online
    checkDeviceStatus();

    // Setup event listeners
    setupUploadZone();
    setupButtons();
  }

  // ── Restore Previous Session ──
  async function restoreSession(session) {
    // First verify the job still exists on the server
    try {
      const res = await fetch(`${serverUrl}/api/job/${session.jobId}`);
      if (!res.ok) {
        // Job expired or not found — clear session and show upload
        console.log('📋 Previous job expired, showing upload screen');
        clearSession();
        checkDeviceStatus();
        setupUploadZone();
        setupButtons();
        return;
      }

      const jobData = await res.json();

      // If job is completed or rejected, clear session and show upload
      if (jobData.status === 'completed' || jobData.status === 'rejected' || jobData.status === 'expired') {
        clearSession();
        checkDeviceStatus();
        setupUploadZone();
        setupButtons();
        return;
      }

      // Job is still active — restore the status page
      deviceDot.classList.add('online');
      deviceStatusText.textContent = 'Printer Online';

      const fakeUploadResponse = {
        jobId: session.jobId,
        tokenNumber: jobData.tokenNumber || session.tokenNumber || '',
        fileCount: jobData.files ? jobData.files.length : session.fileCount,
        queuePosition: jobData.queuePosition || 0,
        deviceId: session.deviceId,
        status: jobData.status,
      };

      showStatusPage(fakeUploadResponse);
      showToastBanner('🔄 Restored your active print session');

    } catch (err) {
      // Network error — still try to restore, WebSocket will handle updates
      console.error('Session restore fetch error:', err);
      clearSession();
      checkDeviceStatus();
      setupUploadZone();
      setupButtons();
    }
  }

  function showToastBanner(message) {
    const banner = document.createElement('div');
    banner.style.cssText = `
      position: fixed; top: 60px; left: 16px; right: 16px; max-width: 448px;
      margin: 0 auto; padding: 12px 16px; background: var(--accent-primary);
      color: white; border-radius: var(--radius-sm); font-size: 14px;
      font-weight: 500; text-align: center; z-index: 300;
      box-shadow: var(--shadow-md); animation: slideUpBanner 0.3s ease;
    `;
    banner.textContent = message;
    document.body.appendChild(banner);
    setTimeout(() => {
      banner.style.opacity = '0';
      banner.style.transition = 'opacity 0.3s';
      setTimeout(() => banner.remove(), 300);
    }, 3000);
  }

  // ── No Device ID Screen ──
  function showNoDeviceScreen() {
    deviceDot.classList.add('offline');
    deviceStatusText.textContent = 'No Printer';

    const uploadSection = $('#upload-section');
    uploadSection.innerHTML = `
      <div style="text-align:center; padding: 60px 20px;">
        <div style="font-size:64px; margin-bottom:20px;">📱</div>
        <h1 style="font-size:22px; font-weight:700; margin-bottom:10px;">Scan the QR Code</h1>
        <p style="color:var(--text-secondary); font-size:15px; line-height:1.6; max-width:320px; margin:0 auto 24px;">
          Please scan the QR code displayed at the cyber café's print station to upload your files.
        </p>
        <div style="
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-md);
          padding: 20px;
          max-width: 320px;
          margin: 0 auto;
        ">
          <h3 style="font-size:14px; font-weight:600; margin-bottom:12px;">How it works:</h3>
          <div style="text-align:left; font-size:13px; color:var(--text-secondary); line-height:1.8;">
            <div>1️⃣ &nbsp;Go to the café's print station</div>
            <div>2️⃣ &nbsp;Scan the QR code on their screen</div>
            <div>3️⃣ &nbsp;Upload your files here</div>
            <div>4️⃣ &nbsp;Track real-time print status</div>
          </div>
        </div>
      </div>
    `;
  }

  // ── Device Status Check ──
  async function checkDeviceStatus() {
    try {
      const res = await fetch(`${serverUrl}/api/device/${deviceId}/status`);
      const data = await res.json();

      if (data.online) {
        deviceDot.classList.add('online');
        deviceDot.classList.remove('offline');
        deviceStatusText.textContent = 'Printer Online';
      } else {
        deviceDot.classList.add('offline');
        deviceDot.classList.remove('online');
        deviceStatusText.textContent = 'Printer Offline';
        showError('This printer is currently offline. Please try again later.');
      }
    } catch (err) {
      deviceDot.classList.add('offline');
      deviceStatusText.textContent = 'Server Error';
      showError('Cannot connect to server. Please check your connection.');
    }
  }

  // ── Upload Zone ──
  function setupUploadZone() {
    // Click to select files
    uploadZone.addEventListener('click', () => fileInput.click());

    // File input change
    fileInput.addEventListener('change', (e) => {
      addFiles(Array.from(e.target.files));
      fileInput.value = ''; // Reset
    });

    // Drag and drop
    uploadZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadZone.classList.add('drag-over');
    });

    uploadZone.addEventListener('dragleave', () => {
      uploadZone.classList.remove('drag-over');
    });

    uploadZone.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadZone.classList.remove('drag-over');
      addFiles(Array.from(e.dataTransfer.files));
    });
  }

  // ── File Management ──
  function addFiles(files) {
    for (const file of files) {
      // Check extension
      const ext = '.' + file.name.split('.').pop().toLowerCase();
      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        showError(`"${file.name}" is not a supported file type`);
        continue;
      }

      // Check size
      if (file.size > MAX_FILE_SIZE) {
        showError(`"${file.name}" exceeds the 20MB limit`);
        continue;
      }

      // Check duplicates
      if (selectedFiles.some(f => f.name === file.name && f.size === file.size)) {
        continue;
      }

      selectedFiles.push(file);
    }

    renderFiles();
  }

  function removeFile(index) {
    selectedFiles.splice(index, 1);
    renderFiles();
  }

  function clearFiles() {
    selectedFiles = [];
    renderFiles();
  }

  function renderFiles() {
    if (selectedFiles.length === 0) {
      filesPreview.style.display = 'none';
      uploadZone.style.display = 'block';
      return;
    }

    filesPreview.style.display = 'block';
    filesCount.textContent = `${selectedFiles.length} file${selectedFiles.length > 1 ? 's' : ''} selected`;

    filesList.innerHTML = selectedFiles.map((file, i) => `
      <div class="file-item" style="animation-delay: ${i * 0.05}s">
        <span class="file-icon">${getFileIcon(file.name)}</span>
        <div class="file-info">
          <div class="file-name">${file.name}</div>
          <div class="file-size">${formatSize(file.size)}</div>
        </div>
        <button class="file-remove" data-index="${i}" aria-label="Remove file">&times;</button>
      </div>
    `).join('');

    // Setup remove buttons
    filesList.querySelectorAll('.file-remove').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        removeFile(parseInt(btn.dataset.index));
      });
    });
  }

  // ── Upload ──
  async function uploadFiles() {
    if (selectedFiles.length === 0) return;

    // Hide upload zone, show progress
    uploadZone.style.display = 'none';
    filesPreview.style.display = 'none';
    uploadProgress.style.display = 'block';

    const formData = new FormData();
    selectedFiles.forEach(file => formData.append('files', file));

    try {
      const xhr = new XMLHttpRequest();

      // Track progress
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const percent = Math.round((e.loaded / e.total) * 100);
          updateProgress(percent);
        }
      });

      // Handle response
      const response = await new Promise((resolve, reject) => {
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(JSON.parse(xhr.responseText));
          } else {
            try {
              const err = JSON.parse(xhr.responseText);
              reject(new Error(err.error || 'Upload failed'));
            } catch {
              reject(new Error('Upload failed'));
            }
          }
        };
        xhr.onerror = () => reject(new Error('Network error'));
        xhr.open('POST', `${serverUrl}/api/upload/${deviceId}`);
        xhr.send(formData);
      });

      // Save session to localStorage for resilience
      saveSession(response.jobId, deviceId, response.tokenNumber, response.fileCount);

      // Success! Show status page
      updateProgress(100);
      progressLabel.textContent = 'Upload complete!';

      setTimeout(() => {
        showStatusPage(response);
      }, 500);

    } catch (err) {
      // Reset and show error
      uploadProgress.style.display = 'none';
      uploadZone.style.display = 'block';
      filesPreview.style.display = 'block';
      renderFiles();
      showError(err.message);
    }
  }

  function updateProgress(percent) {
    const circumference = 2 * Math.PI * 52; // radius = 52
    const offset = circumference - (percent / 100) * circumference;
    progressCircle.style.strokeDashoffset = offset;
    progressText.textContent = `${percent}%`;
  }

  // ── Buttons ──
  function setupButtons() {
    uploadBtn.addEventListener('click', uploadFiles);
    clearFilesBtn.addEventListener('click', clearFiles);
    errorClose.addEventListener('click', () => {
      errorBanner.style.display = 'none';
    });
  }

  // ── Show Status Page ──
  function showStatusPage(uploadResponse) {
    // Hide upload section
    $('#upload-section').style.display = 'none';

    // Initialize status tracking
    if (window.ezPrintStatus) {
      window.ezPrintStatus.init(serverUrl, uploadResponse);
    }
  }

  // ── Utilities ──
  function getFileIcon(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    const icons = {
      pdf: '📕', doc: '📘', docx: '📘',
      xls: '📗', xlsx: '📗',
      ppt: '📙', pptx: '📙',
      txt: '📄',
      png: '🖼️', jpg: '🖼️', jpeg: '🖼️', webp: '🖼️',
    };
    return icons[ext] || '📄';
  }

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function showError(message) {
    errorText.textContent = message;
    errorBanner.style.display = 'flex';
    setTimeout(() => {
      errorBanner.style.display = 'none';
    }, 5000);
  }

  // ── Expose for status.js ──
  window.ezPrintUpload = { showError, getFileIcon, formatSize, serverUrl: () => serverUrl, saveSession, clearSession };

  // ── Init ──
  document.addEventListener('DOMContentLoaded', init);
})();
