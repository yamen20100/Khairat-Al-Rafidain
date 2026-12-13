import { describe, it, expect } from "vitest";
import {
  validateEggSortingData,
  validateDailyJointData,
  validateFeedInventoryData,
  computeDataChecksum,
  verifyDataIntegrity,
  sanitizeDataInput,
  detectDuplicateEntries,
  validateBackupPayload,
} from "../lib/validators";

describe("Validators Utility Suite", () => {
  describe("Data Integrity & Checksum Engine", () => {
    it("should compute deterministic checksum for objects", () => {
      const obj1 = { date: "2026-08-08", farmId: "1", deaths: 5 };
      const obj2 = { deaths: 5, farmId: "1", date: "2026-08-08" };
      
      const checksum1 = computeDataChecksum(obj1);
      const checksum2 = computeDataChecksum(obj2);

      expect(checksum1).toBe(checksum2);
      expect(checksum1.startsWith("kf_")).toBe(true);
    });

    it("should verify valid checksum and detect tampered payloads", () => {
      const payload = { date: "2026-08-08", value: 100 };
      const validChecksum = computeDataChecksum(payload);

      const validVerification = verifyDataIntegrity(payload, validChecksum);
      expect(validVerification.isValid).toBe(true);

      const tamperedPayload = { date: "2026-08-08", value: 999 };
      const invalidVerification = verifyDataIntegrity(tamperedPayload, validChecksum);
      expect(invalidVerification.isValid).toBe(false);
    });

    it("should sanitize whitespace and invalid numbers", () => {
      const rawInput = {
        name: "  خيرات الرافدين  ",
        count: NaN,
        nested: { label: "  مزرعة 1 " },
      };
      const sanitized = sanitizeDataInput(rawInput);
      expect(sanitized.name).toBe("خيرات الرافدين");
      expect(sanitized.count).toBe(0);
      expect(sanitized.nested.label).toBe("مزرعة 1");
    });

    it("should detect duplicate report entries", () => {
      const existing = [{ date: "2026-08-08", farmId: "1", deaths: 10 }];
      const duplicatePayload = { date: "2026-08-08", farmId: "1", deaths: 10 };
      const uniquePayload = { date: "2026-08-08", farmId: "1", deaths: 25 };

      const dupResult = detectDuplicateEntries(duplicatePayload, existing);
      expect(dupResult.isDuplicate).toBe(true);

      const uniqueResult = detectDuplicateEntries(uniquePayload, existing);
      expect(uniqueResult.isDuplicate).toBe(false);
    });

    it("should validate backup JSON payloads", () => {
      const invalidBackup = validateBackupPayload({});
      expect(invalidBackup.isValid).toBe(false);

      const validBackup = validateBackupPayload({
        version: "1.0",
        exportDate: "2026-08-08",
        reports: [],
      });
      expect(validBackup.isValid).toBe(true);
    });
  });

  describe("validateEggSortingData", () => {
    it("should return invalid when date is missing", () => {
      const result = validateEggSortingData({});
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain("التاريخ مطلوب لفرز البيض");
    });

    it("should return invalid when date format is wrong", () => {
      const result = validateEggSortingData({ date: "08-08-2026" });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain("صيغة التاريخ غير صحيحة، يجب أن تكون YYYY-MM-DD");
    });

    it("should validate hall egg counts within normal limits", () => {
      const result = validateEggSortingData({
        date: "2026-08-08",
        hall1: [{ floor: "1", red: 100, pale: 50, rough: 10, broken: 2, dirty: 5, damaged: 1 }],
        hall2: [{ floor: "1", red: 120, pale: 60, rough: 15, broken: 3, dirty: 4, damaged: 2 }],
      });
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it("should reject negative or extreme egg quantities", () => {
      const result = validateEggSortingData({
        date: "2026-08-08",
        hall1: [{ floor: "1", red: 200000, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 }],
        hall2: [{ floor: "1", red: 10, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 }],
      });
      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.includes("خارج النطاق المنطقي"))).toBe(true);
    });
  });

  describe("validateDailyJointData", () => {
    it("should validate a correct daily report payload", () => {
      const result = validateDailyJointData({
        date: "2026-08-08",
        farmId: "1",
        birdsStart: 25000,
        deaths: 5,
        feedConsumed: 3200,
        tempMax: 28,
        humidity: 55,
      });
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it("should reject invalid farmId or excessive deaths", () => {
      const result = validateDailyJointData({
        date: "2026-08-08",
        farmId: "3" as any,
        birdsStart: 1000,
        deaths: 1500,
      });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain("تحديد رقم القاعة (1 أو 2) مطلوب");
      expect(result.errors).toContain("عدد النفوق اليومي غير منطقي أو يتجاوز الإجمالي");
    });
  });

  describe("validateFeedInventoryData", () => {
    it("should require monthName for feed inventory", () => {
      const invalidResult = validateFeedInventoryData({});
      expect(invalidResult.isValid).toBe(false);

      const validResult = validateFeedInventoryData({ monthName: "أغسطس 2026" });
      expect(validResult.isValid).toBe(true);
    });
  });
});

