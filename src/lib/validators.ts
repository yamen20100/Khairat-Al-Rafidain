import { EggSortingData, DailyJointData, FeedInventoryData } from "../types";

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function stableSerialize(value: any, seen = new WeakSet<object>()): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (seen.has(value)) throw new Error("Circular data cannot be checksummed");
  seen.add(value);
  try {
    if (Array.isArray(value)) return `[${value.map((item) => stableSerialize(item, seen)).join(",")}]`;
    const keys = Object.keys(value).sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${stableSerialize(value[key], seen)}`).join(",")}}`;
  } finally {
    seen.delete(value);
  }
}

/** Computes a deterministic checksum including nested objects and arrays. */
export function computeDataChecksum(data: any): string {
  try {
    const jsonString = stableSerialize(data);
    let hash = 0;
    for (let i = 0; i < jsonString.length; i++) {
      const char = jsonString.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0; // Convert to 32bit integer
    }
    return `kf_${Math.abs(hash).toString(16)}`;
  } catch (e) {
    return `kf_${Date.now()}`;
  }
}

/**
 * Verifies data integrity against an expected checksum
 */
export function verifyDataIntegrity(
  data: any,
  expectedChecksum?: string
): { isValid: boolean; computedChecksum: string; details: string } {
  const computed = computeDataChecksum(data);
  if (!expectedChecksum) {
    return {
      isValid: true,
      computedChecksum: computed,
      details: "تم حساب رمز النزاهة بنجاح",
    };
  }
  const isMatch = computed === expectedChecksum;
  return {
    isValid: isMatch,
    computedChecksum: computed,
    details: isMatch
      ? "تطابق رمز النزاهة والبيانات سليمة"
      : "تحذير: رمز النزاهة لا يتطابق! قد يكون هناك تغيير غير مصرح به في السجل",
  };
}

/**
 * Sanitizes generic data input fields to prevent injection or corruption
 */
export function sanitizeDataInput<T>(input: T): T {
  if (input === null || input === undefined) return input;
  if (typeof input === "string") {
    return input.trim() as unknown as T;
  }
  if (typeof input === "number") {
    if (isNaN(input) || !isFinite(input)) return 0 as unknown as T;
    return input;
  }
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeDataInput(item)) as unknown as T;
  }
  if (typeof input === "object") {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(input)) {
      sanitized[key] = sanitizeDataInput(value);
    }
    return sanitized as T;
  }
  return input;
}

/**
 * Checks if a payload is duplicate in an existing dataset
 */
export function detectDuplicateEntries<T extends { date?: string; farmId?: string; id?: string }>(
  newEntry: T,
  existingEntries: T[]
): { isDuplicate: boolean; duplicateIndex: number; duplicateMessage?: string } {
  if (!existingEntries || existingEntries.length === 0) {
    return { isDuplicate: false, duplicateIndex: -1 };
  }

  const newChecksum = computeDataChecksum(newEntry);
  const matchIndex = existingEntries.findIndex((item) => {
    if (item.id && newEntry.id && item.id === newEntry.id) return false;
    if (item.date && newEntry.date && item.date === newEntry.date) {
      if (item.farmId && newEntry.farmId && item.farmId !== newEntry.farmId) return false;
      return computeDataChecksum(item) === newChecksum;
    }
    return false;
  });

  if (matchIndex !== -1) {
    return {
      isDuplicate: true,
      duplicateIndex: matchIndex,
      duplicateMessage: `تنبيه: يوجد تقرير مطابق تماماً مسجل مسبقاً لهذا التاريخ ${newEntry.date || ""}`,
    };
  }

  return { isDuplicate: false, duplicateIndex: -1 };
}

/**
 * Validates backup JSON structure before restoring
 */
