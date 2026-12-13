export interface EggFloorData {
  floor: string;
  red: number;
  pale: number;
  rough: number;
  broken: number;
  dirty: number;
  damaged: number;
}

export interface EggSortingData {
  date: string;
  hall1: EggFloorData[];
  hall2: EggFloorData[];
  hall1CollectionStart?: string;
  hall1CollectionEnd?: string;
  hall2CollectionStart?: string;
  hall2CollectionEnd?: string;
  imageUrl?: string;
  workerName?: string;
  workerId?: string;
  deviceInfo?: string;
  submittedAt?: string;
  notes?: string;
  version?: number;
  updatedAt?: number;
}

/** مادة صُرفت فعلياً في تقرير القاعة؛ تبقى ضمن التقرير للقراءة والتدقيق. */
export interface TreatmentUsage {
  id?: string;
  name: string;
  amount: number;
  unit: string;
  details?: string;
}

export interface DailyJointData {
  date: string;
  farmId: "1" | "2";
  ageDays: number;
  ageWeeks: number;
  birdsStart: number;
  deaths: number;
  birdsEnd: number;
  feedConsumed: number; // in kg
  waterConsumed: number; // in Tons
  lightsOnTime?: string;
  lightsOffTime?: string;
  /** العلاجات البيطرية المصروفة لهذه القاعة في هذا اليوم. */
  treatmentUsages?: TreatmentUsage[];
  /** علاجات/إضافات العلف المصروفة لهذه القاعة في هذا اليوم. */
  feedTreatmentUsages?: TreatmentUsage[];
  tempMax: number;
  tempMin: number;
  humidity: number;
  temperature?: number;
  eggRed: number;
  eggDirty: number;
  eggRough: number;
  eggPale: number;
  eggBroken: number;
  eggDamaged: number;
  eggTotal: number;
  notes: string;
  imageUrl?: string;
  workerName?: string;
  workerId?: string;
  deviceInfo?: string;
  submittedAt?: string;
  version?: number;
  updatedAt?: number;
}

export interface FeedDayUsage {
  day: number;
  corn: number;
  soya: number;
  bran: number;
  oil: number;
  premix: number;
  limestone: number;
  preActive: number;
  preGrowth: number;
  antiToxin: number;
  antiPlus: number;
  lysine: number;
  selCage: number;
  mcp: number;
}

export interface FeedTreatmentInventoryItem {
  id: string;
  name: string;
  unit: "كجم" | "طن";
  initialStock: number;
  stock: number;
  consumed: number;
  details?: string;
}

export interface FeedInventoryData {
  monthName: string;
  month?: string;
  siloCornInitial: number;
  siloSoyaInitial: number;
  siloLimestoneInitial?: number;
  usages: FeedDayUsage[];
  feedTreatmentInventory?: FeedTreatmentInventoryItem[];
  imageUrl?: string;
  workerName?: string;
  workerId?: string;
  deviceInfo?: string;
  submittedAt?: string;
  notes?: string;
  version?: number;
  updatedAt?: number;
}

// واجهات الجداول الخاصة بقاعدة بيانات SQLite المحلية
export interface Flock {
  id?: number;
  name: string;
  breed: string;
  initial_count: number;
  current_count: number;
  status: string; // 'نشط' | 'مباع'
}

export interface DailyLog {
  id?: number;
  flock_id: number;
  log_date: string;
  feed_consumed_kg: number;
  eggs_collected: number;
  mortality_count: number;
  bird_movement_notes: string;
  image_or_video_path?: string;
}

export interface WorkerSubmission {
  id?: number;
  worker_name: string;
  flock_id: number;
  form_type: 'feed' | 'eggs' | 'bird_movement';
  value: string; // JSON string representation of data or single value
  status: 'pending' | 'approved';
  submission_date: string;
  media_path?: string;
}

// واجهة جسر اتصال Electron IPC لضمان تكامل رندر React مع العملية الرئيسية
export interface ElectronAPI {
  isElectron: boolean;
  saveSubmission: (submission: Omit<WorkerSubmission, "id" | "status" | "submission_date">, mediaBase64?: string, originalName?: string) => Promise<{ success: boolean; id: number; mediaUrl?: string; error?: string }>;
  getSubmissions: () => Promise<WorkerSubmission[]>;
  approveSubmission: (id: number) => Promise<{ success: boolean; error?: string }>;
  deleteSubmission?: (id: number | string) => Promise<{ success: boolean; error?: string }>;
  deleteSubmissions?: (ids: (number | string)[]) => Promise<{ success: boolean; error?: string }>;
  getFlocks: () => Promise<Flock[]>;
  addFlock: (flock: Flock) => Promise<{ success: boolean; id: number; error?: string }>;
  getDailyLogs: (flockId: number) => Promise<DailyLog[]>;
  saveDailyLog: (log: Omit<DailyLog, "id">, mediaBase64?: string, originalName?: string) => Promise<{ success: boolean; id: number; mediaUrl?: string; error?: string }>;
  
  // التحكم بنوافذ شريط العنوان المخصص
  minimize: () => void;
  maximize: () => void;
  close: () => void;
  isMaximized: () => Promise<boolean>;

  // ميزة النسخ الاحتياطي المحلي الفوري (Offline USB Backup)
  selectBackupDirectory: (opts?: { mode?: 'file' | 'folder' }) => Promise<string | null>;
  backupLocalData: (destDir: string) => Promise<{ success: boolean; message?: string; path?: string; backupFolderName?: string; error?: string }>;
  restoreLocalData?: (srcDir: string) => Promise<{ success: boolean; message?: string; error?: string; rolledBack?: boolean }>;
  openMediaFolder?: () => Promise<{ success: boolean; error?: string }>;
  clearAllSubmissionsAndMedia?: () => Promise<{ success: boolean; error?: string }>;
  openDataFolder?: () => Promise<{ success: boolean; error?: string }>;
  getPrimaryDataPath?: () => Promise<string>;

