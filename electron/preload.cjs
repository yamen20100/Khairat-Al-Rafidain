/**
 * Electron Preload Script - Production Security & IPC Bridge
 * مشروع: "نظام إدارة ومزامنة دواجن خيرات الرافدين"
 * 
 * يربط نافذة رندر React بسياق النظام الرئيسي بشكل آمن ومعزول (Context Isolation)
 */

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electron", {
  isElectron: true,

  // --- 1. إدارة وسجلات العمال والميدان ---
  saveSubmission: (submission, mediaBase64, originalName) =>
    ipcRenderer.invoke("save-submission", submission, mediaBase64, originalName),

  getSubmissions: () =>
    ipcRenderer.invoke("get-submissions"),

  approveSubmission: (id) =>
    ipcRenderer.invoke("approve-submission", id),

  deleteSubmission: (id) =>
    ipcRenderer.invoke("delete-submission", id),

  deleteSubmissions: (ids) =>
    ipcRenderer.invoke("delete-submissions", ids),

  // --- 2. إدارة القطعان والسجلات اليومية ---
  getFlocks: () =>
    ipcRenderer.invoke("get-flocks"),

  addFlock: (flock) =>
    ipcRenderer.invoke("add-flock", flock),

  getDailyLogs: (flockId) =>
    ipcRenderer.invoke("get-daily-logs", flockId),

  saveDailyLog: (log, mediaBase64, originalName) =>
    ipcRenderer.invoke("save-daily-log", log, mediaBase64, originalName),

  // --- 3. التحكم بنوافذ سطح المكتب (Desktop Window Controls) ---
  minimize: () =>
    ipcRenderer.invoke("window-minimize"),

  maximize: () =>
    ipcRenderer.invoke("window-maximize"),

  close: () =>
    ipcRenderer.invoke("window-close"),

  isMaximized: () =>
    ipcRenderer.invoke("window-is-maximized"),

  // --- 4. إدارة المسارات والنسخ الاحتياطي ومستكشف الملفات (Windows Explorer) ---
  selectBackupDirectory: (opts) =>
    ipcRenderer.invoke("select-backup-directory", opts),

  backupLocalData: (destDir) =>
    ipcRenderer.invoke("backup-local-data", destDir),

  restoreLocalData: (srcDir) =>
    ipcRenderer.invoke("restore-local-data", srcDir),

  openMediaFolder: () =>
    ipcRenderer.invoke("open-media-folder"),

  openDataFolder: () =>
    ipcRenderer.invoke("open-data-folder"),

  getPrimaryDataPath: () =>
    ipcRenderer.invoke("get-primary-data-path"),

  // --- 5. التشغيل التلقائي مع بدء تشغيل Windows ---
  setAutostart: (enable) =>
    ipcRenderer.invoke("set-autostart", enable),

  getAutostart: () =>
    ipcRenderer.invoke("get-autostart"),

  // --- 6. فحص الشبكة المحلية وعناوين IP ---
  getNetworkInfo: () =>
    ipcRenderer.invoke("get-network-info"),

  getLocalIP: () =>
    ipcRenderer.invoke("get-local-ip"),

  // --- 7. التحقق من بصمة الجهاز وقفل الجلسات المزدوجة ---
  getRegisteredFingerprint: () =>
    ipcRenderer.invoke("get-registered-fingerprint"),

  saveRegisteredFingerprint: (fingerprint) =>
    ipcRenderer.invoke("save-registered-fingerprint", fingerprint),

  sendAdminHeartbeat: (sessionId, userAgent) =>
    ipcRenderer.invoke("send-admin-heartbeat", sessionId, userAgent)
});