export function validateBackupPayload(backupJson: any): ValidationResult {
  const errors: string[] = [];

  if (!backupJson || typeof backupJson !== "object") {
    errors.push("ملف النسخة الاحتياطية غير صالح أو فارغ");
    return { isValid: false, errors };
  }

  if (!backupJson.version && !backupJson.exportDate && !backupJson.reports) {
    errors.push("صيغة ملف النسخة الاحتياطية غير معتمدة لنظام خيرات الرافدين");
  }

  if (backupJson.checksum) {
    const { isValid } = verifyDataIntegrity(backupJson.data || backupJson.reports, backupJson.checksum);
    if (!isValid) {
      errors.push("تحذير: رمز التحقق من النزاهة (Checksum) لملف النسخة الاحتياطية غير متطابق!");
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

export function validateEggSortingData(data: Partial<EggSortingData>): ValidationResult {
  const errors: string[] = [];

  if (!data.date) {
    errors.push("التاريخ مطلوب لفرز البيض");
  } else if (!DATE_REGEX.test(data.date)) {
    errors.push("صيغة التاريخ غير صحيحة، يجب أن تكون YYYY-MM-DD");
  }

  if (!data.hall1 || !Array.isArray(data.hall1) || data.hall1.length === 0) {
    errors.push("بيانات وجبات القاعة الأولى مطلوبة");
  } else {
    data.hall1.forEach((floor, idx) => {
      const totalFloorEggs = (floor.red || 0) + (floor.pale || 0) + (floor.rough || 0) + (floor.broken || 0) + (floor.dirty || 0) + (floor.damaged || 0);
      if (totalFloorEggs < 0 || totalFloorEggs > 100000) {
        errors.push(`القاعة 1 - الطابق ${idx + 1}: إجمالي عدد البيض خارج النطاق المنطقي (0 - 100,000)`);
      }
    });
  }

  if (!data.hall2 || !Array.isArray(data.hall2) || data.hall2.length === 0) {
    errors.push("بيانات وجبات القاعة الثانية مطلوبة");
  } else {
    data.hall2.forEach((floor, idx) => {
      const totalFloorEggs = (floor.red || 0) + (floor.pale || 0) + (floor.rough || 0) + (floor.broken || 0) + (floor.dirty || 0) + (floor.damaged || 0);
      if (totalFloorEggs < 0 || totalFloorEggs > 100000) {
        errors.push(`القاعة 2 - الطابق ${idx + 1}: إجمالي عدد البيض خارج النطاق المنطقي (0 - 100,000)`);
      }
    });
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

export function validateDailyJointData(data: Partial<DailyJointData>): ValidationResult {
  const errors: string[] = [];

  if (!data.date) {
    errors.push("التاريخ مطلوب للتقرير اليومي");
  } else if (!DATE_REGEX.test(data.date)) {
    errors.push("صيغة التاريخ غير صحيحة، يجب أن تكون YYYY-MM-DD");
  }

  if (!data.farmId || (data.farmId !== "1" && data.farmId !== "2")) {
    errors.push("تحديد رقم القاعة (1 أو 2) مطلوب");
  }

  if (typeof data.birdsStart !== "number" || data.birdsStart < 0 || data.birdsStart > 1000000) {
    errors.push("عدد الطيور بداية اليوم يجب أن يكون بين 0 و 1,000,000");
  }

  if (data.deaths !== undefined && (data.deaths < 0 || data.deaths > (data.birdsStart || 1000000))) {
    errors.push("عدد النفوق اليومي غير منطقي أو يتجاوز الإجمالي");
  }

  if (data.feedConsumed !== undefined && (data.feedConsumed < 0 || data.feedConsumed > 50000)) {
    errors.push("كمية العلف المستهلكة يجب أن تكون بين 0 و 50,000 كجم");
  }

  if (data.tempMax !== undefined && (data.tempMax < -10 || data.tempMax > 65)) {
    errors.push("درجة الحرارة العظمى خارج النطاق الطبيعي (-10°C إلى 65°C)");
  }

  if (data.humidity !== undefined && (data.humidity < 0 || data.humidity > 100)) {
    errors.push("نسبة الرطوبة يجب أن تكون بين 0% و 100%");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

export function validateFeedInventoryData(data: Partial<FeedInventoryData>): ValidationResult {
  const errors: string[] = [];

  if (!data.monthName) {
    errors.push("اسم الشهر أو الفتره مطلوب لجرد العلف");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}
