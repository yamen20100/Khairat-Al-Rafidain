/**
 * Optimistic Locking Helper for Khairat Al-Rafidain System
 * Guarantees data consistency across multi-user environments by version tracking.
 */

export interface VersionedRecord {
  id?: string | number;
  version?: number;
  updatedAt?: number;
  [key: string]: any;
}

export interface LockValidationResult {
  isConflict: boolean;
  currentVersion: number;
  providedVersion: number;
  errorMessage?: string;
}

/**
 * Checks if incoming update conflicts with stored version in DB/Storage
 */
export function validateOptimisticLock(
  incomingRecord: VersionedRecord,
  storedRecord?: VersionedRecord | null
): LockValidationResult {
  const providedVersion = incomingRecord.version ?? 1;

  if (!storedRecord) {
    return {
      isConflict: false,
      currentVersion: 0,
      providedVersion
    };
  }

  const currentVersion = storedRecord.version ?? 1;

  if (providedVersion !== currentVersion) {
    return {
      isConflict: true,
      currentVersion,
      providedVersion,
      errorMessage: `البيانات المعروضة قديمة (النسخة الحالية بالسيرفر: v${currentVersion}، النسخة لديك: v${providedVersion}). يرجى تحديث الصفحة لعرض أحدث البيانات قبل التعديل.`
    };
  }

  return {
    isConflict: false,
    currentVersion,
    providedVersion
  };
}

/**
 * Increments version and sets authoritative server timestamp
 */
export function applyRecordVersioning<T extends VersionedRecord>(
  record: T,
  storedRecord?: T | null
): T {
  const nextVersion = storedRecord ? (storedRecord.version || 1) + 1 : 1;
  return {
    ...record,
    version: nextVersion,
    updatedAt: Date.now()
  };
}
