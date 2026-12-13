/**
 * Duplicate Submission Detection System for Khairat Al-Rafidain
 * Prevents double-submissions when multiple workers or slow networks click submit repeatedly.
 */

export interface SubmissionFootprint {
  workerName: string;
  formType: string; // e.g. "bird_movement", "egg_sorting", "feed_inventory"
  flockId?: string | number;
  date: string;
  checksum?: string;
  timestamp: number;
}

const DUPLICATE_WINDOW_MS = 2500; // 2.5 seconds click debounce to prevent accidental rapid double-clicks
const submissionCache: SubmissionFootprint[] = [];

/**
 * Checks whether a report submission is a duplicate
 */
export function checkDuplicateSubmission(footprint: {
  workerName: string;
  formType: string;
  flockId?: string | number;
  date: string;
  valueString?: string;
}): { isDuplicate: boolean; errorMessage?: string } {
  const now = Date.now();

  // Purge stale footprints (> 10 mins)
  const activeCache = submissionCache.filter((item) => now - item.timestamp < 600000);
  submissionCache.length = 0;
  submissionCache.push(...activeCache);

  const match = submissionCache.find((item) => {
    const sameWorker = item.workerName === footprint.workerName;
    const sameForm = item.formType === footprint.formType;
    const sameFlock = String(item.flockId || "") === String(footprint.flockId || "");
    const sameDate = item.date === footprint.date;
    const withinWindow = now - item.timestamp < DUPLICATE_WINDOW_MS;

    return sameWorker && sameForm && sameFlock && sameDate && withinWindow;
  });

  if (match) {
    const secondsAgo = Math.round((now - match.timestamp) / 1000);
    return {
      isDuplicate: true,
      errorMessage: `تنبيه: تم إرسال هذا التقرير بالفعل قبل ${secondsAgo} ثانية من قبل (${match.workerName}). تجنباً للتكرار، تم إلغاء الطلب المزدوج.`
    };
  }

  // Register current footprint
  submissionCache.push({
    workerName: footprint.workerName,
    formType: footprint.formType,
    flockId: footprint.flockId,
    date: footprint.date,
    timestamp: now
  });

  return { isDuplicate: false };
}
