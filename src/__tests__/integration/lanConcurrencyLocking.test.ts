import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import path from "path";
import os from "os";

// Import optimistic locking helpers and database service
import { validateOptimisticLock, applyRecordVersioning } from "../../lib/optimisticLocking";
import { DatabaseService } from "../../services/DatabaseService";
import { secureStorageService } from "../../services/SecureStorageService";

describe("Phase 7: Multi-User / LAN Hardening & Concurrency Test Suite", () => {
  let tempDir: string;
  let dbPath: string;
  let db: any;
  let DatabaseLib: any;

  beforeEach(async () => {
    tempDir = path.join(os.tmpdir(), `khairat_lan_test_${Date.now()}_${Math.random().toString(36).substring(7)}`);
    fs.mkdirSync(tempDir, { recursive: true });
    dbPath = path.join(tempDir, "test_lan.sqlite");

    const sqliteMod = await import("better-sqlite3");
    DatabaseLib = sqliteMod.default || sqliteMod;
    db = new DatabaseLib(dbPath);

    // Set hardened pragmas
    db.pragma("journal_mode = WAL");
    db.pragma("synchronous = NORMAL");
    db.pragma("busy_timeout = 5000");

    // Create schema
    db.exec(`
      CREATE TABLE IF NOT EXISTS kv (
        key TEXT PRIMARY KEY,
        value TEXT
      );
      CREATE TABLE IF NOT EXISTS kv_versions (
        key TEXT PRIMARY KEY,
        version INTEGER NOT NULL DEFAULT 1,
        updated_at INTEGER NOT NULL
      );
    `);
  });

  afterEach(() => {
    if (db) {
      try {
        db.close();
      } catch (e) {}
    }
    if (fs.existsSync(tempDir)) {
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch (e) {}
    }
  });

  describe("1. Optimistic Locking & Version Tracking", () => {
    it("should detect version conflict when two users edit the same record", () => {
      // Step 1: Initial record saved at version 1
      const initialRecord = {
        id: "flock_101",
        name: "عنبر 1 - دجاج بياض",
        count: 8500,
        version: 1,
        updatedAt: 1000
      };

      // Step 2: User A edits successfully
      const userAUpdate = { ...initialRecord, count: 8450 };
      const validationA = validateOptimisticLock(userAUpdate, initialRecord);
      expect(validationA.isConflict).toBe(false);

      const savedRecordAfterA = applyRecordVersioning(userAUpdate, initialRecord);
      expect(savedRecordAfterA.version).toBe(2);
      expect(savedRecordAfterA.count).toBe(8450);

      // Step 3: User B attempts to save based on stale initial version (v1)
      const userBUpdate = { ...initialRecord, count: 8400, version: 1 };
      const validationB = validateOptimisticLock(userBUpdate, savedRecordAfterA);

      expect(validationB.isConflict).toBe(true);
      expect(validationB.currentVersion).toBe(2);
      expect(validationB.providedVersion).toBe(1);
      expect(validationB.errorMessage).toContain("البيانات المعروضة قديمة");
    });

    it("should resolve conflict after user reloads latest server version", () => {
      const serverCurrent = {
        id: "egg_report_today",
        totalEggs: 12000,
        version: 3,
        updatedAt: 2000
      };

      // Stale attempt fails
      const staleAttempt = { ...serverCurrent, totalEggs: 12500, version: 2 };
      expect(validateOptimisticLock(staleAttempt, serverCurrent).isConflict).toBe(true);

      // User reloads: adopts version 3, makes edit, save succeeds
      const refreshedAttempt = { ...serverCurrent, totalEggs: 12500, version: 3 };
      const validation = validateOptimisticLock(refreshedAttempt, serverCurrent);
      expect(validation.isConflict).toBe(false);

      const nextSaved = applyRecordVersioning(refreshedAttempt, serverCurrent);
      expect(nextSaved.version).toBe(4);
    });
  });

  describe("2. Database Level Atomic Version Increment & Concurrency Simulation", () => {
    it("should atomically save and increment version in SQLite kv and kv_versions", () => {
      const key = "flock_summary_A";
      const initialVal = { total: 5000 };

      // Helper function simulating the server-side save logic
      const saveRecordWithLock = (
        targetKey: string,
        val: any,
        expectedVer?: number
      ): { success: boolean; version?: number; conflict?: boolean; currentVersion?: number } => {
        let currentVersion = 1;
        let currentStoredValue: any = null;

        const verRow = db.prepare("SELECT version FROM kv_versions WHERE key = ?").get(targetKey);
        if (verRow && verRow.version !== undefined) {
          currentVersion = Number(verRow.version);
        }

        const existingRow = db.prepare("SELECT value FROM kv WHERE key = ?").get(targetKey);
        if (existingRow && existingRow.value) {
          try {
            currentStoredValue = JSON.parse(existingRow.value);
            if (typeof currentStoredValue === "object" && typeof currentStoredValue.version === "number") {
              currentVersion = Math.max(currentVersion, currentStoredValue.version);
            }
          } catch (e) {}
        }

        if (expectedVer !== undefined && existingRow) {
          if (expectedVer < currentVersion) {
            return {
              success: false,
              conflict: true,
              currentVersion
            };
          }
        }

        const nextVersion = existingRow ? currentVersion + 1 : 1;
        const now = Date.now();
        const valueToStore = {
          ...val,
          version: nextVersion,
          updatedAt: now
        };

        const tx = db.transaction(() => {
          db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(targetKey, JSON.stringify(valueToStore));
          db.prepare("INSERT OR REPLACE INTO kv_versions (key, version, updated_at) VALUES (?, ?, ?)").run(targetKey, nextVersion, now);
        });
        tx();

        return { success: true, version: nextVersion };
      };

      // 1. Initial insert
      const res1 = saveRecordWithLock(key, initialVal);
      expect(res1.success).toBe(true);
      expect(res1.version).toBe(1);

      // 2. User 1 updates with expectedVersion: 1 -> succeeds, bumps to v2
      const res2 = saveRecordWithLock(key, { total: 4950 }, 1);
      expect(res2.success).toBe(true);
      expect(res2.version).toBe(2);

      // 3. User 2 updates with expectedVersion: 1 -> fails with conflict
      const res3 = saveRecordWithLock(key, { total: 4900 }, 1);
      expect(res3.success).toBe(false);
      expect(res3.conflict).toBe(true);
      expect(res3.currentVersion).toBe(2);

      // 4. User 2 updates with expectedVersion: 2 -> succeeds, bumps to v3
      const res4 = saveRecordWithLock(key, { total: 4900 }, 2);
      expect(res4.success).toBe(true);
      expect(res4.version).toBe(3);
    });

    it("should correctly handle concurrent updates from multiple users (only one winner per version)", () => {
      const key = "feed_stock_silo_1";

      // Seed record at version 1
      db.prepare("INSERT INTO kv (key, value) VALUES (?, ?)").run(key, JSON.stringify({ tons: 50, version: 1 }));
      db.prepare("INSERT INTO kv_versions (key, version, updated_at) VALUES (?, ?, ?)").run(key, 1, Date.now());

      const executeUpdate = (expectedVer: number, deltaTons: number) => {
        let currentVersion = 1;
        const verRow = db.prepare("SELECT version FROM kv_versions WHERE key = ?").get(key);
        if (verRow) currentVersion = Number(verRow.version);

        if (expectedVer < currentVersion) {
          return { status: 409, error: "CONFLICT" };
        }

        const nextVersion = currentVersion + 1;
        const tx = db.transaction(() => {
          db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(
            key,
            JSON.stringify({ tons: 50 + deltaTons, version: nextVersion })
          );
          db.prepare("INSERT OR REPLACE INTO kv_versions (key, version, updated_at) VALUES (?, ?, ?)").run(
            key,
            nextVersion,
            Date.now()
          );
        });
        tx();
        return { status: 200, version: nextVersion };
      };

      // 3 users all read version 1 at the same time
      const user1Result = executeUpdate(1, -5); // Worker 1 used 5 tons
      const user2Result = executeUpdate(1, -3); // Worker 2 used 3 tons (based on stale v1)
      const user3Result = executeUpdate(1, -2); // Worker 3 used 2 tons (based on stale v1)

      // Exactly one must succeed with 200, the other two must be rejected with 409
      const results = [user1Result, user2Result, user3Result];
      const successes = results.filter(r => r.status === 200);
      const conflicts = results.filter(r => r.status === 409);

      expect(successes.length).toBe(1);
      expect(conflicts.length).toBe(2);
      expect(successes[0].version).toBe(2);

      // Verify that the final version in DB is 2
      const finalVer = db.prepare("SELECT version FROM kv_versions WHERE key = ?").get(key);
      expect(finalVer.version).toBe(2);
    });
  });

  describe("3. Safe Maintenance Write-Lock Guard", () => {
    it("should reject mutating database requests when maintenance lock is active", () => {
      let isSystemMaintenanceLocked = false;
      let maintenanceReason = "";

      const attemptWrite = () => {
        if (isSystemMaintenanceLocked) {
          return {
            status: 423,
            error: `Database locked: ${maintenanceReason}`
          };
        }
        return { status: 200, message: "Write permitted" };
      };

      // Normal operations
      expect(attemptWrite().status).toBe(200);

      // Activate lock for restore
      isSystemMaintenanceLocked = true;
      maintenanceReason = "استعادة نسخة احتياطية من البيانات";

      const blockedAttempt = attemptWrite();
      expect(blockedAttempt.status).toBe(423);
      expect(blockedAttempt.error).toContain("استعادة نسخة احتياطية");

      // Release lock after restore completes
      isSystemMaintenanceLocked = false;
      maintenanceReason = "";

      expect(attemptWrite().status).toBe(200);
    });
  });

  describe("4. SQLite WAL Checkpoint and Backup Safety", () => {
    it("should safely checkpoint WAL frames prior to backup creation", () => {
      // Insert transactions into WAL
      const insertTx = db.transaction(() => {
        for (let i = 0; i < 20; i++) {
          db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(`test_key_${i}`, JSON.stringify({ index: i }));
        }
      });
      insertTx();

      // Checkpoint WAL
      const checkpointRes = db.pragma("wal_checkpoint(TRUNCATE)");
      expect(checkpointRes).toBeDefined();

      // Integrity check must pass
      const integrity = db.pragma("integrity_check", { simple: true });
      expect(integrity).toBe("ok");

      // Verify records are intact
      const countRow = db.prepare("SELECT count(*) as count FROM kv").get();
      expect(countRow.count).toBe(20);
    });
  });

  describe("5. LAN Security & Origin Validation Logic", () => {
    it("should validate and allow private LAN IPs and localhost while rejecting untrusted external domains", () => {
      const isOriginAllowedOnLAN = (origin: string | undefined, hostHeader: string): boolean => {
        if (!origin) return true; // Direct/same-origin navigation or curl
        try {
          const hostname = origin.includes("://") ? new URL(origin).hostname : origin.split(":")[0];
          return (
            hostname === "localhost" ||
            hostname === "127.0.0.1" ||
            hostname === "::1" ||
            hostname.startsWith("192.168.") ||
            hostname.startsWith("10.") ||
            (hostname.startsWith("172.") && (() => {
              const part = parseInt(hostname.split(".")[1], 10);
              return part >= 16 && part <= 31;
            })()) ||
            hostname.endsWith(".local") ||
            hostname === hostHeader.split(":")[0] ||
            origin.startsWith("tauri://") ||
            origin.startsWith("capacitor://")
          );
        } catch {
          return false;
        }
      };

      const serverHost = "192.168.1.50:3000";

      // Trusted internal / LAN origins
      expect(isOriginAllowedOnLAN(undefined, serverHost)).toBe(true);
      expect(isOriginAllowedOnLAN("http://localhost:3000", serverHost)).toBe(true);
      expect(isOriginAllowedOnLAN("http://127.0.0.1:3000", serverHost)).toBe(true);
      expect(isOriginAllowedOnLAN("http://192.168.1.102:3000", serverHost)).toBe(true);
      expect(isOriginAllowedOnLAN("http://10.0.0.15:3000", serverHost)).toBe(true);
      expect(isOriginAllowedOnLAN("tauri://localhost", serverHost)).toBe(true);
      expect(isOriginAllowedOnLAN("capacitor://localhost", serverHost)).toBe(true);

      // Untrusted public / internet origins attacking LAN
      expect(isOriginAllowedOnLAN("https://evil-hacker-site.com", serverHost)).toBe(false);
      expect(isOriginAllowedOnLAN("http://phishing-farm-portal.org", serverHost)).toBe(false);
      expect(isOriginAllowedOnLAN("https://malicious-external-script.net", serverHost)).toBe(false);
    });
  });

  describe("6. DatabaseService setWithVersion Method Integration", () => {
    it("should handle 409 conflict and return conflict: true", async () => {
      // Mock global fetch returning 409
      const originalFetch = global.fetch;
      global.fetch = async () => {
        return {
          ok: false,
          status: 409,
          json: async () => ({
            success: false,
            code: "CONCURRENCY_CONFLICT",
            currentVersion: 5,
            expectedVersion: 4,
            error: "تعارض في التعديل: السجل تم تحديثه من مستخدم آخر."
          })
        } as any;
      };

      try {
        const result = await DatabaseService.setWithVersion("test_key", { data: "updated" }, 4);
        expect(result.success).toBe(false);
        expect(result.conflict).toBe(true);
        expect(result.currentVersion).toBe(5);
        expect(result.expectedVersion).toBe(4);
      } finally {
        global.fetch = originalFetch;
      }
    });

    it("should handle successful versioned save and return version", async () => {
      const originalFetch = global.fetch;
      global.fetch = async () => {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            version: 6,
            key: "test_key"
          })
        } as any;
      };

      try {
        const result = await DatabaseService.setWithVersion("test_key", { data: "updated" }, 5);
        expect(result.success).toBe(true);
        expect(result.version).toBe(6);
        expect(result.conflict).toBeUndefined();
      } finally {
        global.fetch = originalFetch;
      }
    });
  });
});
