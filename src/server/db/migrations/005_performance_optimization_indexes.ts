import { Migration } from "../types";

/**
 * Migration 005: Performance Engineering & Advanced Secondary Indexes
 * - Creates formal kv_versions table (if not exists) for optimistic locking with indexed lookups.
 * - Adds high-speed indexes across egg sorting, reports, flocks/birds, worker submissions,
 *   and offline synchronization queues.
 * - Transforms O(N) full table scans into O(log N) B-Tree index searches for 10K-1M datasets.
 */
export const migration_005_performance_optimization_indexes: Migration = {
  version: 5,
  name: "performance_optimization_indexes",
  requiresBackup: false,
  up: (db: any) => {
    // 1. Ensure kv_versions table exists with schema-level definition and indexes
    db.exec(`
      CREATE TABLE IF NOT EXISTS kv_versions (
        key TEXT PRIMARY KEY,
        version INTEGER DEFAULT 1,
        updated_at INTEGER
      );
      CREATE INDEX IF NOT EXISTS idx_kv_versions_key ON kv_versions(key);
      CREATE INDEX IF NOT EXISTS idx_kv_versions_updated_at ON kv_versions(updated_at);
    `);

    // 2. Egg sorting records indexed by date (replaces full SCAN egg_data with B-Tree SEARCH)
    db.exec(`CREATE INDEX IF NOT EXISTS idx_egg_data_date ON egg_data(date);`);

    // 3. Reports indexed by creation timestamp for instant date-range aggregations
    db.exec(`CREATE INDEX IF NOT EXISTS idx_reports_created_at ON reports(created_at);`);

    // 4. Birds health and production lookup by flock_id
    db.exec(`CREATE INDEX IF NOT EXISTS idx_birds_flock_id ON birds(flock_id);`);

    // 5. Worker submissions lookup by worker_id
    db.exec(`CREATE INDEX IF NOT EXISTS idx_submissions_worker ON submissions(worker_id);`);

    // 6. Daily logs composite index for flock-specific date range queries
    db.exec(`CREATE INDEX IF NOT EXISTS idx_daily_logs_flock_date ON daily_logs(flock_id, log_date);`);

    // 7. Offline sync queue composite status + created_at index for pending jobs
    db.exec(`CREATE INDEX IF NOT EXISTS idx_sync_queue_status_created ON offline_sync_queue(status, created_at);`);
  },
  down: (db: any) => {
    db.exec(`
      DROP INDEX IF EXISTS idx_sync_queue_status_created;
      DROP INDEX IF EXISTS idx_daily_logs_flock_date;
      DROP INDEX IF EXISTS idx_submissions_worker;
      DROP INDEX IF EXISTS idx_birds_flock_id;
      DROP INDEX IF EXISTS idx_reports_created_at;
      DROP INDEX IF EXISTS idx_egg_data_date;
      DROP INDEX IF EXISTS idx_kv_versions_updated_at;
      DROP INDEX IF EXISTS idx_kv_versions_key;
    `);
  }
};
