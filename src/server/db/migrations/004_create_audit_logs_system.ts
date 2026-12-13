import { Migration } from "../types";

/**
 * Migration 004: Enterprise Audit Trail and Event Logging System
 * Establishes an immutable, append-only audit trail table for tracking critical actions
 * (Create, Update, Delete, Login, Password/Permission Changes, Backup, Restore, Settings, Financial, Inventory, Flocks, Eggs, Feed).
 * Includes SQL Triggers to mathematically enforce immutability (preventing UPDATE and DELETE operations).
 */
export const migration_004_create_audit_logs_system: Migration = {
  version: 4,
  name: "create_audit_logs_system",
  requiresBackup: true,
  up: (db: any) => {
    // 1. Create audit_logs table with comprehensive tracking fields
    db.exec(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        actor TEXT NOT NULL,
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT,
        old_value TEXT,
        new_value TEXT,
        metadata TEXT,
        timestamp TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );

      -- High performance multi-column and single-column indexes for fast filtering and pagination
      CREATE INDEX IF NOT EXISTS idx_audit_timestamp_desc ON audit_logs(timestamp DESC);
      CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_logs(actor);
      CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_logs(action);
      CREATE INDEX IF NOT EXISTS idx_audit_entity_lookup ON audit_logs(entity_type, entity_id);
      CREATE INDEX IF NOT EXISTS idx_audit_composite_filter ON audit_logs(entity_type, action, timestamp DESC);
    `);

    // 2. Enforce Append-Only Immutability via SQLite Triggers (prevents tampering, updates, or deletes)
    db.exec(`
      CREATE TRIGGER IF NOT EXISTS trigger_prevent_audit_logs_update
      BEFORE UPDATE ON audit_logs
      BEGIN
        SELECT RAISE(ABORT, 'SECURITY_VIOLATION: Audit logs are immutable and cannot be modified.');
      END;

      CREATE TRIGGER IF NOT EXISTS trigger_prevent_audit_logs_delete
      BEFORE DELETE ON audit_logs
      BEGIN
        SELECT RAISE(ABORT, 'SECURITY_VIOLATION: Audit logs are strictly append-only and cannot be deleted.');
      END;
    `);
  },
  down: (db: any) => {
    db.exec(`
      DROP TRIGGER IF EXISTS trigger_prevent_audit_logs_delete;
      DROP TRIGGER IF EXISTS trigger_prevent_audit_logs_update;
      DROP TABLE IF EXISTS audit_logs;
    `);
  }
};
