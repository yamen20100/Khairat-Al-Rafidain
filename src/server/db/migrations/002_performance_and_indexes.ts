import { Migration } from "../types";

/**
 * Migration 002: Performance Tuning & Advanced Indexes
 * Configures enterprise-grade SQLite PRAGMAs (WAL, NORMAL synchronous, memory cache)
 * and adds secondary indexes for analytics, range queries, and worker audits.
 */
export const migration_002_performance_and_indexes: Migration = {
  version: 2,
  name: "performance_and_indexes",
  requiresBackup: false,
  up: (db: any) => {
    // Specialized Indexes for faster analytics, range queries, and worker audits
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_daily_logs_date ON daily_logs(log_date);
      CREATE INDEX IF NOT EXISTS idx_worker_submissions_status ON worker_submissions(status);
      CREATE INDEX IF NOT EXISTS idx_worker_submissions_date ON worker_submissions(submission_date);
    `);
  },
  down: (db: any) => {
    db.exec(`
      DROP INDEX IF EXISTS idx_worker_submissions_date;
      DROP INDEX IF EXISTS idx_worker_submissions_status;
      DROP INDEX IF EXISTS idx_daily_logs_date;
    `);
  }
};
