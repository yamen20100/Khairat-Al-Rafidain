import { Flock, DailyLog, WorkerSubmission, ElectronAPI } from "../types";

/**
 * جسر الاتصال الذكي لـ Electron وقاعدة البيانات المحلية الإدارية (Local DB Router)
 * تم تطويره ليدعم:
 * 1. حفظ البيانات كلها في قاعدة بيانات الخادم المركزي (local JSON-file database) آمنة من مسح كاش المتصفح.
 * 2. حفظ صور وفيديوهات الملاحظات في مجلد خاص بالمشروع (uploads/).
 * 3. المحاكاة الكاملة والتراجع التدريجي الآمن (Graceful Degradation) باستخدام LocalStorage عند تشغيل التطبيق في وضع عدم الاتصال بالخادم.
 */

const hasNativeElectron = typeof window !== "undefined" && !!(window as any).electron;

// قاعدة بيانات محاكاة محلية داخل الـ browser في حال التشغيل بدون Electron وبدون اتصال بالخادم
const sanitizeSubmissions = (submissions: any[]): any[] => {
  if (!Array.isArray(submissions)) return submissions;
  return submissions.map(sub => {
    if (!sub || typeof sub !== "object") return sub;
    
    // 1. Sanitize the stringified .value
    let valueStr = sub.value;
    if (typeof valueStr === "string" && valueStr.includes("data:")) {
      try {
        const parsed = JSON.parse(valueStr);
        let modified = false;
        
        if (parsed && typeof parsed === "object") {
          // If imageUrl is a giant base64
          if (parsed.imageUrl && parsed.imageUrl.startsWith("data:")) {
            parsed.imageUrl = sub.media_path || "";
            modified = true;
          }
          // Check other fields for large base64 strings
          for (const k in parsed) {
            if (typeof parsed[k] === "string" && parsed[k].startsWith("data:") && parsed[k].length > 1000) {
              parsed[k] = sub.media_path || "";
              modified = true;
            }
          }
        }
        
        if (modified) {
          valueStr = JSON.stringify(parsed);
        }
      } catch (e) {
        console.warn("Failed to sanitize stringified value JSON:", e);
      }
    }
    
    // 2. If the main media_path is a huge base64 string, replace it if it is extremely large
    let mediaPath = sub.media_path;
    if (typeof mediaPath === "string" && mediaPath.startsWith("data:") && mediaPath.length > 500000) {
      mediaPath = "/khairat_management_media/fallback_heavy_image.png";
    }

    return {
      ...sub,
      value: valueStr,
      media_path: mediaPath
    };
  });
};

const getBrowserStore = <T>(key: string, defaultVal: T): T => {
  if (typeof window === "undefined") return defaultVal;
  const data = localStorage.getItem(`kf_sqlite_mock_${key}`);
  return data ? JSON.parse(data) : defaultVal;
};

const setBrowserStore = <T>(key: string, value: T): void => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(`kf_sqlite_mock_${key}`, JSON.stringify(value));
  } catch (err) {
    console.error(`[مخزن المتصفح المحلي]: فشل حفظ ${key} في localStorage بسبب امتلاء السعة.`, err);
    // If it's the submissions key, we can try to clear or purge older/heavier records to keep it running!
    if (key === "submissions" && Array.isArray(value)) {
      console.warn("Attempting emergency cleanup of submissions to fit in localStorage quota...");
      const sanitized = sanitizeSubmissions(value as any[]);
      try {
        localStorage.setItem(`kf_sqlite_mock_${key}`, JSON.stringify(sanitized));
        console.log("Emergency cleanup successful! Submissions saved after stripping heavy assets.");
      } catch (innerErr) {
        // If it still fails, let's keep only the last 5 submissions
        console.warn("Quota still exceeded. Purging older submissions in local backup storage...");
        const microList = sanitized.slice(-5);
        try {
          localStorage.setItem(`kf_sqlite_mock_${key}`, JSON.stringify(microList));
          console.log("Saved only the last 5 submissions in local storage backup successfully.");
        } catch (finalErr) {
          console.error("Critical: Could not write submissions to localStorage even after extreme purge.", finalErr);
        }
      }
    }
  }
};

