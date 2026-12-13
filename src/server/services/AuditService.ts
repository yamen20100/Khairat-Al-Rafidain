import crypto from "crypto";

export type AuditAction =
  | "create"
  | "update"
  | "delete"
  | "login"
  | "password_change"
  | "permission_change"
  | "backup"
  | "restore"
  | "settings_change"
  | "financial_transaction"
  | "inventory_change"
  | "flock_action"
  | "egg_grading"
  | "feed_allocation"
  | "system";

export type AuditEntityType =
  | "flocks"
  | "eggs"
  | "feed"
  | "finance"
  | "inventory"
  | "settings"
  | "auth"
  | "backup"
  | "system"
  | "submissions"
  | "worker";

export interface AuditLogInput {
  id?: string;
  actor: string;
  action: AuditAction | string;
  entity_type: AuditEntityType | string;
  entity_id?: string | number | null;
  old_value?: any;
  new_value?: any;
  metadata?: any;
  timestamp?: string;
}

export interface AuditLogRecord {
  id: string;
  actor: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_value: any;
  new_value: any;
  metadata: any;
  timestamp: string;
  created_at: string;
}

export interface AuditQueryOptions {
  actor?: string;
  action?: string;
  entity_type?: string;
  entity_id?: string;
  from_date?: string;
  to_date?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortOrder?: "ASC" | "DESC";
}

export interface AuditQueryResult {
  logs: AuditLogRecord[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

/**
 * List of sensitive key substrings that MUST NEVER be stored in plain text.
 */
const SENSITIVE_KEY_PATTERNS = [
  "password",
  "passwd",
  "pin",
  "token",
  "secret",
  "apikey",
  "api_key",
  "encryptionkey",
  "encryption_key",
  "masterkey",
  "privatekey",
  "auth",
  "authorization",
  "credential",
  "hash",
  "salt"
];

/**
 * Recursively redacts sensitive keys and values from objects, arrays, and nested structures.
 */
export function redactSensitiveData(data: any): any {
  if (data === null || data === undefined) {
    return data;
  }

  if (typeof data === "string") {
    // Check if string looks like JSON
    const trimmed = data.trim();
    if ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
      try {
        const parsed = JSON.parse(trimmed);
        return JSON.stringify(redactSensitiveData(parsed));
      } catch {
        // Not valid JSON, continue with string checks
      }
    }
    return data;
  }

  if (typeof data !== "object") {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map((item) => redactSensitiveData(item));
  }

  const cleanObject: Record<string, any> = {};
  for (const [key, value] of Object.entries(data)) {
    const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, "");
    const isSensitive = SENSITIVE_KEY_PATTERNS.some((pattern) => normalizedKey.includes(pattern));

    if (isSensitive) {
      if (typeof value === "object" && value !== null && !Array.isArray(value)) {
        cleanObject[key] = redactSensitiveData(value);
      } else {
        cleanObject[key] = "[REDACTED]";
      }
    } else if (typeof value === "object" && value !== null) {
      cleanObject[key] = redactSensitiveData(value);
    } else {
      cleanObject[key] = value;
    }
  }

  return cleanObject;
}

/**
 * Centralized Enterprise Audit Service
 * Manages write and read operations for append-only audit trails.
 */
export class AuditService {
  private db: any;

  constructor(db: any) {
    this.db = db;
  }

