const { app, BrowserWindow, dialog, ipcMain, session, globalShortcut, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const dgram = require('dgram');
const crypto = require('crypto');
const { execSync } = require('child_process');
const { applySecurityPolicies, startAntiDebugMonitor } = require('./security-bridge.cjs');

// Set up production environment flags
process.env.NODE_ENV = 'production';
process.env.PORT = process.env.PORT || '3000';
const appRootDir = app.isPackaged ? app.getAppPath() : path.resolve(__dirname, '..');
process.env.APP_ROOT = appRootDir;

// Determine storage location for database, media & user documents (outside ASAR & inside application folder)
const exeDir = process.env.PORTABLE_EXECUTABLE_DIR || (app.isPackaged ? path.dirname(process.execPath) : path.resolve(__dirname, '..'));
let targetDataDir = null;
let targetUploadsDir = null;
let targetKhairatDir = null;

if (exeDir) {
  try {
    const candidateKhairatDir = path.join(exeDir, 'خيرات_الرافدين');
    const candidateDataDir = path.join(candidateKhairatDir, 'قواعد_البيانات_والنسخ_الاحتياطية');
    const candidateUploadsDir = path.join(candidateKhairatDir, 'الصور_والتوثيقات');
    const candidateReportsDir = path.join(candidateKhairatDir, 'التقارير_المصدرة');
    const candidateNotifsDir = path.join(candidateKhairatDir, 'الإشعارات_والتنبيهات');

    if (!fs.existsSync(candidateKhairatDir)) fs.mkdirSync(candidateKhairatDir, { recursive: true });
    if (!fs.existsSync(candidateDataDir)) fs.mkdirSync(candidateDataDir, { recursive: true });
    if (!fs.existsSync(candidateUploadsDir)) fs.mkdirSync(candidateUploadsDir, { recursive: true });
    if (!fs.existsSync(candidateReportsDir)) fs.mkdirSync(candidateReportsDir, { recursive: true });
    if (!fs.existsSync(candidateNotifsDir)) fs.mkdirSync(candidateNotifsDir, { recursive: true });

    // Verify write permissions to ensure application folder is usable
    const testFile = path.join(candidateKhairatDir, '.test_write');
    fs.writeFileSync(testFile, 'ok', 'utf8');
    fs.unlinkSync(testFile);

    targetKhairatDir = candidateKhairatDir;
    targetDataDir = candidateDataDir;
    targetUploadsDir = candidateUploadsDir;
    console.log("âœ” Master Khairat folder bound within application directory:", targetKhairatDir);
  } catch (err) {
    console.warn("âš ï¸ Application directory not directly writable, falling back to userData directory:", err.message);
    targetDataDir = null;
    targetUploadsDir = null;
    targetKhairatDir = null;
  }
}

if (!targetDataDir) {
  const userDataDir = app.getPath('userData');
  let documentsDir;
  try {
    documentsDir = app.getPath('documents');
  } catch (e) {
    documentsDir = userDataDir;
  }
  targetKhairatDir = path.join(documentsDir || userDataDir, 'خيرات_الرافدين');
  targetDataDir = path.join(targetKhairatDir, 'قواعد_البيانات_والنسخ_الاحتياطية');
  targetUploadsDir = path.join(targetKhairatDir, 'الصور_والتوثيقات');

  try {
    if (!fs.existsSync(targetKhairatDir)) fs.mkdirSync(targetKhairatDir, { recursive: true });
    if (!fs.existsSync(targetDataDir)) fs.mkdirSync(targetDataDir, { recursive: true });
    if (!fs.existsSync(targetUploadsDir)) fs.mkdirSync(targetUploadsDir, { recursive: true });
    if (!fs.existsSync(path.join(targetKhairatDir, 'التقارير_المصدرة'))) fs.mkdirSync(path.join(targetKhairatDir, 'التقارير_المصدرة'), { recursive: true });
    if (!fs.existsSync(path.join(targetKhairatDir, 'الإشعارات_والتنبيهات'))) fs.mkdirSync(path.join(targetKhairatDir, 'الإشعارات_والتنبيهات'), { recursive: true });
  } catch (e) {
    console.error("Error creating directories:", e);
  }
}

process.env.DATA_DIR = targetDataDir;
process.env.UPLOADS_DIR = targetUploadsDir;
process.env.KHAIRAT_DIR = targetKhairatDir;

// Pre-seed local database if new installation or migrated
try {
  const destSqlite = path.join(targetDataDir, 'local_db.sqlite');
  if (!fs.existsSync(destSqlite)) {
    const candidateSqlites = [
      path.join(appRootDir, 'local_db.sqlite'),
      path.join(process.cwd(), 'local_db.sqlite'),
      path.join(targetKhairatDir, 'قواعد_البيانات_والنسخ_الاحتياطية', 'local_db.sqlite'),
    ];
    for (const src of candidateSqlites) {
      if (src && fs.existsSync(src) && fs.statSync(src).size > 0) {
        try { fs.copyFileSync(src, destSqlite); break; } catch (e) {}
      }
    }
  }
  const destJson = path.join(targetDataDir, 'local_db.json');
  if (!fs.existsSync(destJson)) {
    const candidateJsons = [
      path.join(appRootDir, 'local_db.json'),
      path.join(process.cwd(), 'local_db.json'),
    ];
    for (const src of candidateJsons) {
      if (src && fs.existsSync(src)) {
        try { fs.copyFileSync(src, destJson); break; } catch (e) {}
      }
    }
  }
} catch (seedErr) {
  console.warn("Notice pre-seeding database in electron:", seedErr.message);
}

// Generate or load persistent admin secret if not explicitly configured
const adminSecretFile = path.join(process.env.DATA_DIR, '.admin_secret');
if (!process.env.ADMIN_SECRET_KEY) {
  if (fs.existsSync(adminSecretFile)) {
    try {
      process.env.ADMIN_SECRET_KEY = fs.readFileSync(adminSecretFile, 'utf8').trim();
    } catch (e) {}
  }
  if (!process.env.ADMIN_SECRET_KEY) {
    process.env.ADMIN_SECRET_KEY = crypto.randomBytes(32).toString('hex');
    try {
      fs.writeFileSync(adminSecretFile, process.env.ADMIN_SECRET_KEY, { encoding: 'utf8', mode: 0o600 });
    } catch (e) {}
  }
}

// Helper function to log error messages to file
function logErrorToFile(errMsg) {
  try {
    const logPath = path.join(process.env.DATA_DIR, 'server_error.log');
    const time = new Date().toISOString();
    fs.appendFileSync(logPath, `[${time}] ${errMsg}\n\n`);
  } catch (e) {}
}

// Start embedded Express Server from dist/server.cjs or built-in fallback HTTP server
let serverStarted = false;
let serverErrorDetails = null;

try {
  const serverPath = path.join(appRootDir, 'dist', 'server.cjs');
  if (fs.existsSync(serverPath)) {
    require(serverPath);
    serverStarted = true;
    console.log("âœ… Embedded server loaded successfully from:", serverPath);
  } else {
    serverErrorDetails = "Ù…Ù„Ù Ø§Ù„Ø³ÙŠØ±ÙØ± ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯ ÙÙŠ: " + serverPath;
    console.error("âŒ " + serverErrorDetails);
    logErrorToFile(serverErrorDetails);
  }
} catch (err) {
  serverErrorDetails = err.stack || err.message || String(err);
  console.error("âŒ Failed to start embedded server from server.cjs:", err);
  logErrorToFile("Failed to start embedded server:\n" + serverErrorDetails);
}

// Built-in Pure Node HTTP Server Fallback to guarantee port 3000 is always listening on 0.0.0.0
const http = require('http');
if (!serverStarted) {
  try {
    const fallbackServer = http.createServer(async (req, res) => {
      // Set CORS headers
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-secret, x-session-token, x-idempotency-key, x-session-id');
      
      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost:3000'}`);
      const pathname = parsedUrl.pathname;

      if (pathname === '/api/health' || pathname === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok', mode: 'electron-fallback' }));
        return;
      }

      if (pathname === '/api/network-info') {
        const net = await getHostNetworkInfo();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(net));
        return;
      }

      // SEC / DATA INTEGRITY: Disallow silent split-brain json_store.json fallback
      // If the main Express SQLite server failed to start, report explicit 503 Service Unavailable
      if (pathname.startsWith('/api/db/')) {
        res.writeHead(503, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ 
          success: false, 
          error: 'Ø®Ø§Ø¯Ù… Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ SQLite Ù„Ù… ÙŠØ¨Ø¯Ø£ Ø¨Ø´ÙƒÙ„ ØµØ­ÙŠØ­. ÙŠØ±Ø¬Ù‰ Ù…Ø±Ø§Ø¬Ø¹Ø© server_error.log.',
          details: serverErrorDetails 
        }));
        return;
      }

      // Static file serving from dist
      const distDir = path.join(appRootDir, 'dist');
      let filePath = path.join(distDir, pathname === '/' ? 'index.html' : pathname);

      // Security check: ensure filePath is within distDir
      if (!filePath.startsWith(distDir)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath).toLowerCase();
        const mimeTypes = {
          '.html': 'text/html; charset=utf-8',
          '.js': 'text/javascript',
          '.css': 'text/css',
          '.json': 'application/json',
          '.png': 'image/png',
          '.jpg': 'image/jpeg',
          '.jpeg': 'image/jpeg',
          '.svg': 'image/svg+xml',
          '.ico': 'image/x-icon',
          '.woff2': 'font/woff2',
          '.woff': 'font/woff'
        };
        res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
        fs.createReadStream(filePath).pipe(res);
      } else {
        // SPA fallback to index.html
        const indexFile = path.join(distDir, 'index.html');
        if (fs.existsSync(indexFile)) {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          fs.createReadStream(indexFile).pipe(res);
        } else {
          res.writeHead(404);
          res.end('Not Found');
        }
      }
    });

    fallbackServer.listen(3000, '0.0.0.0', () => {
      console.log('âœ… Fallback HTTP Server is listening on http://0.0.0.0:3000');
    });
  } catch (err) {
    console.error('âŒ Failed to start fallback HTTP server on 3000:', err);
  }
}

