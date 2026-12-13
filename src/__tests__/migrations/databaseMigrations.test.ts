// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import os from "os";
import { DatabaseMigrator } from "../../server/db/migrator";
import { Migration } from "../../server/db/types";
import { ALL_MIGRATIONS } from "../../server/db/migrations";

describe("Database Migrations Enterprise Suite", () => {
  let db: any;
  let tempDir: string;
  let tempDbPath: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "khairat_db_test_"));
    tempDbPath = path.join(tempDir, "test_local.sqlite");
    db = new Database(tempDbPath);
  });

  afterEach(() => {
    try {
      if (db) db.close();
    } catch (e) {}
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch (e) {}
  });

  it("1. Clean Install: Should run all migrations sequentially on a new empty database", async () => {
    const migrator = new DatabaseMigrator(ALL_MIGRATIONS);

    // Initial state: empty database
    const initialVersion = migrator.getCurrentVersion(db);
    expect(initialVersion).toBe(0);

    const pending = migrator.getPendingMigrations(db);
    expect(pending.length).toBe(ALL_MIGRATIONS.length);

    // Run migrations
    const result = await migrator.runMigrations(db, { dbPath: tempDbPath });

    expect(result.success).toBe(true);
    expect(result.appliedCount).toBe(ALL_MIGRATIONS.length);
    expect(result.currentVersion).toBe(ALL_MIGRATIONS.length);
    expect(result.pendingCount).toBe(0);

    // Verify schema_migrations records
    const applied = migrator.getAppliedMigrations(db);
    expect(applied.length).toBe(ALL_MIGRATIONS.length);
    expect(applied[0].version).toBe(1);
    expect(applied[0].name).toBe("initial_core_schema");
    expect(applied[1].version).toBe(2);
    expect(applied[1].name).toBe("performance_and_indexes");
    expect(applied[2].version).toBe(3);
    expect(applied[2].name).toBe("sync_and_audit_tables");
    expect(applied[3].version).toBe(4);
    expect(applied[3].name).toBe("create_audit_logs_system");
    expect(applied[4].version).toBe(5);
    expect(applied[4].name).toBe("performance_optimization_indexes");

    // Verify core tables exist
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table'")
      .all()
      .map((r: any) => r.name);

    expect(tables).toContain("schema_migrations");
    expect(tables).toContain("kv");
    expect(tables).toContain("egg_data");
    expect(tables).toContain("birds");
    expect(tables).toContain("reports");
    expect(tables).toContain("submissions");
    expect(tables).toContain("local_audit_logs");
    expect(tables).toContain("offline_sync_queue");

    // Verify indexes exist
    const indexes = db
      .prepare("SELECT name FROM sqlite_master WHERE type='index'")
      .all()
      .map((r: any) => r.name);

    expect(indexes).toContain("idx_egg_date");
    expect(indexes).toContain("idx_kv_key");
    expect(indexes).toContain("idx_audit_timestamp");
  });

  it("2. Existing Database & Upgrade: Should migrate pre-existing database without losing data", async () => {
    // Simulate pre-existing database created prior to the migration system
    db.exec(`
      CREATE TABLE kv (key TEXT PRIMARY KEY, value TEXT);
      CREATE TABLE egg_data (id TEXT PRIMARY KEY, date TEXT NOT NULL, data TEXT);
      INSERT INTO kv (key, value) VALUES ('company_name', 'Khairat Al-Rafidain Farm');
      INSERT INTO kv (key, value) VALUES ('flocks_count', '8500');
      INSERT INTO egg_data (id, date, data) VALUES ('rec_1', '2026-09-11', '{"total": 12500}');
    `);

    // Verify legacy data exists
    const preRow = db.prepare("SELECT value FROM kv WHERE key = ?").get("company_name");
    expect(preRow.value).toBe("Khairat Al-Rafidain Farm");

    // Run migration system on the existing database
    const migrator = new DatabaseMigrator(ALL_MIGRATIONS);
    const result = await migrator.runMigrations(db, { dbPath: tempDbPath });

    expect(result.success).toBe(true);
    expect(result.currentVersion).toBe(ALL_MIGRATIONS.length);

    // CRITICAL: Verify existing data is 100% intact and untouched
    const postRow1 = db.prepare("SELECT value FROM kv WHERE key = ?").get("company_name");
    expect(postRow1.value).toBe("Khairat Al-Rafidain Farm");

    const postRow2 = db.prepare("SELECT value FROM kv WHERE key = ?").get("flocks_count");
    expect(postRow2.value).toBe("8500");

    const postEgg = db.prepare("SELECT data FROM egg_data WHERE id = ?").get("rec_1");
    expect(JSON.parse(postEgg.data).total).toBe(12500);

    // And new tables from migration 003 are also created
    const auditRow = db.prepare("SELECT COUNT(*) as count FROM local_audit_logs").get();
    expect(auditRow.count).toBe(0);

    // And audit_logs from migration 004 is also created
    const enterpriseAuditRow = db.prepare("SELECT COUNT(*) as count FROM audit_logs").get();
    expect(enterpriseAuditRow.count).toBe(0);
  });

  it("3. Idempotency: Running migrations repeatedly should not re-apply or corrupt schema", async () => {
    const migrator = new DatabaseMigrator(ALL_MIGRATIONS);

    // First execution
    const firstResult = await migrator.runMigrations(db, { dbPath: tempDbPath });
    expect(firstResult.appliedCount).toBe(ALL_MIGRATIONS.length);

    // Second execution immediately after
    const secondResult = await migrator.runMigrations(db, { dbPath: tempDbPath });
    expect(secondResult.success).toBe(true);
    expect(secondResult.appliedCount).toBe(0);
    expect(secondResult.currentVersion).toBe(ALL_MIGRATIONS.length);
    expect(secondResult.pendingCount).toBe(0);

    // Total records in schema_migrations should still be exactly ALL_MIGRATIONS.length
    const applied = migrator.getAppliedMigrations(db);
    expect(applied.length).toBe(ALL_MIGRATIONS.length);
  });

  it("4. Atomic Rollback: Should rollback transaction on failure and prevent corrupted state", async () => {
    // Custom test migration series where migration 2 intentionally fails
    const mockMigrations: Migration[] = [
      {
        version: 1,
        name: "safe_table_setup",
        up: (database) => {
          database.exec("CREATE TABLE test_safe (id INT PRIMARY KEY, name TEXT);");
        },
      },
      {
        version: 2,
        name: "failing_migration",
        up: (database) => {
          database.exec("CREATE TABLE should_be_rolled_back (id INT PRIMARY KEY);");
          // Deliberate syntax/constraint error to trigger atomic rollback
          throw new Error("Simulated disk error or SQL constraint violation!");
        },
      },
    ];

    const migrator = new DatabaseMigrator(mockMigrations);
    const result = await migrator.runMigrations(db, { dbPath: tempDbPath });

    // Result should report failure
    expect(result.success).toBe(false);
    expect(result.appliedCount).toBe(1); // v1 succeeded
    expect(result.currentVersion).toBe(1); // stopped at v1
    expect(result.error).toContain("Simulated disk error");

    // Table from v1 must exist
    const v1Table = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='test_safe'").get();
    expect(v1Table).toBeDefined();

    // Table from v2 MUST NOT exist because transaction rolled back!
    const v2Table = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='should_be_rolled_back'").get();
    expect(v2Table).toBeUndefined();

    // schema_migrations must record ONLY v1
    const records = migrator.getAppliedMigrations(db);
    expect(records.length).toBe(1);
    expect(records[0].version).toBe(1);
  });

  it("5. Pre-migration Backup: Should create physical backup file when required", async () => {
    // Pre-fill database with data
    db.exec("CREATE TABLE backup_test (val TEXT); INSERT INTO backup_test VALUES ('important_data');");

    const backupDir = path.join(tempDir, "backups");
    const migrator = new DatabaseMigrator(ALL_MIGRATIONS);

    // Migration 3 has requiresBackup = true
    const result = await migrator.runMigrations(db, {
      dbPath: tempDbPath,
      backupDir,
      forceBackup: true,
    });

    expect(result.success).toBe(true);
    expect(result.backupPath).toBeDefined();
    expect(fs.existsSync(result.backupPath!)).toBe(true);

    // Verify backup file can be opened and contains the pre-migration data
    const backupDb = new Database(result.backupPath!);
    const row = backupDb.prepare("SELECT val FROM backup_test").get();
    expect(row.val).toBe("important_data");
    backupDb.close();
  });

  it("6. Status Reporting: Should accurately report status and user_version", async () => {
    const migrator = new DatabaseMigrator(ALL_MIGRATIONS);

    let status = migrator.getMigrationStatus(db);
    expect(status.isUpToDate).toBe(false);
    expect(status.pendingMigrations.length).toBe(ALL_MIGRATIONS.length);
    expect(status.currentVersion).toBe(0);

    await migrator.runMigrations(db, { dbPath: tempDbPath });

    status = migrator.getMigrationStatus(db);
    expect(status.isUpToDate).toBe(true);
    expect(status.pendingMigrations.length).toBe(0);
    expect(status.currentVersion).toBe(ALL_MIGRATIONS.length);
    expect(status.userVersion).toBe(ALL_MIGRATIONS.length);
  });
});
