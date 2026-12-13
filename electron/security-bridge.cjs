/**
 * Electron Security Bridge & Anti-Tampering Engine
 * Implements DevTools disabling, debugger detection, and process monitoring
 */

const { app, globalShortcut, BrowserWindow } = require('electron');
const net = require('net');

/**
 * Configure electron security defaults
 */
function applySecurityPolicies(win) {
  if (!win) return;

  // 1. Disable DevTools in production
  if (process.env.NODE_ENV === 'production' || app.isPackaged) {
    win.webContents.on('devtools-opened', () => {
      console.warn('⚠️ [Security]: DevTools opening attempt detected in production! Closing DevTools...');
      win.webContents.closeDevTools();
    });

    // Block keyboard shortcuts for DevTools
    win.webContents.on('before-input-event', (event, input) => {
      // F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C
      if (
        input.key === 'F12' ||
        (input.control && input.shift && ['I', 'J', 'C'].includes(input.key.toUpperCase()))
      ) {
        event.preventDefault();
      }
    });
  }

  // 2. Prevent navigation to unauthorized external domains & dangerous protocols
  win.webContents.on('will-navigate', (event, url) => {
    try {
      if (url.startsWith('javascript:') || url.startsWith('vbscript:')) {
        console.warn(`🚨 [Security]: Blocked execution of dangerous protocol URL: ${url}`);
        event.preventDefault();
        return;
      }
      if (url.startsWith('data:')) {
        console.warn(`🚨 [Security]: Blocked execution of dangerous data URL: ${url}`);
        event.preventDefault();
        return;
      }
      const parsed = new URL(url);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        event.preventDefault();
        return;
      }
      const host = parsed.hostname.toLowerCase();
      const isPrivateLan = net.isIP(host) === 4 && (
        host.startsWith('10.') ||
        host.startsWith('192.168.') ||
        (() => { const octets = host.split('.').map(Number); return octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31; })()
      );
      const isAllowedCloudHost = host === 'accounts.google.com' || host.endsWith('.google.com') ||
        host === 'firebase.google.com' || host.endsWith('.firebaseio.com') || host.endsWith('.googleapis.com');
      const isAllowed = host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || isPrivateLan || isAllowedCloudHost;
      if (!isAllowed) {
        console.warn(`⚠️ [Security]: Blocked navigation to external URL: ${url}`);
        event.preventDefault();
      }
    } catch (e) {
      if (!url.startsWith('file://') && !url.startsWith('http://localhost') && !url.startsWith('http://127.0.0.1')) {
        event.preventDefault();
      }
    }
  });

  // 3. Prevent new window creation
  win.webContents.setWindowOpenHandler(({ url }) => {
    console.warn(`⚠️ [Security]: Prevented new popup window for URL: ${url}`);
    return { action: 'deny' };
  });
}

/**
 * Periodically monitor runtime integrity and anti-debugging
 */
function startAntiDebugMonitor(win) {
  // Anti-debug check disabled to prevent renderer thread freezing in standalone desktop executable
}

module.exports = {
  applySecurityPolicies,
  startAntiDebugMonitor
};