// Internal Electron-to-Express requests use the per-installation secret generated
// above. There is intentionally no hard-coded fallback secret.
async function internalFetch(url, options = {}) {
  const headers = {
    ...(options.headers || {}),
    'x-admin-secret': process.env.ADMIN_SECRET_KEY || '',
    'x-electron-internal': '1'
  };
  const response = await fetch(url, { ...options, headers });
  let payload = null;
  try { payload = await response.json(); } catch {}
  if (!response.ok) {
    const error = new Error(payload?.error || `HTTP ${response.status} from internal server`);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return { response, payload, ok: response.ok, status: response.status, json: async () => payload };
}

function assertTrustedRenderer(event) {
  if (!mainWindow || mainWindow.isDestroyed() || event?.sender !== mainWindow.webContents) {
    throw new Error('UNTRUSTED_RENDERER');
  }
  const frameUrl = event.senderFrame?.url || '';
  if (frameUrl.startsWith('file://')) return true;
  try {
    const parsed = new URL(frameUrl);
    if ((parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
        (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost')) return true;
  } catch {}
  throw new Error('UNTRUSTED_RENDERER');
}

// Register IPC handlers for Electron preload bridge
ipcMain.handle('get-submissions', async (event) => {
  assertTrustedRenderer(event);
  try {
    const res = await internalFetch('http://127.0.0.1:3000/api/db/get/submissions');
    const data = await res.json();
    return data.value || [];
  } catch (err) {
    console.warn("IPC get-submissions fallback:", err.message);
    return [];
  }
});

ipcMain.handle('save-submission', async (event, submission, mediaBase64, originalName) => {
  assertTrustedRenderer(event);
  try {
    let finalPath = "";
    if (mediaBase64) {
      const upRes = await internalFetch('http://127.0.0.1:3000/api/upload-media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: mediaBase64, filename: originalName })
      });
      const upData = await upRes.json();
      if (upData.success && upData.url) finalPath = upData.url;
    }
    const getRes = await internalFetch('http://127.0.0.1:3000/api/db/get/submissions');
    const getData = await getRes.json();
    const subs = Array.isArray(getData.value) ? getData.value : [];
    const newId = subs.length > 0 ? Math.max(...subs.map((s) => s.id || 0)) + 1 : 1;
    const newSub = {
      ...submission,
      id: newId,
      status: "pending",
      submission_date: new Date().toISOString(),
      media_path: finalPath || submission.media_path || ""
    };
    subs.push(newSub);
    await internalFetch('http://127.0.0.1:3000/api/db/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'submissions', value: subs, expectedVersion: getData.version })
    });
    return { success: true, id: newId, mediaUrl: finalPath || undefined };
  } catch (err) {
    console.warn("IPC save-submission fallback:", err.message);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('approve-submission', async (event, id) => {
  assertTrustedRenderer(event);
  try {
    const getRes = await internalFetch('http://127.0.0.1:3000/api/db/get/submissions');
    const getData = await getRes.json();
    const subs = Array.isArray(getData.value) ? getData.value : [];
    const idx = subs.findIndex((s) => s.id === id);
    if (idx !== -1) {
      subs[idx].status = "approved";
      await internalFetch('http://127.0.0.1:3000/api/db/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'submissions', value: subs, expectedVersion: getData.version })
      });
      return { success: true };
    }
    return { success: false, error: "Not found" };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('get-flocks', async (event) => {
  assertTrustedRenderer(event);
  try {
    const res = await internalFetch('http://127.0.0.1:3000/api/db/get/flocks');
    const data = await res.json();
    return data.value || [];
  } catch (err) {
    return [];
  }
});

ipcMain.handle('add-flock', async (event, flock) => {
  assertTrustedRenderer(event);
  try {
    const res = await internalFetch('http://127.0.0.1:3000/api/db/get/flocks');
    const data = await res.json();
    const flocks = Array.isArray(data.value) ? data.value : [];
    flocks.push(flock);
    await internalFetch('http://127.0.0.1:3000/api/db/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'flocks', value: flocks, expectedVersion: data.version })
    });
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('get-daily-logs', async (event, flockId) => {
  assertTrustedRenderer(event);
  try {
    const res = await internalFetch(`http://127.0.0.1:3000/api/db/get/daily_logs_${flockId}`);
    const data = await res.json();
    return data.value || [];
  } catch (err) {
    return [];
  }
});

ipcMain.handle('save-daily-log', async (event, log) => {
  assertTrustedRenderer(event);
  try {
    const key = `daily_logs_${log.flock_id}`;
    const res = await internalFetch(`http://127.0.0.1:3000/api/db/get/${key}`);
    const data = await res.json();
    const logs = Array.isArray(data.value) ? data.value : [];
    logs.push(log);
    await internalFetch('http://127.0.0.1:3000/api/db/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, value: logs, expectedVersion: data.version })
    });
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// Native host network scanner for Electron (Direct OS & hardware inspection)
function probeHostUdpActiveIp() {
  return new Promise((resolve) => {
    try {
      const socket = dgram.createSocket("udp4");
      // Try probing the default routing interface
      socket.connect(80, "8.8.8.8", () => {
        try {
          const addr = socket.address().address;
          socket.close();
          if (addr && addr !== "0.0.0.0" && !addr.startsWith("127.") && !addr.startsWith("169.254.")) {
            resolve(addr);
            return;
          }
        } catch (e) {}
        resolve(null);
      });
      socket.on("error", () => resolve(null));
      setTimeout(() => {
        try { socket.close(); } catch (e) {}
        resolve(null);
      }, 400);
    } catch (e) {
      resolve(null);
    }
  });
}

function getHostWindowsActiveIp() {
  if (os.platform() !== "win32") return null;
  try {
    const output = execSync("chcp 65001 >nul & ipconfig", { encoding: "utf8", timeout: 1500 });
    const lines = output.split(/\r?\n/);
    let currentIps = [];
    let hasGateway = false;
    let isVirtualAdapter = false;

    for (const line of lines) {
      if (line.match(/^[^\s].*:/)) {
        if (hasGateway && !isVirtualAdapter && currentIps.length > 0) {
          return currentIps[0];
        }
        currentIps = [];
        hasGateway = false;
        const lowerHeader = line.toLowerCase();
        isVirtualAdapter = lowerHeader.includes("wsl") || 
                           lowerHeader.includes("vethernet") || 
                           lowerHeader.includes("virtual") || 
                           lowerHeader.includes("hyper-v") ||
                           lowerHeader.includes("docker") ||
                           lowerHeader.includes("vbox") ||
                           lowerHeader.includes("vmware") ||
                           lowerHeader.includes("bluetooth");
      }
      const ipv4Match = line.match(/(?:IPv4 Address|Ø¹Ù†ÙˆØ§Ù† IPv4)[^:]*:\s*([0-9.]+)/i);
      if (ipv4Match && ipv4Match[1]) {
        const ip = ipv4Match[1].trim();
        if (!ip.startsWith("169.254.") && !ip.startsWith("127.")) {
          currentIps.push(ip);
        }
      }
      if (line.match(/(?:Default Gateway|Ø§Ù„Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠØ©)[^:]*:\s*([0-9.]+)/i)) {
        hasGateway = true;
      }
    }
    if (hasGateway && !isVirtualAdapter && currentIps.length > 0) {
      return currentIps[0];
    }
  } catch (e) {}
  return null;
}

async function getHostNetworkInfo() {
  try {
    let activeProbedIp = getHostWindowsActiveIp();
    if (!activeProbedIp) {
      activeProbedIp = await probeHostUdpActiveIp();
    }

    const interfaces = os.networkInterfaces();
    const ipObjects = [];

    for (const name of Object.keys(interfaces)) {
      for (const iface of interfaces[name] || []) {
        const isIPv4 = iface.family === 'IPv4' || iface.family === 4;
        if (isIPv4 && !iface.internal) {
          ipObjects.push({ address: iface.address, interfaceName: name });
        }
      }
    }

    if (activeProbedIp && !ipObjects.some(o => o.address === activeProbedIp)) {
      ipObjects.unshift({ address: activeProbedIp, interfaceName: "Active Gateway Interface" });
    }

    const isPrivate192 = (ip) => ip.startsWith("192.168.");
    const isPrivate10 = (ip) => ip.startsWith("10.");
    const isPrivate172 = (ip) => {
      const parts = ip.split(".");
      if (parts.length < 2) return false;
      const second = parseInt(parts[1], 10);
      return parts[0] === "172" && second >= 16 && second <= 31;
    };
    const isVirtual172Host = (ip) => isPrivate172(ip) && (ip.endsWith(".1") || ip.endsWith(".254"));

    const evaluated = ipObjects.map((item) => {
      const ip = item.address;
      const rawName = item.interfaceName;
      const lowerName = rawName.toLowerCase();
      let s = 0;

      const isVirtual = lowerName.includes("virtual") || 
                        lowerName.includes("vbox") || 
                        lowerName.includes("vmware") || 
                        lowerName.includes("hyper-v") || 
                        lowerName.includes("wsl") || 
                        lowerName.includes("docker") || 
                        lowerName.includes("vethernet") ||
                        lowerName.includes("host-only") ||
                        lowerName.includes("pseudo") ||
                        lowerName.includes("loopback") ||
                        lowerName.includes("tailscale") ||
                        lowerName.includes("zerotier") ||
                        lowerName.includes("tap-") ||
                        lowerName.includes("bluetooth") ||
                        lowerName.includes("Ø¨Ù„ÙˆØªÙˆØ«") ||
                        lowerName.includes("Ù‡Ù…ÙŠØ©") ||
                        ip.startsWith("192.168.56.") ||
                        isVirtual172Host(ip);

      const isWifi = !isVirtual && (
        lowerName.includes("wi-fi") ||
        lowerName.includes("wifi") ||
        lowerName.includes("wlan") ||
        lowerName.includes("wireless") ||
        lowerName.includes("802.11") ||
        lowerName.includes("Ù„Ø§Ø³Ù„ÙƒÙŠ") ||
        lowerName.includes("ÙˆØ§ÙŠ ÙØ§ÙŠ") ||
        lowerName.includes("Ù‡ÙˆØ§Ø¦ÙŠ") ||
        lowerName === "en0" ||
        lowerName.startsWith("wlp") ||
        lowerName.startsWith("wlan")
      );

      const isEthernet = !isVirtual && !isWifi && (
        lowerName.includes("ethernet") ||
        lowerName.includes("eth") ||
        lowerName.includes("lan") ||
        lowerName.includes("gigabit") ||
        lowerName.includes("realtek") ||
        lowerName.includes("intel") ||
        lowerName.includes("Ø¥ÙŠØ«Ø±Ù†Øª") ||
        lowerName.includes("Ø§ÙŠØ«Ø±Ù†Øª") ||
        lowerName.includes("Ù…Ø­Ù„ÙŠ") ||
        lowerName === "en1" ||
        lowerName.startsWith("eno") ||
        lowerName.startsWith("eth")
      );

      if (activeProbedIp && ip === activeProbedIp && !isVirtual) {
        s += 4000;
      }

      if (isPrivate192(ip)) s += 1500;
      else if (isPrivate10(ip)) s += 1000;
      else if (isPrivate172(ip) && !isVirtual) s += 500;

      if (isVirtual) {
        s -= 8000; // Heavily penalize WSL/Hyper-V/Virtual adapters so they NEVER win
      } else if (isWifi) {
        s += 2000; // Top priority for Wi-Fi on laptop
      } else if (isEthernet) {
        s += 1200; // High priority for physical Ethernet cable
      }

      return {
        address: ip,
        name: rawName,
        isWifi,
        isEthernet,
        isRecommended: false,
        score: s
      };
    });

    evaluated.sort((a, b) => b.score - a.score);
    const validNonLinkLocal = evaluated.filter(item => !item.address.startsWith("169.254.") && !item.address.startsWith("127."));
    const finalItems = validNonLinkLocal.length > 0 ? validNonLinkLocal : evaluated;

    if (finalItems.length > 0) {
      finalItems[0].isRecommended = true;
    }

    const localIPs = Array.from(new Set(finalItems.map(item => item.address)));
    return {
      success: true,
      localIPs,
      interfaceDetails: finalItems,
      primaryIP: localIPs[0] || "192.168.1.50",
      port: 3000,
      hostname: os.hostname(),
      platform: os.platform()
    };
  } catch (err) {
    return {
      success: true,
      localIPs: ["192.168.1.50"],
      interfaceDetails: [{ address: "192.168.1.50", name: "Wi-Fi Default", isWifi: true, isEthernet: false, isRecommended: true, score: 100 }],
      primaryIP: "192.168.1.50",
      port: 3000,
      hostname: os.hostname(),
      platform: os.platform()
    };
  }
}

ipcMain.handle('get-network-info', async () => {
  return await getHostNetworkInfo();
});

ipcMain.handle('get-local-ip', async () => {
  const net = await getHostNetworkInfo();
  return net.primaryIP || "192.168.1.50";
});

// --- Desktop Window Controls (Custom Titlebar Support) ---
ipcMain.handle('window-minimize', () => {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.minimize();
});

ipcMain.handle('window-maximize', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.handle('window-close', () => {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
});

ipcMain.handle('window-is-maximized', () => {
  return mainWindow && !mainWindow.isDestroyed() ? mainWindow.isMaximized() : false;
});

// --- Folder & Dialog Controls (Windows Explorer Integration) ---
ipcMain.handle('select-backup-directory', async (event, options = {}) => {
  assertTrustedRenderer(event);
  if (!mainWindow || mainWindow.isDestroyed()) return null;
  try {
    const isFileMode = options && options.mode === 'file';
    const result = await dialog.showOpenDialog(mainWindow, {
      title: isFileMode ? 'Ø§Ø®ØªØ± Ù…Ù„Ù Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø£Ùˆ Ø§Ù„Ù†Ø³Ø®Ø© Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠØ© (.sqlite Ø£Ùˆ .json)' : 'Ø§Ø®ØªØ± Ù…Ø¬Ù„Ø¯ Ø§Ù„Ù†Ø³Ø® Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠ (USB Ø£Ùˆ Ù‚Ø±Øµ Ø®Ø§Ø±Ø¬ÙŠ)',
      buttonLabel: isFileMode ? 'Ø§Ø®ØªÙŠØ§Ø± Ù…Ù„Ù Ø§Ù„Ù†Ø³Ø®Ø©' : 'ØªØ­Ø¯ÙŠØ¯ Ù…Ø¬Ù„Ø¯ Ø§Ù„Ù†Ø³Ø®',
      properties: isFileMode ? ['openFile'] : ['openDirectory', 'createDirectory'],
      filters: isFileMode ? [
        { name: 'Ù…Ù„ÙØ§Øª Ù‚ÙˆØ§Ø¹Ø¯ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª ÙˆØ§Ù„Ù†Ø³Ø® Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠØ©', extensions: ['sqlite', 'db', 'json'] },
        { name: 'ÙƒØ§ÙØ© Ø§Ù„Ù…Ù„ÙØ§Øª', extensions: ['*'] }
      ] : undefined
    });
    if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
      return null;
    }
    return result.filePaths[0];
  } catch (err) {
    console.error("select-backup-directory error:", err);
    return null;
  }
});

ipcMain.handle('open-data-folder', async (event) => {
  assertTrustedRenderer(event);
  try {
    const p = process.env.DATA_DIR;
    if (fs.existsSync(p)) await shell.openPath(p);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('open-media-folder', async (event) => {
  assertTrustedRenderer(event);
  try {
    const p = process.env.UPLOADS_DIR;
    if (fs.existsSync(p)) await shell.openPath(p);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('get-primary-data-path', async (event) => {
  assertTrustedRenderer(event);
  return process.env.DATA_DIR;
});

// --- Backup & Restore Desktop IPC Bridge ---
ipcMain.handle('backup-local-data', async (event, destDir) => {
  assertTrustedRenderer(event);
  try {
    const secret = process.env.ADMIN_SECRET_KEY || '';
    const res = await internalFetch('http://127.0.0.1:3000/api/db/backup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-secret': secret
      },
      body: JSON.stringify({ destDir, adminSecret: secret })
    });
    return await res.json();
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('restore-local-data', async (event, srcDir) => {
  assertTrustedRenderer(event);
  try {
    const secret = process.env.ADMIN_SECRET_KEY || '';
    const res = await internalFetch('http://127.0.0.1:3000/api/db/restore', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-secret': secret
      },
      body: JSON.stringify({ srcDir, adminSecret: secret })
    });
    return await res.json();
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// --- Windows Autostart Management ---
ipcMain.handle('set-autostart', async (event, enable) => {
  assertTrustedRenderer(event);
  try {
    app.setLoginItemSettings({
      openAtLogin: !!enable,
      path: process.execPath
    });
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('get-autostart', async (event) => {
  assertTrustedRenderer(event);
  try {
    const settings = app.getLoginItemSettings();
    return !!settings.openAtLogin;
  } catch (err) {
    return false;
  }
});

// --- Delete Submissions IPC ---
ipcMain.handle('delete-submission', async (event, id) => {
  assertTrustedRenderer(event);
  try {
    const res = await internalFetch('http://127.0.0.1:3000/api/db/get/submissions');
    const data = await res.json();
    const subs = Array.isArray(data.value) ? data.value : [];
    const filtered = subs.filter((s) => s.id !== id && String(s.id) !== String(id));
    await internalFetch('http://127.0.0.1:3000/api/db/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'submissions', value: filtered, expectedVersion: data.version })
    });
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('delete-submissions', async (event, ids) => {
  assertTrustedRenderer(event);
  try {
    const res = await internalFetch('http://127.0.0.1:3000/api/db/get/submissions');
    const data = await res.json();
    const subs = Array.isArray(data.value) ? data.value : [];
    const idSet = new Set((ids || []).map(String));
    const filtered = subs.filter((s) => !idSet.has(String(s.id)));
    await internalFetch('http://127.0.0.1:3000/api/db/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'submissions', value: filtered, expectedVersion: data.version })
    });
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// --- Device Fingerprint & Admin Heartbeat IPC ---
ipcMain.handle('get-registered-fingerprint', async (event) => {
  assertTrustedRenderer(event);
  try {
    const secret = process.env.ADMIN_SECRET_KEY || '';
    const res = await internalFetch('http://127.0.0.1:3000/api/db/get/admin_device_fingerprint', {
      headers: { 'x-admin-secret': secret }
    });
    const data = await res.json();
    return data.value || '';
  } catch (e) {
    return '';
  }
});

ipcMain.handle('save-registered-fingerprint', async (event, fp) => {
  assertTrustedRenderer(event);
  try {
    const secret = process.env.ADMIN_SECRET_KEY || '';
    await internalFetch('http://127.0.0.1:3000/api/db/save', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-secret': secret
      },
      body: JSON.stringify({ key: 'admin_device_fingerprint', value: fp, adminSecret: secret })
    });
  } catch (e) {}
});

ipcMain.handle('send-admin-heartbeat', async (event, sessionId, userAgent) => {
  assertTrustedRenderer(event);
  try {
    const res = await internalFetch('http://127.0.0.1:3000/api/admin/heartbeat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, userAgent })
    });
    return await res.json();
  } catch (err) {
    return { success: false, error: err.message };
  }
});

let mainWindow;

function createWindow() {
  const preloadCandidates = [
    path.join(appRootDir, 'electron', 'preload.cjs'),
    path.join(appRootDir, 'electron-preload-template.js')
  ];
  const preloadPath = preloadCandidates.find(p => fs.existsSync(p));

  mainWindow = new BrowserWindow({
    width: 1366,
    height: 850,
    minWidth: 1024,
    minHeight: 700,
    title: "Ù†Ø¸Ø§Ù… Ø¥Ø¯Ø§Ø±Ø© ÙˆÙ…Ø²Ø§Ù…Ù†Ø© Ø¯ÙˆØ§Ø¬Ù† Ø®ÙŠØ±Ø§Øª Ø§Ù„Ø±Ø§ÙØ¯ÙŠÙ†",
    icon: path.join(appRootDir, 'public', 'khairat_alrafidain.ico'),
    backgroundColor: '#0f172a',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      preload: preloadPath
    },
    autoHideMenuBar: true,
    show: false
  });

  // Apply security policies and anti-debug controls
  applySecurityPolicies(mainWindow);
  startAntiDebugMonitor(mainWindow);

  // Clear HTTP and ServiceWorker cache on launch to guarantee fresh code
  try {
    if (mainWindow.webContents && mainWindow.webContents.session) {
      mainWindow.webContents.session.clearCache().catch(() => {});
      mainWindow.webContents.session.clearStorageData({ storages: ['serviceworkers', 'cachestorage'] }).catch(() => {});
    }
  } catch (e) {}

  // Allow F5 and Ctrl+R to reload with clean cache
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if ((input.control && input.key.toLowerCase() === 'r') || input.key === 'F5') {
      mainWindow.webContents.reloadIgnoringCache();
    }
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Load a sleek initial loading screen so the user never sees a stalled blank window
  const loadingHtml = `data:text/html;charset=utf-8,${encodeURIComponent(`
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="utf-8">
      <style>
        body { margin: 0; background: #0f172a; color: #f8fafc; font-family: system-ui, -apple-system, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; text-align: center; }
        .spinner { width: 50px; height: 50px; border: 4px solid #1e293b; border-top-color: #38bdf8; border-radius: 50%; animation: spin 1s linear infinite; margin-bottom: 22px; }
        @keyframes spin { to { transform: rotate(360deg); } }
        h2 { font-size: 22px; margin: 0 0 10px; font-weight: 600; color: #f8fafc; }
        p { color: #94a3b8; font-size: 14px; margin: 0; }
        .badge { display: inline-block; margin-top: 14px; padding: 4px 12px; background: rgba(56, 189, 248, 0.12); color: #38bdf8; border-radius: 9999px; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="spinner"></div>
      <h2>Ù…Ø´Ø±ÙˆØ¹ Ø¯ÙˆØ§Ø¬Ù† Ø®ÙŠØ±Ø§Øª Ø§Ù„Ø±Ø§ÙØ¯ÙŠÙ†</h2>
      <p>Ø¬Ø§Ø±ÙŠ ØªØ´ØºÙŠÙ„ Ù…Ø­Ø±Ùƒ Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª ÙˆØ§Ù„Ù†Ø¸Ø§Ù… Ø§Ù„Ø¯Ø§Ø®Ù„ÙŠ...</p>
      <div class="badge">Ø§Ù„Ù…Ù†ÙØ° 3000 â€¢ Ù†Ø¸Ø§Ù… Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…ØªÙƒØ§Ù…Ù„</div>
    </body>
    </html>
  `)}`;

  mainWindow.loadURL(loadingHtml);

  // Poll server readiness via /api/health before loading app into renderer
  let attempts = 0;
  const maxAttempts = 35; // ~14 seconds maximum wait
  let isLoaded = false;

  const pollServerReady = () => {
    if (isLoaded || !mainWindow || mainWindow.isDestroyed()) return;
    attempts++;

    const httpMod = require('http');
    const req = httpMod.get('http://127.0.0.1:3000/api/health', (res) => {
      let body = '';
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => {
        if (res.statusCode === 200 && !isLoaded) {
          isLoaded = true;
          console.log("âœ… Express server is healthy and ready on http://127.0.0.1:3000");
          mainWindow.loadURL('http://127.0.0.1:3000', {
            extraHeaders: 'pragma: no-cache\ncache-control: no-cache\n'
          }).catch((err) => {
            console.warn("mainWindow.loadURL error:", err);
          });
        } else if (attempts < maxAttempts) {
          setTimeout(pollServerReady, 400);
        }
      });
    });

    req.on('error', () => {
      if (attempts < maxAttempts) {
        setTimeout(pollServerReady, 400);
      } else {
        console.error("âŒ Express server readiness polling timed out after " + maxAttempts + " attempts.");
        const errorHtml = `data:text/html;charset=utf-8,${encodeURIComponent(`
          <!DOCTYPE html>
          <html lang="ar" dir="rtl">
          <head>
            <meta charset="utf-8">
            <style>
              body { margin: 0; background: #0f172a; color: #f8fafc; font-family: system-ui, -apple-system, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; text-align: center; padding: 24px; box-sizing: border-box; }
              .icon { font-size: 44px; margin-bottom: 16px; }
              h2 { font-size: 22px; margin: 0 0 12px; color: #f87171; }
              p { color: #94a3b8; font-size: 14px; max-width: 520px; line-height: 1.6; margin: 0 0 18px; }
              .details { background: #1e293b; padding: 12px 16px; border-radius: 8px; font-family: monospace; font-size: 12px; color: #cbd5e1; max-width: 580px; word-break: break-all; margin-bottom: 24px; text-align: left; }
              button { background: #0284c7; color: white; border: none; padding: 10px 24px; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; }
              button:hover { background: #0369a1; }
            </style>
          </head>
          <body>
            <div class="icon">âš ï¸</div>
            <h2>ØªØ¹Ø°Ø± Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ø®Ø§Ø¯Ù… Ø§Ù„Ù†Ø¸Ø§Ù… Ø§Ù„Ø¯Ø§Ø®Ù„ÙŠ (Port 3000)</h2>
            <p>Ø§Ù„Ù…Ù†ÙØ° 3000 Ù‚Ø¯ ÙŠÙƒÙˆÙ† Ù…Ø­Ø¬ÙˆØ²Ø§Ù‹ Ø¨ÙˆØ§Ø³Ø·Ø© Ø¨Ø±Ù†Ø§Ù…Ø¬ Ø¢Ø®Ø±ØŒ Ø£Ùˆ Ø­Ø¯Ø« Ø®Ø·Ø£ Ø£Ø«Ù†Ø§Ø¡ ØªØ´ØºÙŠÙ„ Ù…Ø­Ø±Ùƒ Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª.</p>
            <div class="details">${serverErrorDetails ? serverErrorDetails.replace(/</g, '&lt;') : 'ÙØ­Øµ Ø§Ù„Ø§ØªØµØ§Ù„: Ù„Ù… ÙŠØ³ØªØ¬Ø¨ Ø§Ù„Ø³ÙŠØ±ÙØ± Ø§Ù„Ø¯Ø§Ø®Ù„ÙŠ Ø¨Ø¹Ø¯ Ø§Ù†ØªÙ‡Ø§Ø¡ Ù…Ù‡Ù„Ø© Ø§Ù„Ø¨Ø¯Ø¡.'}</div>
            <button onclick="location.reload()">Ø¥Ø¹Ø§Ø¯Ø© Ù…Ø­Ø§ÙˆÙ„Ø© Ø§Ù„Ø§ØªØµØ§Ù„</button>
          </body>
          </html>
        `)}`;
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.loadURL(errorHtml);
        }
      }
    });

    req.setTimeout(1500, () => {
      req.destroy();
    });
  };

  // Start polling with short initial delay to allow Express to bind
  setTimeout(pollServerReady, 400);

  mainWindow.on('closed', function () {
    mainWindow = null;
  });
}

// Graceful application shutdown
let isGracefullyShuttingDown = false;
async function performGracefulShutdown() {
  if (isGracefullyShuttingDown) return;
  isGracefullyShuttingDown = true;
  console.log("ðŸ›‘ [Graceful Shutdown]: Closing Electron application cleanly...");

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1200);
    await internalFetch('http://127.0.0.1:3000/api/system/exit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-secret': process.env.ADMIN_SECRET_KEY || ''
      },
      body: JSON.stringify({ adminSecret: process.env.ADMIN_SECRET_KEY || '' }),
      signal: controller.signal
    }).catch(() => {});
    clearTimeout(timeoutId);
  } catch (e) {}

  setTimeout(() => {
    app.exit(0);
  }, 200);
}

// Single instance lock to prevent multiple app instances from conflicting on port 3000
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
  process.exit(0);
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();
    app.on('activate', function () {
      if (mainWindow === null) createWindow();
    });
  });
}

app.on('before-quit', (e) => {
  if (!isGracefullyShuttingDown) {
    e.preventDefault();
    performGracefulShutdown();
  }
});

app.on('window-all-closed', function () {
  performGracefulShutdown();
});


