/**
 * Secure Storage Service
 * Extends localStorage with hardware identity checks, automated key rotation,
 * HMAC-based anti-tampering verification, and transparent encryption
 */

import { encryptionService, TamperingDetectedError } from "./EncryptionService";
import { tamperingDetectionService } from "./TamperingDetectionService";
import { SECURITY_FLAGS } from "../security-config";

class SecureStorageService {
  private prefix = "khairat_sec_";
  private checksumPrefix = "khairat_chk_";

  /**
   * Set encrypted item in storage along with SHA-256 checksum
   */
  async setItem(key: string, value: any): Promise<void> {
    try {
      const stringified = typeof value === "string" ? value : JSON.stringify(value);
      const storageKey = `${this.prefix}${key}`;
      const checksumKey = `${this.checksumPrefix}${key}`;

      // Calculate SHA-256 checksum of raw value
      const checksum = await tamperingDetectionService.createChecksum(stringified);

      if (SECURITY_FLAGS.ENCRYPT_LOCAL_STORAGE) {
        const encrypted = await encryptionService.encrypt(stringified);
        localStorage.setItem(storageKey, encrypted);
        localStorage.setItem(checksumKey, checksum);
      } else {
        localStorage.setItem(storageKey, stringified);
        localStorage.setItem(checksumKey, checksum);
      }
    } catch (err) {
      console.error(`⚠️ [SecureStorage]: Error writing key [${key}]`);
    }
  }

  /**
   * Get decrypted item from storage with SHA-256 checksum verification and automatic key rotation
   */
  async getItem<T>(key: string, fallback: T): Promise<T> {
    try {
      const storageKey = `${this.prefix}${key}`;
      const checksumKey = `${this.checksumPrefix}${key}`;
      const raw = localStorage.getItem(storageKey);
      if (!raw) return fallback;

      const expectedChecksum = localStorage.getItem(checksumKey);

      let processed = raw;
      if (SECURITY_FLAGS.ENCRYPT_LOCAL_STORAGE) {
        try {
          processed = await encryptionService.decrypt(raw);
        } catch (err: any) {
          if (err instanceof TamperingDetectedError || err?.name === "TamperingDetectedError") {
            tamperingDetectionService.logTamperingAttempt(
              `SecureStorageService[${key}]`,
              `Tampering detected during decryption: ${err.message}`
            );
            console.warn(
              `🚨 [Security Alert]: Storage item [${key}] appears tampered (Detected at: ${err.timestamp}). Returning safe fallback.`
            );
            return fallback;
          }
          throw err;
        }

        // Verify SHA-256 checksum if available
        if (expectedChecksum) {
          const isValidChecksum = await tamperingDetectionService.verifyChecksum(
            processed,
            expectedChecksum
          );
          if (!isValidChecksum) {
            tamperingDetectionService.logTamperingAttempt(
              `SecureStorageService[${key}]`,
              `SHA-256 Checksum verification failed for item [${key}]`
            );
            console.warn(`🚨 [Security Alert]: Checksum mismatch for storage key [${key}]. Returning fallback.`);
            return fallback;
          }
        }

        // Check if key rotation is required and auto-re-encrypt in background
        if (SECURITY_FLAGS.ENABLE_AUTO_KEY_ROTATION && encryptionService.isKeyRotationNeeded(raw)) {
          this.reEncryptItem(key, processed).catch(() => {});
        }
      }

      try {
        return JSON.parse(processed) as T;
      } catch {
        return processed as unknown as T;
      }
    } catch (err) {
      console.error(`⚠️ [SecureStorage]: Error reading key [${key}]`);
      return fallback;
    }
  }

  /**
   * Background helper to re-encrypt stored key with fresh key version & HMAC
   */
  private async reEncryptItem(key: string, plainValue: string): Promise<void> {
    try {
      const freshEncrypted = await encryptionService.encrypt(plainValue);
      localStorage.setItem(`${this.prefix}${key}`, freshEncrypted);
    } catch {
      // Non-blocking background operation
    }
  }

  /**
   * Batch key rotation for all stored local keys
   */
  async rotateAllStorageKeys(): Promise<{ rotated: number; failed: number }> {
    let rotated = 0;
    let failed = 0;

    const keys = Object.keys(localStorage).filter((k) => k.startsWith(this.prefix));

    for (const fullKey of keys) {
      try {
        const raw = localStorage.getItem(fullKey);
        if (raw && SECURITY_FLAGS.ENCRYPT_LOCAL_STORAGE) {
          const decrypted = await encryptionService.decrypt(raw);
          if (!decrypted || decrypted === raw) {
            failed++;
            continue;
          }
          const freshEncrypted = await encryptionService.encrypt(decrypted);
          localStorage.setItem(fullKey, freshEncrypted);
          rotated++;
        }
      } catch {
        failed++;
      }
    }

    return { rotated, failed };
  }

  /**
   * Remove item
   */
  removeItem(key: string): void {
    localStorage.removeItem(`${this.prefix}${key}`);
  }

  /**
   * Clear all app items
   */
  clearAll(): void {
    Object.keys(localStorage).forEach((k) => {
      if (k.startsWith(this.prefix) || k.startsWith("kf_")) {
        localStorage.removeItem(k);
      }
    });
  }

  /**
   * Generate pseudorandom Hardware / Session Identity Token
   */
  getHardwareIdentityToken(): string {
    let token = localStorage.getItem(`${this.prefix}hw_id`);
    if (!token) {
      token = `HW-${Math.random().toString(36).substring(2, 10)}-${Date.now().toString(36)}`;
      localStorage.setItem(`${this.prefix}hw_id`, token);
    }
    return token;
  }
}

export const secureStorageService = new SecureStorageService();
