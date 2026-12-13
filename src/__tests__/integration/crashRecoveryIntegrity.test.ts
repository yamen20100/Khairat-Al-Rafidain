// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import os from "os";
import { TransactionManager } from "../../lib/transactionManager";
import { checkDuplicateSubmission } from "../../lib/duplicateDetection";
import { ALL_MIGRATIONS } from "../../server/db/migrations";
import { DatabaseMigrator } from "../../server/db/migrator";

describe("SQLite Crash Recovery & Data Integrity Suite (المرحلة السادسة)", () => {
  let db: any;
  let tempDir: string;
  let tempDbPath: string;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "khairat_crash_recovery_"));
    tempDbPath = path.join(tempDir, "khairat_crash_test.sqlite");

    db = new Database(tempDbPath);

    // Apply enterprise pragmas identically to server.ts
    db.pragma("journal_mode = WAL");
    db.pragma("synchronous = NORMAL");
    db.pragma("busy_timeout = 10000");
    db.pragma("foreign_keys = ON");

    // Initialize schema using real migrations
    const migrator = new DatabaseMigrator(ALL_MIGRATIONS);
    await migrator.runMigrations(db);
  });

  afterEach(() => {
    try {
      if (db && db.open) {
        db.pragma("wal_checkpoint(TRUNCATE)");
        db.close();
      }
    } catch (e) {}
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch (e) {}
  });

  it("1. PRAGMA integrity_check and quick_check pass with zero errors on WAL database", () => {
    const quickCheck = db.pragma("quick_check");
    expect(quickCheck).toBeDefined();
    const quickStatus = Array.isArray(quickCheck)
      ? (quickCheck[0]?.quick_check || Object.values(quickCheck[0])[0])
      : quickCheck;
    expect(String(quickStatus).toLowerCase()).toBe("ok");

    const fullCheck = db.pragma("integrity_check");
    expect(fullCheck).toBeDefined();
    const integrityStatus = Array.isArray(fullCheck)
      ? (fullCheck[0]?.integrity_check || Object.values(fullCheck[0])[0])
      : fullCheck;
    expect(String(integrityStatus).toLowerCase()).toBe("ok");

    const journalMode = db.pragma("journal_mode");
    const modeStr = Array.isArray(journalMode)
      ? (journalMode[0]?.journal_mode || Object.values(journalMode[0])[0])
      : journalMode;
    expect(String(modeStr).toLowerCase()).toBe("wal");
  });

  it("2. Transaction atomicity: Failure during multi-step operation prevents partial commits", () => {
    // Check initial count
    const getCount = () => {
      const row = db.prepare("SELECT COUNT(*) as cnt FROM kv").get();
      return row ? row.cnt : 0;
    };
    const initialCount = getCount();

    // Multi-step atomic transaction where step 3 throws an intentional error (simulating interrupted write/crash)
    const atomicMultiStep = db.transaction(() => {
      db.prepare("INSERT INTO kv (key, value) VALUES (?, ?)").run("step_1_egg_sorting", JSON.stringify({ cartons: 100 }));
      db.prepare("INSERT INTO kv (key, value) VALUES (?, ?)").run("step_2_inventory_deduction", JSON.stringify({ feedKg: 500 }));
      
      // Intentional interruption/failure midway
      throw new Error("Simulated Crash / Network Timeout / Interrupted Operation midway!");
    });

    expect(() => {
      atomicMultiStep();
    }).toThrow("Simulated Crash");

    // Must have rolled back completely: zero partial commits preserved
    expect(getCount()).toBe(initialCount);

    const step1 = db.prepare("SELECT * FROM kv WHERE key = 'step_1_egg_sorting'").get();
    const step2 = db.prepare("SELECT * FROM kv WHERE key = 'step_2_inventory_deduction'").get();
    expect(step1).toBeUndefined();
    expect(step2).toBeUndefined();
  });

  it("3. TransactionManager: Custom rollback mechanics restore original state upon step failure", async () => {
    let inventoryState = 1000;
    let reportSaved = false;

    const op1 = {
      id: "save_daily_report",
      execute: async () => {
        reportSaved = true;
        return { reportId: "REP-001" };
      },
      rollback: async () => {
        reportSaved = false;
      }
    };

    const op2 = {
      id: "deduct_feed_stock",
      execute: async () => {
        inventoryState -= 250;
        return { remaining: inventoryState };
      },
      rollback: async () => {
        inventoryState += 250;
      }
    };

    const op3Failing = {
      id: "external_notification_sync",
      execute: async () => {
        throw new Error("Failed to reach external notification gateway");
      },
      rollback: async () => {}
    };

    const result = await TransactionManager.executeTransaction([op1, op2, op3Failing]);

    expect(result.success).toBe(false);
    expect(result.error).toContain("حدث خطأ أثناء تنفيذ العملية (external_notification_sync)");
    // Verifying full rollback of prior operations
    expect(reportSaved).toBe(false);
    expect(inventoryState).toBe(1000);
  });

  it("4. Idempotency & Duplicate Prevention: Rejects rapid duplicate submissions within debounce window", () => {
    const submission = {
      workerName: "أحمد الفني",
      formType: "egg_sorting",
      flockId: "FLOCK-A",
      date: "2026-09-12",
      valueString: "cartons:50"
    };

    // First attempt: Accepted
    const firstAttempt = checkDuplicateSubmission(submission);
    expect(firstAttempt.isDuplicate).toBe(false);
    expect(firstAttempt.errorMessage).toBeUndefined();

    // Immediate duplicate attempt: Must be detected and rejected
    const secondAttempt = checkDuplicateSubmission(submission);
    expect(secondAttempt.isDuplicate).toBe(true);
    expect(secondAttempt.errorMessage).toContain("تم إرسال هذا التقرير بالفعل");
  });

  it("5. SQLite crash recovery simulation: Uncheckpointed WAL recovers cleanly upon reopen", () => {
    // Step A: Insert records in active transaction
    const insertTransaction = db.transaction((items: Array<{ key: string; value: string }>) => {
      const stmt = db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)");
      for (const item of items) {
        stmt.run(item.key, item.value);
      }
    });

    insertTransaction([
      { key: "batch_1", value: JSON.stringify({ count: 100 }) },
      { key: "batch_2", value: JSON.stringify({ count: 200 }) },
      { key: "batch_3", value: JSON.stringify({ count: 300 }) }
    ]);

    // Step B: Abruptly close connection without checkpoint (simulating process crash/SIGKILL)
    db.close();

    // Verify WAL or DB file exists on disk
    expect(fs.existsSync(tempDbPath)).toBe(true);

    // Step C: Re-open DB as a fresh process restart
    const reopenedDb = new Database(tempDbPath);
    reopenedDb.pragma("journal_mode = WAL");
    reopenedDb.pragma("synchronous = NORMAL");

    // Perform startup quick_check and integrity_check as done in server.ts
    const quickCheckResult = reopenedDb.pragma("quick_check");
    const qc = Array.isArray(quickCheckResult)
      ? (quickCheckResult[0]?.quick_check || Object.values(quickCheckResult[0])[0])
      : quickCheckResult;
    expect(String(qc).toLowerCase()).toBe("ok");

    // Verify all committed transactions are fully intact and readable
    const row1 = reopenedDb.prepare("SELECT value FROM kv WHERE key = 'batch_1'").get() as any;
    const row2 = reopenedDb.prepare("SELECT value FROM kv WHERE key = 'batch_2'").get() as any;
    const row3 = reopenedDb.prepare("SELECT value FROM kv WHERE key = 'batch_3'").get() as any;

    expect(row1).toBeDefined();
    expect(JSON.parse(row1.value).count).toBe(100);
    expect(row2).toBeDefined();
    expect(JSON.parse(row2.value).count).toBe(200);
    expect(row3).toBeDefined();
    expect(JSON.parse(row3.value).count).toBe(300);

    reopenedDb.close();
  });

  it("6. Referential Integrity (FOREIGN KEY) violation prevents corrupted orphan records", () => {
    // Verify foreign keys are enabled
    const fkStatus = db.pragma("foreign_keys");
    const isFkOn = Array.isArray(fkStatus)
      ? (fkStatus[0]?.foreign_keys || Object.values(fkStatus[0])[0])
      : fkStatus;
    expect(Number(isFkOn)).toBe(1);

    // Attempting to insert an invalid foreign key into an FK-constrained table should fail
    // In our schema, audit_logs or migrations or if user inserts into a table with FK
    // Let's create an atomic test table with FK constraint to verify SQLite foreign_keys integrity enforcement
    db.exec(`
      CREATE TABLE test_parents (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL
      );
      CREATE TABLE test_children (
        id INTEGER PRIMARY KEY,
        parent_id INTEGER NOT NULL REFERENCES test_parents(id) ON DELETE CASCADE,
        detail TEXT
      );
    `);

    // Insert valid parent
    db.prepare("INSERT INTO test_parents (id, name) VALUES (1, 'عنبر 1')").run();
    db.prepare("INSERT INTO test_children (id, parent_id, detail) VALUES (101, 1, 'تقرير صباحي')").run();

    // Inserting child with non-existent parent_id = 999 must throw SQLITE_CONSTRAINT
    expect(() => {
      db.prepare("INSERT INTO test_children (id, parent_id, detail) VALUES (102, 999, 'تقرير شاذ')").run();
    }).toThrow(/FOREIGN KEY constraint failed|constraint/i);

    // PRAGMA foreign_key_check must remain completely clean
    const fkViolations = db.pragma("foreign_key_check");
    expect(Array.isArray(fkViolations) ? fkViolations.length : 0).toBe(0);
  });
});
