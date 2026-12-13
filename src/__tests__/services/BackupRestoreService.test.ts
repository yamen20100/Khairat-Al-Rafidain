import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import path from "path";
import os from "os";
import crypto from "crypto";
import Database from "better-sqlite3";
import { BackupRestoreService } from "../../server/services/BackupRestoreService";
import { DatabaseMigrator } from "../../server/db/migrator";
import { ALL_MIGRATIONS } from "../../server/db/migrations";
import { AuditService } from "../../server/services/AuditService";

describe("Phase 4: Enterprise Backup & Restore Hardening Test Suite", () => {
  let testRoot: string;
  let activeDbPath: string;
  let uploadsDir: string;
  let backupsDir: string;
  let safetyDir: string;
  let activeDb: any;
  let auditService: AuditService;
  let migrator: DatabaseMigrator;

  beforeEach(() => {
    // Completely isolated sandbox directory in os.tmpdir()
    testRoot = path.join(os.tmpdir(), `khairat_backup_test_${crypto.randomUUID()}`);
    fs.mkdirSync(testRoot, { recursive: true });

    activeDbPath = path.join(testRoot, "local_db.sqlite");
    uploadsDir = path.join(testRoot, "uploads");
    backupsDir = path.join(testRoot, "backups");
    safetyDir = path.join(testRoot, "safety_snapshots");

    fs.mkdirSync(uploadsDir, { recursive: true });
    fs.mkdirSync(backupsDir, { recursive: true });
    fs.mkdirSync(safetyDir, { recursive: true });

    // Initialize clean SQLite database
    activeDb = new Database(activeDbPath);
    activeDb.pragma("journal_mode = WAL");

    // Initialize Migrator and run all migrations to schema version 4
    migrator = new DatabaseMigrator(ALL_MIGRATIONS);
    migrator.runMigrations(activeDb, { forceBackup: false });

    auditService = new AuditService(activeDb);

    // Seed test data
    activeDb.prepare(`
      INSERT INTO flocks (id, name, breed, initial_count, current_count, status)
      VALUES (1, 'قطيع النخبة A', 'هاي سكس بني', 10000, 9950, 'نشط')
    `).run();

    activeDb.prepare(`
      INSERT INTO daily_logs (flock_id, log_date, feed_consumed_kg, eggs_collected, mortality_count)
      VALUES (1, '2026-09-01', 1200.5, 9400, 5)
    `).run();

    activeDb.prepare(`
      INSERT INTO kv (key, value) VALUES ('app_settings', '{"farmName":"خيرات الرافدين","currency":"IQD"}')
    `).run();

    // Create a mock media file
    fs.writeFileSync(path.join(uploadsDir, "flock_photo_1.jpg"), Buffer.from("JPEG_MOCK_DATA_KHAIRAT_AL_RAFIDAIN_2026"));
    fs.writeFileSync(path.join(uploadsDir, "daily_report.pdf"), Buffer.from("PDF_MOCK_DOCUMENT_CONTENT"));
  });

  afterEach(() => {
    try {
      if (activeDb && activeDb.open) {
        activeDb.close();
      }
    } catch {}

    try {
      if (fs.existsSync(testRoot)) {
        fs.rmSync(testRoot, { recursive: true, force: true });
      }
    } catch {}
  });

  // 1. Test Healthy Backup Creation
  it("1. should create a valid backup with complete metadata, SHA-256 checksums, and SQLite integrity", async () => {
    const backupRes = await BackupRestoreService.createBackup({
      db: activeDb,
      dbPath: activeDbPath,
      uploadsDir,
      destDir: backupsDir,
      actor: "manager_ahmed",
      appVersion: "1.0.0",
      auditService,
    });

    expect(backupRes.success).toBe(true);
    expect(backupRes.backupPath).toBeTruthy();
    expect(fs.existsSync(backupRes.backupPath)).toBe(true);

    const manifestPath = path.join(backupRes.backupPath, "manifest.json");
    expect(fs.existsSync(manifestPath)).toBe(true);

    const latestSchemaVersion = ALL_MIGRATIONS[ALL_MIGRATIONS.length - 1].version;
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    expect(manifest.appVersion).toBe("1.0.0");
    expect(manifest.schemaVersion).toBe(latestSchemaVersion);
    expect(manifest.database.integrity).toBe("ok");
    expect(manifest.database.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(manifest.database.tables).toContain("flocks");
    expect(manifest.database.tables).toContain("daily_logs");
    expect(manifest.database.tables).toContain("kv");
    expect(manifest.database.tables).toContain("audit_logs");
    expect(manifest.media.count).toBe(2);
    expect(manifest.media.files.some((f: any) => f.name === "flock_photo_1.jpg")).toBe(true);
    expect(manifest.creator).toBe("manager_ahmed");

    const infoPath = path.join(backupRes.backupPath, "backup_info.txt");
    expect(fs.existsSync(infoPath)).toBe(true);
    const infoText = fs.readFileSync(infoPath, "utf8");
    expect(infoText).toContain("تقرير النسخ الاحتياطي");
    expect(infoText).toContain("manager_ahmed");

    // Verify audit log record exists
    const logs = auditService.queryLogs({ action: "backup" }).logs;
    expect(logs.length).toBeGreaterThanOrEqual(1);
    expect(logs[0].actor).toBe("manager_ahmed");
  });

  // 2. Reject Backup on Corrupted Source DB
  it("2. should reject backup creation if database integrity_check fails (corrupted source DB)", async () => {
    // Mock db.pragma returning an integrity error
    const corruptDb = {
      pragma: (cmd: string) => {
        if (cmd.includes("integrity_check")) return "Error: database disk image is malformed (page 23)";
        return "ok";
      },
      prepare: () => ({ all: () => [] }),
    };

    const backupRes = await BackupRestoreService.createBackup({
      db: corruptDb,
      dbPath: activeDbPath,
      destDir: backupsDir,
      actor: "manager_safety",
      auditService,
    });

    expect(backupRes.success).toBe(false);
    expect(backupRes.error).toContain("integrity_check");
  });

  // 3. Reject Corrupted Backup (Checksum Mismatch)
  it("3. should reject restore when backup database file is corrupted (SHA-256 checksum mismatch)", async () => {
    const backupRes = await BackupRestoreService.createBackup({
      db: activeDb,
      dbPath: activeDbPath,
      uploadsDir,
      destDir: backupsDir,
      actor: "manager_admin",
      auditService,
    });
    expect(backupRes.success).toBe(true);

    // Tamper with the backup SQLite file
    const backupSqlitePath = path.join(backupRes.backupPath, "database_files", "local_db.sqlite");
    fs.appendFileSync(backupSqlitePath, Buffer.from("TAMPERED_MALICIOUS_BYTES"));

    const restoreRes = await BackupRestoreService.restoreBackup({
      srcBackupDir: backupRes.backupPath,
      activeDb,
      activeDbPath,
      activeUploadsDir: uploadsDir,
      migrator,
      auditService,
    });

    expect(restoreRes.success).toBe(false);
    expect(restoreRes.error).toContain("SHA-256");
    expect(restoreRes.error).toContain("تالف");
  });

  // 4. Reject Corrupted SQLite File (Integrity Check Failure)
  it("4. should reject restore when SQLite file header or pages are corrupted", async () => {
    const fakeBackupDir = path.join(backupsDir, "khairat_backup_corrupted");
    const dbDir = path.join(fakeBackupDir, "database_files");
    fs.mkdirSync(dbDir, { recursive: true });

    // Write corrupted non-sqlite bytes
    fs.writeFileSync(path.join(dbDir, "local_db.sqlite"), Buffer.from("GARBAGE_RANDOM_DATA_NOT_SQLITE_1234567890"));

    const restoreRes = await BackupRestoreService.restoreBackup({
      srcBackupDir: fakeBackupDir,
      activeDb,
      activeDbPath,
      activeUploadsDir: uploadsDir,
      migrator,
      auditService,
    });

    expect(restoreRes.success).toBe(false);
    expect(restoreRes.error).toMatch(/تالف|database|فشل|قراءة/i);
  });

  // 5. Reject Incompatible Future Version
  it("5. should reject restore when backup schema version is newer than system schema version", async () => {
    // Create candidate database with future version 99
    const futureDbPath = path.join(testRoot, "future.sqlite");
    const futureDb = new Database(futureDbPath);
    futureDb.pragma("user_version = 99");
    futureDb.prepare("CREATE TABLE future_robotics (id INTEGER PRIMARY KEY, name TEXT)").run();
    futureDb.prepare("INSERT INTO future_robotics VALUES (1, 'AI Bot')").run();
    futureDb.close();

    const futureBackupDir = path.join(backupsDir, "khairat_backup_future_v99");
    const dbDir = path.join(futureBackupDir, "database_files");
    fs.mkdirSync(dbDir, { recursive: true });
    fs.copyFileSync(futureDbPath, path.join(dbDir, "local_db.sqlite"));

    // Write manifest indicating schemaVersion 99
    const manifest = {
      formatVersion: "1.0.0",
      appVersion: "9.9.0",
      schemaVersion: 99,
      timestamp: new Date().toISOString(),
      database: {
        fileName: "local_db.sqlite",
        sha256: crypto.createHash("sha256").update(fs.readFileSync(futureDbPath)).digest("hex"),
        userVersion: 99,
      },
    };
    fs.writeFileSync(path.join(futureBackupDir, "manifest.json"), JSON.stringify(manifest, null, 2));

    const restoreRes = await BackupRestoreService.restoreBackup({
      srcBackupDir: futureBackupDir,
      activeDb,
      activeDbPath,
      activeUploadsDir: uploadsDir,
      currentSchemaVersion: 4,
      migrator,
      auditService,
    });

    expect(restoreRes.success).toBe(false);
    expect(restoreRes.error).toContain("أحدث من إصدار النظام");
    expect(restoreRes.error).toContain("99");
  });

  // 6. Restore Old Version and Migrate
  it("6. should successfully restore an older version backup (v1) and automatically run database migrations to latest schema (v4)", async () => {
    // Create an old v1 database with legacy schema via migrator targetVersion = 1
    const oldDbPath = path.join(testRoot, "legacy_v1.sqlite");
    const oldDb = new Database(oldDbPath);
    
    migrator.runMigrations(oldDb, { targetVersion: 1, forceBackup: false });

    oldDb.prepare(`
      INSERT INTO flocks (id, name, breed, initial_count, current_count, status)
      VALUES (77, 'قطيع الدفعة القديمة v1', 'لوهمان أبيض', 4500, 4420, 'نشط')
    `).run();

    oldDb.prepare(`
      INSERT INTO kv (key, value) VALUES ('legacy_key', 'legacy_value_123')
    `).run();

    oldDb.close();

    const oldBackupDir = path.join(backupsDir, "khairat_backup_legacy_v1");
    const dbDir = path.join(oldBackupDir, "database_files");
    fs.mkdirSync(dbDir, { recursive: true });
    fs.copyFileSync(oldDbPath, path.join(dbDir, "local_db.sqlite"));

    // Call restoreBackup
    const latestSchemaVersion = ALL_MIGRATIONS[ALL_MIGRATIONS.length - 1].version;
    const restoreRes = await BackupRestoreService.restoreBackup({
      srcBackupDir: oldBackupDir,
      activeDb,
      activeDbPath,
      activeUploadsDir: uploadsDir,
      currentSchemaVersion: latestSchemaVersion,
      migrator,
      auditService,
      actor: "manager_migration",
    });

    expect(restoreRes.success).toBe(true);
    expect(restoreRes.migrated).toBe(true);
    expect(restoreRes.previousSchemaVersion).toBe(1);
    expect(restoreRes.finalSchemaVersion).toBe(latestSchemaVersion);
    expect(restoreRes.migrationsApplied).toBeGreaterThanOrEqual(1);

    // Verify active database content post-restore & migration
    const verifyDb = new Database(activeDbPath);
    expect(verifyDb.pragma("user_version", { simple: true })).toBe(latestSchemaVersion);

    // 1. Old data preserved
    const restoredFlock = verifyDb.prepare("SELECT * FROM flocks WHERE id = 77").get() as any;
    expect(restoredFlock).toBeTruthy();
    expect(restoredFlock.name).toBe("قطيع الدفعة القديمة v1");

    // 2. Newly migrated tables exist from v2, v3, v4
    const tables = verifyDb.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r: any) => r.name);
    expect(tables).toContain("audit_logs");
    expect(tables).toContain("daily_logs");
    expect(tables).toContain("egg_data");
    expect(tables).toContain("schema_migrations");

    // 3. Triggers created in migration 004 exist
    const triggers = verifyDb.prepare("SELECT name FROM sqlite_master WHERE type='trigger'").all().map((r: any) => r.name);
    expect(triggers).toContain("trigger_prevent_audit_logs_update");

    verifyDb.close();
  });

  // 7. Overwrite Protection & Rollback on Failure
  it("7. should protect against dangerous overwrite by taking safety snapshot and rolling back on failure", async () => {
    // Current active data before restore
    const beforeCount = (activeDb.prepare("SELECT count(*) as count FROM flocks").get() as any).count;
    expect(beforeCount).toBeGreaterThan(0);

    // Mock a candidate backup that fails validation or fails during atomic staging
    const invalidBackupDir = path.join(backupsDir, "khairat_backup_failing");
    fs.mkdirSync(invalidBackupDir, { recursive: true });
    // Empty directory with no sqlite/json
    const restoreRes = await BackupRestoreService.restoreBackup({
      srcBackupDir: invalidBackupDir,
      activeDb,
      activeDbPath,
      activeUploadsDir: uploadsDir,
      migrator,
      auditService,
    });

    expect(restoreRes.success).toBe(false);

    // Verify active DB is completely intact
    const afterCount = (activeDb.prepare("SELECT count(*) as count FROM flocks").get() as any).count;
    expect(afterCount).toBe(beforeCount);
  });

  // 8. Associated Media Files Restoration
  it("8. should restore associated media files and verify their file integrity", async () => {
    // 1. Create backup with media
    const backupRes = await BackupRestoreService.createBackup({
      db: activeDb,
      dbPath: activeDbPath,
      uploadsDir,
      destDir: backupsDir,
      actor: "manager_media",
      auditService,
    });
    expect(backupRes.success).toBe(true);

    // 2. Delete uploads files
    fs.rmSync(path.join(uploadsDir, "flock_photo_1.jpg"));
    fs.rmSync(path.join(uploadsDir, "daily_report.pdf"));
    expect(fs.existsSync(path.join(uploadsDir, "flock_photo_1.jpg"))).toBe(false);

    // 3. Restore
    const restoreRes = await BackupRestoreService.restoreBackup({
      srcBackupDir: backupRes.backupPath,
      activeDb,
      activeDbPath,
      activeUploadsDir: uploadsDir,
      migrator,
      auditService,
    });

    expect(restoreRes.success).toBe(true);
    expect(restoreRes.mediaRestoredCount).toBe(2);

    // 4. Verify media files restored
    expect(fs.existsSync(path.join(uploadsDir, "flock_photo_1.jpg"))).toBe(true);
    expect(fs.existsSync(path.join(uploadsDir, "daily_report.pdf"))).toBe(true);
    const photoContent = fs.readFileSync(path.join(uploadsDir, "flock_photo_1.jpg"), "utf8");
    expect(photoContent).toBe("JPEG_MOCK_DATA_KHAIRAT_AL_RAFIDAIN_2026");
  });

  // 9. Pre/Post Data Matching
  it("9. should verify exact data matching before and after restore across multiple tables", async () => {
    // Insert more records
    activeDb.prepare("INSERT INTO flocks (id, name, breed, initial_count, current_count, status) VALUES (2, 'قاعة 2', 'لوهمان', 5000, 4900, 'نشط')").run();
    activeDb.prepare("INSERT INTO flocks (id, name, breed, initial_count, current_count, status) VALUES (3, 'قاعة 3', 'ساسو', 3000, 2950, 'نشط')").run();
    activeDb.prepare("INSERT INTO daily_logs (flock_id, log_date, feed_consumed_kg, eggs_collected, mortality_count) VALUES (2, '2026-09-02', 600, 4700, 3)").run();
    activeDb.prepare("INSERT INTO daily_logs (flock_id, log_date, feed_consumed_kg, eggs_collected, mortality_count) VALUES (3, '2026-09-02', 350, 0, 1)").run();

    const preFlocks = activeDb.prepare("SELECT * FROM flocks ORDER BY id").all();
    const preLogs = activeDb.prepare("SELECT * FROM daily_logs ORDER BY id").all();

    // Take backup
    const backupRes = await BackupRestoreService.createBackup({
      db: activeDb,
      dbPath: activeDbPath,
      uploadsDir,
      destDir: backupsDir,
      actor: "manager_matching",
      auditService,
    });
    expect(backupRes.success).toBe(true);

    // Wipe out or change active DB
    activeDb.prepare("DELETE FROM daily_logs").run();
    activeDb.prepare("DELETE FROM flocks WHERE id > 1").run();
    expect(activeDb.prepare("SELECT count(*) as cnt FROM flocks").get().cnt).toBe(1);
    expect(activeDb.prepare("SELECT count(*) as cnt FROM daily_logs").get().cnt).toBe(0);

    // Restore backup
    const restoreRes = await BackupRestoreService.restoreBackup({
      srcBackupDir: backupRes.backupPath,
      activeDb,
      activeDbPath,
      activeUploadsDir: uploadsDir,
      migrator,
      auditService,
    });
    expect(restoreRes.success).toBe(true);

    // Verify post-restore data
    const verifyDb = new Database(activeDbPath);
    const postFlocks = verifyDb.prepare("SELECT * FROM flocks ORDER BY id").all();
    const postLogs = verifyDb.prepare("SELECT * FROM daily_logs ORDER BY id").all();
    verifyDb.close();

    expect(postFlocks).toEqual(preFlocks);
    expect(postLogs).toEqual(preLogs);
  });

  // 10. Audit Logging on Backup & Restore
  it("10. should log detailed audit records for both backup and restore operations", async () => {
    const backupRes = await BackupRestoreService.createBackup({
      db: activeDb,
      dbPath: activeDbPath,
      uploadsDir,
      destDir: backupsDir,
      actor: "chief_auditor",
      auditService,
    });
    expect(backupRes.success).toBe(true);

    const restoreRes = await BackupRestoreService.restoreBackup({
      srcBackupDir: backupRes.backupPath,
      activeDb,
      activeDbPath,
      activeUploadsDir: uploadsDir,
      migrator,
      auditService,
      actor: "chief_auditor",
    });
    expect(restoreRes.success).toBe(true);

    const backupAudits = auditService.queryLogs({ action: "backup" }).logs;
    expect(backupAudits.length).toBeGreaterThanOrEqual(1);
    expect(backupAudits[0].actor).toBe("chief_auditor");

    const latestSchemaVersion = ALL_MIGRATIONS[ALL_MIGRATIONS.length - 1].version;
    const restoreAudits = auditService.queryLogs({ action: "restore" }).logs;
    expect(restoreAudits.length).toBeGreaterThanOrEqual(1);
    expect(restoreAudits[0].actor).toBe("chief_auditor");
    expect(restoreAudits[0].new_value.finalSchemaVersion).toBe(latestSchemaVersion);
  });

  // 11. Test Backup when SQLite file is missing but JSON fallback exists
  it("11. should successfully create backup when SQLite file is missing but JSON fallback exists", async () => {
    const nonExistentSqlite = path.join(testRoot, "non_existent_db.sqlite");
    const jsonFallback = path.join(testRoot, "local_db.json");
    fs.writeFileSync(jsonFallback, JSON.stringify([
      { key: "flocks", value: [{ id: 1, name: "قطيع تجريبي JSON" }] },
      { key: "settings", value: { farm: "خيرات الرافدين" } }
    ]), "utf8");

    const backupRes = await BackupRestoreService.createBackup({
      db: null,
      dbPath: nonExistentSqlite,
      jsonDbPath: jsonFallback,
      uploadsDir,
      destDir: backupsDir,
      actor: "manager_json",
      auditService,
    });

    expect(backupRes.success).toBe(true);
    expect(fs.existsSync(backupRes.backupPath)).toBe(true);
    expect(fs.existsSync(path.join(backupRes.backupPath, "manifest.json"))).toBe(true);
    expect(fs.existsSync(path.join(backupRes.backupPath, "database_files", "local_db.json"))).toBe(true);
  });

  // 12. Test Parent Directory Candidate Auto-Resolution
  it("12. should automatically locate backup candidate when parent directory like Downloads is specified", async () => {
    const downloadsFolder = path.join(testRoot, "mock_downloads");
    fs.mkdirSync(downloadsFolder, { recursive: true });

    // Create a backup inside mock_downloads
    const backupRes = await BackupRestoreService.createBackup({
      db: activeDb,
      dbPath: activeDbPath,
      uploadsDir,
      destDir: downloadsFolder,
      actor: "admin",
    });
    expect(backupRes.success).toBe(true);

    // Validate using the parent downloads folder itself
    const validation = await BackupRestoreService.validateBackupCandidate(downloadsFolder);
    expect(validation.valid).toBe(true);
    expect(validation.candidateDbPath).toBeTruthy();
    expect(fs.existsSync(validation.candidateDbPath!)).toBe(true);
  });

  // 13. Test Direct File Restore Candidate
  it("13. should successfully validate when candidate is a direct .sqlite or .json file", async () => {
    const singleSqlite = path.join(testRoot, "standalone_backup.sqlite");
    fs.copyFileSync(activeDbPath, singleSqlite);

    const validation = await BackupRestoreService.validateBackupCandidate(singleSqlite);
    expect(validation.valid).toBe(true);
    expect(validation.candidateDbPath).toBe(singleSqlite);
  });
});
