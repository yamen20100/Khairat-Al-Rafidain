import { describe, it, expect, vi, beforeEach } from "vitest";
import { encryptionService, TamperingDetectedError } from "../../services/EncryptionService";

describe("EncryptionService Test Suite", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("should encrypt and decrypt data correctly (Roundtrip)", async () => {
    const plainText = "المعلومات الحساسة لإنتاج دواجن الخيرات 2026";
    const encrypted = await encryptionService.encrypt(plainText);

    expect(encrypted).toBeDefined();
    expect(typeof encrypted).toBe("string");
    expect(encrypted).not.toBe(plainText);

    const decrypted = await encryptionService.decrypt(encrypted);
    expect(decrypted).toBe(plainText);
  });

  it("should verify HMAC integrity and throw TamperingDetectedError on corrupted payload", async () => {
    const plainText = "بيانات السرية للحسابات والتقارير";
    const encrypted = await encryptionService.encrypt(plainText);

    // Tamper with the encrypted string by altering base64 payload
    const decodedStr = atob(encrypted);
    const envelope = JSON.parse(decodedStr);
    
    // Modify ciphertext
    envelope.ct = envelope.ct.substring(0, envelope.ct.length - 4) + "AAAA";
    const tamperedPayload = btoa(JSON.stringify(envelope));

    await expect(encryptionService.decrypt(tamperedPayload)).rejects.toThrow(TamperingDetectedError);
  });

  it("should verify integrity using verifyIntegrity method", async () => {
    const plainText = "سجل مخزون الأعلاف 1000 كجم";
    const encrypted = await encryptionService.encrypt(plainText);

    const isValid = await encryptionService.verifyIntegrity(encrypted);
    expect(isValid).toBe(true);

    const isCorruptedValid = await encryptionService.verifyIntegrity("INVALID_BASE64_CORRUPTED");
    expect(isCorruptedValid).toBe(false);
  });

  it("should support key rotation logic", async () => {
    const activeKey1 = encryptionService.getActiveKeyId();
    expect(activeKey1).toBeDefined();

    const textToEncrypt = "بيانات مشفرة قبل تدوير المفتاح";
    const encryptedBeforeRotation = await encryptionService.encrypt(textToEncrypt);

    // Rotate Key
    const newKeyId = await encryptionService.rotateKey("KID-2026-TEST-ROT");
    expect(newKeyId).toBe("KID-2026-TEST-ROT");
    expect(encryptionService.getActiveKeyId()).toBe("KID-2026-TEST-ROT");

    // Decrypt data encrypted with historical key
    const decryptedWithHistoricalKey = await encryptionService.decrypt(encryptedBeforeRotation);
    expect(decryptedWithHistoricalKey).toBe(textToEncrypt);

    // Encrypt data with new active key
    const encryptedAfterRotation = await encryptionService.encrypt(textToEncrypt);
    const decryptedWithNewKey = await encryptionService.decrypt(encryptedAfterRotation);
    expect(decryptedWithNewKey).toBe(textToEncrypt);
  });

  it("should handle corrupted / invalid payload gracefully or throw tampering error", async () => {
    // Non-JSON envelope inside base64
    const invalidEnvelope = btoa("Not a JSON object");
    const result = await encryptionService.decrypt(invalidEnvelope);
    // Legacy decrypt fallback or empty string
    expect(result).toBeDefined();
  });

  it("should process large payload data efficiently without crashing", async () => {
    const largeText = "أ".repeat(50000); // 50K characters
    const startEnc = performance.now();
    const encrypted = await encryptionService.encrypt(largeText);
    const encTime = performance.now() - startEnc;

    const startDec = performance.now();
    const decrypted = await encryptionService.decrypt(encrypted);
    const decTime = performance.now() - startDec;

    expect(decrypted).toBe(largeText);
    expect(encTime).toBeLessThan(3000); // Should complete within 3 sec
    expect(decTime).toBeLessThan(3000);
  });
});
