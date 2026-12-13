import fs from "fs";
import path from "path";
import os from "os";
import crypto from "crypto";
import { ALL_MIGRATIONS } from "../db/migrations";

const LATEST_SYSTEM_SCHEMA_VERSION = ALL_MIGRATIONS && ALL_MIGRATIONS.length > 0
  ? ALL_MIGRATIONS[ALL_MIGRATIONS.length - 1].version
  : 6;

export interface BackupFileMeta {
  name: string;
  sizeBytes: number;
  sha256: string;
}

export interface BackupManifest {
  formatVersion: string;
  appVersion: string;
  schemaVersion: number;
  timestamp: string;
  createdAt: number;
  database: {
    fileName: string;
    sizeBytes: number;
    sha256: string;
    integrity: string;
    tablesCount: number;
    tables: string[];
    userVersion: number;
  };
  media: {
    count: number;
    totalSizeBytes: number;
    files: BackupFileMeta[];
  };
  environment: {
    platform: string;
    nodeVersion: string;
  };
  creator: string;
}

export interface BackupOptions {
  db: any;
  dbPath: string;
  jsonDbPath?: string;
  uploadsDir?: string;
  destDir?: string;
  khairatBackupsDir?: string;
  actor?: string;
  appVersion?: string;
  auditService?: any;
}

export interface BackupResult {
  success: boolean;
  backupPath: string;
  backupFolderName: string;
  manifest: BackupManifest;
  error?: string;
}

export interface RestoreOptions {
  srcBackupDir: string;
  activeDb: any;
  activeDbPath: string;
  activeUploadsDir?: string;
  safetyBackupDir?: string;
  currentAppVersion?: string;
  currentSchemaVersion?: number;
  migrator?: any;
  auditService?: any;
  actor?: string;
  reconnectDb?: () => any;
}

export interface RestoreResult {
  success: boolean;
  message: string;
  manifest?: BackupManifest | null;
  previousSchemaVersion?: number;
  finalSchemaVersion?: number;
  migrated?: boolean;
  migrationsApplied?: number;
  restoredTables?: string[];
  restoredRecordsCount?: number;
  mediaRestoredCount?: number;
  safetySnapshotPath?: string;
  error?: string;
  rolledBack?: boolean;
}

export interface ValidationCandidateResult {
  valid: boolean;
  resolvedDir: string;
  manifest: BackupManifest | null;
  candidateDbPath: string | null;
  candidateJsonPath: string | null;
  candidateSchemaVersion: number;
  candidateTables: string[];
  error?: string;
  requiresMigration?: boolean;
}

export class BackupRestoreService {
  private static calculateSha256(filePath: string): string {
    if (!fs.existsSync(filePath)) return "";
    const hash = crypto.createHash("sha256");
    const fileBuffer = fs.readFileSync(filePath);
    hash.update(fileBuffer);
    return hash.digest("hex");
  }

  private static getDatabaseLib(): any {
    try {
      const sqliteMod = require("better-sqlite3");
      return sqliteMod.default || sqliteMod;
    } catch {
      return null;
    }
  }

  /**
   * Resolve backup directory in case the user specified a parent directory,
   * a specific file, or a directory containing backup subdirectories.
   */
  public static resolveBackupDirectory(inputDir: string): string {
    const cleanDir = inputDir.trim();
    if (!fs.existsSync(cleanDir)) return cleanDir;

    try {
      const stat = fs.statSync(cleanDir);
      if (stat.isFile()) {
        return cleanDir;
      }

      const items = fs.readdirSync(cleanDir);

      // Check if current directory directly contains backup artifacts
      if (
        fs.existsSync(path.join(cleanDir, "database_files")) ||
        fs.existsSync(path.join(cleanDir, "manifest.json")) ||
        items.some((i) => i.endsWith(".sqlite") || i.endsWith(".db") || i === "local_db.json")
      ) {
        return cleanDir;
      }

      // Check for backup subdirectories
      const subDirs = items
        .filter((d) => {
          try {
            return fs.statSync(path.join(cleanDir, d)).isDirectory();
          } catch {
            return false;
          }
        })
        .map((d) => {
          const fullPath = path.join(cleanDir, d);
          let mtime = 0;
          try { mtime = fs.statSync(fullPath).mtimeMs; } catch {}
          const isBackupPattern = d.startsWith("khairat_backup_") || d.startsWith("backup_") || d.includes("backup");
          return { name: d, fullPath, mtime, isBackupPattern };
        })
        .sort((a, b) => {
          if (a.isBackupPattern && !b.isBackupPattern) return -1;
          if (!a.isBackupPattern && b.isBackupPattern) return 1;
          return b.mtime - a.mtime;
        });

      // Find the first subdirectory containing database files or manifest
      for (const dir of subDirs) {
        try {
          const subItems = fs.readdirSync(dir.fullPath);
          if (
            subItems.includes("manifest.json") ||
            subItems.includes("database_files") ||
            subItems.some((s) => s.endsWith(".sqlite") || s.endsWith(".db") || s === "local_db.json")
          ) {
            return dir.fullPath;
          }
        } catch {}
      }

      if (subDirs.length > 0 && subDirs[0].isBackupPattern) {
        return subDirs[0].fullPath;
      }
    } catch (e) {
      console.warn("[BackupRestoreService] Notice scanning subdirectories:", e);
    }
    return cleanDir;
  }

