/**
 * ezPrint Desktop App — Main Process
 * Electron main process managing the window, QR code,
 * WebSocket connection, and system printing.
 */

const { app, BrowserWindow, ipcMain, dialog, Tray, Menu, nativeImage, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const Store = require('electron-store');

const store = new Store();

let mainWindow = null;
let tray = null;
let isQuitting = false;

// Generate or retrieve persistent device ID
function getDeviceId() {
  let deviceId = store.get('deviceId');
  if (!deviceId) {
    deviceId = uuidv4();
    store.set('deviceId', deviceId);
  }
  return deviceId;
}

// Get server URL from store or use default
function getServerUrl() {
  return store.get('serverUrl', 'https://api.palojori.in');
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 700,
    minWidth: 750,
    minHeight: 600,
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#0a0a0f',
      symbolColor: '#e0e0e0',
      height: 36,
    },
    backgroundColor: '#0a0a0f',
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function createTray() {
  // Create a simple tray icon
  const icon = nativeImage.createEmpty();
  tray = new Tray(icon);

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show ezPrint',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      },
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setToolTip('ezPrint - Scan to Print');
  tray.setContextMenu(contextMenu);

  tray.on('click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

// ────── IPC Handlers ──────

// Get device configuration
ipcMain.handle('get-config', () => {
  return {
    deviceId: getDeviceId(),
    serverUrl: getServerUrl(),
    defaultPrinter: store.get('defaultPrinter', ''),
    colorPrinter: store.get('colorPrinter', ''),
    bwPrinter: store.get('bwPrinter', ''),
    cafeName: store.get('cafeName', 'My Cyber Cafe'),
    priceBW: store.get('priceBW', 2),
    priceColor: store.get('priceColor', 10),
  };
});

// Generate QR code as data URL (using local npm package, not CDN)
ipcMain.handle('generate-qr', async (event, text) => {
  try {
    const QRCode = require('qrcode');
    const dataUrl = await QRCode.toDataURL(text, {
      width: 220,
      margin: 2,
      color: {
        dark: '#f0f0f5',
        light: '#1a1a2e',
      },
      errorCorrectionLevel: 'H',
    });
    return { success: true, dataUrl };
  } catch (error) {
    console.error('QR generation error:', error);
    return { success: false, error: error.message };
  }
});

// Save settings
ipcMain.handle('save-settings', (event, settings) => {
  if (settings.serverUrl) store.set('serverUrl', settings.serverUrl);
  if (settings.defaultPrinter !== undefined) store.set('defaultPrinter', settings.defaultPrinter);
  if (settings.colorPrinter !== undefined) store.set('colorPrinter', settings.colorPrinter);
  if (settings.bwPrinter !== undefined) store.set('bwPrinter', settings.bwPrinter);
  if (settings.cafeName) store.set('cafeName', settings.cafeName);
  if (settings.priceBW !== undefined) store.set('priceBW', parseFloat(settings.priceBW) || 2);
  if (settings.priceColor !== undefined) store.set('priceColor', parseFloat(settings.priceColor) || 10);
  return { success: true };
});

// Get system printers
ipcMain.handle('get-printers', async () => {
  try {
    const win = BrowserWindow.getAllWindows()[0];
    if (win) {
      const printers = await win.webContents.getPrintersAsync();
      return printers.map(p => ({
        name: p.name,
        displayName: p.displayName || p.name,
        isDefault: p.isDefault,
        status: p.status,
      }));
    }
    return [];
  } catch (error) {
    console.error('Error getting printers:', error);
    return [];
  }
});

// Save temp file from blob
ipcMain.handle('save-temp-file', async (event, { name, buffer }) => {
  try {
    const os = require('os');
    const crypto = require('crypto');
    const tempDir = os.tmpdir();
    const randomName = crypto.randomBytes(8).toString('hex');
    const ext = path.extname(name);
    const tempPath = path.join(tempDir, `ezprint_${randomName}${ext}`);
    
    // Convert array to buffer
    const buf = Buffer.from(buffer);
    fs.writeFileSync(tempPath, buf);
    
    console.log(`Saved temp file: ${tempPath} (${buf.length} bytes)`);
    return tempPath;
  } catch (error) {
    console.error('Save temp file error:', error);
    throw error;
  }
});

// Print a file
ipcMain.handle('print-file', async (event, jobData) => {
  try {
    const printerName = jobData.printer || store.get('defaultPrinter', '');
    const copies = jobData.copies || 1;

    for (const file of jobData.files) {
      const filePath = file.path;
      const ext = path.extname(filePath).toLowerCase();

      if (ext === '.pdf') {
        // Use pdf-to-printer for PDFs (Windows native)
        try {
          const { print } = require('pdf-to-printer');
          const opts = {};
          if (printerName) opts.printer = printerName;
          if (copies > 1) opts.copies = copies;
          await print(filePath, opts);
        } catch (pdfErr) {
          console.error('pdf-to-printer failed, falling back to shell:', pdfErr.message);
          // Fallback: use ShellExecute "print" verb
          await shell.openPath(filePath);
        }
      } else if (['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) {
        // Print images via a hidden BrowserWindow
        await printImageFile(filePath, printerName, copies);
      } else {
        // For DOC, DOCX, TXT, etc. — open with system default to allow printing
        // The OS "print" verb will handle this
        const { exec } = require('child_process');
        await new Promise((resolve, reject) => {
          // Windows: use PowerShell Start-Process -Verb Print
          const cmd = `Start-Process -FilePath "${filePath}" -Verb Print`;
          exec(`powershell -Command "${cmd}"`, (err) => {
            if (err) {
              console.error(`Shell print failed for ${file.name}:`, err.message);
              // Non-fatal: still resolve so other files continue
            }
            resolve();
          });
        });
      }
    }

    return { success: true };
  } catch (error) {
    console.error('Print error:', error);
    return { success: false, error: error.message };
  }
});

// Helper: Print image files using a hidden BrowserWindow
function printImageFile(imagePath, printerName, copies) {
  return new Promise((resolve) => {
    const printWin = new BrowserWindow({
      show: false,
      width: 800,
      height: 600,
      webPreferences: { contextIsolation: true },
    });

    const imgSrc = `file:///${imagePath.replace(/\\/g, '/')}`;
    printWin.loadURL(`data:text/html,<html><body style="margin:0;display:flex;justify-content:center;align-items:center;height:100vh"><img src="${encodeURI(imgSrc)}" style="max-width:100%;max-height:100%"/></body></html>`);

    printWin.webContents.on('did-finish-load', () => {
      const printOpts = { silent: true, copies };
      if (printerName) printOpts.deviceName = printerName;

      printWin.webContents.print(printOpts, (success, failureReason) => {
        if (!success) console.error('Image print failed:', failureReason);
        printWin.close();
        resolve();
      });
    });
  });
}

// Reset device ID
ipcMain.handle('reset-device-id', () => {
  const newId = uuidv4();
  store.set('deviceId', newId);
  return { deviceId: newId };
});

// Print QR poster
ipcMain.handle('print-qr-poster', async (event, { qrDataUrl, deviceId, cafeName, serverUrl }) => {
  const posterWin = new BrowserWindow({
    show: false,
    width: 794,
    height: 1123,
    webPreferences: { contextIsolation: true },
  });

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  @page { size: A4; margin: 0; }
  body {
    width: 794px; height: 1123px;
    font-family: 'Segoe UI', Arial, sans-serif;
    background: #fff;
    display: flex; flex-direction: column; align-items: center;
    justify-content: center; padding: 40px;
  }
  .header { text-align: center; margin-bottom: 24px; }
  .logo-row { display: flex; align-items: center; justify-content: center; gap: 12px; margin-bottom: 8px; }
  .logo-text { font-size: 36px; font-weight: 800; color: #4f46e5; letter-spacing: -1px; }
  .tagline { font-size: 14px; color: #64748b; font-weight: 500; }
  .qr-box {
    background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
    border-radius: 24px; padding: 28px;
    display: flex; flex-direction: column; align-items: center;
    box-shadow: 0 20px 60px rgba(79,70,229,0.3);
    margin-bottom: 28px;
  }
  .qr-box img { width: 260px; height: 260px; border-radius: 12px; background: white; padding: 8px; }
  .scan-text { color: white; font-size: 18px; font-weight: 700; margin-top: 16px; letter-spacing: 0.5px; }
  .scan-sub { color: rgba(255,255,255,0.8); font-size: 13px; margin-top: 4px; }
  .steps {
    width: 100%; background: #f8fafc; border-radius: 16px;
    padding: 24px 28px; margin-bottom: 24px;
    border: 1px solid #e2e8f0;
  }
  .steps-title { font-size: 15px; font-weight: 700; color: #1e293b; margin-bottom: 16px; text-align: center; }
  .step-row { display: flex; align-items: center; gap: 14px; margin-bottom: 12px; }
  .step-num {
    width: 32px; height: 32px; border-radius: 50%;
    background: #4f46e5; color: white;
    font-size: 14px; font-weight: 700;
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
  }
  .step-text { font-size: 14px; color: #334155; font-weight: 500; }
  .step-text strong { color: #1e293b; }
  .cafe-info { text-align: center; }
  .cafe-name { font-size: 20px; font-weight: 800; color: #1e293b; }
  .cafe-sub { font-size: 12px; color: #94a3b8; margin-top: 4px; }
  .divider { width: 60px; height: 3px; background: linear-gradient(90deg,#4f46e5,#7c3aed); border-radius: 2px; margin: 16px auto; }
  .footer-note { font-size: 11px; color: #cbd5e1; text-align: center; margin-top: 20px; }
</style>
</head>
<body>
  <div class="header">
    <div class="logo-row">
      <span class="logo-text">ezPrint</span>
    </div>
    <div class="tagline">Smart Cloud Printing for Cyber Cafes</div>
  </div>

  <div class="qr-box">
    <img src="${qrDataUrl}" alt="QR Code" />
    <div class="scan-text">📱 Scan to Upload & Print</div>
    <div class="scan-sub">Use your phone camera — no app needed</div>
  </div>

  <div class="steps">
    <div class="steps-title">How it works</div>
    <div class="step-row">
      <div class="step-num">1</div>
      <div class="step-text"><strong>Scan</strong> the QR code with your phone camera</div>
    </div>
    <div class="step-row">
      <div class="step-num">2</div>
      <div class="step-text"><strong>Upload</strong> your files (PDF, Word, Images, etc.)</div>
    </div>
    <div class="step-row">
      <div class="step-num">3</div>
      <div class="step-text"><strong>Get a token number</strong> and track your print live</div>
    </div>
    <div class="step-row">
      <div class="step-num">4</div>
      <div class="step-text"><strong>Collect</strong> your printout when notified ✅</div>
    </div>
  </div>

  <div class="cafe-info">
    <div class="cafe-name">${cafeName || 'Cyber Cafe'}</div>
    <div class="divider"></div>
    <div class="cafe-sub">Powered by ezPrint · poddarsolutions.com</div>
  </div>

  <div class="footer-note">No pen drive needed · Files auto-deleted after printing · 100% secure</div>
</body>
</html>`;

  posterWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);

  await new Promise((resolve) => posterWin.webContents.on('did-finish-load', resolve));

  await new Promise((resolve) => {
    posterWin.webContents.print(
      { silent: false, printBackground: true },
      () => { posterWin.close(); resolve(); }
    );
  });

  return { success: true };
});

// ────── App Lifecycle ──────

app.whenReady().then(() => {
  createWindow();
  // createTray(); // Uncomment if you want tray icon

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
