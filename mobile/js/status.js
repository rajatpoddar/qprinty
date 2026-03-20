/**
 * ezPrint Mobile — Real-Time Status Tracking
 * Connects via WebSocket to track print job progress.
 * Enhanced with localStorage session persistence and session cleanup.
 */

(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);

  const STATUS_STEPS = ['uploaded', 'queued', 'printing', 'completed'];
  const STATUS_EMOJIS = {
    uploaded: '📤',
    queued: '⏳',
    accepted: '✋',
    printing: '🖨️',
    completed: '✅',
    rejected: '❌',
  };
  const STATUS_MESSAGES = {
    uploaded: 'Your files have been uploaded! Waiting for the print operator...',
    queued: 'Your job is in the print queue.',
    accepted: 'The operator has accepted your print job!',
    printing: 'Your document is being printed right now...',
    completed: 'Your document has been printed! Pick it up at the counter. 🎉',
    rejected: 'Your print job was rejected by the operator.',
  };

  let socket = null;
  let currentJobId = null;
  let currentTokenNumber = '';

  /**
   * Initialize status tracking with upload response data.
   */
  function init(serverUrl, uploadResponse) {
    currentJobId = uploadResponse.jobId;
    currentTokenNumber = uploadResponse.tokenNumber || '';

    // Show status section
    const statusSection = $('#status-section');
    statusSection.style.display = 'block';

    // Set job ID display
    if (currentTokenNumber) {
      $('#status-job-id').textContent = `Token #${currentTokenNumber}`;
    } else {
      $('#status-job-id').textContent = `Job: ${currentJobId.slice(0, 8)}...`;
    }

    // Show token number badge
    if (currentTokenNumber) {
      const tokenContainer = $('#token-badge-container');
      const tokenNumber = $('#status-token-number');
      tokenNumber.textContent = `#${currentTokenNumber}`;
      tokenContainer.style.display = 'block';
    }

    // If restored session has status info, apply it
    if (uploadResponse.status && uploadResponse.status !== 'queued') {
      updateStatusUI(uploadResponse.status, uploadResponse.queuePosition || 0);
    } else {
      // Set initial status
      updateStatusUI('queued', uploadResponse.queuePosition);
    }

    // Render file list
    renderStatusFiles(uploadResponse);

    // Setup upload more button
    $('#upload-more-btn').addEventListener('click', () => {
      // Clear session before reloading
      if (window.ezPrintUpload && window.ezPrintUpload.clearSession) {
        window.ezPrintUpload.clearSession();
      }
      window.location.reload();
    });

    // Connect WebSocket for real-time updates
    connectSocket(serverUrl);
  }

  /**
   * Connect to Socket.IO for real-time status updates.
   */
  function connectSocket(serverUrl) {
    // Load Socket.IO client
    const script = document.createElement('script');
    script.src = `${serverUrl}/socket.io/socket.io.js`;
    script.onload = () => {
      socket = io(serverUrl, {
        reconnection: true,
        reconnectionDelay: 2000,
        reconnectionAttempts: 20,
        timeout: 10000,
      });

      socket.on('connect', () => {
        console.log('Status socket connected');
        socket.emit('mobile:track', { jobId: currentJobId });
      });

      socket.on('job:status', (data) => {
        console.log('Status update:', data);

        // Update token number if available from server
        if (data.tokenNumber) {
          currentTokenNumber = data.tokenNumber;
          const tokenContainer = $('#token-badge-container');
          const tokenNumber = $('#status-token-number');
          tokenNumber.textContent = `#${data.tokenNumber}`;
          tokenContainer.style.display = 'block';
          $('#status-job-id').textContent = `Token #${data.tokenNumber}`;

          // Update session in localStorage with token
          if (window.ezPrintUpload && window.ezPrintUpload.saveSession) {
            window.ezPrintUpload.saveSession(currentJobId, null, data.tokenNumber, 0);
          }
        }

        // Show pricing when accepted
        if (data.totalPrice && data.totalPrice > 0) {
          showPriceDisplay(data.totalPrice, data.totalPages || 0);
        }

        updateStatusUI(data.status, data.queuePosition, data.message);

        // Clear session when job is terminal
        if (data.status === 'completed' || data.status === 'rejected') {
          setTimeout(() => {
            if (window.ezPrintUpload && window.ezPrintUpload.clearSession) {
              window.ezPrintUpload.clearSession();
            }
          }, 5000); // Wait 5s so user sees the final status
        }
      });

      socket.on('job:error', (data) => {
        console.log('Job error:', data);
        // Job not found — clear session
        if (window.ezPrintUpload && window.ezPrintUpload.clearSession) {
          window.ezPrintUpload.clearSession();
        }
        if (window.ezPrintUpload) {
          window.ezPrintUpload.showError(data.message || 'Job not found');
        }
      });

      socket.on('disconnect', () => {
        console.log('Status socket disconnected');
      });
    };

    script.onerror = () => {
      console.error('Failed to load Socket.IO for status');
      pollingFallback(serverUrl);
    };

    document.head.appendChild(script);
  }

  /**
   * Fallback to polling if WebSocket fails.
   */
  function pollingFallback(serverUrl) {
    const poll = async () => {
      try {
        const res = await fetch(`${serverUrl}/api/job/${currentJobId}`);
        if (res.ok) {
          const data = await res.json();

          // Update token number from polling
          if (data.tokenNumber) {
            currentTokenNumber = data.tokenNumber;
            const tokenContainer = $('#token-badge-container');
            const tokenNumber = $('#status-token-number');
            tokenNumber.textContent = `#${data.tokenNumber}`;
            tokenContainer.style.display = 'block';
            $('#status-job-id').textContent = `Token #${data.tokenNumber}`;
          }

          // Show pricing from polling
          if (data.totalPrice && data.totalPrice > 0) {
            showPriceDisplay(data.totalPrice, data.totalPages || 0);
          }

          updateStatusUI(data.status, data.queuePosition);

          // Clear session on terminal states
          if (data.status === 'completed' || data.status === 'rejected') {
            if (window.ezPrintUpload && window.ezPrintUpload.clearSession) {
              window.ezPrintUpload.clearSession();
            }
          }
        } else {
          // Job not found — clear session
          if (window.ezPrintUpload && window.ezPrintUpload.clearSession) {
            window.ezPrintUpload.clearSession();
          }
        }
      } catch (err) {
        console.error('Polling error:', err);
      }
    };

    // Poll every 3 seconds
    const interval = setInterval(poll, 3000);

    // Stop polling after 15 minutes
    setTimeout(() => clearInterval(interval), 15 * 60 * 1000);
  }

  /**
   * Show the price display with animation.
   */
  function showPriceDisplay(totalPrice, totalPages) {
    const priceDisplay = $('#mobile-price-display');
    const priceValue = $('#mobile-price-value');
    const pricePages = $('#mobile-price-pages');

    priceValue.textContent = `₹${totalPrice}`;
    pricePages.textContent = `${totalPages} page${totalPages !== 1 ? 's' : ''}`;
    priceDisplay.style.display = 'block';
  }

  /**
   * Update the status UI based on current job status.
   */
  function updateStatusUI(status, queuePosition, message) {
    // Map 'accepted' to 'queued' step for UI purposes
    const stepStatus = status === 'accepted' ? 'queued' : status;
    const stepIndex = STATUS_STEPS.indexOf(stepStatus);

    // Update timeline
    STATUS_STEPS.forEach((step, i) => {
      const el = $(`#step-${step}`);
      el.classList.remove('active', 'completed');

      if (i < stepIndex) {
        el.classList.add('completed');
      } else if (i === stepIndex) {
        el.classList.add('active');
      }
    });

    // Update queue position text
    if (status === 'queued' && queuePosition > 0) {
      $('#queue-position-text').textContent = `Position ${queuePosition} in queue`;
    } else if (status === 'accepted') {
      $('#queue-position-text').textContent = 'Accepted by operator!';
    }

    // Update status message
    $('#status-emoji').textContent = STATUS_EMOJIS[status] || '📄';
    $('#status-text').textContent = message || STATUS_MESSAGES[status] || 'Processing...';

    // Add completed/rejected classes
    const statusSection = $('#status-section');
    statusSection.classList.remove('status-completed', 'status-rejected');
    if (status === 'completed') {
      statusSection.classList.add('status-completed');
      celebrateCompletion();
    } else if (status === 'rejected') {
      statusSection.classList.add('status-rejected');
    }
  }

  /**
   * Render the files in the status view.
   */
  function renderStatusFiles(uploadResponse) {
    const container = $('#status-files');
    const tokenDisplay = currentTokenNumber ? ` · Token #${currentTokenNumber}` : '';

    container.innerHTML = `
      <div class="status-file-item">
        <span class="status-file-icon">📦</span>
        <span class="status-file-name">${uploadResponse.fileCount} file(s) uploaded</span>
        <span class="status-file-size">Job #${uploadResponse.jobId.slice(0, 8)}${tokenDisplay}</span>
      </div>
    `;
  }

  /**
   * Simple celebration effect on completion.
   */
  function celebrateCompletion() {
    const emojis = ['🎉', '✨', '🎊', '🖨️', '✅'];
    for (let i = 0; i < 12; i++) {
      setTimeout(() => {
        const particle = document.createElement('div');
        particle.textContent = emojis[Math.floor(Math.random() * emojis.length)];
        particle.style.cssText = `
          position: fixed;
          font-size: ${20 + Math.random() * 20}px;
          left: ${Math.random() * 100}vw;
          top: -30px;
          z-index: 9999;
          pointer-events: none;
          animation: confettiFall ${2 + Math.random() * 2}s ease-out forwards;
        `;
        document.body.appendChild(particle);
        setTimeout(() => particle.remove(), 4000);
      }, i * 100);
    }

    // Add confetti animation if not exists
    if (!document.querySelector('#confetti-style')) {
      const style = document.createElement('style');
      style.id = 'confetti-style';
      style.textContent = `
        @keyframes confettiFall {
          0% { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
        }
      `;
      document.head.appendChild(style);
    }
  }

  // ── Expose ──
  window.ezPrintStatus = { init };
})();
