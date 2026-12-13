// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import os from "os";
import crypto from "crypto";
import { DatabaseMigrator } from "../../server/db/migrator";
import { ALL_MIGRATIONS } from "../../server/db/migrations";
import { Migration } from "../../server/db/types";
import { AuditService } from "../../server/services/AuditService";
import { BackupRestoreService } from "../../server/services/BackupRestoreService";
import { TransactionManager } from "../../lib/transactionManager";
import { checkDuplicateSubmission } from "../../lib/duplicateDetection";

describe("QWEN-04: Enterprise Database & Data Integrity Master Suite", () => {
  let tempDir: string;
  let dbPath: string;
  let db: any;
  let migrator: DatabaseMigrator;
  let auditService: AuditService;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "khairat_phase04_"));
    dbPath = path.join(tempDir, "master_integrity.sqlite");
    db = new Database(dbPath);

    // Apply enterprise pragmas identically to production server
    db.pragma("journal_mode = WAL");
    db.pragma("synchronous = NORMAL");
    db.pragma("busy_timeout = 10000");
    db.pragma("foreign_keys = ON");

    migrator = new DatabaseMigrator(ALL_MIGRATIONS);
    await migrator.runMigrations(db, { dbPath, forceBackup: false });

    auditService = new AuditService(db);
  });

  afterEach(() => {
    try {
      if (db && db.open) {
        db.pragma("wal_checkpoint(TRUNCATE)");
        db.close();
      }
    } catch {}
    try {
      if (fs.existsSync(tempDir)) {
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    } catch {}
  });

  // ==========================================
  // 04-A: Migration Ordering, Idempotency & Rollback
  // ==========================================
  describe("Subphase 04-A: Migration Ordering, Idempotency & Rollback", () => {
    it("04-A.1: Applied all migrations sequentially and recorded schema_migrations metadata", () => {
      const records = migrator.getAppliedMigrations(db);
      expect(records.length).toBe(ALL_MIGRATIONS.length);

      for (let i = 0; i < records.length; i++) {
        expect(records[i].version).toBe(i + 1);
        expect(records[i].name).toBe(ALL_MIGRATIONS[i].name);
        expect(records[i].applied_at).toBeTruthy();
        expect(records[i].execution_time_ms).toBeGreaterThanOrEqual(0);
        expect(records[i].batch).toBe(1);
      }

      const currentVer = migrator.getCurrentVersion(db);
      expect(currentVer).toBe(ALL_MIGRATIONS.length);
    });

    it("04-A.2: Idempotency: Re-running migrations is a safe no-op", async () => {
      const pending = migrator.getPendingMigrations(db);
      expect(pending.length).toBe(0);

      const rerunResult = await migrator.runMigrations(db, { dbPath });
      expect(rerunResult.success).toBe(true);
      expect(rerunResult.appliedCount).toBe(0);
      expect(rerunResult.pendingCount).toBe(0);
      expect(rerunResult.currentVersion).toBe(ALL_MIGRATIONS.length);
    });

    it("04-A.3: Atomic Rollback: Intermediate migration failure halts and rolls back cleanly", async () => {
      const rollbackDir = fs.mkdtempSync(path.join(os.tmpdir(), "khairat_rb_"));
      const rollbackDbPath = path.join(rollbackDir, "rollback_test.sqlite");
      const testDb = new Database(rollbackDbPath);

      const customMigrations: Migration[] = [
        {
          version: 1,
          name: "step_one_success",
          up: (d: any) => {
            d.exec("CREATE TABLE test_one (id INTEGER PRIMARY KEY, title TEXT);");
          },
        },
        {
          version: 2,
          name: "step_two_fail",
          up: (d: any) => {
            d.exec("CREATE TABLE test_two (id INTEGER PRIMARY KEY);");
            throw new Error("Simulated critical failure during step 2");
          },
        },
      ];

      const customMigrator = new DatabaseMigrator(customMigrations);
      const res = await customMigrator.runMigrations(testDb);

      expect(res.success).toBe(false);
      expect(res.error).toContain("Simulated critical failure during step 2");

      // Verify that version 1 remains applied, but version 2 was rolled back
      const applied = customMigrator.getAppliedMigrations(testDb);
      expect(applied.length).toBe(1);
      expect(applied[0].version).toBe(1);

      // Verify test_two table was NOT created due to atomic transaction rollback
      const tables = testDb.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r: any) => r.name);
      expect(tables).toContain("test_one");
      expect(tables).not.toContain("test_two");

      testDb.close();
      fs.rmSync(rollbackDir, { recursive: true, force: true });
    });
  });

  // ==========================================
  // 04-B: Constraints, Foreign Keys & Indexes
  // ==========================================
  describe("Subphase 04-B: Constraints, Foreign Keys & Indexes", () => {
    it("04-B.1: Prevents negative values via domain constraints (feed, eggs, mortality)", () => {
      // Seed flock
      db.prepare("INSERT INTO flocks (id, name, breed, initial_count, current_count, status) VALUES (10, 'قطيع A', 'بني', 5000, 5000, 'نشط')").run();

      // Negative feed should be rejected by trigger
      expect(() => {
        db.prepare("INSERT INTO daily_logs (flock_id, log_date, feed_consumed_kg, eggs_collected, mortality_count) VALUES (10, '2026-09-01', -50, 4000, 0)").run();
      }).toThrow(/DATA_INTEGRITY_VIOLATION/);

      // Negative eggs collected should be rejected by trigger
      expect(() => {
        db.prepare("INSERT INTO daily_logs (flock_id, log_date, feed_consumed_kg, eggs_collected, mortality_count) VALUES (10, '2026-09-01', 500, -10, 0)").run();
      }).toThrow(/DATA_INTEGRITY_VIOLATION/);

      // Negative mortality should be rejected by trigger
      expect(() => {
        db.prepare("INSERT INTO daily_logs (flock_id, log_date, feed_consumed_kg, eggs_collected, mortality_count) VALUES (10, '2026-09-01', 500, 4000, -2)").run();
      }).toThrow(/DATA_INTEGRITY_VIOLATION/);

      // Negative bird counts in flock should be rejected
      expect(() => {
        db.prepare("INSERT INTO flocks (id, name, breed, initial_count, current_count, status) VALUES (11, 'قطيع سالبي', 'بني', -100, 5000, 'نشط')").run();
      }).toThrow(/DATA_INTEGRITY_VIOLATION/);
    });

    it("04-B.2: Foreign Key integrity: Blocks orphan daily_logs and cascades on flock deletion", () => {
      // Inserting daily log for non-existent flock (999) must fail
      expect(() => {
        db.prepare("INSERT INTO daily_logs (flock_id, log_date, feed_consumed_kg, eggs_collected, mortality_count) VALUES (999, '2026-09-01', 100, 100, 0)").run();
      }).toThrow(/FOREIGN_KEY_VIOLATION/);

      // Create valid flock and child daily log
      db.prepare("INSERT INTO flocks (id, name, breed, initial_count, current_count, status) VALUES (20, 'قطيع تجريبي', 'أبيض', 3000, 3000, 'نشط')").run();
      db.prepare("INSERT INTO daily_logs (flock_id, log_date, feed_consumed_kg, eggs_collected, mortality_count) VALUES (20, '2026-09-01', 250, 2800, 1)").run();

      const logBefore = db.prepare("SELECT * FROM daily_logs WHERE flock_id = 20").get();
      expect(logBefore).toBeDefined();

      // Deleting the flock must trigger cascade delete
      db.prepare("DELETE FROM flocks WHERE id = 20").run();

      const logAfter = db.prepare("SELECT * FROM daily_logs WHERE flock_id = 20").get();
      expect(logAfter).toBeUndefined();

      // Foreign key check pragma must find zero violations
      const violations = db.pragma("foreign_key_check");
      expect(Array.isArray(violations) ? violations.length : 0).toBe(0);
    });

    it("04-B.3: Composite & Foreign Key Indexes exist and are active", () => {
      const indexes = db.prepare("SELECT name FROM sqlite_master WHERE type='index'").all().map((r: any) => r.name);
      expect(indexes).toContain("idx_daily_logs_fk_flock");
      expect(indexes).toContain("idx_worker_submissions_fk_flock");
      expect(indexes).toContain("idx_worker_submissions_status_date");
      expect(indexes).toContain("idx_audit_timestamp_desc");
      expect(indexes).toContain("idx_audit_composite_filter");
    });
  });

  // ==========================================
  // 04-C: Transactions, Atomicity & Concurrency
  // ==========================================
  describe("Subphase 04-C: Transactions, Atomicity & Concurrency", () => {
    it("04-C.1: Native db.transaction ensures all-or-nothing execution", () => {
      db.prepare("INSERT INTO flocks (id, name, breed, initial_count, current_count, status) VALUES (30, 'قطيع C', 'بني', 4000, 4000, 'نشط')").run();

      const tx = db.transaction((shouldFail: boolean) => {
        db.prepare("INSERT INTO daily_logs (flock_id, log_date, feed_consumed_kg, eggs_collected, mortality_count) VALUES (30, '2026-09-02', 300, 3500, 2)").run();
        db.prepare("UPDATE flocks SET current_count = current_count - 2 WHERE id = 30").run();
        if (shouldFail) {
          throw new Error("Simulated interruption midway through transaction");
        }
      });

      // Failure case: state remains pristine
      expect(() => tx(true)).toThrow("Simulated interruption");
      const flockUnchanged = db.prepare("SELECT current_count FROM flocks WHERE id = 30").get();
      expect(flockUnchanged.current_count).toBe(4000);
      const logUnsaved = db.prepare("SELECT * FROM daily_logs WHERE flock_id = 30").get();
      expect(logUnsaved).toBeUndefined();

      // Success case: state commits cleanly
      tx(false);
      const flockUpdated = db.prepare("SELECT current_count FROM flocks WHERE id = 30").get();
      expect(flockUpdated.current_count).toBe(3998);
      const logSaved = db.prepare("SELECT * FROM daily_logs WHERE flock_id = 30").get();
      expect(logSaved).toBeDefined();
    });

    it("04-C.2: TransactionManager executes multi-step sagas with compensating rollbacks", async () => {
      let sideEffect = 500;
      const step1 = {
        id: "adjust_stock",
        execute: async () => {
          sideEffect -= 100;
          return { adjusted: sideEffect };
        },
        rollback: async () => {
          sideEffect += 100;
        },
      };

      const step2Failing = {
        id: "external_gateway_sync",
        execute: async () => {
          throw new Error("Simulated remote network failure");
        },
        rollback: async () => {},
      };

      const res = await TransactionManager.executeTransaction([step1, step2Failing]);
      expect(res.success).toBe(false);
      expect(res.error).toContain("external_gateway_sync");
      // Side effect was rolled back cleanly to 500
      expect(sideEffect).toBe(500);
    });

    it("04-C.3: Duplicate submission detection enforces idempotency on worker inputs", () => {
      const payload = {
        workerName: "مهندس الإنتاج",
        formType: "daily_flock_check",
        flockId: "FLOCK-99",
        date: "2026-09-25",
        valueString: "feed:200,eggs:1800",
      };

      const first = checkDuplicateSubmission(payload);
      expect(first.isDuplicate).toBe(false);

      const immediateDuplicate = checkDuplicateSubmission(payload);
      expect(immediateDuplicate.isDuplicate).toBe(true);
      expect(immediateDuplicate.errorMessage).toContain("تم إرسال هذا التقرير بالفعل");
    });
  });

  // ==========================================
  // 04-D: WAL, Busy Timeout & Checkpoint
  // ==========================================
  describe("Subphase 04-D: WAL, Busy Timeout & Checkpoint", () => {
    it("04-D.1: Verifies WAL journal mode and busy_timeout settings", () => {
      const journalMode = db.pragma("journal_mode", { simple: true });
      expect(String(journalMode).toLowerCase()).toBe("wal");

      const busyTimeout = db.pragma("busy_timeout", { simple: true });
      expect(busyTimeout).toBe(10000);

      const synchronous = db.pragma("synchronous", { simple: true });
      // synchronous 1 = NORMAL
      expect(synchronous === 1 || String(synchronous).toUpperCase() === "NORMAL").toBe(true);
    });

    it("04-D.2: wal_checkpoint(TRUNCATE) executes and verifies database integrity", () => {
      // Insert test records
      db.prepare("INSERT INTO kv (key, value) VALUES ('wal_test_key', 'wal_test_val')").run();

      // Checkpoint WAL
      const cpResult = db.pragma("wal_checkpoint(TRUNCATE)");
      expect(cpResult).toBeDefined();

      // PRAGMA integrity_check must be 'ok'
      const integrity = db.pragma("integrity_check", { simple: true });
      expect(String(integrity).toLowerCase()).toBe("ok");
    });
  });

  // ==========================================
  // 04-E: Backup & Restore Hardening
  // ==========================================
  describe("Subphase 04-E: Backup & Restore Hardening", () => {
    it("04-E.1: Generates verified backup archive with SHA-256 and restores safely", async () => {
      const backupsDir = path.join(tempDir, "backups");
      const uploadsDir = path.join(tempDir, "uploads");
      fs.mkdirSync(backupsDir, { recursive: true });
      fs.mkdirSync(uploadsDir, { recursive: true });

      // Create dummy upload
      fs.writeFileSync(path.join(uploadsDir, "photo1.jpg"), Buffer.from("JPG_CONTENT_12345"));

      const backupRes = await BackupRestoreService.createBackup({
        db,
        dbPath,
        uploadsDir,
        destDir: backupsDir,
        actor: "admin_test",
        appVersion: "1.0.0",
        auditService,
      });

      expect(backupRes.success).toBe(true);
      expect(fs.existsSync(backupRes.backupPath)).toBe(true);

      const manifestPath = path.join(backupRes.backupPath, "manifest.json");
      const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      expect(manifest.database.integrity).toBe("ok");
      expect(manifest.database.sha256).toMatch(/^[a-f0-9]{64}$/);

      // Restore to a fresh database location
      const restoreDir = fs.mkdtempSync(path.join(os.tmpdir(), "khairat_res_"));
      const restoreDbPath = path.join(restoreDir, "restored.sqlite");
      const restoreUploadsDir = path.join(restoreDir, "uploads");
      fs.mkdirSync(restoreUploadsDir, { recursive: true });

      const restoreDb = new Database(restoreDbPath);
      const restoreRes = await BackupRestoreService.restoreBackup({
        srcBackupDir: backupRes.backupPath,
        activeDb: restoreDb,
        activeDbPath: restoreDbPath,
        activeUploadsDir: restoreUploadsDir,
        migrator,
        auditService,
      });

      expect(restoreRes.success).toBe(true);
      expect(fs.existsSync(path.join(restoreUploadsDir, "photo1.jpg"))).toBe(true);

      restoreDb.close();
      fs.rmSync(restoreDir, { recursive: true, force: true });
    });
  });

  // ==========================================
  // 04-F: Audit Consistency & Immutability
  // ==========================================
  describe("Subphase 04-F: Audit Consistency & Immutability", () => {
    it("04-F.1: Audit records are append-only and strictly immutable (UPDATE and DELETE blocked)", () => {
      const logRes = auditService.log({
        actor: "supervisor_omar",
        action: "flock_action",
        entity_type: "flocks",
        entity_id: "FL-100",
        new_value: { note: "Routine health check" },
      });

      expect(logRes.success).toBe(true);
      const logId = logRes.id;

      // Attempting to UPDATE the audit log row must fail by SQL trigger
      expect(() => {
        db.prepare("UPDATE audit_logs SET actor = 'malicious_actor' WHERE id = ?").run(logId);
      }).toThrow(/SECURITY_VIOLATION: Audit logs are immutable/);

      // Attempting to DELETE the audit log row must fail by SQL trigger
      expect(() => {
        db.prepare("DELETE FROM audit_logs WHERE id = ?").run(logId);
      }).toThrow(/SECURITY_VIOLATION: Audit logs are strictly append-only/);

      // Verify the record remains untampered
      const row = db.prepare("SELECT actor FROM audit_logs WHERE id = ?").get(logId);
      expect(row.actor).toBe("supervisor_omar");
    });

    it("04-F.2: Redacts passwords, PINs, and API tokens from audit logs automatically", () => {
      const logRes = auditService.log({
        actor: "admin",
        action: "settings_change",
        entity_type: "settings",
        new_value: {
          telegram_token: "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11",
          user_pin: "9876",
          master_password: "SuperSecretPassword123!",
          safe_setting: "Al-Rafidain Farm",
        },
      });

      expect(logRes.success).toBe(true);
      const row = db.prepare("SELECT new_value FROM audit_logs WHERE id = ?").get(logRes.id);
      const parsed = JSON.parse(row.new_value);

      expect(parsed.telegram_token).toBe("[REDACTED]");
      expect(parsed.user_pin).toBe("[REDACTED]");
      expect(parsed.master_password).toBe("[REDACTED]");
      expect(parsed.safe_setting).toBe("Al-Rafidain Farm");
    });
  });

  // ==========================================
  // 04-G: Native better-sqlite3 Driver & Fallback Behavior
  // ==========================================
  describe("Subphase 04-G: Native better-sqlite3 Driver & Fallback Behavior", () => {
    it("04-G.1: Confirms active engine is native better-sqlite3 with full relational capabilities", () => {
      expect(typeof db.pragma).toBe("function");
      expect(typeof db.transaction).toBe("function");
      expect(typeof db.prepare).toBe("function");

      // Verify advanced SQL: window functions and CTEs work seamlessly on native engine
      const cteResult = db.prepare(`
        WITH RECURSIVE cnt(x) AS (
          SELECT 1
          UNION ALL
          SELECT x + 1 FROM cnt WHERE x < 5
        )
        SELECT SUM(x) as total FROM cnt;
      `).get();

      expect(cteResult.total).toBe(15);
    });

    it("04-G.2: Fallback engine emits explicit warning messages and indicates degradation", () => {
      const warnLogs: string[] = [];
      const originalWarn = console.warn;
      console.warn = (...args: any[]) => {
        warnLogs.push(args.join(" "));
      };

      try {
        // Construct mock fallback database
        const mockFallbackDb = {
          isFallback: true,
          exec: (sql: string) => {
            console.warn(`⚠️ [DB Fallback Warning]: SQL statement executed in fallback engine: ${sql}`);
          },
          prepare: (sql: string) => {
            console.warn(`⚠️ [DB Fallback Functional Degradation]: SQL query "${sql}" cannot be evaluated in JSON fallback mode.`);
            return {
              get: () => undefined,
              all: () => [],
              run: () => ({ changes: 0 }),
            };
          },
        };

        // Test migrator notification
        const customLoggerLogs: string[] = [];
        const fallbackMigrator = new DatabaseMigrator(ALL_MIGRATIONS, (msg: string) => {
          customLoggerLogs.push(msg);
        });

        fallbackMigrator.runMigrations(mockFallbackDb);

        // Verify explicit degradation notice
        expect(customLoggerLogs.some((l) => l.includes("JSON fallback engine") && l.includes("cannot be enforced"))).toBe(true);

        // Test non-KV SQL call emits warning
        mockFallbackDb.prepare("SELECT * FROM complex_table JOIN another_table");
        expect(warnLogs.some((w) => w.includes("DB Fallback Functional Degradation"))).toBe(true);
      } finally {
        console.warn = originalWarn;
      }
    });
  });

  // ==========================================
  // 04-H: Corruption Detection & Recovery Tests
  // ==========================================
  describe("Subphase 04-H: Corruption Detection & Recovery Tests", () => {
    it("04-H.1: Detects binary SQLite file corruption via PRAGMA integrity_check", () => {
      const corruptDir = fs.mkdtempSync(path.join(os.tmpdir(), "khairat_corrupt_"));
      const corruptDbPath = path.join(corruptDir, "corrupted.sqlite");

      // 1. Create a valid DB with data
      const validDb = new Database(corruptDbPath);
      validDb.prepare("CREATE TABLE test_data (id INTEGER PRIMARY KEY, content TEXT)").run();
      for (let i = 0; i < 50; i++) {
        validDb.prepare("INSERT INTO test_data (content) VALUES (?)").run(`Payload data line ${i} with substantial length to occupy disk pages.`);
      }
      validDb.close();

      // 2. Corrupt the database file: replace valid SQLite header with invalid junk bytes
      const fileBuffer = fs.readFileSync(corruptDbPath);
      fileBuffer.write("CORRUPTED_HEADER_DATA_NOT_SQLITE", 0);
      fs.writeFileSync(corruptDbPath, fileBuffer);

      // 3. Reopen corrupted database and verify failure
      let integrityReportedError = false;
      let checkedDb: any = null;
      try {
        checkedDb = new Database(corruptDbPath);
        const integrityRows = checkedDb.pragma("integrity_check");
        const integrityStatus = Array.isArray(integrityRows)
          ? (integrityRows[0]?.integrity_check || Object.values(integrityRows[0])[0])
          : integrityRows;
        if (String(integrityStatus).toLowerCase() !== "ok") {
          integrityReportedError = true;
        }
        checkedDb.close();
      } catch (err: any) {
        // Driver threw error on malformed/corrupted file
        integrityReportedError = true;
      } finally {
        try { if (checkedDb) checkedDb.close(); } catch {}
        fs.rmSync(corruptDir, { recursive: true, force: true });
      }

      expect(integrityReportedError).toBe(true);
    });

    it("04-H.2: BackupRestoreService rejects corrupted backup archive with invalid checksum", async () => {
      const backupsDir = path.join(tempDir, "backups_corrupt_test");
      fs.mkdirSync(backupsDir, { recursive: true });

      const backupRes = await BackupRestoreService.createBackup({
        db,
        dbPath,
        destDir: backupsDir,
        actor: "safety_tester",
        auditService,
      });

      expect(backupRes.success).toBe(true);

      // Tamper with the sqlite file inside the backup folder
      const backupDbPath = path.join(backupRes.backupPath, "database_files", "local_db.sqlite");
      fs.appendFileSync(backupDbPath, Buffer.from("MALICIOUS_CORRUPTION_DATA"));

      const restoreRes = await BackupRestoreService.restoreBackup({
        srcBackupDir: backupRes.backupPath,
        activeDb: db,
        activeDbPath: dbPath,
        activeUploadsDir: path.join(tempDir, "uploads"),
        migrator,
        auditService,
      });

      expect(restoreRes.success).toBe(false);
      expect(restoreRes.error).toContain("SHA-256");
      expect(restoreRes.error).toContain("تالف");
    });
  });

  // ==========================================
  // 04-I: Regression Verification
  // ==========================================
  describe("Subphase 04-I: Regression Verification", () => {
    it("04-I.1: End-to-end relational data lifecycle operates without integrity regression", () => {
      // Create flock
      db.prepare("INSERT INTO flocks (id, name, breed, initial_count, current_count, status) VALUES (50, 'قطيع الختام', 'لوهمان', 10000, 10000, 'نشط')").run();

      // Insert 7 days of daily logs in transaction
      const insertWeek = db.transaction(() => {
        for (let day = 1; day <= 7; day++) {
          const dateStr = `2026-09-0${day}`;
          db.prepare("INSERT INTO daily_logs (flock_id, log_date, feed_consumed_kg, eggs_collected, mortality_count) VALUES (?, ?, ?, ?, ?)").run(50, dateStr, 1200, 9500, 3);
        }
        db.prepare("UPDATE flocks SET current_count = current_count - 21 WHERE id = 50").run();
      });

      insertWeek();

      const flock = db.prepare("SELECT current_count FROM flocks WHERE id = 50").get();
      expect(flock.current_count).toBe(9979);

      const logsCount = db.prepare("SELECT COUNT(*) as count FROM daily_logs WHERE flock_id = 50").get();
      expect(logsCount.count).toBe(7);

      // Run full integrity verification
      const integrity = db.pragma("integrity_check", { simple: true });
      expect(String(integrity).toLowerCase()).toBe("ok");

      const fkViolations = db.pragma("foreign_key_check");
      expect(Array.isArray(fkViolations) ? fkViolations.length : 0).toBe(0);
    });
  });
});
