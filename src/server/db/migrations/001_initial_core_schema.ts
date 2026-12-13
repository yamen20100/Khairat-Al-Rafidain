import { Migration } from "../types";

/**
 * Migration 001: Initial Core Schema
 * Sets up core tables (kv, egg_data, birds, reports, data, submissions)
 * and Electron local tables (flocks, daily_logs, worker_submissions).
 * Fully idempotent using IF NOT EXISTS to guarantee zero data loss on existing databases.
 */
export const migration_001_initial_core_schema: Migration = {
  version: 1,
  name: "initial_core_schema",
  requiresBackup: false,
  up: (db: any) => {
    // 1. Key-Value central store
    db.exec(`
      CREATE TABLE IF NOT EXISTS kv (
        key TEXT PRIMARY KEY,
        value TEXT
      );
    `);

    // 2. Production egg sorting records
    db.exec(`
      CREATE TABLE IF NOT EXISTS egg_data (
        id TEXT PRIMARY KEY,
        date TEXT NOT NULL,
        data TEXT
      );
    `);

    // 3. Flocks & bird health records
    db.exec(`
      CREATE TABLE IF NOT EXISTS birds (
        id TEXT PRIMARY KEY,
        flock_id TEXT NOT NULL,
        data TEXT
      );
    `);

    // 4. Daily management reports
    db.exec(`
      CREATE TABLE IF NOT EXISTS reports (
        id TEXT PRIMARY KEY,
        created_at TEXT NOT NULL,
        data TEXT
      );
    `);

    // 5. User-specific documents & preferences
    db.exec(`
      CREATE TABLE IF NOT EXISTS data (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        data TEXT
      );
    `);

    // 6. Worker field portal submissions
    db.exec(`
      CREATE TABLE IF NOT EXISTS submissions (
        id TEXT PRIMARY KEY,
        worker_id TEXT NOT NULL,
        data TEXT
      );
    `);

    // 7. Electron Desktop Compatibility Tables (Relational Flocks & Daily Logs)
    db.exec(`
      CREATE TABLE IF NOT EXISTS flocks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        breed TEXT NOT NULL,
        initial_count INTEGER NOT NULL,
        current_count INTEGER NOT NULL,
        status TEXT DEFAULT 'نشط'
      );

      CREATE TABLE IF NOT EXISTS daily_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        flock_id INTEGER NOT NULL,
        log_date TEXT NOT NULL,
        feed_consumed_kg REAL NOT NULL,
        eggs_collected INTEGER NOT NULL,
        mortality_count INTEGER NOT NULL,
        bird_movement_notes TEXT,
        image_or_video_path TEXT
      );

      CREATE TABLE IF NOT EXISTS worker_submissions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        worker_name TEXT NOT NULL,
        flock_id INTEGER NOT NULL,
        form_type TEXT NOT NULL,
        value TEXT NOT NULL,
        status TEXT DEFAULT 'pending',
        submission_date TEXT NOT NULL,
        media_path TEXT
      );
    `);

    // 8. Core Indexes
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_egg_date ON egg_data(date);
      CREATE INDEX IF NOT EXISTS idx_bird_flock ON birds(flock_id);
      CREATE INDEX IF NOT EXISTS idx_report_date ON reports(created_at);
      CREATE INDEX IF NOT EXISTS idx_user_id ON data(user_id);
      CREATE INDEX IF NOT EXISTS idx_worker_id ON submissions(worker_id);
      CREATE INDEX IF NOT EXISTS idx_kv_key ON kv(key);
      CREATE INDEX IF NOT EXISTS idx_daily_logs_flock ON daily_logs(flock_id);
    `);
  },
  down: (db: any) => {
    // Reversal logic if rollback requested
    db.exec(`
      DROP TABLE IF EXISTS worker_submissions;
      DROP TABLE IF EXISTS daily_logs;
      DROP TABLE IF EXISTS flocks;
      DROP TABLE IF EXISTS submissions;
      DROP TABLE IF EXISTS data;
      DROP TABLE IF EXISTS reports;
      DROP TABLE IF EXISTS birds;
      DROP TABLE IF EXISTS egg_data;
      DROP TABLE IF EXISTS kv;
    `);
  }
};
