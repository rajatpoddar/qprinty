/**
 * ezPrint Desktop App — Renderer Logic
 * Handles UI interactions, WebSocket connection, and print job management.
 * Updated with Token Number display, Pricing Calculator, and Offline Resilience.
 */

(function () {
  'use strict';

  // ────── State ──────
  let config = {};
  let socket = null;
  let jobs = [];
  let totalJobsToday = 0;
  let completedJobsToday = 0;
  let currentModalJob = null;
  let isOnline = true;
  let offlineBanner = null;
  let pendingQueue = []; // Jobs received while offline, queued for processing

  // ────── DOM Elements ──────
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  // ────── Initialize ──────
  async function init() {
    config = await window.ezPrint.getConfig();

    // Update UI with config
    $('#device-id-display').textContent = `Device ID: ${config.deviceId}`;
    $('#cafe-name-display').textContent = config.cafeName;
    $('#cafe-name-input').value = config.cafeName;
    $('#server-url-input').value = config.serverUrl;
    $('#settings-device-id').textContent = config.deviceId;

    // Pricing fields
    $('#price-bw-input').value = config.priceBW || 2;
    $('#price-color-input').value = config.priceColor || 10;

    // Setup navigation
    setupNavigation();

    // Setup event listeners
    setupEventListeners();

    // Setup offline detection
    setupOfflineDetection();

    // Load printers
    loadPrinters();

    // Connect to server
    connectToServer();
  }

  // ────── Navigation ──────
  function setupNavigation() {
    $$('.nav-item').forEach(item => {
      item.addEventListener('click', () => {
        const tab = item.dataset.tab;
        $$('.nav-item').forEach(n => n.classList.remove('active'));
        item.classList.add('active');
        $$('.tab-content').forEach(t => t.classList.remove('active'));
        $(`#tab-${tab}`).classList.add('active');
      });
    });
  }

  // ────── Offline Detection ──────
  function setupOfflineDetection() {
    // Browser-level online/offline events
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Check initial status
    if (!navigator.onLine) {
      handleOffline();
    }
  }

  function handleOffline() {
    if (!isOnline) return; // Already offline
    isOnline = false;
    console.log('⚠️ Internet connection lost');

    updateConnectionStatus('disconnected');
    showOfflineBanner();
    showToast('⚠️ Internet disconnected — queue paused', 'error');
  }

  function handleOnline() {
    if (isOnline) return; // Already online
    isOnline = true;
    console.log('✅ Internet connection restored');

    hideOfflineBanner();
    showToast('✅ Internet restored — reconnecting...', 'success');

    // Reconnect to server
    if (socket) {
      socket.connect();
    } else {
      connectToServer();
    }

    // Process any pending jobs that came in while offline
    processPendingQueue();
  }

  function showOfflineBanner() {
    if (offlineBanner) return;

    offlineBanner = document.createElement('div');
    offlineBanner.id = 'offline-banner';
    offlineBanner.innerHTML = `
      <div style="
        position: fixed;
        top: 36px;
        left: 0;
        right: 0;
        z-index: 5000;
        background: linear-gradient(135deg, #e17055 0%, #d63031 100%);
        color: white;
        padding: 10px 20px;
        font-size: 13px;
        font-weight: 600;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        animation: slideDown 0.3s ease;
      ">
        <span style="font-size: 16px;">⚠️</span>
        <span>No Internet Connection — Print queue is paused</span>
        <button onclick="this.closest('#offline-banner').querySelector('.retry-btn').click()" 
          style="
            background: rgba(255,255,255,0.2);
            border: 1px solid rgba(255,255,255,0.3);
            color: white;
            padding: 4px 12px;
            border-radius: 6px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            font-family: inherit;
          ">Retry</button>
        <button class="retry-btn" style="display:none;"></button>
      </div>
    `;

    // Setup retry button
    offlineBanner.querySelector('.retry-btn').addEventListener('click', () => {
      if (navigator.onLine) {
        handleOnline();
      } else {
        showToast('Still offline. Please check your connection.', 'error');
      }
    });

    // Add animation keyframe if not exists
    if (!document.querySelector('#offline-anim-style')) {
      const style = document.createElement('style');
      style.id = 'offline-anim-style';
      style.textContent = `
        @keyframes slideDown {
          from { transform: translateY(-100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
      `;
      document.head.appendChild(style);
    }

    document.body.appendChild(offlineBanner);
  }

  function hideOfflineBanner() {
    if (offlineBanner) {
      offlineBanner.remove();
      offlineBanner = null;
    }
  }

  function processPendingQueue() {
    if (pendingQueue.length === 0) return;

    console.log(`📋 Processing ${pendingQueue.length} pending jobs from offline queue`);
    pendingQueue.forEach(job => {
      showPrintModal(job);
    });
    pendingQueue = [];
  }

  // ────── WebSocket Connection ──────
  function connectToServer() {
    if (socket) {
      socket.disconnect();
    }

    updateConnectionStatus('connecting');

    // Load Socket.IO client dynamically
    const script = document.createElement('script');
    script.src = `${config.serverUrl}/socket.io/socket.io.js`;
    script.onload = () => {
      socket = io(config.serverUrl, {
        reconnection: true,
        reconnectionDelay: 2000,
        reconnectionAttempts: Infinity,
        timeout: 10000,
      });

      socket.on('connect', () => {
        console.log('Connected to server');
        isOnline = true;
        hideOfflineBanner();
        socket.emit('device:register', { deviceId: config.deviceId });
        updateConnectionStatus('connected');
        generateQRCode();
      });

      socket.on('device:registered', (data) => {
        console.log('Device registered:', data);
        showToast('Connected to server!', 'success');
      });

      socket.on('job:new', (data) => {
        console.log('New print job:', data);
        handleNewJob(data);
      });

      socket.on('disconnect', (reason) => {
        console.log('Disconnected from server:', reason);
        updateConnectionStatus('disconnected');

        // If server-side disconnect, the offline banner should show
        if (!navigator.onLine) {
          handleOffline();
        }
      });

      socket.on('connect_error', (err) => {
        console.error('Connection error:', err);
        updateConnectionStatus('disconnected');
      });

      // Reconnection events
      socket.on('reconnect', (attemptNumber) => {
        console.log(`Reconnected after ${attemptNumber} attempts`);
        isOnline = true;
        hideOfflineBanner();
        updateConnectionStatus('connected');
        showToast('Reconnected to server!', 'success');
        processPendingQueue();
      });

      socket.on('reconnect_attempt', (attemptNumber) => {
        console.log(`Reconnection attempt #${attemptNumber}`);
        updateConnectionStatus('connecting');
      });
    };

    script.onerror = () => {
      console.error('Failed to load Socket.IO client');
      updateConnectionStatus('disconnected');
      showToast('Failed to connect to server', 'error');
    };

    document.head.appendChild(script);
  }

  function updateConnectionStatus(status) {
    const statusEl = $('#connection-status');
    const dot = statusEl.querySelector('.status-dot');
    const text = statusEl.querySelector('span:last-child');
    const chip = $('#device-status-chip');
    const statConn = $('#stat-connection');

    switch (status) {
      case 'connected':
        dot.className = 'status-dot connected';
        text.textContent = 'Connected';
        chip.className = 'chip chip-online';
        chip.textContent = 'Online';
        statConn.textContent = 'Online';
        break;
      case 'connecting':
        dot.className = 'status-dot';
        dot.style.background = 'var(--accent-warning)';
        text.textContent = 'Connecting...';
        chip.className = 'chip chip-offline';
        chip.textContent = 'Connecting';
        statConn.textContent = '...';
        break;
      default:
        dot.className = 'status-dot disconnected';
        text.textContent = 'Disconnected';
        chip.className = 'chip chip-offline';
        chip.textContent = 'Offline';
        statConn.textContent = 'Offline';
    }
  }

  // ────── QR Code Generation ──────
  async function generateQRCode() {
    const container = $('#qr-container');
    const uploadUrl = `${config.serverUrl}/m/?device=${config.deviceId}`;

    try {
      const result = await window.ezPrint.generateQR(uploadUrl);
      if (result.success) {
        container.innerHTML = '';
        const img = document.createElement('img');
        img.src = result.dataUrl;
        img.alt = 'Scan to upload files';
        img.style.borderRadius = 'var(--radius-md)';
        container.appendChild(img);
      } else {
        container.innerHTML = '<div class="qr-placeholder"><span>QR Error</span></div>';
      }
    } catch (err) {
      console.error('QR generation error:', err);
      container.innerHTML = '<div class="qr-placeholder"><span>QR Error</span></div>';
    }
  }

  // ────── Print Job Handling ──────
  function handleNewJob(data) {
    const job = {
      ...data,
      status: 'queued',
      receivedAt: Date.now(),
    };

    jobs.unshift(job);
    totalJobsToday++;

    updateStats();
    updateQueueBadge();
    renderJobsList();

    // If offline, queue the job for later
    if (!isOnline || !socket?.connected) {
      pendingQueue.push(job);
      showToast(`⚠️ New job queued offline — Token #${job.tokenNumber || 'N/A'}`, 'info');
      return;
    }

    // Show print modal
    showPrintModal(job);

    // Play notification sound
    playNotificationSound();
  }

  function showPrintModal(job) {
    currentModalJob = job;
    const modal = $('#print-modal');
    const filesList = $('#modal-files-list');

    // Show token number badge
    const tokenBadge = $('#modal-token-badge');
    const tokenNumber = $('#modal-token-number');
    if (job.tokenNumber) {
      tokenNumber.textContent = `#${job.tokenNumber}`;
      tokenBadge.style.display = 'flex';
    } else {
      tokenBadge.style.display = 'none';
    }

    // Render files
    filesList.innerHTML = job.files.map(f => `
      <div class="modal-file-item">
        <span class="modal-file-icon">${getFileIcon(f.name)}</span>
        <span class="modal-file-name">${f.name}</span>
        <span class="modal-file-size">${formatSize(f.size)}</span>
      </div>
    `).join('');

    // Reset form fields
    $('#modal-copies').value = 1;
    $('#modal-total-pages').value = 0;
    $('#modal-print-type').value = 'bw';

    // Update price display
    updatePriceCalculation();

    modal.style.display = 'flex';

    // Play notification sound
    playNotificationSound();
  }

  function hidePrintModal() {
    $('#print-modal').style.display = 'none';
    currentModalJob = null;
  }

  // ────── Pricing Calculator ──────
  function updatePriceCalculation() {
    const totalPages = parseInt($('#modal-total-pages').value) || 0;
    const copies = parseInt($('#modal-copies').value) || 1;
    const printType = $('#modal-print-type').value;
    const rate = printType === 'color'
      ? (parseFloat(config.priceColor) || 10)
      : (parseFloat(config.priceBW) || 2);

    const totalPrice = totalPages * copies * rate;

    // Update summary
    $('#price-pages').textContent = totalPages;
    $('#price-copies').textContent = copies;
    $('#price-rate').textContent = `₹${rate}/${printType === 'color' ? 'color' : 'B/W'}`;
    $('#price-total').textContent = `₹${totalPrice.toFixed(0)}`;
  }

  // ────── Job Actions ──────
  async function acceptJob() {
    if (!currentModalJob) return;

    // Guard: check if connected before accepting
    if (!socket?.connected) {
      showToast('⚠️ Cannot accept — server is disconnected', 'error');
      return;
    }

    const jobId = currentModalJob.jobId;
    const copies = parseInt($('#modal-copies').value) || 1;
    const totalPages = parseInt($('#modal-total-pages').value) || 0;
    const printType = $('#modal-print-type').value;
    const printer = $('#modal-printer').value;

    const rate = printType === 'color'
      ? (parseFloat(config.priceColor) || 10)
      : (parseFloat(config.priceBW) || 2);
    const totalPrice = totalPages * copies * rate;

    console.log('Accepting job:', jobId);
    console.log('Files to download:', currentModalJob.files);

    // Emit accepted with pricing data
    socket.emit('job:accepted', { jobId, copies, totalPages, totalPrice });
    updateLocalJobStatus(jobId, 'accepted');

    // Store pricing on local job object
    const localJob = jobs.find(j => j.jobId === jobId);
    if (localJob) {
      localJob.totalPages = totalPages;
      localJob.totalPrice = totalPrice;
    }

    // Store reference before hiding modal (which sets currentModalJob to null)
    const tokenNumber = currentModalJob.tokenNumber;
    const filesToDownload = currentModalJob.files;
    
    hidePrintModal();
    showToast(`Job #${tokenNumber || jobId.slice(0, 8)} accepted — downloading files...`, 'info');

    // Now print
    socket.emit('job:printing', { jobId });
    updateLocalJobStatus(jobId, 'printing');

    try {
      // Download files first
      console.log('Starting file download...');
      showToast('Downloading files...', 'info');
      const downloadedFiles = await downloadJobFiles(jobId, filesToDownload);
      
      console.log('Downloaded files:', downloadedFiles);
      
      if (!downloadedFiles || downloadedFiles.length === 0) {
        throw new Error('Failed to download files');
      }

      showToast('Files downloaded, printing...', 'info');
      console.log('Starting print with files:', downloadedFiles);
      
      const result = await window.ezPrint.printFile({
        files: downloadedFiles,
        copies,
        printer,
      });

      console.log('Print result:', result);

      if (result.success) {
        socket.emit('job:completed', { jobId });
        updateLocalJobStatus(jobId, 'completed');
        completedJobsToday++;
        updateStats();
        showToast('Print job completed! ✅', 'success');
      } else {
        showToast(`Print failed: ${result.error}`, 'error');
        socket.emit('job:completed', { jobId });
        updateLocalJobStatus(jobId, 'completed');
      }
    } catch (err) {
      console.error('Print error:', err);
      console.error('Error stack:', err.stack);
      showToast(`Print error: ${err.message}`, 'error');
      socket.emit('job:completed', { jobId });
      updateLocalJobStatus(jobId, 'completed');
    }
  }

  // Download files from server
  async function downloadJobFiles(jobId, files) {
    console.log(`Downloading ${files.length} files for job ${jobId}`);
    const downloadedFiles = [];
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      console.log(`Downloading file ${i}: ${file.name}`);
      
      try {
        // Download file via server proxy (handles PocketBase auth internally)
        const downloadEndpoint = `${config.serverUrl}/api/download/${jobId}/${i}`;
        console.log('Downloading file from proxy:', downloadEndpoint);

        const fileResponse = await fetch(downloadEndpoint);
        console.log('File download response status:', fileResponse.status);

        if (!fileResponse.ok) {
          const errorText = await fileResponse.text();
          console.error('Download error response:', errorText);
          throw new Error(`Failed to download file: ${fileResponse.statusText}`);
        }

        const blob = await fileResponse.blob();
        console.log('Downloaded blob size:', blob.size);
        
        const arrayBuffer = await blob.arrayBuffer();
        console.log('Converted to array buffer, size:', arrayBuffer.byteLength);
        
        // Save to temp file
        console.log('Saving to temp file...');
        const tempPath = await window.ezPrint.saveTempFile({
          name: file.name,
          buffer: Array.from(new Uint8Array(arrayBuffer)),
        });
        console.log('Saved to temp file:', tempPath);

        downloadedFiles.push({
          name: file.name,
          path: tempPath,
          size: file.size,
          mimetype: file.mimetype,
        });
      } catch (err) {
        console.error(`Failed to download file ${file.name}:`, err);
        console.error('Error details:', err.message, err.stack);
        throw err;
      }
    }
    
    console.log('All files downloaded successfully:', downloadedFiles);
    return downloadedFiles;
  }

  function rejectJob() {
    if (!currentModalJob) return;

    if (!socket?.connected) {
      showToast('⚠️ Cannot reject — server is disconnected', 'error');
      return;
    }

    socket.emit('job:rejected', {
      jobId: currentModalJob.jobId,
      reason: 'Rejected by operator',
    });

    updateLocalJobStatus(currentModalJob.jobId, 'rejected');
    hidePrintModal();
    showToast('Print job rejected', 'error');
  }

  function updateLocalJobStatus(jobId, status) {
    const job = jobs.find(j => j.jobId === jobId);
    if (job) {
      job.status = status;
      renderJobsList();
      updateQueueBadge();
    }
  }

  // ────── UI Rendering ──────
  function renderJobsList() {
    const recentList = $('#recent-jobs-list');
    const queueList = $('#queue-jobs-list');

    if (jobs.length === 0) {
      const emptyHtml = `
        <div class="empty-state">
          <span class="empty-icon">📭</span>
          <p>No print jobs yet. Waiting for uploads...</p>
        </div>
      `;
      recentList.innerHTML = emptyHtml;
      queueList.innerHTML = emptyHtml;
      return;
    }

    const renderJob = (job) => {
      const tokenTag = job.tokenNumber
        ? `<span class="job-token">#${job.tokenNumber}</span>`
        : '';
      const priceTag = job.totalPrice
        ? `<span class="job-price">₹${job.totalPrice}</span>`
        : '';

      return `
        <div class="job-item">
          <span class="job-icon">${getStatusIcon(job.status)}</span>
          <div class="job-info">
            <div class="job-name">${tokenTag} ${job.files.map(f => f.name).join(', ')}</div>
            <div class="job-meta">${job.files.length} file(s) · ${formatTime(job.createdAt || job.receivedAt)} ${priceTag}</div>
          </div>
          <span class="job-status status-${job.status}">${job.status.toUpperCase()}</span>
        </div>
      `;
    };

    recentList.innerHTML = jobs.slice(0, 20).map(renderJob).join('');

    const queueJobs = jobs.filter(j => j.status === 'queued' || j.status === 'accepted');
    if (queueJobs.length === 0) {
      queueList.innerHTML = `
        <div class="empty-state">
          <span class="empty-icon">✅</span>
          <p>All caught up! No pending jobs.</p>
        </div>
      `;
    } else {
      queueList.innerHTML = queueJobs.map(renderJob).join('');
    }
  }

  function updateStats() {
    const pendingJobs = jobs.filter(j => j.status === 'queued' || j.status === 'accepted').length;
    $('#stat-total-jobs').textContent = totalJobsToday;
    $('#stat-pending-jobs').textContent = pendingJobs;
    $('#stat-completed-jobs').textContent = completedJobsToday;
  }

  function updateQueueBadge() {
    const badge = $('#queue-badge');
    const count = jobs.filter(j => j.status === 'queued' || j.status === 'accepted').length;
    if (count > 0) {
      badge.textContent = count;
      badge.style.display = 'inline';
    } else {
      badge.style.display = 'none';
    }
  }

  // ────── Printers ──────
  async function loadPrinters() {
    try {
      const printers = await window.ezPrint.getPrinters();
      const selects = ['#default-printer-select', '#color-printer-select', '#bw-printer-select', '#modal-printer'];

      selects.forEach(sel => {
        const select = $(sel);
        // Keep first option
        const firstOption = select.options[0];
        select.innerHTML = '';
        select.appendChild(firstOption);

        printers.forEach(p => {
          const opt = document.createElement('option');
          opt.value = p.name;
          opt.textContent = `${p.displayName}${p.isDefault ? ' (Default)' : ''}`;
          select.appendChild(opt);
        });
      });

      // Set saved values
      if (config.defaultPrinter) $('#default-printer-select').value = config.defaultPrinter;
      if (config.colorPrinter) $('#color-printer-select').value = config.colorPrinter;
      if (config.bwPrinter) $('#bw-printer-select').value = config.bwPrinter;
    } catch (err) {
      console.error('Failed to load printers:', err);
    }
  }

  // ────── Event Listeners ──────
  function setupEventListeners() {
    // Settings — save
    $('#save-settings-btn').addEventListener('click', async () => {
      const settings = {
        cafeName: $('#cafe-name-input').value,
        serverUrl: $('#server-url-input').value,
        defaultPrinter: $('#default-printer-select').value,
        colorPrinter: $('#color-printer-select').value,
        bwPrinter: $('#bw-printer-select').value,
        priceBW: parseFloat($('#price-bw-input').value) || 2,
        priceColor: parseFloat($('#price-color-input').value) || 10,
      };
      await window.ezPrint.saveSettings(settings);
      config = { ...config, ...settings };
      $('#cafe-name-display').textContent = settings.cafeName;
      showToast('Settings saved!', 'success');
    });

    $('#reconnect-btn').addEventListener('click', () => {
      config.serverUrl = $('#server-url-input').value;
      connectToServer();
    });

    // Print QR Poster
    $('#print-qr-btn').addEventListener('click', async () => {
      const qrImg = $('#qr-container img');
      if (!qrImg) { showToast('QR not ready yet', 'error'); return; }
      try {
        await window.ezPrint.printQrPoster({
          qrDataUrl: qrImg.src,
          deviceId: config.deviceId,
          cafeName: config.cafeName,
          serverUrl: config.serverUrl,
        });
      } catch (err) {
        showToast('Failed to print poster', 'error');
      }
    });

    $('#refresh-printers-btn').addEventListener('click', loadPrinters);

    $('#reset-device-btn').addEventListener('click', async () => {
      if (confirm('Are you sure? This will generate a new QR code.')) {
        const result = await window.ezPrint.resetDeviceId();
        config.deviceId = result.deviceId;
        $('#device-id-display').textContent = `Device ID: ${config.deviceId}`;
        $('#settings-device-id').textContent = config.deviceId;
        connectToServer();
        showToast('Device ID reset!', 'info');
      }
    });

    // Modal — Accept/Reject
    $('#modal-accept-btn').addEventListener('click', acceptJob);
    $('#modal-reject-btn').addEventListener('click', rejectJob);
    $('#modal-close-btn').addEventListener('click', hidePrintModal);

    // Modal — Pricing auto-calculate on input change
    $('#modal-total-pages').addEventListener('input', updatePriceCalculation);
    $('#modal-copies').addEventListener('input', updatePriceCalculation);
    $('#modal-print-type').addEventListener('change', updatePriceCalculation);
  }

  // ────── Utilities ──────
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

  function getStatusIcon(status) {
    const icons = {
      queued: '⏳', accepted: '✋',
      printing: '🖨️', completed: '✅', rejected: '❌',
    };
    return icons[status] || '📄';
  }

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function formatTime(ts) {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function showToast(message, type = 'info') {
    const container = $('#toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'toastOut 0.3s ease forwards';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  function playNotificationSound() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 800;
      gain.gain.value = 0.1;
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
      setTimeout(() => {
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.frequency.value = 1200;
        gain2.gain.value = 0.1;
        osc2.start();
        osc2.stop(ctx.currentTime + 0.15);
      }, 150);
    } catch (e) { /* ignore */ }
  }

  // ────── Start ──────
  document.addEventListener('DOMContentLoaded', init);
})();


