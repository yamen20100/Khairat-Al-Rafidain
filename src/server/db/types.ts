/**
 * Types and Interfaces for Database Migration Engine
 * Khairat Al-Rafidain Local & Cloud ERP System
 */

export interface Migration {
  /** Sequential integer version number (1, 2, 3, ...) */
  version: number;
  /** Unique descriptive name of the migration */
  name: string;
  /** Whether to trigger an automatic physical backup before running this migration */
  requiresBackup?: boolean;
  /** Up migration logic: creates or alters tables/indexes inside transaction */
  up: (db: any) => void | Promise<void>;
  /** Optional down migration logic for rollback */
  down?: (db: any) => void | Promise<void>;
}

export interface MigrationRecord {
  id?: number;
  version: number;
  name: string;
  applied_at: string;
  execution_time_ms: number;
  checksum?: string | null;
  batch: number;
}

export interface MigrationOptions {
  /** Absolute path to the SQLite database file (used for backups) */
  dbPath?: string;
  /** Directory where automated pre-migration backups should be placed */
  backupDir?: string;
  /** Force backup even if migration doesn't explicitly flag requiresBackup */
  forceBackup?: boolean;
  /** Target version to migrate up to (defaults to latest available) */
  targetVersion?: number;
  /** Custom logger function */
  logger?: (message: string, ...args: any[]) => void;
}

export interface MigrationResult {
  success: boolean;
  appliedCount: number;
  currentVersion: number;
  applied: MigrationRecord[];
  pendingCount: number;
  backupPath?: string | null;
  error?: string;
}

export interface MigrationStatus {
  currentVersion: number;
  userVersion: number;
  totalMigrations: number;
  appliedMigrations: MigrationRecord[];
  pendingMigrations: { version: number; name: string }[];
  isUpToDate: boolean;
}
