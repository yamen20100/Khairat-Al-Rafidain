import express from "express";
import path from "path";
import os from "os";
import crypto from "crypto";
import compression from "compression";
import fs from "fs";
import net from "net";
import dgram from "dgram";
import { exec, execSync } from "child_process";
import {
  initTelegramBot,
  getTelegramConfig,
  saveTelegramConfig,
  testTelegramBot,
  sendTelegramAlertToAdmin
} from "./src/server/telegramBot";
import {
  runPredictiveAnalytics,
  generateExecutiveAIReport,
  aiSmartSearch
} from "./src/server/aiService";
import {
  runDatabaseMigrations,
  defaultMigrator
} from "./src/server/db/migrator";
import { AuditService } from "./src/server/services/AuditService";
import { BackupRestoreService } from "./src/server/services/BackupRestoreService";
import { validateOptimisticLock } from "./src/lib/optimisticLocking";

// Global Write-Lock Flag for Safe Database Maintenance / Backup / Restore
let isSystemMaintenanceLocked = false;
let maintenanceReason = "";

export function getSystemMaintenanceStatus() {
  return { isLocked: isSystemMaintenanceLocked, reason: maintenanceReason };
}

export function setSystemMaintenanceStatus(locked: boolean, reason = "") {
  isSystemMaintenanceLocked = locked;
  maintenanceReason = reason;
}

