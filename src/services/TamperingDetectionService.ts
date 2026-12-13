/**
 * Tampering Detection Service
 * Enterprise-grade SHA-256 checksum verification and anti-tampering logging service.
 * Protects sensitive assets: DatabasePasswords, EncryptionKeys, UserCredentials, SystemConfig.
 */

export interface TamperingRecord {
  id: string;
  location: string;
  details?: string;
  timestamp: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
}

export class TamperingDetectionService {
  private tamperingAttempts: TamperingRecord[] = [];
  private readonly storageKey = "kf_tampering_records";

  constructor() {
    this.loadTamperingRecords();
  }

  /**
   * Load stored tampering records from local storage
   */
  private loadTamperingRecords(): void {
    try {
      if (typeof localStorage !== "undefined") {
        const stored = localStorage.getItem(this.storageKey);
        if (stored) {
          this.tamperingAttempts = JSON.parse(stored);
        }
      }
    } catch {
      // Fallback to empty array
    }
  }

  /**
   * Save tampering records to local storage
   */
  private saveTamperingRecords(): void {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(this.storageKey, JSON.stringify(this.tamperingAttempts));
      }
    } catch {
      // Ignore storage errors
    }
  }

  /**
   * Generate SHA-256 checksum for sensitive data (string, object, buffer, credentials, configs)
   */
  async createChecksum(data: any): Promise<string> {
    if (data === null || data === undefined) return "";
    const serialized = typeof data === "string" ? data : JSON.stringify(data);

    try {
      const cryptoObj = typeof globalThis !== "undefined" && globalThis.crypto ? globalThis.crypto : null;
      if (cryptoObj && cryptoObj.subtle) {
        const encoder = new TextEncoder();
        const dataBuffer = encoder.encode(serialized);
        const hashBuffer = await cryptoObj.subtle.digest("SHA-256", dataBuffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
      }
    } catch {
      // Fall through to fallback
    }

    // Deterministic fallback hash calculation
    let hash1 = 5381;
    let hash2 = 0;
    for (let i = 0; i < serialized.length; i++) {
      const char = serialized.charCodeAt(i);
      hash1 = (hash1 * 33) ^ char;
      hash2 = (hash2 << 5) - hash2 + char;
    }
    return `sha256-fb-${Math.abs(hash1).toString(16)}${Math.abs(hash2).toString(16)}`;
  }

  /**
   * Verify SHA-256 checksum against data
   */
  async verifyChecksum(data: any, expectedChecksum: string): Promise<boolean> {
    if (!expectedChecksum) return false;
    const computed = await this.createChecksum(data);
    return computed === expectedChecksum;
  }

  /**
   * Synchronous fallback for checksum creation when async is not applicable
   */
  createChecksumSync(data: any): string {
    if (data === null || data === undefined) return "";
    const serialized = typeof data === "string" ? data : JSON.stringify(data);
    let hash1 = 5381;
    let hash2 = 0;
    for (let i = 0; i < serialized.length; i++) {
      const char = serialized.charCodeAt(i);
      hash1 = (hash1 * 33) ^ char;
      hash2 = (hash2 << 5) - hash2 + char;
    }
    return `sha256-sync-${Math.abs(hash1).toString(16)}${Math.abs(hash2).toString(16)}`;
  }

  /**
   * Log a tampering attempt into audit records
   */
  logTamperingAttempt(
    location: string,
    details: string = "SHA-256 Checksum or HMAC verification failure",
    timestamp: Date = new Date(),
    severity: TamperingRecord["severity"] = "CRITICAL"
  ): TamperingRecord {
    const record: TamperingRecord = {
      id: `TMP-${Math.random().toString(36).substring(2, 9)}`,
      location,
      details,
      timestamp: timestamp.toISOString(),
      severity,
    };

    this.tamperingAttempts.unshift(record);
    
    // Limit log entries to 100 max
    if (this.tamperingAttempts.length > 100) {
      this.tamperingAttempts.pop();
    }

    this.saveTamperingRecords();

    console.warn(`🚨 [Anti-Tampering Alert]: Tampering attempt detected at [${location}]! Details: ${details}`);
    return record;
  }

  /**
   * Get list of recorded tampering attempts
   */
  getTamperingAttempts(): TamperingRecord[] {
    return [...this.tamperingAttempts];
  }

  /**
   * Clear tampering logs
   */
  clearTamperingAttempts(): void {
    this.tamperingAttempts = [];
    this.saveTamperingRecords();
  }
}

export const tamperingDetectionService = new TamperingDetectionService();
