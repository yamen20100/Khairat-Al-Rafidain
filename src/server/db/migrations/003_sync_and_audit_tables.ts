import { Migration } from "../types";

/**
 * Migration 003: Sync Queue and Local Audit Trail
 * Adds dedicated tables for local offline ERP synchronization queues
 * and persistent local audit trails (tampering detection & action tracking).
 */
export const migration_003_sync_and_audit_tables: Migration = {
  version: 3,
  name: "sync_and_audit_tables",
  requiresBackup: true, // Flag dangerous/structural addition requiring backup verification
  up: (db: any) => {
    // 1. Local Persistent Audit Trail Table
    db.exec(`
      CREATE TABLE IF NOT EXISTS local_audit_logs (
        id TEXT PRIMARY KEY,
        timestamp TEXT NOT NULL,
        action TEXT NOT NULL,
        entity TEXT NOT NULL,
        entity_id TEXT,
        checksum TEXT,
        user_role TEXT,
        details TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON local_audit_logs(timestamp);
      CREATE INDEX IF NOT EXISTS idx_audit_entity ON local_audit_logs(entity, entity_id);
    `);

    // 2. Offline Synchronization Queue Table
    db.exec(`
      CREATE TABLE IF NOT EXISTS offline_sync_queue (
        id TEXT PRIMARY KEY,
        created_at TEXT NOT NULL,
        endpoint TEXT NOT NULL,
        method TEXT DEFAULT 'POST',
        payload TEXT NOT NULL,
        status TEXT DEFAULT 'pending',
        retry_count INTEGER DEFAULT 0,
        last_error TEXT,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_sync_queue_status ON offline_sync_queue(status);
      CREATE INDEX IF NOT EXISTS idx_sync_queue_created ON offline_sync_queue(created_at);
    `);
  },
  down: (db: any) => {
    db.exec(`
      DROP TABLE IF EXISTS offline_sync_queue;
      DROP TABLE IF EXISTS local_audit_logs;
    `);
  }
};