  /**
   * Safe, non-blocking log event recorder.
   * Ensures the calling process does not fail even if database logging encounters an issue.
   */
  log(entry: AuditLogInput): { success: boolean; id?: string; error?: string } {
    try {
      if (!this.db) {
        console.warn("[AuditService] Database instance not available, skipping audit log.");
        return { success: false, error: "Database not available" };
      }

      const id = entry.id || (typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `audit_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`);
      const timestamp = entry.timestamp || new Date().toISOString();
      const actor = (entry.actor || "system").toString().trim();
      const action = (entry.action || "unknown").toString().trim();
      const entity_type = (entry.entity_type || "general").toString().trim();
      const entity_id = entry.entity_id !== undefined && entry.entity_id !== null ? String(entry.entity_id) : null;

      // Cleanse values to guarantee secrets/passwords are redacted
      const cleanOldValue = entry.old_value !== undefined ? JSON.stringify(redactSensitiveData(entry.old_value)) : null;
      const cleanNewValue = entry.new_value !== undefined ? JSON.stringify(redactSensitiveData(entry.new_value)) : null;
      const cleanMetadata = entry.metadata !== undefined ? JSON.stringify(redactSensitiveData(entry.metadata)) : null;

      const stmt = this.db.prepare(`
        INSERT INTO audit_logs (
          id, actor, action, entity_type, entity_id, old_value, new_value, metadata, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      stmt.run(
        id,
        actor,
        action,
        entity_type,
        entity_id,
        cleanOldValue,
        cleanNewValue,
        cleanMetadata,
        timestamp
      );

      return { success: true, id };
    } catch (error: any) {
      console.error("[AuditService] Failed to record audit log:", error);
      // Non-blocking: returns error status without throwing, protecting the caller
      return { success: false, error: error.message };
    }
  }

  /**
   * Queries audit logs with comprehensive filtering and safe pagination.
   */
  queryLogs(options: AuditQueryOptions = {}): AuditQueryResult {
    try {
      const page = Math.max(1, Number(options.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(options.limit) || 20));
      const offset = (page - 1) * limit;
      const sortOrder = options.sortOrder === "ASC" ? "ASC" : "DESC";

      const whereClauses: string[] = [];
      const params: any[] = [];

      if (options.actor) {
        whereClauses.push("actor = ?");
        params.push(options.actor);
      }

      if (options.action) {
        whereClauses.push("action = ?");
        params.push(options.action);
      }

      if (options.entity_type) {
        whereClauses.push("entity_type = ?");
        params.push(options.entity_type);
      }

      if (options.entity_id) {
        whereClauses.push("entity_id = ?");
        params.push(String(options.entity_id));
      }

      if (options.from_date) {
        whereClauses.push("timestamp >= ?");
        params.push(options.from_date);
      }

      if (options.to_date) {
        whereClauses.push("timestamp <= ?");
        params.push(options.to_date);
      }

      if (options.search) {
        whereClauses.push("(actor LIKE ? OR action LIKE ? OR entity_type LIKE ? OR metadata LIKE ?)");
        const searchPattern = `%${options.search}%`;
        params.push(searchPattern, searchPattern, searchPattern, searchPattern);
      }

      const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

      // 1. Get total records count
      const countStmt = this.db.prepare(`SELECT COUNT(*) as total FROM audit_logs ${whereSql}`);
      const countResult = countStmt.get(...params);
      const total = countResult ? Number(countResult.total) || 0 : 0;
      const totalPages = Math.ceil(total / limit) || 1;

      // 2. Fetch paginated records
      const queryStmt = this.db.prepare(`
        SELECT id, actor, action, entity_type, entity_id, old_value, new_value, metadata, timestamp, created_at
        FROM audit_logs
        ${whereSql}
        ORDER BY timestamp ${sortOrder}
        LIMIT ? OFFSET ?
      `);

      const rows = queryStmt.all(...params, limit, offset);

      // Parse JSON strings back to structured objects for the response
      const logs: AuditLogRecord[] = rows.map((row: any) => ({
        id: row.id,
        actor: row.actor,
        action: row.action,
        entity_type: row.entity_type,
        entity_id: row.entity_id,
        old_value: row.old_value ? safeJsonParse(row.old_value) : null,
        new_value: row.new_value ? safeJsonParse(row.new_value) : null,
        metadata: row.metadata ? safeJsonParse(row.metadata) : null,
        timestamp: row.timestamp,
        created_at: row.created_at
      }));

      return {
        logs,
        pagination: {
          total,
          page,
          limit,
          totalPages
        }
      };
    } catch (error: any) {
      console.error("[AuditService] Failed to query audit logs:", error);
      return {
        logs: [],
        pagination: {
          total: 0,
          page: 1,
          limit: 20,
          totalPages: 1
        }
      };
    }
  }

  /**
   * Retrieves single audit log entry by ID.
   */
  getLogById(id: string): AuditLogRecord | null {
    try {
      const stmt = this.db.prepare("SELECT * FROM audit_logs WHERE id = ?");
      const row = stmt.get(id);
      if (!row) return null;

      return {
        id: row.id,
        actor: row.actor,
        action: row.action,
        entity_type: row.entity_type,
        entity_id: row.entity_id,
        old_value: row.old_value ? safeJsonParse(row.old_value) : null,
        new_value: row.new_value ? safeJsonParse(row.new_value) : null,
        metadata: row.metadata ? safeJsonParse(row.metadata) : null,
        timestamp: row.timestamp,
        created_at: row.created_at
      };
    } catch (error) {
      console.error(`[AuditService] Failed to retrieve audit log [${id}]:`, error);
      return null;
    }
  }
}

function safeJsonParse(str: string): any {
  try {
    return JSON.parse(str);
  } catch {
    return str;
  }
}
