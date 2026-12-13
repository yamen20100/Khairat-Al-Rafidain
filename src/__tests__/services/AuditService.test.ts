import { describe, it, expect, beforeEach, afterEach } from "vitest";
import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import os from "os";
import { AuditService, redactSensitiveData } from "../../server/services/AuditService";
import { DatabaseMigrator } from "../../server/db/migrator";
import { ALL_MIGRATIONS } from "../../server/db/migrations";

describe("Enterprise Audit Trail & Logging Suite", () => {
  let tempDir: string;
  let dbPath: string;
  let db: any;
  let auditService: AuditService;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "khairat_audit_test_"));
    dbPath = path.join(tempDir, "audit_test.sqlite");
    db = new Database(dbPath);

    // Apply migrations up to migration 004
    const migrator = new DatabaseMigrator(ALL_MIGRATIONS);
    await migrator.runMigrations(db, { dbPath, backupDir: path.join(tempDir, "backups") });

    auditService = new AuditService(db);
  });

  afterEach(() => {
    try {
      if (db) db.close();
      if (fs.existsSync(tempDir)) {
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    } catch {
      // Cleanup safety
    }
  });

  describe("1. Redaction of Sensitive Data", () => {
    it("should redact passwords, pins, tokens, and api keys from objects", () => {
      const sensitiveInput = {
        username: "admin_khairat",
        password: "SuperSecretPassword123!",
        pin: "4321",
        api_token: "tok_live_abcdef123456",
        encryptionKey: "aes-256-gcm-secret-key",
        config: {
          telegramBotToken: "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11",
          safeSetting: "enabled",
          nestedSecrets: {
            masterKey: "should_be_hidden",
            normalField: 42
          }
        }
      };

      const cleansed = redactSensitiveData(sensitiveInput);

      expect(cleansed.username).toBe("admin_khairat");
      expect(cleansed.password).toBe("[REDACTED]");
      expect(cleansed.pin).toBe("[REDACTED]");
      expect(cleansed.api_token).toBe("[REDACTED]");
      expect(cleansed.encryptionKey).toBe("[REDACTED]");
      expect(cleansed.config.telegramBotToken).toBe("[REDACTED]");
      expect(cleansed.config.safeSetting).toBe("enabled");
      expect(cleansed.config.nestedSecrets.masterKey).toBe("[REDACTED]");
      expect(cleansed.config.nestedSecrets.normalField).toBe(42);
    });

    it("should handle arrays and null/undefined values safely", () => {
      expect(redactSensitiveData(null)).toBe(null);
      expect(redactSensitiveData(undefined)).toBe(undefined);
      expect(redactSensitiveData("simple string")).toBe("simple string");

      const arrayInput = [
        { secret: "hidden", id: 1 },
        { name: "normal", pin: "9999" }
      ];
      const cleansedArray = redactSensitiveData(arrayInput);
      expect(cleansedArray[0].secret).toBe("[REDACTED]");
      expect(cleansedArray[0].id).toBe(1);
      expect(cleansedArray[1].pin).toBe("[REDACTED]");
      expect(cleansedArray[1].name).toBe("normal");
    });
  });

  describe("2. Recording Audit Log Events", () => {
    it("should successfully record a sensitive action into audit_logs table", () => {
      const logResult = auditService.log({
        actor: "supervisor_ali",
        action: "flock_action",
        entity_type: "flocks",
        entity_id: "flock_hall_1",
        old_value: { current_count: 8500 },
        new_value: { current_count: 8430, mortality: 70 },
        metadata: { clientIp: "192.168.1.50", reason: "Daily mortality registration" }
      });

      expect(logResult.success).toBe(true);
      expect(logResult.id).toBeDefined();

      const retrieved = auditService.getLogById(logResult.id!);
      expect(retrieved).not.toBeNull();
      expect(retrieved!.actor).toBe("supervisor_ali");
      expect(retrieved!.action).toBe("flock_action");
      expect(retrieved!.entity_type).toBe("flocks");
      expect(retrieved!.entity_id).toBe("flock_hall_1");
      expect(retrieved!.old_value).toEqual({ current_count: 8500 });
      expect(retrieved!.new_value).toEqual({ current_count: 8430, mortality: 70 });
      expect(retrieved!.metadata.reason).toBe("Daily mortality registration");
    });

    it("should automatically redact secrets when recording an event", () => {
      const logResult = auditService.log({
        actor: "admin",
        action: "password_change",
        entity_type: "auth",
        entity_id: "manager",
        old_value: { password: "OldPlainPassword1!" },
        new_value: { password: "NewSecretPassword2@" },
        metadata: { token: "auth_token_xyz" }
      });

      expect(logResult.success).toBe(true);

      const retrieved = auditService.getLogById(logResult.id!);
      expect(retrieved).not.toBeNull();
      expect(retrieved!.old_value.password).toBe("[REDACTED]");
      expect(retrieved!.new_value.password).toBe("[REDACTED]");
      expect(retrieved!.metadata.token).toBe("[REDACTED]");
    });
  });

  describe("3. Immutability & Append-Only Enforcement via SQL Triggers", () => {
    it("should REJECT direct SQL UPDATE operations on audit_logs with security error", () => {
      const logResult = auditService.log({
        actor: "worker_hassan",
        action: "egg_grading",
        entity_type: "eggs",
        new_value: { cartons: 120 }
      });
      expect(logResult.success).toBe(true);

      // Attempt to tamper/update the record directly
      expect(() => {
        db.prepare("UPDATE audit_logs SET actor = 'tampered_actor' WHERE id = ?").run(logResult.id);
      }).toThrow(/Audit logs are immutable/i);

      // Verify the record remained unchanged
      const retrieved = auditService.getLogById(logResult.id!);
      expect(retrieved!.actor).toBe("worker_hassan");
    });

    it("should REJECT direct SQL DELETE operations on audit_logs with security error", () => {
      const logResult = auditService.log({
        actor: "admin",
        action: "backup",
        entity_type: "backup",
        metadata: { backupPath: "/backups/test.sqlite" }
      });
      expect(logResult.success).toBe(true);

      // Attempt to delete the record
      expect(() => {
        db.prepare("DELETE FROM audit_logs WHERE id = ?").run(logResult.id);
      }).toThrow(/Audit logs are strictly append-only/i);

      // Verify record still exists
      const retrieved = auditService.getLogById(logResult.id!);
      expect(retrieved).not.toBeNull();
    });
  });

  describe("4. Filtering, Searching and Pagination", () => {
    beforeEach(() => {
      // Seed audit records
      auditService.log({
        actor: "user_a",
        action: "create",
        entity_type: "flocks",
        entity_id: "1",
        timestamp: "2026-09-01T10:00:00.000Z"
      });
      auditService.log({
        actor: "user_b",
        action: "update",
        entity_type: "flocks",
        entity_id: "1",
        timestamp: "2026-09-02T10:00:00.000Z"
      });
      auditService.log({
        actor: "user_a",
        action: "create",
        entity_type: "feed",
        entity_id: "batch_40",
        timestamp: "2026-09-03T10:00:00.000Z"
      });
      auditService.log({
        actor: "admin",
        action: "login",
        entity_type: "auth",
        timestamp: "2026-09-04T10:00:00.000Z"
      });
      auditService.log({
        actor: "admin",
        action: "backup",
        entity_type: "backup",
        timestamp: "2026-09-05T10:00:00.000Z"
      });
    });

    it("should filter logs by entity_type", () => {
      const result = auditService.queryLogs({ entity_type: "flocks" });
      expect(result.pagination.total).toBe(2);
      expect(result.logs.every((l) => l.entity_type === "flocks")).toBe(true);
    });

    it("should filter logs by actor", () => {
      const result = auditService.queryLogs({ actor: "admin" });
      expect(result.pagination.total).toBe(2);
      expect(result.logs.every((l) => l.actor === "admin")).toBe(true);
    });

    it("should filter logs by date range", () => {
      const result = auditService.queryLogs({
        from_date: "2026-09-02T00:00:00.000Z",
        to_date: "2026-09-04T23:59:59.999Z"
      });
      expect(result.pagination.total).toBe(3);
    });

    it("should paginate logs accurately", () => {
      const page1 = auditService.queryLogs({ limit: 2, page: 1, sortOrder: "ASC" });
      expect(page1.logs.length).toBe(2);
      expect(page1.pagination.totalPages).toBe(3);
      expect(page1.logs[0].timestamp).toBe("2026-09-01T10:00:00.000Z");

      const page2 = auditService.queryLogs({ limit: 2, page: 2, sortOrder: "ASC" });
      expect(page2.logs.length).toBe(2);
      expect(page2.logs[0].timestamp).toBe("2026-09-03T10:00:00.000Z");
    });
  });

  describe("5. Non-Blocking / Resilient Logging", () => {
    it("should not throw or crash when database encounters an issue", () => {
      const brokenService = new AuditService(null);
      const result = brokenService.log({
        actor: "test",
        action: "test",
        entity_type: "test"
      });

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });
});
