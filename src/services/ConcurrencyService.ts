/**
 * Concurrency Service for Khairat Al-Rafidain
 * Coordinates optimistic locking, duplicate detection, version management, and race condition prevention.
 */

import { validateOptimisticLock, applyRecordVersioning, VersionedRecord } from "../lib/optimisticLocking";
import { checkDuplicateSubmission } from "../lib/duplicateDetection";
import { computeDataChecksum } from "../lib/validators";

export class ConcurrencyService {
  /**
   * Validates and prepares a submission payload with race-condition guards
   */
  public static prepareSubmission<T extends VersionedRecord>(
    incomingData: T,
    storedData: T | null,
    meta: {
      workerName: string;
      formType: string;
      flockId?: string | number;
      date: string;
    }
  ): {
    canProceed: boolean;
    versionedData?: T;
    checksum?: string;
    errorMessage?: string;
  } {
    // 1. Duplicate check
    const dupCheck = checkDuplicateSubmission({
      workerName: meta.workerName,
      formType: meta.formType,
      flockId: meta.flockId,
      date: meta.date
    });

    if (dupCheck.isDuplicate) {
      return {
        canProceed: false,
        errorMessage: dupCheck.errorMessage
      };
    }

    // 2. Optimistic locking check
    const lockCheck = validateOptimisticLock(incomingData, storedData);
    if (lockCheck.isConflict) {
      return {
        canProceed: false,
        errorMessage: lockCheck.errorMessage
      };
    }

    // 3. Apply versioning & authoritative timestamp
    const versionedData = applyRecordVersioning(incomingData, storedData);
    const checksum = computeDataChecksum(versionedData);

    return {
      canProceed: true,
      versionedData,
      checksum
    };
  }
}
