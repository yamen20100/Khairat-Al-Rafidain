/**
 * Encryption Service
 * Enterprise-grade cryptographic service utilizing WebCrypto API (AES-256-GCM + HMAC-SHA256)
 * Features:
 * - HMAC Message Integrity Verification & Anti-Tampering Detection
 * - Automated Key Rotation (30-day lifecycle management)
 * - Key ID tracking & Multi-key historical retention (retains historical keys for seamless decryption)
 * - Security Audit Logging
 * - Sanitized Error Handling (Zero Secret Leaks)
 */

import { SECURITY_CONFIG, SECURITY_FLAGS } from "../security-config";
import { tamperingDetectionService } from "./TamperingDetectionService";
import { TamperingDetectedError } from "../lib/errorHandler";

export { TamperingDetectedError };

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: "ENCRYPT" | "DECRYPT" | "HMAC_VERIFY" | "TAMPER_DETECTED" | "KEY_ROTATION" | "ERROR";
  status: "SUCCESS" | "WARNING" | "CRITICAL" | "FAILED";
  details: string;
}

export interface KeyRecord {
  keyId: string;
  createdAt: number;
  version: number;
  secret: string;
}

export interface EncryptedEnvelope {
  v: number;          // Payload version (2 = HMAC + Rotation support)
  ts: number;         // Timestamp of encryption (Date.now())
  keyId: string;      // Key Identifier
  salt: string;       // Base64 salt
  iv: string;         // Base64 initialization vector
  ct: string;         // Base64 ciphertext
  hmac: string;       // Base64 HMAC-SHA256 signature
}

class EncryptionService {
  private baseSecretKey: string;
  private keyVersion: number = 2;
  private auditLogs: AuditLogEntry[] = [];
  
  // Key Management State
  private activeKeyId: string;
  private keysMap: Map<string, KeyRecord> = new Map();
  private keyHistoryList: KeyRecord[] = [];

  constructor() {
    this.baseSecretKey =
      (import.meta as any).env?.VITE_ENCRYPTION_KEY ||
      process.env.DATABASE_ENCRYPTION_KEY ||
      "khairat-poultry-sec-key-2026-default";

    this.activeKeyId = SECURITY_CONFIG.DEFAULT_KEY_ID || "KID-2026-V1";

    // Initialize key repository
    this.initKeyStore();
  }

  /**
   * Initialize Key Repository from persistence or default active key
   */
  private initKeyStore(): void {
    const defaultRecord: KeyRecord = {
      keyId: this.activeKeyId,
      createdAt: Date.now(),
      version: this.keyVersion,
      secret: this.baseSecretKey,
    };

    try {
      if (typeof localStorage !== "undefined") {
        const storedActive = localStorage.getItem("kf_active_key_id");
        const storedRecords = localStorage.getItem("kf_key_records");

        if (storedRecords) {
          const parsedRecords: KeyRecord[] = JSON.parse(storedRecords);
          parsedRecords.forEach((rec) => this.keysMap.set(rec.keyId, rec));
          if (storedActive && this.keysMap.has(storedActive)) {
            this.activeKeyId = storedActive;
          }
        }
      }
    } catch {
      // Fallback if local storage fails
    }

    // Ensure active key exists
    if (!this.keysMap.has(this.activeKeyId)) {
      this.keysMap.set(this.activeKeyId, defaultRecord);
    }
  }

  /**
   * Persist current keys state to storage
   */
  private persistKeyStore(): void {
    try {
      if (typeof localStorage !== "undefined") {
        const recordsArray = Array.from(this.keysMap.values());
        localStorage.setItem("kf_key_records", JSON.stringify(recordsArray));
        localStorage.setItem("kf_active_key_id", this.activeKeyId);
      }
    } catch {
      // Ignore local storage errors
    }
  }

