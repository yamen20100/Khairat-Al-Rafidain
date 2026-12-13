import { describe, it, expect, beforeEach } from "vitest";
import { TamperingDetectionService, tamperingDetectionService } from "../../services/TamperingDetectionService";

describe("TamperingDetectionService Test Suite", () => {
  beforeEach(() => {
    localStorage.clear();
    tamperingDetectionService.clearTamperingAttempts();
  });

  it("should generate SHA-256 async checksum and verify integrity", async () => {
    const data = { dbUser: "admin", role: "superadmin", configVersion: 1 };
    const checksum = await tamperingDetectionService.createChecksum(data);

    expect(checksum).toBeDefined();
    expect(typeof checksum).toBe("string");
    expect(checksum.length).toBeGreaterThan(0);

    const isValid = await tamperingDetectionService.verifyChecksum(data, checksum);
    expect(isValid).toBe(true);

    // Verify modified data fails checksum check
    const tamperedData = { ...data, role: "hacker" };
    const isTamperedValid = await tamperingDetectionService.verifyChecksum(tamperedData, checksum);
    expect(isTamperedValid).toBe(false);
  });

  it("should generate deterministic synchronous checksum fallback via createChecksumSync", () => {
    const sensitiveData = "DatabaseSecretPassword2026";
    const checksumSync1 = tamperingDetectionService.createChecksumSync(sensitiveData);
    const checksumSync2 = tamperingDetectionService.createChecksumSync(sensitiveData);

    expect(checksumSync1).toBe(checksumSync2);
    expect(checksumSync1).toContain("sha256-sync-");

    const modifiedChecksum = tamperingDetectionService.createChecksumSync("DatabaseSecretPassword2026_Modified");
    expect(checksumSync1).not.toBe(modifiedChecksum);
  });

  it("should log tampering attempt with location, timestamp and severity", () => {
    const location = "DatabasePasswords/ProductionDB";
    const details = "SHA-256 hash mismatch detected in DB config credentials";

    const record = tamperingDetectionService.logTamperingAttempt(
      location,
      details,
      new Date(),
      "CRITICAL"
    );

    expect(record.id).toContain("TMP-");
    expect(record.location).toBe(location);
    expect(record.details).toBe(details);
    expect(record.severity).toBe("CRITICAL");

    const attempts = tamperingDetectionService.getTamperingAttempts();
    expect(attempts).toHaveLength(1);
    expect(attempts[0].id).toBe(record.id);
  });

  it("should enforce maximum log limit of 100 entries", () => {
    for (let i = 0; i < 115; i++) {
      tamperingDetectionService.logTamperingAttempt(`Location_${i}`, `Details_${i}`);
    }

    const attempts = tamperingDetectionService.getTamperingAttempts();
    expect(attempts).toHaveLength(100);
    expect(attempts[0].location).toBe("Location_114"); // Most recent entry first
  });

  it("should clear tampering logs cleanly", () => {
    tamperingDetectionService.logTamperingAttempt("Location_A", "Details_A");
    expect(tamperingDetectionService.getTamperingAttempts()).toHaveLength(1);

    tamperingDetectionService.clearTamperingAttempts();
    expect(tamperingDetectionService.getTamperingAttempts()).toHaveLength(0);
  });
});
