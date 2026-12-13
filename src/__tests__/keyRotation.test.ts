import { describe, it, expect } from "vitest";
import { encryptionService, EncryptedEnvelope } from "../services/EncryptionService";
import { SECURITY_CONFIG } from "../security-config";

describe("Key Rotation Mechanism Suite", () => {
  it("should attach keyId to encrypted payload envelope", async () => {
    const plainText = "Sensitivity Test Payload 2026";
    const encrypted = await encryptionService.encrypt(plainText);

    const decoded = atob(encrypted);
    const envelope = JSON.parse(decoded) as EncryptedEnvelope;

    expect(envelope.keyId).toBeDefined();
    expect(typeof envelope.keyId).toBe("string");
    expect(envelope.keyId.length).toBeGreaterThan(0);
  });

  it("should successfully rotate key and decrypt old data with historical keys", async () => {
    const originalText = "Legacy Data Encrypted Under Key 1";
    
    // Encrypt with initial key
    const initialKeyId = encryptionService.getActiveKeyId();
    const encryptedData = await encryptionService.encrypt(originalText);

    // Rotate key
    const newKeyId = await encryptionService.rotateKey();
    expect(newKeyId).not.toBe(initialKeyId);
    expect(encryptionService.getActiveKeyId()).toBe(newKeyId);

    // Historical keys should retain initialKeyId
    const historicalKeys = encryptionService.getHistoricalKeys();
    expect(historicalKeys.some((k) => k.keyId === initialKeyId)).toBe(true);

    // Decrypt data encrypted with older key using historical key lookup
    const decryptedData = await encryptionService.decrypt(encryptedData);
    expect(decryptedData).toBe(originalText);
  });

  it("should maintain at least the last 3-5 keys in historical key list", async () => {
    const initialKey = encryptionService.getActiveKeyId();

    // Rotate multiple times
    for (let i = 0; i < 4; i++) {
      await encryptionService.rotateKey();
    }

    const historicalKeys = encryptionService.getHistoricalKeys();
    expect(historicalKeys.length).toBeGreaterThanOrEqual(3);
    expect(historicalKeys.length).toBeLessThanOrEqual(SECURITY_CONFIG.KEY_HISTORY_LIMIT || 5);
  });

  it("should correctly identify when key rotation is needed for older payloads", async () => {
    const payload = await encryptionService.encrypt("Sample Payload for Rotation Check");
    
    // Initially false because it matches active keyId
    expect(encryptionService.isKeyRotationNeeded(payload)).toBe(false);

    // After key rotation, payload needs rotation
    await encryptionService.rotateKey();
    expect(encryptionService.isKeyRotationNeeded(payload)).toBe(true);
  });
});