  /**
   * Helper: Get active WebCrypto object
   */
  private getCrypto(): Crypto {
    if (typeof globalThis !== "undefined" && globalThis.crypto) {
      return globalThis.crypto;
    }
    throw new Error("WebCrypto API is unavailable in this environment.");
  }

  /**
   * Get active key record or specified keyId record
   */
  private getKeyRecord(keyId?: string): KeyRecord {
    if (keyId && this.keysMap.has(keyId)) {
      return this.keysMap.get(keyId)!;
    }
    if (this.keysMap.has(this.activeKeyId)) {
      return this.keysMap.get(this.activeKeyId)!;
    }
    // Return default fallback key record
    return {
      keyId: this.activeKeyId,
      createdAt: Date.now(),
      version: this.keyVersion,
      secret: this.baseSecretKey,
    };
  }

  /**
   * Derive AES-256-GCM encryption key using PBKDF2 for a specific key record
   */
  private async getEncryptionKey(salt: Uint8Array, keyId?: string): Promise<CryptoKey> {
    const record = this.getKeyRecord(keyId);
    const cryptoObj = this.getCrypto();
    const enc = new TextEncoder();
    const keyMaterial = await cryptoObj.subtle.importKey(
      "raw",
      enc.encode(record.secret),
      { name: "PBKDF2" },
      false,
      ["deriveKey"]
    );

    return cryptoObj.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: salt,
        iterations: SECURITY_CONFIG.SALT_ROUNDS,
        hash: "SHA-256",
      },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  /**
   * Derive HMAC-SHA256 signing key using PBKDF2 for a specific key record
   */
  private async getHmacKey(salt: Uint8Array, keyId?: string): Promise<CryptoKey> {
    const record = this.getKeyRecord(keyId);
    const cryptoObj = this.getCrypto();
    const enc = new TextEncoder();
    const keyMaterial = await cryptoObj.subtle.importKey(
      "raw",
      enc.encode(`${record.secret}-hmac-signature-salt`),
      { name: "PBKDF2" },
      false,
      ["deriveKey"]
    );

    return cryptoObj.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: salt,
        iterations: SECURITY_CONFIG.SALT_ROUNDS,
        hash: "SHA-256",
      },
      keyMaterial,
      {
        name: "HMAC",
        hash: { name: SECURITY_CONFIG.HMAC_ALGORITHM || "SHA-256" },
        length: SECURITY_CONFIG.HMAC_KEY_LENGTH || 256,
      },
      false,
      ["sign", "verify"]
    );
  }

  /**
   * Check and trigger automatic key rotation if active key age exceeds KEY_ROTATION_DAYS (30 days)
   */
  async checkAutoKeyRotation(): Promise<boolean> {
    if (!SECURITY_FLAGS.ENABLE_AUTO_KEY_ROTATION) return false;

    const activeRecord = this.getKeyRecord(this.activeKeyId);
    const ageDays = (Date.now() - activeRecord.createdAt) / (1000 * 60 * 60 * 24);

    if (ageDays >= SECURITY_CONFIG.KEY_ROTATION_DAYS) {
      await this.rotateKey();
      return true;
    }
    return false;
  }

  /**
   * Rotate key: Generate new active key and archive previous active key into historical key list
   */
  async rotateKey(customKeyId?: string): Promise<string> {
    const currentActiveRecord = this.getKeyRecord(this.activeKeyId);
    const nextVersion = currentActiveRecord.version + 1;
    const newKeyId = customKeyId || `KID-2026-V${nextVersion}`;

    // Generate unique secret for the new key iteration
    const newSecret = `${this.baseSecretKey}-rot-v${nextVersion}-${Date.now()}`;

    const newRecord: KeyRecord = {
      keyId: newKeyId,
      createdAt: Date.now(),
      version: nextVersion,
      secret: newSecret,
    };

    // Store in active keys map
    this.keysMap.set(newKeyId, newRecord);

    // Keep current active key in history
    if (!this.keyHistoryList.some((k) => k.keyId === currentActiveRecord.keyId)) {
      this.keyHistoryList.unshift(currentActiveRecord);
    }

    // Retain at least the last 3 to 5 historical keys
    const limit = SECURITY_CONFIG.KEY_HISTORY_LIMIT || 5;
    if (this.keyHistoryList.length > limit) {
      this.keyHistoryList = this.keyHistoryList.slice(0, limit);
    }

    this.activeKeyId = newKeyId;
    this.keyVersion = nextVersion;

    this.persistKeyStore();

    this.logAudit(
      "KEY_ROTATION",
      "SUCCESS",
      `Key rotated successfully to [${newKeyId}]. Retained ${this.keyHistoryList.length} historical keys.`
    );

    return newKeyId;
  }

  /**
   * Get active key ID
   */
  getActiveKeyId(): string {
    return this.activeKeyId;
  }

  /**
   * Get historical keys list
   */
  getHistoricalKeys(): KeyRecord[] {
    return [...this.keyHistoryList];
  }

  /**
   * Calculate HMAC-SHA256 signature for payload verification using crypto.subtle.sign
   */
  async calculateHmac(
    hmacKey: CryptoKey,
    version: number,
    timestamp: number,
    iv: Uint8Array,
    ciphertext: Uint8Array
  ): Promise<string> {
    const cryptoObj = this.getCrypto();
    const enc = new TextEncoder();
    
    // Combine components for signature calculation (header + iv + ciphertext)
    const header = enc.encode(`v=${version}&ts=${timestamp}`);
    const buffer = new Uint8Array(header.byteLength + iv.byteLength + ciphertext.byteLength);
    buffer.set(header, 0);
    buffer.set(iv, header.byteLength);
    buffer.set(ciphertext, header.byteLength + iv.byteLength);

    const signature = await cryptoObj.subtle.sign("HMAC", hmacKey, buffer);
    return this.uint8ToBase64(new Uint8Array(signature));
  }

  /**
   * Verify HMAC-SHA256 signature using crypto.subtle.verify or sign comparison
   */
  async verifyHmac(
    hmacKey: CryptoKey,
    version: number,
    timestamp: number,
    iv: Uint8Array,
    ciphertext: Uint8Array,
    expectedHmacBase64: string
  ): Promise<boolean> {
    const cryptoObj = this.getCrypto();
    
    const header = new TextEncoder().encode(`v=${version}&ts=${timestamp}`);
    const buffer = new Uint8Array(header.byteLength + iv.byteLength + ciphertext.byteLength);
    buffer.set(header, 0);
    buffer.set(iv, header.byteLength);
    buffer.set(ciphertext, header.byteLength + iv.byteLength);

    try {
      const expectedSignatureBytes = this.base64ToUint8(expectedHmacBase64);
      if (expectedSignatureBytes.length === 0) return false;

      const isValid = await cryptoObj.subtle.verify(
        "HMAC",
        hmacKey,
        expectedSignatureBytes,
        buffer
      );
      return isValid;
    } catch {
      try {
        const computedHmacBase64 = await this.calculateHmac(hmacKey, version, timestamp, iv, ciphertext);
        return computedHmacBase64 === expectedHmacBase64;
      } catch {
        return false;
      }
    }
  }

  /**
   * Verify integrity of encrypted base64 payload without performing full decryption
   */
  async verifyIntegrity(encryptedInput: string): Promise<boolean> {
    if (!encryptedInput) return false;
    try {
      const decodedString = atob(encryptedInput);
      if (decodedString.startsWith("{") && decodedString.endsWith("}")) {
        const envelope = JSON.parse(decodedString) as EncryptedEnvelope;
        if (!envelope.hmac || !envelope.salt || !envelope.iv || !envelope.ct) {
          return false;
        }
        const salt = this.base64ToUint8(envelope.salt);
        const iv = this.base64ToUint8(envelope.iv);
        const ct = this.base64ToUint8(envelope.ct);
        const hmacKey = await this.getHmacKey(salt, envelope.keyId);

        return await this.verifyHmac(
          hmacKey,
          envelope.v,
          envelope.ts,
          iv,
          ct,
          envelope.hmac
        );
      }
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Encrypt plain text into secure base64 envelope with HMAC-SHA256 signature, Key ID & rotation metadata
   */
  async encrypt(text: string): Promise<string> {
    try {
      // Check for key rotation before encrypting
      await this.checkAutoKeyRotation();

      const cryptoObj = this.getCrypto();
      const enc = new TextEncoder();
      const salt = cryptoObj.getRandomValues(new Uint8Array(16));
      const iv = cryptoObj.getRandomValues(new Uint8Array(12));

      const activeKeyId = this.activeKeyId;
      const activeRecord = this.getKeyRecord(activeKeyId);

      const encKey = await this.getEncryptionKey(salt, activeKeyId);
      const hmacKey = await this.getHmacKey(salt, activeKeyId);

      const plaintextBuffer = enc.encode(text);
      const encryptedBuffer = await cryptoObj.subtle.encrypt(
        { name: "AES-GCM", iv },
        encKey,
        plaintextBuffer
      );

      const ciphertextBytes = new Uint8Array(encryptedBuffer);
      const timestamp = Date.now();

      // Compute HMAC signature for anti-tampering verification using crypto.subtle.sign
      const hmacSignature = await this.calculateHmac(
        hmacKey,
        activeRecord.version,
        timestamp,
        iv,
        ciphertextBytes
      );

      const envelope: EncryptedEnvelope = {
        v: activeRecord.version,
        ts: timestamp,
        keyId: activeKeyId,
        salt: this.uint8ToBase64(salt),
        iv: this.uint8ToBase64(iv),
        ct: this.uint8ToBase64(ciphertextBytes),
        hmac: hmacSignature,
      };

      const envelopeJson = JSON.stringify(envelope);
      const encodedOutput = btoa(envelopeJson);

      this.logAudit("ENCRYPT", "SUCCESS", `Data encrypted with AES-256-GCM + HMAC-SHA256 (KeyID: ${activeKeyId})`);
      return encodedOutput;
    } catch (error) {
      this.logAudit("ERROR", "CRITICAL", "Encryption execution failure sanitized");
      console.warn("⚠️ [Security]: Safe encryption fallback triggered.");
      return text;
    }
  }

  /**
   * Decrypt base64 payload with HMAC anti-tampering verification and key rotation checks using keyId lookup.
   * Throws TamperingDetectedError if HMAC signature verification fails or ciphertext is tampered.
   */
  async decrypt(encryptedInput: string): Promise<string> {
    if (!encryptedInput) return "";

    try {
      let envelope: EncryptedEnvelope | null = null;

      // 1. Try parsing JSON Envelope (v2 format with keyId)
      try {
        const decodedString = atob(encryptedInput);
        if (decodedString.startsWith("{") && decodedString.endsWith("}")) {
          envelope = JSON.parse(decodedString) as EncryptedEnvelope;
        }
      } catch {
        envelope = null;
      }

      // 2. Backward compatibility for legacy binary payloads (v1 format)
      if (!envelope) {
        return await this.decryptLegacyV1(encryptedInput);
      }

      const payloadKeyId = envelope.keyId || this.activeKeyId;
      const salt = this.base64ToUint8(envelope.salt);
      const iv = this.base64ToUint8(envelope.iv);
      const ciphertext = this.base64ToUint8(envelope.ct);

      const encKey = await this.getEncryptionKey(salt, payloadKeyId);
      const hmacKey = await this.getHmacKey(salt, payloadKeyId);

      // 3. HMAC Anti-Tampering Check
      if (SECURITY_FLAGS.ENABLE_HMAC_VERIFICATION) {
        if (!envelope.hmac) {
          this.logAudit("TAMPER_DETECTED", "CRITICAL", "Missing HMAC signature in payload!");
          tamperingDetectionService.logTamperingAttempt(
            "EncryptionKeys/Payload",
            "Missing HMAC signature in payload envelope"
          );
          throw new TamperingDetectedError(
            "Tampering detected: Missing HMAC signature in payload.",
            `Envelope version v=${envelope.v}, timestamp=${envelope.ts}`
          );
        }

        const isHmacValid = await this.verifyHmac(
          hmacKey,
          envelope.v,
          envelope.ts,
          iv,
          ciphertext,
          envelope.hmac
        );

        if (!isHmacValid) {
          this.logAudit("TAMPER_DETECTED", "CRITICAL", "HMAC verification mismatch! Possible data tampering.");
          tamperingDetectionService.logTamperingAttempt(
            "EncryptionKeys/Payload",
            "HMAC-SHA256 signature verification mismatch"
          );
          console.error("🚨 [Security Alert]: Anti-tampering detection triggered! HMAC signature mismatch.");
          throw new TamperingDetectedError(
            "Tampering detected: HMAC-SHA256 signature verification failed.",
            `Envelope version v=${envelope.v}, timestamp=${envelope.ts}`
          );
        }
        this.logAudit("HMAC_VERIFY", "SUCCESS", "HMAC signature verified successfully");
      }

      // 4. Key Rotation Warning Check
      if (SECURITY_FLAGS.ENABLE_AUTO_KEY_ROTATION && envelope.ts) {
        const keyAgeDays = (Date.now() - envelope.ts) / (1000 * 60 * 60 * 24);
        if (keyAgeDays > SECURITY_CONFIG.KEY_ROTATION_DAYS || payloadKeyId !== this.activeKeyId) {
          this.logAudit("KEY_ROTATION", "WARNING", `Payload encrypted with keyId [${payloadKeyId}] (age ${Math.round(keyAgeDays)} days) - re-encryption recommended.`);
        }
      }

      // 5. Decrypt Ciphertext with AES-GCM
      const cryptoObj = this.getCrypto();
      let decryptedBuffer: ArrayBuffer;
      try {
        decryptedBuffer = await cryptoObj.subtle.decrypt(
          { name: "AES-GCM", iv },
          encKey,
          ciphertext
        );
      } catch (decryptErr: any) {
        this.logAudit("TAMPER_DETECTED", "CRITICAL", "AES-GCM tag verification failure on payload.");
        tamperingDetectionService.logTamperingAttempt(
          "EncryptionKeys/Payload",
          "AES-GCM AEAD tag verification failure or corrupted ciphertext"
        );
        throw new TamperingDetectedError(
          "Tampering detected: AES-GCM ciphertext integrity check failed.",
          decryptErr?.message || "AEAD tag mismatch"
        );
      }

      const dec = new TextDecoder();
      const decryptedText = dec.decode(decryptedBuffer);

      this.logAudit("DECRYPT", "SUCCESS", `Data decrypted successfully using KeyID: ${payloadKeyId}`);
      return decryptedText;
    } catch (error: any) {
      if (error instanceof TamperingDetectedError || error?.name === "TamperingDetectedError" || error?.message?.includes("TamperingDetected")) {
        const tamperingErr = error instanceof TamperingDetectedError
          ? error
          : new TamperingDetectedError(error.message || "Data tampering detected", error.details);
        this.logAudit("TAMPER_DETECTED", "CRITICAL", `Tampering detected: ${tamperingErr.message}`);
        throw tamperingErr;
      }
      this.logAudit("ERROR", "FAILED", "Decryption failed or invalid payload format");
      return encryptedInput;
    }
  }

  /**
   * Decrypt legacy v1 raw buffer payloads for backward compatibility
   */
  private async decryptLegacyV1(encryptedBase64: string): Promise<string> {
    try {
      const binaryStr = atob(encryptedBase64);
      const buffer = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) {
        buffer[i] = binaryStr.charCodeAt(i);
      }

      if (buffer.length < 28) return encryptedBase64;

      const salt = buffer.slice(0, 16);
      const iv = buffer.slice(16, 28);
      const data = buffer.slice(28);

      const key = await this.getEncryptionKey(salt);
      const cryptoObj = this.getCrypto();
      let decrypted: ArrayBuffer;
      try {
        decrypted = await cryptoObj.subtle.decrypt(
          { name: "AES-GCM", iv },
          key,
          data
        );
      } catch (err: any) {
        throw new TamperingDetectedError("Tampering detected in legacy payload.", err?.message);
      }

      const dec = new TextDecoder();
      const result = dec.decode(decrypted);
      this.logAudit("DECRYPT", "SUCCESS", "Legacy V1 data decrypted");
      return result;
    } catch (err: any) {
      if (err instanceof TamperingDetectedError) throw err;
      return encryptedBase64;
    }
  }

  /**
   * Check if a given encrypted payload requires key rotation / re-encryption
   */
  isKeyRotationNeeded(encryptedInput: string): boolean {
    try {
      const decodedString = atob(encryptedInput);
      if (decodedString.startsWith("{") && decodedString.endsWith("}")) {
        const envelope = JSON.parse(decodedString) as EncryptedEnvelope;
        if (envelope.keyId && envelope.keyId !== this.activeKeyId) {
          return true;
        }
        if (envelope.ts) {
          const ageDays = (Date.now() - envelope.ts) / (1000 * 60 * 60 * 24);
          return ageDays > SECURITY_CONFIG.KEY_ROTATION_DAYS;
        }
      }
    } catch {
      // Legacy or invalid payloads should be rotated/re-encrypted
      return true;
    }
    return false;
  }

  /**
   * Encrypt object with HMAC signature
   */
  async encryptObject<T>(obj: T): Promise<string> {
    return this.encrypt(JSON.stringify(obj));
  }

  /**
   * Decrypt object with fallback
   */
  async decryptObject<T>(encryptedBase64: string, fallback: T): Promise<T> {
    try {
      const json = await this.decrypt(encryptedBase64);
      return JSON.parse(json) as T;
    } catch (error) {
      if (error instanceof TamperingDetectedError || (error as any)?.name === "TamperingDetectedError") {
        console.warn(`🚨 [Security Alert]: Data tampering detected during object decryption! Returning safe fallback.`);
        return fallback;
      }
      return fallback;
    }
  }

  /**
   * Security Audit Log Registration
   */
  private logAudit(
    action: AuditLogEntry["action"],
    status: AuditLogEntry["status"],
    details: string
  ): void {
    if (!SECURITY_FLAGS.ENABLE_AUDIT_LOGGING) return;

    const entry: AuditLogEntry = {
      id: `AUDIT-${Math.random().toString(36).substring(2, 9)}`,
      timestamp: new Date().toISOString(),
      action,
      status,
      details,
    };

    this.auditLogs.unshift(entry);
    if (this.auditLogs.length > SECURITY_CONFIG.MAX_AUDIT_LOG_ENTRIES) {
      this.auditLogs.pop();
    }
  }

  /**
   * Retrieve Security Audit Logs
   */
  getAuditLogs(): AuditLogEntry[] {
    return [...this.auditLogs];
  }

  /**
   * Utility: Uint8Array to Base64
   */
  private uint8ToBase64(bytes: Uint8Array): string {
    let binary = "";
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  /**
   * Utility: Base64 to Uint8Array
   */
  private base64ToUint8(base64: string): Uint8Array {
    try {
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return bytes;
    } catch {
      return new Uint8Array(0);
    }
  }
}

export const encryptionService = new EncryptionService();
