/**
 * Secure Database Service Wrapper
 * Manages SQLite/Store interactions with key encryption, sanitization, and fallback support
 */

import { secureStorageService } from "./SecureStorageService";
import { ErrorHandler, DatabaseError, NetworkError } from "../lib/errorHandler";

const sessionHeaders = (): Record<string, string> => {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  try {
    const token = localStorage.getItem("kf_session_token");
    if (token) headers["x-session-token"] = token;
  } catch {}
  return headers;
};

export interface VersionedGetResult<T> {
  value: T;
  version: number;
}

export interface VersionedSaveResult {
  success: boolean;
  version?: number;
  conflict?: boolean;
  currentVersion?: number;
  expectedVersion?: number;
  currentValue?: any;
  error?: string;
}

export class DatabaseService {
  /**
   * Fetch item from server store or local encrypted store
   */
  static async get<T>(key: string, fallback: T): Promise<T> {
    try {
      const res = await fetch(`/api/db/get?key=${encodeURIComponent(key)}`, { headers: sessionHeaders() });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.value !== undefined && json.value !== null) {
          return json.value as T;
        }
      }
    } catch (e) {
      ErrorHandler.handle(new NetworkError("فشل الاتصال بسيرفر قاعدة البيانات لقراءة العنصر", "DatabaseService.get", String(e)), {
        severity: "warning",
      });
    }

    try {
      return await secureStorageService.getItem<T>(key, fallback);
    } catch (e) {
      ErrorHandler.handle(new DatabaseError("خطأ في القراءة من التخزين الآمن الميداني", "DatabaseService.get", String(e)));
      return fallback;
    }
  }

  /**
   * Fetch item along with its authoritative version metadata
   */
  static async getWithVersion<T>(key: string, fallback: T): Promise<VersionedGetResult<T>> {
    try {
      const res = await fetch(`/api/db/get?key=${encodeURIComponent(key)}`, { headers: sessionHeaders() });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.value !== undefined && json.value !== null) {
          return {
            value: json.value as T,
            version: Number(json.version) || 1,
          };
        }
      }
    } catch (e) {
      ErrorHandler.handle(new NetworkError("فشل الاتصال بسيرفر لقراءة العنصر مع النسخة", "DatabaseService.getWithVersion", String(e)), {
        severity: "warning",
      });
    }

    const fallbackVal = await secureStorageService.getItem<T>(key, fallback).catch(() => fallback);
    return {
      value: fallbackVal,
      version: 1,
    };
  }

  /**
   * Save item to both local encrypted store and server endpoint
   */
  static async set(key: string, value: any): Promise<boolean> {
    try {
      await secureStorageService.setItem(key, value);
    } catch (e) {
      ErrorHandler.handle(new DatabaseError("فشل حفظ البيانات في التخزين الآمن المحلي", "DatabaseService.set", String(e)));
    }

    try {
      const res = await fetch("/api/db/save", {
        method: "POST",
        headers: sessionHeaders(),
        body: JSON.stringify({ key, value }),
      });
      return res.ok;
    } catch (e) {
      ErrorHandler.handle(new NetworkError(`DatabaseService set offline fallback for [${key}]`, "DatabaseService.set", String(e)), {
        severity: "info",
      });
      return false;
    }
  }

  /**
   * Save item with optimistic locking verification.
   * If another concurrent user has updated the record, returns conflict: true with currentVersion.
   */
  static async setWithVersion(key: string, value: any, expectedVersion?: number): Promise<VersionedSaveResult> {
    try {
      await secureStorageService.setItem(key, value);
    } catch (e) {
      ErrorHandler.handle(new DatabaseError("فشل حفظ البيانات في التخزين الآمن المحلي", "DatabaseService.setWithVersion", String(e)));
    }

    try {
      const res = await fetch("/api/db/save", {
        method: "POST",
        headers: sessionHeaders(),
        body: JSON.stringify({ key, value, expectedVersion }),
      });

      const json = await res.json().catch(() => ({}));

      if (res.status === 409) {
        return {
          success: false,
          conflict: true,
          currentVersion: json.currentVersion,
          expectedVersion: json.expectedVersion,
          currentValue: json.currentValue,
          error: json.error || "تعارض في التعديل: السجل تم تحديثه من مستخدم آخر.",
        };
      }

      if (!res.ok) {
        return {
          success: false,
          conflict: false,
          error: json.error || `Server error ${res.status}`,
        };
      }

      return {
        success: true,
        version: json.version,
      };
    } catch (e) {
      ErrorHandler.handle(new NetworkError(`DatabaseService setWithVersion offline fallback for [${key}]`, "DatabaseService.setWithVersion", String(e)), {
        severity: "info",
      });
      return {
        success: false,
        conflict: false,
        error: String(e),
      };
    }
  }

  /**
   * Sanitize string query to prevent injection in custom parameters
   */
  static sanitizeString(input: string): string {
    if (typeof input !== "string") return "";
    return input.replace(/['";\-\\]/g, "");
  }
}