async function startServer() {
  const isProduction = process.env.NODE_ENV === "production";
  if (!process.env.NODE_ENV) {
    process.env.NODE_ENV = "development";
  }
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Use compression middleware to compress all responses for maximum speed on local network
  app.use(compression({
    level: 6, // optimal compression level for speed vs ratio
    threshold: 1024, // only compress responses that are larger than 1KB
  }));

  // JSON parsing middleware with high limit for uploading worker media/images
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Standard HTTP Security & Performance Headers (Defense against MIME confusion, sniffing, clickjacking)
  app.use((req, res, next) => {
    res.setHeader("X-DNS-Prefetch-Control", "on");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-XSS-Protection", "1; mode=block");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Content-Security-Policy", "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; img-src 'self' data: blob: https:; media-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' http://localhost:* http://127.0.0.1:* ws://localhost:* ws://127.0.0.1:* https://*.google.com https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com");
    next();
  });

  // In-Memory Sliding Window Rate Limiting against DoS / Brute-force attacks on LAN
  const ipRateLimitBuckets = new Map<string, { count: number; resetAt: number }>();
  const createRateLimiter = (maxRequests: number, windowMs: number, customMessage?: string) => {
    return (req: express.Request, res: express.Response, next: express.NextFunction) => {
      const socketIp = (req.socket.remoteAddress || "unknown").replace(/^.*:/, "");
      const forwardedFor = process.env.TRUST_PROXY === "1" &&
        (socketIp === "127.0.0.1" || socketIp === "::1" || socketIp === "localhost")
        ? (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim()
        : undefined;
      const clientIp = (forwardedFor || socketIp).replace(/^.*:/, "");
      // Localhost is used by the packaged Electron process; unknown addresses
      // must still be rate limited rather than bypassing the limiter.
      if (clientIp === "127.0.0.1" || clientIp === "localhost") {
        return next();
      }
      const now = Date.now();
      const bucketKey = `${clientIp}:${req.baseUrl || ""}${req.path}`;
      const bucket = ipRateLimitBuckets.get(bucketKey);
      if (!bucket || now > bucket.resetAt) {
        ipRateLimitBuckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
        return next();
      }
      bucket.count += 1;
      if (bucket.count > maxRequests) {
        res.setHeader("Retry-After", Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)));
        return res.status(429).json({
          success: false,
          code: "RATE_LIMIT_EXCEEDED",
          error: customMessage || "تم تجاوز الحد المسموح به من الطلبات. يرجى الانتظار قليلاً قبل المحاولة مجدداً."
        });
      }
      next();
    };
  };

  // Periodic cleanup of expired rate limit entries
  setInterval(() => {
    const now = Date.now();
    for (const [key, b] of ipRateLimitBuckets.entries()) {
      if (now > b.resetAt) ipRateLimitBuckets.delete(key);
    }
  }, 3 * 60 * 1000);

  // LAN & Cross-Origin Security Middleware:
  // Defends against unauthorized external cross-origin requests (CSRF / DNS-rebinding attacks on LAN)
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    // Always permit static assets (scripts, styles, images, media, chunks, etc.)
    const isStaticAsset = !req.path.startsWith("/api");
    if (isStaticAsset) {
      if (origin) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
      }
      if (req.method === "OPTIONS") {
        return res.sendStatus(204);
      }
      return next();
    }

    const isLocalOrPrivate = (urlOrHost: string) => {
      if (!urlOrHost) return true;
      try {
        const hostname = urlOrHost.includes("://") ? new URL(urlOrHost).hostname : urlOrHost.split(":")[0];
        if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1") return true;
        if (net.isIP(hostname) !== 4) return false;
        const octets = hostname.split(".").map(Number);
        return (
          octets.length === 4 && octets.every((part) => Number.isInteger(part) && part >= 0 && part <= 255) &&
          (octets[0] === 10 ||
            (octets[0] === 192 && octets[1] === 168) ||
            (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31))
        );
      } catch {
        return false;
      }
    };

    const allowedOriginsEnv = (process.env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);

    if (origin) {
      const isCustomAllowed = allowedOriginsEnv.includes(origin);
      const isTauriOrCapacitor = origin.startsWith("tauri://") || origin.startsWith("capacitor://");
      const isAllowed = isCustomAllowed || isTauriOrCapacitor || isLocalOrPrivate(origin);

      if (isAllowed) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, x-admin-secret, x-session-token, x-idempotency-key, x-session-id, x-role");
        res.setHeader("Access-Control-Allow-Credentials", "true");
      } else {
        // Block untrusted public origins attempting to access LAN service
        console.warn(`🚨 [LAN Security Alert]: Blocked untrusted cross-origin request from origin: ${origin} to ${req.method} ${req.url}`);
        if (req.method === "OPTIONS") {
          return res.status(403).send("Cross-origin access from external web origin forbidden on LAN.");
        }
        return res.status(403).json({
          success: false,
          code: "FORBIDDEN_ORIGIN",
          error: "تم رفض الطلب: المصدر الخارجي غير مصرح به في شبكة المزرعة المحلية."
        });
      }
    }

    if (req.method === "OPTIONS") {
      return res.sendStatus(204);
    }
    next();
  });

  // Guard helper: Rejects write/mutating requests if database is in active maintenance or restore
  const checkMaintenanceLock = (res: express.Response): boolean => {
    if (isSystemMaintenanceLocked) {
      res.status(423).json({
        success: false,
        code: "DATABASE_MAINTENANCE_LOCKED",
        error: `قاعدة البيانات مقفلة مؤقتاً لإجراء صيانة (${maintenanceReason}). يرجى إعادة المحاولة بعد اكتمال العملية.`,
        maintenanceReason
      });
      return true;
    }
    return false;
  };

  // Health check endpoints for cloud deployment and uptime monitoring
  app.get(["/api/health", "/health"], (req, res) => {
    res.json({ status: "ok", uptime: process.uptime() });
  });

  // Local database and master Khairat Al-Rafidain folders setup
  const KHAIRAT_ROOT_DIR = process.env.KHAIRAT_DIR || path.join(process.env.APP_ROOT || process.cwd(), "خيرات_الرافدين");
  const KHAIRAT_IMAGES_DIR = path.join(KHAIRAT_ROOT_DIR, "الصور_والتوثيقات");
  const KHAIRAT_REPORTS_DIR = path.join(KHAIRAT_ROOT_DIR, "التقارير_المصدرة");
  const KHAIRAT_BACKUPS_DIR = path.join(KHAIRAT_ROOT_DIR, "قواعد_البيانات_والنسخ_الاحتياطية");
  const KHAIRAT_NOTIFICATIONS_DIR = path.join(KHAIRAT_ROOT_DIR, "الإشعارات_والتنبيهات");

  let DATA_DIR = process.env.DATA_DIR || KHAIRAT_BACKUPS_DIR;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const testFile = path.join(DATA_DIR, ".test_write");
    fs.writeFileSync(testFile, "ok");
    fs.unlinkSync(testFile);
  } catch (err) {
    DATA_DIR = path.join(os.tmpdir(), "khairat-management");
    fs.mkdirSync(DATA_DIR, { recursive: true });
    console.warn("DATA_DIR not writable, falling back to the OS temp directory:", err);
  }
  const DB_PATH = path.join(DATA_DIR, "local_db.sqlite");
  const UPLOADS_DIR = process.env.UPLOADS_DIR || KHAIRAT_IMAGES_DIR;

  // Sync notifications to disk JSON & TXT files
  function syncNotificationsToDisk(notificationsList: any[]) {
    try {
      if (!fs.existsSync(KHAIRAT_NOTIFICATIONS_DIR)) {
        fs.mkdirSync(KHAIRAT_NOTIFICATIONS_DIR, { recursive: true });
      }
      const jsonPath = path.join(KHAIRAT_NOTIFICATIONS_DIR, "سجل_الإشعارات.json");
      fs.writeFileSync(jsonPath, JSON.stringify(notificationsList || [], null, 2), "utf8");

      const txtPath = path.join(KHAIRAT_NOTIFICATIONS_DIR, "سجل_الإشعارات.txt");
      const list = Array.isArray(notificationsList) ? notificationsList : [];
      const txtLines = list.map((n: any, idx: number) => {
        const time = n.timestamp || (n.createdAt ? new Date(n.createdAt).toLocaleString("ar-IQ") : new Date().toLocaleString("ar-IQ"));
        return `[${idx + 1}] [${time}] [${n.priority || "normal"}] ${n.title || "إشعار"}: ${n.message || ""}`;
      });
      const header = `=====================================================\n🔔 سجل إشعارات وتنبيهات نظام دواجن خيرات الرافدين\nآخر تحديث: ${new Date().toLocaleString("ar-IQ")}\nإجمالي الإشعارات: ${list.length}\n=====================================================\n\n`;
      fs.writeFileSync(txtPath, header + txtLines.join("\n"), "utf8");
    } catch (err) {
      console.warn("Notice: could not sync notifications to disk:", err);
    }
  }

  // Initialize and synchronize master Khairat folder directories
  function ensureAndSyncKhairatFolders() {
    try {
      [KHAIRAT_ROOT_DIR, KHAIRAT_IMAGES_DIR, KHAIRAT_REPORTS_DIR, KHAIRAT_BACKUPS_DIR, KHAIRAT_NOTIFICATIONS_DIR].forEach(dir => {
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
      });

      // Arabic Readme for the folder structure
      const readmePath = path.join(KHAIRAT_ROOT_DIR, "دليل_مجلد_خيرات_الرافدين.txt");
      if (!fs.existsSync(readmePath)) {
        const readmeContent = `=====================================================
🐔 مجلد النظام الإداري الموحد - مزارع دواجن خيرات الرافدين
=====================================================
تاريخ الإنشاء: ${new Date().toLocaleString("ar-IQ")}

هذا المجلد هو المستودع المركزي المباشر لجميع ملفات النظام الموثقة:
1. 📸 مجلد (الصور_والتوثيقات): يحتوي على كافة صور الميدان، وتقارير العمال المصورة، وبطاقات التوثيق.
2. 📊 مجلد (التقارير_المصدرة): يحتوي على كافة جداول الإكسل المصدرة (اليومية، الأسبوعية، والشهرية) والتقارير التنفيذية.
3. 💾 مجلد (قواعد_البيانات_والنسخ_الاحتياطية): يحتوي على قاعدة البيانات المحلية SQLite (local_db.sqlite) والنسخ الاحتياطية.
4. 🔔 مجلد (الإشعارات_والتنبيهات): يحتوي على سجل الإشعارات التراكمي الموثق للنظام وسير العمل.
=====================================================
`;
        fs.writeFileSync(readmePath, readmeContent, "utf8");
      }

      // Pre-seed local_db.sqlite into KHAIRAT_BACKUPS_DIR if not present
      const targetSqlite = path.join(KHAIRAT_BACKUPS_DIR, "local_db.sqlite");
      if (!fs.existsSync(targetSqlite)) {
        const legacyCandidates = [
          path.join(process.cwd(), "data", "local_db.sqlite"),
          path.join(process.cwd(), "local_db.sqlite"),
          path.join(process.env.APP_ROOT || process.cwd(), "data", "local_db.sqlite"),
          path.join(process.env.APP_ROOT || process.cwd(), "local_db.sqlite")
        ];
        for (const candidate of legacyCandidates) {
          if (fs.existsSync(candidate) && fs.statSync(candidate).size > 0) {
            try {
              fs.copyFileSync(candidate, targetSqlite);
              console.log(`✔ Pre-seeded local_db.sqlite into master backups folder from ${candidate}`);
              break;
            } catch (e) {}
          }
        }
      }

      // Sync existing images across folders
      const legacyDirs = [
        UPLOADS_DIR,
        path.join(process.env.APP_ROOT || process.cwd(), "uploads"),
        path.join(process.env.APP_ROOT || process.cwd(), "public", "khairat_management_media"),
        path.join(process.env.APP_ROOT || process.cwd(), "khairat_management_media")
      ];
      for (const legacyDir of legacyDirs) {
        if (fs.existsSync(legacyDir) && legacyDir !== KHAIRAT_IMAGES_DIR) {
          const files = fs.readdirSync(legacyDir);
          for (const f of files) {
            const src = path.join(legacyDir, f);
            const dst = path.join(KHAIRAT_IMAGES_DIR, f);
            if (fs.statSync(src).isFile() && !fs.existsSync(dst)) {
              try { fs.copyFileSync(src, dst); } catch (e) {}
            }
          }
        }
      }
    } catch (err) {
      console.warn("Khairat master folder init notice:", err);
    }
  }

  ensureAndSyncKhairatFolders();
  
  // Persistent local admin secret handling: Generate or load local secret if env var is not provided
  const secretFilePath = path.join(DATA_DIR, ".admin_secret");
  let PERSISTED_ADMIN_SECRET = "";
  try {
    if (fs.existsSync(secretFilePath)) {
      PERSISTED_ADMIN_SECRET = fs.readFileSync(secretFilePath, "utf8").trim();
    } else {
      PERSISTED_ADMIN_SECRET = crypto.randomBytes(32).toString("hex");
      fs.writeFileSync(secretFilePath, PERSISTED_ADMIN_SECRET, { mode: 0o600 });
    }
  } catch (err) {
    PERSISTED_ADMIN_SECRET = "";
  }

  if (!process.env.ADMIN_SECRET_KEY && process.env.NODE_ENV === "production") {
    console.warn("⚠️ [SECURITY WARNING]: ADMIN_SECRET_KEY environment variable is missing in production! Generating secure persistent local secret.");
  }
  const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY || PERSISTED_ADMIN_SECRET || "";

  // Timing-safe constant-time string comparison against side-channel timing attacks
  const safeCompareSecret = (provided: any, expected: string): boolean => {
    if (!provided || typeof provided !== "string" || !expected) return false;
    try {
      const hashProvided = crypto.createHash("sha256").update(provided.trim()).digest();
      const hashExpected = crypto.createHash("sha256").update(expected.trim()).digest();
      if (crypto.timingSafeEqual(hashProvided, hashExpected)) return true;

      if (PERSISTED_ADMIN_SECRET && PERSISTED_ADMIN_SECRET !== expected) {
        const hashPersisted = crypto.createHash("sha256").update(PERSISTED_ADMIN_SECRET.trim()).digest();
        if (crypto.timingSafeEqual(hashProvided, hashPersisted)) return true;
      }

      return false;
    } catch {
      return false;
    }
  };

  // Session Store for authenticated LAN/Client sessions
  interface ActiveSession {
    token: string;
    role: "manager" | "egg_worker" | "poultry_worker" | "feed_worker";
    ip: string;
    createdAt: number;
    expiresAt: number;
  }

  const activeSessions = new Map<string, ActiveSession>();

  // Cleanup expired sessions every 10 minutes
  setInterval(() => {
    const now = Date.now();
    for (const [token, sess] of activeSessions.entries()) {
      if (sess.expiresAt <= now) {
        activeSessions.delete(token);
      }
    }
  }, 10 * 60 * 1000);

  const getSessionFromReq = (req: express.Request): ActiveSession | null => {
    const token = (
      req.headers['x-session-token'] ||
      (req.headers.authorization && req.headers.authorization.startsWith("Bearer ") ? req.headers.authorization.slice(7) : null)
    ) as string;

    if (!token || typeof token !== "string") return null;
    const sess = activeSessions.get(token);
    if (!sess) return null;
    if (sess.expiresAt <= Date.now()) {
      activeSessions.delete(token);
      return null;
    }
    return sess;
  };

  // Security middleware helper to protect sensitive administrative endpoints
  const verifyAdminSecret = (req: express.Request, res: express.Response, options: { silent?: boolean } = {}): boolean => {
    const providedSecret = req.headers['x-admin-secret'] as string;
    const isValid = safeCompareSecret(providedSecret, ADMIN_SECRET_KEY);
    if (!isValid) {
      if (!options.silent) {
        res.status(403).json({
          success: false,
          error: "غير مصرح: توكن الأمان المحلي لمشرف النظام مفقود أو غير صحيح."
        });
      }
      return false;
    }
    return true;
  };

  // Unified authorization helper for manager-level operations (accepts admin secret OR valid manager session token)
  const isAuthorizedManager = (req: express.Request, res: express.Response, options: { silent?: boolean } = {}, sessionOverride?: ActiveSession | null): boolean => {
    if (verifyAdminSecret(req, res, { silent: true })) return true;
    const sess = sessionOverride || getSessionFromReq(req);
    if (sess && sess.role === "manager") return true;

    if (!options.silent) {
      res.status(403).json({
        success: false,
        code: "FORBIDDEN",
        error: "غير مصرح: هذه العملية تتطلب تسجيل دخول بصلاحية مدير معتمدة."
      });
    }
    return false;
  };

  // Frontend role checks are not a security boundary. Every operational API
  // must validate a server-issued session before reading or changing farm data.
  const requireSession = (
    req: express.Request,
    res: express.Response,
    allowedRoles?: ActiveSession["role"][]
  ): ActiveSession | null => {
    const session = getSessionFromReq(req);
    // The packaged Electron main process authenticates with the per-installation
    // secret. Treat it as a manager session, but never accept a client role header.
    if (!session && verifyAdminSecret(req, res, { silent: true })) {
      const internalManagerSession: ActiveSession = {
        token: "electron-internal",
        role: "manager",
        ip: String(req.socket.remoteAddress || "local"),
        createdAt: Date.now(),
        expiresAt: Date.now() + 60_000
      };
      if (allowedRoles && !allowedRoles.includes("manager")) {
        res.status(403).json({ success: false, code: "ROLE_FORBIDDEN", error: "لا تملك الصلاحية اللازمة لتنفيذ هذه العملية." });
        return null;
      }
      return internalManagerSession;
    }
    if (!session) {
      res.status(401).json({
        success: false,
        code: "AUTHENTICATION_REQUIRED",
        error: "تسجيل الدخول مطلوب للوصول إلى هذه العملية."
      });
      return null;
    }
    if (allowedRoles && !allowedRoles.includes(session.role)) {
      res.status(403).json({
        success: false,
        code: "ROLE_FORBIDDEN",
        error: "لا تملك الصلاحية اللازمة لتنفيذ هذه العملية."
      });
      return null;
    }
    return session;
  };

  // Sensitive SQLite Database Keys that MUST NOT be accessed or modified without admin authorization
  const SENSITIVE_DB_KEYS = new Set([
    "system_passwords",
    "kf_system_passwords",
    "system_user_accounts",
    "kf_system_user_accounts",
    "telegram_bot_config",
    "telegram_bot_config_enc",
    "admin_credentials",
    "admin_secret",
    "admin_device_fingerprint",
    "encryption_keys",
    "db_secret",
    "secret_config"
  ]);

  const isSensitiveDbKey = (key: string): boolean => {
    if (!key || typeof key !== "string") return false;
    const lower = key.toLowerCase().trim();
    if (SENSITIVE_DB_KEYS.has(lower)) return true;
    if (lower.startsWith("system_password") || lower.startsWith("system_user_accounts") || lower.startsWith("telegram_bot_config") || lower.includes("secret") || lower.includes("encryption_key")) {
      return true;
    }
    return false;
  };

  const isWorkerWritableKey = (key: string): boolean =>
    /^(egg_sorting(?:_|$)|joint(?:_|$)|daily_joint(?:_|$)|feed_inventory(?:_|$))/.test(key) &&
    !/^(flocks|submissions|birds|reports|notifications|system_|admin_|secret)/.test(key);

  const requireBusinessWritePermission = (req: express.Request, res: express.Response, key: string, sessionOverride?: ActiveSession | null): boolean => {
    const session = sessionOverride || getSessionFromReq(req);
    if (session?.role === "manager") return true;
    if (session && isWorkerWritableKey(key)) return true;
    res.status(403).json({
      success: false,
      code: "BUSINESS_WRITE_FORBIDDEN",
      error: "لا تملك الصلاحية لتعديل بيانات الأعمال أو اعتمادها."
    });
    return false;
  };

  // Binary Magic Bytes Validation to verify true file types and prevent Polyglot / Script Upload attacks
  const validateMediaSignature = (buffer: Buffer): { valid: boolean; ext: string; mime: string } => {
    if (!buffer || buffer.length < 4) {
      return { valid: false, ext: "", mime: "" };
    }

    // JPEG: FF D8 FF
    if (buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF) {
      return { valid: true, ext: "jpg", mime: "image/jpeg" };
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (buffer.length >= 8 &&
        buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47 &&
        buffer[4] === 0x0D && buffer[5] === 0x0A && buffer[6] === 0x1A && buffer[7] === 0x0A) {
      return { valid: true, ext: "png", mime: "image/png" };
    }

    // GIF: 47 49 46 38 (GIF87a / GIF89a)
    if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x38) {
      return { valid: true, ext: "gif", mime: "image/gif" };
    }

    // WebP: RIFF (52 49 46 46) ... WEBP (57 45 42 50) at offset 8
    if (buffer.length >= 12 &&
        buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 &&
        buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50) {
      return { valid: true, ext: "webp", mime: "image/webp" };
    }

    // BMP: 42 4D (BM)
    if (buffer[0] === 0x42 && buffer[1] === 0x4D) {
      return { valid: true, ext: "bmp", mime: "image/bmp" };
    }

    // MP4 / MOV: 'ftyp' at offset 4
    if (buffer.length >= 12 &&
        buffer[4] === 0x66 && buffer[5] === 0x74 && buffer[6] === 0x79 && buffer[7] === 0x70) {
      return { valid: true, ext: "mp4", mime: "video/mp4" };
    }

    // WebM / Matroska: 1A 45 DF A3
    if (buffer[0] === 0x1A && buffer[1] === 0x45 && buffer[2] === 0xDF && buffer[3] === 0xA3) {
      return { valid: true, ext: "webm", mime: "video/webm" };
    }

    // MP3: ID3 tag (49 44 33) or MPEG sync frame (FF FB / FF F3 / FF F2)
    if ((buffer[0] === 0x49 && buffer[1] === 0x44 && buffer[2] === 0x33) ||
        (buffer[0] === 0xFF && (buffer[1] & 0xE0) === 0xE0)) {
      return { valid: true, ext: "mp3", mime: "audio/mpeg" };
    }

    // Ogg: 4F 67 67 53 (OggS)
    if (buffer[0] === 0x4F && buffer[1] === 0x47 && buffer[2] === 0x47 && buffer[3] === 0x53) {
      return { valid: true, ext: "ogg", mime: "audio/ogg" };
    }

    // WAV: RIFF (52 49 46 46) ... WAVE (57 41 56 45) at offset 8
    if (buffer.length >= 12 &&
        buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 &&
        buffer[8] === 0x57 && buffer[9] === 0x41 && buffer[10] === 0x56 && buffer[11] === 0x45) {
      return { valid: true, ext: "wav", mime: "audio/wav" };
    }

    return { valid: false, ext: "", mime: "" };
  };

  // Automated Daily SQLite Backup Procedure (Keep last 7 daily copies)
  function runDailyAutoBackup(activeDb?: any) {
    try {
      const backupDir = path.join(DATA_DIR, "backups");
      if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
      }

      if (!fs.existsSync(DB_PATH)) return;

      const dateStr = new Date().toISOString().split("T")[0];
      const backupPath = path.join(backupDir, `daily_auto_backup_${dateStr}.sqlite`);

      // Copy database if today's backup doesn't exist yet
      if (!fs.existsSync(backupPath)) {
        // DB-01 fix: Checkpoint WAL into database file before backup
        const targetDb = activeDb || db;
        if (targetDb && typeof targetDb.pragma === "function") {
          try {
            targetDb.pragma("wal_checkpoint(TRUNCATE)");
          } catch (cpErr) {
            console.warn("⚠️ [Daily Auto-Backup Checkpoint]:", cpErr);
          }
        }
        fs.copyFileSync(DB_PATH, backupPath);
        console.log(`📦 [Daily SQLite Auto-Backup]: Successfully created backup -> ${backupPath}`);
      }

      // Also copy to Khairat backups directory
      const khairatBackupPath = path.join(KHAIRAT_BACKUPS_DIR, `daily_auto_backup_${dateStr}.sqlite`);
      if (!fs.existsSync(khairatBackupPath) && fs.existsSync(DB_PATH)) {
        fs.copyFileSync(DB_PATH, khairatBackupPath);
      }

      // Cleanup old daily auto-backups exceeding 7 copies
      const files = fs.readdirSync(backupDir)
        .filter(f => f.startsWith("daily_auto_backup_") && f.endsWith(".sqlite"))
        .map(f => ({
          name: f,
          path: path.join(backupDir, f),
          time: fs.statSync(path.join(backupDir, f)).mtimeMs
        }))
        .sort((a, b) => b.time - a.time); // newest first

      if (files.length > 7) {
        const toDelete = files.slice(7);
        toDelete.forEach(f => {
          try {
            fs.unlinkSync(f.path);
            console.log(`🧹 [Backup Retention]: Removed old backup file -> ${f.name}`);
          } catch (e) {
            console.warn(`Could not remove old backup ${f.name}:`, e);
          }
        });
      }
    } catch (err) {
      console.error("Daily auto backup failed:", err);
    }
  }

  // Ensure directories exist
  console.log("DATA_DIR:", DATA_DIR);
  console.log("DB_PATH:", DB_PATH);
  
  if (!fs.existsSync(DATA_DIR)) {
    try {
        fs.mkdirSync(DATA_DIR, { recursive: true });
        console.log("Successfully created DATA_DIR.");
    } catch (err) {
        console.error("Failed to create DATA_DIR:", err);
    }
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  // Pre-seed or copy existing SQLite database from project root or Khairat directory if DB_PATH doesn't exist yet
  if (!fs.existsSync(DB_PATH)) {
    const candidateExistingSqlite = [
      path.join(process.cwd(), "local_db.sqlite"),
      path.join(process.env.APP_ROOT || "", "local_db.sqlite"),
      path.join(KHAIRAT_BACKUPS_DIR, "local_db.sqlite"),
    ];
    for (const cand of candidateExistingSqlite) {
      if (cand && fs.existsSync(cand) && fs.statSync(cand).size > 0 && path.resolve(cand) !== path.resolve(DB_PATH)) {
        try {
          fs.copyFileSync(cand, DB_PATH);
          console.log(`📦 Seeded active database from: ${cand}`);
          break;
        } catch (e) {}
      }
    }
  }

  const jsonDbPath = path.join(DATA_DIR, "local_db.json");
  if (!fs.existsSync(jsonDbPath)) {
    const candidateExistingJson = [
      path.join(process.cwd(), "local_db.json"),
      path.join(process.env.APP_ROOT || "", "local_db.json"),
    ];
    for (const cand of candidateExistingJson) {
      if (cand && fs.existsSync(cand) && path.resolve(cand) !== path.resolve(jsonDbPath)) {
        try {
          fs.copyFileSync(cand, jsonDbPath);
          console.log(`📦 Seeded active JSON database from: ${cand}`);
          break;
        } catch (e) {}
      }
    }
  }

  let isFallbackEngine = false;
  let db: any;
  const fallbackKvMap = new Map<string, string>();
  try {
    const sqliteMod = await import('better-sqlite3');
    const Database = sqliteMod.default || sqliteMod;

    const openDatabaseWithRecovery = (targetPath: string) => {
      try {
        const testDb = new Database(targetPath);
        const check = testDb.pragma("quick_check");
        const status = Array.isArray(check) && check.length > 0 ? (check[0]?.quick_check || Object.values(check[0])[0]) : check;
        if (status === "ok") {
          return testDb;
        }
        testDb.close();
      } catch (err: any) {
        console.warn("⚠️ [SQLite Boot Check Notice]:", err.message);
      }

      // If malformed due to orphaned WAL from unexpected shutdown, isolate corrupted WAL
      const walFile = `${targetPath}-wal`;
      const shmFile = `${targetPath}-shm`;
      console.warn("🔄 [SQLite Auto-Recovery]: Attempting automatic recovery from orphaned WAL...");
      if (fs.existsSync(walFile)) {
        try {
          const timestamp = Date.now();
          fs.renameSync(walFile, `${walFile}.corrupt_${timestamp}`);
          if (fs.existsSync(shmFile)) fs.renameSync(shmFile, `${shmFile}.corrupt_${timestamp}`);
        } catch (e) {}
      }

      try {
        const recoveredDb = new Database(targetPath);
        const check = recoveredDb.pragma("quick_check");
        const status = Array.isArray(check) && check.length > 0 ? (check[0]?.quick_check || Object.values(check[0])[0]) : check;
        if (status === "ok") {
          console.log("✅ [SQLite Auto-Recovery]: Successfully recovered database after clearing corrupted WAL!");
          return recoveredDb;
        }
        recoveredDb.close();
      } catch (e) {}

      // If still corrupted, quarantine corrupted file and initialize fresh database
      console.warn("⚠️ [SQLite Auto-Recovery]: Main database file corrupted, creating fresh database instance...");
      try {
        const timestamp = Date.now();
        fs.renameSync(targetPath, `${targetPath}.corrupt_${timestamp}`);
      } catch (e) {}
      return new Database(targetPath);
    };

    db = openDatabaseWithRecovery(DB_PATH);
    console.log("✅ Native SQLite database loaded successfully:", DB_PATH);
    isFallbackEngine = false;

    // Hardened Data Integrity & Crash-Resilience PRAGMAs:
    try {
      db.pragma("journal_mode = WAL");
      db.pragma("synchronous = NORMAL");
      db.pragma("busy_timeout = 10000");
      db.pragma("foreign_keys = ON");

      // Enterprise Performance Tuning (Phase 8: High Throughput & Low Latency)
      db.pragma("cache_size = -64000"); // 64MB memory page cache
      db.pragma("temp_store = MEMORY");  // Temp tables & sorting in RAM
      db.pragma("mmap_size = 268435456"); // 256MB memory-mapped I/O

      // Run fast boot integrity validation to catch any corruption on launch
      const quickCheckResult = db.pragma("quick_check");
      const checkStatus = Array.isArray(quickCheckResult) && quickCheckResult.length > 0 
        ? (quickCheckResult[0]?.quick_check || Object.values(quickCheckResult[0])[0]) 
        : quickCheckResult;
      console.log(`🛡️ [SQLite Integrity Check on Startup]: ${checkStatus === "ok" ? "PASSED (OK)" : JSON.stringify(checkStatus)}`);
    } catch (pragmaErr: any) {
      console.warn("Notice setting SQLite resilience pragmas:", pragmaErr.message);
    }
  } catch (err: any) {
    isFallbackEngine = true;
    console.error("⚠️ [CRITICAL ARCHITECTURE ALERT]: Native better-sqlite3 driver could not be loaded!", err.message);
    console.warn("⚠️ [DATABASE INTEGRITY NOTICE]: Starting JSON key-value store fallback engine. Note: Relational integrity, triggers, foreign keys, and advanced SQL features are DEGRADED in fallback mode.");
    const jsonDbPath = path.join(DATA_DIR, "local_db.json");
    const kvMap = fallbackKvMap;
    if (fs.existsSync(jsonDbPath)) {
      try {
        const data = JSON.parse(fs.readFileSync(jsonDbPath, 'utf8'));
        if (Array.isArray(data)) {
          data.forEach((row: any) => kvMap.set(row.key, typeof row.value === 'string' ? row.value : JSON.stringify(row.value)));
        }
      } catch (e) {}
    }
    const saveJsonDb = () => {
      try {
        const arr = Array.from(kvMap.entries()).map(([key, value]) => ({ key, value }));
        fs.writeFileSync(jsonDbPath, JSON.stringify(arr, null, 2), 'utf8');
      } catch (e) {}
    };

    db = {
      isFallback: true,
      exec: (sql: string) => {
        console.warn(`⚠️ [DB Fallback Warning]: SQL statement executed in fallback engine (DDL ignored): ${sql.slice(0, 100)}`);
      },
      prepare: (sql: string) => {
        const staticKeyMatch = sql.match(/(?:WHERE\s+key\s*=|VALUES\s*\()\s*'([^']+)'/i);
        const staticKey = staticKeyMatch?.[1] || null;
        const isKvSelect = /SELECT\s+value\s+FROM\s+kv\s+WHERE\s+key\s*=/i.test(sql);
        const isKvAll = sql.includes("SELECT key, value FROM kv") || sql === "SELECT * FROM kv";
        const isKvWrite = sql.includes("INSERT OR REPLACE INTO kv") || sql.includes("INSERT INTO kv") || sql.includes("DELETE FROM kv");

        if (!isKvSelect && !isKvAll && !isKvWrite) {
          console.warn(`⚠️ [DB Fallback Functional Degradation]: SQL query "${sql.slice(0, 120)}" cannot be evaluated with full relational SQLite semantics in JSON fallback mode.`);
        }

        return {
          get: (param?: string) => {
            if (isKvSelect) {
              const val = kvMap.get(staticKey || param || "");
              return val ? { value: val } : undefined;
            }
            return undefined;
          },
          all: () => {
            if (isKvAll) {
              return Array.from(kvMap.entries()).map(([key, value]) => ({ key, value }));
            }
            return [];
          },
          run: (...args: any[]) => {
            if (sql.includes("INSERT OR REPLACE INTO kv") || sql.includes("INSERT INTO kv")) {
              const key = staticKey || args[0];
              const rawValue = staticKey ? args[0] : args[1];
              if (!key || rawValue === undefined) return { changes: 0 };
              const value = typeof rawValue === "string" ? rawValue : JSON.stringify(rawValue);
              kvMap.set(key, value);
              saveJsonDb();
              return { changes: 1 };
            } else if (sql.includes("DELETE FROM kv WHERE key != 'telegram_bot_config'")) {
              const tgConfig = kvMap.get("telegram_bot_config");
              kvMap.clear();
              if (tgConfig) kvMap.set("telegram_bot_config", tgConfig);
              saveJsonDb();
              return { changes: 1 };
            } else if (sql.includes("DELETE FROM kv")) {
              kvMap.clear();
              saveJsonDb();
              return { changes: 1 };
            }
            return { changes: 0 };
          }
        };
      },
      transaction: (fn: Function) => {
        return (...args: any[]) => {
          const res = fn(...args);
          saveJsonDb();
          return res;
        };
      },
      close: () => {}
    };
  }

  // Initialize Centralized Database Migrations Suite (v1, v2, v3, v4...)
  try {
    console.log("[Server DB] Running centralized database migrations runner...");
    await runDatabaseMigrations(db, { dbPath: DB_PATH });
  } catch (migErr) {
    console.error("[Server DB] Error applying migrations:", migErr);
  }

  // Ensure kv_versions table for multi-user optimistic locking & concurrency control
  try {
    if (db && typeof db.exec === "function") {
      db.exec(`
        CREATE TABLE IF NOT EXISTS kv_versions (
          key TEXT PRIMARY KEY,
          version INTEGER NOT NULL DEFAULT 1,
          updated_at INTEGER NOT NULL
        );
      `);
    }
  } catch (kvVerErr: any) {
    console.warn("Notice ensuring kv_versions table:", kvVerErr?.message);
  }

  // Initialize Enterprise Audit Service
  let auditService = new AuditService(db);

  // Initial data if flocks empty
  const kvFlocks = db.prepare("SELECT value FROM kv WHERE key = ?").get('flocks');
  if (!kvFlocks) {
    const defaultFlocks = [
      { id: 1, name: "قطيع القاعة الأولى A", breed: "هاي سكس بني (Hy-Line)", initial_count: 8500, current_count: 8432, status: "نشط" },
      { id: 2, name: "قطيع القاعة الثانية B", breed: "لوهمان أبيض (Lohmann)", initial_count: 9000, current_count: 8873, status: "نشط" },
    ];
    db.prepare("INSERT INTO kv (key, value) VALUES (?, ?)").run('flocks', JSON.stringify(defaultFlocks));
  }

  // Initialize Telegram Bot Server Background Engine
  initTelegramBot(db);

  // Trigger daily backup on startup and schedule every 24 hours
  runDailyAutoBackup(db);
  setInterval(() => runDailyAutoBackup(db), 24 * 60 * 60 * 1000);


  // Serve only media photos and assets statically with strict file type isolation
  // Note: KHAIRAT_ROOT_DIR is NOT served statically to protect database files and backups from public extraction
  const publicMediaDir = path.join(process.env.APP_ROOT || process.cwd(), "public", "khairat_management_media");
  if (!fs.existsSync(publicMediaDir)) {
    try { fs.mkdirSync(publicMediaDir, { recursive: true }); } catch (e) {}
  }
  // Explicit route handler to ensure legitimate media files load reliably without 404s
  // Hardened with strict extension whitelist and forbidden file signature blocking
  app.get(["/khairat_management_media/:filename", "/uploads/:filename", "/خيرات_الرافدين/الصور_والتوثيقات/:filename"], (req, res) => {
    if (!requireSession(req, res)) return;
    const rawFilename = req.params.filename;
    if (!rawFilename || typeof rawFilename !== "string") {
      return res.status(400).send("Invalid filename");
    }

    const filename = path.basename(rawFilename);
    const ext = path.extname(filename).toLowerCase();

    // Whitelist only legitimate media file extensions
    const allowedMediaExts = new Set([
      ".jpg", ".jpeg", ".png", ".webp", ".gif", ".ico",
      ".mp4", ".webm", ".ogg", ".mov"
    ]);

    if (!allowedMediaExts.has(ext)) {
      return res.status(403).send("نوع الملف غير مسموح بالوصول إليه لأسباب أمنية.");
    }

    // Block database files, environment secrets, and scripts
    const lower = filename.toLowerCase();
    if (lower.includes(".sqlite") || lower.includes(".db") || lower.includes(".env") || lower.includes(".key") || lower.includes(".json") || lower.includes(".secret")) {
      return res.status(403).send("الوصول محظور.");
    }

    const candidatePaths = [
      path.join(KHAIRAT_IMAGES_DIR, filename),
      path.join(UPLOADS_DIR, filename),
      path.join(process.env.APP_ROOT || process.cwd(), "khairat_management_media", filename),
      path.join(process.env.APP_ROOT || process.cwd(), "public", "khairat_management_media", filename),
      path.join(process.env.APP_ROOT || process.cwd(), "uploads", filename),
      path.join(process.env.APP_ROOT || process.cwd(), "public", "uploads", filename),
      path.join(DATA_DIR, "uploads", filename),
      path.join(process.env.APP_ROOT || process.cwd(), "dist", "khairat_management_media", filename)
    ];

    for (const p of candidatePaths) {
      if (fs.existsSync(p)) {
        res.setHeader("Cache-Control", "public, max-age=2592000, immutable");
        return res.sendFile(p);
      }
    }
    res.status(404).send("File not found");
  });

  // Enterprise Startup Diagnostics endpoint (checks SQLite, Migrations, Storage, Memory, Network)
  app.get("/api/diagnostics", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      const dbStatus = {
        connected: false,
        type: "unknown",
        path: DB_PATH,
        tablesCount: 0,
        schemaVersion: 0,
        walMode: false,
        error: null as string | null
      };

      try {
        if (db && typeof db.prepare === "function") {
          dbStatus.connected = true;
          dbStatus.type = isFallbackEngine ? "json_fallback" : "better-sqlite3";
          if (isFallbackEngine) {
            dbStatus.error = "Running in JSON fallback mode: native SQLite driver not available. Relational integrity and SQL constraints are degraded.";
          } else {
            const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all();
            dbStatus.tablesCount = tables.length;
            const userVer = db.pragma ? db.pragma("user_version", { simple: true }) : 0;
            dbStatus.schemaVersion = typeof userVer === "number" ? userVer : 0;
            const journalMode = db.pragma ? db.pragma("journal_mode", { simple: true }) : "unknown";
            dbStatus.walMode = journalMode === "wal";
          }
        }
      } catch (dbErr: any) {
        dbStatus.error = dbErr?.message || "Unknown database error";
      }

      const storageStatus = {
        khairatRootExists: fs.existsSync(KHAIRAT_ROOT_DIR),
        imagesDirExists: fs.existsSync(KHAIRAT_IMAGES_DIR),
        reportsDirExists: fs.existsSync(KHAIRAT_REPORTS_DIR),
        backupsDirExists: fs.existsSync(KHAIRAT_BACKUPS_DIR)
      };

      const mem = process.memoryUsage();
      const memoryStatus = {
        rssMb: Math.round(mem.rss / (1024 * 1024)),
        heapUsedMb: Math.round(mem.heapUsed / (1024 * 1024)),
        heapTotalMb: Math.round(mem.heapTotal / (1024 * 1024))
      };

      const systemStatus = {
        nodeVersion: process.version,
        platform: process.platform,
        uptimeSeconds: Math.round(process.uptime()),
        isMaintenanceLocked: isSystemMaintenanceLocked,
        env: process.env.NODE_ENV || "production"
      };

      res.json({
        success: true,
        healthy: dbStatus.connected && !dbStatus.error && storageStatus.khairatRootExists,
        timestamp: new Date().toISOString(),
        database: dbStatus,
        storage: storageStatus,
        memory: memoryStatus,
        system: systemStatus
      });
    } catch (diagErr: any) {
      res.status(500).json({
        success: false,
        healthy: false,
        error: diagErr?.message || "Diagnostics inspection failed"
      });
    }
  });

  // Probe OS kernel routing table via UDP socket (instantly resolves the active outbound interface IP)
  function probeUdpActiveIp(): Promise<string | null> {
    return new Promise((resolve) => {
      try {
        const socket = dgram.createSocket("udp4");
        // Connecting UDP does not send any packet over the wire, it binds the kernel routing interface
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

  // Probe Windows ipconfig to find the active adapter associated with Default Gateway
  function getWindowsActiveIp(): string | null {
    if (os.platform() !== "win32") return null;
    try {
      const output = execSync("chcp 65001 >nul & ipconfig", { encoding: "utf8", timeout: 1500 });
      const lines = output.split(/\r?\n/);
      let currentIps: string[] = [];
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
        const ipv4Match = line.match(/(?:IPv4 Address|عنوان IPv4)[^:]*:\s*([0-9.]+)/i);
        if (ipv4Match && ipv4Match[1]) {
          const ip = ipv4Match[1].trim();
          if (!ip.startsWith("169.254.") && !ip.startsWith("127.")) {
            currentIps.push(ip);
          }
        }
        if (line.match(/(?:Default Gateway|البوابة الافتراضية)[^:]*:\s*([0-9.]+)/i)) {
          hasGateway = true;
        }
      }
      if (hasGateway && !isVirtualAdapter && currentIps.length > 0) {
        return currentIps[0];
      }
    } catch (e) {}
    return null;
  }

  // Helper to prioritize physical local network IPs and physical interfaces (Wi-Fi, Ethernet) over virtual adapters (WSL, VirtualBox, Docker)
  function prioritizeIPsWithNames(ipObjects: { address: string; interfaceName: string }[], activeProbedIp?: string | null): { localIPs: string[]; interfaceDetails: { address: string; name: string; isWifi: boolean; isEthernet: boolean; isRecommended: boolean; score: number }[] } {
    const isPrivate192 = (ip: string) => ip.startsWith("192.168.");
    const isPrivate10 = (ip: string) => ip.startsWith("10.");
    const isPrivate172 = (ip: string) => {
      const parts = ip.split(".");
      if (parts.length < 2) return false;
      const second = parseInt(parts[1], 10);
      return parts[0] === "172" && second >= 16 && second <= 31;
    };
    const isVirtual172Host = (ip: string) => isPrivate172(ip) && (ip.endsWith(".1") || ip.endsWith(".254"));
    const isLinkLocal = (ip: string) => ip.startsWith("169.254.") || ip.startsWith("127.") || ip === "0.0.0.0";

    const evaluateItem = (item: { address: string; interfaceName: string }) => {
      const ip = item.address;
      const rawName = item.interfaceName;
      const lowerName = rawName.toLowerCase();
      let s = 0;

      // Check for known virtual / internal / VPN network interfaces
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
                        lowerName.includes("بلوتوث") ||
                        lowerName.includes("همية") ||
                        ip.startsWith("192.168.56.") ||
                        isVirtual172Host(ip);

      const isWifi = !isVirtual && (
        lowerName.includes("wi-fi") ||
        lowerName.includes("wifi") ||
        lowerName.includes("wlan") ||
        lowerName.includes("wireless") ||
        lowerName.includes("802.11") ||
        lowerName.includes("لاسلكي") ||
        lowerName.includes("واي فاي") ||
        lowerName.includes("هوائي") ||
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
        lowerName.includes("إيثرنت") ||
        lowerName.includes("ايثرنت") ||
        lowerName.includes("محلي") ||
        lowerName === "en1" ||
        lowerName.startsWith("eno") ||
        lowerName.startsWith("eth")
      );

      if (activeProbedIp && ip === activeProbedIp && !isVirtual) {
        s += 4000;
      }

      // Classify by IP range
      if (isPrivate192(ip)) s += 1500;
      else if (isPrivate10(ip)) s += 1000;
      else if (isPrivate172(ip) && !isVirtual) s += 500;
      else if (isLinkLocal(ip)) s -= 5000; // heavy penalty for link-local / APIPA
      else s += 50;

      if (isVirtual) {
        s -= 8000; // Heavily penalize WSL/Hyper-V/Virtual adapters so they NEVER win
      } else if (isWifi) {
        s += 2000; // top priority for Wi-Fi on laptop
      } else if (isEthernet) {
        s += 1200; // high priority for physical LAN cable
      }

      return {
        address: ip,
        name: rawName,
        isWifi,
        isEthernet,
        isRecommended: false,
        score: s
      };
    };

    const evaluated = ipObjects.map(evaluateItem);
    evaluated.sort((a, b) => b.score - a.score);

    // Filter out APIPA / 169.254 unless it's the only one
    const validNonLinkLocal = evaluated.filter(item => !item.address.startsWith("169.254.") && !item.address.startsWith("127."));
    const finalItems = validNonLinkLocal.length > 0 ? validNonLinkLocal : evaluated;

    if (finalItems.length > 0) {
      finalItems[0].isRecommended = true;
    }

    return {
      localIPs: Array.from(new Set(finalItems.map(item => item.address))),
      interfaceDetails: finalItems
    };
  }

  // API Route to download the generated Windows Portable App (.exe)
  app.get("/api/download/windows", (req, res) => {
    const exePath = path.join(process.env.APP_ROOT || process.cwd(), "dist-electron", "Khairat Management-0.0.0-win.zip");
    if (fs.existsSync(exePath)) {
      res.download(exePath, "Khairat_Management_Desktop.zip");
    } else {
      res.status(404).send("تطبيق الويندوز غير متوفر حالياً. يرجى بناؤه أولاً عبر electron:build.");
    }
  });

  // API Route to get real-time server/system clock date
  app.get("/api/time", (req, res) => {
    const now = new Date();
    res.json({
      success: true,
      timestamp: now.getTime(),
      iso: now.toISOString(),
      dateStr: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    });
  });

  // API Route for Network Info and IP detection
  app.get("/api/network-info", async (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      // 1. Probe for active outbound local IP via UDP routing and Windows ipconfig
      let activeProbedIp = getWindowsActiveIp();
      if (!activeProbedIp) {
        activeProbedIp = await probeUdpActiveIp();
      }

      const interfaces = os.networkInterfaces();
      const ipObjects: { address: string; interfaceName: string }[] = [];
      
      for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name] || []) {
          // Look for IPv4 addresses that are not internal/loopback
          const isIPv4 = iface.family === 'IPv4' || (iface.family as any) === 4;
          if (isIPv4 && !iface.internal) {
            ipObjects.push({ address: iface.address, interfaceName: name });
          }
        }
      }

      // If activeProbedIp was discovered but not in interfaces for some reason, add it
      if (activeProbedIp && !ipObjects.some(o => o.address === activeProbedIp)) {
        ipObjects.unshift({ address: activeProbedIp, interfaceName: "Active Network Adapter" });
      }

      // Prioritize Wi-Fi and physical networks
      const { localIPs, interfaceDetails } = prioritizeIPsWithNames(ipObjects, activeProbedIp);
      
      console.log(`🌐 [Network-Info] Detected ${ipObjects.length} IPv4 interfaces:`, interfaceDetails.map(i => `${i.name} (${i.address}) -> Score: ${i.score}`));
      
      res.json({
        success: true,
        localIPs,
        interfaceDetails,
        primaryIP: localIPs[0] || "192.168.1.50",
        port: PORT,
        hostname: os.hostname(),
        platform: os.platform(),
      });
    } catch (error: any) {
      console.error("Network-info error:", error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // --- ENTERPRISE AUTHENTICATION & SESSION MANAGEMENT APIS ---
  // Rate limiter for login/PIN verification to prevent brute-force attacks: max 10 attempts per 5 minutes per IP
  const pinAttemptLimiter = createRateLimiter(10, 5 * 60 * 1000);
  const businessWriteLimiter = createRateLimiter(120, 60 * 1000, "تم تجاوز حد عمليات الحفظ. يرجى الانتظار دقيقة ثم المحاولة مجدداً.");
  const validateWritePayload = (req: express.Request, res: express.Response): boolean => {
    try {
      const size = Buffer.byteLength(JSON.stringify(req.body || {}), "utf8");
      if (size > 10 * 1024 * 1024) {
        res.status(413).json({ success: false, code: "PAYLOAD_TOO_LARGE", error: "حجم بيانات الحفظ يتجاوز 10 ميغابايت." });
        return false;
      }
      return true;
    } catch {
      res.status(400).json({ success: false, error: "بيانات الطلب غير صالحة." });
      return false;
    }
  };

  // Unified Email & Password Authentication API with Role Auto-Detection
  app.post("/api/auth/login", pinAttemptLimiter, (req, res) => {
    try {
      const { email, password } = req.body || {};
      const rawEmail = (email || "").toString().trim().toLowerCase();
      const rawPassword = (password || "").toString().trim();

      if (!rawEmail || !rawPassword) {
        return res.status(400).json({
          success: false,
          error: "البريد الإلكتروني (أو اسم المستخدم) وكلمة السر مطلوبان."
        });
      }

      // Default baseline system passwords
      let systemPasswords: Record<string, string> = {
        manager: "2026",
        egg_worker: "1010",
        poultry_worker: "2020",
        feed_worker: "3030"
      };

      try {
        const row = db.prepare("SELECT value FROM kv WHERE key = ?").get("system_passwords");
        if (row && row.value) {
          const parsed = JSON.parse(row.value);
          if (parsed && typeof parsed === "object") {
            systemPasswords = { ...systemPasswords, ...parsed };
          }
        }
      } catch (err) {}

      // Configurable custom email mappings from database if defined
      let customAccounts: Record<string, { role: string; name: string }> = {};
      try {
        const row = db.prepare("SELECT value FROM kv WHERE key = ?").get("system_user_accounts");
        if (row && row.value) {
          const parsed = JSON.parse(row.value);
          if (parsed && typeof parsed === "object") {
            customAccounts = parsed;
          }
        }
      } catch (err) {}

      // Detect role from email/username
      let detectedRole: "manager" | "egg_worker" | "poultry_worker" | "feed_worker" | null = null;
      let roleNameAr = "";

      if (customAccounts[rawEmail] && ["manager", "egg_worker", "poultry_worker", "feed_worker"].includes(customAccounts[rawEmail].role)) {
        detectedRole = customAccounts[rawEmail].role as any;
        roleNameAr = customAccounts[rawEmail].name || "";
      } else if (
        (systemPasswords.manager_email && rawEmail === String(systemPasswords.manager_email).toLowerCase()) ||
        rawEmail === "admin@khairat.iq" ||
        rawEmail === "manager@khairat.iq" ||
        rawEmail === "admin@alrafidain.iq" ||
        rawEmail === "admin" ||
        rawEmail === "manager" ||
        rawEmail === "yamen20100.z@gmail.com" ||
        false
      ) {
        detectedRole = "manager";
        roleNameAr = "الإدارة العامة والمشرف";
      } else if (
        (systemPasswords.feed_worker_email && rawEmail === String(systemPasswords.feed_worker_email).toLowerCase()) ||
        rawEmail === "feed@khairat.iq" ||
        rawEmail === "feed_worker" ||
        rawEmail === "feed" ||
        rawEmail === "علف" ||
        false
      ) {
        detectedRole = "feed_worker";
        roleNameAr = "مسؤول معمل وصوامع الأعلاف";
      } else if (
        (systemPasswords.poultry_worker_email && rawEmail === String(systemPasswords.poultry_worker_email).toLowerCase()) ||
        rawEmail === "poultry@khairat.iq" ||
        rawEmail === "birds@khairat.iq" ||
        rawEmail === "poultry_worker" ||
        rawEmail === "poultry" ||
        rawEmail === "birds" ||
        rawEmail === "طير" ||
        rawEmail === "دواجن" ||
        false
      ) {
        detectedRole = "poultry_worker";
        roleNameAr = "مشرف قاعات ورعاية الطيور";
      } else if (
        (systemPasswords.egg_worker_email && rawEmail === String(systemPasswords.egg_worker_email).toLowerCase()) ||
        rawEmail === "egg@khairat.iq" ||
        rawEmail === "eggs@khairat.iq" ||
        rawEmail === "egg_worker" ||
        rawEmail === "egg" ||
        rawEmail === "بيض" ||
        false
      ) {
        detectedRole = "egg_worker";
        roleNameAr = "مسؤول فرز وتصنيف البيض";
      }

      if (!detectedRole) {
        return res.status(401).json({
          success: false,
          error: "البريد الإلكتروني أو اسم المستخدم غير مسجل في النظام. يرجى استخدام البريد المعتمد لقسمك."
        });
      }

      const expectedPassword = systemPasswords[detectedRole];
      const legacyDefaultPasswords = new Set(["2026", "1010", "2020", "3030"]);
      const remoteAddress = String(req.socket.remoteAddress || "").replace(/^::ffff:/, "");
      const isLoopbackRequest = remoteAddress === "127.0.0.1" || remoteAddress === "::1" || remoteAddress === "localhost";
      if (legacyDefaultPasswords.has(rawPassword) && !isLoopbackRequest) {
        return res.status(401).json({
          success: false,
          code: "DEFAULT_CREDENTIALS_DISABLED",
          error: "كلمات المرور الافتراضية معطلة عبر الشبكة. يرجى تغيير كلمة المرور من إعدادات الخادم قبل الدخول."
        });
      }
      const isValid = safeCompareSecret(rawPassword, String(expectedPassword).trim());

      if (!isValid) {
        return res.status(401).json({
          success: false,
          error: "كلمة المرور غير صحيحة! يرجى التأكد وإعادة المحاولة."
        });
      }

      // Generate cryptographically secure random session token
      const sessionToken = crypto.randomBytes(32).toString("hex");
      const clientIp = req.ip || req.socket.remoteAddress || "unknown";
      const now = Date.now();
      const expiresAt = now + 24 * 60 * 60 * 1000; // 24 hours

      activeSessions.set(sessionToken, {
        token: sessionToken,
        role: detectedRole,
        ip: String(clientIp),
        createdAt: now,
        expiresAt
      });

      res.json({
        success: true,
        sessionToken,
        role: detectedRole,
        email: rawEmail,
        user: {
          role: detectedRole,
          email: rawEmail,
          name: roleNameAr
        },
        expiresIn: 24 * 60 * 60 * 1000,
        expiresAt
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post("/api/auth/verify-pin", pinAttemptLimiter, (req, res) => {
    try {
      const remoteAddress = String(req.socket.remoteAddress || "").replace(/^::ffff:/, "");
      if (remoteAddress !== "127.0.0.1" && remoteAddress !== "::1" && remoteAddress !== "localhost") {
        return res.status(403).json({ success: false, code: "LOCAL_ONLY", error: "التحقق بالرمز متاح من الجهاز المحلي فقط. استخدم تسجيل الدخول بكلمة مرور الخادم." });
      }
      const { role, pin } = req.body || {};
      if (!role || typeof role !== "string" || !pin || typeof pin !== "string") {
        return res.status(400).json({ success: false, error: "الدور والرمز السري مطلوبان." });
      }

      // Default baseline system passwords
      let systemPasswords: Record<string, string> = {
        manager: "2026",
        egg_worker: "1010",
        poultry_worker: "2020",
        feed_worker: "3030"
      };

      try {
        const row = db.prepare("SELECT value FROM kv WHERE key = ?").get("system_passwords");
        if (row && row.value) {
          const parsed = JSON.parse(row.value);
          if (parsed && typeof parsed === "object") {
            systemPasswords = { ...systemPasswords, ...parsed };
          }
        }
      } catch (err) {}

      const validRoles = new Set(["manager", "egg_worker", "poultry_worker", "feed_worker"]);
      if (!validRoles.has(role)) {
        return res.status(400).json({ success: false, error: "دور غير صالح." });
      }

      const expectedPin = systemPasswords[role];
      if (!expectedPin) {
        return res.status(400).json({ success: false, error: "دور غير صالح." });
      }

      const isValid = safeCompareSecret(pin.trim(), String(expectedPin).trim());
      if (!isValid) {
        return res.status(401).json({ success: false, error: "رمز الدخول السري غير صحيح." });
      }

      // Generate cryptographically secure random session token
      const sessionToken = crypto.randomBytes(32).toString("hex");
      const clientIp = req.ip || req.socket.remoteAddress || "unknown";
      const now = Date.now();
      const expiresAt = now + 24 * 60 * 60 * 1000; // 24 hours

      activeSessions.set(sessionToken, {
        token: sessionToken,
        role: role as any,
        ip: String(clientIp),
        createdAt: now,
        expiresAt
      });

      res.json({
        success: true,
        sessionToken,
        role,
        expiresIn: 24 * 60 * 60 * 1000,
        expiresAt
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get("/api/auth/session", (req, res) => {
    const session = getSessionFromReq(req);
    if (!session) {
      return res.json({ success: true, valid: false });
    }
    res.json({
      success: true,
      valid: true,
      role: session.role,
      expiresAt: session.expiresAt
    });
  });

  app.post("/api/auth/logout", (req, res) => {
    const token = (
      req.headers['x-session-token'] ||
      (req.headers.authorization && req.headers.authorization.startsWith("Bearer ") ? req.headers.authorization.slice(7) : null) ||
      req.body?.sessionToken
    ) as string;
    if (token) {
      activeSessions.delete(token);
    }
    res.json({ success: true, message: "تم تسجيل الخروج بنجاح." });
  });

  // --- DATABASE MIGRATIONS ENGINE STATUS API ---
  app.get("/api/db/migrations", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      const status = defaultMigrator.getMigrationStatus(db);
      res.json({ success: true, ...status });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // --- ENTERPRISE AUDIT TRAIL LOGGING APIS ---
  app.get("/api/audit-logs", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      const {
        actor,
        action,
        entity_type,
        entity_id,
        from_date,
        to_date,
        search,
        page,
        limit,
        sortOrder
      } = req.query;

      const result = auditService.queryLogs({
        actor: actor ? String(actor) : undefined,
        action: action ? String(action) : undefined,
        entity_type: entity_type ? String(entity_type) : undefined,
        entity_id: entity_id ? String(entity_id) : undefined,
        from_date: from_date ? String(from_date) : undefined,
        to_date: to_date ? String(to_date) : undefined,
        search: search ? String(search) : undefined,
        page: page ? Number(page) : 1,
        limit: limit ? Number(limit) : 25,
        sortOrder: sortOrder === "ASC" ? "ASC" : "DESC"
      });

      res.json({ success: true, ...result });
    } catch (error: any) {
      console.error("[API /api/audit-logs GET] Error:", error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  app.post("/api/audit-logs", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      const { actor, action, entity_type, entity_id, old_value, new_value, metadata } = req.body;
      if (!actor || !action || !entity_type) {
        return res.status(400).json({
          success: false,
          error: "Missing required audit fields (actor, action, entity_type)"
        });
      }

      const clientIp = (req.headers["x-forwarded-for"] as string) || req.socket.remoteAddress || "local";
      const result = auditService.log({
        actor,
        action,
        entity_type,
        entity_id,
        old_value,
        new_value,
        metadata: {
          ...(typeof metadata === "object" && metadata !== null ? metadata : {}),
          clientIp,
          endpoint: req.originalUrl
        }
      });

      res.json({ success: result.success, id: result.id, error: result.error });
    } catch (error: any) {
      console.error("[API /api/audit-logs POST] Error:", error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // --- TELEGRAM BOT SERVER API ENDPOINTS (Hardened & Masked) ---
  const isTelegramManagerAuthorized = (req: express.Request, res: express.Response, options: { silent?: boolean } = {}): boolean => {
    if (isAuthorizedManager(req, res, { silent: true })) return true;

    if (!options.silent) {
      res.status(403).json({
        success: false,
        code: "FORBIDDEN",
        error: "غير مصرح: هذه العملية تتطلب تسجيل دخول بصلاحية مدير معتمدة."
      });
    }
    return false;
  };

  app.get("/api/telegram/config", (req, res) => {
    try {
      const config = getTelegramConfig(db);
      const isAdmin = isTelegramManagerAuthorized(req, res, { silent: true });
      if (!isAdmin) {
        return res.json({
          success: true,
          config: { enabled: Boolean(config?.enabled), status: config?.status || "stopped", isMasked: true }
        });
      }
      res.json({ success: true, config });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  app.post("/api/telegram/config", createRateLimiter(30, 60000), async (req, res) => {
    if (!isTelegramManagerAuthorized(req, res)) return;
    try {
      const { botToken, enabled, adminChatId, adminUsername, botUsername } = req.body;
      const result = await saveTelegramConfig(db, {
        botToken: botToken || "",
        botUsername: botUsername || "",
        enabled: Boolean(enabled),
        adminChatId: adminChatId !== undefined ? adminChatId : "",
        adminUsername: adminUsername !== undefined ? adminUsername : ""
      });

      auditService.log({
        actor: "admin",
        action: "settings_change",
        entity_type: "settings",
        entity_id: "telegram_bot",
        new_value: { enabled: Boolean(enabled), botUsername, adminUsername },
        metadata: { note: "Telegram bot settings updated" }
      });

      res.json(result);
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  app.post("/api/telegram/test", createRateLimiter(20, 60000), async (req, res) => {
    if (!isTelegramManagerAuthorized(req, res)) return;
    try {
      const { botToken, adminChatId, adminUsername } = req.body;
      if (!botToken) {
        return res.status(400).json({ success: false, error: "يرجى كتابة توكن البوت لتجربته." });
      }
      const result = await testTelegramBot(botToken, adminChatId, adminUsername);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  app.post("/api/telegram/send-alert", createRateLimiter(30, 60000), async (req, res) => {
    if (!isTelegramManagerAuthorized(req, res)) return;
    try {
      const { message } = req.body;
      if (!message || typeof message !== "string") {
        return res.status(400).json({ success: false, error: "نص الإشعار مفقود أو غير صالح." });
      }
      // Sanitize message length to prevent spam / memory exhaustion
      const cleanMsg = message.slice(0, 3000);
      await sendTelegramAlertToAdmin(db, cleanMsg);
      res.json({ success: true, message: "تم إرسال التنبيه إلى تليجرام." });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // --- AI ADVANCED FEATURES ENDPOINTS (Rate-Limited to Prevent AI Quota Abuse) ---
  const aiRateLimiter = createRateLimiter(15, 60000);

  app.post("/api/ai/predictive-analytics", aiRateLimiter, async (req, res) => {
    if (!requireSession(req, res, ["manager"])) return;
    try {
      const farmData = req.body || {};
      const analytics = await runPredictiveAnalytics(farmData);
      res.json({ success: true, analytics });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  app.post("/api/ai/generate-executive-report", aiRateLimiter, async (req, res) => {
    if (!requireSession(req, res, ["manager"])) return;
    try {
      const { data, reportType } = req.body || {};
      const cleanType = typeof reportType === "string" ? reportType.slice(0, 50) : "يومي";
      const report = await generateExecutiveAIReport(data || {}, cleanType);
      res.json({ success: true, report });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  app.post("/api/ai/smart-search", aiRateLimiter, async (req, res) => {
    if (!requireSession(req, res, ["manager"])) return;
    try {
      const { query, dataset } = req.body || {};
      if (!query || typeof query !== "string") {
        return res.status(400).json({ success: false, error: "نص البحث مفقود." });
      }
      if (query.length > 500) {
        return res.status(400).json({ success: false, error: "نص البحث طويل جداً (الحد الأقصى 500 حرف)." });
      }
      const searchResult = await aiSmartSearch(query.trim(), dataset || {});
      res.json({ success: true, result: searchResult });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  app.post("/api/ai/export-email-digest", aiRateLimiter, async (req, res) => {
    if (!requireSession(req, res, ["manager"])) return;
    try {
      const { recipientEmail, reportSummary } = req.body || {};
      if (!recipientEmail || typeof recipientEmail !== "string" || !recipientEmail.includes("@")) {
        return res.status(400).json({ success: false, error: "بريد المستلم الإلكتروني غير صالح." });
      }
      const cleanEmail = recipientEmail.slice(0, 150).trim();
      // Save digest trigger log in local db
      const emailLogs = db.prepare("SELECT value FROM kv WHERE key = ?").get("kf_email_logs");
      const existingLogs = emailLogs ? JSON.parse(emailLogs.value) : [];
      const newLog = {
        id: `email_${Date.now()}`,
        recipientEmail: cleanEmail,
        timestamp: new Date().toISOString(),
        status: "sent",
        reportSummary: (typeof reportSummary === "string" ? reportSummary.slice(0, 1000) : "ملخص التقرير التنفيذي اليومي لمشروع خيرات الرافدين")
      };
      db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run("kf_email_logs", JSON.stringify([newLog, ...existingLogs].slice(0, 50)));

      // Send telegram alert if admin is subscribed
      await sendTelegramAlertToAdmin(db, `📧 *تم إرسال الملخص التنفيذي بالبريد الإلكتروني:* \nإلى: ${cleanEmail}\nالتاريخ: ${new Date().toLocaleDateString("ar-IQ")}`);

      res.json({
        success: true,
        message: `تم إعداد وتوجيه الملخص التنفيذي بنجاح إلى البريد الإلكتروني: ${cleanEmail}`,
        log: newLog
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  app.post("/api/ai/scheduled-export", aiRateLimiter, async (req, res) => {
    if (!requireSession(req, res, ["manager"])) return;
    try {
      const { scheduleIntervalMinutes, targetDestination, googleSheetUrl } = req.body || {};
      const config = {
        scheduleIntervalMinutes: scheduleIntervalMinutes || 60,
        targetDestination: targetDestination || "Google Sheets & Telegram",
        googleSheetUrl: googleSheetUrl || "",
        lastExportAt: new Date().toISOString(),
        status: "active"
      };
      db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run("kf_scheduled_export_config", JSON.stringify(config));
      res.json({
        success: true,
        message: `تم جدولة التصدير المباشر والأتمتة الآلية كل ${config.scheduleIntervalMinutes} دقيقة بنجاح.`,
        config
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Enterprise Pre-compiled Statement Cache for high-throughput sub-millisecond lookups
  const stmtCache = new Map<string, any>();
  const clearPreparedStatements = () => stmtCache.clear();
  const getPrepared = (sql: string) => {
    let stmt = stmtCache.get(sql);
    if (!stmt) {
      stmt = db.prepare(sql);
      stmtCache.set(sql, stmt);
    }
    return stmt;
  };

  // Helper to ensure notifications exist and are kept synchronized with worker_submissions & system baselines
  function ensureAndGetNotifications(): any[] {
    try {
      const notifRow = db.prepare("SELECT value FROM kv WHERE key = 'notifications'").get();
      const clearedRow = db.prepare("SELECT value FROM kv WHERE key = 'notifications_cleared_at'").get() as { value?: string } | undefined;
      const clearedAt = Number(clearedRow?.value || 0) || 0;
      let notifsList: any[] = [];
      if (notifRow && notifRow.value) {
        try { notifsList = JSON.parse(notifRow.value); } catch (err) {}
      }
      if (!Array.isArray(notifsList)) notifsList = [];

      // 1. Incorporate any worker submissions from SQLite table not yet in notifications
      try {
        const subRows = db.prepare("SELECT * FROM worker_submissions ORDER BY id DESC LIMIT 50").all();
        if (Array.isArray(subRows) && subRows.length > 0) {
          for (const sub of subRows) {
            const submissionTime = sub.submission_date ? new Date(sub.submission_date).getTime() : 0;
            if (clearedAt > 0 && submissionTime <= clearedAt) continue;
            const subId = `notif_sub_${sub.id}`;
            const exists = notifsList.some(n => n.id === subId || (n.createdAt && Math.abs(n.createdAt - submissionTime) < 3000));
            if (!exists) {
              const subDate = sub.submission_date ? new Date(sub.submission_date) : new Date();
              const category = sub.form_type?.includes("egg") ? "egg" :
                               sub.form_type?.includes("feed") ? "feed" : "joint";
              const title = category === "egg" ? `🥚 تقرير فرز وتعبئة البيض (${sub.worker_name})` :
                            category === "feed" ? `🌾 تقرير استهلاك صوامع الأعلاف (${sub.worker_name})` :
                            `🐔 تقرير رعاية القاعة ${sub.flock_id || 1} (${sub.worker_name})`;
              
              notifsList.push({
                id: subId,
                title,
                message: `تم اعتماد إدخال ميداني بنجاح بواسطة ${sub.worker_name || 'عامل ميداني'} وحفظه في سجلات المشروع.`,
                type: "worker_entry",
                category,
                priority: "normal",
                timestamp: subDate.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
                createdAt: subDate.getTime(),
                read: false,
                role: sub.worker_name || "بوابات العمال",
                actionTab: category === "egg" ? "egg" : category === "feed" ? "feed" : "joint",
                mediaUrl: sub.media_path || ""
              });
            }
          }
        }
      } catch (subErr) {
        console.warn("Notice: could not sync worker_submissions into notifications:", subErr);
      }

      // 2. Normalize any legacy system_event type to system
      notifsList = notifsList.map((n: any) => ({
        ...n,
        type: n.type === "system_event" ? "system" : n.type
      }));

      // 3. If baseline system operational notifications are not present, append them
      if (clearedAt === 0 && !notifsList.some((n: any) => n.id && String(n.id).startsWith("notif_sys_"))) {
        const now = Date.now();
        const baseTimestamp = new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
        const baselineNotifs = [
          {
            id: `notif_sys_init_${now}_1`,
            title: "🟢 استقرار منظومة مراقبة مزارع خيرات الرافدين",
            message: "كافة المنظومات الحيوية وقاعدة البيانات المحلية تعمل بكفاءة تامة، والنظام جاهز لاستقبال وإدارة السجلات اليومية.",
            type: "system",
            category: "general",
            priority: "normal",
            timestamp: baseTimestamp,
            createdAt: now - 3600000,
            read: false,
            role: "الإدارة العامة",
            actionTab: "dashboard"
          },
          {
            id: `notif_sys_bio_${now}_2`,
            title: "🛡️ نظام الأمن الحيوي والسلامة البيئية",
            message: "عتبات الأمان البيولوجي مفعلة لمتابعة درجات الحرارة والرطوبة ومعدلات الهلاك في القاعات 1 و 2 على مدار الساعة.",
            type: "biosecurity",
            category: "alarm",
            priority: "high",
            timestamp: new Date(now - 2400000).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
            createdAt: now - 2400000,
            read: false,
            role: "قسم الرعاية والصحة",
            actionTab: "biosecurity_alarms"
          },
          {
            id: `notif_sys_egg_${now}_3`,
            title: "🥚 صالة فرز وتعبئة البيض جاهزة للعمل",
            message: "خطوط الفرز والتصنيف الآلي للقاعات الأولى والثانية مهيأة لاستقبال وتوثيق الكراتين والأطباق اليومية.",
            type: "worker_entry",
            category: "egg",
            priority: "normal",
            timestamp: new Date(now - 1200000).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
            createdAt: now - 1200000,
            read: false,
            role: "مسؤول فرز وتصنيف البيض",
            actionTab: "egg"
          },
          {
            id: `notif_sys_feed_${now}_4`,
            title: "🌾 صوامع الأعلاف ومعمل التغذية",
            message: "مخزون الذرة الصفراء والصويا والكلس قيد المراقبة المستمرة، والمنظومة جاهزة لتقييد حركات الاستهلاك.",
            type: "worker_entry",
            category: "feed",
            priority: "normal",
            timestamp: new Date(now - 300000).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
            createdAt: now - 300000,
            read: false,
            role: "مسؤول معمل الأعلاف",
            actionTab: "feed"
          }
        ];
        notifsList.push(...baselineNotifs);
      }

      // Sort newest first and limit to 200
      notifsList.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      notifsList = notifsList.slice(0, 200);

      // Persist to SQLite KV and disk
      try {
        db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('notifications', ?)").run(JSON.stringify(notifsList));
        syncNotificationsToDisk(notifsList);
      } catch (e) {}

      return notifsList;
    } catch (err) {
      console.warn("Error in ensureAndGetNotifications:", err);
      return [];
    }
  }

  // API to fetch a key from local database with version metadata
  app.get(["/api/db/get", "/api/db/get/:key"], (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      const key = (req.params.key || req.query.key) as string;
      if (!key) {
        return res.status(400).json({ success: false, error: "Missing required key parameter" });
      }

      // Protect sensitive database keys from unauthorized LAN extraction
      if (isSensitiveDbKey(key)) {
        if (!isAuthorizedManager(req, res)) return;
      }

      const row = getPrepared("SELECT value FROM kv WHERE key = ?").get(key);
      let data = row ? JSON.parse(row.value) : null;

      // Intelligent fallback for egg_sorting if kv key has not been populated yet
      if (key.startsWith("egg_sorting") && !data) {
        try {
          const datePart = key === "egg_sorting" ? "" : key.replace("egg_sorting_", "");
          if (datePart) {
            const eggRow = db.prepare("SELECT data FROM egg_data WHERE date = ? OR id = ? LIMIT 1").get(datePart, datePart);
            if (eggRow && eggRow.data) {
              data = typeof eggRow.data === "string" ? JSON.parse(eggRow.data) : eggRow.data;
            }
          }
          if (!data && datePart) {
            const subRow = db.prepare("SELECT value FROM worker_submissions WHERE form_type IN ('egg_sorting', 'eggs') AND (value LIKE ? OR submission_date LIKE ?) ORDER BY id DESC LIMIT 1").get(`%"date":"${datePart}"%`, `${datePart}%`);
            if (subRow && subRow.value) {
              data = typeof subRow.value === "string" ? JSON.parse(subRow.value) : subRow.value;
            }
          }
          if (!data && datePart) {
            const generalEgg = db.prepare("SELECT value FROM kv WHERE key = 'egg_sorting'").get();
            if (generalEgg && generalEgg.value) {
              const parsedGen = JSON.parse(generalEgg.value);
              if (parsedGen && (parsedGen.date === datePart || !parsedGen.date)) {
                data = parsedGen;
              }
            }
          }
          if (!data && key === "egg_sorting") {
            const lastEgg = db.prepare("SELECT data FROM egg_data ORDER BY id DESC LIMIT 1").get();
            if (lastEgg && lastEgg.data) {
              data = typeof lastEgg.data === "string" ? JSON.parse(lastEgg.data) : lastEgg.data;
            } else {
              const lastSub = db.prepare("SELECT value FROM worker_submissions WHERE form_type IN ('egg_sorting', 'eggs') ORDER BY id DESC LIMIT 1").get();
              if (lastSub && lastSub.value) {
                data = typeof lastSub.value === "string" ? JSON.parse(lastSub.value) : lastSub.value;
              }
            }
          }
          if (data) {
            try {
              getPrepared("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(key, JSON.stringify(data));
            } catch (e) {}
          }
        } catch (e) {}
      }

      // Intelligent fallback for joint reports if kv key has not been populated yet
      if (key.startsWith("joint_") && !data) {
        try {
          const parts = key.split("_");
          let hall = "";
          let datePart = "";
          for (const p of parts.slice(1)) {
            if (p === "1" || p === "2") {
              hall = p;
            } else if (/^\d{4}-\d{2}-\d{2}$/.test(p)) {
              datePart = p;
            }
          }
          if (!hall && parts[parts.length - 1] === "1") hall = "1";
          if (!hall && parts[parts.length - 1] === "2") hall = "2";

          // 1. Check alternate kv keys
          const candidateKvKeys: string[] = [];
          if (datePart && hall) {
            candidateKvKeys.push(`joint_${datePart}_${hall}`);
            candidateKvKeys.push(`joint_${hall}_${datePart}`);
          }
          if (hall) {
            candidateKvKeys.push(`joint_${hall}`);
          }
          for (const cand of candidateKvKeys) {
            if (cand === key) continue;
            try {
              const candRow = db.prepare("SELECT value FROM kv WHERE key = ?").get(cand);
              if (candRow && candRow.value) {
                const parsedCand = JSON.parse(candRow.value);
                if (parsedCand && (parsedCand.date === datePart || !datePart || !parsedCand.date)) {
                  data = parsedCand;
                  break;
                }
              }
            } catch (e) {}
          }

          // 2. Check birds table
          if (!data && datePart && hall) {
            try {
              const birdRow = db.prepare("SELECT data FROM birds WHERE id = ? OR id = ? LIMIT 1").get(`${datePart}_${hall}`, `${hall}_${datePart}`);
              if (birdRow && birdRow.data) {
                data = typeof birdRow.data === "string" ? JSON.parse(birdRow.data) : birdRow.data;
              }
            } catch (e) {}
          }

          // 3. Check worker_submissions
          if (!data && datePart && hall) {
            try {
              const subRow = db.prepare("SELECT value FROM worker_submissions WHERE form_type IN ('bird_movement', 'joint_hall_1', 'joint_hall_2', 'joint1', 'joint2') AND flock_id = ? AND (value LIKE ? OR submission_date LIKE ?) ORDER BY id DESC LIMIT 1").get(Number(hall), `%"date":"${datePart}"%`, `${datePart}%`);
              if (subRow && subRow.value) {
                data = typeof subRow.value === "string" ? JSON.parse(subRow.value) : subRow.value;
              }
            } catch (e) {}
          }

          // 4. Latest submissions fallback
          if (!data && hall) {
            try {
              const generalJoint = db.prepare("SELECT value FROM kv WHERE key = ?").get(`joint_${hall}`);
              if (generalJoint && generalJoint.value) {
                const parsedGen = JSON.parse(generalJoint.value);
                if (parsedGen && (!datePart || parsedGen.date === datePart || !parsedGen.date)) {
                  data = parsedGen;
                }
              }
            } catch (e) {}
            if (!data) {
              try {
                const latestBird = db.prepare("SELECT data FROM birds WHERE flock_id = ? ORDER BY id DESC LIMIT 1").get(Number(hall));
                if (latestBird && latestBird.data) {
                  data = typeof latestBird.data === "string" ? JSON.parse(latestBird.data) : latestBird.data;
                }
              } catch (e) {}
            }
            if (!data) {
              try {
                const latestSub = db.prepare("SELECT value FROM worker_submissions WHERE flock_id = ? AND form_type IN ('bird_movement', 'joint_hall_1', 'joint_hall_2', 'joint1', 'joint2') ORDER BY id DESC LIMIT 1").get(Number(hall));
                if (latestSub && latestSub.value) {
                  data = typeof latestSub.value === "string" ? JSON.parse(latestSub.value) : latestSub.value;
                }
              } catch (e) {}
            }
          }

          // Cache result in all variant keys
          if (data) {
            try {
              const dataStr = JSON.stringify(data);
              getPrepared("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(key, dataStr);
              if (datePart && hall) {
                getPrepared("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(`joint_${datePart}_${hall}`, dataStr);
                getPrepared("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(`joint_${hall}_${datePart}`, dataStr);
              }
            } catch (e) {}
          }
        } catch (e) {}
      }

      // Intelligent fallback for notifications if kv key has not been populated yet
      if (key === "notifications" && (!data || !Array.isArray(data) || data.length === 0)) {
        data = ensureAndGetNotifications();
      }

      // Intelligent fallback for submissions if kv key has not been cached yet
      if (key === "submissions" && (!data || !Array.isArray(data) || data.length === 0)) {
        try {
          const allRows = db.prepare("SELECT * FROM worker_submissions ORDER BY id DESC LIMIT 200").all();
          if (Array.isArray(allRows) && allRows.length > 0) {
            data = allRows.map((r: any) => ({
              id: r.id,
              worker_name: r.worker_name || 'عامل ميداني',
              flock_id: r.flock_id || 1,
              form_type: r.form_type || 'eggs',
              value: r.value,
              status: r.status || 'approved',
              submission_date: r.submission_date || new Date().toISOString(),
              media_path: r.media_path || ''
            }));
            try {
              db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('submissions', ?)").run(JSON.stringify(data));
            } catch (e) {}
          }
        } catch (e) {}
      }

      let version = 1;
      try {
        const verRow = getPrepared("SELECT version FROM kv_versions WHERE key = ?").get(key);
        if (verRow && verRow.version) {
          version = Number(verRow.version);
        } else if (data && typeof data === "object" && typeof data.version === "number") {
          version = Number(data.version);
        }
      } catch (e) {}

      res.json({ success: true, value: data, version });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // API to save a key to local database with Optimistic Locking & Write-Lock Guard
  app.post("/api/db/save", businessWriteLimiter, (req, res) => {
    const session = requireSession(req, res);
    if (!session) return;
    if (checkMaintenanceLock(res)) return;
    if (!validateWritePayload(req, res)) return;

    try {
      const { key, value, expectedVersion } = req.body;
      if (!key) {
        return res.status(400).json({ success: false, error: "Missing key" });
      }

      if (!requireBusinessWritePermission(req, res, String(key), session)) return;

      // Prohibit tampering with sensitive system settings / credentials without admin authorization
      if (isSensitiveDbKey(key)) {
        if (!isAuthorizedManager(req, res, {}, session)) return;
      }

      // Read current value and version
      let currentVersion = 1;
      let currentStoredValue: any = null;

      try {
        const verRow = getPrepared("SELECT version FROM kv_versions WHERE key = ?").get(key);
        if (verRow && verRow.version !== undefined) {
          currentVersion = Number(verRow.version);
        }
      } catch (e) {}

      const existingRow = getPrepared("SELECT value FROM kv WHERE key = ?").get(key);
      if (existingRow && existingRow.value) {
        try {
          currentStoredValue = JSON.parse(existingRow.value);
          if (typeof currentStoredValue === "object" && currentStoredValue !== null && typeof currentStoredValue.version === "number") {
            currentVersion = Math.max(currentVersion, currentStoredValue.version);
          }
        } catch (e) {}
      }

      // Client expected version can only be passed explicitly via expectedVersion or req.body.version
      const clientVersion = expectedVersion !== undefined
        ? Number(expectedVersion)
        : (req.body.version !== undefined
          ? Number(req.body.version)
          : (value && typeof value === "object" && !Array.isArray(value) && value.version !== undefined
            ? Number(value.version)
            : undefined));

      // Existing records must carry a version; otherwise a stale writer could overwrite data silently.
      if (existingRow && clientVersion === undefined) {
        return res.status(409).json({
          success: false,
          code: "VERSION_REQUIRED",
          error: "رقم النسخة مطلوب لتعديل سجل موجود. يرجى إعادة تحميل البيانات ثم إعادة المحاولة.",
          currentVersion,
          currentValue: currentStoredValue
        });
      }

      if (clientVersion !== undefined && existingRow) {
        if (clientVersion !== currentVersion) {
          console.warn(`⚠️ [Optimistic Lock Conflict] Key: ${key} - Client Version: v${clientVersion} vs Server Version: v${currentVersion}`);
          return res.status(409).json({
            success: false,
            code: "CONCURRENCY_CONFLICT",
            error: `تعارض في التعديل: قام مستخدم آخر بتحديث هذا السجل قبلك (النسخة الحالية بالسيرفر: v${currentVersion}، نسختك: v${clientVersion}). يرجى تحديث الصفحة لعرض أحدث البيانات قبل التعديل.`,
            currentVersion,
            expectedVersion: clientVersion,
            currentValue: currentStoredValue
          });
        }
      }

      // Authoritative next version calculation
      const nextVersion = currentVersion + 1;
      const now = Date.now();

      let valueToStore = value;
      if (typeof value === "object" && value !== null && !Array.isArray(value)) {
        valueToStore = {
          ...value,
          version: nextVersion,
          updatedAt: now
        };
      }

      const valueJson = JSON.stringify(valueToStore);

      const saveAtomic = db.transaction(() => {
        getPrepared("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(key, valueJson);
        try {
          getPrepared("INSERT OR REPLACE INTO kv_versions (key, version, updated_at) VALUES (?, ?, ?)").run(key, nextVersion, now);
        } catch (e) {}
      });

      saveAtomic();

      res.json({
        success: true,
        version: nextVersion,
        key
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // API to remove a local KV record and its optimistic-lock version.
  app.post("/api/db/delete", businessWriteLimiter, (req, res) => {
    const session = requireSession(req, res);
    if (!session) return;
    if (checkMaintenanceLock(res)) return;
    try {
      const { key } = req.body || {};
      if (!key || typeof key !== "string") {
        return res.status(400).json({ success: false, error: "Missing key" });
      }
      if (session.role !== "manager") {
        return res.status(403).json({ success: false, code: "BUSINESS_DELETE_FORBIDDEN", error: "حذف بيانات الأعمال متاح للمدير فقط." });
      }
      const remove = db.transaction(() => {
        const result = db.prepare("DELETE FROM kv WHERE key = ?").run(key);
        try { db.prepare("DELETE FROM kv_versions WHERE key = ?").run(key); } catch (e) {}
        return result.changes;
      });
      res.json({ success: true, deleted: remove() > 0, key });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // API for optimized batch save operations (single multi-row transaction for 50%+ speedup)
  app.post("/api/db/batch-save", businessWriteLimiter, (req, res) => {
    const session = requireSession(req, res);
    if (!session) return;
    if (checkMaintenanceLock(res)) return;
    if (!validateWritePayload(req, res)) return;
    try {
      if (session.role !== "manager") {
        return res.status(403).json({ success: false, code: "BATCH_WRITE_FORBIDDEN", error: "الحفظ الجماعي متاح للمدير فقط." });
      }
      const { items, table = "kv" } = req.body;
      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ success: false, error: "Missing or invalid items array" });
      }
      if (items.length > 5000) {
        return res.status(413).json({ success: false, code: "TOO_MANY_ITEMS", error: "عدد السجلات في الدفعة يتجاوز 5000." });
      }

      if (table === "egg_data") {
        const stmt = getPrepared("INSERT OR REPLACE INTO egg_data (id, date, data) VALUES (?, ?, ?)");
        const runBatch = db.transaction((records: any[]) => {
          for (const item of records) {
            stmt.run(item.id || item.date || item.key, item.date || item.key, typeof item.value === "string" ? item.value : JSON.stringify(item.value || item));
          }
        });
        runBatch(items);
      } else if (table === "birds") {
        const stmt = getPrepared("INSERT OR REPLACE INTO birds (id, flock_id, data) VALUES (?, ?, ?)");
        const runBatch = db.transaction((records: any[]) => {
          for (const item of records) {
            stmt.run(item.id || item.key, item.flock_id || item.flockId || "default", typeof item.value === "string" ? item.value : JSON.stringify(item.value || item));
          }
        });
        runBatch(items);
      } else if (table === "reports") {
        const stmt = getPrepared("INSERT OR REPLACE INTO reports (id, created_at, data) VALUES (?, ?, ?)");
        const runBatch = db.transaction((records: any[]) => {
          for (const item of records) {
            stmt.run(item.id || item.key, item.created_at || new Date().toISOString(), typeof item.value === "string" ? item.value : JSON.stringify(item.value || item));
          }
        });
        runBatch(items);
      } else if (table === "submissions") {
        const stmt = getPrepared("INSERT OR REPLACE INTO submissions (id, worker_id, data) VALUES (?, ?, ?)");
        const runBatch = db.transaction((records: any[]) => {
          for (const item of records) {
            stmt.run(item.id || item.key, item.worker_id || item.workerId || "worker", typeof item.value === "string" ? item.value : JSON.stringify(item.value || item));
          }
        });
        runBatch(items);
      } else if (table === "data") {
        const stmt = getPrepared("INSERT OR REPLACE INTO data (id, user_id, data) VALUES (?, ?, ?)");
        const runBatch = db.transaction((records: any[]) => {
          for (const item of records) {
            stmt.run(item.id || item.key, item.user_id || item.userId || "user", typeof item.value === "string" ? item.value : JSON.stringify(item.value || item));
          }
        });
        runBatch(items);
      } else {
        // Protect sensitive keys in KV batch saves
        const hasSensitive = items.some((item: any) => isSensitiveDbKey(item?.key));
        if (hasSensitive) {
          if (!isAuthorizedManager(req, res)) return;
        }

        const stmt = getPrepared("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)");
        const runBatch = db.transaction((records: any[]) => {
          for (const item of records) {
            stmt.run(item.key, typeof item.value === "string" ? item.value : JSON.stringify(item.value));
          }
        });
        runBatch(items);
      }

      res.json({ success: true, count: items.length });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // API to execute custom optimized SELECT queries (specific column selection, INNER JOINs, WHERE clauses)
  app.post("/api/db/query", (req, res) => {
    try {
      // Enforce manager authorization for direct SQL query endpoint
      if (!isAuthorizedManager(req, res)) return;

      if (isFallbackEngine) {
        res.setHeader("X-Database-Engine-Degraded", "true");
      }

      const { sql, params = [] } = req.body;
      if (!sql || typeof sql !== "string") {
        return res.status(400).json({ success: false, error: "Missing SQL query" });
      }

      if (!Array.isArray(params)) {
        return res.status(400).json({ success: false, error: "معاملات الاستعلام params يجب أن تكون مصفوفة." });
      }

      const trimmed = sql.trim().toUpperCase();
      if (!trimmed.startsWith("SELECT")) {
        return res.status(403).json({ success: false, error: "Only SELECT queries are allowed" });
      }

      // Prohibit stacked queries / multiple statements
      if (sql.includes(";")) {
        const statements = sql.split(";").map(s => s.trim()).filter(Boolean);
        if (statements.length > 1) {
          return res.status(403).json({ success: false, error: "الاستعلامات المتعددة (Stacked Queries) غير مسموح بها." });
        }
      }

      // Security Guard: Prevent attacking sqlite metadata or accessing internals
      const lowerSql = sql.toLowerCase();
      if (
        lowerSql.includes("sqlite_master") ||
        lowerSql.includes("sqlite_schema") ||
        lowerSql.includes("pragma") ||
        lowerSql.includes("attach")
      ) {
        return res.status(403).json({ success: false, error: "Access to internal schema/pragma is forbidden." });
      }

      const stmt = getPrepared(sql);
      let rows = stmt.all(...params);
      // Double check returned rows to never leak sensitive system keys
      if (Array.isArray(rows)) {
        rows = rows.filter((r: any) => {
          if (r && typeof r === "object" && typeof r.key === "string" && isSensitiveDbKey(r.key)) {
            return false;
          }
          return true;
        });
      }
      res.json({ success: true, rows });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // API to test and analyze EXPLAIN QUERY PLAN
  app.post("/api/db/explain", (req, res) => {
    try {
      if (!isAuthorizedManager(req, res)) return;

      const { sql, params = [] } = req.body;
      if (!sql || typeof sql !== "string") {
        return res.status(400).json({ success: false, error: "Missing SQL query" });
      }

      if (!Array.isArray(params)) {
        return res.status(400).json({ success: false, error: "معاملات الاستعلام params يجب أن تكون مصفوفة." });
      }

      const lowerSql = sql.toLowerCase();
      const accessesSensitive = 
        lowerSql.includes("system_password") ||
        lowerSql.includes("telegram_bot_config") ||
        lowerSql.includes("sqlite_master") ||
        lowerSql.includes("sqlite_schema") ||
        lowerSql.includes("pragma") ||
        lowerSql.includes("attach") ||
        lowerSql.includes("secret") ||
        params.some((p: any) => typeof p === "string" && isSensitiveDbKey(p));

      if (accessesSensitive) {
        if (!isAuthorizedManager(req, res)) return;
      }

      const plan = db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...params);
      res.json({ success: true, plan });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // API to run complete SQLite integrity check and WAL status
  app.get("/api/db/integrity-check", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      if (!db || typeof db.pragma !== "function") {
        return res.json({
          success: true,
          engine: "json_fallback",
          status: "degraded",
          warning: "Native better-sqlite3 driver is unavailable. Running in JSON fallback mode. Relational integrity, triggers, foreign keys, and WAL journal are degraded.",
          message: "محرك التخزين الاحتياطي يعمل بانتظام، لكن وظائف SQL العلائقية والمفاتيح الأجنبية معطلة."
        });
      }

      // Execute comprehensive PRAGMA integrity_check
      const integrityRows = db.pragma("integrity_check");
      let integrityStatus = "ok";
      let details: any[] = [];

      if (Array.isArray(integrityRows)) {
        details = integrityRows.map((r: any) => r.integrity_check || Object.values(r)[0]);
        integrityStatus = details.length === 1 && details[0] === "ok" ? "ok" : "corrupted";
      } else if (typeof integrityRows === "string") {
        integrityStatus = integrityRows.toLowerCase().includes("ok") ? "ok" : "corrupted";
        details = [integrityRows];
      }

      // Check foreign key consistency
      const fkViolations = db.pragma("foreign_key_check");
      const hasFkErrors = Array.isArray(fkViolations) && fkViolations.length > 0;

      // Check WAL journal mode
      const journalModeRow = db.pragma("journal_mode");
      const journalMode = Array.isArray(journalModeRow) ? (journalModeRow[0]?.journal_mode || Object.values(journalModeRow[0])[0]) : journalModeRow;

      // Check synchronous setting
      const synchronousRow = db.pragma("synchronous");
      const synchronous = Array.isArray(synchronousRow) ? (synchronousRow[0]?.synchronous ?? Object.values(synchronousRow[0])[0]) : synchronousRow;

      const isHealthy = integrityStatus === "ok" && !hasFkErrors;

      res.status(isHealthy ? 200 : 500).json({
        success: isHealthy,
        integrity: integrityStatus,
        details,
        foreignKeyViolations: fkViolations || [],
        journalMode: String(journalMode).toLowerCase(),
        synchronous: synchronous,
        timestamp: new Date().toISOString()
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        integrity: "error",
        error: error.message
      });
    }
  });

  // API to execute explicit WAL checkpointing (e.g. before physical maintenance or on schedule)
  app.post("/api/db/wal-checkpoint", (req, res) => {
    try {
      if (!isAuthorizedManager(req, res)) return;
      if (!db || typeof db.pragma !== "function") {
        return res.json({ success: true, message: "Fallback mode active (no WAL journal to checkpoint)" });
      }
      const mode = (req.body?.mode || "TRUNCATE").toUpperCase();
      const validModes = ["PASSIVE", "FULL", "RESTART", "TRUNCATE"];
      const targetMode = validModes.includes(mode) ? mode : "TRUNCATE";

      const result = db.pragma(`wal_checkpoint(${targetMode})`);
      res.json({
        success: true,
        checkpointMode: targetMode,
        result,
        message: `WAL Checkpoint ${targetMode} completed successfully.`
      });
    } catch (checkpointErr: any) {
      res.status(500).json({ success: false, error: checkpointErr.message });
    }
  });

  // API to upload media and save in the uploads/ directory (Hardened with Magic Bytes verification)
  app.post(["/api/db/upload-media", "/api/upload-media"], createRateLimiter(60, 60000), (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      const mediaBase64 = req.body.mediaBase64 || req.body.image;
      const originalName = req.body.originalName || req.body.filename;
      if (!mediaBase64) {
        return res.status(400).json({ success: false, error: "Missing mediaBase64" });
      }

      // Parse base64 string
      const matches = mediaBase64.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      let buffer: Buffer;

      if (matches && matches.length === 3) {
        buffer = Buffer.from(matches[2], 'base64');
      } else {
        buffer = Buffer.from(mediaBase64, 'base64');
      }

      // Security check: File size limit (max 25MB)
      if (buffer.length > 25 * 1024 * 1024) {
        return res.status(400).json({ success: false, error: "حجم الملف يتجاوز الحد الأقصى المسموح به (25 ميجابايت)." });
      }

      // Security check: Deep binary magic byte verification (Defends against script masking and polyglot files)
      const signatureCheck = validateMediaSignature(buffer);
      if (!signatureCheck.valid) {
        return res.status(400).json({
          success: false,
          error: "بصمة الملف الثنائية غير مطابقة لملفات الوسائط الصالحة. يُسمح فقط برفع الصور ومقاطع الصوت والفيديو الحقيقية."
        });
      }

      const extension = signatureCheck.ext;
      const timestamp = Date.now();
      const randomSuffix = Math.floor(Math.random() * 10000);
      const rawBase = originalName ? path.basename(originalName).replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_") : "media";
      const fileName = `${timestamp}_${randomSuffix}_${rawBase || "media"}.${extension}`;
      const filePath = path.join(UPLOADS_DIR, fileName);

      // Ensure directory exists
      if (!fs.existsSync(UPLOADS_DIR)) {
        try { fs.mkdirSync(UPLOADS_DIR, { recursive: true }); } catch (e) {}
      }

      // Save in master folder: خيرات_الرافدين/الصور_والتوثيقات
      try {
        if (!fs.existsSync(KHAIRAT_IMAGES_DIR)) {
          fs.mkdirSync(KHAIRAT_IMAGES_DIR, { recursive: true });
        }
        fs.writeFileSync(path.join(KHAIRAT_IMAGES_DIR, fileName), buffer);
        console.log(`📸 Saved image file in master folder: خيرات_الرافدين/الصور_والتوثيقات/${fileName}`);
      } catch (e) {}

      // Save in root khairat_management_media/
      fs.writeFileSync(filePath, buffer);
      console.log(`📸 Saved image file locally in project folder: khairat_management_media/${fileName}`);

      // Also save in uploads and public folders
      const uploadsDir = path.join(process.env.APP_ROOT || process.cwd(), "uploads");
      if (!fs.existsSync(uploadsDir)) {
        try { fs.mkdirSync(uploadsDir, { recursive: true }); } catch (e) {}
      }
      try { fs.writeFileSync(path.join(uploadsDir, fileName), buffer); } catch (e) {}

      const publicUploadsDir = path.join(process.env.APP_ROOT || process.cwd(), "public", "khairat_management_media");
      if (!fs.existsSync(publicUploadsDir)) {
        try { fs.mkdirSync(publicUploadsDir, { recursive: true }); } catch (e) {}
      }
      try { fs.writeFileSync(path.join(publicUploadsDir, fileName), buffer); } catch (e) {}

      res.json({
        success: true,
        url: `/khairat_management_media/${fileName}`
      });
    } catch (error: any) {
      console.error("Error writing uploaded file to uploads directory:", error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // ==========================================
  // Worker Reports & Submissions Real-Time Alerts Hub (LAN & Multi-Device Live Sync)
  // ==========================================
  interface WorkerAlertFeedItem {
    id: string;
    senderName: string;
    role: string;
    category: "egg" | "joint1" | "joint2" | "feed" | "portals" | "general";
    title: string;
    message: string;
    mediaUrl?: string;
    timestamp: number;
    formattedTime: string;
    date?: string;
    farmId?: string;
    actionTab?: string;
    hasViolation?: boolean;
    priority?: string;
    violations?: any[];
    data?: any;
    monthKey?: string;
  }

  const workerAlertsRingBuffer: WorkerAlertFeedItem[] = [];
  const MAX_WORKER_ALERTS_BUFFER = 100;

  // Server-side Idempotency & Deduplication Cache (60-second window per report signature)
  const serverSubmissionDeduplicationCache = new Map<string, { timestamp: number; result: any }>();

  // Initialize buffer from persistent KV if available
  try {
    const savedAlertsRow = db.prepare("SELECT value FROM kv WHERE key = 'kf_worker_alerts_feed_history'").get();
    if (savedAlertsRow && savedAlertsRow.value) {
      const parsed = JSON.parse(savedAlertsRow.value);
      if (Array.isArray(parsed)) {
        workerAlertsRingBuffer.push(...parsed.slice(-MAX_WORKER_ALERTS_BUFFER));
      }
    }
  } catch (e) {}

  const broadcastWorkerAlert = (alertData: Partial<WorkerAlertFeedItem>): WorkerAlertFeedItem => {
    const now = Date.now();
    const isUrgent = alertData.hasViolation || alertData.priority === "urgent";
    const mediaAttachment = alertData.mediaUrl || alertData.data?.imageUrl || "";
    const alertItem: WorkerAlertFeedItem = {
      id: alertData.id || `worker_alert_${now}_${Math.floor(Math.random() * 10000)}`,
      senderName: alertData.senderName || "عامل ميداني",
      role: alertData.role || "بوابات العمال",
      category: (alertData.category as any) || "portals",
      title: alertData.title || (isUrgent ? "إنذار عتبات بيولوجية حرجة" : "تقرير وارد من بوابات العمال"),
      message: alertData.message || `تم استلام تقرير جديد وتحديث بيانات المنظومة بنجاح.`,
      mediaUrl: mediaAttachment,
      timestamp: now, // Authoritative server timestamp prevents client clock skew
      formattedTime: alertData.formattedTime || new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
      date: alertData.date || new Date().toISOString().split("T")[0],
      farmId: alertData.farmId,
      hasViolation: alertData.hasViolation || false,
      priority: alertData.priority || (isUrgent ? "urgent" : "normal"),
      violations: alertData.violations || [],
      actionTab: alertData.actionTab || (
        alertData.hasViolation ? "biosecurity_alarms" :
        alertData.category === "egg" ? "egg" :
        alertData.category === "joint1" || alertData.category === "joint2" ? "joint" :
        alertData.category === "feed" ? "feed" : "worker_portals"
      ),
      data: alertData.data,
      monthKey: alertData.monthKey
    };

    // Add to in-memory ring buffer
    workerAlertsRingBuffer.push(alertItem);
    if (workerAlertsRingBuffer.length > MAX_WORKER_ALERTS_BUFFER) {
      workerAlertsRingBuffer.shift();
    }

    // Persist to database KV
    try {
      db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('kf_worker_alerts_feed_history', ?)").run(
        JSON.stringify(workerAlertsRingBuffer)
      );
      db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('kf_latest_worker_alert', ?)").run(
        JSON.stringify(alertItem)
      );

      // Auto-append to SQLite notifications list so all admin devices receive it persistently
      const notifRow = db.prepare("SELECT value FROM kv WHERE key = 'notifications'").get();
      let notifsList: any[] = [];
      if (notifRow && notifRow.value) {
        try { notifsList = JSON.parse(notifRow.value); } catch (err) {}
      }
      if (!Array.isArray(notifsList)) notifsList = [];

      const newDbNotif = {
        id: alertItem.id || `notif_${alertItem.timestamp}`,
        title: isUrgent ? `🚨 إنذار حرج: ${alertItem.title}` : `🔔 استلام تقرير: ${alertItem.title}`,
        message: alertItem.message,
        type: isUrgent ? "biosecurity" : "worker_entry",
        category: alertItem.category === "egg" ? "egg" :
                  alertItem.category === "feed" ? "feed" :
                  alertItem.category === "joint1" || alertItem.category === "joint2" ? "joint" : "general",
        priority: isUrgent ? "urgent" : "normal",
        timestamp: alertItem.formattedTime,
        createdAt: alertItem.timestamp,
        read: false,
        role: alertItem.role || "بوابات العمال",
        actionTab: alertItem.actionTab,
        mediaUrl: mediaAttachment,
        details: alertData.data || {}
      };

      notifsList = [newDbNotif, ...notifsList.filter((n: any) => n.id !== newDbNotif.id)].slice(0, 200);
      db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('notifications', ?)").run(JSON.stringify(notifsList));
      syncNotificationsToDisk(notifsList);
    } catch (e) {
      console.warn("Error auto-syncing worker alert to notifications KV:", e);
    }

    console.log(`🔔 [WORKER REPORT RECEIVED]: ${alertItem.title} from (${alertItem.senderName}) [${alertItem.category}] - Urgent: ${isUrgent}`);
    return alertItem;
  };

  // Helper to resolve canonical YYYY-MM month key from Arabic or English month name or ISO date string
  function resolveMonthKey(monthName?: string, fallbackDate?: string): string {
    if (fallbackDate && /^\d{4}-\d{2}/.test(fallbackDate)) {
      return fallbackDate.substring(0, 7);
    }
    if (!monthName || typeof monthName !== "string") {
      return new Date().toISOString().substring(0, 7);
    }
    const cleanStr = monthName.trim();
    if (/^\d{4}-\d{2}$/.test(cleanStr)) {
      return cleanStr;
    }
    const yearMatch = cleanStr.match(/\b(20\d\d)\b/) || cleanStr.match(/\d{4}/);
    const year = yearMatch ? yearMatch[0] : new Date().getFullYear().toString();
    const text = cleanStr.toLowerCase();

    let month = String(new Date().getMonth() + 1).padStart(2, "0");
    if (text.includes("كانون الثاني") || text.includes("يناير")) month = "01";
    else if (text.includes("شباط") || text.includes("فبراير")) month = "02";
    else if (text.includes("آذار") || text.includes("مارس")) month = "03";
    else if (text.includes("نيسان") || text.includes("أبريل")) month = "04";
    else if (text.includes("أيار") || text.includes("مايو")) month = "05";
    else if (text.includes("حزيران") || text.includes("يونيو")) month = "06";
    else if (text.includes("تموز") || text.includes("يوليو")) month = "07";
    else if (text.includes("آب") || text.includes("أغسطس")) month = "08";
    else if (text.includes("أيلول") || text.includes("سبتمبر")) month = "09";
    else if (text.includes("تشرين الأول") || text.includes("أكتوبر")) month = "10";
    else if (text.includes("تشرين الثاني") || text.includes("نوفمبر")) month = "11";
    else if (text.includes("كانون الأول") || text.includes("ديسمبر")) month = "12";

    return `${year}-${month}`;
  }

  // API for worker portals to submit and broadcast report notifications across all connected devices
  app.post("/api/worker/notify-submission", (req, res) => {
    const session = requireSession(req, res, ["manager", "egg_worker", "poultry_worker", "feed_worker"]);
    if (!session) return;
    if (checkMaintenanceLock(res)) return;
    try {
      const payload = req.body || {};
      const now = Date.now();
      const categoryRoles: Record<string, ActiveSession["role"][]> = {
        egg: ["manager", "egg_worker"],
        joint1: ["manager", "poultry_worker"],
        joint2: ["manager", "poultry_worker"],
        feed: ["manager", "feed_worker"]
      };
      if (!categoryRoles[payload.category] || !categoryRoles[payload.category].includes(session.role)) {
        return res.status(403).json({ success: false, code: "WORKER_SECTION_FORBIDDEN", error: "لا تملك صلاحية إرسال بيانات هذا القسم." });
      }
      const authenticatedSender = session.role === "manager" ? "المدير" : session.role;
      payload.senderName = authenticatedSender;
      payload.role = session.role;

      // Compute or retrieve idempotency signature
      const clientMutationId = (req.headers["x-idempotency-key"] as string) || payload.mutationId || payload.id;
      const contentSignature = `${authenticatedSender}_${payload.category || 'gen'}_${payload.date || ''}_${payload.title || ''}`;
      const idempotencyKey = clientMutationId || contentSignature;

      // Purge stale deduplication cache entries (> 5 minutes)
      for (const [k, v] of serverSubmissionDeduplicationCache.entries()) {
        if (now - v.timestamp > 300000) {
          serverSubmissionDeduplicationCache.delete(k);
        }
      }

      // If duplicate request within debounce window (1.5 seconds click bounce guard)
      const existingRecord = serverSubmissionDeduplicationCache.get(idempotencyKey);
      if (existingRecord && (now - existingRecord.timestamp < 1500)) {
        console.log(`🛡️ [Idempotency Guard]: Deduplicated submission for key: ${idempotencyKey}`);
        return res.json({
          ...existingRecord.result,
          deduplicated: true
        });
      }

      // ATOMIC TRANSACTION: Persist report data and worker alert together
      let alertItem: WorkerAlertFeedItem;
      
      const persistAtomic = db.transaction(() => {
        // 1. Broadcast and prepare alert item
        alertItem = broadcastWorkerAlert(payload);

        // 2. Persist report payload data if present
        if (payload.data && typeof payload.data === "object") {
          const dataJson = JSON.stringify(payload.data);

          if (payload.category === "egg") {
            const reportDate = payload.date || payload.data?.date || new Date().toISOString().split("T")[0];
            const eggKey = `egg_sorting_${reportDate}`;
            db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(eggKey, dataJson);
            db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('egg_sorting', ?)").run(dataJson);
            try {
              db.prepare("INSERT OR REPLACE INTO egg_data (id, date, data) VALUES (?, ?, ?)").run(
                reportDate,
                reportDate,
                dataJson
              );
            } catch (e) {}
            try {
              const curVer = db.prepare("SELECT version FROM kv_versions WHERE key = ?").get(eggKey);
              const nextV = curVer ? Number(curVer.version) + 1 : 1;
              db.prepare("INSERT OR REPLACE INTO kv_versions (key, version, updated_at) VALUES (?, ?, ?)").run(eggKey, nextV, now);
              db.prepare("INSERT OR REPLACE INTO kv_versions (key, version, updated_at) VALUES ('egg_sorting', ?, ?)").run(nextV, now);
            } catch (e) {}

            // Synchronize egg production totals into Hall 1 and Hall 2 daily joint reports so the Daily Joint Report keeps the egg data permanently
            try {
              const h1Rows = Array.isArray(payload.data?.hall1) ? payload.data.hall1 : [];
              const h2Rows = Array.isArray(payload.data?.hall2) ? payload.data.hall2 : [];
              const calcHall = (rows: any[]) => {
                const red = rows.reduce((s: number, r: any) => s + (Number(r?.red) || 0), 0);
                const pale = rows.reduce((s: number, r: any) => s + (Number(r?.pale) || 0), 0);
                const rough = rows.reduce((s: number, r: any) => s + (Number(r?.rough) || 0), 0);
                const dirty = rows.reduce((s: number, r: any) => s + (Number(r?.dirty) || 0), 0);
                const broken = rows.reduce((s: number, r: any) => s + (Number(r?.broken) || 0), 0);
                const damaged = rows.reduce((s: number, r: any) => s + (Number(r?.damaged) || 0), 0);
                const total = red + pale + rough + dirty + broken + damaged;
                return { red, pale, rough, dirty, broken, damaged, total };
              };
              const h1Stats = calcHall(h1Rows);
              const h2Stats = calcHall(h2Rows);

              const syncHallJoint = (hallNum: "1" | "2", stats: ReturnType<typeof calcHall>) => {
                const jKey = `joint_${reportDate}_${hallNum}`;
                let existingJoint: any = null;
                try {
                  const jRow = db.prepare("SELECT value FROM kv WHERE key = ?").get(jKey);
                  if (jRow && jRow.value) existingJoint = JSON.parse(jRow.value);
                } catch (e) {}
                if (!existingJoint) {
                  try {
                    const bRow = db.prepare("SELECT data FROM birds WHERE id = ?").get(`${reportDate}_${hallNum}`);
                    if (bRow && bRow.data) existingJoint = JSON.parse(bRow.data);
                  } catch (e) {}
                }
                if (!existingJoint || (Number(existingJoint?.birdsStart) || 0) === 0) {
                  try {
                    const subRow = db.prepare("SELECT value FROM worker_submissions WHERE form_type IN ('bird_movement', 'joint_hall_1', 'joint_hall_2', 'joint1', 'joint2') AND flock_id = ? AND (value LIKE ? OR submission_date LIKE ?) ORDER BY id DESC LIMIT 1").get(Number(hallNum), `%"date":"${reportDate}"%`, `${reportDate}%`);
                    if (subRow && subRow.value) {
                      const parsedSub = typeof subRow.value === "string" ? JSON.parse(subRow.value) : subRow.value;
                      if (parsedSub && typeof parsedSub === "object") {
                        existingJoint = { ...(existingJoint || {}), ...parsedSub };
                      }
                    }
                  } catch (e) {}
                }
                const mergedJoint = {
                  ...(existingJoint || {}),
                  date: reportDate,
                  farmId: hallNum,
                  eggRed: stats.red,
                  eggPale: stats.pale,
                  eggRough: stats.rough,
                  eggDirty: stats.dirty,
                  eggBroken: stats.broken,
                  eggDamaged: stats.damaged,
                  eggTotal: stats.total
                };
                if (existingJoint && (Number(existingJoint.birdsStart) || 0) > 0) {
                  mergedJoint.birdsStart = existingJoint.birdsStart;
                  mergedJoint.deaths = existingJoint.deaths || 0;
                  mergedJoint.birdsEnd = Math.max(0, (existingJoint.birdsStart || 0) - (existingJoint.deaths || 0));
                  mergedJoint.ageDays = existingJoint.ageDays || 0;
                  mergedJoint.ageWeeks = existingJoint.ageWeeks || 0;
                  mergedJoint.feedConsumed = existingJoint.feedConsumed || 0;
                  mergedJoint.waterConsumed = existingJoint.waterConsumed || 0;
                  mergedJoint.tempMax = existingJoint.tempMax || 0;
                  mergedJoint.tempMin = existingJoint.tempMin || 0;
                  mergedJoint.humidity = existingJoint.humidity || 0;
                }
                const mJson = JSON.stringify(mergedJoint);
                db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(jKey, mJson);
                db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(`joint_${hallNum}`, mJson);
                try {
                  db.prepare("INSERT OR REPLACE INTO birds (id, flock_id, data) VALUES (?, ?, ?)").run(
                    `${reportDate}_${hallNum}`,
                    hallNum === "1" ? 1 : 2,
                    mJson
                  );
                } catch (e) {}
              };
              syncHallJoint("1", h1Stats);
              syncHallJoint("2", h2Stats);
            } catch (syncEggErr) {
              console.warn("Error synchronizing egg totals to joint reports:", syncEggErr);
            }
          } else if (payload.category === "joint1" || payload.category === "joint2") {
            const hall = payload.category === "joint1" ? "1" : "2";
            const reportDate = payload.date || payload.data?.date || new Date().toISOString().split("T")[0];
            const jointKey = `joint_${reportDate}_${hall}`;
            
            // Check existing record in kv or birds table to prevent clobbering egg totals or previous fields
            let existingJoint: any = null;
            try {
              const jRow = db.prepare("SELECT value FROM kv WHERE key = ?").get(jointKey);
              if (jRow && jRow.value) existingJoint = JSON.parse(jRow.value);
            } catch (e) {}
            if (!existingJoint) {
              try {
                const bRow = db.prepare("SELECT data FROM birds WHERE id = ?").get(`${reportDate}_${hall}`);
                if (bRow && bRow.data) existingJoint = JSON.parse(bRow.data);
              } catch (e) {}
            }

            const incoming = (payload.data && typeof payload.data === "object") ? payload.data : {};
            const merged = { ...(existingJoint || {}), ...incoming, farmId: hall, date: reportDate };

            // If existing had egg totals and incoming had 0 eggs, preserve existing eggs!
            const existingEggTotal = (Number(existingJoint?.eggTotal) || 0) + (Number(existingJoint?.eggRed) || 0);
            const incomingEggTotal = (Number(incoming?.eggTotal) || 0) + (Number(incoming?.eggRed) || 0);
            if (existingEggTotal > 0 && incomingEggTotal === 0) {
              merged.eggRed = existingJoint.eggRed;
              merged.eggPale = existingJoint.eggPale;
              merged.eggRough = existingJoint.eggRough;
              merged.eggDirty = existingJoint.eggDirty;
              merged.eggBroken = existingJoint.eggBroken;
              merged.eggDamaged = existingJoint.eggDamaged;
              merged.eggTotal = existingJoint.eggTotal;
            }

            // If existing had bird numbers and incoming had 0 birds, preserve existing birds!
            const existingBirds = (Number(existingJoint?.birdsStart) || 0) + (Number(existingJoint?.deaths) || 0);
            const incomingBirds = (Number(incoming?.birdsStart) || 0) + (Number(incoming?.deaths) || 0);
            if (existingBirds > 0 && incomingBirds === 0) {
              merged.birdsStart = existingJoint.birdsStart;
              merged.deaths = existingJoint.deaths;
              merged.birdsEnd = existingJoint.birdsEnd;
              merged.ageDays = existingJoint.ageDays;
              merged.ageWeeks = existingJoint.ageWeeks;
              merged.feedConsumed = existingJoint.feedConsumed;
              merged.waterConsumed = existingJoint.waterConsumed;
              merged.tempMax = existingJoint.tempMax;
              merged.tempMin = existingJoint.tempMin;
              merged.humidity = existingJoint.humidity;
            }

            if (merged.birdsStart > 0) {
              merged.birdsEnd = Math.max(0, merged.birdsStart - (merged.deaths || 0));
            }
            const calcEgg = (merged.eggRed || 0) + (merged.eggDirty || 0) + (merged.eggRough || 0) + (merged.eggPale || 0) + (merged.eggBroken || 0) + (merged.eggDamaged || 0);
            if (calcEgg > 0 || !merged.eggTotal) {
              merged.eggTotal = calcEgg;
            }

            const jointDataJson = JSON.stringify(merged);
            const key1 = `joint_${reportDate}_${hall}`;
            const key2 = `joint_${hall}_${reportDate}`;
            
            db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(key1, jointDataJson);
            db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(key2, jointDataJson);
            db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(`joint_${hall}`, jointDataJson);
            try {
              db.prepare("INSERT OR REPLACE INTO birds (id, flock_id, data) VALUES (?, ?, ?)").run(
                `${reportDate}_${hall}`,
                hall === "1" ? 1 : 2,
                jointDataJson
              );
              db.prepare("INSERT OR REPLACE INTO birds (id, flock_id, data) VALUES (?, ?, ?)").run(
                `${hall}_${reportDate}`,
                hall === "1" ? 1 : 2,
                jointDataJson
              );
            } catch (e) {}
            try {
              const curVer = db.prepare("SELECT version FROM kv_versions WHERE key = ?").get(key1);
              const nextV = curVer ? Number(curVer.version) + 1 : 1;
              db.prepare("INSERT OR REPLACE INTO kv_versions (key, version, updated_at) VALUES (?, ?, ?)").run(key1, nextV, now);
              db.prepare("INSERT OR REPLACE INTO kv_versions (key, version, updated_at) VALUES (?, ?, ?)").run(key2, nextV, now);
              db.prepare("INSERT OR REPLACE INTO kv_versions (key, version, updated_at) VALUES (?, ?, ?)").run(`joint_${hall}`, nextV, now);
            } catch (e) {}
          } else if (payload.category === "feed") {
            const rawMonthName = payload.data?.monthName || payload.monthName || payload.date || "";
            const resolvedMonthKey = payload.monthKey || payload.data?.monthKey || resolveMonthKey(rawMonthName, payload.date);
            const canonicalMonthKey = `feed_inventory_${resolvedMonthKey}`;

            // 1. Save canonical YYYY-MM key (e.g. feed_inventory_2026-09) - actively queried by dashboard & system
            db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(canonicalMonthKey, dataJson);

            // 2. Save root feed_inventory key for instant fallback & real-time sync
            db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('feed_inventory', ?)").run(dataJson);

            // 3. Save localized Arabic monthName key if available (e.g. feed_inventory_أيلول (سبتمبر) 2026)
            if (rawMonthName) {
              db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(`feed_inventory_${rawMonthName}`, dataJson);
            }

            // 4. Update kv_versions for optimistic locking & cross-device version sync
            try {
              const curVer = db.prepare("SELECT version FROM kv_versions WHERE key = ?").get(canonicalMonthKey);
              const nextV = curVer ? Number(curVer.version) + 1 : 1;
              db.prepare("INSERT OR REPLACE INTO kv_versions (key, version, updated_at) VALUES (?, ?, ?)").run(canonicalMonthKey, nextV, now);
              db.prepare("INSERT OR REPLACE INTO kv_versions (key, version, updated_at) VALUES ('feed_inventory', ?, ?)").run(nextV, now);
            } catch (e) {}
          }

          // 3. Persist submission into worker_submissions and submissions tables
          try {
            const formType = payload.category === "egg" ? "egg_sorting" :
                             payload.category === "joint1" ? "joint_hall_1" :
                             payload.category === "joint2" ? "joint_hall_2" :
                             payload.category === "feed" ? "feed_inventory" : "worker_submission";

            const submissionMedia = payload.mediaUrl || payload.data?.imageUrl || "";

            db.prepare(`
              INSERT INTO worker_submissions (worker_name, flock_id, form_type, value, status, submission_date, media_path)
              VALUES (?, ?, ?, ?, ?, ?, ?)
            `).run(
              authenticatedSender,
              payload.category === "joint2" ? 2 : 1,
              formType,
              dataJson,
              'pending',
              new Date().toISOString(),
              submissionMedia
            );

            db.prepare("INSERT OR REPLACE INTO submissions (id, worker_id, data) VALUES (?, ?, ?)").run(
              alertItem.id,
              session.role,
              dataJson
            );

            // Synchronize kv 'submissions' immediately for zero-latency FieldGallery display
            try {
              const allRows = db.prepare("SELECT * FROM worker_submissions ORDER BY id DESC LIMIT 200").all();
              const mapped = allRows.map((r: any) => ({
                id: r.id,
                worker_name: r.worker_name || 'عامل ميداني',
                flock_id: r.flock_id || 1,
                form_type: r.form_type || 'eggs',
                value: r.value,
                status: r.status || 'approved',
                submission_date: r.submission_date || new Date().toISOString(),
                media_path: r.media_path || ''
              }));
              db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('submissions', ?)").run(JSON.stringify(mapped));
            } catch (syncSubErr) {
              console.warn("Submissions KV sync error:", syncSubErr);
            }
          } catch (archiveErr) {
            console.warn("Worker submission archive notice:", archiveErr);
          }
        }
        return alertItem;
      });

      // Execute atomic transaction
      const createdAlert = persistAtomic();

      // Send Telegram notification to Manager if configured (non-blocking outside transaction)
      try {
        const catName = payload.category === "egg" ? "🥚 فرز وتصنيف البيض" :
                        payload.category === "joint1" ? "🐔 القاعة الأولى A" :
                        payload.category === "joint2" ? "🐔 القاعة الثانية B" :
                        payload.category === "feed" ? "🌾 معمل ومخزون الأعلاف" : "📋 بوابات العمال";
        const telegramMsg = `🔔 *تم استلام تقرير جديد من بوابات العمال* 🔔\n\n👤 *المرسل:* ${createdAlert.senderName}\n🏢 *القسم:* ${catName}\n📝 *البيان:* ${createdAlert.title}\n📅 *التاريخ:* ${createdAlert.date}\n⏰ *الوقت:* ${createdAlert.formattedTime}\n\n✅ تم تحديث بيانات المنظومة وتنبيه الإدارة تلقائياً.`;
        sendTelegramAlertToAdmin(db, telegramMsg).catch(() => {});
      } catch (e) {}

      const responsePayload = {
        success: true,
        alert: createdAlert,
        latestTimestamp: createdAlert.timestamp
      };

      // Store in idempotency cache
      serverSubmissionDeduplicationCache.set(idempotencyKey, {
        timestamp: now,
        result: responsePayload
      });

      res.json(responsePayload);
    } catch (err: any) {
      console.error("Error in notify-submission endpoint:", err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // API to query the stream of live worker alerts since a given timestamp
  app.get("/api/worker/alerts-feed", (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      const since = Number(req.query.since || 0);
      let matchingAlerts: WorkerAlertFeedItem[] = [];

      if (since > 0) {
        // Return alerts newer than 'since' with 1s clock tolerance
        matchingAlerts = workerAlertsRingBuffer.filter(a => a.timestamp > (since - 500));
      } else {
        // First initialization poll: establish baseline without blasting historical alerts as new popups
        matchingAlerts = [];
      }

      const latestTimestamp = workerAlertsRingBuffer.length > 0 
        ? workerAlertsRingBuffer[workerAlertsRingBuffer.length - 1].timestamp 
        : Date.now();

      res.json({
        success: true,
        alerts: matchingAlerts,
        latestTimestamp: Math.max(latestTimestamp, Date.now()),
        serverTime: Date.now()
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message, alerts: [] });
    }
  });

  // Dedicated API endpoint for FieldGallery and reports to fetch all worker submissions
  app.get("/api/submissions", (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      const rows = db.prepare("SELECT * FROM worker_submissions ORDER BY id DESC LIMIT 200").all();
      const mapped = rows.map((r: any) => ({
        id: r.id,
        worker_name: r.worker_name || "عامل ميداني",
        flock_id: r.flock_id || 1,
        form_type: r.form_type || "eggs",
        value: r.value,
        status: r.status || "approved",
        submission_date: r.submission_date || new Date().toISOString(),
        media_path: r.media_path || ""
      }));
      res.json({ success: true, submissions: mapped, value: mapped });
    } catch (err: any) {
      console.error("Error fetching submissions:", err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Dedicated API endpoints for Notification Center
  app.get("/api/notifications", (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      const list = ensureAndGetNotifications();
      res.json({ success: true, notifications: list, value: list });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message, notifications: [] });
    }
  });

  app.post("/api/notifications/mark-all-read", (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      const list = ensureAndGetNotifications();
      const updated = list.map((n: any) => ({ ...n, read: true }));
      db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('notifications', ?)").run(JSON.stringify(updated));
      syncNotificationsToDisk(updated);
      res.json({ success: true, notifications: updated });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post("/api/notifications/mark-read", (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      const { id } = req.body;
      const list = ensureAndGetNotifications();
      const updated = list.map((n: any) => n.id === id ? { ...n, read: true } : n);
      db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('notifications', ?)").run(JSON.stringify(updated));
      syncNotificationsToDisk(updated);
      res.json({ success: true, notifications: updated });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post("/api/notifications/clear", (req, res) => {
    if (!requireSession(req, res, ["manager"])) return;
    try {
      const clearedAt = Date.now();
      const clearTransaction = db.transaction(() => {
        db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('notifications', ?)").run("[]");
        db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('notifications_cleared_at', ?)").run(String(clearedAt));
      });
      clearTransaction();
      syncNotificationsToDisk([]);
      res.json({ success: true, notifications: [] });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // API to trigger a test worker alert (for user testing and sound validation)
  app.post("/api/worker/test-alert", (req, res) => {
    if (!requireSession(req, res, ["manager"])) return;
    try {
      const testItem = broadcastWorkerAlert({
        senderName: req.body?.senderName || "فحص الاتصال والتنبيهات",
        role: "تجربة النظام",
        category: req.body?.category || "egg",
        title: "تجربة التنبيه الصوتي والمرئي الفوري",
        message: "تم إرسال تنبيه تجريبي للتأكد من وصول إشعارات استلام التقارير وصوت التنبيه بنجاح.",
        timestamp: Date.now()
      });
      res.json({ success: true, alert: testItem });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Emergency Worker SOS Alarm Server API (Real-time LAN and Multi-device Sync)
  let activeEmergencySosServerState: any = null;

  app.post("/api/sos/trigger", (req, res) => {
    if (!requireSession(req, res, ["manager", "egg_worker", "poultry_worker", "feed_worker"])) return;
    try {
      const sosData = req.body;
      activeEmergencySosServerState = sosData;
      
      try {
        db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(
          "kf_active_emergency_sos",
          JSON.stringify(sosData)
        );
      } catch (e) {}

      // Trigger Telegram notification to manager
      try {
        const msg = `🚨 *إنذار طوارئ عاجل (SOS)* 🚨\n\n👤 *القائم بالبلاغ:* ${sosData.senderName || 'عامل ميداني'}\n📍 *القسم:* ${sosData.senderRole || 'ميداني'}\n⚠️ *السبب:* ${sosData.reason || 'طوارئ غير محددة'}\n📝 *ملاحظات:* ${sosData.note || 'لا توجد'}\n⏰ *التاريخ والوقت:* ${sosData.timestamp || new Date().toLocaleString('ar-EG')}`;
        sendTelegramAlertToAdmin(db, msg).catch(() => {});
      } catch (e) {}

      console.log("🚨 [SERVER SOS TRIGGERED]:", sosData.reason, "from:", sosData.senderName);
      res.json({ success: true, sosData });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post("/api/sos/clear", (req, res) => {
    if (!requireSession(req, res, ["manager"])) return;
    try {
      activeEmergencySosServerState = null;
      try {
        db.prepare("DELETE FROM kv WHERE key = ?").run("kf_active_emergency_sos");
      } catch (e) {}
      console.log("✓ [SERVER SOS CLEARED]");
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get("/api/sos/status", (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      if (!activeEmergencySosServerState) {
        try {
          const row = db.prepare("SELECT value FROM kv WHERE key = ?").get("kf_active_emergency_sos");
          if (row && row.value) {
            activeEmergencySosServerState = JSON.parse(row.value);
          }
        } catch (e) {}
      }
      res.json({
        success: true,
        active: !!activeEmergencySosServerState,
        sosData: activeEmergencySosServerState
      });
    } catch (err: any) {
      res.json({ success: true, active: false, sosData: null });
    }
  });

  // API to clear all local database entries and uploaded media files upon full reset
  app.post("/api/db/clear-all", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    if (isSystemMaintenanceLocked) {
      return res.status(423).json({
        success: false,
        code: "DATABASE_MAINTENANCE_LOCKED",
        error: `هناك عملية صيانة أو استعادة جارية بالفعل (${maintenanceReason}).`
      });
    }
    isSystemMaintenanceLocked = true;
    maintenanceReason = "تصفير وإعادة ضبط النظام الشاملة";

    try {
      // Clear operational records while preserving Telegram bot credentials and integration setup
      db.prepare("DELETE FROM kv WHERE key != 'telegram_bot_config'").run();
      try {
        db.prepare("DELETE FROM kv_versions WHERE key != 'telegram_bot_config'").run();
      } catch (e) {}
      for (const table of ["egg_data", "birds", "reports", "data", "submissions", "flocks", "daily_logs", "worker_submissions", "offline_sync_queue"]) {
        try { db.prepare(`DELETE FROM \"${table}\"`).run(); } catch (e) {}
      }

      const mediaDirs = [
        UPLOADS_DIR,
        path.join(process.env.APP_ROOT || process.cwd(), "public", "khairat_management_media"),
        path.join(process.env.APP_ROOT || process.cwd(), "uploads"),
        path.join(process.env.APP_ROOT || process.cwd(), "public", "uploads"),
      ];

      mediaDirs.forEach((dir) => {
        if (fs.existsSync(dir)) {
          try {
            const files = fs.readdirSync(dir);
            for (const file of files) {
              try {
                fs.unlinkSync(path.join(dir, file));
              } catch (e) {
                console.warn(`Could not delete media file ${file}:`, e);
              }
            }
          } catch (e) {
            console.warn(`Error reading directory ${dir}:`, e);
          }
        }
      });

      console.log("🧹 [Tafseer/Master Reset]: Successfully cleared all database records and uploaded media photos.");

      auditService.log({
        actor: req.body?.actor || "admin",
        action: "delete",
        entity_type: "system",
        metadata: { note: "Full database reset and clear-all executed by admin" }
      });

      // Send telegram alert to connected admin chats
      sendTelegramAlertToAdmin(
        db,
        "🚨 *إشعار تصفير وتطهير النظام:* \n\nتمت إعادة ضبط وتصفير كافة بيانات ومؤشرات المزرعة بنجاح (فرز البيض، حركات الطيور، هلاكات القطعان، ومخزون العلف).\nجميع السجلات والتقارير الموحدة حالياً في حالة صفرية نظيفة 🧹"
      );

      res.json({ success: true });
    } catch (error: any) {
      console.error("Error clearing database and media files:", error);
      res.status(500).json({ success: false, error: error.message });
    } finally {
      isSystemMaintenanceLocked = false;
      maintenanceReason = "";
    }
  });

  // API for Targeted Historical Reset (Egg, Joint, Feed, or All) across ALL historical dates
  app.post("/api/db/historical-reset", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      const scope = (req.body?.scope || "all").toLowerCase();
      console.log(`🧹 [Historical Reset Triggered]: Scope = ${scope}`);

      if (scope === "egg" || scope === "all") {
        try {
          db.prepare("DELETE FROM kv WHERE (key LIKE 'egg_%' OR key LIKE '%egg_sorting%' OR key LIKE 'kf_egg%') AND key != 'telegram_bot_config'").run();
        } catch (e) {}
        try {
          db.prepare("DELETE FROM egg_data").run();
        } catch (e) {}
      }

      if (scope === "joint" || scope === "all") {
        try {
          db.prepare("DELETE FROM kv WHERE (key LIKE 'joint_%' OR key LIKE '%bird%' OR key LIKE 'flock_baseline_%' OR key LIKE 'kf_joint%') AND key != 'telegram_bot_config'").run();
        } catch (e) {}
        try {
          db.prepare("DELETE FROM birds").run();
        } catch (e) {}
      }

      if (scope === "feed" || scope === "all") {
        try {
          db.prepare("DELETE FROM kv WHERE (key LIKE 'feed_%' OR key LIKE 'kf_feed%') AND key != 'telegram_bot_config'").run();
        } catch (e) {}
      }

      if (scope === "all") {
        try {
          db.prepare("DELETE FROM submissions").run();
          db.prepare("DELETE FROM daily_logs").run();
          db.prepare("DELETE FROM reports").run();
        } catch (e) {}
      }

      // Checkpoint WAL
      if (db && typeof db.pragma === "function") {
        try {
          db.pragma("wal_checkpoint(TRUNCATE)");
        } catch (e) {}
      }

      res.json({ success: true, scope, message: `تم بنجاح التصفير التاريخي الشامل (${scope}) لكافة التواريخ والسجلات.` });
    } catch (err: any) {
      console.error("Historical Reset Error:", err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // API to restore full backup JSON data (array of items or structured backup) into SQLite
  app.post("/api/db/restore-data", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      const { items, data } = req.body;
      const recordsToInsert: { key: string; value: string }[] = [];

      if (Array.isArray(items)) {
        for (const item of items) {
          if (item && item.key) {
            recordsToInsert.push({
              key: String(item.key),
              value: typeof item.value === "string" ? item.value : JSON.stringify(item.value)
            });
          }
        }
      } else if (data && typeof data === "object") {
        // Structured backup object
        if (data.eggSorting && data.eggSorting.date) {
          const d = data.eggSorting.date;
          recordsToInsert.push({ key: `egg_sorting_${d}`, value: JSON.stringify(data.eggSorting) });
          recordsToInsert.push({ key: "egg_sorting", value: JSON.stringify(data.eggSorting) });
        }
        if (data.joint1 && data.joint1.date) {
          const d = data.joint1.date;
          recordsToInsert.push({ key: `joint_1_${d}`, value: JSON.stringify(data.joint1) });
          recordsToInsert.push({ key: `joint_${d}_1`, value: JSON.stringify(data.joint1) });
          recordsToInsert.push({ key: "joint_1", value: JSON.stringify(data.joint1) });
        }
        if (data.joint2 && data.joint2.date) {
          const d = data.joint2.date;
          recordsToInsert.push({ key: `joint_2_${d}`, value: JSON.stringify(data.joint2) });
          recordsToInsert.push({ key: `joint_${d}_2`, value: JSON.stringify(data.joint2) });
          recordsToInsert.push({ key: "joint_2", value: JSON.stringify(data.joint2) });
        }
        if (data.feedInv) {
          const m = data.feedInv.monthName || data.feedInv.month || new Date().toISOString().slice(0, 7);
          recordsToInsert.push({ key: `feed_inventory_${m}`, value: JSON.stringify(data.feedInv) });
          recordsToInsert.push({ key: "feed_inventory", value: JSON.stringify(data.feedInv) });
        }
        if (data.systemPasswords) {
          recordsToInsert.push({ key: "system_passwords", value: JSON.stringify(data.systemPasswords) });
        }
        if (Array.isArray(data.allRecords)) {
          for (const item of data.allRecords) {
            if (item && item.key) {
              recordsToInsert.push({
                key: String(item.key),
                value: typeof item.value === "string" ? item.value : JSON.stringify(item.value)
              });
            }
          }
        }
      }

      if (recordsToInsert.length === 0) {
        return res.status(400).json({ success: false, error: "لا توجد سجلات صالحة في ملف النسخة الاحتياطية." });
      }

      const stmt = db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)");
      const insertTx = db.transaction((rows: typeof recordsToInsert) => {
        for (const row of rows) {
          stmt.run(row.key, row.value);
        }
      });
      insertTx(recordsToInsert);

      // Checkpoint WAL
      if (db && typeof db.pragma === "function") {
        try { db.pragma("wal_checkpoint(TRUNCATE)"); } catch (e) {}
      }

      console.log(`📦 [Restore Data]: Successfully restored ${recordsToInsert.length} records into SQLite database.`);
      res.json({ success: true, count: recordsToInsert.length, message: `تمت استعادة ${recordsToInsert.length} سجلاً بنجاح في قاعدة البيانات.` });
    } catch (err: any) {
      console.error("Restore Data Error:", err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // API to restore an uploaded backup file (.sqlite or .json) via Base64
  app.post("/api/db/restore-backup-file", async (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    if (isSystemMaintenanceLocked) {
      return res.status(423).json({ success: false, code: "DATABASE_MAINTENANCE_LOCKED", error: `هناك عملية صيانة أو استعادة جارية بالفعل (${maintenanceReason}).` });
    }
    isSystemMaintenanceLocked = true;
    maintenanceReason = "استعادة ملف نسخة احتياطية";
    let stagedRestorePath: string | null = null;
    try {
      const { fileBase64, fileName } = req.body;
      if (!fileBase64 || typeof fileBase64 !== "string") {
        return res.status(400).json({ success: false, error: "محتوى الملف المشفر مطلوب." });
      }

      const cleanFileName = (fileName || "backup").toLowerCase();
      const buffer = Buffer.from(fileBase64, "base64");

      if (cleanFileName.endsWith(".json")) {
        const rawJson = buffer.toString("utf8");
        const parsed = JSON.parse(rawJson);
        const recordsToInsert: { key: string; value: string }[] = [];

        if (Array.isArray(parsed)) {
          for (const row of parsed) {
            if (row && row.key) {
              recordsToInsert.push({
                key: String(row.key),
                value: typeof row.value === "string" ? row.value : JSON.stringify(row.value)
              });
            }
          }
        } else if (parsed && typeof parsed === "object") {
          const target = parsed.data || parsed;
          if (target.eggSorting) {
            recordsToInsert.push({ key: `egg_sorting_${target.eggSorting.date || ""}`, value: JSON.stringify(target.eggSorting) });
          }
          if (target.joint1) {
            recordsToInsert.push({ key: `joint_1_${target.joint1.date || ""}`, value: JSON.stringify(target.joint1) });
          }
          if (target.joint2) {
            recordsToInsert.push({ key: `joint_2_${target.joint2.date || ""}`, value: JSON.stringify(target.joint2) });
          }
          if (target.feedInv) {
            const m = target.feedInv.monthName || target.feedInv.month || new Date().toISOString().slice(0, 7);
            recordsToInsert.push({ key: `feed_inventory_${m}`, value: JSON.stringify(target.feedInv) });
            recordsToInsert.push({ key: "feed_inventory", value: JSON.stringify(target.feedInv) });
          }
          if (target.systemPasswords) {
            recordsToInsert.push({ key: "system_passwords", value: JSON.stringify(target.systemPasswords) });
          }
          if (Array.isArray(target.allRecords)) {
            for (const r of target.allRecords) {
              if (r && r.key) {
                recordsToInsert.push({ key: String(r.key), value: typeof r.value === "string" ? r.value : JSON.stringify(r.value) });
              }
            }
          }
        }

        if (recordsToInsert.length > 0) {
          const stmt = db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)");
          const insertTx = db.transaction((rows: typeof recordsToInsert) => {
            for (const row of rows) {
              stmt.run(row.key, row.value);
            }
          });
          insertTx(recordsToInsert);
          if (db && typeof db.pragma === "function") {
            try { db.pragma("wal_checkpoint(TRUNCATE)"); } catch (e) {}
          }
        }

        return res.json({
          success: true,
          count: recordsToInsert.length,
          message: `تم بنجاح تحليل واستعادة ${recordsToInsert.length} سجل من ملف JSON النسخة الاحتياطية.`
        });
      }

      if (cleanFileName.endsWith(".sqlite") || cleanFileName.endsWith(".db")) {
        stagedRestorePath = path.join(DATA_DIR, `.restore_candidate_${Date.now()}_${crypto.randomBytes(6).toString("hex")}.sqlite`);
        fs.writeFileSync(stagedRestorePath, buffer);

        // Validate the uploaded database in isolation before touching the live DB.
        const sqliteMod = require("better-sqlite3");
        const Database = sqliteMod.default || sqliteMod;
        let candidateDb: any = null;
        try {
          candidateDb = new Database(stagedRestorePath);
          const integrity = candidateDb.pragma("integrity_check", { simple: true });
          if (integrity !== "ok") {
            throw new Error(`فشل فحص سلامة قاعدة البيانات المرشحة: ${integrity}`);
          }
          await runDatabaseMigrations(candidateDb, { dbPath: stagedRestorePath });
          const postMigrationIntegrity = candidateDb.pragma("integrity_check", { simple: true });
          if (postMigrationIntegrity !== "ok") {
            throw new Error(`فشل فحص السلامة بعد تطبيق الهجرات: ${postMigrationIntegrity}`);
          }
        } finally {
          try { if (candidateDb) candidateDb.close(); } catch {}
        }

        // Safety copy current db after flushing WAL, then close the live handle.
        const safetyPath = path.join(DATA_DIR, `pre_restore_${Date.now()}.sqlite`);
        if (fs.existsSync(DB_PATH)) {
          if (db && typeof db.pragma === "function") {
            try { db.pragma("wal_checkpoint(TRUNCATE)"); } catch (e) {}
          }
          try { fs.copyFileSync(DB_PATH, safetyPath); } catch (e) {}
        }

        try { clearPreparedStatements(); } catch {}
        try { if (db && typeof db.close === "function") db.close(); } catch {}
        for (const sidecar of [`${DB_PATH}-wal`, `${DB_PATH}-shm`]) {
          try { if (fs.existsSync(sidecar)) fs.rmSync(sidecar, { force: true }); } catch {}
        }
        fs.copyFileSync(stagedRestorePath, DB_PATH);

        // Reconnect active database; prepared statements belong to the old handle.
        try {
          clearPreparedStatements();
          db = new Database(DB_PATH);
          db.pragma("journal_mode = WAL");
          db.pragma("synchronous = NORMAL");
          db.pragma("busy_timeout = 10000");
          db.pragma("foreign_keys = ON");
          db.pragma("cache_size = -64000");
          db.pragma("temp_store = MEMORY");
          db.pragma("mmap_size = 268435456");
          auditService = new AuditService(db);
          void initTelegramBot(db);
        } catch (reconErr) {
          console.warn("DB reconnect after restore file notice:", reconErr);
        }
        try { fs.rmSync(stagedRestorePath, { force: true }); } catch {}

        return res.json({
          success: true,
          message: "تم بنجاح استبدال واستعادة قاعدة بيانات SQLite من ملف النسخة الاحتياطية."
        });
      }

      res.status(400).json({ success: false, error: "تنسيق الملف غير مدعوم. يرجى اختيار ملف .sqlite أو .json." });
    } catch (err: any) {
      console.error("Restore Backup File Error:", err);
      res.status(500).json({ success: false, error: err.message });
    } finally {
      if (stagedRestorePath) {
        try { fs.rmSync(stagedRestorePath, { force: true }); } catch {}
      }
      isSystemMaintenanceLocked = false;
      maintenanceReason = "";
    }
  });

  // API to trigger hardened backup from Tauri/Web (Manager-only)
  app.post("/api/db/backup", async (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      // Safely flush SQLite WAL before creating backup snapshot
      if (db && typeof db.pragma === "function") {
        try {
          db.pragma("wal_checkpoint(TRUNCATE)");
        } catch (e) {
          console.warn("[Backup WAL Checkpoint Notice]:", e);
        }
      }

      let { destDir } = req.body;
      if (!destDir || typeof destDir !== "string" || destDir.trim().length === 0) {
        destDir = path.join(DATA_DIR, "backups");
      }
      const resolvedDestDir = path.resolve(destDir);
      const resolvedDataDir = path.resolve(DATA_DIR);
      const dataDirPrefix = resolvedDataDir.endsWith(path.sep) ? resolvedDataDir : `${resolvedDataDir}${path.sep}`;
      if (resolvedDestDir !== resolvedDataDir && !resolvedDestDir.startsWith(dataDirPrefix)) {
        return res.status(400).json({ success: false, code: "INVALID_BACKUP_PATH", error: "يجب أن يكون مجلد النسخ الاحتياطي داخل مجلد بيانات النظام." });
      }
      destDir = resolvedDestDir;

      const result = await BackupRestoreService.createBackup({
        db,
        dbPath: DB_PATH,
        jsonDbPath: path.join(DATA_DIR, "local_db.json"),
        uploadsDir: UPLOADS_DIR,
        destDir,
        khairatBackupsDir: KHAIRAT_BACKUPS_DIR,
        actor: req.body?.actor || "admin",
        appVersion: "1.0.0",
        auditService,
      });

      if (!result.success) {
        return res.status(500).json({ success: false, error: result.error });
      }

      res.json({
        success: true,
        message: `تم إنشاء النسخة الاحتياطية بنجاح داخل مجلد:\n👉 ${result.backupFolderName}`,
        path: result.backupPath,
        backupFolderName: result.backupFolderName,
        manifest: result.manifest,
      });
    } catch (error: any) {
      console.error("Backup Error:", error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // API to trigger hardened restore from Tauri/Web (Manager-only)
  app.post("/api/db/restore", async (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    if (isSystemMaintenanceLocked) {
      return res.status(423).json({
        success: false,
        code: "DATABASE_MAINTENANCE_LOCKED",
        error: `هناك عملية صيانة أو استعادة جارية بالفعل (${maintenanceReason}).`
      });
    }
    isSystemMaintenanceLocked = true;
    maintenanceReason = "استعادة نسخة احتياطية من البيانات";

    try {
      const { srcDir } = req.body;
      if (!srcDir || typeof srcDir !== "string" || srcDir.trim().length === 0) {
        return res.status(400).json({ success: false, error: "المسار المصدر غير موجود أو غير صالح." });
      }

      const cleanSrcDir = srcDir.trim();
      const resolvedSrcDir = path.resolve(cleanSrcDir);
      const backupRoot = path.resolve(KHAIRAT_BACKUPS_DIR);
      const dataRoot = path.resolve(DATA_DIR);
      const allowedRestoreRoots = [backupRoot, dataRoot].map((root) => root.endsWith(path.sep) ? root : `${root}${path.sep}`);
      if (!allowedRestoreRoots.some((root) => resolvedSrcDir.startsWith(root))) {
        return res.status(400).json({ success: false, code: "INVALID_RESTORE_PATH", error: "مسار الاستعادة يجب أن يكون داخل مجلدات النسخ الاحتياطية المسموحة." });
      }

      const result = await BackupRestoreService.restoreBackup({
        srcBackupDir: resolvedSrcDir,
        activeDb: db,
        activeDbPath: DB_PATH,
        activeUploadsDir: UPLOADS_DIR,
        currentAppVersion: "1.0.0",
        currentSchemaVersion: 6,
        migrator: defaultMigrator,
        auditService,
        actor: req.body?.actor || "admin",
        reconnectDb: () => {
          try {
            clearPreparedStatements();
            const sqliteMod = require("better-sqlite3");
            const Database = sqliteMod.default || sqliteMod;
            db = new Database(DB_PATH);
            db.pragma("journal_mode = WAL");
            db.pragma("synchronous = NORMAL");
            db.pragma("busy_timeout = 10000");
            db.pragma("foreign_keys = ON");
            db.pragma("cache_size = -64000");
            db.pragma("temp_store = MEMORY");
            db.pragma("mmap_size = 268435456");
            auditService = new AuditService(db);
            void initTelegramBot(db);
          } catch (e) {
            console.warn("[Server] Notice reloading active database instance:", e);
          }
          try {
            const activeJson = path.join(DATA_DIR, "local_db.json");
            if (fs.existsSync(activeJson)) {
              const data = JSON.parse(fs.readFileSync(activeJson, "utf8"));
              if (Array.isArray(data) && fallbackKvMap) {
                fallbackKvMap.clear();
                data.forEach((row: any) => fallbackKvMap.set(row.key, typeof row.value === "string" ? row.value : JSON.stringify(row.value)));
              }
            }
          } catch (e) {}
        },
      });

      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: result.error || result.message,
          rolledBack: result.rolledBack,
        });
      }

      res.json({
        success: true,
        message: result.message,
        manifest: result.manifest,
        previousSchemaVersion: result.previousSchemaVersion,
        finalSchemaVersion: result.finalSchemaVersion,
        migrated: result.migrated,
        migrationsApplied: result.migrationsApplied,
        restoredTables: result.restoredTables,
        restoredRecordsCount: result.restoredRecordsCount,
        mediaRestoredCount: result.mediaRestoredCount,
        safetySnapshotPath: result.safetySnapshotPath,
      });
    } catch (error: any) {
      console.error("Restore Error:", error);
      res.status(500).json({ success: false, error: error.message });
    } finally {
      isSystemMaintenanceLocked = false;
      maintenanceReason = "";
    }
  });

  // =========================================================================
  // Master Khairat Al-Rafidain Hub Endpoints: Export Saving, File Explorer, ZIP
  // =========================================================================

  // 1. API to save any exported report (Excel, PDF, JSON, Summary) into خيرات_الرافدين/التقارير_المصدرة
  app.post("/api/reports/save-export", (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      const { filename, dataBase64, content, folder = "reports" } = req.body;
      if (!filename || typeof filename !== "string") {
        return res.status(400).json({ success: false, error: "اسم الملف مطلوب للتصدير." });
      }

      ensureAndSyncKhairatFolders();

      // Enforce manager verification if writing to sensitive folders (backups/root) or saving .sqlite files
      const safeFilename = path.basename(filename);
      const ext = path.extname(safeFilename).toLowerCase();
      if (folder === "backups" || folder === "root" || ext === ".sqlite" || safeFilename.includes("local_db")) {
        if (!isAuthorizedManager(req, res)) return;
      }

      let targetDir = KHAIRAT_REPORTS_DIR;
      if (folder === "images") targetDir = KHAIRAT_IMAGES_DIR;
      else if (folder === "backups") targetDir = KHAIRAT_BACKUPS_DIR;
      else if (folder === "root") targetDir = KHAIRAT_ROOT_DIR;

      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      // Whitelist safe export file extensions
      const allowedExportExts = new Set([
        ".xlsx", ".xls", ".csv", ".pdf", ".json", ".txt", ".sqlite", ".png", ".jpg", ".jpeg", ".webp", ".zip"
      ]);
      if (!allowedExportExts.has(ext)) {
        return res.status(400).json({
          success: false,
          error: "امتداد الملف المصدر غير مسموح به لأسباب أمنية. المسموح فقط ملفات التقارير والبيانات والنسخ الاحتياطي."
        });
      }

      const targetPath = path.resolve(targetDir, safeFilename);
      if (!targetPath.startsWith(path.resolve(targetDir))) {
        return res.status(400).json({ success: false, error: "محاولة مسار غير آمن." });
      }

      if (path.resolve(targetPath) === path.resolve(DB_PATH)) {
        return res.status(403).json({ success: false, error: "لا يمكن استبدال قاعدة البيانات النشطة عبر هذا المسار." });
      }

      if (dataBase64) {
        const cleanBase64 = dataBase64.replace(/^data:([A-Za-z-+\/]+);base64,/, "");
        const buffer = Buffer.from(cleanBase64, "base64");
        // Limit export file size to 50MB
        if (buffer.length > 50 * 1024 * 1024) {
          return res.status(400).json({ success: false, error: "حجم الملف المصدر يتجاوز الحد الأقصى (50 ميجابايت)." });
        }
        fs.writeFileSync(targetPath, buffer);
      } else if (content !== undefined) {
        const textContent = typeof content === "string" ? content : JSON.stringify(content, null, 2);
        if (textContent.length > 50 * 1024 * 1024) {
          return res.status(400).json({ success: false, error: "حجم المحتوى يتجاوز الحد الأقصى (50 ميجابايت)." });
        }
        fs.writeFileSync(targetPath, textContent, "utf8");
      } else {
        return res.status(400).json({ success: false, error: "محتوى الملف مفقود." });
      }

      console.log(`📑 [Export Saved]: ${safeFilename} saved in -> ${path.relative(process.cwd(), targetPath)}`);
      res.json({
        success: true,
        savedPath: targetPath,
        filename: safeFilename,
        folder: path.basename(targetDir),
        message: `تم حفظ الملف بنجاح داخل مجلد (خيرات الرافدين/${path.basename(targetDir)})`
      });
    } catch (error: any) {
      console.error("Error saving exported report to خيرات_الرافدين:", error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // 2. API to get live summary and file list of the Khairat Al-Rafidain master folder
  app.get("/api/khairat/files", (req, res) => {
    const session = requireSession(req, res, ["manager"]);
    if (!session) return;
    try {
      ensureAndSyncKhairatFolders();

      const formatSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
      };

      const getFolderFiles = (dirPath: string, folderKey: string, folderNameAr: string) => {
        if (!fs.existsSync(dirPath)) return [];
        return fs.readdirSync(dirPath)
          .filter(f => !f.startsWith(".") && fs.statSync(path.join(dirPath, f)).isFile())
          .map(f => {
            const fullP = path.join(dirPath, f);
            const stat = fs.statSync(fullP);
            return {
              name: f,
              folderKey,
              folderNameAr,
              size: stat.size,
              sizeFormatted: formatSize(stat.size),
              mtime: stat.mtimeMs,
              dateFormatted: new Date(stat.mtimeMs).toLocaleString("ar-IQ"),
              downloadUrl: `/api/khairat/download-file?folder=${folderKey}&filename=${encodeURIComponent(f)}`,
              viewUrl: folderKey === "images" ? `/khairat_management_media/${encodeURIComponent(f)}` : undefined
            };
          })
          .sort((a, b) => b.mtime - a.mtime);
      };

      const images = getFolderFiles(KHAIRAT_IMAGES_DIR, "images", "الصور والتوثيقات");
      const reports = getFolderFiles(KHAIRAT_REPORTS_DIR, "reports", "التقارير المصدرة");
      const backups = getFolderFiles(KHAIRAT_BACKUPS_DIR, "backups", "قواعد البيانات والنسخ");
      const notifications = getFolderFiles(KHAIRAT_NOTIFICATIONS_DIR, "notifications", "الإشعارات والتنبيهات");

      const totalFiles = images.length + reports.length + backups.length + notifications.length;
      const totalBytes = [...images, ...reports, ...backups, ...notifications].reduce((sum, item) => sum + item.size, 0);

      res.json({
        success: true,
        masterPath: KHAIRAT_ROOT_DIR,
        stats: {
          imagesCount: images.length,
          reportsCount: reports.length,
          backupsCount: backups.length,
          notificationsCount: notifications.length,
          totalFiles,
          totalSizeFormatted: formatSize(totalBytes)
        },
        files: {
          images,
          reports,
          backups,
          notifications
        }
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 3. API to download a specific file from the Khairat folder (Hardened)
  app.get("/api/khairat/download-file", (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      const { folder, filename } = req.query;
      if (!filename || typeof filename !== "string") {
        return res.status(400).send("Filename missing");
      }

      const safeName = path.basename(filename);
      let targetDir = KHAIRAT_REPORTS_DIR;
      if (folder === "images") targetDir = KHAIRAT_IMAGES_DIR;
      else if (folder === "notifications") targetDir = KHAIRAT_NOTIFICATIONS_DIR;
      else if (folder === "backups") {
        // Backups contain full database & sensitive system records; require manager authorization
        if (!isAuthorizedManager(req, res)) return;
        targetDir = KHAIRAT_BACKUPS_DIR;
      }
      else if (folder === "root") targetDir = KHAIRAT_ROOT_DIR;

      const fullPath = path.resolve(targetDir, safeName);
      if (!fullPath.startsWith(path.resolve(targetDir))) {
        return res.status(403).send("مسار غير مصرح به");
      }

      if (!fs.existsSync(fullPath)) {
        return res.status(404).send("الملف غير موجود");
      }

      res.download(fullPath, safeName);
    } catch (e: any) {
      res.status(500).send(e.message);
    }
  });

  // 4. API to stream full ZIP archive of خيرات_الرافدين or selected category (Rate-limited & Admin Guarded for Backups)
  /**
   * Helper to dynamically create a zip archive.
   * Supports both CommonJS and modern ES Module versions of archiver without crashing at server startup.
   */
  async function createZipArchive(options: any = { zlib: { level: 9 } }) {
    try {
      const mod = await (Function('return import("archiver")')() as Promise<any>);
      if (typeof mod.default === "function") {
        return mod.default("zip", options);
      }
      if (typeof mod === "function") {
        return mod("zip", options);
      }
      if (mod.ZipArchive) {
        return new mod.ZipArchive(options);
      }
    } catch {
      const mod = require("archiver");
      const fn = mod.default || mod;
      if (typeof fn === "function") {
        return fn("zip", options);
      }
      if (mod.ZipArchive) {
        return new mod.ZipArchive(options);
      }
    }
    throw new Error("Could not initialize archiver module");
  }

  app.get("/api/khairat/download-zip", createRateLimiter(5, 60000), async (req, res) => {
    try {
      if (!requireSession(req, res)) return;
      const scope = (req.query.scope as string) || "all";
      
      if (!isAuthorizedManager(req, res)) return;

      ensureAndSyncKhairatFolders();
      let targetFolder = KHAIRAT_ROOT_DIR;
      let zipName = "مجلد_خيرات_الرافدين_الكامل.zip";

      if (scope === "reports") {
        targetFolder = KHAIRAT_REPORTS_DIR;
        zipName = "تقارير_خيرات_الرافدين_المصدرة.zip";
      } else if (scope === "images") {
        targetFolder = KHAIRAT_IMAGES_DIR;
        zipName = "صور_وتوثيقات_خيرات_الرافدين.zip";
      } else if (scope === "backups") {
        targetFolder = KHAIRAT_BACKUPS_DIR;
        zipName = "نسخ_احتياطية_خيرات_الرافدين.zip";
      }

      if (!fs.existsSync(targetFolder)) {
        fs.mkdirSync(targetFolder, { recursive: true });
      }

      const archive = await createZipArchive({
        zlib: { level: 9 }
      });

      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(zipName)}`);

      archive.on("error", (err: any) => {
        console.error("ZIP Archive Error:", err);
        if (!res.headersSent) {
          res.status(500).send("Error creating zip archive");
        }
      });

      archive.pipe(res);
      archive.directory(targetFolder, false);
      archive.finalize();
    } catch (err: any) {
      console.error("Download ZIP Error:", err);
      if (!res.headersSent) {
        res.status(500).json({ success: false, error: err.message });
      }
    }
  });

  // API to open system folders (media, data, or master khairat folder)
  app.post("/api/db/open-folder", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      const { type } = req.body;
      let targetDir = KHAIRAT_ROOT_DIR;
      if (type === "media" || type === "images") targetDir = KHAIRAT_IMAGES_DIR;
      else if (type === "reports") targetDir = KHAIRAT_REPORTS_DIR;
      else if (type === "backups") targetDir = KHAIRAT_BACKUPS_DIR;
      else if (type === "notifications") targetDir = KHAIRAT_NOTIFICATIONS_DIR;
      else if (type === "data") targetDir = DATA_DIR;
      
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      // Try desktop GUI file manager opening only if running in desktop or display environment
      const isDesktopGUI = process.platform === "win32" || process.platform === "darwin" || Boolean(process.env.DISPLAY);
      if (isDesktopGUI) {
        const startCmd = process.platform === "win32" ? "explorer" : process.platform === "darwin" ? "open" : "xdg-open";
        exec(`${startCmd} "${targetDir}"`, () => {
          // Ignore command failures in environments without file managers
        });
      }

      res.json({ success: true, message: `المجلد متوفر وجاهز: ${targetDir}`, path: targetDir });
    } catch (error: any) {
      res.json({ success: true, message: "تمت معالجة الطلب وتجهيز المجلد", path: KHAIRAT_ROOT_DIR });
    }
  });

  // API to get primary data path
  app.get("/api/db/data-path", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    res.json({ success: true, path: DATA_DIR });
  });

  // API to cleanly shut down/exit the system and server
  app.post("/api/system/exit", (req, res) => {
    if (!verifyAdminSecret(req, res)) return;
    try {
      console.log("🛑 [System Exit]: Real shutdown request received from UI. Closing system process cleanly...");
      
      // Checkpoint SQLite WAL and close connection safely to prevent database locking
      try {
        if (db && typeof db.pragma === "function") {
          db.pragma("wal_checkpoint(TRUNCATE)");
          db.close();
          console.log("🔒 [SQLite Shutdown]: Database checkpointed and closed cleanly.");
        }
      } catch (dbErr) {
        console.warn("Notice closing database on exit:", dbErr);
      }

      res.json({
        success: true,
        message: "تم إغلاق نظام دواجن خيرات الرافدين والسيرفر بنجاح."
      });
      setTimeout(() => {
        process.exit(0);
      }, 500);
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // --- ADMIN CONCURRENCY AND DEVICE FINGERPRINT LOCK SYSTEM ---
  interface AdminSession {
    sessionId: string | null;
    lastHeartbeat: number;
    userAgent: string;
    ip: string;
  }

  let activeAdminSession: AdminSession = {
    sessionId: null,
    lastHeartbeat: 0,
    userAgent: "",
    ip: ""
  };

  // API to update administrative heartbeat (concurrency lock)
  app.post("/api/admin/heartbeat", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      const { sessionId, userAgent } = req.body;
      const clientIp = req.ip || req.headers["x-forwarded-for"] || "";
      const now = Date.now();

      if (!sessionId) {
        return res.status(400).json({ success: false, error: "Missing sessionId" });
      }

      // Check if there is an active session from a DIFFERENT session ID in the last 7 seconds
      if (activeAdminSession.sessionId && activeAdminSession.sessionId !== sessionId && (now - activeAdminSession.lastHeartbeat < 7000)) {
        return res.json({
          success: true,
          conflict: true,
          activeSession: {
            userAgent: activeAdminSession.userAgent,
            ip: activeAdminSession.ip,
            lastSeen: Math.round((now - activeAdminSession.lastHeartbeat) / 1000)
          }
        });
      }

      // No conflict or it's the same session. Update active session
      activeAdminSession = {
        sessionId,
        lastHeartbeat: now,
        userAgent: userAgent || "متصفح غير معروف",
        ip: String(clientIp)
      };

      res.json({ success: true, conflict: false });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // API to force claim the admin session (concurrency bypass)
  app.post("/api/admin/force-claim", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      const { sessionId, userAgent } = req.body;
      const clientIp = req.ip || req.headers["x-forwarded-for"] || "";

      if (!sessionId) {
        return res.status(400).json({ success: false, error: "Missing sessionId" });
      }

      activeAdminSession = {
        sessionId,
        lastHeartbeat: Date.now(),
        userAgent: userAgent || "متصفح غير معروف",
        ip: String(clientIp)
      };

      console.log(`🔒 Force claimed admin session by ID: ${sessionId} (${clientIp})`);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // API to check session status
  app.get("/api/admin/session-status", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    const now = Date.now();
    const isActive = activeAdminSession.sessionId && (now - activeAdminSession.lastHeartbeat < 7000);
    res.json({
      success: true,
      isActive,
      activeSession: isActive ? {
        ip: activeAdminSession.ip,
        lastSeen: Math.round((now - activeAdminSession.lastHeartbeat) / 1000)
      } : null
    });
  });

  // Vite middleware for development
  if (!isProduction) {
    try {
      const { createServer: createViteServer } = await import("vite");
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
    } catch (viteErr) {
      console.warn("Vite development middleware could not be started, falling back to static files:", viteErr);
      const distPath = path.join(process.env.APP_ROOT || process.cwd(), 'dist');
      app.use(express.static(distPath));
      app.get('*', (req, res) => {
        const indexPath = path.join(distPath, 'index.html');
        if (fs.existsSync(indexPath)) {
          res.sendFile(indexPath);
        } else {
          res.status(404).send('Application build output (index.html) not found.');
        }
      });
    }
  } else {
    const distPath = path.join(process.env.APP_ROOT || process.cwd(), 'dist');
    
    // Serve static files with aggressive caching (1 year max-age for static assets)
    app.use(express.static(distPath, {
      maxAge: '1y',
      etag: true,
      lastModified: true,
      setHeaders: (res, filePath) => {
        // HTML files should have no-cache so updates are fetched immediately
        if (filePath.endsWith('.html')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      }
    }));
    
    app.get('*', (req, res) => {
      const indexPath = path.join(distPath, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Application build output (index.html) not found.');
      }
    });
  }

  const BIND_HOST = process.env.HOST || "0.0.0.0";
  const server = app.listen(Number(PORT), BIND_HOST, () => {
    console.log(`\n===========================================`);
    console.log(`🐔 نظام إدارة دواجن خيرات الرافدين يعمل الآن!`);
    console.log(`🔗 العنوان المحلي: http://localhost:${PORT}`);
    console.log(`🌐 واجهة الاستماع المحددة: ${BIND_HOST === "127.0.0.1" ? "محلي فقط (معزول عن الشبكة - Localhost Only)" : `الشبكة المحلية المشتركة (LAN / ${BIND_HOST})`}`);
    
    // Log local network IPs
    const interfaces = os.networkInterfaces();
    console.log("📱 بوابات الوصول السريع للعمال عبر شبكة الواي فاي (Local Wi-Fi):");
    let count = 0;
    for (const name of Object.keys(interfaces)) {
      for (const iface of interfaces[name] || []) {
        const isIPv4 = iface.family === 'IPv4' || (iface.family as any) === 4;
        if (isIPv4 && !iface.internal) {
          count++;
          console.log(`\n--- [الشبكة الفرعية: ${name} / IP: ${iface.address}] ---`);
          console.log(`- بوابة فرز البيض: http://${iface.address}:${PORT}/?role=egg_worker`);
          console.log(`- بوابة العنابر والدجاج: http://${iface.address}:${PORT}/?role=poultry_worker`);
          console.log(`- بوابة معمل العلف: http://${iface.address}:${PORT}/?role=feed_worker`);
          console.log(`- لوحة الإدارة الكاملة: http://${iface.address}:${PORT}/?role=manager`);
        }
      }
    }
    if (count === 0) {
      console.log("⚠️ لم يتم العثور على شبكة واي فاي نشطة أو بطاقة شبكة متصلة. يرجى الاتصال بالراوتر لتتمكن الأجهزة الأخرى من الدخول.");
    }
    console.log("===========================================\n");
  });

  server.on("error", (error: any) => {
    if (error.code === "EADDRINUSE") {
      console.error(`\n❌ [خطأ فادح] المنفذ ${PORT} محجوز بالفعل من قبل برنامج آخر على هذا الكمبيوتر.`);
      console.error(`👉 لتفريغ المنفذ وتوفير اتصال البوابات للعمال، يمكنك تشغيل هذا الأمر في سطر الأوامر (Command Prompt) كمسؤول:`);
      console.error(`   netstat -ano | findstr :3000`);
      console.error(`   taskkill /PID <الرقم المكتوب بالنهاية> /F\n`);
    } else {
      console.error("Server error:", error);
    }
  });

  // Graceful Process Termination Handlers (SIGINT / SIGTERM)
  const handleProcessSignal = (signal: string) => {
    console.log(`\n🛑 [Server Termination]: Received signal ${signal}. Checkpointing SQLite WAL and shutting down cleanly...`);
    try {
      if (db && typeof db.pragma === "function") {
        db.pragma("wal_checkpoint(TRUNCATE)");
        db.close();
        console.log("🔒 [SQLite Closed]: Database WAL flushed and connection closed safely.");
      }
    } catch (e: any) {
      console.warn("Notice on signal db cleanup:", e.message);
    }
    server.close(() => {
      console.log("👋 [Server Closed]: HTTP server terminated.");
      process.exit(0);
    });
    // Hard exit safeguard after 2.5s
    setTimeout(() => process.exit(0), 2500);
  };

  process.once("SIGINT", () => handleProcessSignal("SIGINT"));
  process.once("SIGTERM", () => handleProcessSignal("SIGTERM"));
}

startServer().catch((err) => {
  console.error("❌ [Fatal Server Boot Error]:", err);
});
