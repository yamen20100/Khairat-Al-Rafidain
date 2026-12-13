import fs from "fs";
import path from "path";
import {
  Migration,
  MigrationOptions,
  MigrationRecord,
  MigrationResult,
  MigrationStatus,
} from "./types";
import { ALL_MIGRATIONS } from "./migrations";
export { ALL_MIGRATIONS };

export class DatabaseMigrator {
  private migrations: Migration[];
  private logger: (msg: string, ...args: any[]) => void;

  constructor(customMigrations?: Migration[], customLogger?: (msg: string, ...args: any[]) => void) {
    this.migrations = customMigrations || ALL_MIGRATIONS;
    this.logger = customLogger || ((msg: string, ...args: any[]) => console.log(`[DB Migrations] ${msg}`, ...args));
  }

  /**
   * Ensure schema_migrations table exists to record applied migrations.
   */
  public ensureMigrationTable(db: any): void {
    if (!db || typeof db.exec !== "function") return;

    db.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at TEXT NOT NULL,
        execution_time_ms INTEGER NOT NULL,
        checksum TEXT,
        batch INTEGER NOT NULL DEFAULT 1
      );
    `);
  }

  /**
   * Retrieve list of all applied migration records ordered by version.
   */
  public getAppliedMigrations(db: any): MigrationRecord[] {
    this.ensureMigrationTable(db);
    try {
      if (!db.prepare) return [];
      const stmt = db.prepare("SELECT version, name, applied_at, execution_time_ms, checksum, batch FROM schema_migrations ORDER BY version ASC");
      const rows = stmt.all();
      return Array.isArray(rows) ? rows : [];
    } catch (err) {
      console.warn("[DB Migrations] Notice reading schema_migrations:", err);
      return [];
    }
  }

  /**
   * Get highest applied version from schema_migrations or PRAGMA user_version.
   */
  public getCurrentVersion(db: any): number {
    const applied = this.getAppliedMigrations(db);
    if (applied.length > 0) {
      return applied[applied.length - 1].version;
    }
    try {
      if (typeof db.pragma === "function") {
        const row = db.pragma("user_version", { simple: true });
        return typeof row === "number" ? row : 0;
      }
    } catch (e) {}
    return 0;
  }

  /**
   * Get list of pending migrations that have not yet been executed.
   */
  public getPendingMigrations(db: any): Migration[] {
    const appliedRecords = this.getAppliedMigrations(db);
    const appliedVersions = new Set(appliedRecords.map((m) => m.version));

    return this.migrations
      .filter((m) => !appliedVersions.has(m.version))
      .sort((a, b) => a.version - b.version);
  }

  /**
   * Get full migration status report.
   */
  public getMigrationStatus(db: any): MigrationStatus {
    const applied = this.getAppliedMigrations(db);
    const pending = this.getPendingMigrations(db);
    let userVersion = 0;
    try {
      if (typeof db.pragma === "function") {
        const val = db.pragma("user_version", { simple: true });
        userVersion = typeof val === "number" ? val : 0;
      }
    } catch (e) {}

    const currentVersion = applied.length > 0 ? applied[applied.length - 1].version : userVersion;

    return {
      currentVersion,
      userVersion,
      totalMigrations: this.migrations.length,
      appliedMigrations: applied,
      pendingMigrations: pending.map((p) => ({ version: p.version, name: p.name })),
      isUpToDate: pending.length === 0,
    };
  }

  /**
   * Create physical SQLite database backup before risky migrations.
   */
  public async createBackup(db: any, options?: MigrationOptions): Promise<string | null> {
    const dbPath = options?.dbPath;
    if (!dbPath || !fs.existsSync(dbPath)) {
      return null;
    }

    try {
      const backupDir = options?.backupDir || path.dirname(dbPath);
      if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const currentVer = this.getCurrentVersion(db);
      const backupFilename = `pre_migration_backup_v${currentVer}_${timestamp}.sqlite`;
      const backupPath = path.join(backupDir, backupFilename);

      // 1. Prefer better-sqlite3 native backup if available
      if (typeof db.backup === "function") {
        await db.backup(backupPath);
        this.logger(`Physical backup created via native SQLite engine: ${backupPath}`);
        return backupPath;
      }

      // 2. Safe file copy with WAL checkpoint
      try {
        if (typeof db.pragma === "function") {
          db.pragma("wal_checkpoint(TRUNCATE)");
        }
      } catch (e) {}

      fs.copyFileSync(dbPath, backupPath);
      this.logger(`Physical backup created via file snapshot: ${backupPath}`);
      return backupPath;
    } catch (err: any) {
      this.logger(`Failed to create pre-migration backup: ${err.message}`);
      return null;
    }
  }

  /**
   * Ensure optimal SQLite pragmas (WAL, synchronous, cache size) are applied outside of transactions.
   */
  public ensurePragmas(db: any): void {
    try {
      if (typeof db.pragma === "function") {
        db.pragma("journal_mode = WAL");
        db.pragma("synchronous = NORMAL");
        db.pragma("temp_store = MEMORY");
        db.pragma("cache_size = -16000");
        db.pragma("busy_timeout = 10000");
        db.pragma("foreign_keys = ON");
      } else if (typeof db.exec === "function") {
        db.exec(`
          PRAGMA journal_mode = WAL;
          PRAGMA synchronous = NORMAL;
          PRAGMA temp_store = MEMORY;
          PRAGMA cache_size = -16000;
          PRAGMA busy_timeout = 10000;
          PRAGMA foreign_keys = ON;
        `);
      }
    } catch (e) {
      // Ignore if pragma cannot be changed on in-memory or restricted db
    }
  }

  /**
   * Run pending migrations sequentially inside isolated SQLite transactions.
   */
  public async runMigrations(db: any, options?: MigrationOptions): Promise<MigrationResult> {
    if (db && db.isFallback) {
      this.logger("⚠️ [DatabaseMigrator Warning]: Migrator running against JSON fallback engine. Full relational DDL migrations, triggers, and foreign keys cannot be enforced.");
    }
    this.ensurePragmas(db);
    this.ensureMigrationTable(db);

    const pending = this.getPendingMigrations(db);
    const appliedRecords = this.getAppliedMigrations(db);
    const nextBatch = appliedRecords.length > 0 ? Math.max(...appliedRecords.map((r) => r.batch)) + 1 : 1;

    if (pending.length === 0) {
      this.logger("Database schema is already up-to-date (no pending migrations).");
      return {
        success: true,
        appliedCount: 0,
        currentVersion: this.getCurrentVersion(db),
        applied: [],
        pendingCount: 0,
      };
    }

    this.logger(`Found ${pending.length} pending migration(s) to apply.`);

    // 1. Check if any pending migration requires pre-migration backup
    const needsBackup = options?.forceBackup || pending.some((m) => m.requiresBackup);
    let backupPath: string | null = null;
    if (needsBackup && options?.dbPath) {
      this.logger("Creating pre-migration snapshot before executing structural changes...");
      backupPath = await this.createBackup(db, options);
    }

    const newlyApplied: MigrationRecord[] = [];

    // 2. Execute each pending migration inside an atomic SQLite transaction
    for (const migration of pending) {
      if (options?.targetVersion && migration.version > options.targetVersion) {
        this.logger(`Stopping at target version ${options.targetVersion}.`);
        break;
      }

      this.logger(`Migrating -> [v${migration.version}] ${migration.name}...`);
      const startTime = Date.now();

      try {
        // Execute migration and recording atomically
        const executeSingleMigration = () => {
          // A. Run Up Logic
          migration.up(db);

          // B. Record execution in schema_migrations
          const elapsedMs = Date.now() - startTime;
          const appliedAt = new Date().toISOString();

          if (db.prepare) {
            const insertStmt = db.prepare(`
              INSERT INTO schema_migrations (version, name, applied_at, execution_time_ms, batch)
              VALUES (?, ?, ?, ?, ?)
            `);
            insertStmt.run(migration.version, migration.name, appliedAt, elapsedMs, nextBatch);
          }

          // C. Bump SQLite PRAGMA user_version
          try {
            if (typeof db.pragma === "function") {
              db.pragma(`user_version = ${migration.version}`);
            }
          } catch (e) {}

          return {
            version: migration.version,
            name: migration.name,
            applied_at: appliedAt,
            execution_time_ms: elapsedMs,
            batch: nextBatch,
          };
        };

        let record: MigrationRecord;

        // Use native transaction if supported
        if (typeof db.transaction === "function") {
          const runTx = db.transaction(executeSingleMigration);
          record = runTx();
        } else {
          // Manual transaction wrapping
          try {
            if (typeof db.exec === "function") db.exec("BEGIN IMMEDIATE;");
            record = executeSingleMigration();
            if (typeof db.exec === "function") db.exec("COMMIT;");
          } catch (txErr) {
            try {
              if (typeof db.exec === "function") db.exec("ROLLBACK;");
            } catch (rbErr) {}
            throw txErr;
          }
        }

        newlyApplied.push(record);
        this.logger(`Successfully applied [v${migration.version}] ${migration.name} (${record.execution_time_ms}ms).`);
      } catch (migrationErr: any) {
        const errorMsg = `Migration [v${migration.version}] ${migration.name} failed: ${migrationErr.message}`;
        this.logger(`❌ ${errorMsg}`);
        this.logger("Transaction rolled back automatically. Halting further migrations.");

        return {
          success: false,
          appliedCount: newlyApplied.length,
          currentVersion: this.getCurrentVersion(db),
          applied: newlyApplied,
          pendingCount: pending.length - newlyApplied.length,
          backupPath,
          error: errorMsg,
        };
      }
    }

    const finalVersion = this.getCurrentVersion(db);
    this.logger(`All migrations applied successfully. Current Database Schema Version: v${finalVersion}`);

    return {
      success: true,
      appliedCount: newlyApplied.length,
      currentVersion: finalVersion,
      applied: newlyApplied,
      pendingCount: 0,
      backupPath,
    };
  }
}

/**
 * Singleton instance helper
 */
export const defaultMigrator = new DatabaseMigrator();

/**
 * Convenient shortcut to run all registered migrations on a database instance.
 */
export async function runDatabaseMigrations(db: any, options?: MigrationOptions): Promise<MigrationResult> {
  return defaultMigrator.runMigrations(db, options);
}
