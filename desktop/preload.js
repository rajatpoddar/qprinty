/**
 * ezPrint Desktop App — Preload Script
 * Exposes a secure API to the renderer process.
 */

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ezPrint', {
  // Configuration
  getConfig: () => ipcRenderer.invoke('get-config'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  resetDeviceId: () => ipcRenderer.invoke('reset-device-id'),

  // QR Code
  generateQR: (text) => ipcRenderer.invoke('generate-qr', text),

  // Printers
  getPrinters: () => ipcRenderer.invoke('get-printers'),

  // Printing
  printFile: (jobData) => ipcRenderer.invoke('print-file', jobData),
  saveTempFile: (data) => ipcRenderer.invoke('save-temp-file', data),

  // Print QR Poster
  printQrPoster: (data) => ipcRenderer.invoke('print-qr-poster', data),

  // Event forwarding from main process
  onPrintJob: (callback) => {
    ipcRenderer.on('print-job', (event, data) => callback(data));
  },
});