// تنظيف فوري لقاعدة البيانات المحلية المحاكية لمنع حدوث مشاكل السعة الممتلئة (LocalStorage Quota)
if (typeof window !== "undefined") {
  try {
    const rawSubmissions = localStorage.getItem("kf_sqlite_mock_submissions");
    if (rawSubmissions) {
      const parsed = JSON.parse(rawSubmissions);
      if (Array.isArray(parsed)) {
        const cleaned = sanitizeSubmissions(parsed);
        localStorage.setItem("kf_sqlite_mock_submissions", JSON.stringify(cleaned));
        console.log("Cleaned up local storage mock submissions successfully on startup.");
      }
    }
  } catch (err) {
    console.warn("Failed automatic cleanup of browser mock submissions, performing hard reset...", err);
    try {
      localStorage.removeItem("kf_sqlite_mock_submissions");
    } catch (e) {}
  }
}

// جلب البيانات من الخادم المركزي أو التراجع التدريجي الآمن لـ LocalStorage
const getSessionHeader = (): Record<string, string> => {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("kf_session_token");
    if (token) headers["x-session-token"] = token;
  }
  return headers;
};

const getServerStore = async <T>(key: string, defaultVal: T): Promise<T> => {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(`/api/db/get/${key}`, { 
      signal: controller.signal,
      headers: getSessionHeader()
    });
    clearTimeout(timeoutId);
    const data = await res.json();
    if (data.success && data.value !== null) {
      // مزامنة المخزن المحلي كنسخة احتياطية
      setBrowserStore(key, data.value);
      return data.value as T;
    }
  } catch (err) {
    console.warn(`[اتصال قاعدة البيانات]: خادم الإدارة غير متصل، تم التراجع لاستخدام قاعدة البيانات المحلية المتصفحة لـ ${key}.`, err);
  }
  return getBrowserStore(key, defaultVal);
};

// حفظ البيانات في الخادم المركزي وتحديث المخزن المحلي بالمتصفح
const setServerStore = async <T>(key: string, value: T): Promise<void> => {
  try {
    const current = await fetch(`/api/db/get/${encodeURIComponent(key)}`, { headers: getSessionHeader() });
    const currentBody = await current.json().catch(() => ({}));
    if (!current.ok) throw new Error(currentBody.error || `فشل قراءة ${key} من الخادم (HTTP ${current.status})`);
    const expectedVersion = currentBody.value !== null && currentBody.value !== undefined ? currentBody.version : undefined;
    const response = await fetch("/api/db/save", {
      method: "POST",
      headers: getSessionHeader(),
      body: JSON.stringify({ key, value, ...(expectedVersion !== undefined ? { expectedVersion } : {}) })
    });
    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      throw new Error(errorBody.error || `فشل حفظ ${key} في الخادم (HTTP ${response.status})`);
    }
    setBrowserStore(key, value);
  } catch (err) {
    console.error(`[اتصال قاعدة البيانات]: تعذر مزامنة حفظ ${key} مع خادم الإدارة الرئيسي.`, err);
    throw err;
  }
};

// رفع ملفات الميديا (الصور الملاحظات) للخادم ليتم حفظها في مجلد خاص بالمشروع
const uploadMediaToServer = async (mediaBase64: string, originalName?: string): Promise<string> => {
  if (!mediaBase64) return "";
  // إذا كانت الصورة قد حُفِظت ورُفِعت سابقاً أو كانت رابطاً جاهزاً، تعاد كما هي بدون إعادة رفع
  if (mediaBase64.startsWith("/uploads/") || mediaBase64.startsWith("/khairat_management_media/") || mediaBase64.startsWith("http://") || mediaBase64.startsWith("https://") || mediaBase64.startsWith("media://")) {
    return mediaBase64;
  }
  try {
    const res = await fetch("/api/db/upload-media", {
      method: "POST",
      headers: getSessionHeader(),
      body: JSON.stringify({ mediaBase64, originalName })
    });
    const data = await res.json();
    if (data.success && data.url) {
      return data.url; // يعيد مسار الملف المرفوع مثل /uploads/12345_photo.png
    }
  } catch (err) {
    console.warn("[رفع الصور]: تعذر رفع الصورة للخادم المركزي، تم استخدام ترميز Base64 محلياً كبديل مؤقت.", err);
  }
  return mediaBase64; // العودة للقيمة الأصلية في حال فشل الخادم
};

