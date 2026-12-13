import { describe, it, expect, vi, beforeEach } from "vitest";
import { DatabaseService } from "../../services/DatabaseService";
import { secureStorageService } from "../../services/SecureStorageService";

describe("DatabaseService Test Suite", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("should sanitize strings correctly to prevent injection attacks", () => {
    const maliciousInput = "SELECT * FROM users WHERE '1'='1'; -- DROP TABLE audit_logs;";
    const sanitized = DatabaseService.sanitizeString(maliciousInput);

    expect(sanitized).not.toContain("'");
    expect(sanitized).not.toContain('"');
    expect(sanitized).not.toContain(";");
    expect(sanitized).not.toContain("-");
    expect(sanitized).not.toContain("\\");
    expect(sanitized).toBe("SELECT * FROM users WHERE 1=1  DROP TABLE audit_logs");
  });

  it("should perform set and get operations successfully with server API mock", async () => {
    const key = "egg_sorting_daily_key";
    const value = { totalEggs: 12000, cracked: 45, gradeA: 11500 };

    global.fetch = vi.fn().mockImplementation((url, opts) => {
      if (url.includes("/api/db/save")) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ success: true }),
        });
      }
      if (url.includes("/api/db/get")) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ success: true, value }),
        });
      }
      return Promise.reject(new Error("Unknown route"));
    });

    const setSuccess = await DatabaseService.set(key, value);
    expect(setSuccess).toBe(true);

    const fetchedValue = await DatabaseService.get(key, null);
    expect(fetchedValue).toEqual(value);
  });

  it("should fallback gracefully to secure local storage when network/server fails on get", async () => {
    const key = "local_offline_key";
    const localValue = { offlineData: "Stored Locally" };

    // Set directly in secure storage
    await secureStorageService.setItem(key, localValue);

    // Mock fetch to simulate network connection error
    global.fetch = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));

    const fetchedValue = await DatabaseService.get(key, { default: true });
    expect(fetchedValue).toEqual(localValue);
  });

  it("should save to local secure storage even if server API fetch fails on set", async () => {
    const key = "feed_stock_key";
    const value = { stockTons: 45.5 };

    // Mock server fetch to fail
    global.fetch = vi.fn().mockRejectedValue(new Error("Server connection lost"));

    const setSuccess = await DatabaseService.set(key, value);
    expect(setSuccess).toBe(false); // Server save returned false

    // Verify local secure storage still has the item saved
    const localValue = await secureStorageService.getItem(key, null);
    expect(localValue).toEqual(value);
  });

  it("should return fallback value if both server and local secure storage are empty/failed", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("Network Error"));

    const fallback = { fallback: true };
    const result = await DatabaseService.get("non_existent_key_xyz", fallback);

    expect(result).toEqual(fallback);
  });

  it("should handle large dataset operations with high data integrity", async () => {
    const key = "large_dataset_key";
    const largeRecords = Array.from({ length: 500 }, (_, i) => ({
      id: i,
      name: `Record_${i}`,
      timestamp: Date.now(),
      metrics: [i * 2, i * 3, i * 5],
    }));

    global.fetch = vi.fn().mockImplementation((url) => {
      if (url.includes("/api/db/save")) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ success: true }) });
      }
      if (url.includes("/api/db/get")) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ success: true, value: largeRecords }) });
      }
      return Promise.reject(new Error("Unknown route"));
    });

    const start = performance.now();
    await DatabaseService.set(key, largeRecords);
    const retrieved = await DatabaseService.get(key, []);
    const duration = performance.now() - start;

    expect(retrieved).toHaveLength(500);
    expect(duration).toBeLessThan(2000);
  });
});