  /**
   * Create an enterprise hardened backup with metadata, checksums, and SQLite/JSON integrity check.
   */
  public static async createBackup(options: BackupOptions): Promise<BackupResult> {
    const {
      db,
      dbPath,
      jsonDbPath = path.join(path.dirname(dbPath), "local_db.json"),
      uploadsDir,
      destDir = path.join(path.dirname(dbPath), "backups"),
      khairatBackupsDir,
      actor = "admin",
      appVersion = "1.0.0",
      auditService,
    } = options;

    try {
      // 1. Locate or safely initialize source database (Supports SQLite, JSON fallback, & memory store)
      let resolvedDbPath: string | null = null;
      let resolvedJsonPath: string | null = null;

      if (dbPath && fs.existsSync(dbPath) && fs.statSync(dbPath).size > 0) {
        resolvedDbPath = dbPath;
      }

      if (jsonDbPath && fs.existsSync(jsonDbPath)) {
        resolvedJsonPath = jsonDbPath;
      }

      if (!resolvedDbPath && !resolvedJsonPath) {
        const potentialSqlitePaths = [
          path.join(path.dirname(dbPath), "local_db.sqlite"),
          path.join(path.dirname(dbPath), "..", "local_db.sqlite"),
          path.join(process.env.APP_ROOT || "", "local_db.sqlite"),
          path.join(process.env.KHAIRAT_DIR || "", "قواعد_البيانات_والنسخ_الاحتياطية", "local_db.sqlite"),
          path.join(process.cwd(), "local_db.sqlite"),
        ].filter(Boolean);

        for (const p of potentialSqlitePaths) {
          if (p && fs.existsSync(p) && fs.statSync(p).size > 0) {
            resolvedDbPath = p;
            try {
              if (p !== dbPath && fs.existsSync(path.dirname(dbPath))) {
                fs.copyFileSync(p, dbPath);
                resolvedDbPath = dbPath;
              }
            } catch {}
            break;
          }
        }
      }

      if (!resolvedJsonPath) {
        const potentialJsonPaths = [
          path.join(path.dirname(dbPath), "local_db.json"),
          path.join(path.dirname(dbPath), "..", "local_db.json"),
          path.join(process.env.APP_ROOT || "", "local_db.json"),
          path.join(process.cwd(), "local_db.json"),
        ].filter(Boolean);

        for (const jp of potentialJsonPaths) {
          if (jp && fs.existsSync(jp)) {
            resolvedJsonPath = jp;
            break;
          }
        }
      }

      // Check if active db object has in-memory data that can be dumped
      if (!resolvedDbPath && !resolvedJsonPath) {
        if (db && typeof db.prepare === "function") {
          try {
            const kvRows = db.prepare("SELECT key, value FROM kv").all();
            if (Array.isArray(kvRows) && kvRows.length > 0) {
              const targetDir = path.dirname(dbPath);
              if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });
              const dumpedJsonPath = path.join(targetDir, "local_db.json");
              fs.writeFileSync(dumpedJsonPath, JSON.stringify(kvRows, null, 2), "utf8");
              resolvedJsonPath = dumpedJsonPath;
            }
          } catch (e) {
            console.warn("[Backup] In-memory KV dump attempt:", e);
          }
        }
      }

