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
  return store.get('serverUrl', 'http://localhost:3001');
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
