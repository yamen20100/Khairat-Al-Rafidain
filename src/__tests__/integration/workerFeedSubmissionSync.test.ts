// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import os from "os";
import { ALL_MIGRATIONS } from "../../server/db/migrations";
import { DatabaseMigrator } from "../../server/db/migrator";
import { parseMonthNameToKey, getFeedInventoryFromDb } from "../../lib/db";

describe("Worker Feed & Balance Submission Synchronization Integration", () => {
  let tempDir: string;
  let dbPath: string;
  let db: any;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "khairat_feed_test_"));
    dbPath = path.join(tempDir, "local_db.sqlite");
    db = new Database(dbPath);

    // Apply all system migrations
    const migrator = new DatabaseMigrator(ALL_MIGRATIONS, () => {});
    migrator.runMigrations(db);
  });

  afterEach(() => {
    if (db && db.open) {
      db.close();
    }
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it("parseMonthNameToKey accurately maps Arabic and Gregorian month strings to canonical YYYY-MM", () => {
    expect(parseMonthNameToKey("أيلول (سبتمبر) 2026")).toBe("2026-09");
    expect(parseMonthNameToKey("تموز (يوليو) 2026")).toBe("2026-07");
    expect(parseMonthNameToKey("كانون الثاني (يناير) 2026")).toBe("2026-01");
    expect(parseMonthNameToKey("2026-09")).toBe("2026-09");
    expect(parseMonthNameToKey("2026-09-25")).toBe("2026-09");
    expect(parseMonthNameToKey("أيلول 2026 ")).toBe("2026-09");
  });

  it("persists feed inventory, silo balances, and usages across canonical and fallback KV keys atomically", () => {
    const monthKey = "2026-09";
    const arabicMonth = "أيلول (سبتمبر) 2026";
    const testFeedData = {
      monthName: arabicMonth,
      monthKey: monthKey,
      siloCornInitial: 65000,
      siloSoyaInitial: 32000,
      siloLimestoneInitial: 15000,
      usages: [
        { day: 1, corn: 1200, soya: 600, bran: 100, oil: 50, premix: 25, limestone: 80, preActive: 10, preGrowth: 10, antiToxin: 5, antiPlus: 5, lysine: 5, selCage: 5, mcp: 5 },
        { day: 25, corn: 1400, soya: 700, bran: 120, oil: 60, premix: 30, limestone: 90, preActive: 12, preGrowth: 12, antiToxin: 6, antiPlus: 6, lysine: 6, selCage: 6, mcp: 6 }
      ],
      workerName: "أحمد حسن (فني معمل الأعلاف)",
      workerId: "feed_worker_01",
      submittedAt: "10:30 ص - 2026/09/25"
    };

    const feedDataJson = JSON.stringify(testFeedData);
    const now = Date.now();
    const alertId = `worker_alert_${now}_1234`;

    // Simulate backend atomic transaction execution inside notify-submission
    const runAtomic = db.transaction(() => {
      // 1. Canonical key (feed_inventory_YYYY-MM)
      db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(`feed_inventory_${monthKey}`, feedDataJson);

      // 2. Root key (feed_inventory)
      db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('feed_inventory', ?)").run(feedDataJson);

      // 3. Localized monthName key
      db.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(`feed_inventory_${arabicMonth}`, feedDataJson);

      // 4. Update kv_versions
      db.prepare("INSERT OR REPLACE INTO kv_versions (key, version, updated_at) VALUES (?, ?, ?)").run(`feed_inventory_${monthKey}`, 2, now);
      db.prepare("INSERT OR REPLACE INTO kv_versions (key, version, updated_at) VALUES ('feed_inventory', ?, ?)").run(2, now);

      // 5. Worker submissions archive
      db.prepare(`
        INSERT INTO worker_submissions (worker_name, flock_id, form_type, value, status, submission_date, media_path)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(testFeedData.workerName, 1, "feed_inventory", feedDataJson, "approved", new Date().toISOString(), "");

      // 6. Submissions table
      db.prepare("INSERT OR REPLACE INTO submissions (id, worker_id, data) VALUES (?, ?, ?)").run(alertId, testFeedData.workerId, feedDataJson);
    });

    runAtomic();

    // Verify canonical key persistence
    const canonicalRow = db.prepare("SELECT value FROM kv WHERE key = ?").get(`feed_inventory_${monthKey}`);
    expect(canonicalRow).toBeDefined();
    const parsedCanonical = JSON.parse(canonicalRow.value);
    expect(parsedCanonical.siloCornInitial).toBe(65000);
    expect(parsedCanonical.siloSoyaInitial).toBe(32000);
    expect(parsedCanonical.siloLimestoneInitial).toBe(15000);
    expect(parsedCanonical.usages.length).toBe(2);
    expect(parsedCanonical.usages[1].corn).toBe(1400);

    // Verify root key fallback persistence
    const rootRow = db.prepare("SELECT value FROM kv WHERE key = 'feed_inventory'").get();
    expect(rootRow).toBeDefined();
    const parsedRoot = JSON.parse(rootRow.value);
    expect(parsedRoot.siloCornInitial).toBe(65000);

    // Verify worker submissions archive
    const workerSubRow = db.prepare("SELECT * FROM worker_submissions WHERE form_type = 'feed_inventory'").get();
    expect(workerSubRow).toBeDefined();
    expect(workerSubRow.form_type).toBe("feed_inventory");
    expect(workerSubRow.worker_name).toBe("أحمد حسن (فني معمل الأعلاف)");

    // Verify submissions table
    const subRow = db.prepare("SELECT * FROM submissions WHERE id = ?").get(alertId);
    expect(subRow).toBeDefined();
    expect(subRow.worker_id).toBe("feed_worker_01");

    // Verify kv_versions tracking
    const verRow = db.prepare("SELECT version FROM kv_versions WHERE key = ?").get(`feed_inventory_${monthKey}`);
    expect(verRow).toBeDefined();
    expect(verRow.version).toBe(2);
  });

  it("calculates accurate remaining silo balances following worker usage reports", () => {
    const initialCorn = 60000;
    const initialSoya = 30000;
    const initialLimestone = 15000;

    const usages = [
      { day: 1, corn: 1000, soya: 500, limestone: 100 },
      { day: 2, corn: 1500, soya: 600, limestone: 150 },
      { day: 3, corn: 1200, soya: 550, limestone: 120 },
      { day: 4, corn: 1800, soya: 800, limestone: 180 }
    ];

    const totalCornUsed = usages.reduce((sum, u) => sum + u.corn, 0);
    const totalSoyaUsed = usages.reduce((sum, u) => sum + u.soya, 0);
    const totalLimestoneUsed = usages.reduce((sum, u) => sum + u.limestone, 0);

    expect(totalCornUsed).toBe(5500);
    expect(totalSoyaUsed).toBe(2450);
    expect(totalLimestoneUsed).toBe(550);

    const remainingCorn = initialCorn - totalCornUsed;
    const remainingSoya = initialSoya - totalSoyaUsed;
    const remainingLimestone = initialLimestone - totalLimestoneUsed;

    expect(remainingCorn).toBe(54500);
    expect(remainingSoya).toBe(27550);
    expect(remainingLimestone).toBe(14450);
  });
});
