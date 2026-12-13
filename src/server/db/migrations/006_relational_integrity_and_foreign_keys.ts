import { Migration } from "../types";

/**
 * Migration 006: Relational Integrity & Data Constraints
 * - Enforces business domain constraints (non-negative counts for birds, eggs, feed, mortality).
 * - Enforces relational foreign-key integrity between daily_logs and flocks via triggers to prevent orphan records.
 * - Adds cascading cleanup triggers so deleted flocks cleanly purge related logs.
 * - Adds composite indexes on foreign key columns (daily_logs.flock_id, worker_submissions.flock_id).
 */
export const migration_006_relational_integrity_and_foreign_keys: Migration = {
  version: 6,
  name: "relational_integrity_and_foreign_keys",
  requiresBackup: true,
  up: (db: any) => {
    // 1. Data Integrity: Enforce non-negative values on daily_logs
    db.exec(`
      CREATE TRIGGER IF NOT EXISTS trigger_validate_daily_logs_non_negative
      BEFORE INSERT ON daily_logs
      FOR EACH ROW
      WHEN NEW.feed_consumed_kg < 0 OR NEW.eggs_collected < 0 OR NEW.mortality_count < 0
      BEGIN
        SELECT RAISE(ABORT, 'DATA_INTEGRITY_VIOLATION: Daily log metrics (feed, eggs, mortality) cannot be negative numbers.');
      END;

      CREATE TRIGGER IF NOT EXISTS trigger_validate_daily_logs_update_non_negative
      BEFORE UPDATE ON daily_logs
      FOR EACH ROW
      WHEN NEW.feed_consumed_kg < 0 OR NEW.eggs_collected < 0 OR NEW.mortality_count < 0
      BEGIN
        SELECT RAISE(ABORT, 'DATA_INTEGRITY_VIOLATION: Daily log metrics (feed, eggs, mortality) cannot be negative numbers.');
      END;
    `);

    // 2. Data Integrity: Enforce non-negative values on flocks
    db.exec(`
      CREATE TRIGGER IF NOT EXISTS trigger_validate_flocks_counts
      BEFORE INSERT ON flocks
      FOR EACH ROW
      WHEN NEW.initial_count < 0 OR NEW.current_count < 0
      BEGIN
        SELECT RAISE(ABORT, 'DATA_INTEGRITY_VIOLATION: Flock bird counts cannot be negative numbers.');
      END;

      CREATE TRIGGER IF NOT EXISTS trigger_validate_flocks_update_counts
      BEFORE UPDATE ON flocks
      FOR EACH ROW
      WHEN NEW.initial_count < 0 OR NEW.current_count < 0
      BEGIN
        SELECT RAISE(ABORT, 'DATA_INTEGRITY_VIOLATION: Flock bird counts cannot be negative numbers.');
      END;
    `);

    // 3. Relational Foreign Key Integrity: Prevent orphan daily_logs for non-existent flocks
    db.exec(`
      CREATE TRIGGER IF NOT EXISTS trigger_enforce_daily_logs_fk_insert
      BEFORE INSERT ON daily_logs
      FOR EACH ROW
      WHEN NOT EXISTS (SELECT 1 FROM flocks WHERE id = NEW.flock_id)
      BEGIN
        SELECT RAISE(ABORT, 'FOREIGN_KEY_VIOLATION: Cannot insert daily_log for non-existent flock_id.');
      END;
    `);

    // 4. Relational Foreign Key Cascade: Clean up child records when a flock is deleted
    db.exec(`
      CREATE TRIGGER IF NOT EXISTS trigger_cascade_flock_delete_daily_logs
      AFTER DELETE ON flocks
      FOR EACH ROW
      BEGIN
        DELETE FROM daily_logs WHERE flock_id = OLD.id;
        DELETE FROM worker_submissions WHERE flock_id = OLD.id;
      END;
    `);

    // 5. Foreign Key Performance Indexes
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_daily_logs_fk_flock ON daily_logs(flock_id);
      CREATE INDEX IF NOT EXISTS idx_worker_submissions_fk_flock ON worker_submissions(flock_id);
      CREATE INDEX IF NOT EXISTS idx_worker_submissions_status_date ON worker_submissions(status, submission_date);
    `);
  },
  down: (db: any) => {
    db.exec(`
      DROP INDEX IF EXISTS idx_worker_submissions_status_date;
      DROP INDEX IF EXISTS idx_worker_submissions_fk_flock;
      DROP INDEX IF EXISTS idx_daily_logs_fk_flock;
      DROP TRIGGER IF EXISTS trigger_cascade_flock_delete_daily_logs;
      DROP TRIGGER IF EXISTS trigger_enforce_daily_logs_fk_insert;
      DROP TRIGGER IF EXISTS trigger_validate_flocks_update_counts;
      DROP TRIGGER IF EXISTS trigger_validate_flocks_counts;
      DROP TRIGGER IF EXISTS trigger_validate_daily_logs_update_non_negative;
      DROP TRIGGER IF EXISTS trigger_validate_daily_logs_non_negative;
    `);
  }
};