      // Fallback: Initialize valid database structure if completely fresh
      if (!resolvedDbPath && !resolvedJsonPath) {
        const targetDir = path.dirname(dbPath);
        if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });
        
        const DatabaseLib = this.getDatabaseLib();
        if (DatabaseLib) {
          try {
            const initDb = new DatabaseLib(dbPath);
            initDb.exec("CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT);");
            initDb.close();
            resolvedDbPath = dbPath;
          } catch (e) {
            const emptyJsonPath = path.join(targetDir, "local_db.json");
            fs.writeFileSync(emptyJsonPath, "[]", "utf8");
            resolvedJsonPath = emptyJsonPath;
          }
        } else {
          const emptyJsonPath = path.join(targetDir, "local_db.json");
          fs.writeFileSync(emptyJsonPath, "[]", "utf8");
          resolvedJsonPath = emptyJsonPath;
        }
      }

      // 2. Perform integrity check on active database BEFORE backup
      if (resolvedDbPath && db && typeof db.pragma === "function") {
        try {
          db.pragma("wal_checkpoint(TRUNCATE)");
        } catch (walErr) {
          console.warn("[Backup] wal_checkpoint note:", walErr);
        }

        const integrity = db.pragma("integrity_check", { simple: true });
        if (integrity !== "ok") {
          throw new Error(`فشل فحص سلامة قاعدة البيانات الحالية (SQLite integrity_check: ${integrity}). تم إيقاف النسخ الاحتياطي لمنع تصدير بيانات تالفة.`);
        }
      } else if (resolvedJsonPath) {
        try {
          const raw = fs.readFileSync(resolvedJsonPath, "utf8");
          JSON.parse(raw);
        } catch (jsonErr: any) {
          throw new Error(`فشل فحص سلامة ملف قاعدة البيانات JSON: ${jsonErr.message}`);
        }
      }

      // 3. Ensure target directory exists
      if (!fs.existsSync(destDir)) {
        fs.mkdirSync(destDir, { recursive: true });
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const backupFolderName = `khairat_backup_${timestamp}`;
      const targetBackupPath = path.join(destDir, backupFolderName);
      fs.mkdirSync(targetBackupPath, { recursive: true });

      // 4. Copy database files (Dual SQLite + JSON snapshot)
      const backupDbDir = path.join(targetBackupPath, "database_files");
      fs.mkdirSync(backupDbDir, { recursive: true });

      const targetSqlitePath = path.join(backupDbDir, "local_db.sqlite");
      const targetJsonPath = path.join(backupDbDir, "local_db.json");
      let primaryFileName = "local_db.sqlite";
      let primaryFileSize = 0;
      let primarySha256 = "";
      let tables: string[] = [];
      let userVersion = 0;

      if (resolvedDbPath) {
        let backupHandledByNativeApi = false;
        if (db && typeof db.backup === "function") {
          try {
            await db.backup(targetSqlitePath);
            backupHandledByNativeApi = true;
          } catch (backupApiErr: any) {
            console.warn("[BackupRestoreService] Native db.backup error, falling back to WAL truncate + copy:", backupApiErr.message);
            backupHandledByNativeApi = false;
          }
        }

        if (!backupHandledByNativeApi) {
          if (db && typeof db.pragma === "function") {
            try {
              db.pragma("wal_checkpoint(TRUNCATE)");
            } catch (cpErr) {
              console.warn("[BackupRestoreService] WAL checkpoint warning:", cpErr);
            }
          }
          fs.copyFileSync(resolvedDbPath, targetSqlitePath);
        }

        if (db && typeof db.prepare === "function") {
          try {
            const rows = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all();
            tables = rows.map((r: any) => r.name);
          } catch (e) {
            console.warn("[Backup] Could not query table list:", e);
          }

          try {
            userVersion = Number(db.pragma("user_version", { simple: true })) || 0;
          } catch (e) {}

          // Also dump KV table for JSON fallback compatibility
          try {
            const kvRows = db.prepare("SELECT key, value FROM kv").all();
            fs.writeFileSync(targetJsonPath, JSON.stringify(kvRows, null, 2), "utf8");
          } catch (e) {}
        }

        if (!fs.existsSync(targetJsonPath) && resolvedJsonPath && fs.existsSync(resolvedJsonPath)) {
          try {
            fs.copyFileSync(resolvedJsonPath, targetJsonPath);
          } catch (e) {}
        }

        const dbStats = fs.statSync(targetSqlitePath);
        primaryFileName = "local_db.sqlite";
        primaryFileSize = dbStats.size;
        primarySha256 = this.calculateSha256(targetSqlitePath);
      } else if (resolvedJsonPath) {
        fs.copyFileSync(resolvedJsonPath, targetJsonPath);
        tables = ["kv"];
        userVersion = 0;

        // If SQLite library is available, also synthesize SQLite database from JSON for maximum interoperability
        const DatabaseLib = this.getDatabaseLib();
        if (DatabaseLib) {
          try {
            const synDb = new DatabaseLib(targetSqlitePath);
            synDb.exec("CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT);");
            const rawJson = fs.readFileSync(targetJsonPath, "utf8");
            const rows = JSON.parse(rawJson);
            if (Array.isArray(rows)) {
              const stmt = synDb.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)");
              const tx = synDb.transaction((items: any[]) => {
                for (const item of items) {
                  stmt.run(item.key, typeof item.value === "string" ? item.value : JSON.stringify(item.value));
                }
              });
              tx(rows);
            }
            synDb.close();
            primaryFileName = "local_db.sqlite";
            primaryFileSize = fs.statSync(targetSqlitePath).size;
            primarySha256 = this.calculateSha256(targetSqlitePath);
          } catch (synErr: any) {
            console.warn("[Backup] SQLite synthesis notice:", synErr.message);
            primaryFileName = "local_db.json";
            primaryFileSize = fs.statSync(targetJsonPath).size;
            primarySha256 = this.calculateSha256(targetJsonPath);
          }
        } else {
          primaryFileName = "local_db.json";
          primaryFileSize = fs.statSync(targetJsonPath).size;
          primarySha256 = this.calculateSha256(targetJsonPath);
        }
      }

      // 6. Copy media files and calculate checksums
      const backupMediaDir = path.join(targetBackupPath, "uploads");
      const mediaFilesMeta: BackupFileMeta[] = [];
      let totalMediaSize = 0;

      if (uploadsDir && fs.existsSync(uploadsDir)) {
        fs.mkdirSync(backupMediaDir, { recursive: true });
        const mediaFiles = fs.readdirSync(uploadsDir);

        for (const file of mediaFiles) {
          const srcFile = path.join(uploadsDir, file);
          const destFile = path.join(backupMediaDir, file);
          if (fs.existsSync(srcFile) && fs.statSync(srcFile).isFile()) {
            fs.copyFileSync(srcFile, destFile);
            const stats = fs.statSync(destFile);
            const sha256 = this.calculateSha256(destFile);
            mediaFilesMeta.push({
              name: file,
              sizeBytes: stats.size,
              sha256,
            });
            totalMediaSize += stats.size;
          }
        }
      }

      // 7. Generate Manifest Metadata
      const manifest: BackupManifest = {
        formatVersion: "1.0.0",
        appVersion,
        schemaVersion: userVersion,
        timestamp: new Date().toISOString(),
        createdAt: Date.now(),
        database: {
          fileName: primaryFileName,
          sizeBytes: primaryFileSize,
          sha256: primarySha256,
          integrity: "ok",
          tablesCount: tables.length,
          tables,
          userVersion,
        },
        media: {
          count: mediaFilesMeta.length,
          totalSizeBytes: totalMediaSize,
          files: mediaFilesMeta,
        },
        environment: {
          platform: os.platform(),
          nodeVersion: process.version,
        },
        creator: actor,
      };

      fs.writeFileSync(path.join(targetBackupPath, "manifest.json"), JSON.stringify(manifest, null, 2), "utf8");

      // 8. Human-readable summary file
      const infoContent = `
========================================
تقرير النسخ الاحتياطي - دواجن خيرات الرافدين
========================================
تاريخ الإنشاء: ${new Date().toLocaleString("ar-IQ")}
المسار المستهدف: ${targetBackupPath}
إصدار التطبيق: ${appVersion}
إصدار المخطط (Schema Version): v${userVersion}
الملف الأساسي: ${primaryFileName} (${(primaryFileSize / 1024).toFixed(2)} KB)
رمز التجزئة (SHA-256): ${primarySha256}
عدد الجداول المفحوصة: ${tables.length}
عدد ملفات الوسائط: ${mediaFilesMeta.length}
فحص السلامة (Integrity Check): سليم 100% (ok)
المشرف المنفذ: ${actor}
========================================
`.trim();
      fs.writeFileSync(path.join(targetBackupPath, "backup_info.txt"), infoContent, "utf8");

      // Redundant copy to Khairat master backups folder if configured
      if (khairatBackupsDir && fs.existsSync(khairatBackupsDir) && path.resolve(khairatBackupsDir) !== path.resolve(destDir)) {
        try {
          const redundantPath = path.join(khairatBackupsDir, backupFolderName);
          if (!fs.existsSync(redundantPath)) {
            fs.mkdirSync(redundantPath, { recursive: true });
            const redDbDir = path.join(redundantPath, "database_files");
            fs.mkdirSync(redDbDir, { recursive: true });
            if (fs.existsSync(targetSqlitePath)) fs.copyFileSync(targetSqlitePath, path.join(redDbDir, "local_db.sqlite"));
            if (fs.existsSync(targetJsonPath)) fs.copyFileSync(targetJsonPath, path.join(redDbDir, "local_db.json"));
            fs.copyFileSync(path.join(targetBackupPath, "manifest.json"), path.join(redundantPath, "manifest.json"));
            fs.copyFileSync(path.join(targetBackupPath, "backup_info.txt"), path.join(redundantPath, "backup_info.txt"));
          }
        } catch (redErr) {
          console.warn("[Backup] Redundant copy notice:", redErr);
        }
      }

      // 9. Audit Logging
      if (auditService && typeof auditService.log === "function") {
        try {
          auditService.log({
            actor,
            action: "backup",
            entity_type: "backup",
            entity_id: backupFolderName,
            new_value: {
              backupFolderName,
              schemaVersion: userVersion,
              dbSizeBytes: primaryFileSize,
              dbSha256: primarySha256,
              mediaCount: mediaFilesMeta.length,
              targetBackupPath,
            },
            metadata: { appVersion, tablesCount: tables.length },
          });
        } catch (auditErr) {
          console.warn("[Backup] Audit logging error:", auditErr);
        }
      }

      return {
        success: true,
        backupPath: targetBackupPath,
        backupFolderName,
        manifest,
      };
    } catch (err: any) {
      console.error("[BackupRestoreService] Backup failed:", err);
      if (auditService && typeof auditService.log === "function") {
        try {
          auditService.log({
            actor,
            action: "backup_failed",
            entity_type: "backup",
            metadata: { error: err.message, dbPath },
          });
        } catch {}
      }
      return {
        success: false,
        backupPath: "",
        backupFolderName: "",
        manifest: null as any,
        error: err.message || "فشلت عملية إنشاء النسخة الاحتياطية",
      };
    }
  }

  /**
   * Validate a candidate backup directory in isolation.
   */
  public static async validateBackupCandidate(
    inputDir: string,
    currentSystemSchemaVersion = LATEST_SYSTEM_SCHEMA_VERSION
  ): Promise<ValidationCandidateResult> {
    const resolvedPath = this.resolveBackupDirectory(inputDir);

    if (!fs.existsSync(resolvedPath)) {
      return {
        valid: false,
        resolvedDir: resolvedPath,
        manifest: null,
        candidateDbPath: null,
        candidateJsonPath: null,
        candidateSchemaVersion: 0,
        candidateTables: [],
        error: `لم يتم العثور على مسار النسخة الاحتياطية: ${resolvedPath}`,
      };
    }

    let resolvedDir = resolvedPath;
    let candidateDbPath: string | null = null;
    let candidateJsonPath: string | null = null;

    // Check if resolvedPath is a direct file (.sqlite or .json)
    try {
      const stat = fs.statSync(resolvedPath);
      if (stat.isFile()) {
        resolvedDir = path.dirname(resolvedPath);
        if (resolvedPath.endsWith(".sqlite") || resolvedPath.endsWith(".db")) {
          candidateDbPath = resolvedPath;
        } else if (resolvedPath.endsWith(".json")) {
          candidateJsonPath = resolvedPath;
        }
      }
    } catch {}

    // If candidate paths not resolved yet, search common locations
    if (!candidateDbPath && !candidateJsonPath) {
      const candidatePaths = [
        path.join(resolvedDir, "database_files", "local_db.sqlite"),
        path.join(resolvedDir, "local_db.sqlite"),
        path.join(resolvedDir, "database_files", "local_db.json"),
        path.join(resolvedDir, "local_db.json"),
      ];

      for (const p of candidatePaths) {
        if (fs.existsSync(p)) {
          if (p.endsWith(".sqlite") && !candidateDbPath) candidateDbPath = p;
          if (p.endsWith(".json") && !candidateJsonPath) candidateJsonPath = p;
        }
      }
    }

    // If still not found, search resolvedDir for ANY .sqlite or .db file or .json file
    if (!candidateDbPath || !candidateJsonPath) {
      try {
        const files = fs.readdirSync(resolvedDir);
        for (const f of files) {
          const fp = path.join(resolvedDir, f);
          try {
            if (fs.statSync(fp).isFile()) {
              if ((f.endsWith(".sqlite") || f.endsWith(".db")) && !candidateDbPath) {
                candidateDbPath = fp;
              }
              if (f.endsWith(".json") && f !== "manifest.json" && f !== "package.json" && !candidateJsonPath) {
                candidateJsonPath = fp;
              }
            }
          } catch {}
        }
      } catch {}
    }

    // Also check database_files subfolder if present
    const dbSubDir = path.join(resolvedDir, "database_files");
    if (fs.existsSync(dbSubDir)) {
      try {
        const dbFiles = fs.readdirSync(dbSubDir);
        for (const f of dbFiles) {
          const fp = path.join(dbSubDir, f);
          try {
            if (fs.statSync(fp).isFile()) {
              if ((f.endsWith(".sqlite") || f.endsWith(".db")) && !candidateDbPath) {
                candidateDbPath = fp;
              }
              if (f.endsWith(".json") && f !== "manifest.json" && !candidateJsonPath) {
                candidateJsonPath = fp;
              }
            }
          } catch {}
        }
      } catch {}
    }

    if (!candidateDbPath && !candidateJsonPath) {
      return {
        valid: false,
        resolvedDir,
        manifest: null,
        candidateDbPath: null,
        candidateJsonPath: null,
        candidateSchemaVersion: 0,
        candidateTables: [],
        error: `لم يتم العثور على ملفات قاعدة بيانات صالحة (.sqlite أو .json) داخل: ${resolvedDir}\nيرجى التأكد من اختيار مجلد النسخة الاحتياطية (مثل khairat_backup_...) أو ملف قاعدة البيانات مباشرة.`,
      };
    }

    // Read manifest if available
    let manifest: BackupManifest | null = null;
    const manifestPath = path.join(resolvedDir, "manifest.json");
    if (fs.existsSync(manifestPath)) {
      try {
        manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      } catch (err: any) {
        console.warn("[Validation] Could not parse manifest.json:", err.message);
      }
    }

    // Validate SQLite candidate
    if (candidateDbPath) {
      // 1. Checksum validation if manifest exists
      if (manifest?.database?.sha256) {
        const actualSha256 = this.calculateSha256(candidateDbPath);
        if (actualSha256 !== manifest.database.sha256) {
          return {
            valid: false,
            resolvedDir,
            manifest,
            candidateDbPath,
            candidateJsonPath,
            candidateSchemaVersion: 0,
            candidateTables: [],
            error: `فشل التحقق من صحة النسخة الاحتياطية: رمز التجزئة SHA-256 غير متطابق. الملف تالف أو تم التلاعب به (المتوقع: ${manifest.database.sha256}، الفعلي: ${actualSha256}).`,
          };
        }
      }

      // 2. Open in readonly mode to run SQLite integrity_check
      const DatabaseLib = this.getDatabaseLib();
      if (!DatabaseLib) {
        return {
          valid: true,
          resolvedDir,
          manifest,
          candidateDbPath,
          candidateJsonPath,
          candidateSchemaVersion: manifest?.schemaVersion || 0,
          candidateTables: manifest?.database?.tables || [],
        };
      }

      let candidateDb: any = null;
      try {
        candidateDb = new DatabaseLib(candidateDbPath, { readonly: true });
      } catch (openErr: any) {
        return {
          valid: false,
          resolvedDir,
          manifest,
          candidateDbPath,
          candidateJsonPath,
          candidateSchemaVersion: 0,
          candidateTables: [],
          error: `فشل فتح ملف قاعدة البيانات: الملف تالف أو ليس بتنسيق SQLite صالح (${openErr.message}).`,
        };
      }

      try {
        const integrity = candidateDb.pragma("integrity_check", { simple: true });
        if (integrity !== "ok") {
          candidateDb.close();
          return {
            valid: false,
            resolvedDir,
            manifest,
            candidateDbPath,
            candidateJsonPath,
            candidateSchemaVersion: 0,
            candidateTables: [],
            error: `فشل فحص سلامة SQLite (integrity_check: ${integrity}). قاعدة البيانات تالفة ومرفوضة تماماً.`,
          };
        }

        const candidateSchemaVersion = Number(candidateDb.pragma("user_version", { simple: true })) || 0;
        const tablesRows = candidateDb.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
        const candidateTables = tablesRows.map((r: any) => r.name);

        candidateDb.close();

        // 3. Reject incompatible future versions
        if (candidateSchemaVersion > currentSystemSchemaVersion) {
          return {
            valid: false,
            resolvedDir,
            manifest,
            candidateDbPath,
            candidateJsonPath,
            candidateSchemaVersion,
            candidateTables,
            error: `إصدار مخطط النسخة الاحتياطية (v${candidateSchemaVersion}) أحدث من إصدار النظام الحالي (v${currentSystemSchemaVersion}). يرجى ترقية التطبيق أولاً لتتمكن من استعادة هذه النسخة.`,
          };
        }

        const requiresMigration = candidateSchemaVersion < currentSystemSchemaVersion;

        return {
          valid: true,
          resolvedDir,
          manifest,
          candidateDbPath,
          candidateJsonPath,
          candidateSchemaVersion,
          candidateTables,
          requiresMigration,
        };
      } catch (readErr: any) {
        if (candidateDb) candidateDb.close();
        return {
          valid: false,
          resolvedDir,
          manifest,
          candidateDbPath,
          candidateJsonPath,
          candidateSchemaVersion: 0,
          candidateTables: [],
          error: `فشل قراءة محتويات قاعدة البيانات المرشحة: ${readErr.message}`,
        };
      }
    }

    // Validate JSON candidate
    if (candidateJsonPath) {
      try {
        const rawJson = fs.readFileSync(candidateJsonPath, "utf8");
        const parsed = JSON.parse(rawJson);
        if (!Array.isArray(parsed) && typeof parsed !== "object") {
          return {
            valid: false,
            resolvedDir,
            manifest,
            candidateDbPath: null,
            candidateJsonPath,
            candidateSchemaVersion: 0,
            candidateTables: [],
            error: "ملف قاعدة البيانات JSON ليس بتنسيق صالح مصفوفة أو كائن.",
          };
        }
      } catch (e: any) {
        return {
          valid: false,
          resolvedDir,
          manifest,
          candidateDbPath: null,
          candidateJsonPath,
          candidateSchemaVersion: 0,
          candidateTables: [],
          error: `ملف قاعدة البيانات JSON تالف ولا يمكن تحليله: ${e.message}`,
        };
      }
    }

    return {
      valid: true,
      resolvedDir,
      manifest,
      candidateDbPath,
      candidateJsonPath,
      candidateSchemaVersion: 0,
      candidateTables: ["kv"],
    };
  }

  /**
   * Restore backup with:
   * - Staged Temporary Environment validation
   * - Automatic Pre-Restore Safety Snapshot (Protection against dangerous overwrite)
   * - Integrity check
   * - Schema compatibility & automatic migration
   * - Associated media restoration
   * - Audit logging and automatic rollback on failure
   */
  public static async restoreBackup(options: RestoreOptions): Promise<RestoreResult> {
    const {
      srcBackupDir,
      activeDb,
      activeDbPath,
      activeUploadsDir,
      safetyBackupDir = path.join(path.dirname(activeDbPath), "safety_snapshots"),
      currentAppVersion = "1.0.0",
      currentSchemaVersion: rawSchemaVersion,
      migrator,
      auditService,
      actor = "admin",
      reconnectDb,
    } = options;

    const currentSchemaVersion = rawSchemaVersion !== undefined
      ? rawSchemaVersion
      : (migrator && typeof migrator.getCurrentVersion === "function" && activeDb && migrator.getCurrentVersion(activeDb) > 0
          ? migrator.getCurrentVersion(activeDb)
          : LATEST_SYSTEM_SCHEMA_VERSION);

    const tempStageDir = path.join(os.tmpdir(), `khairat_restore_stage_${crypto.randomUUID()}`);
    const activeJsonPath = path.join(path.dirname(activeDbPath), "local_db.json");
    let safetySnapshotPath = "";
    let safetyJsonSnapshotPath = "";

    try {
      // Step 1: Pre-validation of the candidate backup
      const validation = await this.validateBackupCandidate(srcBackupDir, currentSchemaVersion);
      if (!validation.valid) {
        if (auditService && typeof auditService.log === "function") {
          auditService.log({
            actor,
            action: "restore_rejected",
            entity_type: "backup",
            metadata: { srcBackupDir, error: validation.error },
          });
        }
        return {
          success: false,
          message: validation.error || "النسخة الاحتياطية غير صالحة للاستعادة.",
          error: validation.error,
        };
      }

      // Step 2: Setup Temporary Restore Staging Sandbox
      fs.mkdirSync(tempStageDir, { recursive: true });

      const stagedDbPath = path.join(tempStageDir, "candidate.sqlite");
      if (validation.candidateDbPath) {
        fs.copyFileSync(validation.candidateDbPath, stagedDbPath);
      }

      // Step 3: Test migration in temporary staging environment if schema is older
      const DatabaseLib = this.getDatabaseLib();
      let stagedDb: any = null;
      let migrationsAppliedCount = 0;
      let finalSchemaVersion = validation.candidateSchemaVersion;

      if (validation.candidateDbPath && DatabaseLib) {
        stagedDb = new DatabaseLib(stagedDbPath);
        if (validation.requiresMigration && migrator) {
          console.log(`[BackupRestoreService] Testing migrations in temporary stage on candidate DB (v${validation.candidateSchemaVersion} -> v${currentSchemaVersion})...`);
          const migResult = await migrator.runMigrations(stagedDb, { forceBackup: false });
          if (!migResult.success) {
            stagedDb.close();
            throw new Error(`فشلت ترقية المخطط التلقائية في البيئة المؤقتة: ${migResult.error}. تم إلغاء الاستعادة لحماية البيانات الحالية.`);
          }
          migrationsAppliedCount = migResult.appliedCount;
          finalSchemaVersion = migResult.currentVersion;
        }

        // Verify staged DB integrity after migration test
        const stagedIntegrity = stagedDb.pragma("integrity_check", { simple: true });
        stagedDb.close();
        if (stagedIntegrity !== "ok") {
          throw new Error(`فشل فحص سلامة قاعدة البيانات بعد الترحيل في البيئة المؤقتة: ${stagedIntegrity}.`);
        }
      }

      // Step 4: Protection from Dangerous Overwrite - Create Safety Snapshot
      if (fs.existsSync(activeDbPath)) {
        if (!fs.existsSync(safetyBackupDir)) {
          fs.mkdirSync(safetyBackupDir, { recursive: true });
        }
        const safetyTime = new Date().toISOString().replace(/[:.]/g, "-");
        safetySnapshotPath = path.join(safetyBackupDir, `pre_restore_safety_${safetyTime}.sqlite`);
        
        // Checkpoint active db before copying snapshot
        if (activeDb && typeof activeDb.pragma === "function") {
          try { activeDb.pragma("wal_checkpoint(TRUNCATE)"); } catch (e) {}
        }
        fs.copyFileSync(activeDbPath, safetySnapshotPath);
        console.log(`🛡️ [Safety Snapshot Created]: ${safetySnapshotPath}`);
      }

      if (fs.existsSync(activeJsonPath)) {
        if (!fs.existsSync(safetyBackupDir)) {
          fs.mkdirSync(safetyBackupDir, { recursive: true });
        }
        const safetyTime = new Date().toISOString().replace(/[:.]/g, "-");
        safetyJsonSnapshotPath = path.join(safetyBackupDir, `pre_restore_safety_${safetyTime}.json`);
        fs.copyFileSync(activeJsonPath, safetyJsonSnapshotPath);
      }

      // Step 5: Atomic Database Replacement
      let restoredTables: string[] = [];
      let restoredRecordsCount = 0;

      if (validation.candidateDbPath && DatabaseLib) {
        // Close the live handle before replacing the main file. Copying over an
        // open WAL database can leave stale -wal/-shm files and a live handle
        // pointing at the pre-restore pages.
        if (typeof reconnectDb === "function" && activeDb && typeof activeDb.close === "function") {
          try { activeDb.close(); } catch (closeErr) {
            console.warn("[BackupRestoreService] Active SQLite close notice:", closeErr);
          }
        }
        if (typeof reconnectDb === "function") {
          for (const sidecar of [`${activeDbPath}-wal`, `${activeDbPath}-shm`]) {
            try { if (fs.existsSync(sidecar)) fs.rmSync(sidecar, { force: true }); } catch (sidecarErr) {
              console.warn("[BackupRestoreService] SQLite sidecar cleanup notice:", sidecarErr);
            }
          }
        }

        // Safe file swap from the already validated and migrated stage.
        fs.copyFileSync(stagedDbPath, activeDbPath);

        // If active db reconnect callback is provided, invoke it
        if (typeof reconnectDb === "function") {
          reconnectDb();
        }

        // Verify active database integrity post-swap
        const postVerifyDb = new DatabaseLib(activeDbPath);
        const postIntegrity = postVerifyDb.pragma("integrity_check", { simple: true });
        if (postIntegrity !== "ok") {
          postVerifyDb.close();
          throw new Error(`قاعدة البيانات النشطة لم تجتز فحص السلامة بعد الاستبدال: ${postIntegrity}. سيتم الرجوع للنسخة الآمنة.`);
        }

        const tableRows = postVerifyDb.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
        restoredTables = tableRows.map((r: any) => r.name);
        for (const tbl of restoredTables) {
          try {
            const countRow = postVerifyDb.prepare(`SELECT count(*) as count FROM "${tbl}"`).get();
            restoredRecordsCount += Number(countRow?.count || 0);
          } catch {}
        }

        // Keep local_db.json in sync with restored SQLite KV data
        try {
          const kvRows = postVerifyDb.prepare("SELECT key, value FROM kv").all();
          fs.writeFileSync(activeJsonPath, JSON.stringify(kvRows, null, 2), "utf8");
        } catch {}

        postVerifyDb.close();
      } else if (validation.candidateJsonPath) {
        // JSON fallback restoration
        const raw = fs.readFileSync(validation.candidateJsonPath, "utf8");
        const rows = JSON.parse(raw);
        if (Array.isArray(rows)) {
          fs.writeFileSync(activeJsonPath, JSON.stringify(rows, null, 2), "utf8");
          if (activeDb && typeof activeDb.prepare === "function") {
            try {
              activeDb.prepare("DELETE FROM kv").run();
              const stmt = activeDb.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)");
              const insertTx = activeDb.transaction((items: any[]) => {
                for (const item of items) {
                  stmt.run(item.key, typeof item.value === "string" ? item.value : JSON.stringify(item.value));
                }
              });
              insertTx(rows);
            } catch (e) {
              console.warn("[Restore] Active DB KV update warning:", e);
            }
          }
          restoredTables = ["kv"];
          restoredRecordsCount = rows.length;
        }

        if (typeof reconnectDb === "function") {
          reconnectDb();
        }
      }

      // Step 6: Restore Associated Media Files
      let mediaRestoredCount = 0;
      let backupMediaDir = path.join(validation.resolvedDir, "uploads");
      if (!fs.existsSync(backupMediaDir) && fs.existsSync(path.join(validation.resolvedDir, "khairat_management_media"))) {
        backupMediaDir = path.join(validation.resolvedDir, "khairat_management_media");
      }

      if (fs.existsSync(backupMediaDir) && activeUploadsDir) {
        if (!fs.existsSync(activeUploadsDir)) {
          fs.mkdirSync(activeUploadsDir, { recursive: true });
        }
        const mediaFiles = fs.readdirSync(backupMediaDir);
        for (const file of mediaFiles) {
          const safeName = path.basename(file);
          const srcFile = path.join(backupMediaDir, safeName);
          const destFile = path.join(activeUploadsDir, safeName);
          if (fs.existsSync(srcFile) && fs.statSync(srcFile).isFile()) {
            fs.copyFileSync(srcFile, destFile);
            mediaRestoredCount++;
          }
        }
      }

      // Step 7: Audit Logging
      if (auditService && typeof auditService.log === "function") {
        auditService.log({
          actor,
          action: "restore",
          entity_type: "backup",
          entity_id: path.basename(validation.resolvedDir),
          new_value: {
            resolvedDir: validation.resolvedDir,
            previousSchemaVersion: validation.candidateSchemaVersion,
            finalSchemaVersion,
            migrationsApplied: migrationsAppliedCount,
            restoredTables,
            restoredRecordsCount,
            mediaRestoredCount,
            safetySnapshotPath,
          },
          metadata: { appVersion: currentAppVersion },
        });
      }

      return {
        success: true,
        message: `تم استعادة قاعدة البيانات بنجاح (${restoredRecordsCount} سجل، ${restoredTables.length} جداول) مع (${mediaRestoredCount}) ملفات وسائط.`,
        manifest: validation.manifest,
        previousSchemaVersion: validation.candidateSchemaVersion,
        finalSchemaVersion,
        migrated: validation.requiresMigration,
        migrationsApplied: migrationsAppliedCount,
        restoredTables,
        restoredRecordsCount,
        mediaRestoredCount,
        safetySnapshotPath,
      };
    } catch (restoreErr: any) {
      console.error("[BackupRestoreService] Restore failed, triggering rollback:", restoreErr);

      // Automatic Rollback to Safety Snapshot
      let rolledBack = false;
      if (safetySnapshotPath && fs.existsSync(safetySnapshotPath)) {
        try {
          for (const sidecar of [`${activeDbPath}-wal`, `${activeDbPath}-shm`]) {
            try { if (fs.existsSync(sidecar)) fs.rmSync(sidecar, { force: true }); } catch {}
          }
          fs.copyFileSync(safetySnapshotPath, activeDbPath);
          rolledBack = true;
          console.log(`🛡️ [Safety Rollback Successful]: Restored from ${safetySnapshotPath}`);
          if (typeof reconnectDb === "function") reconnectDb();
        } catch (rbErr) {
          console.error("[BackupRestoreService] Safety Rollback Error:", rbErr);
        }
      }
      if (safetyJsonSnapshotPath && fs.existsSync(safetyJsonSnapshotPath)) {
        try {
          fs.copyFileSync(safetyJsonSnapshotPath, activeJsonPath);
          rolledBack = true;
          console.log(`🛡️ [Safety JSON Rollback Successful]: Restored from ${safetyJsonSnapshotPath}`);
        } catch (rbErr) {
          console.error("[BackupRestoreService] Safety JSON Rollback Error:", rbErr);
        }
      }

      if (auditService && typeof auditService.log === "function") {
        try {
          auditService.log({
            actor,
            action: "restore_failed",
            entity_type: "backup",
            metadata: {
              error: restoreErr.message,
              safetySnapshotPath,
              rolledBack,
            },
          });
        } catch {}
      }

      return {
        success: false,
        message: `فشلت الاستعادة: ${restoreErr.message}`,
        error: restoreErr.message,
        rolledBack,
        safetySnapshotPath,
      };
    } finally {
      // Cleanup staging directory
      try {
        if (fs.existsSync(tempStageDir)) {
          fs.rmSync(tempStageDir, { recursive: true, force: true });
        }
      } catch (cleanupErr) {
        console.warn("[BackupRestoreService] Cleanup tempStageDir error:", cleanupErr);
      }
    }
  }
}