  // التحكم بالإقلاع الذاتي مع نظام التشغيل
  setAutostart: (enable: boolean) => Promise<{ success: boolean; error?: string }>;
  getAutostart: () => Promise<boolean>;

  // بصمة لابتوب المشروع والتحقق من فتح الإدارة مرتين
  getRegisteredFingerprint?: () => Promise<string>;
  saveRegisteredFingerprint?: (fingerprint: string) => Promise<void>;
  sendAdminHeartbeat?: (sessionId: string, userAgent: string) => Promise<{ success: boolean; conflict?: boolean; activeSession?: { userAgent: string; ip: string; lastSeen: number }; error?: string }>;
  forceClaimAdminSession?: (sessionId: string, userAgent: string) => Promise<{ success: boolean; error?: string }>;
  getLocalIP?: () => Promise<string>;
  openNewWindow?: (url: string, title: string) => Promise<void>;
}

declare global {
  interface Window {
    electron?: ElectronAPI;
  }
}

// دالة مساعدة لمعرفة الفئات التي يجب تنسيقها كأطباق فقط (طبق وبيضة) دون كرتونة
export function isTrayOnlyCategory(categoryOrKey: string): boolean {
  if (!categoryOrKey) return false;
  const normalized = categoryOrKey.trim().toLowerCase();
  
  // التحقق من مفاتيح النظام التقنية
  if (["rough", "broken", "dirty", "damaged"].includes(normalized)) {
    return true;
  }
  
  // التحقق من الأسماء العربية للفئات
  if (
    normalized.includes("خشن") ||
    normalized.includes("كسر") ||
    normalized.includes("مكسور") ||
    normalized.includes("متسخ") ||
    normalized.includes("تالف")
  ) {
    return true;
  }
  return false;
}

// دالة مساعدة لتنسيق البيض إلى كرتونة وطبق وبيضة بشكل احترافي وموحد في كافة أجزاء المشروع، وتدعم خيار الطبق فقط للفئات المستبعدة
export function formatEggsToCartons(totalEggs: number, categoryOrTrayOnly?: boolean | string): string {
  const isTray = typeof categoryOrTrayOnly === "boolean"
    ? categoryOrTrayOnly
    : (categoryOrTrayOnly ? isTrayOnlyCategory(categoryOrTrayOnly) : false);

  if (isTray) {
    const trays = Math.floor(totalEggs / 30);
    const eggs = totalEggs % 30;
    const parts: string[] = [];
    if (trays > 0) {
      parts.push(`${trays} طبق`);
    }
    if (eggs > 0) {
      parts.push(`${eggs} بيضة`);
    }
    return parts.length > 0 ? parts.join(" و ") : "0 طبق";
  }

  const cartons = Math.floor(totalEggs / 360);
  const remainingEggs = totalEggs % 360;
  const trays = Math.floor(remainingEggs / 30);
  const eggs = remainingEggs % 30;

  const parts: string[] = [];
  if (cartons > 0) {
    parts.push(`${cartons} كرتونة`);
  }
  if (trays > 0) {
    parts.push(`${trays} طبق`);
  }
  if (eggs > 0) {
    parts.push(`${eggs} بيضة`);
  }
  return parts.length > 0 ? parts.join(" و ") : "0 كرتونة";
}

export function formatEggsCompact(totalEggs: number, categoryOrTrayOnly?: boolean | string): string {
  const isTray = typeof categoryOrTrayOnly === "boolean"
    ? categoryOrTrayOnly
    : (categoryOrTrayOnly ? isTrayOnlyCategory(categoryOrTrayOnly) : false);

  if (isTray) {
    const trays = Math.floor(totalEggs / 30);
    const eggs = totalEggs % 30;
    const parts: string[] = [];
    if (trays > 0) parts.push(`${trays} ط`);
    if (eggs > 0) parts.push(`${eggs} ب`);
    return parts.length > 0 ? parts.join(" و ") : "0 ط";
  }

  const cartons = Math.floor(totalEggs / 360);
  const remainingEggs = totalEggs % 360;
  const trays = Math.floor(remainingEggs / 30);
  const eggs = remainingEggs % 30;

  const parts: string[] = [];
  if (cartons > 0) parts.push(`${cartons} ك`);
  if (trays > 0) parts.push(`${trays} ط`);
  if (eggs > 0) parts.push(`${eggs} ب`);
  return parts.length > 0 ? parts.join(" و ") : "0 ك";
}

// System Error Handling Types & Categories
export type ErrorCategory =
  | 'VALIDATION_ERROR'
  | 'NETWORK_ERROR'
  | 'DATABASE_ERROR'
  | 'AUTHENTICATION_ERROR'
  | 'AUTHORIZATION_ERROR'
  | 'TAMPERING_DETECTED_ERROR'
  | 'TIMEOUT_ERROR'
  | 'STORAGE_ERROR'
  | 'UNKNOWN_ERROR';

export type ErrorSeverity = 'info' | 'warning' | 'error' | 'critical';

export interface AppErrorPayload {
  code: ErrorCategory | string;
  statusCode: number;
  isOperational: boolean;
  message: string;
  userMessage: string;
  timestamp: number;
  severity?: ErrorSeverity;
  context?: string;
  details?: string;
}