// تهيئة بيانات افتراضية محاكاة للقطعان في المتصفح لتجربة تفاعلية
if (typeof window !== "undefined" && !localStorage.getItem("kf_sqlite_mock_flocks")) {
  const defaultFlocks: Flock[] = [
    { id: 1, name: "قطيع القاعة الأولى A", breed: "هاي سكس بني (Hy-Line)", initial_count: 8500, current_count: 8432, status: "نشط" },
    { id: 2, name: "قطيع القاعة الثانية B", breed: "لوهمان أبيض (Lohmann)", initial_count: 9000, current_count: 8873, status: "نشط" },
  ];
  setBrowserStore("flocks", defaultFlocks);
}

// إنشاء جسر الاتصال الموحد لقاعدة البيانات الاحترافية
export const electronBridge: ElectronAPI = {
  isElectron: hasNativeElectron,

  // 1. حفظ طلبات ومحاضر عمال الدواجن (العلف، البيض، النفوق) ومزامنتها للخادم
  saveSubmission: async (submission, mediaBase64, originalName) => {
    if (hasNativeElectron && window.electron?.saveSubmission) {
      return await window.electron.saveSubmission(submission, mediaBase64, originalName);
    }

    console.log("🖥️ [قاعدة بيانات الإدارة]: جاري حفظ النموذج في الخادم المركزي الموحد...");
    
    // استخراج الصورة من القيمة المرفقة إن وجدت
    let extractedImgFromValue = "";
    try {
      const parsedVal = JSON.parse(submission.value);
      if (parsedVal && parsedVal.imageUrl) {
        extractedImgFromValue = parsedVal.imageUrl;
      }
    } catch (e) {}

    const imgToUpload = mediaBase64 || extractedImgFromValue;

    // رفع الصورة إلى المجلد الخاص بالمشروع على السيرفر
    let finalPath = "";
    if (imgToUpload) {
      finalPath = await uploadMediaToServer(imgToUpload, originalName);
    } else if (originalName) {
      finalPath = `media://${originalName}`;
    }

    const submissions = await getServerStore<WorkerSubmission[]>("submissions", []);
    const newId = submissions.length > 0 ? Math.max(...submissions.map(s => s.id || 0)) + 1 : 1;

    // Parse and sanitize the value to strip heavy base64 strings and replace them with the lightweight static path
    let sanitizedValue = submission.value;
    try {
      const parsedVal = JSON.parse(submission.value);
      if (parsedVal && typeof parsedVal === "object") {
        if (finalPath) {
          parsedVal.imageUrl = finalPath;
        }
        sanitizedValue = JSON.stringify(parsedVal);
      }
    } catch (e) {
      console.warn("Failed to sanitize submission value JSON in saveSubmission:", e);
    }

    const newSubmission: WorkerSubmission = {
      ...submission,
      value: sanitizedValue,
      id: newId,
      status: "pending",
      submission_date: new Date().toISOString(),
      media_path: finalPath || imgToUpload || "",
    };

    submissions.push(newSubmission);
    await setServerStore("submissions", submissions);

    // Auto-broadcast submission event to server alerts hub
    try {
      let parsedValData: any = null;
      try {
        if (submission.value) parsedValData = JSON.parse(submission.value);
      } catch (e) {}

      const typeStr = (newSubmission.form_type || "").toLowerCase();
      const flockStr = String(newSubmission.flock_id || "");
      const isJoint1 = typeStr.includes("hall1") ||
                       typeStr.includes("hall_1") ||
                       typeStr.includes("joint1") ||
                       typeStr.includes("joint_1") ||
                       (typeStr === "bird_movement" && (flockStr === "1" || flockStr === ""));
      const isJoint2 = typeStr.includes("hall2") ||
                       typeStr.includes("hall_2") ||
                       typeStr.includes("joint2") ||
                       typeStr.includes("joint_2") ||
                       (typeStr === "bird_movement" && flockStr === "2");
      const category = typeStr.includes("egg") ? "egg" :
                       typeStr.includes("feed") ? "feed" :
                       isJoint1 ? "joint1" :
                       isJoint2 ? "joint2" : "portals";
      
      const subDate = (newSubmission as any).date || (parsedValData && parsedValData.date) || new Date().toISOString().split("T")[0];

      fetch("/api/worker/notify-submission", {
        method: "POST",
        headers: getSessionHeader(),
        body: JSON.stringify({
          id: `submission_${newSubmission.id}`,
          senderName: newSubmission.worker_name || "عامل ميداني",
          role: (newSubmission as any).role || "بوابات العمال",
          category,
          title: `تقرير وارد: ${newSubmission.form_type || 'طلب/تقرير ميداني'}`,
          message: `قام العامل (${newSubmission.worker_name || 'عامل ميداني'}) برفع تقرير جديد بنجاح.`,
          mediaUrl: finalPath || imgToUpload || "",
          timestamp: Date.now(),
          date: subDate,
          formattedTime: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
          data: parsedValData && typeof parsedValData === "object" ? parsedValData : undefined
        })
      }).catch(() => {});
    } catch (notifyErr) {
      console.warn("Auto notify on saveSubmission warning:", notifyErr);
    }

    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("kf_gallery_reset"));
      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new Event("egg-data-updated"));
      window.dispatchEvent(new Event("joint-data-updated"));
      window.dispatchEvent(new Event("kf_data_updated"));
    }

    return {
      success: true,
      id: newId,
      mediaUrl: finalPath || undefined,
    };
  },

  // 2. جلب جميع طلبات العمال لعرضها في لوحة الإدارة للموافقة عليها من الخادم المركزي
  getSubmissions: async () => {
    if (hasNativeElectron && window.electron?.getSubmissions) {
      try {
        const res = await window.electron.getSubmissions();
        if (Array.isArray(res)) return res;
      } catch (e) {
        console.warn("Electron getSubmissions failed, falling back to server store:", e);
      }
    }
    return await getServerStore<WorkerSubmission[]>("submissions", []);
  },

  // 3. الموافقة على طلب العامل وتحديث تأثيره على القطعان في الخادم المركزي
  approveSubmission: async (id) => {
    if (hasNativeElectron && window.electron?.approveSubmission) {
      try {
        const res = await window.electron.approveSubmission(id);
        if (res && res.success) return res;
      } catch (e) {
        console.warn("Electron approveSubmission failed, falling back to server store:", e);
      }
    }

    const submissions = await getServerStore<WorkerSubmission[]>("submissions", []);
    const flocks = await getServerStore<Flock[]>("flocks", []);

    const subIdx = submissions.findIndex((s) => s.id === id);
    if (subIdx === -1) {
      return { success: false, error: "طلب العامل غير موجود!" };
    }

    const submission = submissions[subIdx];
    if (submission.status === "approved") {
      return { success: true };
    }

    // معالجة القيمة وحساب النفوق أو تحديث العدد الحالي للقطيع
    const targetFlock = flocks.find((f) => f.id === submission.flock_id);
    if (targetFlock) {
      try {
        const dataVal = JSON.parse(submission.value);
        if (submission.form_type === "bird_movement" && dataVal.deaths) {
          // خصم الوفيات من العدد الحالي للقطيع
          targetFlock.current_count = Math.max(0, targetFlock.current_count - Number(dataVal.deaths));
        }
      } catch (e) {
        // إذا كانت القيمة رقماً مفرداً وليس JSON
        const numVal = Number(submission.value);
        if (!isNaN(numVal) && submission.form_type === "bird_movement") {
          targetFlock.current_count = Math.max(0, targetFlock.current_count - numVal);
        }
      }
    }

    // تحديث حالة الطلب إلى مقبول
    submission.status = "approved";
    await setServerStore("submissions", submissions);
    await setServerStore("flocks", flocks);

    return { success: true };
  },

  deleteSubmission: async (id: number | string) => {
    if (hasNativeElectron && (window.electron as any)?.deleteSubmission) {
      try {
        return await (window.electron as any).deleteSubmission(id);
      } catch (e) {}
    }
    const submissions = await getServerStore<WorkerSubmission[]>("submissions", []);
    const filtered = submissions.filter((s) => String(s.id) !== String(id));
    await setServerStore("submissions", filtered);
    return { success: true };
  },

  deleteSubmissions: async (ids: (number | string)[]) => {
    if (hasNativeElectron && (window.electron as any)?.deleteSubmissions) {
      try {
        return await (window.electron as any).deleteSubmissions(ids);
      } catch (e) {}
    }
    const submissions = await getServerStore<WorkerSubmission[]>("submissions", []);
    const idSet = new Set(ids.map((i) => String(i)));
    const filtered = submissions.filter((s) => !idSet.has(String(s.id)));
    await setServerStore("submissions", filtered);
    return { success: true };
  },

  // 4. جلب قائمة القطعان الحالية بالكامل من الخادم المركزي
  getFlocks: async () => {
    if (hasNativeElectron && window.electron?.getFlocks) {
      try {
        const res = await window.electron.getFlocks();
        if (Array.isArray(res)) return res;
      } catch (e) {
        console.warn("Electron getFlocks failed, falling back to server store:", e);
      }
    }
    return await getServerStore<Flock[]>("flocks", []);
  },

  // 5. إضافة قطيع دواجن جديد في قاعدة البيانات المركزية
  addFlock: async (flock) => {
    if (hasNativeElectron && window.electron?.addFlock) {
      try {
        const res = await window.electron.addFlock(flock);
        if (res && res.success) return res;
      } catch (e) {
        console.warn("Electron addFlock failed, falling back to server store:", e);
      }
    }

    const flocks = await getServerStore<Flock[]>("flocks", []);
    const newId = flocks.length > 0 ? Math.max(...flocks.map(f => f.id || 0)) + 1 : 1;
    const newFlock = { ...flock, id: newId };
    flocks.push(newFlock);
    await setServerStore("flocks", flocks);
    return { success: true, id: newId };
  },

  // 6. جلب السجلات اليومية الخاصة بقطيع معين للتدقيق المالي والتشغيلي
  getDailyLogs: async (flockId) => {
    if (hasNativeElectron && window.electron?.getDailyLogs) {
      try {
        const res = await window.electron.getDailyLogs(flockId);
        if (Array.isArray(res)) return res;
      } catch (e) {
        console.warn("Electron getDailyLogs failed, falling back to server store:", e);
      }
    }
    const logs = await getServerStore<DailyLog[]>("daily_logs", []);
    return logs.filter((l) => l.flock_id === flockId);
  },

  // 7. حفظ سجل يومي مكتمل ومصادق عليه للقطيع مع الصورة في الخادم
  saveDailyLog: async (log, mediaBase64, originalName) => {
    if (hasNativeElectron && window.electron?.saveDailyLog) {
      try {
        const res = await window.electron.saveDailyLog(log, mediaBase64, originalName);
        if (res && res.success) return res;
      } catch (e) {
        console.warn("Electron saveDailyLog failed, falling back to server store:", e);
      }
    }

    // حفظ الصورة بالمشروع
    let finalPath = "";
    if (mediaBase64) {
      finalPath = await uploadMediaToServer(mediaBase64, originalName);
    } else if (originalName) {
      finalPath = `media://${originalName}`;
    }

    const logs = await getServerStore<DailyLog[]>("daily_logs", []);
    const newId = logs.length > 0 ? Math.max(...logs.map(l => l.id || 0)) + 1 : 1;

    const newLog: DailyLog = {
      ...log,
      id: newId,
      image_or_video_path: finalPath,
    };

    logs.push(newLog);
    await setServerStore("daily_logs", logs);

    return {
      success: true,
      id: newId,
      mediaUrl: finalPath || undefined,
    };
  },

  // 8. التحكم بنوافذ شريط العنوان المخصص
  minimize: async () => {
    if (hasNativeElectron && window.electron?.minimize) {
      window.electron.minimize();
    } else {
      console.warn("[إلكترون]: تصغير النافذة متاح فقط عند تشغيل التطبيق المكتبي.");
    }
  },

  maximize: async () => {
    if (hasNativeElectron && window.electron?.maximize) {
      window.electron.maximize();
    } else {
      console.warn("[إلكترون]: تكبير النافذة متاح فقط عند تشغيل التطبيق المكتبي.");
    }
  },

  close: async () => {
    if (hasNativeElectron && window.electron?.close) {
      window.electron.close();
    } else {
      console.warn("[إلكترون]: إغلاق النافذة متاح فقط عند تشغيل التطبيق المكتبي.");
    }
  },

  isMaximized: async () => {
    if (hasNativeElectron && window.electron?.isMaximized) {
      return await window.electron.isMaximized();
    }
    return false;
  },

  // 9. ميزة النسخ الاحتياطي المحلي الفوري (Offline USB Backup)
  selectBackupDirectory: async (opts?: { mode?: 'file' | 'folder' }) => {
    if (hasNativeElectron && window.electron?.selectBackupDirectory) {
      return await window.electron.selectBackupDirectory(opts);
    }
    if (typeof window !== "undefined" && (window as any).showDirectoryPicker && opts?.mode !== 'file') {
      try {
        const handle = await (window as any).showDirectoryPicker();
        if (handle && handle.name) {
          return handle.name;
        }
      } catch (e) {
        // User cancelled or fallback
      }
    }
    const defaultPath = localStorage.getItem("kf_offline_backup_path") || "data/backups";
    const userPath = window.prompt("أدخل مسار الفلاش ميموري (USB) أو المجلد الخارجي المفضل للنسخ الاحتياطي والاستعادة:", defaultPath);
    return userPath && userPath.trim().length > 0 ? userPath.trim() : defaultPath;
  },

  backupLocalData: async (destDir) => {
    if (hasNativeElectron && window.electron?.backupLocalData) {
      return await window.electron.backupLocalData(destDir);
    }
    try {
      const secret = (typeof sessionStorage !== "undefined" && sessionStorage.getItem("kf_admin_secret")) || 
                     (typeof localStorage !== "undefined" && localStorage.getItem("kf_admin_secret")) || "";
      const res = await fetch("/api/db/backup", {
        method: "POST",
        headers: { ...getSessionHeader(), ...(secret ? { "x-admin-secret": secret } : {}) },
        body: JSON.stringify({ destDir })
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  restoreLocalData: async (srcDir) => {
    if (hasNativeElectron && window.electron?.restoreLocalData) {
      return await window.electron.restoreLocalData(srcDir);
    }
    try {
      const secret = (typeof sessionStorage !== "undefined" && sessionStorage.getItem("kf_admin_secret")) || 
                     (typeof localStorage !== "undefined" && localStorage.getItem("kf_admin_secret")) || "";
      const res = await fetch("/api/db/restore", {
        method: "POST",
        headers: { ...getSessionHeader(), ...(secret ? { "x-admin-secret": secret } : {}) },
        body: JSON.stringify({ srcDir })
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  openMediaFolder: async () => {
    if (hasNativeElectron && window.electron?.openMediaFolder) {
      return await window.electron.openMediaFolder();
    }
    try {
      const res = await fetch("/api/db/open-folder", {
        method: "POST",
        headers: getSessionHeader(),
        body: JSON.stringify({ type: "media" })
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  openDataFolder: async () => {
    if (hasNativeElectron && window.electron?.openDataFolder) {
      return await window.electron.openDataFolder();
    }
    try {
      const res = await fetch("/api/db/open-folder", {
        method: "POST",
        headers: getSessionHeader(),
        body: JSON.stringify({ type: "data" })
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  getPrimaryDataPath: async () => {
    if (hasNativeElectron && window.electron?.getPrimaryDataPath) {
      return await window.electron.getPrimaryDataPath();
    }
    try {
      const res = await fetch("/api/db/data-path");
      const data = await res.json();
      if (data.success) return data.path;
    } catch (e) {
      // ignore
    }
    return "متصفح الويب (بيئة وهمية)";
  },

  // مسح وتصفير كافة طلبات العمال والصور المرفقة نهائياً عند إجراء التصفير الشامل
  clearAllSubmissionsAndMedia: async () => {
    // 1. مسح التخزين المحلي في المتصفح مع الحفاظ على إعدادات الأمان وكلمات المرور والبصمة
    const protectedKeys = [
      "kf_system_passwords",
      "kf_registered_fp",
      "kf_device_fingerprint",
      "kf_layout_density",
      "kf_app_theme",
      "kf_manual_local_ip"
    ];
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (
        key &&
        !protectedKeys.includes(key) &&
        (key.startsWith("kf_") ||
          key.startsWith("khairat_") ||
          key.includes("media") ||
          key.includes("submission") ||
          key.includes("log") ||
          key.includes("gallery") ||
          key.includes("photo") ||
          key.includes("image"))
      ) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));

    localStorage.removeItem("khairat_deleted_gallery_ids");
    localStorage.removeItem("kf_sqlite_mock_submissions");
    localStorage.removeItem("kf_sqlite_mock_daily_logs");
    localStorage.removeItem("kf_sqlite_mock_flocks");

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new CustomEvent("kf_gallery_reset"));
    }

    // 2. استدعاء خادم الإدارة لمسح الصور من مجلد المشروع وقاعدة البيانات المحلية
    try {
      const secret = (typeof sessionStorage !== "undefined" && sessionStorage.getItem("kf_admin_secret")) || 
                     (typeof localStorage !== "undefined" && localStorage.getItem("kf_admin_secret")) || "";
      const sessionToken = (typeof localStorage !== "undefined" && localStorage.getItem("kf_session_token")) || "";
      const response = await fetch("/api/db/clear-all", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(secret ? { "x-admin-secret": secret } : {}),
          ...(sessionToken ? { "x-session-token": sessionToken } : {})
        },
        body: JSON.stringify({
          factoryReset: true,
          confirmReset: true,
          ...(secret ? { adminSecret: secret } : {})
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.success !== true) {
        throw new Error(data.error || `فشل التصفير (${response.status})`);
      }
      return { success: true };
    } catch (e) {
      console.warn("فشل الاتصال بنقطة ضبط مصنع النظام في الخادم:", e);
      return { success: false, error: e instanceof Error ? e.message : "تعذر تنفيذ التصفير على الخادم" };
    }
  },

  // 10. التحكم بالإقلاع الذاتي مع نظام التشغيل
  setAutostart: async (enable) => {
    if (hasNativeElectron && window.electron?.setAutostart) {
      return await window.electron.setAutostart(enable);
    }
    localStorage.setItem("kf_mock_autostart", String(enable));
    return { success: true };
  },

  getAutostart: async () => {
    if (hasNativeElectron && window.electron?.getAutostart) {
      return await window.electron.getAutostart();
    }
    return localStorage.getItem("kf_mock_autostart") === "true";
  },

  getLocalIP: async (): Promise<string> => {
    try {
      const { detectAndSyncLocalIp, getActiveLocalIp } = await import("./networkUtils");
      const result = await detectAndSyncLocalIp();
      return result.primaryIP || getActiveLocalIp();
    } catch (e) {
      return "192.168.1.50";
    }
  },

  openNewWindow: async (url: string, title: string): Promise<void> => {
    window.open(url, "_blank");
  },

  // بصمة لابتوب المشروع والتحقق من فتح الإدارة مرتين
  getRegisteredFingerprint: async (): Promise<string> => {
    return await getServerStore<string>("registered_admin_fingerprint", "");
  },

  saveRegisteredFingerprint: async (fingerprint: string): Promise<void> => {
    await setServerStore("registered_admin_fingerprint", fingerprint);
  },

  sendAdminHeartbeat: async (sessionId: string, userAgent: string) => {
    try {
      const res = await fetch("/api/admin/heartbeat", {
        method: "POST",
        headers: getSessionHeader(),
        body: JSON.stringify({ sessionId, userAgent })
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  forceClaimAdminSession: async (sessionId: string, userAgent: string) => {
    try {
      const res = await fetch("/api/admin/force-claim", {
        method: "POST",
        headers: getSessionHeader(),
        body: JSON.stringify({ sessionId, userAgent })
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },
};

// تسجيل الدعم لـ window.electron لضمان عمل كافة الكود القديم مع تاوري دون تعديل
if (typeof window !== "undefined") {
  try {
    if (!(window as any).electron) {
      (window as any).electron = electronBridge;
    }
  } catch (e) {
    console.warn("Could not assign window.electron (read-only native object).");
  }
}
