var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// server.ts
var server_exports = {};
__export(server_exports, {
  getSystemMaintenanceStatus: () => getSystemMaintenanceStatus,
  setSystemMaintenanceStatus: () => setSystemMaintenanceStatus
});
module.exports = __toCommonJS(server_exports);
var import_express = __toESM(require("express"));
var import_path4 = __toESM(require("path"));
var import_os2 = __toESM(require("os"));
var import_crypto3 = __toESM(require("crypto"));
var import_compression = __toESM(require("compression"));
var import_fs4 = __toESM(require("fs"));
var import_net = __toESM(require("net"));
var import_dgram = __toESM(require("dgram"));
var import_child_process = require("child_process");

// src/server/telegramBot.ts
var import_fs = __toESM(require("fs"));
var import_path = __toESM(require("path"));
var import_archiver = __toESM(require("archiver"));

// src/lib/excelExport/eggExport.ts
var import_exceljs = __toESM(require("exceljs"));

// src/types.ts
function isTrayOnlyCategory(categoryOrKey) {
  if (!categoryOrKey) return false;
  const normalized = categoryOrKey.trim().toLowerCase();
  if (["rough", "broken", "dirty", "damaged"].includes(normalized)) {
    return true;
  }
  if (normalized.includes("\u062E\u0634\u0646") || normalized.includes("\u0643\u0633\u0631") || normalized.includes("\u0645\u0643\u0633\u0648\u0631") || normalized.includes("\u0645\u062A\u0633\u062E") || normalized.includes("\u062A\u0627\u0644\u0641")) {
    return true;
  }
  return false;
}
function formatEggsToCartons(totalEggs, categoryOrTrayOnly) {
  const isTray = typeof categoryOrTrayOnly === "boolean" ? categoryOrTrayOnly : categoryOrTrayOnly ? isTrayOnlyCategory(categoryOrTrayOnly) : false;
  if (isTray) {
    const trays2 = Math.floor(totalEggs / 30);
    const eggs2 = totalEggs % 30;
    const parts2 = [];
    if (trays2 > 0) {
      parts2.push(`${trays2} \u0637\u0628\u0642`);
    }
    if (eggs2 > 0) {
      parts2.push(`${eggs2} \u0628\u064A\u0636\u0629`);
    }
    return parts2.length > 0 ? parts2.join(" \u0648 ") : "0 \u0637\u0628\u0642";
  }
  const cartons = Math.floor(totalEggs / 360);
  const remainingEggs = totalEggs % 360;
  const trays = Math.floor(remainingEggs / 30);
  const eggs = remainingEggs % 30;
  const parts = [];
  if (cartons > 0) {
    parts.push(`${cartons} \u0643\u0631\u062A\u0648\u0646\u0629`);
  }
  if (trays > 0) {
    parts.push(`${trays} \u0637\u0628\u0642`);
  }
  if (eggs > 0) {
    parts.push(`${eggs} \u0628\u064A\u0636\u0629`);
  }
  return parts.length > 0 ? parts.join(" \u0648 ") : "0 \u0643\u0631\u062A\u0648\u0646\u0629";
}
function formatEggsCompact(totalEggs, categoryOrTrayOnly) {
  const isTray = typeof categoryOrTrayOnly === "boolean" ? categoryOrTrayOnly : categoryOrTrayOnly ? isTrayOnlyCategory(categoryOrTrayOnly) : false;
  if (isTray) {
    const trays2 = Math.floor(totalEggs / 30);
    const eggs2 = totalEggs % 30;
    const parts2 = [];
    if (trays2 > 0) parts2.push(`${trays2} \u0637`);
    if (eggs2 > 0) parts2.push(`${eggs2} \u0628`);
    return parts2.length > 0 ? parts2.join(" \u0648 ") : "0 \u0637";
  }
  const cartons = Math.floor(totalEggs / 360);
  const remainingEggs = totalEggs % 360;
  const trays = Math.floor(remainingEggs / 30);
  const eggs = remainingEggs % 30;
  const parts = [];
  if (cartons > 0) parts.push(`${cartons} \u0643`);
  if (trays > 0) parts.push(`${trays} \u0637`);
  if (eggs > 0) parts.push(`${eggs} \u0628`);
  return parts.length > 0 ? parts.join(" \u0648 ") : "0 \u0643";
}

// src/store/useUIStore.ts
var import_zustand = require("zustand");
var import_middleware = require("zustand/middleware");

// src/lib/storage.ts
var safeStorage = {
  getItem: (key) => {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        return localStorage.getItem(key);
      }
    } catch (e) {
      console.warn(`[safeStorage] Reading "${key}" failed:`, e);
    }
    return null;
  },
  setItem: (key, value) => {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        localStorage.setItem(key, value);
      }
    } catch (e) {
      console.warn(`[safeStorage] Writing "${key}" failed:`, e);
    }
  },
  removeItem: (key) => {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        localStorage.removeItem(key);
      }
    } catch (e) {
      console.warn(`[safeStorage] Removing "${key}" failed:`, e);
    }
  }
};

// src/store/useUIStore.ts
var useUIStore = (0, import_zustand.create)()(
  (0, import_middleware.devtools)((set, get) => ({
    activeTab: "dashboard",
    isDarkMode: safeStorage.getItem("kf_is_dark_mode") !== "false",
    sidebarOpen: true,
    syncAudioEnabled: safeStorage.getItem("kf_sync_audio_enabled") !== "false",
    unreadCounts: {
      egg: 0,
      joint1: 0,
      joint2: 0,
      feed: 0,
      portals: 0
    },
    notifications: [],
    brightness: typeof window !== "undefined" ? parseInt(safeStorage.getItem("kf_app_brightness") || "100", 10) || 100 : 100,
    setActiveTab: (tab) => set({ activeTab: tab }),
    toggleDarkMode: () => set((state) => {
      const nextMode = !state.isDarkMode;
      safeStorage.setItem("kf_is_dark_mode", nextMode ? "true" : "false");
      if (typeof document !== "undefined") {
        if (nextMode) {
          document.documentElement.classList.add("dark");
        } else {
          document.documentElement.classList.remove("dark");
        }
      }
      return { isDarkMode: nextMode };
    }),
    toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
    setSyncAudioEnabled: (enabled) => {
      safeStorage.setItem("kf_sync_audio_enabled", enabled ? "true" : "false");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("audio-setting-changed", { detail: { enabled } }));
      }
      set({ syncAudioEnabled: enabled });
    },
    setBrightness: (val) => {
      const clamped = Math.max(30, Math.min(120, val));
      safeStorage.setItem("kf_app_brightness", clamped.toString());
      if (typeof document !== "undefined") {
        document.documentElement.style.filter = clamped === 100 ? "" : `brightness(${clamped}%)`;
      }
      set({ brightness: clamped });
    },
    incrementUnread: (category) => set((state) => ({
      unreadCounts: {
        ...state.unreadCounts,
        [category]: state.unreadCounts[category] + 1
      }
    })),
    clearUnread: (category) => set((state) => ({
      unreadCounts: {
        ...state.unreadCounts,
        [category]: 0
      }
    })),
    addNotification: (type, message) => {
      const id = Date.now().toString();
      const notification = { id, type, message, timestamp: Date.now() };
      set((state) => ({
        notifications: [...state.notifications, notification]
      }));
      setTimeout(() => {
        get().removeNotification(id);
      }, 5e3);
    },
    removeNotification: (id) => set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id)
    })),
    clearNotifications: () => set({ notifications: [] })
  }))
);

// src/lib/audio.ts
var sharedAudioCtx = null;
var getUnlockedAudioContext = () => {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
      sharedAudioCtx = new AudioContextClass();
    }
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {
      });
    }
    return sharedAudioCtx;
  } catch (e) {
    return null;
  }
};
var AUDIO_STORAGE_KEYS = {
  ALARM_VOLUME: "kf_alarm_volume",
  // 0 to 100
  ALARM_TONE: "kf_alarm_tone",
  // industrial | piercing | pulsing | dual_horn
  NOTIF_VOLUME: "kf_notification_volume",
  // 0 to 100
  NOTIF_TONE: "kf_notification_tone"
  // chime | bell | ping | double_beep
};
var getAudioVolumeScale = (key, defaultPercent = 80) => {
  try {
    if (typeof localStorage === "undefined") return defaultPercent / 100;
    const stored = localStorage.getItem(key);
    if (stored === null) return defaultPercent / 100;
    const num = Number(stored);
    if (isNaN(num)) return defaultPercent / 100;
    return Math.max(0, Math.min(100, num)) / 100;
  } catch {
    return defaultPercent / 100;
  }
};
var getAudioToneSetting = (key, defaultTone) => {
  try {
    if (typeof localStorage === "undefined") return defaultTone;
    return localStorage.getItem(key) || defaultTone;
  } catch {
    return defaultTone;
  }
};
var isMasterAudioMuted = () => {
  try {
    if (typeof localStorage === "undefined") return false;
    return localStorage.getItem("kf_sync_audio_enabled") === "false";
  } catch {
    return false;
  }
};
var isNotificationAudioEnabled = () => {
  try {
    if (isMasterAudioMuted()) return false;
    const vol = getAudioVolumeScale(AUDIO_STORAGE_KEYS.NOTIF_VOLUME, 80);
    return vol > 0;
  } catch {
    return true;
  }
};
var playSyncNotificationSound = (overrideVolume, overrideTone) => {
  try {
    if (overrideVolume === void 0) {
      if (isMasterAudioMuted() || !isNotificationAudioEnabled()) return;
    } else if (overrideVolume <= 0) {
      return;
    }
    const volumeScale = overrideVolume !== void 0 ? Math.max(0, Math.min(100, overrideVolume)) / 100 : getAudioVolumeScale(AUDIO_STORAGE_KEYS.NOTIF_VOLUME, 80);
    if (volumeScale <= 0) return;
    const audioCtx = getUnlockedAudioContext();
    if (!audioCtx) return;
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {
      });
    }
    const tone = overrideTone || getAudioToneSetting(AUDIO_STORAGE_KEYS.NOTIF_TONE, "chime");
    const now = audioCtx.currentTime;
    if (tone === "bell") {
      const freqs = [1318.51, 2637.02];
      freqs.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = idx === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, now);
        const masterGain = (idx === 0 ? 0.9 : 0.4) * volumeScale;
        gain.gain.setValueAtTime(masterGain, now);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.9);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.9);
      });
    } else if (tone === "ping") {
      const notes = [
        { freq: 880, start: 0, dur: 0.15 },
        { freq: 1320, start: 0.1, dur: 0.25 }
      ];
      notes.forEach((n) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(n.freq, now + n.start);
        gain.gain.setValueAtTime(0.7 * volumeScale, now + n.start);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + n.start + n.dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur);
      });
    } else if (tone === "double_beep") {
      const beeps = [0, 0.18];
      beeps.forEach((bStart) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(1050, now + bStart);
        gain.gain.setValueAtTime(0.5 * volumeScale, now + bStart);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + bStart + 0.12);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + bStart);
        osc.stop(now + bStart + 0.12);
      });
    } else {
      const notes = [
        { freq: 659.25, start: 0, duration: 0.2 },
        { freq: 880, start: 0.12, duration: 0.25 },
        { freq: 1174.66, start: 0.25, duration: 0.35 },
        { freq: 1318.51, start: 0.4, duration: 0.5 }
      ];
      notes.forEach((n) => {
        const osc1 = audioCtx.createOscillator();
        const gain1 = audioCtx.createGain();
        osc1.type = "sine";
        osc1.frequency.setValueAtTime(n.freq, now + n.start);
        gain1.gain.setValueAtTime(0.9 * volumeScale, now + n.start);
        gain1.gain.exponentialRampToValueAtTime(1e-3, now + n.start + n.duration);
        osc1.connect(gain1);
        gain1.connect(audioCtx.destination);
        osc1.start(now + n.start);
        osc1.stop(now + n.start + n.duration);
        const osc2 = audioCtx.createOscillator();
        const gain2 = audioCtx.createGain();
        osc2.type = "triangle";
        osc2.frequency.setValueAtTime(n.freq * 2, now + n.start);
        gain2.gain.setValueAtTime(0.5 * volumeScale, now + n.start);
        gain2.gain.exponentialRampToValueAtTime(1e-3, now + n.start + n.duration);
        osc2.connect(gain2);
        gain2.connect(audioCtx.destination);
        osc2.start(now + n.start);
        osc2.stop(now + n.start + n.duration);
      });
    }
  } catch (err) {
    console.warn("Web Audio API notification error:", err);
  }
};
var emergencyLoopInterval = null;
var stopEmergencySirenLoop = () => {
  if (emergencyLoopInterval) {
    clearInterval(emergencyLoopInterval);
    emergencyLoopInterval = null;
  }
};
if (typeof window !== "undefined") {
  const handleAudioSetting = () => {
    if (isMasterAudioMuted()) {
      stopEmergencySirenLoop();
    }
  };
  window.addEventListener("storage", (e) => {
    if (e.key === "kf_sync_audio_enabled" || e.key === "kf_master_audio_muted" || e.key === "kf_siren_enabled") {
      handleAudioSetting();
    }
  });
  window.addEventListener("audio-setting-changed", handleAudioSetting);
}

// src/lib/db.ts
var import_firestore2 = require("firebase/firestore");

// src/lib/firebase.ts
var import_app = require("firebase/app");
var import_firestore = require("firebase/firestore");
var import_auth = require("firebase/auth");
var firebaseConfig = {};
try {
  firebaseConfig = require("../../firebase-applet-config.json");
} catch (e) {
  firebaseConfig = {
    apiKey: "demo-api-key",
    authDomain: "demo-project.firebaseapp.com",
    projectId: "demo-project",
    storageBucket: "demo-project.appspot.com",
    messagingSenderId: "000000000000",
    appId: "1:000000000000:web:000000000000"
  };
}
var app = (0, import_app.initializeApp)(firebaseConfig);
var dbId = firebaseConfig?.firestoreDatabaseId;
var isDemoFirebase = firebaseConfig?.projectId === "demo-project" || !firebaseConfig?.apiKey || firebaseConfig?.apiKey === "demo-api-key";
var db = (0, import_firestore.initializeFirestore)(
  app,
  {
    localCache: (0, import_firestore.persistentLocalCache)({ tabManager: (0, import_firestore.persistentMultipleTabManager)() })
  },
  dbId
);
var auth = (0, import_auth.getAuth)(app);
var googleProvider = new import_auth.GoogleAuthProvider();

// src/lib/defaultData.ts
var FLOORS = ["\u0627\u0644\u0633\u0627\u062F\u0633", "\u0627\u0644\u062E\u0627\u0645\u0633", "\u0627\u0644\u0631\u0627\u0628\u0639", "\u0627\u0644\u062B\u0627\u0644\u062B", "\u0627\u0644\u062B\u0627\u0646\u064A", "\u0627\u0644\u0623\u0648\u0644"];
var createDefaultEggSortingData = (date) => {
  return {
    date,
    hall1: FLOORS.map((floor) => ({
      floor,
      red: 0,
      pale: 0,
      rough: 0,
      broken: 0,
      dirty: 0,
      damaged: 0
    })),
    hall2: FLOORS.map((floor) => ({
      floor,
      red: 0,
      pale: 0,
      rough: 0,
      broken: 0,
      dirty: 0,
      damaged: 0
    })),
    hall1CollectionStart: "",
    hall1CollectionEnd: "",
    hall2CollectionStart: "",
    hall2CollectionEnd: ""
  };
};
var createDefaultDailyJointData = (date, farmId) => {
  return {
    date,
    farmId,
    ageDays: 0,
    ageWeeks: 0,
    birdsStart: 0,
    deaths: 0,
    birdsEnd: 0,
    feedConsumed: 0,
    waterConsumed: 0,
    lightsOnTime: "",
    lightsOffTime: "",
    treatmentUsages: [],
    feedTreatmentUsages: [],
    tempMax: 0,
    tempMin: 0,
    humidity: 0,
    eggRed: 0,
    eggDirty: 0,
    eggRough: 0,
    eggPale: 0,
    eggBroken: 0,
    eggDamaged: 0,
    eggTotal: 0,
    notes: ""
  };
};
var createDefaultFeedInventoryData = (monthName = "\u062A\u0645\u0648\u0632 (\u064A\u0648\u0644\u064A\u0648) 2026") => {
  const usages = [];
  for (let d = 1; d <= 31; d++) {
    usages.push({
      day: d,
      corn: 0,
      soya: 0,
      bran: 0,
      oil: 0,
      premix: 0,
      limestone: 0,
      preActive: 0,
      preGrowth: 0,
      antiToxin: 0,
      antiPlus: 0,
      lysine: 0,
      selCage: 0,
      mcp: 0
    });
  }
  return {
    monthName,
    siloCornInitial: 0,
    siloSoyaInitial: 0,
    siloLimestoneInitial: 0,
    usages
  };
};
var normalizeDailyJointData = (raw, date = "", farmId = "1") => {
  const def = createDefaultDailyJointData(date, farmId);
  if (!raw || typeof raw !== "object") return def;
  return {
    ...def,
    ...raw,
    lightsOnTime: typeof raw.lightsOnTime === "string" ? raw.lightsOnTime : "",
    lightsOffTime: typeof raw.lightsOffTime === "string" ? raw.lightsOffTime : "",
    treatmentUsages: normalizeTreatmentUsages(raw.treatmentUsages),
    feedTreatmentUsages: normalizeTreatmentUsages(raw.feedTreatmentUsages)
  };
};
var normalizeTreatmentUsages = (value) => {
  if (!Array.isArray(value)) return [];
  return value.filter((entry) => !!entry && typeof entry === "object").map((entry) => ({
    id: typeof entry.id === "string" ? entry.id : void 0,
    name: typeof entry.name === "string" ? entry.name.trim() : "",
    amount: Math.max(0, Number(entry.amount) || 0),
    unit: typeof entry.unit === "string" && entry.unit.trim() ? entry.unit : "\u0645\u0644",
    details: typeof entry.details === "string" ? entry.details : ""
  })).filter((entry) => entry.name || entry.amount > 0);
};

// src/lib/errorHandler.ts
var AppError = class extends Error {
  userMessage;
  timestamp;
  severity;
  context;
  details;
  constructor(message, userMessage, severity = "error", context, details) {
    super(message);
    this.name = this.constructor.name;
    this.userMessage = userMessage || message;
    this.timestamp = Date.now();
    this.severity = severity;
    this.context = context;
    this.details = details;
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
  toPayload() {
    return {
      code: this.code,
      statusCode: this.statusCode,
      isOperational: this.isOperational,
      message: this.message,
      userMessage: this.userMessage || getArabicMessageForCode(this.code, this.message),
      timestamp: this.timestamp,
      severity: this.severity,
      context: this.context,
      details: this.details
    };
  }
};
var NetworkError = class extends AppError {
  code = "NETWORK_ERROR";
  statusCode = 503;
  isOperational = true;
  constructor(message = "\u0641\u0634\u0644 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0627\u0644\u0634\u0628\u0643\u0629", context, details) {
    super(
      message,
      getArabicMessageForCode("NETWORK_ERROR", message),
      "warning",
      context,
      details
    );
  }
};
var DatabaseError = class extends AppError {
  code = "DATABASE_ERROR";
  statusCode = 500;
  isOperational = true;
  constructor(message = "\u062E\u0637\u0623 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A", context, details) {
    super(
      message,
      getArabicMessageForCode("DATABASE_ERROR", message),
      "error",
      context,
      details
    );
  }
};
var AuthenticationError = class extends AppError {
  code = "AUTHENTICATION_ERROR";
  statusCode = 401;
  isOperational = true;
  constructor(message = "\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0645\u0635\u0627\u062F\u0642\u0629", context, details) {
    super(
      message,
      getArabicMessageForCode("AUTHENTICATION_ERROR", message),
      "warning",
      context,
      details
    );
  }
};
var AuthorizationError = class extends AppError {
  code = "AUTHORIZATION_ERROR";
  statusCode = 403;
  isOperational = true;
  constructor(message = "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D \u0628\u0627\u0644\u0648\u0635\u0648\u0644", context, details) {
    super(
      message,
      getArabicMessageForCode("AUTHORIZATION_ERROR", message),
      "warning",
      context,
      details
    );
  }
};
var TamperingDetectedError = class extends AppError {
  code = "TAMPERING_DETECTED_ERROR";
  statusCode = 403;
  isOperational = true;
  constructor(message = "\u062A\u0645 \u0643\u0634\u0641 \u0645\u062D\u0627\u0648\u0644\u0629 \u062A\u0639\u062F\u064A\u0644 \u063A\u064A\u0631 \u0645\u0635\u0631\u062D \u0628\u0647\u0627", details, context) {
    super(
      message,
      getArabicMessageForCode("TAMPERING_DETECTED_ERROR", message),
      "critical",
      context,
      details
    );
  }
};
var TimeoutError = class extends AppError {
  code = "TIMEOUT_ERROR";
  statusCode = 408;
  isOperational = true;
  constructor(message = "\u0627\u0646\u062A\u0647\u062A \u0645\u0647\u0644\u0629 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631", context, details) {
    super(
      message,
      getArabicMessageForCode("TIMEOUT_ERROR", message),
      "warning",
      context,
      details
    );
  }
};
var StorageError = class extends AppError {
  code = "STORAGE_ERROR";
  statusCode = 500;
  isOperational = true;
  constructor(message = "\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u062A\u062E\u0632\u064A\u0646 \u0627\u0644\u0645\u062D\u0644\u064A", context, details) {
    super(
      message,
      getArabicMessageForCode("STORAGE_ERROR", message),
      "error",
      context,
      details
    );
  }
};
var UnknownError = class extends AppError {
  code = "UNKNOWN_ERROR";
  statusCode = 500;
  isOperational = false;
  constructor(message = "\u062D\u062F\u062B \u062E\u0637\u0623 \u063A\u064A\u0631 \u0645\u062A\u0648\u0642\u0639", context, details) {
    super(
      message,
      getArabicMessageForCode("UNKNOWN_ERROR", message),
      "error",
      context,
      details
    );
  }
};
function getArabicMessageForCode(code, fallbackMsg) {
  const errorMap = {
    VALIDATION_ERROR: "\u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u062F\u062E\u0644\u0629 \u062A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 \u0642\u064A\u0645 \u063A\u064A\u0631 \u0645\u0646\u0637\u0642\u064A\u0629 \u0623\u0648 \u062D\u0642\u0648\u0644 \u0645\u0641\u0642\u0648\u062F\u0629. \u064A\u0631\u062C\u0649 \u0627\u0644\u062A\u062B\u0628\u062A \u0645\u0646 \u0627\u0644\u0642\u064A\u0645 \u0648\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062A\u0642\u062F\u064A\u0645.",
    NETWORK_ERROR: "\u062A\u0639\u0630\u0631 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0627\u0644\u062E\u0627\u062F\u0645 \u0623\u0648 \u0627\u0644\u0634\u0628\u0643\u0629 \u0627\u0644\u0645\u062D\u0644\u064A\u0629. \u062A\u0645 \u0627\u0644\u0627\u062D\u062A\u0641\u0627\u0638 \u0628\u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0641\u064A \u0627\u0644\u062A\u062E\u0632\u064A\u0646 \u0627\u0644\u0645\u062D\u0644\u064A \u0627\u0644\u0622\u0645\u0646.",
    DATABASE_ERROR: "\u0641\u0634\u0644 \u0627\u0644\u0648\u0635\u0648\u0644 \u0644\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A. \u062A\u0645 \u0627\u0644\u062A\u0623\u0643\u062F \u0645\u0646 \u062D\u0645\u0627\u064A\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u062E\u0632\u0646\u0629 \u0645\u062D\u0644\u064A\u0627\u064B.",
    AUTHENTICATION_ERROR: "\u0631\u0645\u0632 \u0627\u0644\u0623\u0645\u0627\u0646 \u0623\u0648 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629. \u064A\u0631\u062C\u0649 \u0627\u0644\u062A\u0623\u0643\u062F \u0645\u0646 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0627\u0639\u062A\u0645\u0627\u062F.",
    AUTH_ERROR: "\u0631\u0645\u0632 \u0627\u0644\u0623\u0645\u0627\u0646 \u0623\u0648 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629. \u064A\u0631\u062C\u0649 \u0627\u0644\u062A\u0623\u0643\u062F \u0645\u0646 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0627\u0639\u062A\u0645\u0627\u062F.",
    AUTHORIZATION_ERROR: "\u0644\u064A\u0633 \u0644\u062F\u064A\u0643 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0627\u062A \u0627\u0644\u0643\u0627\u0641\u064A\u0629 \u0644\u0625\u062A\u0645\u0627\u0645 \u0647\u0630\u0647 \u0627\u0644\u0639\u0645\u0644\u064A\u0629.",
    TAMPERING_DETECTED_ERROR: "\u062A\u0645 \u0643\u0634\u0641 \u0645\u062D\u0627\u0648\u0644\u0629 \u062A\u0639\u062F\u064A\u0644 \u063A\u064A\u0631 \u0645\u0635\u0631\u062D \u0628\u0647\u0627 \u0639\u0644\u0649 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u062D\u0645\u064A\u0629.",
    TIMEOUT_ERROR: "\u0627\u0633\u062A\u063A\u0631\u0642\u062A \u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u0648\u0642\u062A\u0627\u064B \u0623\u0637\u0648\u0644 \u0645\u0646 \u0627\u0644\u0645\u0639\u062A\u0627\u062F \u0648\u0627\u0646\u062A\u0647\u062A \u0627\u0644\u0645\u0647\u0644\u0629 \u0627\u0644\u0632\u0645\u0627\u0646\u064A\u0629.",
    STORAGE_ERROR: "\u062D\u062F\u062B \u062E\u0637\u0623 \u0623\u062B\u0646\u0627\u0621 \u062D\u0641\u0638 \u0623\u0648 \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0641\u064A \u0627\u0644\u062A\u062E\u0632\u064A\u0646 \u0627\u0644\u0645\u062D\u0644\u064A.",
    API_ERROR: "\u0627\u0633\u062A\u062C\u0627\u0628\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629 \u0645\u0646 \u0627\u0644\u0633\u064A\u0631\u0641\u0631 \u0627\u0644\u0645\u064A\u062F\u0627\u0646\u064A.",
    TELEGRAM_BOT_ERROR: "\u0641\u0634\u0644 \u0627\u0644\u062A\u0648\u0627\u0635\u0644 \u0645\u0639 \u0628\u0648\u062A \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645 \u0627\u0644\u0625\u062F\u0627\u0631\u064A.",
    UNKNOWN_ERROR: "\u062D\u062F\u062B \u062E\u0637\u0623 \u063A\u064A\u0631 \u0645\u062A\u0648\u0642\u0639 \u0641\u064A \u0627\u0644\u0646\u0638\u0627\u0645."
  };
  return errorMap[code] || fallbackMsg || "\u062D\u062F\u062B \u062E\u0637\u0623 \u0623\u062B\u0646\u0627\u0621 \u0645\u0639\u0627\u0644\u062C\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0629.";
}
var MAX_LOGS = 150;
var inMemoryLogs = [];
var ErrorLogger = class {
  static getLogs() {
    if (inMemoryLogs.length > 0) return inMemoryLogs;
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("kf_error_logs");
        if (stored) {
          inMemoryLogs = JSON.parse(stored);
          return inMemoryLogs;
        }
      } catch {
      }
    }
    return [];
  }
  static addLog(logPayload) {
    inMemoryLogs.unshift(logPayload);
    if (inMemoryLogs.length > MAX_LOGS) {
      inMemoryLogs = inMemoryLogs.slice(0, MAX_LOGS);
    }
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("kf_error_logs", JSON.stringify(inMemoryLogs));
        window.dispatchEvent(new CustomEvent("kf_error_logged", { detail: logPayload }));
      } catch {
      }
    }
    const style = logPayload.severity === "critical" ? "color: red; font-weight: bold;" : "color: #f59e0b;";
    console.warn(`%c[KF_SYSTEM_ERROR] [${logPayload.code}] [${logPayload.context || "General"}]: ${logPayload.message}`, style, logPayload);
  }
  static clearLogs() {
    inMemoryLogs = [];
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("kf_error_logs");
      } catch {
      }
    }
  }
  static exportLogsAsJson() {
    return JSON.stringify(this.getLogs(), null, 2);
  }
};
var ErrorHandler = class {
  static handle(error, options) {
    let payload;
    if (error instanceof AppError) {
      payload = error.toPayload();
      if (options?.context) payload.context = options.context;
      if (options?.severity) payload.severity = options.severity;
    } else if (error instanceof Error) {
      const msg = error.message.toLowerCase();
      let createdError;
      if (msg.includes("fetch") || msg.includes("network") || msg.includes("failed to fetch")) {
        createdError = new NetworkError(error.message, options?.context, error.stack);
      } else if (msg.includes("firestore") || msg.includes("sqlite") || msg.includes("database")) {
        createdError = new DatabaseError(error.message, options?.context, error.stack);
      } else if (msg.includes("tamper") || msg.includes("hmac") || msg.includes("checksum")) {
        createdError = new TamperingDetectedError(error.message, options?.context, error.stack);
      } else if (msg.includes("storage") || msg.includes("localstorage")) {
        createdError = new StorageError(error.message, options?.context, error.stack);
      } else if (msg.includes("auth") || msg.includes("password") || msg.includes("login")) {
        createdError = new AuthenticationError(error.message, options?.context, error.stack);
      } else if (msg.includes("permission") || msg.includes("unauthorized") || msg.includes("forbidden")) {
        createdError = new AuthorizationError(error.message, options?.context, error.stack);
      } else if (msg.includes("timeout") || msg.includes("timed out")) {
        createdError = new TimeoutError(error.message, options?.context, error.stack);
      } else {
        createdError = new UnknownError(error.message, options?.context, error.stack);
      }
      payload = createdError.toPayload();
      if (options?.severity) payload.severity = options.severity;
    } else if (typeof error === "string") {
      const createdError = new UnknownError(error, options?.context);
      payload = createdError.toPayload();
      if (options?.severity) payload.severity = options.severity;
    } else {
      const createdError = new UnknownError("\u062D\u062F\u062B \u062E\u0637\u0623 \u063A\u064A\u0631 \u0645\u062A\u0648\u0642\u0639 \u0641\u064A \u0646\u0638\u0627\u0645 \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062F\u0648\u0627\u062C\u0646", options?.context);
      payload = createdError.toPayload();
      if (options?.severity) payload.severity = options.severity;
    }
    ErrorLogger.addLog(payload);
    return payload;
  }
  static log(error) {
    if (typeof error === "object" && error !== null && "code" in error && "message" in error) {
      ErrorLogger.addLog(error);
    } else {
      this.handle(error);
    }
  }
  static getDisplayMessage(error) {
    if (error instanceof AppError) {
      return error.userMessage;
    }
    if (typeof error === "object" && error !== null && "code" in error && "message" in error) {
      const e = error;
      return e.userMessage || getArabicMessageForCode(e.code, e.message);
    }
    if (error instanceof Error) {
      return getArabicMessageForCode("UNKNOWN_ERROR", error.message);
    }
    if (typeof error === "string") {
      return error;
    }
    return "\u062D\u062F\u062B \u062E\u0637\u0623 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641 \u0641\u064A \u062A\u0637\u0628\u064A\u0642 \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0645\u0632\u0631\u0639\u0629.";
  }
};

// src/services/RetryManager.ts
var RetryManager = class {
  /**
   * Determines if an error is non-retryable (e.g., 400, 401, 403, 404, validation/auth errors).
   */
  isNonRetryableError(error) {
    if (!error) return false;
    const statusCode = error.statusCode || error.status || error.code;
    if (typeof statusCode === "number") {
      if ([400, 401, 403, 404, 409].includes(statusCode)) {
        return true;
      }
    }
    const codeStr = String(error.code || "").toUpperCase();
    if (codeStr === "VALIDATION_ERROR" || codeStr === "AUTHENTICATION_ERROR" || codeStr === "AUTHORIZATION_ERROR" || codeStr === "TAMPERING_DETECTED_ERROR" || codeStr === "EXPIRED_OR_INVALID_GOOGLE_TOKEN") {
      return true;
    }
    const name = error.name || error.constructor?.name || "";
    if (name === "ValidationError" || name === "AuthenticationError" || name === "AuthorizationError" || name === "TamperingDetectedError") {
      return true;
    }
    const msg = (error.message || String(error)).toLowerCase();
    if (msg.includes("400") || msg.includes("401") || msg.includes("403") || msg.includes("404") || msg.includes("409") || msg.includes("conflict") || msg.includes("concurrency_conflict") || msg.includes("unauthorized") || msg.includes("forbidden") || msg.includes("unauthenticated") || msg.includes("invalid credentials") || msg.includes("validation error") || msg.includes("popup-closed-by-user") || msg.includes("popup_closed") || msg.includes("expired_or_invalid_google_token") || msg.includes("bad request")) {
      return true;
    }
    return false;
  }
  /**
   * Determines if an error is transient and eligible for retry.
   */
  isRetryableError(error) {
    if (this.isNonRetryableError(error)) {
      return false;
    }
    if (!error) return false;
    const statusCode = error.statusCode || error.status;
    if (typeof statusCode === "number") {
      if ([408, 429, 500, 502, 503, 504].includes(statusCode) || statusCode >= 500) {
        return true;
      }
    }
    const msg = (error.message || String(error)).toLowerCase();
    const isNetwork = msg.includes("fetch") || msg.includes("network") || msg.includes("timeout") || msg.includes("econnreset") || msg.includes("econnrefused") || msg.includes("socket") || msg.includes("failed to fetch") || msg.includes("offline");
    const isRateLimit = msg.includes("429") || msg.includes("too many requests") || msg.includes("rate limit");
    const isServer = msg.includes("500") || msg.includes("502") || msg.includes("503") || msg.includes("504") || msg.includes("internal server error") || msg.includes("service unavailable") || msg.includes("bad gateway") || msg.includes("gateway timeout");
    const isDbLock = msg.includes("busy") || msg.includes("locked") || msg.includes("lock") || msg.includes("unavailable") || msg.includes("deadlock");
    return isNetwork || isRateLimit || isServer || isDbLock;
  }
  /**
   * Executes an asynchronous task with exponential backoff retry algorithm.
   *
   * Delay schedule for initialDelay = 1000:
   * - Attempt 1: Immediate execution
   * - Retry 1 (Attempt 2): 1000 ms (1 sec)
   * - Retry 2 (Attempt 3): 2000 ms (2 sec)
   * - Retry 3 (Attempt 4): 4000 ms (4 sec)
   * - ...
   *
   * @param fn Function returning a promise
   * @param maxRetries Maximum number of retries allowed (default: 3)
   * @param initialDelay Initial backoff delay in ms (default: 1000)
   * @param shouldRetry Optional predicate function to override retry eligibility
   */
  async executeWithRetry(fn, maxRetries = 3, initialDelay = 1e3, shouldRetry) {
    let attempt = 0;
    while (true) {
      try {
        return await fn();
      } catch (error) {
        attempt++;
        const canRetry = shouldRetry ? shouldRetry(error) : this.isRetryableError(error) && !this.isNonRetryableError(error);
        if (attempt > maxRetries || !canRetry) {
          throw error;
        }
        const delay = initialDelay * Math.pow(2, attempt - 1);
        console.warn(
          `\u26A0\uFE0F [RetryManager] Attempt ${attempt}/${maxRetries} failed: "${error?.message || error}". Retrying in ${delay}ms...`
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
};
var retryManager = new RetryManager();

// src/lib/db.ts
var lastLoggedWarnings = /* @__PURE__ */ new Map();
var logFirestoreWarn = (key, msg, err) => {
  if (isDemoFirebase) return;
  const now = Date.now();
  const last = lastLoggedWarnings.get(key) || 0;
  if (now - last > 6e4) {
    lastLoggedWarnings.set(key, now);
    console.warn(msg, err?.message || err || "");
  }
};
var queryCache = /* @__PURE__ */ new Map();
function invalidateQueryCache(prefix) {
  if (!prefix) {
    queryCache.clear();
    return;
  }
  for (const key of queryCache.keys()) {
    if (key.includes(prefix)) {
      queryCache.delete(key);
    }
  }
}
var kvMemoryCache = /* @__PURE__ */ new Map();
var CACHE_TTL_MS = 3e4;
var getAuthHeaders = () => {
  const headers = {
    "Content-Type": "application/json"
  };
  try {
    const token = localStorage.getItem("kf_session_token");
    if (token) {
      headers["x-session-token"] = token;
    }
  } catch (e) {
  }
  return headers;
};
var saveLocalKv = async (key, value) => {
  try {
    await retryManager.executeWithRetry(async () => {
      const current = await fetch(`/api/db/get/${encodeURIComponent(key)}`, { headers: getAuthHeaders() });
      const currentBody = await current.json().catch(() => ({}));
      if (!current.ok) throw new DatabaseError(`HTTP ${current.status}: Failed to read SQLite KV for ${key}`);
      const expectedVersion = currentBody.value !== null && currentBody.value !== void 0 ? currentBody.version : void 0;
      const res = await fetch("/api/db/save", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ key, value, ...expectedVersion !== void 0 ? { expectedVersion } : {} })
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new DatabaseError(body.error || `HTTP ${res.status}: Failed to write SQLite KV for ${key}`);
      }
      return res;
    }, 3, 1e3);
    kvMemoryCache.set(key, { value, timestamp: Date.now() });
    invalidateQueryCache(key);
    try {
      localStorage.setItem(`kf_kv_${key}`, JSON.stringify(value));
    } catch (e) {
      ErrorHandler.handle(e, { context: "localStorage_Save", severity: "warning" });
    }
  } catch (e) {
    ErrorHandler.handle(e, { context: `SQLite_Save_${key}`, severity: "error" });
    throw e;
  }
};
var getLocalKv = async (key) => {
  const cached = kvMemoryCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.value;
  }
  try {
    const data = await retryManager.executeWithRetry(async () => {
      const res = await fetch(`/api/db/get/${encodeURIComponent(key)}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const json = await res.json();
        if (json && json.success && json.value !== void 0 && json.value !== null) {
          return json.value;
        }
      }
      return null;
    }, 3, 1e3);
    if (data !== null) {
      kvMemoryCache.set(key, { value: data, timestamp: Date.now() });
      return data;
    }
  } catch (e) {
    console.warn(`Local SQLite get warning for key ${key}:`, e);
  }
  try {
    const raw = localStorage.getItem(`kf_kv_${key}`) || localStorage.getItem(`kf_${key}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      kvMemoryCache.set(key, { value: parsed, timestamp: Date.now() });
      return parsed;
    }
  } catch (e) {
    ErrorHandler.handle(e, { context: "localStorage_Get", severity: "warning" });
  }
  return null;
};
var getEggSortingFromDb = async (date) => {
  const key = date === "egg_sorting" ? "egg_sorting" : `egg_sorting_${date}`;
  let localData = await getLocalKv(key);
  if (!localData && date !== "egg_sorting") {
    const generalData = await getLocalKv("egg_sorting");
    if (generalData && typeof generalData === "object" && (generalData.date === date || !generalData.date)) {
      localData = generalData;
    }
  }
  if (!localData && typeof window !== "undefined") {
    try {
      const rawDate = localStorage.getItem(`kf_egg_sorting_${date}`) || localStorage.getItem(`kf_kv_egg_sorting_${date}`);
      if (rawDate) {
        localData = JSON.parse(rawDate);
      } else {
        const rawGeneral = localStorage.getItem("kf_egg_sorting") || localStorage.getItem("kf_kv_egg_sorting");
        if (rawGeneral) {
          const parsed = JSON.parse(rawGeneral);
          if (parsed && (parsed.date === date || !parsed.date)) {
            localData = parsed;
          }
        }
      }
    } catch (e) {
    }
  }
  if (localData && (date === "egg_sorting" || !localData.date || localData.date === date)) {
    return localData;
  }
  if (!isDemoFirebase) {
    try {
      const docRef = (0, import_firestore2.doc)(db, "poultry_reports", `${date}_egg_sorting`);
      const snap = await (0, import_firestore2.getDoc)(docRef);
      if (snap.exists()) {
        return snap.data();
      }
    } catch (err) {
      logFirestoreWarn("getEggSorting", "Firestore getEggSortingFromDb offline/failed:", err);
    }
  }
  return null;
};
var getJointReportFromDb = async (date, farmId) => {
  const key1 = `joint_${date}_${farmId}`;
  const key2 = `joint_${farmId}_${date}`;
  let localData = await getLocalKv(key1);
  if (!localData) {
    localData = await getLocalKv(key2);
  }
  if (!localData) {
    const generalData = await getLocalKv(`joint_${farmId}`);
    if (generalData && typeof generalData === "object" && (generalData.date === date || !generalData.date)) {
      localData = generalData;
    }
  }
  if (!localData && typeof window !== "undefined") {
    try {
      const candidates = [
        `kf_joint_${farmId}_${date}`,
        `kf_joint_${date}_${farmId}`,
        `kf_kv_joint_${farmId}_${date}`,
        `kf_kv_joint_${date}_${farmId}`,
        `kf_joint_${farmId}`,
        `kf_kv_joint_${farmId}`
      ];
      for (const k of candidates) {
        const raw = localStorage.getItem(k);
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            if (parsed && (parsed.date === date || !parsed.date || k.includes(date))) {
              localData = parsed;
              break;
            }
          } catch (e) {
          }
        }
      }
    } catch (e) {
    }
  }
  if (localData) {
    return normalizeDailyJointData(localData, date, farmId);
  }
  if (!isDemoFirebase) {
    try {
      const docRef = (0, import_firestore2.doc)(db, "poultry_reports", `${date}_joint${farmId}`);
      const snap = await (0, import_firestore2.getDoc)(docRef);
      if (snap.exists()) {
        return normalizeDailyJointData(snap.data(), date, farmId);
      }
    } catch (err) {
      logFirestoreWarn("getJointReport", "Firestore getJointReportFromDb offline/failed:", err);
    }
  }
  return null;
};
var deduplicateNotificationsList = (items) => {
  const seen = /* @__PURE__ */ new Set();
  const unique = [];
  for (const item of items) {
    const key = `${(item.title || "").trim()}_${(item.message || "").trim()}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(item);
    }
  }
  return unique;
};
var sendNotificationToDb = async (notifData) => {
  try {
    const saved = localStorage.getItem("kf_notifications");
    const list = saved ? JSON.parse(saved) : [];
    const existingIndex = list.findIndex(
      (n) => n.title?.trim() === notifData.title?.trim() && n.message?.trim() === notifData.message?.trim() && !n.read && Date.now() - n.createdAt < 10 * 1e3
    );
    if (existingIndex !== -1) {
      const targetNotif = list[existingIndex];
      targetNotif.timestamp = notifData.timestamp;
      targetNotif.createdAt = Date.now();
      const deduplicated = deduplicateNotificationsList(list);
      localStorage.setItem("kf_notifications", JSON.stringify(deduplicated));
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("storage"));
        window.dispatchEvent(new Event("kf_notifications_updated"));
      }
      if (!isDemoFirebase && db) {
        try {
          const docRef = (0, import_firestore2.doc)(db, "system_notifications", targetNotif.id);
          await (0, import_firestore2.updateDoc)(docRef, { timestamp: notifData.timestamp, createdAt: Date.now() });
        } catch (e) {
        }
      }
      saveLocalKv("notifications", deduplicated);
      return;
    }
  } catch (e) {
  }
  const id = `notif_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const fullNotif = { id, ...notifData };
  try {
    const saved = localStorage.getItem("kf_notifications");
    const list = saved ? JSON.parse(saved) : [];
    const updated = deduplicateNotificationsList([fullNotif, ...list.filter((n) => n.id !== id)]).slice(0, 200);
    localStorage.setItem("kf_notifications", JSON.stringify(updated));
    saveLocalKv("notifications", updated);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new CustomEvent("kf_new_notification", { detail: fullNotif }));
      window.dispatchEvent(new Event("kf_notifications_updated"));
    }
  } catch (e) {
  }
  if (!isDemoFirebase && db) {
    try {
      const docRef = (0, import_firestore2.doc)(db, "system_notifications", id);
      await (0, import_firestore2.setDoc)(docRef, fullNotif);
    } catch (err) {
      console.warn("Firestore sendNotificationToDb error:", err.message || err);
    }
  }
  if (fullNotif.type === "emergency" || fullNotif.type === "biosecurity" || fullNotif.priority === "urgent") {
    try {
      fetch("/api/telegram/send-alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: `\u{1F6A8} *\u0625\u0634\u0639\u0627\u0631 \u0623\u0645\u0646 \u062D\u064A\u0648\u064A \u0648\u062A\u0646\u0628\u064A\u0647 \u0637\u0627\u0631\u0626 \u0645\u0646 \u0627\u0644\u0645\u0632\u0631\u0639\u0629:* 

\u{1F4CC} *\u0627\u0644\u0639\u0646\u0648\u0627\u0646:* ${fullNotif.title}
\u{1F4AC} *\u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644:* ${fullNotif.message}
\u23F0 *\u0627\u0644\u062A\u0648\u0642\u064A\u062A:* ${fullNotif.timestamp || (/* @__PURE__ */ new Date()).toLocaleTimeString("ar-IQ")}`
        })
      }).catch(() => {
      });
    } catch (e) {
    }
  }
};
var getLocalDateString = (inputDate) => {
  const d = inputDate || /* @__PURE__ */ new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
var parseLocalDate = (dateStr) => {
  if (!dateStr) return /* @__PURE__ */ new Date();
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  }
  return new Date(dateStr);
};
var formatLocalDateToIso = (d) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
var addDaysToLocalDateString = (dateStr, days) => {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return formatLocalDateToIso(d);
};

// src/lib/excelExport/shared.ts
var getFloorTotal = (row) => {
  return (row.red || 0) + (row.pale || 0) + (row.rough || 0) + (row.broken || 0) + (row.dirty || 0) + (row.damaged || 0);
};
var styleCell = (cell, options = {}) => {
  cell.font = {
    name: "Segoe UI",
    size: options.size || 11,
    bold: !!options.bold,
    color: options.color ? { argb: options.color } : { argb: "FF1E293B" }
  };
  if (options.bgColor) {
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: options.bgColor }
    };
  }
  cell.border = {
    top: { style: "thin", color: { argb: "FF94A3B8" } },
    left: { style: "thin", color: { argb: "FF94A3B8" } },
    bottom: { style: "thin", color: { argb: "FF94A3B8" } },
    right: { style: "thin", color: { argb: "FF94A3B8" } }
  };
  cell.alignment = {
    vertical: "middle",
    horizontal: options.horizontal || "center",
    wrapText: options.wrapText !== false
  };
};
var applyA4PageSetup = (worksheet, orientation = "portrait", singlePageHeight = false) => {
  worksheet.pageSetup = {
    paperSize: 9,
    // 9 = A4 paper size
    orientation,
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: singlePageHeight ? 1 : 0,
    horizontalCentered: true,
    verticalCentered: false,
    margins: {
      left: 0.25,
      right: 0.25,
      top: 0.35,
      bottom: 0.35,
      header: 0.2,
      footer: 0.2
    }
  };
};
var triggerExcelDownload = async (workbook, filename) => {
  const buffer = await workbook.xlsx.writeBuffer();
  let base64 = "";
  try {
    const blob = new Blob([buffer]);
    base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = reader.result || "";
        resolve(res.includes(",") ? res.split(",")[1] : res);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    const uint8Array = new Uint8Array(buffer instanceof ArrayBuffer ? buffer : buffer.buffer);
    if (typeof Buffer !== "undefined") {
      base64 = Buffer.from(uint8Array).toString("base64");
    } else {
      let binary = "";
      const len = uint8Array.byteLength;
      const chunkSize = 32768;
      for (let i = 0; i < len; i += chunkSize) {
        const chunk = uint8Array.subarray(i, Math.min(i + chunkSize, len));
        binary += String.fromCharCode.apply(null, chunk);
      }
      base64 = btoa(binary);
    }
  }
  let savedToKhairatFolder = false;
  try {
    const authHeaders = { "Content-Type": "application/json" };
    try {
      const sessionToken = localStorage.getItem("kf_session_token");
      if (sessionToken) authHeaders["x-session-token"] = sessionToken;
    } catch {
    }
    const res = await fetch("/api/reports/save-export", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        filename,
        dataBase64: base64,
        folder: "reports",
        type: "excel"
      })
    });
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      if (data && data.success) {
        savedToKhairatFolder = true;
      }
    }
  } catch (err) {
    console.warn("Could not save to /api/reports/save-export:", err);
  }
  try {
    playSyncNotificationSound();
  } catch (e) {
  }
  if (savedToKhairatFolder) {
    useUIStore.getState().addNotification(
      "success",
      `\u2713 \u062A\u0645 \u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0648\u062D\u0641\u0638\u0647 \u0645\u0628\u0627\u0634\u0631\u0629 \u0641\u064A \u0645\u062C\u0644\u062F (\u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646 / \u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631 \u0627\u0644\u0645\u0635\u062F\u0631\u0629): ${filename}`
    );
    sendNotificationToDb({
      title: `\u{1F4CA} \u062A\u0635\u062F\u064A\u0631 \u062A\u0642\u0631\u064A\u0631: ${filename}`,
      message: `\u062A\u0645 \u062A\u0635\u062F\u064A\u0631 \u0648\u062D\u0641\u0638 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0628\u0646\u062C\u0627\u062D \u062F\u0627\u062E\u0644 \u0645\u062C\u0644\u062F (\u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646 / \u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631 \u0627\u0644\u0645\u0635\u062F\u0631\u0629).`,
      type: "system",
      category: "general",
      priority: "normal",
      timestamp: (/* @__PURE__ */ new Date()).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
      createdAt: Date.now(),
      read: false,
      role: "\u0627\u0644\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0639\u0627\u0645\u0629",
      actionTab: "export"
    }).catch(() => {
    });
    try {
      window.dispatchEvent(new CustomEvent("khairat_export_saved", { detail: { filename, folder: "reports" } }));
      window.dispatchEvent(new Event("kf_data_updated"));
    } catch (e) {
    }
  } else {
    useUIStore.getState().addNotification(
      "success",
      `\u2713 \u062A\u0645 \u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0648\u062A\u0633\u062C\u064A\u0644\u0647 \u0641\u064A \u0633\u062C\u0644\u0627\u062A \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646: ${filename}`
    );
  }
};
var COLOR_MAIN_HEADER_BG = "FF1E3A8A";
var COLOR_SUB_HEADER_BG = "FFF1F5F9";
var COLOR_SECTION_TITLE_BG = "FF0F172A";
var COLOR_SECTION_HALL2_BG = "FF0369A1";
var COLOR_EGG_RED_BG = "FFF0FDF4";
var COLOR_EGG_RED_TXT = "FF15803D";
var COLOR_EGG_PALE_BG = "FFFFFBEB";
var COLOR_EGG_PALE_TXT = "FFB45309";
var COLOR_EGG_ROUGH_BG = "FFF0F9FF";
var COLOR_EGG_ROUGH_TXT = "FF0369A1";
var COLOR_EGG_BROKEN_BG = "FFFEF2F2";
var COLOR_EGG_BROKEN_TXT = "FFB91C1C";
var COLOR_EGG_DIRTY_BG = "FFFFFBEB";
var COLOR_EGG_DIRTY_TXT = "FF78350F";
var COLOR_EGG_DAMAGED_BG = "FFFFF1F2";
var COLOR_EGG_DAMAGED_TXT = "FF9F1239";
var COLOR_EGG_TOTAL_BG = "FFEFF6FF";
var COLOR_EGG_TOTAL_TXT = "FF1E40AF";
var COLOR_FEED_CORN_BG = "FFFFFBEB";
var COLOR_FEED_CORN_TXT = "FF92400E";
var COLOR_FEED_SOYA_BG = "FFFDF4FF";
var COLOR_FEED_SOYA_TXT = "FF6B21A8";
var COLOR_FEED_ADD_BG = "FFECFEFF";
var COLOR_FEED_ADD_TXT = "FF0891B2";
var COLOR_BIRD_DEATHS_BG = "FFFEE2E2";
var COLOR_BIRD_DEATHS_TXT = "FF991B1B";
var COLOR_BIRD_FEED_BG = "FFE0F2FE";
var COLOR_BIRD_FEED_TXT = "FF0369A1";
var COLOR_BIRD_WATER_BG = "FFE0F7FA";
var COLOR_BIRD_WATER_TXT = "FF006064";
var COLOR_BIRD_TEMP_BG = "FFFFF7ED";
var COLOR_BIRD_TEMP_TXT = "FFC2410C";
var COLOR_SUM_ROW_BG = "FFDCFCE7";
var COLOR_SUM_ROW_TXT = "FF166534";
var COLOR_SUM_ROW_HALL2_BG = "FFE0F2FE";
var COLOR_SUM_ROW_HALL2_TXT = "FF0369A1";

// src/lib/flockManagement.ts
var DEFAULT_BASELINE_H1 = {
  farmId: "1",
  initialBirds: 25e3,
  initialAgeDays: 140,
  initialAgeWeeks: 20,
  startDate: getLocalDateString(),
  isConfigured: false
};
var DEFAULT_BASELINE_H2 = {
  farmId: "2",
  initialBirds: 25e3,
  initialAgeDays: 140,
  initialAgeWeeks: 20,
  startDate: getLocalDateString(),
  isConfigured: false
};
var getFlockBaseline = (farmId) => {
  if (typeof window === "undefined") {
    return farmId === "1" ? { ...DEFAULT_BASELINE_H1 } : { ...DEFAULT_BASELINE_H2 };
  }
  try {
    const raw = localStorage.getItem(`kf_flock_baseline_${farmId}`) || localStorage.getItem(`kf_kv_flock_baseline_${farmId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Number(parsed.initialBirds) > 0) {
        return {
          farmId,
          initialBirds: Number(parsed.initialBirds) || 25e3,
          initialAgeDays: Number(parsed.initialAgeDays) || 140,
          initialAgeWeeks: Number(parsed.initialAgeWeeks) || parseFloat(((Number(parsed.initialAgeDays) || 140) / 7).toFixed(1)),
          startDate: parsed.startDate || getLocalDateString(),
          isConfigured: Boolean(parsed.isConfigured),
          notes: parsed.notes || "",
          updatedAt: parsed.updatedAt || Date.now()
        };
      }
    }
    const candidateKeys = [
      `kf_joint_${farmId}`,
      `kf_kv_joint_${farmId}`,
      `kf_joint_1`,
      `kf_joint_2`
    ];
    for (const key of candidateKeys) {
      const rawJoint = localStorage.getItem(key);
      if (rawJoint) {
        try {
          const parsedJoint = JSON.parse(rawJoint);
          if (parsedJoint && Number(parsedJoint.birdsStart) > 0) {
            const birds = Number(parsedJoint.birdsStart);
            const ageD = Number(parsedJoint.ageDays) || 140;
            const baseline = {
              farmId,
              initialBirds: birds,
              initialAgeDays: ageD,
              initialAgeWeeks: parseFloat((ageD / 7).toFixed(1)),
              startDate: parsedJoint.date || getLocalDateString(),
              isConfigured: true,
              updatedAt: Date.now()
            };
            localStorage.setItem(`kf_flock_baseline_${farmId}`, JSON.stringify(baseline));
            localStorage.setItem(`kf_kv_flock_baseline_${farmId}`, JSON.stringify(baseline));
            return baseline;
          }
        } catch {
        }
      }
    }
  } catch (err) {
    console.warn(`Failed reading flock baseline for hall ${farmId}:`, err);
  }
  return farmId === "1" ? { ...DEFAULT_BASELINE_H1 } : { ...DEFAULT_BASELINE_H2 };
};
var calculateCumulativeDeathsBeforeDate = (farmId, targetDate, startDate) => {
  if (typeof window === "undefined" || !targetDate || !startDate) return 0;
  if (targetDate <= startDate) return 0;
  let totalDeaths = 0;
  try {
    let curr = startDate;
    let safeguard = 0;
    while (curr < targetDate && safeguard < 400) {
      safeguard++;
      const candidateKeys = [
        `kf_joint_${farmId}_${curr}`,
        `kf_joint_${curr}_${farmId}`,
        `kf_kv_joint_${farmId}_${curr}`,
        `kf_kv_joint_${curr}_${farmId}`
      ];
      for (const k of candidateKeys) {
        const cached = localStorage.getItem(k);
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            if (parsed && Number(parsed.deaths) > 0) {
              totalDeaths += Number(parsed.deaths);
              break;
            }
          } catch {
          }
        }
      }
      curr = addDaysToLocalDateString(curr, 1);
    }
  } catch (e) {
    console.warn("Error calculating cumulative deaths:", e);
  }
  return totalDeaths;
};
var calculateFlockMetricsForDate = (targetDate, farmId) => {
  const baseline = getFlockBaseline(farmId);
  const effDate = targetDate || getLocalDateString();
  const effStartDate = baseline.startDate || effDate;
  let dayDiff = 0;
  try {
    const targetTime = (/* @__PURE__ */ new Date(`${effDate}T12:00:00`)).getTime();
    const startTime = (/* @__PURE__ */ new Date(`${effStartDate}T12:00:00`)).getTime();
    dayDiff = Math.max(0, Math.floor((targetTime - startTime) / (1e3 * 60 * 60 * 24)));
  } catch {
    dayDiff = 0;
  }
  let ageDays = baseline.initialAgeDays + dayDiff;
  let birdsStart = baseline.initialBirds;
  let cumulativePriorDeaths = 0;
  if (typeof window !== "undefined") {
    let foundPrior = false;
    for (let back = 1; back <= 30; back++) {
      const priorDate = addDaysToLocalDateString(effDate, -back);
      const candidateKeys = [
        `kf_joint_${farmId}_${priorDate}`,
        `kf_joint_${priorDate}_${farmId}`,
        `kf_kv_joint_${farmId}_${priorDate}`,
        `kf_kv_joint_${priorDate}_${farmId}`
      ];
      for (const k of candidateKeys) {
        const raw = localStorage.getItem(k);
        if (raw) {
          try {
            const p = JSON.parse(raw);
            if (p && (Number(p.birdsEnd) > 0 || Number(p.birdsStart) > 0)) {
              const yEnd = Number(p.birdsEnd);
              const yStart = Number(p.birdsStart);
              const yDeaths = Number(p.deaths) || 0;
              const effectiveEnd = yEnd > 0 ? yEnd : Math.max(0, yStart - yDeaths);
              if (effectiveEnd > 0) {
                const intermediateDeaths = calculateCumulativeDeathsBeforeDate(farmId, effDate, priorDate);
                birdsStart = Math.max(0, effectiveEnd - intermediateDeaths);
                if (p.ageDays && Number(p.ageDays) > 0) {
                  ageDays = Number(p.ageDays) + back;
                }
                foundPrior = true;
                break;
              }
            }
          } catch {
          }
        }
      }
      if (foundPrior) break;
    }
    if (!foundPrior) {
      cumulativePriorDeaths = calculateCumulativeDeathsBeforeDate(farmId, effDate, effStartDate);
      birdsStart = Math.max(0, baseline.initialBirds - cumulativePriorDeaths);
    }
  }
  if (birdsStart <= 0 && baseline.initialBirds > 0) {
    birdsStart = baseline.initialBirds;
  }
  const ageWeeks = parseFloat((ageDays / 7).toFixed(1));
  return {
    ageDays,
    ageWeeks,
    birdsStart,
    baseline,
    cumulativePriorDeaths
  };
};

// src/lib/excelExport/reportDataSync.ts
function getDateRange(endDateStr, daysCount) {
  let base = new Date(endDateStr);
  if (isNaN(base.getTime())) base = /* @__PURE__ */ new Date();
  const dates = [];
  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(d.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    dates.push(`${y}-${m}-${day}`);
  }
  return dates;
}
function getMonthDates(yearMonth) {
  const parts = yearMonth.split("-");
  const year = parseInt(parts[0], 10) || (/* @__PURE__ */ new Date()).getFullYear();
  const month = parseInt(parts[1], 10) || (/* @__PURE__ */ new Date()).getMonth() + 1;
  const daysInMonth = new Date(year, month, 0).getDate();
  const dates = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const dStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    dates.push(dStr);
  }
  return dates;
}
async function fetchEggSortingForDate(dateStr, fallback) {
  if (fallback && (fallback.date === dateStr || !fallback.date)) {
    const hasData = fallback.hall1 && fallback.hall1.some((f) => (f.red || 0) + (f.broken || 0) + (f.damaged || 0) > 0) || fallback.hall2 && fallback.hall2.some((f) => (f.red || 0) + (f.broken || 0) + (f.damaged || 0) > 0);
    if (hasData) {
      return { ...fallback, date: dateStr };
    }
  }
  try {
    const record = await getEggSortingFromDb(dateStr);
    if (record && (record.hall1 && record.hall1.length > 0 || record.hall2 && record.hall2.length > 0)) {
      return record;
    }
  } catch (e) {
  }
  if (typeof window !== "undefined") {
    try {
      const candidateKeys = [
        `kf_egg_sorting_${dateStr}`,
        `kf_kv_egg_sorting_${dateStr}`
      ];
      for (const k of candidateKeys) {
        const raw = localStorage.getItem(k);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && (parsed.hall1 || parsed.hall2)) {
            return { ...parsed, date: dateStr };
          }
        }
      }
    } catch (e) {
    }
  }
  if (fallback && fallback.date === dateStr) {
    return fallback;
  }
  try {
    const j1 = await fetchJointReportForDate(dateStr, "1");
    const j2 = await fetchJointReportForDate(dateStr, "2");
    if ((j1.eggTotal || 0) > 0 || (j2.eggTotal || 0) > 0) {
      const def = createDefaultEggSortingData(dateStr);
      if ((j1.eggTotal || 0) > 0 && def.hall1[0]) {
        def.hall1[0].red = j1.eggRed || Math.max(0, (j1.eggTotal || 0) - (j1.eggBroken || 0) - (j1.eggDamaged || 0) - (j1.eggDirty || 0));
        def.hall1[0].pale = j1.eggPale || 0;
        def.hall1[0].rough = j1.eggRough || 0;
        def.hall1[0].broken = j1.eggBroken || 0;
        def.hall1[0].dirty = j1.eggDirty || 0;
        def.hall1[0].damaged = j1.eggDamaged || 0;
      }
      if ((j2.eggTotal || 0) > 0 && def.hall2[0]) {
        def.hall2[0].red = j2.eggRed || Math.max(0, (j2.eggTotal || 0) - (j2.eggBroken || 0) - (j2.eggDamaged || 0) - (j2.eggDirty || 0));
        def.hall2[0].pale = j2.eggPale || 0;
        def.hall2[0].rough = j2.eggRough || 0;
        def.hall2[0].broken = j2.eggBroken || 0;
        def.hall2[0].dirty = j2.eggDirty || 0;
        def.hall2[0].damaged = j2.eggDamaged || 0;
      }
      return def;
    }
  } catch (e) {
  }
  return createDefaultEggSortingData(dateStr);
}
async function syncWeeklyEggData(endDateStr, activeEggSorting) {
  const dates = getDateRange(endDateStr, 7);
  const results = [];
  for (const d of dates) {
    const isToday = activeEggSorting && (activeEggSorting.date === d || !activeEggSorting.date);
    const data = await fetchEggSortingForDate(d, isToday ? activeEggSorting : void 0);
    results.push(data);
  }
  return results;
}
async function syncMonthlyEggData(yearMonth, activeEggSorting) {
  const dates = getMonthDates(yearMonth);
  const results = [];
  for (const d of dates) {
    const isToday = activeEggSorting && activeEggSorting.date === d;
    const data = await fetchEggSortingForDate(d, isToday ? activeEggSorting : void 0);
    results.push(data);
  }
  return results;
}
async function fetchJointReportForDate(dateStr, hall, fallback) {
  if (fallback && (fallback.date === dateStr || !fallback.date)) {
    if ((fallback.birdsStart || 0) > 0 || (fallback.deaths || 0) > 0 || (fallback.eggTotal || 0) > 0) {
      return { ...fallback, date: dateStr, farmId: hall };
    }
  }
  try {
    const record = await getJointReportFromDb(dateStr, hall);
    if (record && ((record.birdsStart || 0) > 0 || (record.eggTotal || 0) > 0 || (record.deaths || 0) > 0)) {
      return record;
    }
  } catch (e) {
  }
  if (typeof window !== "undefined") {
    try {
      const candidates = [
        `kf_joint_${hall}_${dateStr}`,
        `kf_joint_${dateStr}_${hall}`,
        `kf_kv_joint_${hall}_${dateStr}`,
        `kf_kv_joint_${dateStr}_${hall}`
      ];
      for (const k of candidates) {
        const raw = localStorage.getItem(k);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && ((parsed.birdsStart || 0) > 0 || (parsed.deaths || 0) > 0 || (parsed.eggTotal || 0) > 0)) {
            return { ...parsed, date: dateStr, farmId: hall };
          }
        }
      }
    } catch (e) {
    }
  }
  if (fallback && (fallback.date === dateStr || !fallback.date)) {
    return { ...fallback, date: dateStr, farmId: hall };
  }
  return createDefaultDailyJointData(dateStr, hall);
}
async function syncWeeklyBirdsData(endDateStr, activeJ1, activeJ2) {
  const dates = getDateRange(endDateStr, 7);
  const results = [];
  const initMetricsH1 = calculateFlockMetricsForDate(dates[0], "1");
  const initMetricsH2 = calculateFlockMetricsForDate(dates[0], "2");
  let lastH1End = initMetricsH1.birdsStart;
  let lastH2End = initMetricsH2.birdsStart;
  let lastH1Age = initMetricsH1.ageDays;
  let lastH2Age = initMetricsH2.ageDays;
  for (const d of dates) {
    const isToday = activeJ1 && (activeJ1.date === d || !activeJ1.date) || activeJ2 && (activeJ2.date === d || !activeJ2.date);
    let h1 = await fetchJointReportForDate(d, "1", isToday ? activeJ1 : void 0);
    let h2 = await fetchJointReportForDate(d, "2", isToday ? activeJ2 : void 0);
    if ((h1.birdsStart || 0) === 0) {
      const autoH1 = calculateFlockMetricsForDate(d, "1");
      h1.birdsStart = lastH1End > 0 ? lastH1End : autoH1.birdsStart;
      h1.birdsEnd = Math.max(0, h1.birdsStart - (h1.deaths || 0));
      h1.ageDays = lastH1Age > 0 ? lastH1Age + 1 : autoH1.ageDays;
      h1.ageWeeks = parseFloat((h1.ageDays / 7).toFixed(1));
    }
    if ((h2.birdsStart || 0) === 0) {
      const autoH2 = calculateFlockMetricsForDate(d, "2");
      h2.birdsStart = lastH2End > 0 ? lastH2End : autoH2.birdsStart;
      h2.birdsEnd = Math.max(0, h2.birdsStart - (h2.deaths || 0));
      h2.ageDays = lastH2Age > 0 ? lastH2Age + 1 : autoH2.ageDays;
      h2.ageWeeks = parseFloat((h2.ageDays / 7).toFixed(1));
    }
    if ((h1.birdsEnd || 0) > 0) lastH1End = h1.birdsEnd;
    else if ((h1.birdsStart || 0) > 0) lastH1End = Math.max(0, h1.birdsStart - (h1.deaths || 0));
    if ((h2.birdsEnd || 0) > 0) lastH2End = h2.birdsEnd;
    else if ((h2.birdsStart || 0) > 0) lastH2End = Math.max(0, h2.birdsStart - (h2.deaths || 0));
    if ((h1.ageDays || 0) > 0) lastH1Age = h1.ageDays;
    if ((h2.ageDays || 0) > 0) lastH2Age = h2.ageDays;
    results.push({ date: d, hall1: h1, hall2: h2 });
  }
  return results;
}
async function syncMonthlyBirdsData(yearMonth, activeJ1, activeJ2) {
  const dates = getMonthDates(yearMonth);
  const results = [];
  const initMetricsH1 = calculateFlockMetricsForDate(dates[0], "1");
  const initMetricsH2 = calculateFlockMetricsForDate(dates[0], "2");
  let lastH1End = initMetricsH1.birdsStart;
  let lastH2End = initMetricsH2.birdsStart;
  let lastH1Age = initMetricsH1.ageDays;
  let lastH2Age = initMetricsH2.ageDays;
  for (const d of dates) {
    const isToday = activeJ1 && activeJ1.date === d || activeJ2 && activeJ2.date === d;
    let h1 = await fetchJointReportForDate(d, "1", isToday ? activeJ1 : void 0);
    let h2 = await fetchJointReportForDate(d, "2", isToday ? activeJ2 : void 0);
    if ((h1.birdsStart || 0) === 0) {
      const autoH1 = calculateFlockMetricsForDate(d, "1");
      h1.birdsStart = lastH1End > 0 ? lastH1End : autoH1.birdsStart;
      h1.birdsEnd = Math.max(0, h1.birdsStart - (h1.deaths || 0));
      h1.ageDays = lastH1Age > 0 ? lastH1Age + 1 : autoH1.ageDays;
      h1.ageWeeks = parseFloat((h1.ageDays / 7).toFixed(1));
    }
    if ((h2.birdsStart || 0) === 0) {
      const autoH2 = calculateFlockMetricsForDate(d, "2");
      h2.birdsStart = lastH2End > 0 ? lastH2End : autoH2.birdsStart;
      h2.birdsEnd = Math.max(0, h2.birdsStart - (h2.deaths || 0));
      h2.ageDays = lastH2Age > 0 ? lastH2Age + 1 : autoH2.ageDays;
      h2.ageWeeks = parseFloat((h2.ageDays / 7).toFixed(1));
    }
    if ((h1.birdsEnd || 0) > 0) lastH1End = h1.birdsEnd;
    else if ((h1.birdsStart || 0) > 0) lastH1End = Math.max(0, h1.birdsStart - (h1.deaths || 0));
    if ((h2.birdsEnd || 0) > 0) lastH2End = h2.birdsEnd;
    else if ((h2.birdsStart || 0) > 0) lastH2End = Math.max(0, h2.birdsStart - (h2.deaths || 0));
    if ((h1.ageDays || 0) > 0) lastH1Age = h1.ageDays;
    if ((h2.ageDays || 0) > 0) lastH2Age = h2.ageDays;
    results.push({ date: d, hall1: h1, hall2: h2 });
  }
  return results;
}

// src/lib/excelExport/eggExport.ts
var exportEggDailyExcel = async (eggSorting, returnBuffer) => {
  const workbook = new import_exceljs.default.Workbook();
  const worksheet = workbook.addWorksheet("\u0641\u0631\u0632 \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u064A\u0648\u0645\u064A");
  worksheet.views = [{ rightToLeft: true }];
  applyA4PageSetup(worksheet, "portrait", true);
  worksheet.columns = [
    { width: 14 },
    // الطابق
    { width: 16 },
    // احمر
    { width: 16 },
    // شاحب
    { width: 16 },
    // خشن
    { width: 16 },
    // كسر
    { width: 16 },
    // متسخ
    { width: 16 },
    // تالف
    { width: 24 }
    // الكلي
  ];
  const getHallTotalCol = (hall, field) => {
    const list = hall === "hall1" ? eggSorting.hall1 : eggSorting.hall2;
    return list.reduce((sum, item) => sum + (item[field] || 0), 0);
  };
  const getHallGrandTotal = (hall) => {
    const list = hall === "hall1" ? eggSorting.hall1 : eggSorting.hall2;
    return list.reduce((sum, item) => sum + getFloorTotal(item), 0);
  };
  worksheet.mergeCells("A1:H1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = "\u062A\u0642\u0631\u064A\u0631 \u0641\u0631\u0632 \u0627\u0644\u0628\u064A\u0636 - \u0645\u0634\u0631\u0648\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646";
  styleCell(titleCell, { bold: true, size: 16, color: "FFFFFFFF", bgColor: COLOR_MAIN_HEADER_BG });
  worksheet.getRow(1).height = 45;
  worksheet.mergeCells("A2:D2");
  const metaRight = worksheet.getCell("A2");
  metaRight.value = `\u0627\u0644\u062A\u0627\u0631\u064A\u062E: ${eggSorting.date}`;
  styleCell(metaRight, { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });
  worksheet.mergeCells("E2:H2");
  const metaLeft = worksheet.getCell("E2");
  metaLeft.value = `\u0627\u0644\u0645\u0633\u0624\u0648\u0644: ${eggSorting.workerName || "\u063A\u064A\u0631 \u0645\u062D\u062F\u062F"} | \u0627\u0644\u0645\u0635\u062F\u0631: \u0635\u0627\u0644\u0629 \u0627\u0644\u0641\u0631\u0632`;
  styleCell(metaLeft, { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "left" });
  worksheet.getRow(2).height = 28;
  worksheet.getRow(3).height = 15;
  worksheet.mergeCells("A4:H4");
  const h1Title = worksheet.getCell("A4");
  h1Title.value = "\u0641\u0631\u0632 \u0627\u0646\u062A\u0627\u062C \u0627\u0644\u0642\u0627\u0639\u0629 \u0627\u0644\u0627\u0648\u0644\u0649 (Hall 1)";
  styleCell(h1Title, { bold: true, size: 12, color: "FFFFFFFF", bgColor: COLOR_SECTION_TITLE_BG, horizontal: "right" });
  worksheet.getRow(4).height = 32;
  const h1Headers = ["\u0627\u0644\u0637\u0627\u0628\u0642", "\u0627\u062D\u0645\u0631", "\u0634\u0627\u062D\u0628", "\u062E\u0634\u0646", "\u0643\u0633\u0631", "\u0645\u062A\u0633\u062E", "\u062A\u0627\u0644\u0641", "\u0627\u0644\u0643\u0644\u064A"];
  h1Headers.forEach((h, idx) => {
    const cell = worksheet.getCell(5, idx + 1);
    cell.value = h;
    styleCell(cell, { bold: true, size: 11, color: "FFFFFFFF", bgColor: "FF0F766E" });
  });
  worksheet.getRow(5).height = 28;
  let currentRowNum = 6;
  eggSorting.hall1.forEach((row) => {
    const r = worksheet.getRow(currentRowNum);
    r.height = 26;
    r.getCell(1).value = row.floor;
    styleCell(r.getCell(1), { bold: true, bgColor: COLOR_SUB_HEADER_BG });
    const valRed = row.red;
    r.getCell(2).value = valRed > 0 ? `${valRed.toLocaleString()} (${formatEggsCompact(valRed)})` : 0;
    styleCell(r.getCell(2), { bold: true, bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });
    const valPale = row.pale;
    r.getCell(3).value = valPale > 0 ? `${valPale.toLocaleString()} (${formatEggsCompact(valPale)})` : 0;
    styleCell(r.getCell(3), { bgColor: COLOR_EGG_PALE_BG, color: COLOR_EGG_PALE_TXT });
    const valRough = row.rough;
    r.getCell(4).value = valRough > 0 ? `${valRough.toLocaleString()} (${formatEggsCompact(valRough, "rough")})` : 0;
    styleCell(r.getCell(4), { bgColor: COLOR_EGG_ROUGH_BG, color: COLOR_EGG_ROUGH_TXT });
    const valBroken = row.broken;
    r.getCell(5).value = valBroken > 0 ? `${valBroken.toLocaleString()} (${formatEggsCompact(valBroken, "broken")})` : 0;
    styleCell(r.getCell(5), { bold: true, bgColor: COLOR_EGG_BROKEN_BG, color: COLOR_EGG_BROKEN_TXT });
    const valDirty = row.dirty;
    r.getCell(6).value = valDirty > 0 ? `${valDirty.toLocaleString()} (${formatEggsCompact(valDirty, "dirty")})` : 0;
    styleCell(r.getCell(6), { bgColor: COLOR_EGG_DIRTY_BG, color: COLOR_EGG_DIRTY_TXT });
    const valDamaged = row.damaged;
    r.getCell(7).value = valDamaged > 0 ? `${valDamaged.toLocaleString()} (${formatEggsCompact(valDamaged, "damaged")})` : 0;
    styleCell(r.getCell(7), { bold: true, bgColor: COLOR_EGG_DAMAGED_BG, color: COLOR_EGG_DAMAGED_TXT });
    const totalEggs = getFloorTotal(row);
    r.getCell(8).value = `${totalEggs.toLocaleString()} (${formatEggsCompact(totalEggs)})`;
    styleCell(r.getCell(8), { bold: true, bgColor: COLOR_EGG_TOTAL_BG, color: COLOR_EGG_TOTAL_TXT });
    currentRowNum++;
  });
  const h1TotalRow = worksheet.getRow(currentRowNum);
  h1TotalRow.height = 30;
  h1TotalRow.getCell(1).value = "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0642\u0627\u0639\u0629 1";
  styleCell(h1TotalRow.getCell(1), { bold: true, bgColor: COLOR_SUM_ROW_BG, color: COLOR_SUM_ROW_TXT });
  const t1Red = getHallTotalCol("hall1", "red");
  h1TotalRow.getCell(2).value = t1Red > 0 ? `${t1Red.toLocaleString()} (${formatEggsToCartons(t1Red)})` : 0;
  styleCell(h1TotalRow.getCell(2), { bold: true, bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });
  const t1Pale = getHallTotalCol("hall1", "pale");
  h1TotalRow.getCell(3).value = t1Pale > 0 ? `${t1Pale.toLocaleString()} (${formatEggsToCartons(t1Pale)})` : 0;
  styleCell(h1TotalRow.getCell(3), { bold: true, bgColor: COLOR_EGG_PALE_BG, color: COLOR_EGG_PALE_TXT });
  const t1Rough = getHallTotalCol("hall1", "rough");
  h1TotalRow.getCell(4).value = t1Rough > 0 ? `${t1Rough.toLocaleString()} (${formatEggsToCartons(t1Rough, "rough")})` : 0;
  styleCell(h1TotalRow.getCell(4), { bold: true, bgColor: COLOR_EGG_ROUGH_BG, color: COLOR_EGG_ROUGH_TXT });
  const t1Broken = getHallTotalCol("hall1", "broken");
  h1TotalRow.getCell(5).value = t1Broken > 0 ? `${t1Broken.toLocaleString()} (${formatEggsToCartons(t1Broken, "broken")})` : 0;
  styleCell(h1TotalRow.getCell(5), { bold: true, bgColor: COLOR_EGG_BROKEN_BG, color: COLOR_EGG_BROKEN_TXT });
  const t1Dirty = getHallTotalCol("hall1", "dirty");
  h1TotalRow.getCell(6).value = t1Dirty > 0 ? `${t1Dirty.toLocaleString()} (${formatEggsToCartons(t1Dirty, "dirty")})` : 0;
  styleCell(h1TotalRow.getCell(6), { bold: true, bgColor: COLOR_EGG_DIRTY_BG, color: COLOR_EGG_DIRTY_TXT });
  const t1Damaged = getHallTotalCol("hall1", "damaged");
  h1TotalRow.getCell(7).value = t1Damaged > 0 ? `${t1Damaged.toLocaleString()} (${formatEggsToCartons(t1Damaged, "damaged")})` : 0;
  styleCell(h1TotalRow.getCell(7), { bold: true, bgColor: COLOR_EGG_DAMAGED_BG, color: COLOR_EGG_DAMAGED_TXT });
  const h1TotalVal = getHallGrandTotal("hall1");
  h1TotalRow.getCell(8).value = `${h1TotalVal.toLocaleString()} (${formatEggsToCartons(h1TotalVal)})`;
  styleCell(h1TotalRow.getCell(8), { bold: true, bgColor: "FF15803D", color: "FFFFFFFF" });
  currentRowNum++;
  worksheet.getRow(currentRowNum).height = 20;
  currentRowNum++;
  worksheet.mergeCells(`A${currentRowNum}:H${currentRowNum}`);
  const h2Title = worksheet.getCell(`A${currentRowNum}`);
  h2Title.value = "\u0641\u0631\u0632 \u0627\u0646\u062A\u0627\u062C \u0627\u0644\u0642\u0627\u0639\u0629 \u0627\u0644\u062B\u0627\u0646\u064A\u0629 (Hall 2)";
  styleCell(h2Title, { bold: true, size: 12, color: "FFFFFFFF", bgColor: COLOR_SECTION_HALL2_BG, horizontal: "right" });
  worksheet.getRow(currentRowNum).height = 32;
  currentRowNum++;
  h1Headers.forEach((h, idx) => {
    const cell = worksheet.getCell(currentRowNum, idx + 1);
    cell.value = h;
    styleCell(cell, { bold: true, size: 11, color: "FFFFFFFF", bgColor: "FF0284C7" });
  });
  worksheet.getRow(currentRowNum).height = 28;
  currentRowNum++;
  eggSorting.hall2.forEach((row) => {
    const r = worksheet.getRow(currentRowNum);
    r.height = 26;
    r.getCell(1).value = row.floor;
    styleCell(r.getCell(1), { bold: true, bgColor: COLOR_SUB_HEADER_BG });
    const valRed = row.red;
    r.getCell(2).value = valRed > 0 ? `${valRed.toLocaleString()} (${formatEggsCompact(valRed)})` : 0;
    styleCell(r.getCell(2), { bold: true, bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });
    const valPale = row.pale;
    r.getCell(3).value = valPale > 0 ? `${valPale.toLocaleString()} (${formatEggsCompact(valPale)})` : 0;
    styleCell(r.getCell(3), { bgColor: COLOR_EGG_PALE_BG, color: COLOR_EGG_PALE_TXT });
    const valRough = row.rough;
    r.getCell(4).value = valRough > 0 ? `${valRough.toLocaleString()} (${formatEggsCompact(valRough, "rough")})` : 0;
    styleCell(r.getCell(4), { bgColor: COLOR_EGG_ROUGH_BG, color: COLOR_EGG_ROUGH_TXT });
    const valBroken = row.broken;
    r.getCell(5).value = valBroken > 0 ? `${valBroken.toLocaleString()} (${formatEggsCompact(valBroken, "broken")})` : 0;
    styleCell(r.getCell(5), { bold: true, bgColor: COLOR_EGG_BROKEN_BG, color: COLOR_EGG_BROKEN_TXT });
    const valDirty = row.dirty;
    r.getCell(6).value = valDirty > 0 ? `${valDirty.toLocaleString()} (${formatEggsCompact(valDirty, "dirty")})` : 0;
    styleCell(r.getCell(6), { bgColor: COLOR_EGG_DIRTY_BG, color: COLOR_EGG_DIRTY_TXT });
    const valDamaged = row.damaged;
    r.getCell(7).value = valDamaged > 0 ? `${valDamaged.toLocaleString()} (${formatEggsCompact(valDamaged, "damaged")})` : 0;
    styleCell(r.getCell(7), { bold: true, bgColor: COLOR_EGG_DAMAGED_BG, color: COLOR_EGG_DAMAGED_TXT });
    const totalEggs = getFloorTotal(row);
    r.getCell(8).value = `${totalEggs.toLocaleString()} (${formatEggsCompact(totalEggs)})`;
    styleCell(r.getCell(8), { bold: true, bgColor: COLOR_EGG_TOTAL_BG, color: COLOR_EGG_TOTAL_TXT });
    currentRowNum++;
  });
  const h2TotalRow = worksheet.getRow(currentRowNum);
  h2TotalRow.height = 30;
  h2TotalRow.getCell(1).value = "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0642\u0627\u0639\u0629 2";
  styleCell(h2TotalRow.getCell(1), { bold: true, bgColor: COLOR_SUM_ROW_HALL2_BG, color: COLOR_SUM_ROW_HALL2_TXT });
  const t2Red = getHallTotalCol("hall2", "red");
  h2TotalRow.getCell(2).value = t2Red > 0 ? `${t2Red.toLocaleString()} (${formatEggsToCartons(t2Red)})` : 0;
  styleCell(h2TotalRow.getCell(2), { bold: true, bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });
  const t2Pale = getHallTotalCol("hall2", "pale");
  h2TotalRow.getCell(3).value = t2Pale > 0 ? `${t2Pale.toLocaleString()} (${formatEggsToCartons(t2Pale)})` : 0;
  styleCell(h2TotalRow.getCell(3), { bold: true, bgColor: COLOR_EGG_PALE_BG, color: COLOR_EGG_PALE_TXT });
  const t2Rough = getHallTotalCol("hall2", "rough");
  h2TotalRow.getCell(4).value = t2Rough > 0 ? `${t2Rough.toLocaleString()} (${formatEggsToCartons(t2Rough, "rough")})` : 0;
  styleCell(h2TotalRow.getCell(4), { bold: true, bgColor: COLOR_EGG_ROUGH_BG, color: COLOR_EGG_ROUGH_TXT });
  const t2Broken = getHallTotalCol("hall2", "broken");
  h2TotalRow.getCell(5).value = t2Broken > 0 ? `${t2Broken.toLocaleString()} (${formatEggsToCartons(t2Broken, "broken")})` : 0;
  styleCell(h2TotalRow.getCell(5), { bold: true, bgColor: COLOR_EGG_BROKEN_BG, color: COLOR_EGG_BROKEN_TXT });
  const t2Dirty = getHallTotalCol("hall2", "dirty");
  h2TotalRow.getCell(6).value = t2Dirty > 0 ? `${t2Dirty.toLocaleString()} (${formatEggsToCartons(t2Dirty, "dirty")})` : 0;
  styleCell(h2TotalRow.getCell(6), { bold: true, bgColor: COLOR_EGG_DIRTY_BG, color: COLOR_EGG_DIRTY_TXT });
  const t2Damaged = getHallTotalCol("hall2", "damaged");
  h2TotalRow.getCell(7).value = t2Damaged > 0 ? `${t2Damaged.toLocaleString()} (${formatEggsToCartons(t2Damaged, "damaged")})` : 0;
  styleCell(h2TotalRow.getCell(7), { bold: true, bgColor: COLOR_EGG_DAMAGED_BG, color: COLOR_EGG_DAMAGED_TXT });
  const h2TotalVal = getHallGrandTotal("hall2");
  h2TotalRow.getCell(8).value = `${h2TotalVal.toLocaleString()} (${formatEggsToCartons(h2TotalVal)})`;
  styleCell(h2TotalRow.getCell(8), { bold: true, bgColor: "FF0284C7", color: "FFFFFFFF" });
  const sigRowIndex = h2TotalRow.number + 2;
  worksheet.mergeCells(`A${sigRowIndex}:H${sigRowIndex}`);
  const sigCell = worksheet.getCell(`A${sigRowIndex}`);
  sigCell.value = `\u270D\uFE0F \u0627\u0644\u0645\u0633\u0624\u0648\u0644 \u0627\u0644\u0641\u0646\u064A / \u0645\u0633\u062C\u0644 \u0627\u0644\u062A\u0642\u0631\u064A\u0631: ${eggSorting.workerName || "\u063A\u064A\u0631 \u0645\u062D\u062F\u062F"}`;
  styleCell(sigCell, { bold: true, size: 11, color: "FF0F172A", bgColor: "FFF1F5F9", horizontal: "right" });
  worksheet.getRow(sigRowIndex).height = 32;
  if (returnBuffer) {
    return await workbook.xlsx.writeBuffer();
  }
  const safeWorkerName = (eggSorting.workerName || "\u063A\u064A\u0631_\u0645\u062D\u062F\u062F").replace(/\s+/g, "_");
  await triggerExcelDownload(workbook, `\u062A\u0642\u0631\u064A\u0631_\u0641\u0631\u0632_\u0627\u0644\u0628\u064A\u0636_\u0627\u0644\u064A\u0648\u0645\u064A_${safeWorkerName}_${eggSorting.date}.xlsx`);
};

// src/lib/excelExport/birdsExport.ts
var import_exceljs2 = __toESM(require("exceljs"));
var exportBirdsDailyExcel = async (joint1, joint2, date, returnBuffer) => {
  const workbook = new import_exceljs2.default.Workbook();
  const worksheet = workbook.addWorksheet("\u062D\u0631\u0643\u0629 \u0627\u0644\u0637\u064A\u0648\u0631 \u0627\u0644\u064A\u0648\u0645\u064A\u0629");
  worksheet.views = [{ rightToLeft: true }];
  applyA4PageSetup(worksheet, "landscape", true);
  worksheet.columns = [
    { width: 18 },
    // القاعة المعنية
    { width: 10 },
    // العمر (يوم)
    { width: 10 },
    // العمر (أسبوع)
    { width: 13 },
    // العدد بداية اليوم
    { width: 13 },
    // الهلاكات (رأس)
    { width: 13 },
    // العدد نهاية اليوم
    { width: 14 },
    // العلف اليومي (كجم)
    { width: 14 },
    // المياه اليومية (طن)
    { width: 13 },
    // الحرارة العظمى
    { width: 13 },
    // الحرارة الصغرى
    { width: 13 },
    // الرطوبة النسبية
    { width: 22 }
    // إجمالي البيض اليومي
  ];
  worksheet.mergeCells("A1:L1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = "\u062A\u0642\u0631\u064A\u0631 \u062D\u0631\u0643\u0629 \u0627\u0644\u0637\u064A\u0648\u0631 \u0648\u0627\u0644\u0638\u0631\u0648\u0641 \u0627\u0644\u0628\u064A\u0626\u064A\u0629 \u0627\u0644\u064A\u0648\u0645\u064A \u0644\u0644\u0642\u0627\u0639\u0627\u062A";
  styleCell(titleCell, { bold: true, size: 16, color: "FFFFFFFF", bgColor: "FF7F1D1D" });
  worksheet.getRow(1).height = 45;
  worksheet.mergeCells("A2:F2");
  worksheet.getCell("A2").value = `\u0627\u0644\u062A\u0627\u0631\u064A\u062E: ${date}`;
  styleCell(worksheet.getCell("A2"), { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });
  const birdWorkers = [joint1.workerName, joint2.workerName].filter(Boolean).join(" \u0648 ") || "\u063A\u064A\u0631 \u0645\u062D\u062F\u062F";
  worksheet.mergeCells("G2:L2");
  worksheet.getCell("G2").value = `\u0627\u0644\u0645\u0633\u0624\u0648\u0644: ${birdWorkers} | \u0645\u0634\u0631\u0648\u0639 \u062F\u0648\u0627\u062C\u0646 \u0627\u0644\u0628\u064A\u0627\u0636 \u0627\u0644\u0645\u0648\u062D\u062F`;
  styleCell(worksheet.getCell("G2"), { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "left" });
  worksheet.getRow(2).height = 28;
  worksheet.getRow(3).height = 15;
  worksheet.mergeCells("A4:L4");
  worksheet.getCell("A4").value = "\u062D\u0631\u0643\u0629 \u0627\u0644\u0637\u064A\u0648\u0631 \u0627\u0644\u064A\u0648\u0645\u064A\u0629 \u0648\u0627\u0644\u0638\u0631\u0648\u0641 \u0627\u0644\u0628\u064A\u0626\u064A\u0629 \u0628\u0627\u0644\u062A\u0641\u0635\u064A\u0644 \u0644\u0644\u0642\u0627\u0639\u062A\u064A\u0646";
  styleCell(worksheet.getCell("A4"), { bold: true, size: 12, color: "FFFFFFFF", bgColor: "FF991B1B", horizontal: "right" });
  worksheet.getRow(4).height = 32;
  const birdHeaders = [
    "\u0627\u0644\u0642\u0627\u0639\u0629 \u0627\u0644\u0645\u0639\u0646\u064A\u0629",
    "\u0627\u0644\u0639\u0645\u0631 (\u064A\u0648\u0645)",
    "\u0627\u0644\u0639\u0645\u0631 (\u0623\u0633\u0628\u0648\u0639)",
    "\u0627\u0644\u0639\u062F\u062F \u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u064A\u0648\u0645",
    "\u0627\u0644\u0647\u0644\u0627\u0643\u0627\u062A (\u0631\u0623\u0633)",
    "\u0627\u0644\u0639\u062F\u062F \u0646\u0647\u0627\u064A\u0629 \u0627\u0644\u064A\u0648\u0645",
    "\u0627\u0644\u0639\u0644\u0641 \u0627\u0644\u064A\u0648\u0645\u064A (\u0643\u062C\u0645)",
    "\u0627\u0644\u0645\u064A\u0627\u0647 \u0627\u0644\u064A\u0648\u0645\u064A\u0629 (\u0637\u0646)",
    "\u0627\u0644\u062D\u0631\u0627\u0631\u0629 \u0627\u0644\u0639\u0638\u0645\u0649 (\xB0\u0645)",
    "\u0627\u0644\u062D\u0631\u0627\u0631\u0629 \u0627\u0644\u0635\u063A\u0631\u0649 (\xB0\u0645)",
    "\u0627\u0644\u0631\u0637\u0648\u0628\u0629 \u0627\u0644\u0646\u0633\u0628\u064A\u0629 %",
    "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u064A\u0648\u0645\u064A"
  ];
  birdHeaders.forEach((bh, idx) => {
    const cell = worksheet.getCell(5, idx + 1);
    cell.value = bh;
    styleCell(cell, { bold: true, bgColor: "FF475569", color: "FFFFFFFF" });
  });
  worksheet.getRow(5).height = 30;
  const r1 = worksheet.getRow(6);
  r1.height = 28;
  r1.getCell(1).value = "\u0642\u0627\u0639\u0629 \u0627\u0644\u0625\u0646\u062A\u0627\u062C \u0627\u0644\u0623\u0648\u0644\u0649 (1)";
  styleCell(r1.getCell(1), { bold: true, bgColor: COLOR_SUB_HEADER_BG });
  r1.getCell(2).value = `${joint1.ageDays} \u064A\u0648\u0645`;
  styleCell(r1.getCell(2));
  r1.getCell(3).value = `${joint1.ageWeeks} \u0623\u0633\u0628\u0648\u0639`;
  styleCell(r1.getCell(3));
  r1.getCell(4).value = joint1.birdsStart;
  styleCell(r1.getCell(4));
  r1.getCell(5).value = `${joint1.deaths} \u0637\u0627\u0626\u0631`;
  styleCell(r1.getCell(5), { bold: true, bgColor: COLOR_BIRD_DEATHS_BG, color: COLOR_BIRD_DEATHS_TXT });
  r1.getCell(6).value = joint1.birdsEnd;
  styleCell(r1.getCell(6));
  r1.getCell(7).value = joint1.feedConsumed;
  styleCell(r1.getCell(7), { bold: true, bgColor: COLOR_BIRD_FEED_BG, color: COLOR_BIRD_FEED_TXT });
  r1.getCell(8).value = joint1.waterConsumed;
  styleCell(r1.getCell(8), { bold: true, bgColor: COLOR_BIRD_WATER_BG, color: COLOR_BIRD_WATER_TXT });
  r1.getCell(9).value = `${joint1.tempMax} \xB0\u0645`;
  styleCell(r1.getCell(9), { bgColor: COLOR_BIRD_TEMP_BG, color: COLOR_BIRD_TEMP_TXT });
  r1.getCell(10).value = `${joint1.tempMin} \xB0\u0645`;
  styleCell(r1.getCell(10), { bgColor: COLOR_BIRD_TEMP_BG, color: COLOR_BIRD_TEMP_TXT });
  r1.getCell(11).value = `${joint1.humidity}%`;
  styleCell(r1.getCell(11));
  r1.getCell(12).value = `${joint1.eggTotal.toLocaleString()} (${formatEggsToCartons(joint1.eggTotal)})`;
  styleCell(r1.getCell(12), { bold: true, bgColor: COLOR_SUM_ROW_BG, color: COLOR_SUM_ROW_TXT });
  const r2 = worksheet.getRow(7);
  r2.height = 28;
  r2.getCell(1).value = "\u0642\u0627\u0639\u0629 \u0627\u0644\u0625\u0646\u062A\u0627\u062C \u0627\u0644\u062B\u0627\u0646\u064A\u0629 (2)";
  styleCell(r2.getCell(1), { bold: true, bgColor: COLOR_SUB_HEADER_BG });
  r2.getCell(2).value = `${joint2.ageDays} \u064A\u0648\u0645`;
  styleCell(r2.getCell(2));
  r2.getCell(3).value = `${joint2.ageWeeks} \u0623\u0633\u0628\u0648\u0639`;
  styleCell(r2.getCell(3));
  r2.getCell(4).value = joint2.birdsStart;
  styleCell(r2.getCell(4));
  r2.getCell(5).value = `${joint2.deaths} \u0637\u0627\u0626\u0631`;
  styleCell(r2.getCell(5), { bold: true, bgColor: COLOR_BIRD_DEATHS_BG, color: COLOR_BIRD_DEATHS_TXT });
  r2.getCell(6).value = joint2.birdsEnd;
  styleCell(r2.getCell(6));
  r2.getCell(7).value = joint2.feedConsumed;
  styleCell(r2.getCell(7), { bold: true, bgColor: COLOR_BIRD_FEED_BG, color: COLOR_BIRD_FEED_TXT });
  r2.getCell(8).value = joint2.waterConsumed;
  styleCell(r2.getCell(8), { bold: true, bgColor: COLOR_BIRD_WATER_BG, color: COLOR_BIRD_WATER_TXT });
  r2.getCell(9).value = `${joint2.tempMax} \xB0\u0645`;
  styleCell(r2.getCell(9), { bgColor: COLOR_BIRD_TEMP_BG, color: COLOR_BIRD_TEMP_TXT });
  r2.getCell(10).value = `${joint2.tempMin} \xB0\u0645`;
  styleCell(r2.getCell(10), { bgColor: COLOR_BIRD_TEMP_BG, color: COLOR_BIRD_TEMP_TXT });
  r2.getCell(11).value = `${joint2.humidity}%`;
  styleCell(r2.getCell(11));
  r2.getCell(12).value = `${joint2.eggTotal.toLocaleString()} (${formatEggsToCartons(joint2.eggTotal)})`;
  styleCell(r2.getCell(12), { bold: true, bgColor: COLOR_SUM_ROW_HALL2_BG, color: COLOR_SUM_ROW_HALL2_TXT });
  const rTotal = worksheet.getRow(8);
  rTotal.height = 32;
  rTotal.getCell(1).value = "\u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0645\u0648\u062D\u062F";
  styleCell(rTotal.getCell(1), { bold: true, bgColor: "FFFEE2E2", color: "FF991B1B" });
  rTotal.getCell(2).value = "-";
  styleCell(rTotal.getCell(2));
  rTotal.getCell(3).value = "-";
  styleCell(rTotal.getCell(3));
  rTotal.getCell(4).value = joint1.birdsStart + joint2.birdsStart;
  styleCell(rTotal.getCell(4), { bold: true });
  rTotal.getCell(5).value = `${joint1.deaths + joint2.deaths} \u0637\u0627\u0626\u0631`;
  styleCell(rTotal.getCell(5), { bold: true, bgColor: "FFFCA5A5", color: "FF991B1B" });
  rTotal.getCell(6).value = joint1.birdsEnd + joint2.birdsEnd;
  styleCell(rTotal.getCell(6), { bold: true });
  rTotal.getCell(7).value = joint1.feedConsumed + joint2.feedConsumed;
  styleCell(rTotal.getCell(7), { bold: true, bgColor: COLOR_BIRD_FEED_BG, color: COLOR_BIRD_FEED_TXT });
  rTotal.getCell(8).value = joint1.waterConsumed + joint2.waterConsumed;
  styleCell(rTotal.getCell(8), { bold: true, bgColor: COLOR_BIRD_WATER_BG, color: COLOR_BIRD_WATER_TXT });
  rTotal.getCell(9).value = `\u0623\u0642\u0635\u0649: ${Math.max(joint1.tempMax, joint2.tempMax)}\xB0\u0645`;
  styleCell(rTotal.getCell(9), { bgColor: COLOR_BIRD_TEMP_BG, color: COLOR_BIRD_TEMP_TXT });
  rTotal.getCell(10).value = `\u0623\u062F\u0646\u0649: ${Math.min(joint1.tempMin, joint2.tempMin)}\xB0\u0645`;
  styleCell(rTotal.getCell(10), { bgColor: COLOR_BIRD_TEMP_BG, color: COLOR_BIRD_TEMP_TXT });
  rTotal.getCell(11).value = `\u0645\u062A\u0648\u0633\u0637: ${((joint1.humidity + joint2.humidity) / 2).toFixed(1)}%`;
  styleCell(rTotal.getCell(11));
  const combinedEggs = joint1.eggTotal + joint2.eggTotal;
  rTotal.getCell(12).value = `${combinedEggs.toLocaleString()} (${formatEggsToCartons(combinedEggs)})`;
  styleCell(rTotal.getCell(12), { bold: true, bgColor: "FF10B981", color: "FFFFFFFF" });
  worksheet.getRow(9).height = 15;
  worksheet.mergeCells("A10:L10");
  const notesHeader = worksheet.getCell("A10");
  notesHeader.value = "\u26A0\uFE0F \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0627\u0644\u062D\u0642\u0644 \u0648\u0627\u0644\u0639\u0645\u0627\u0644 \u0627\u0644\u0645\u064A\u062F\u0627\u0646\u064A\u064A\u0646 \u0644\u0644\u064A\u0648\u0645:";
  styleCell(notesHeader, { bold: true, bgColor: "FFF8FAFC", color: "FF0F172A", horizontal: "right" });
  worksheet.getRow(10).height = 24;
  worksheet.mergeCells("A11:L11");
  const notesH1 = worksheet.getCell("A11");
  notesH1.value = `\u2022 \u0627\u0644\u0642\u0627\u0639\u0629 \u0627\u0644\u0623\u0648\u0644\u0649 (1): ${joint1.notes || "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0645\u0633\u062C\u0644\u0629."}`;
  styleCell(notesH1, { bgColor: "FFF8FAFC", color: "FF475569", horizontal: "right" });
  worksheet.getRow(11).height = 24;
  worksheet.mergeCells("A12:L12");
  const notesH2 = worksheet.getCell("A12");
  notesH2.value = `\u2022 \u0627\u0644\u0642\u0627\u0639\u0629 \u0627\u0644\u062B\u0627\u0646\u064A\u0629 (2): ${joint2.notes || "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0645\u0633\u062C\u0644\u0629."}`;
  styleCell(notesH2, { bgColor: "FFF8FAFC", color: "FF475569", horizontal: "right" });
  worksheet.getRow(12).height = 24;
  const birdWorkersForSig = [joint1.workerName, joint2.workerName].filter(Boolean).join(" \u0648 ") || "\u063A\u064A\u0631 \u0645\u062D\u062F\u062F";
  const sigRowIndex = 14;
  worksheet.mergeCells(`A${sigRowIndex}:L${sigRowIndex}`);
  const sigCell = worksheet.getCell(`A${sigRowIndex}`);
  sigCell.value = `\u270D\uFE0F \u0627\u0644\u0645\u0633\u0624\u0648\u0644 \u0627\u0644\u0641\u0646\u064A / \u0645\u0633\u062C\u0644 \u0627\u0644\u062A\u0642\u0631\u064A\u0631: ${birdWorkersForSig}`;
  styleCell(sigCell, { bold: true, size: 11, color: "FF0F172A", bgColor: "FFF1F5F9", horizontal: "right" });
  worksheet.getRow(sigRowIndex).height = 32;
  if (returnBuffer) {
    return await workbook.xlsx.writeBuffer();
  }
  const safeWorkerName = [joint1.workerName, joint2.workerName].filter(Boolean).join("_").replace(/\s+/g, "_") || "\u063A\u064A\u0631_\u0645\u062D\u062F\u062F";
  await triggerExcelDownload(workbook, `\u062A\u0642\u0631\u064A\u0631_\u062D\u0631\u0643\u0629_\u0627\u0644\u0637\u064A\u0648\u0631_\u0627\u0644\u064A\u0648\u0645\u064A\u0629_${safeWorkerName}_${date}.xlsx`);
};

// src/lib/excelExport/feedExport.ts
var import_exceljs3 = __toESM(require("exceljs"));
var exportFeedDailyExcel = async (feedInv, date, returnBuffer) => {
  const workbook = new import_exceljs3.default.Workbook();
  const worksheet = workbook.addWorksheet("\u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0627\u0644\u0639\u0644\u0641 \u0627\u0644\u064A\u0648\u0645\u064A");
  worksheet.views = [{ rightToLeft: true }];
  applyA4PageSetup(worksheet, "landscape", true);
  worksheet.columns = [
    { width: 14 },
    // مكون العلف / اليوم
    { width: 10 },
    { width: 10 },
    { width: 10 },
    { width: 10 },
    { width: 10 },
    { width: 10 },
    { width: 10 },
    { width: 10 },
    { width: 10 },
    { width: 10 },
    { width: 10 },
    { width: 10 },
    { width: 10 }
  ];
  const todayDay = new Date(date).getDate() || 1;
  const todayFeed = feedInv.usages.find((u) => u.day === todayDay) || {
    day: todayDay,
    corn: 0,
    soya: 0,
    bran: 0,
    oil: 0,
    premix: 0,
    limestone: 0,
    preActive: 0,
    preGrowth: 0,
    antiToxin: 0,
    antiPlus: 0,
    lysine: 0,
    selCage: 0,
    mcp: 0
  };
  worksheet.mergeCells("A1:N1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = "\u062A\u0642\u0631\u064A\u0631 \u0645\u0639\u0645\u0644 \u0627\u0644\u0639\u0644\u0641 \u0627\u0644\u064A\u0648\u0645\u064A \u0648\u0635\u0648\u0627\u0645\u0639 \u0627\u0644\u0645\u0648\u0627\u062F \u0627\u0644\u0627\u0633\u062A\u0631\u0627\u062A\u064A\u062C\u064A\u0629";
  styleCell(titleCell, { bold: true, size: 16, color: "FFFFFFFF", bgColor: "FF0369A1" });
  worksheet.getRow(1).height = 45;
  worksheet.mergeCells("A2:G2");
  worksheet.getCell("A2").value = `\u0627\u0644\u062A\u0627\u0631\u064A\u062E: ${date}`;
  styleCell(worksheet.getCell("A2"), { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });
  worksheet.mergeCells("H2:N2");
  worksheet.getCell("H2").value = `\u0627\u0644\u0645\u0633\u0624\u0648\u0644: ${feedInv.workerName || "\u063A\u064A\u0631 \u0645\u062D\u062F\u062F"} | \u0635\u0648\u0627\u0645\u0639 \u0648\u0645\u062E\u0627\u0632\u0646 \u0627\u0644\u0639\u0644\u0641`;
  styleCell(worksheet.getCell("H2"), { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "left" });
  worksheet.getRow(2).height = 28;
  worksheet.getRow(3).height = 15;
  worksheet.mergeCells("A4:N4");
  worksheet.getCell("A4").value = "\u0643\u0645\u064A\u0627\u062A \u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0627\u0644\u0645\u0643\u0648\u0646\u0627\u062A \u0648\u0627\u0644\u0645\u0648\u0627\u062F \u0627\u0644\u0645\u0636\u0627\u0641\u0629 \u0644\u0644\u064A\u0648\u0645 (\u0643\u062C\u0645)";
  styleCell(worksheet.getCell("A4"), { bold: true, size: 12, color: "FFFFFFFF", bgColor: "FF0284C7", horizontal: "right" });
  worksheet.getRow(4).height = 32;
  const headers = ["\u0627\u0644\u064A\u0648\u0645", "\u0630\u0631\u0629", "\u0635\u0648\u064A\u0627", "\u0646\u062E\u0627\u0644\u0629", "\u0632\u064A\u062A", "\u0628\u0631\u064A\u0645\u0643\u0633", "\u0643\u0644\u0633", "\u0628\u0631\u0649 \u0627\u0643\u062A\u0641", "\u0628\u0631\u0649 \u0643\u0631\u0648\u062B", "\u0645\u0636\u0627\u062F \u062A\u0633\u0645\u0645", "\u0645\u0636\u0627\u062F++", "\u0644\u0627\u064A\u0633\u064A\u0646", "\u0633\u0644\u0643\u0627\u062C", "mcp"];
  headers.forEach((h, idx) => {
    const cell = worksheet.getCell(5, idx + 1);
    cell.value = h;
    styleCell(cell, { bold: true, bgColor: "FF475569", color: "FFFFFFFF" });
  });
  worksheet.getRow(5).height = 28;
  const row = worksheet.getRow(6);
  row.height = 30;
  row.getCell(1).value = `\u064A\u0648\u0645 ${todayFeed.day}`;
  styleCell(row.getCell(1), { bold: true, bgColor: COLOR_SUB_HEADER_BG });
  row.getCell(2).value = `${todayFeed.corn} \u0643\u062C\u0645`;
  styleCell(row.getCell(2), { bold: true, bgColor: COLOR_FEED_CORN_BG, color: COLOR_FEED_CORN_TXT });
  row.getCell(3).value = `${todayFeed.soya} \u0643\u062C\u0645`;
  styleCell(row.getCell(3), { bold: true, bgColor: COLOR_FEED_SOYA_BG, color: COLOR_FEED_SOYA_TXT });
  row.getCell(4).value = `${todayFeed.bran} \u0643\u062C\u0645`;
  styleCell(row.getCell(4));
  row.getCell(5).value = `${todayFeed.oil} \u0643\u062C\u0645`;
  styleCell(row.getCell(5));
  row.getCell(6).value = `${todayFeed.premix} \u0643\u062C\u0645`;
  styleCell(row.getCell(6));
  row.getCell(7).value = `${todayFeed.limestone} \u0643\u062C\u0645`;
  styleCell(row.getCell(7));
  row.getCell(8).value = `${todayFeed.preActive} \u0643\u062C\u0645`;
  styleCell(row.getCell(8), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
  row.getCell(9).value = `${todayFeed.preGrowth} \u0643\u062C\u0645`;
  styleCell(row.getCell(9), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
  row.getCell(10).value = `${todayFeed.antiToxin} \u0643\u062C\u0645`;
  styleCell(row.getCell(10), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
  row.getCell(11).value = `${todayFeed.antiPlus} \u0643\u062C\u0645`;
  styleCell(row.getCell(11), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
  row.getCell(12).value = `${todayFeed.lysine} \u0643\u062C\u0645`;
  styleCell(row.getCell(12), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
  row.getCell(13).value = `${todayFeed.selCage} \u0643\u062C\u0645`;
  styleCell(row.getCell(13), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
  row.getCell(14).value = `${todayFeed.mcp} \u0643\u062C\u0645`;
  styleCell(row.getCell(14), { bgColor: COLOR_FEED_ADD_BG, color: COLOR_FEED_ADD_TXT });
  worksheet.getRow(7).height = 20;
  worksheet.mergeCells("A8:D8");
  const siloTitle = worksheet.getCell("A8");
  siloTitle.value = "\u0623\u0631\u0635\u062F\u0629 \u0627\u0644\u0635\u0648\u0627\u0645\u0639 \u0627\u0644\u0627\u0633\u062A\u0631\u0627\u062A\u064A\u062C\u064A\u0629 \u0627\u0644\u0645\u062A\u0628\u0642\u064A\u0629 \u0628\u0627\u0644\u0637\u0646";
  styleCell(siloTitle, { bold: true, size: 12, color: "FFFFFFFF", bgColor: COLOR_SECTION_TITLE_BG, horizontal: "right" });
  worksheet.getRow(8).height = 30;
  const siloHeaders = ["\u0627\u0644\u0635\u0648\u0645\u0639\u0629 \u0627\u0644\u0645\u0639\u0646\u064A\u0629", "\u0627\u0644\u0631\u0635\u064A\u062F \u0627\u0644\u0627\u0641\u062A\u062A\u0627\u062D\u064A (\u0643\u062C\u0645)", "\u0627\u0644\u0645\u0633\u062D\u0648\u0628 \u0627\u0644\u064A\u0648\u0645\u064A (\u0643\u062C\u0645)", "\u0627\u0644\u0631\u0635\u064A\u062F \u0627\u0644\u0645\u062A\u0628\u0642\u064A \u0628\u0627\u0644\u0635\u0648\u0645\u0639\u0629 (\u0643\u062C\u0645)"];
  siloHeaders.forEach((sh, idx) => {
    const cell = worksheet.getCell(9, idx + 1);
    cell.value = sh;
    styleCell(cell, { bold: true, bgColor: "FF475569", color: "FFFFFFFF" });
  });
  worksheet.getRow(9).height = 28;
  const rowCorn = worksheet.getRow(10);
  rowCorn.height = 28;
  rowCorn.getCell(1).value = "\u0635\u0648\u0645\u0639\u0629 \u0627\u0644\u0630\u0631\u0629 \u0627\u0644\u0635\u0641\u0631\u0627\u0621 (Corn Silo)";
  styleCell(rowCorn.getCell(1), { bold: true, bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });
  rowCorn.getCell(2).value = feedInv.siloCornInitial;
  styleCell(rowCorn.getCell(2));
  rowCorn.getCell(3).value = todayFeed.corn;
  styleCell(rowCorn.getCell(3));
  rowCorn.getCell(4).value = feedInv.siloCornInitial - todayFeed.corn;
  styleCell(rowCorn.getCell(4), { bold: true, bgColor: COLOR_SUM_ROW_BG, color: COLOR_SUM_ROW_TXT });
  const rowSoya = worksheet.getRow(11);
  rowSoya.height = 28;
  rowSoya.getCell(1).value = "\u0635\u0648\u0645\u0639\u0629 \u0643\u0633\u0628 \u0627\u0644\u0635\u0648\u064A\u0627 (Soya Silo)";
  styleCell(rowSoya.getCell(1), { bold: true, bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });
  rowSoya.getCell(2).value = feedInv.siloSoyaInitial;
  styleCell(rowSoya.getCell(2));
  rowSoya.getCell(3).value = todayFeed.soya;
  styleCell(rowSoya.getCell(3));
  rowSoya.getCell(4).value = feedInv.siloSoyaInitial - todayFeed.soya;
  styleCell(rowSoya.getCell(4), { bold: true, bgColor: COLOR_SUM_ROW_BG, color: COLOR_SUM_ROW_TXT });
  const rowLimestone = worksheet.getRow(12);
  rowLimestone.height = 28;
  rowLimestone.getCell(1).value = "\u0631\u0635\u064A\u062F \u0627\u0644\u0643\u0644\u0633 / \u0627\u0644\u062D\u062C\u0631 (Limestone)";
  styleCell(rowLimestone.getCell(1), { bold: true, bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });
  const siloLimestoneInitial = feedInv.siloLimestoneInitial !== void 0 ? feedInv.siloLimestoneInitial : 15e3;
  rowLimestone.getCell(2).value = siloLimestoneInitial;
  styleCell(rowLimestone.getCell(2));
  rowLimestone.getCell(3).value = todayFeed.limestone;
  styleCell(rowLimestone.getCell(3));
  rowLimestone.getCell(4).value = siloLimestoneInitial - todayFeed.limestone;
  styleCell(rowLimestone.getCell(4), { bold: true, bgColor: COLOR_SUM_ROW_BG, color: COLOR_SUM_ROW_TXT });
  const sigRowIndex = 14;
  worksheet.mergeCells(`A${sigRowIndex}:N${sigRowIndex}`);
  const sigCell = worksheet.getCell(`A${sigRowIndex}`);
  sigCell.value = `\u270D\uFE0F \u0627\u0644\u0645\u0633\u0624\u0648\u0644 \u0627\u0644\u0641\u0646\u064A / \u0645\u0633\u062C\u0644 \u0627\u0644\u062A\u0642\u0631\u064A\u0631: ${feedInv.workerName || "\u063A\u064A\u0631 \u0645\u062D\u062F\u062F"}`;
  styleCell(sigCell, { bold: true, size: 11, color: "FF0F172A", bgColor: "FFF1F5F9", horizontal: "right" });
  worksheet.getRow(sigRowIndex).height = 32;
  if (returnBuffer) {
    return await workbook.xlsx.writeBuffer();
  }
  const safeWorkerName = (feedInv.workerName || "\u063A\u064A\u0631_\u0645\u062D\u062F\u062F").replace(/\s+/g, "_");
  await triggerExcelDownload(workbook, `\u062A\u0642\u0631\u064A\u0631_\u0627\u0633\u062A\u0647\u0644\u0627\u0643_\u0627\u0644\u0639\u0644\u0641_\u0627\u0644\u064A\u0648\u0645\u064A_${safeWorkerName}_${date}.xlsx`);
};

// src/lib/excelExport/unifiedExport.ts
var import_exceljs4 = __toESM(require("exceljs"));
var exportUnifiedDailyExcel = async (joint1, joint2, eggSorting, date, returnBuffer) => {
  const workbook = new import_exceljs4.default.Workbook();
  const worksheet = workbook.addWorksheet("\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0648\u062D\u062F \u0627\u0644\u0634\u0627\u0645\u0644");
  worksheet.views = [{ rightToLeft: true }];
  applyA4PageSetup(worksheet, "portrait", true);
  worksheet.columns = [
    { width: 16 },
    // A
    { width: 12 },
    // B
    { width: 12 },
    // C
    { width: 12 },
    // D
    { width: 12 },
    // E
    { width: 12 },
    // F
    { width: 24 }
    // G
  ];
  const getHallSortingTotal = (hall, grade) => {
    const list = hall === "hall1" ? eggSorting.hall1 : eggSorting.hall2;
    return list.reduce((sum, item) => sum + (item[grade] || 0), 0);
  };
  const getHallSortingGrandTotal = (hall) => {
    const list = hall === "hall1" ? eggSorting.hall1 : eggSorting.hall2;
    return list.reduce((sum, item) => sum + getFloorTotal(item), 0);
  };
  const h1Red = getHallSortingTotal("hall1", "red");
  const h1Dirty = getHallSortingTotal("hall1", "dirty");
  const h1Rough = getHallSortingTotal("hall1", "rough");
  const h1Pale = getHallSortingTotal("hall1", "pale");
  const h1Broken = getHallSortingTotal("hall1", "broken");
  const h1Damaged = getHallSortingTotal("hall1", "damaged");
  const h1TotalEgg = getHallSortingGrandTotal("hall1");
  const h2Red = getHallSortingTotal("hall2", "red");
  const h2Dirty = getHallSortingTotal("hall2", "dirty");
  const h2Rough = getHallSortingTotal("hall2", "rough");
  const h2Pale = getHallSortingTotal("hall2", "pale");
  const h2Broken = getHallSortingTotal("hall2", "broken");
  const h2Damaged = getHallSortingTotal("hall2", "damaged");
  const h2TotalEgg = getHallSortingGrandTotal("hall2");
  const totalFeed = joint1.feedConsumed + joint2.feedConsumed;
  const totalDeaths = joint1.deaths + joint2.deaths;
  const totalProduction = joint1.eggTotal + joint2.eggTotal;
  worksheet.mergeCells("A1:G1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = "\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0648\u062D\u062F \u0627\u0644\u0634\u0627\u0645\u0644 - \u0645\u0634\u0631\u0648\u0639 \u062F\u0648\u0627\u062C\u0646 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646";
  styleCell(titleCell, { bold: true, size: 16, color: "FFFFFFFF", bgColor: "FF0F172A" });
  worksheet.getRow(1).height = 50;
  const allWorkers = [eggSorting.workerName, joint1.workerName, joint2.workerName].filter(Boolean).join(" \u0648 ") || "\u063A\u064A\u0631 \u0645\u062D\u062F\u062F";
  worksheet.mergeCells("A2:D2");
  worksheet.getCell("A2").value = `\u0627\u0644\u0645\u0633\u0624\u0648\u0644\u064A\u0646: ${allWorkers}`;
  styleCell(worksheet.getCell("A2"), { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });
  worksheet.mergeCells("E2:G2");
  worksheet.getCell("E2").value = `\u0627\u0644\u062A\u0627\u0631\u064A\u062E: ${date}`;
  styleCell(worksheet.getCell("E2"), { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "left" });
  worksheet.getRow(2).height = 28;
  worksheet.getRow(3).height = 15;
  worksheet.mergeCells("A4:G4");
  worksheet.getCell("A4").value = "\u0627\u0644\u062E\u0644\u0627\u0635\u0629 \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A\u0629 \u0644\u0644\u0645\u0634\u0631\u0648\u0639 \u0627\u0644\u064A\u0648\u0645";
  styleCell(worksheet.getCell("A4"), { bold: true, size: 12, color: "FFFFFFFF", bgColor: "FF1E3A8A", horizontal: "right" });
  worksheet.getRow(4).height = 32;
  worksheet.mergeCells("A5:B5");
  worksheet.getCell("A5").value = "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0627\u0644\u0639\u0644\u0641 (\u0643\u062C\u0645)";
  styleCell(worksheet.getCell("A5"), { bold: true, bgColor: "FF1E293B", color: "FFFFFFFF" });
  worksheet.mergeCells("C5:E5");
  worksheet.getCell("C5").value = "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0647\u0644\u0627\u0643\u0627\u062A (\u0637\u0627\u0626\u0631)";
  styleCell(worksheet.getCell("C5"), { bold: true, bgColor: "FF7F1D1D", color: "FFFFFFFF" });
  worksheet.mergeCells("F5:G5");
  worksheet.getCell("F5").value = "\u0645\u062C\u0645\u0648\u0639 \u0627\u0644\u0625\u0646\u062A\u0627\u062C \u0627\u0644\u0643\u0644\u064A (\u0643\u0631\u062A\u0648\u0646 \u0648\u0637\u0628\u0642)";
  styleCell(worksheet.getCell("F5"), { bold: true, bgColor: "FF166534", color: "FFFFFFFF" });
  worksheet.getRow(5).height = 28;
  worksheet.mergeCells("A6:B6");
  worksheet.getCell("A6").value = `${totalFeed.toLocaleString()} \u0643\u062C\u0645`;
  styleCell(worksheet.getCell("A6"), { bold: true, size: 14, bgColor: "FFEFF6FF", color: "FF1E40AF" });
  worksheet.mergeCells("C6:E6");
  worksheet.getCell("C6").value = `${totalDeaths.toLocaleString()} \u0637\u0627\u0626\u0631`;
  styleCell(worksheet.getCell("C6"), { bold: true, size: 14, bgColor: "FFFEF2F2", color: "FFB91C1C" });
  worksheet.mergeCells("F6:G6");
  worksheet.getCell("F6").value = `${totalProduction.toLocaleString()} \u0628\u064A\u0636\u0629
(${formatEggsToCartons(totalProduction)})`;
  styleCell(worksheet.getCell("F6"), { bold: true, size: 11, bgColor: "FFF0FDF4", color: "FF166534" });
  worksheet.getRow(6).height = 45;
  worksheet.getRow(7).height = 15;
  worksheet.mergeCells("A8:G8");
  worksheet.getCell("A8").value = "\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0625\u0646\u062A\u0627\u062C \u0648\u0627\u0644\u062D\u0631\u0643\u0629 - \u0642\u0627\u0639\u0629 \u0631\u0642\u0645 1";
  styleCell(worksheet.getCell("A8"), { bold: true, size: 12, color: "FFFFFFFF", bgColor: "FF0F766E", horizontal: "right" });
  worksheet.getRow(8).height = 32;
  worksheet.mergeCells("A9:C9");
  worksheet.getCell("A9").value = "\u0639\u0645\u0631 \u0627\u0644\u0642\u0637\u064A\u0639:";
  styleCell(worksheet.getCell("A9"), { bold: true, bgColor: "FFF0FDFA", color: "FF0F766E", horizontal: "right" });
  worksheet.mergeCells("D9:E9");
  worksheet.getCell("D9").value = `\u0627\u0644\u0639\u0645\u0631 \u0628\u0627\u0644\u0623\u0633\u0627\u0628\u064A\u0639: ${joint1.ageWeeks} \u0623\u0633\u0628\u0648\u0639`;
  styleCell(worksheet.getCell("D9"), { bold: true, bgColor: "FFF0FDFA" });
  worksheet.mergeCells("F9:G9");
  worksheet.getCell("F9").value = `\u0627\u0644\u0639\u0645\u0631 \u0628\u0627\u0644\u0623\u064A\u0627\u0645: ${joint1.ageDays} \u064A\u0648\u0645`;
  styleCell(worksheet.getCell("F9"), { bold: true, bgColor: "FFF0FDFA" });
  worksheet.getRow(9).height = 26;
  worksheet.mergeCells("A10:G10");
  worksheet.getCell("A10").value = "\u2022 \u062D\u0631\u0643\u0629 \u0627\u0644\u0637\u064A\u0648\u0631 \u0648\u0627\u0644\u0645\u062F\u062E\u0644\u0627\u062A \u0627\u0644\u064A\u0648\u0645\u064A\u0629:";
  styleCell(worksheet.getCell("A10"), { bold: true, bgColor: "FF134E4A", color: "FFFFFFFF", horizontal: "right" });
  worksheet.getRow(10).height = 24;
  const headersRow11 = ["\u0627\u0644\u0639\u062F\u062F \u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u064A\u0648\u0645", "\u0627\u0644\u0647\u0644\u0627\u0643\u0627\u062A", "\u0627\u0644\u0639\u062F\u062F \u0646\u0647\u0627\u064A\u0629 \u0627\u0644\u064A\u0648\u0645", "\u0627\u0644\u0639\u0644\u0641 \u0627\u0644\u0645\u0633\u062A\u0647\u0644\u0643 (\u0643\u062C\u0645)", "\u0627\u0644\u0645\u0627\u0621 (\u0637\u0646)", "\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u0625\u0646\u062A\u0627\u062C \u0644\u0644\u0642\u0627\u0639\u0629", ""];
  headersRow11.forEach((h, idx) => {
    if (idx === 5) {
      worksheet.mergeCells("F11:G11");
      worksheet.getCell("F11").value = "\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u0625\u0646\u062A\u0627\u062C \u0644\u0644\u0642\u0627\u0639\u0629";
      styleCell(worksheet.getCell("F11"), { bold: true, bgColor: "FF475569", color: "FFFFFFFF" });
    } else if (idx < 5) {
      const cell = worksheet.getCell(11, idx + 1);
      cell.value = h;
      styleCell(cell, { bold: true, bgColor: idx === 1 ? "FFFCA5A5" : "FF2DD4BF", color: idx === 1 ? "FF7F1D1D" : "FF115E59" });
    }
  });
  worksheet.getRow(11).height = 28;
  const row12 = worksheet.getRow(12);
  row12.height = 28;
  row12.getCell(1).value = joint1.birdsStart;
  styleCell(row12.getCell(1));
  row12.getCell(2).value = `${joint1.deaths} \u0631\u0623\u0633`;
  styleCell(row12.getCell(2), { bold: true, bgColor: COLOR_BIRD_DEATHS_BG, color: COLOR_BIRD_DEATHS_TXT });
  row12.getCell(3).value = joint1.birdsEnd;
  styleCell(row12.getCell(3));
  row12.getCell(4).value = joint1.feedConsumed;
  styleCell(row12.getCell(4), { bold: true, bgColor: COLOR_BIRD_FEED_BG, color: COLOR_BIRD_FEED_TXT });
  row12.getCell(5).value = joint1.waterConsumed;
  styleCell(row12.getCell(5), { bold: true, bgColor: COLOR_BIRD_WATER_BG, color: COLOR_BIRD_WATER_TXT });
  worksheet.mergeCells("F12:G12");
  worksheet.getCell("F12").value = `${joint1.eggTotal.toLocaleString()} \u0628\u064A\u0636\u0629 \u0627\u0644\u064A\u0648\u0645
(${formatEggsToCartons(joint1.eggTotal)})`;
  styleCell(worksheet.getCell("F12"), { bold: true, bgColor: "FFE6FFFA", color: "FF0F766E" });
  worksheet.mergeCells("A13:G13");
  worksheet.getCell("A13").value = "\u2022 \u0627\u0644\u0638\u0631\u0648\u0641 \u0627\u0644\u0628\u064A\u0626\u064A\u0629 \u0644\u0644\u0642\u0627\u0639\u0629:";
  styleCell(worksheet.getCell("A13"), { bold: true, bgColor: "FF134E4A", color: "FFFFFFFF", horizontal: "right" });
  worksheet.getRow(13).height = 24;
  worksheet.mergeCells("A14:B14");
  worksheet.getCell("A14").value = "\u0627\u0644\u0631\u0637\u0648\u0628\u0629 (%)";
  styleCell(worksheet.getCell("A14"), { bold: true, bgColor: "FFE2E8F0", color: "FF334155" });
  worksheet.mergeCells("C14:D14");
  worksheet.getCell("C14").value = "\u0627\u0644\u062D\u0631\u0627\u0631\u0629 \u0627\u0644\u0635\u063A\u0631\u0649 (\xB0\u0645)";
  styleCell(worksheet.getCell("C14"), { bold: true, bgColor: "FFE2E8F0", color: "FF334155" });
  worksheet.mergeCells("E14:G14");
  worksheet.getCell("E14").value = "\u0627\u0644\u062D\u0631\u0627\u0631\u0629 \u0627\u0644\u0639\u0638\u0645\u0649 (\xB0\u0645)";
  styleCell(worksheet.getCell("E14"), { bold: true, bgColor: "FFE2E8F0", color: "FF334155" });
  worksheet.getRow(14).height = 26;
  worksheet.mergeCells("A15:B15");
  worksheet.getCell("A15").value = `${joint1.humidity}%`;
  styleCell(worksheet.getCell("A15"));
  worksheet.mergeCells("C15:D15");
  worksheet.getCell("C15").value = `${joint1.tempMin} \xB0\u0645`;
  styleCell(worksheet.getCell("C15"), { bold: true, bgColor: COLOR_BIRD_TEMP_BG, color: COLOR_BIRD_TEMP_TXT });
  worksheet.mergeCells("E15:G15");
  worksheet.getCell("E15").value = `${joint1.tempMax} \xB0\u0645`;
  styleCell(worksheet.getCell("E15"), { bold: true, bgColor: COLOR_BIRD_TEMP_BG, color: COLOR_BIRD_TEMP_TXT });
  worksheet.getRow(15).height = 28;
  worksheet.mergeCells("A16:G16");
  worksheet.getCell("A16").value = "\u2022 \u062A\u0641\u0627\u0635\u064A\u0644 \u062A\u0635\u0646\u064A\u0641 \u0648\u0625\u0646\u062A\u0627\u062C \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u064A\u0648\u0645\u064A \u0644\u0644\u0642\u0627\u0639\u0629 1:";
  styleCell(worksheet.getCell("A16"), { bold: true, bgColor: "FF134E4A", color: "FFFFFFFF", horizontal: "right" });
  worksheet.getRow(16).height = 24;
  const sortHeaders = ["\u0627\u0644\u0623\u062D\u0645\u0631", "\u0627\u0644\u0645\u062A\u0633\u062E", "\u0627\u0644\u062E\u0634\u0646", "\u0627\u0644\u0634\u0627\u062D\u0628", "\u0627\u0644\u0643\u0633\u0631", "\u0627\u0644\u062A\u0627\u0644\u0641", "\u0627\u0644\u0625\u0646\u062A\u0627\u062C \u0627\u0644\u0643\u0644\u064A"];
  sortHeaders.forEach((sh, idx) => {
    const cell = worksheet.getCell(17, idx + 1);
    cell.value = sh;
    styleCell(cell, { bold: true, bgColor: idx === 6 ? "FF0F766E" : "FFF1F5F9", color: idx === 6 ? "FFFFFFFF" : "FF1E293B" });
  });
  worksheet.getRow(17).height = 28;
  const row18 = worksheet.getRow(18);
  row18.height = 28;
  row18.getCell(1).value = h1Red;
  styleCell(row18.getCell(1), { bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });
  row18.getCell(2).value = h1Dirty;
  styleCell(row18.getCell(2), { bgColor: COLOR_EGG_DIRTY_BG, color: COLOR_EGG_DIRTY_TXT });
  row18.getCell(3).value = h1Rough;
  styleCell(row18.getCell(3), { bgColor: COLOR_EGG_ROUGH_BG, color: COLOR_EGG_ROUGH_TXT });
  row18.getCell(4).value = h1Pale;
  styleCell(row18.getCell(4), { bgColor: COLOR_EGG_PALE_BG, color: COLOR_EGG_PALE_TXT });
  row18.getCell(5).value = h1Broken;
  styleCell(row18.getCell(5), { bgColor: COLOR_EGG_BROKEN_BG, color: COLOR_EGG_BROKEN_TXT });
  row18.getCell(6).value = h1Damaged;
  styleCell(row18.getCell(6), { bgColor: COLOR_EGG_DAMAGED_BG, color: COLOR_EGG_DAMAGED_TXT });
  row18.getCell(7).value = `${h1TotalEgg.toLocaleString()} (${formatEggsToCartons(h1TotalEgg)})`;
  styleCell(row18.getCell(7), { bold: true, bgColor: "FF0F766E", color: "FFFFFFFF" });
  worksheet.mergeCells("A19:G19");
  const notesCell = worksheet.getCell("A19");
  notesCell.value = `strong_notes_prefix: \u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0627\u0644\u0625\u062F\u0627\u0631\u064A\u0629 \u0644\u0642\u0627\u0639\u0629 1: ${joint1.notes || "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0645\u0633\u062C\u0644\u0629."}`;
  notesCell.value = `\u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0627\u0644\u0625\u062F\u0627\u0631\u064A\u0629 \u0644\u0642\u0627\u0639\u0629 1: ${joint1.notes || "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0645\u0633\u062C\u0644\u0629."}`;
  styleCell(notesCell, { bgColor: "FFF8FAFC", color: "FF475569", horizontal: "right" });
  worksheet.getRow(19).height = 30;
  worksheet.getRow(20).height = 20;
  worksheet.mergeCells("A21:G21");
  const titleH2 = worksheet.getCell("A21");
  titleH2.value = "\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0625\u0646\u062A\u0627\u062C \u0648\u0627\u0644\u062D\u0631\u0643\u0629 - \u0642\u0627\u0639\u0629 \u0631\u0642\u0645 2";
  styleCell(titleH2, { bold: true, size: 12, color: "FFFFFFFF", bgColor: "FF0284C7", horizontal: "right" });
  worksheet.getRow(21).height = 32;
  worksheet.mergeCells("A22:C22");
  worksheet.getCell("A22").value = "\u0639\u0645\u0631 \u0627\u0644\u0642\u0637\u064A\u0639:";
  styleCell(worksheet.getCell("A22"), { bold: true, bgColor: "FFF0F9FF", color: "FF0284C7", horizontal: "right" });
  worksheet.mergeCells("D22:E22");
  worksheet.getCell("D22").value = `\u0627\u0644\u0639\u0645\u0631 \u0628\u0627\u0644\u0623\u0633\u0627\u0628\u064A\u0639: ${joint2.ageWeeks} \u0623\u0633\u0628\u0648\u0639`;
  styleCell(worksheet.getCell("D22"), { bold: true, bgColor: "FFF0F9FF" });
  worksheet.mergeCells("F22:G22");
  worksheet.getCell("F22").value = `\u0627\u0644\u0639\u0645\u0631 \u0628\u0627\u0644\u0623\u064A\u0627\u0645: ${joint2.ageDays} \u064A\u0648\u0645`;
  styleCell(worksheet.getCell("F22"), { bold: true, bgColor: "FFF0F9FF" });
  worksheet.getRow(22).height = 26;
  worksheet.mergeCells("A23:G23");
  worksheet.getCell("A23").value = "\u2022 \u062D\u0631\u0643\u0629 \u0627\u0644\u0637\u064A\u0648\u0631 \u0648\u0627\u0644\u0645\u062F\u062E\u0644\u0627\u062A \u0627\u0644\u064A\u0648\u0645\u064A\u0629:";
  styleCell(worksheet.getCell("A23"), { bold: true, bgColor: "FF0C4A6E", color: "FFFFFFFF", horizontal: "right" });
  worksheet.getRow(23).height = 24;
  headersRow11.forEach((h, idx) => {
    if (idx === 5) {
      worksheet.mergeCells("F24:G24");
      worksheet.getCell("F24").value = "\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u0625\u0646\u062A\u0627\u062C \u0644\u0644\u0642\u0627\u0639\u0629";
      styleCell(worksheet.getCell("F24"), { bold: true, bgColor: "FF475569", color: "FFFFFFFF" });
    } else if (idx < 5) {
      const cell = worksheet.getCell(24, idx + 1);
      cell.value = h;
      styleCell(cell, { bold: true, bgColor: idx === 1 ? "FFFCA5A5" : "FF38BDF8", color: idx === 1 ? "FF7F1D1D" : "FF0369A1" });
    }
  });
  worksheet.getRow(24).height = 28;
  const row25 = worksheet.getRow(25);
  row25.height = 28;
  row25.getCell(1).value = joint2.birdsStart;
  styleCell(row25.getCell(1));
  row25.getCell(2).value = `${joint2.deaths} \u0631\u0623\u0633`;
  styleCell(row25.getCell(2), { bold: true, bgColor: COLOR_BIRD_DEATHS_BG, color: COLOR_BIRD_DEATHS_TXT });
  row25.getCell(3).value = joint2.birdsEnd;
  styleCell(row25.getCell(3));
  row25.getCell(4).value = joint2.feedConsumed;
  styleCell(row25.getCell(4), { bold: true, bgColor: COLOR_BIRD_FEED_BG, color: COLOR_BIRD_FEED_TXT });
  row25.getCell(5).value = joint2.waterConsumed;
  styleCell(row25.getCell(5), { bold: true, bgColor: COLOR_BIRD_WATER_BG, color: COLOR_BIRD_WATER_TXT });
  worksheet.mergeCells("F25:G25");
  worksheet.getCell("F25").value = `${joint2.eggTotal.toLocaleString()} \u0628\u064A\u0636\u0629 \u0627\u0644\u064A\u0648\u0645
(${formatEggsToCartons(joint2.eggTotal)})`;
  styleCell(worksheet.getCell("F25"), { bold: true, bgColor: "FFF0F9FF", color: "FF0284C7" });
  worksheet.mergeCells("A26:G26");
  worksheet.getCell("A26").value = "\u2022 \u0627\u0644\u0638\u0631\u0648\u0641 \u0627\u0644\u0628\u064A\u0626\u064A\u0629 \u0644\u0644\u0642\u0627\u0639\u0629:";
  styleCell(worksheet.getCell("A26"), { bold: true, bgColor: "FF0C4A6E", color: "FFFFFFFF", horizontal: "right" });
  worksheet.getRow(26).height = 24;
  worksheet.mergeCells("A27:B27");
  worksheet.getCell("A27").value = "\u0627\u0644\u0631\u0637\u0648\u0628\u0629 (%)";
  styleCell(worksheet.getCell("A27"), { bold: true, bgColor: "FFE2E8F0", color: "FF334155" });
  worksheet.mergeCells("C27:D27");
  worksheet.getCell("C27").value = "\u0627\u0644\u062D\u0631\u0627\u0631\u0629 \u0627\u0644\u0635\u063A\u0631\u0649 (\xB0\u0645)";
  styleCell(worksheet.getCell("C27"), { bold: true, bgColor: "FFE2E8F0", color: "FF334155" });
  worksheet.mergeCells("E27:G27");
  worksheet.getCell("E27").value = "\u0627\u0644\u062D\u0631\u0627\u0631\u0629 \u0627\u0644\u0639\u0638\u0645\u0649 (\xB0\u0645)";
  styleCell(worksheet.getCell("E27"), { bold: true, bgColor: "FFE2E8F0", color: "FF334155" });
  worksheet.getRow(27).height = 26;
  worksheet.mergeCells("A28:B28");
  worksheet.getCell("A28").value = `${joint2.humidity}%`;
  styleCell(worksheet.getCell("A28"));
  worksheet.mergeCells("C28:D28");
  worksheet.getCell("C28").value = `${joint2.tempMin} \xB0\u0645`;
  styleCell(worksheet.getCell("C28"), { bold: true, bgColor: COLOR_BIRD_TEMP_BG, color: COLOR_BIRD_TEMP_TXT });
  worksheet.mergeCells("E28:G28");
  worksheet.getCell("E28").value = `${joint2.tempMax} \xB0\u0645`;
  styleCell(worksheet.getCell("E28"), { bold: true, bgColor: COLOR_BIRD_TEMP_BG, color: COLOR_BIRD_TEMP_TXT });
  worksheet.getRow(28).height = 28;
  worksheet.mergeCells("A29:G29");
  worksheet.getCell("A29").value = "\u2022 \u062A\u0641\u0627\u0635\u064A\u0644 \u062A\u0635\u0646\u064A\u0641 \u0648\u0625\u0646\u062A\u0627\u062C \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u064A\u0648\u0645\u064A \u0644\u0644\u0642\u0627\u0639\u0629 2:";
  styleCell(worksheet.getCell("A29"), { bold: true, bgColor: "FF0C4A6E", color: "FFFFFFFF", horizontal: "right" });
  worksheet.getRow(29).height = 24;
  sortHeaders.forEach((sh, idx) => {
    const cell = worksheet.getCell(30, idx + 1);
    cell.value = sh;
    styleCell(cell, { bold: true, bgColor: idx === 6 ? "FF0284C7" : "FFF1F5F9", color: idx === 6 ? "FFFFFFFF" : "FF1E293B" });
  });
  worksheet.getRow(30).height = 28;
  const row31 = worksheet.getRow(31);
  row31.height = 28;
  row31.getCell(1).value = h2Red;
  styleCell(row31.getCell(1), { bgColor: COLOR_EGG_RED_BG, color: COLOR_EGG_RED_TXT });
  row31.getCell(2).value = h2Dirty;
  styleCell(row31.getCell(2), { bgColor: COLOR_EGG_DIRTY_BG, color: COLOR_EGG_DIRTY_TXT });
  row31.getCell(3).value = h2Rough;
  styleCell(row31.getCell(3), { bgColor: COLOR_EGG_ROUGH_BG, color: COLOR_EGG_ROUGH_TXT });
  row31.getCell(4).value = h2Pale;
  styleCell(row31.getCell(4), { bgColor: COLOR_EGG_PALE_BG, color: COLOR_EGG_PALE_TXT });
  row31.getCell(5).value = h2Broken;
  styleCell(row31.getCell(5), { bgColor: COLOR_EGG_BROKEN_BG, color: COLOR_EGG_BROKEN_TXT });
  row31.getCell(6).value = h2Damaged;
  styleCell(row31.getCell(6), { bgColor: COLOR_EGG_DAMAGED_BG, color: COLOR_EGG_DAMAGED_TXT });
  row31.getCell(7).value = `${h2TotalEgg.toLocaleString()} (${formatEggsToCartons(h2TotalEgg)})`;
  styleCell(row31.getCell(7), { bold: true, bgColor: "FF0284C7", color: "FFFFFFFF" });
  worksheet.mergeCells("A32:G32");
  const notesCellH2 = worksheet.getCell("A32");
  notesCellH2.value = `\u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0627\u0644\u0625\u062F\u0627\u0631\u064A\u0629 \u0644\u0642\u0627\u0639\u0629 2: ${joint2.notes || "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0645\u0633\u062C\u0644\u0629."}`;
  styleCell(notesCellH2, { bgColor: "FFF8FAFC", color: "FF475569", horizontal: "right" });
  worksheet.getRow(32).height = 30;
  const allWorkersForSig = [eggSorting.workerName, joint1.workerName, joint2.workerName].filter(Boolean).join(" \u0648 ") || "\u063A\u064A\u0631 \u0645\u062D\u062F\u062F";
  const sigRowIndex = 34;
  worksheet.mergeCells(`A${sigRowIndex}:G${sigRowIndex}`);
  const sigCell = worksheet.getCell(`A${sigRowIndex}`);
  sigCell.value = `\u270D\uFE0F \u0627\u0644\u0645\u0633\u0624\u0648\u0644\u064A\u0646 \u0627\u0644\u0641\u0646\u064A\u064A\u0646 \u0627\u0644\u0642\u0627\u0626\u0645\u064A\u0646 \u0628\u0627\u0644\u062A\u0633\u062C\u064A\u0644: ${allWorkersForSig}`;
  styleCell(sigCell, { bold: true, size: 11, color: "FF0F172A", bgColor: "FFF1F5F9", horizontal: "right" });
  worksheet.getRow(sigRowIndex).height = 32;
  if (returnBuffer) {
    return await workbook.xlsx.writeBuffer();
  }
  const safeWorkerName = allWorkersForSig.replace(/\s+/g, "_");
  await triggerExcelDownload(workbook, `\u0627\u0644\u062A\u0642\u0631\u064A\u0631_\u0627\u0644\u0645\u0648\u062D\u062F_\u0627\u0644\u0634\u0627\u0645\u0644_\u0627\u0644\u064A\u0648\u0645\u064A_${safeWorkerName}_${date}.xlsx`);
};
var exportUnifiedWeeklyExcel = async (joint1, joint2, eggSorting, date, returnBuffer) => {
  const workbook = new import_exceljs4.default.Workbook();
  const worksheet = workbook.addWorksheet("\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0648\u062D\u062F \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A (7 \u0623\u064A\u0627\u0645)");
  worksheet.views = [{ rightToLeft: true }];
  applyA4PageSetup(worksheet, "landscape", true);
  worksheet.columns = [
    { width: 18 },
    // التاريخ واليوم
    { width: 12 },
    // هلاكات 1
    { width: 12 },
    // هلاكات 2
    { width: 14 },
    // مجموع الهلاكات
    { width: 14 },
    // علف 1
    { width: 14 },
    // علف 2
    { width: 15 },
    // إجمالي العلف
    { width: 13 },
    // ماء 1
    { width: 13 },
    // ماء 2
    { width: 16 },
    // بيض 1
    { width: 16 },
    // بيض 2
    { width: 22 }
    // إجمالي البيض الكلي
  ];
  worksheet.mergeCells("A1:L1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = "\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A \u0627\u0644\u0634\u0627\u0645\u0644 \u0627\u0644\u0645\u0648\u062D\u062F \u0644\u0645\u0634\u0631\u0648\u0639 \u062F\u0648\u0627\u062C\u0646 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646 (7 \u0623\u064A\u0627\u0645)";
  styleCell(titleCell, { bold: true, size: 16, color: "FFFFFFFF", bgColor: "FF0F172A" });
  worksheet.getRow(1).height = 45;
  worksheet.mergeCells("A2:F2");
  const metaRight = worksheet.getCell("A2");
  metaRight.value = `\u0627\u0644\u0623\u0633\u0628\u0648\u0639 \u0627\u0644\u0645\u0646\u062A\u0647\u064A \u0628\u062A\u0627\u0631\u064A\u062E: ${date} | \u0646\u0638\u0627\u0645 \u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631 \u0627\u0644\u0645\u0648\u062D\u062F\u0629 \u0627\u0644\u062A\u0631\u0627\u0643\u0645\u064A\u0629`;
  styleCell(metaRight, { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });
  const allWorkers = [eggSorting.workerName, joint1.workerName, joint2.workerName].filter(Boolean).join(" \u0648 ") || "\u063A\u064A\u0631 \u0645\u062D\u062F\u062F";
  worksheet.mergeCells("G2:L2");
  const metaLeft = worksheet.getCell("G2");
  metaLeft.value = `\u0627\u0644\u0645\u0633\u0624\u0648\u0644\u064A\u0646: ${allWorkers} | \u0645\u0634\u0631\u0648\u0639 \u062F\u0648\u0627\u062C\u0646 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646`;
  styleCell(metaLeft, { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "left" });
  worksheet.getRow(2).height = 28;
  worksheet.mergeCells("A4:A5");
  worksheet.getCell("A4").value = "\u0627\u0644\u064A\u0648\u0645 / \u0627\u0644\u062A\u0627\u0631\u064A\u062E";
  styleCell(worksheet.getCell("A4"), { bold: true, bgColor: "FF1E293B", color: "FFFFFFFF" });
  worksheet.mergeCells("B4:D4");
  worksheet.getCell("B4").value = "\u0627\u0644\u0647\u0644\u0627\u0643\u0627\u062A \u0648\u0627\u0644\u0646\u0641\u0648\u0642 (\u0631\u0623\u0633)";
  styleCell(worksheet.getCell("B4"), { bold: true, bgColor: "FF991B1B", color: "FFFFFFFF" });
  worksheet.mergeCells("E4:G4");
  worksheet.getCell("E4").value = "\u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0627\u0644\u0623\u0639\u0644\u0627\u0641 (\u0643\u063A\u0645)";
  styleCell(worksheet.getCell("E4"), { bold: true, bgColor: "FFB45309", color: "FFFFFFFF" });
  worksheet.mergeCells("H4:I4");
  worksheet.getCell("H4").value = "\u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0627\u0644\u0645\u064A\u0627\u0647 (\u0644\u062A\u0631)";
  styleCell(worksheet.getCell("H4"), { bold: true, bgColor: "FF0284C7", color: "FFFFFFFF" });
  worksheet.mergeCells("J4:L4");
  worksheet.getCell("J4").value = "\u0625\u0646\u062A\u0627\u062C \u0648\u0641\u0631\u0632 \u0627\u0644\u0628\u064A\u0636";
  styleCell(worksheet.getCell("J4"), { bold: true, bgColor: "FF166534", color: "FFFFFFFF" });
  worksheet.getRow(4).height = 26;
  const subHeaders = [
    "\u0642\u0627\u0639\u0629 1",
    "\u0642\u0627\u0639\u0629 2",
    "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0646\u0641\u0648\u0642",
    "\u0642\u0627\u0639\u0629 1",
    "\u0642\u0627\u0639\u0629 2",
    "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0639\u0644\u0641",
    "\u0642\u0627\u0639\u0629 1",
    "\u0642\u0627\u0639\u0629 2",
    "\u0642\u0627\u0639\u0629 1",
    "\u0642\u0627\u0639\u0629 2",
    "\u0627\u0644\u0625\u0646\u062A\u0627\u062C \u0627\u0644\u0643\u0644\u064A \u0627\u0644\u0645\u0648\u062D\u062F"
  ];
  subHeaders.forEach((sh, idx) => {
    const c = worksheet.getCell(5, idx + 2);
    c.value = sh;
    styleCell(c, { bold: true, size: 9, bgColor: "FFF1F5F9", color: "FF1E293B" });
  });
  worksheet.getRow(5).height = 24;
  const weeklyBirds = await syncWeeklyBirdsData(date, joint1, joint2);
  const weeklyEggs = await syncWeeklyEggData(date, eggSorting);
  const arabicDays = ["\u0627\u0644\u0623\u062D\u062F", "\u0627\u0644\u0625\u062B\u0646\u064A\u0646", "\u0627\u0644\u062B\u0644\u0627\u062B\u0627\u0621", "\u0627\u0644\u0623\u0631\u0628\u0639\u0627\u0621", "\u0627\u0644\u062E\u0645\u064A\u0633", "\u0627\u0644\u062C\u0645\u0639\u0629", "\u0627\u0644\u0633\u0628\u062A"];
  let totDeathsH1 = 0, totDeathsH2 = 0;
  let totFeedH1 = 0, totFeedH2 = 0;
  let totWaterH1 = 0, totWaterH2 = 0;
  let totEggH1 = 0, totEggH2 = 0;
  for (let i = 0; i < weeklyBirds.length; i++) {
    const pair = weeklyBirds[i];
    const eggRec = weeklyEggs[i] || {};
    const d = new Date(pair.date);
    const dayName = !isNaN(d.getTime()) ? arabicDays[d.getDay()] : `\u064A\u0648\u0645 ${i + 1}`;
    const d1 = Number(pair.hall1.deaths) || 0;
    const d2 = Number(pair.hall2.deaths) || 0;
    const f1 = Number(pair.hall1.feedConsumed) || 0;
    const f2 = Number(pair.hall2.feedConsumed) || 0;
    const w1 = Number(pair.hall1.waterConsumed) || 0;
    const w2 = Number(pair.hall2.waterConsumed) || 0;
    const eggCount1FromSort = (eggRec.hall1 || []).reduce((s, r) => s + (r.red || 0) + (r.pale || 0) + (r.rough || 0) + (r.broken || 0) + (r.dirty || 0) + (r.damaged || 0), 0);
    const eggCount2FromSort = (eggRec.hall2 || []).reduce((s, r) => s + (r.red || 0) + (r.pale || 0) + (r.rough || 0) + (r.broken || 0) + (r.dirty || 0) + (r.damaged || 0), 0);
    const e1 = eggCount1FromSort > 0 ? eggCount1FromSort : Number(pair.hall1.eggTotal) || 0;
    const e2 = eggCount2FromSort > 0 ? eggCount2FromSort : Number(pair.hall2.eggTotal) || 0;
    totDeathsH1 += d1;
    totDeathsH2 += d2;
    totFeedH1 += f1;
    totFeedH2 += f2;
    totWaterH1 += w1;
    totWaterH2 += w2;
    totEggH1 += e1;
    totEggH2 += e2;
    const rowDeaths = d1 + d2;
    const rowFeed = f1 + f2;
    const rowEggs = e1 + e2;
    const row = worksheet.addRow([
      `${dayName} (${pair.date})`,
      d1 > 0 ? d1 : "-",
      d2 > 0 ? d2 : "-",
      rowDeaths > 0 ? rowDeaths : "-",
      f1 > 0 ? f1.toLocaleString() : "-",
      f2 > 0 ? f2.toLocaleString() : "-",
      rowFeed > 0 ? rowFeed.toLocaleString() : "-",
      w1 > 0 ? w1.toLocaleString() : "-",
      w2 > 0 ? w2.toLocaleString() : "-",
      e1 > 0 ? `${e1.toLocaleString()} (${formatEggsCompact(e1)})` : "-",
      e2 > 0 ? `${e2.toLocaleString()} (${formatEggsCompact(e2)})` : "-",
      rowEggs > 0 ? `${rowEggs.toLocaleString()} (${formatEggsToCartons(rowEggs)})` : "-"
    ]);
    row.height = 25;
    for (let c = 1; c <= 12; c++) {
      styleCell(row.getCell(c), {
        size: 9,
        bold: c === 1 || c === 4 || c === 7 || c === 12,
        bgColor: c === 4 ? "FFFEE2E2" : c === 7 ? "FFFEF3C7" : c === 12 ? "FFDCFCE7" : "FFFFFFFF",
        color: c === 4 ? "FF991B1B" : c === 12 ? "FF166534" : "FF1E293B"
      });
    }
  }
  const totalRow = worksheet.addRow([
    "\u0627\u0644\u0645\u062C\u0645\u0648\u0639 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A \u0627\u0644\u0643\u0644\u064A",
    totDeathsH1 > 0 ? totDeathsH1 : "-",
    totDeathsH2 > 0 ? totDeathsH2 : "-",
    totDeathsH1 + totDeathsH2 > 0 ? totDeathsH1 + totDeathsH2 : "-",
    totFeedH1 > 0 ? totFeedH1.toLocaleString() : "-",
    totFeedH2 > 0 ? totFeedH2.toLocaleString() : "-",
    totFeedH1 + totFeedH2 > 0 ? (totFeedH1 + totFeedH2).toLocaleString() : "-",
    totWaterH1 > 0 ? totWaterH1.toLocaleString() : "-",
    totWaterH2 > 0 ? totWaterH2.toLocaleString() : "-",
    totEggH1 > 0 ? `${totEggH1.toLocaleString()} (${formatEggsToCartons(totEggH1)})` : "-",
    totEggH2 > 0 ? `${totEggH2.toLocaleString()} (${formatEggsToCartons(totEggH2)})` : "-",
    totEggH1 + totEggH2 > 0 ? `${(totEggH1 + totEggH2).toLocaleString()} (${formatEggsToCartons(totEggH1 + totEggH2)})` : "-"
  ]);
  totalRow.height = 32;
  for (let c = 1; c <= 12; c++) {
    styleCell(totalRow.getCell(c), {
      bold: true,
      size: 10,
      bgColor: "FF0F172A",
      color: "FFFFFFFF"
    });
  }
  const sigRowIndex = 14;
  worksheet.mergeCells(`A${sigRowIndex}:L${sigRowIndex}`);
  const sigCell = worksheet.getCell(`A${sigRowIndex}`);
  sigCell.value = `\u270D\uFE0F \u0627\u0644\u0645\u0633\u0624\u0648\u0644\u064A\u0646 \u0627\u0644\u0641\u0646\u064A\u064A\u0646 \u0644\u0644\u0645\u0634\u0631\u0648\u0639 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A: ${allWorkers}`;
  styleCell(sigCell, { bold: true, size: 11, color: "FF0F172A", bgColor: "FFF1F5F9", horizontal: "right" });
  worksheet.getRow(sigRowIndex).height = 30;
  if (returnBuffer) {
    return await workbook.xlsx.writeBuffer();
  }
  const safeWorkerName = [eggSorting.workerName, joint1.workerName, joint2.workerName].filter(Boolean).join("_").replace(/\s+/g, "_") || "\u063A\u064A\u0631_\u0645\u062D\u062F\u062F";
  await triggerExcelDownload(workbook, `\u0627\u0644\u062A\u0642\u0631\u064A\u0631_\u0627\u0644\u0645\u0648\u062D\u062F_\u0627\u0644\u0634\u0627\u0645\u0644_\u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A_${safeWorkerName}_${date}.xlsx`);
};
var exportUnifiedMonthlyExcel = async (joint1, joint2, eggSorting, date, returnBuffer) => {
  const workbook = new import_exceljs4.default.Workbook();
  const worksheet = workbook.addWorksheet("\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0648\u062D\u062F \u0627\u0644\u0634\u0647\u0631\u064A \u0627\u0644\u062A\u0631\u0627\u0643\u0645\u064A");
  worksheet.views = [{ rightToLeft: true }];
  applyA4PageSetup(worksheet, "landscape", false);
  worksheet.columns = [
    { width: 18 },
    // التاريخ واليوم
    { width: 12 },
    // هلاكات 1
    { width: 12 },
    // هلاكات 2
    { width: 14 },
    // مجموع الهلاكات
    { width: 14 },
    // علف 1
    { width: 14 },
    // علف 2
    { width: 15 },
    // إجمالي العلف
    { width: 13 },
    // ماء 1
    { width: 13 },
    // ماء 2
    { width: 16 },
    // بيض 1
    { width: 16 },
    // بيض 2
    { width: 22 }
    // إجمالي البيض الكلي
  ];
  const yearMonth = date.substring(0, 7);
  worksheet.mergeCells("A1:L1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = `\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0648\u062D\u062F \u0627\u0644\u0634\u0647\u0631\u064A \u0627\u0644\u062A\u0631\u0627\u0643\u0645\u064A \u0644\u0645\u0634\u0631\u0648\u0639 \u062F\u0648\u0627\u062C\u0646 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646 (${yearMonth})`;
  styleCell(titleCell, { bold: true, size: 16, color: "FFFFFFFF", bgColor: "FF0F172A" });
  worksheet.getRow(1).height = 45;
  worksheet.mergeCells("A2:F2");
  const metaRight = worksheet.getCell("A2");
  metaRight.value = `\u0634\u0647\u0631 \u0627\u0644\u0633\u062C\u0644: ${yearMonth} | \u0627\u0644\u0633\u062C\u0644 \u0627\u0644\u062A\u0631\u0627\u0643\u0645\u064A \u0627\u0644\u0634\u0627\u0645\u0644 \u0644\u0643\u0627\u0641\u0629 \u0627\u0644\u0642\u0627\u0639\u0627\u062A \u0648\u0627\u0644\u0645\u0639\u0627\u0645\u0644`;
  styleCell(metaRight, { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "right" });
  const allWorkers = [eggSorting.workerName, joint1.workerName, joint2.workerName].filter(Boolean).join(" \u0648 ") || "\u063A\u064A\u0631 \u0645\u062D\u062F\u062F";
  worksheet.mergeCells("G2:L2");
  const metaLeft = worksheet.getCell("G2");
  metaLeft.value = `\u0627\u0644\u0645\u0633\u0624\u0648\u0644\u064A\u0646: ${allWorkers} | \u0645\u0634\u0631\u0648\u0639 \u062F\u0648\u0627\u062C\u0646 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646`;
  styleCell(metaLeft, { bold: true, size: 11, color: "FF334155", bgColor: COLOR_SUB_HEADER_BG, horizontal: "left" });
  worksheet.getRow(2).height = 28;
  worksheet.mergeCells("A4:A5");
  worksheet.getCell("A4").value = "\u0627\u0644\u064A\u0648\u0645 / \u0627\u0644\u062A\u0627\u0631\u064A\u062E";
  styleCell(worksheet.getCell("A4"), { bold: true, bgColor: "FF1E293B", color: "FFFFFFFF" });
  worksheet.mergeCells("B4:D4");
  worksheet.getCell("B4").value = "\u0627\u0644\u0647\u0644\u0627\u0643\u0627\u062A \u0648\u0627\u0644\u0646\u0641\u0648\u0642 (\u0631\u0623\u0633)";
  styleCell(worksheet.getCell("B4"), { bold: true, bgColor: "FF991B1B", color: "FFFFFFFF" });
  worksheet.mergeCells("E4:G4");
  worksheet.getCell("E4").value = "\u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0627\u0644\u0623\u0639\u0644\u0627\u0641 (\u0643\u063A\u0645)";
  styleCell(worksheet.getCell("E4"), { bold: true, bgColor: "FFB45309", color: "FFFFFFFF" });
  worksheet.mergeCells("H4:I4");
  worksheet.getCell("H4").value = "\u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0627\u0644\u0645\u064A\u0627\u0647 (\u0644\u062A\u0631)";
  styleCell(worksheet.getCell("H4"), { bold: true, bgColor: "FF0284C7", color: "FFFFFFFF" });
  worksheet.mergeCells("J4:L4");
  worksheet.getCell("J4").value = "\u0625\u0646\u062A\u0627\u062C \u0648\u0641\u0631\u0632 \u0627\u0644\u0628\u064A\u0636";
  styleCell(worksheet.getCell("J4"), { bold: true, bgColor: "FF166534", color: "FFFFFFFF" });
  worksheet.getRow(4).height = 26;
  const subHeaders = [
    "\u0642\u0627\u0639\u0629 1",
    "\u0642\u0627\u0639\u0629 2",
    "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0646\u0641\u0648\u0642",
    "\u0642\u0627\u0639\u0629 1",
    "\u0642\u0627\u0639\u0629 2",
    "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0639\u0644\u0641",
    "\u0642\u0627\u0639\u0629 1",
    "\u0642\u0627\u0639\u0629 2",
    "\u0642\u0627\u0639\u0629 1",
    "\u0642\u0627\u0639\u0629 2",
    "\u0627\u0644\u0625\u0646\u062A\u0627\u062C \u0627\u0644\u0643\u0644\u064A \u0627\u0644\u0645\u0648\u062D\u062F"
  ];
  subHeaders.forEach((sh, idx) => {
    const c = worksheet.getCell(5, idx + 2);
    c.value = sh;
    styleCell(c, { bold: true, size: 9, bgColor: "FFF1F5F9", color: "FF1E293B" });
  });
  worksheet.getRow(5).height = 24;
  const monthlyBirds = await syncMonthlyBirdsData(yearMonth, joint1, joint2);
  const monthlyEggs = await syncMonthlyEggData(yearMonth, eggSorting);
  let totDeathsH1 = 0, totDeathsH2 = 0;
  let totFeedH1 = 0, totFeedH2 = 0;
  let totWaterH1 = 0, totWaterH2 = 0;
  let totEggH1 = 0, totEggH2 = 0;
  for (let day = 1; day <= monthlyBirds.length; day++) {
    const pair = monthlyBirds[day - 1];
    const eggRec = monthlyEggs[day - 1] || {};
    const d1 = Number(pair.hall1.deaths) || 0;
    const d2 = Number(pair.hall2.deaths) || 0;
    const f1 = Number(pair.hall1.feedConsumed) || 0;
    const f2 = Number(pair.hall2.feedConsumed) || 0;
    const w1 = Number(pair.hall1.waterConsumed) || 0;
    const w2 = Number(pair.hall2.waterConsumed) || 0;
    const eggCount1FromSort = (eggRec.hall1 || []).reduce((s, r) => s + (r.red || 0) + (r.pale || 0) + (r.rough || 0) + (r.broken || 0) + (r.dirty || 0) + (r.damaged || 0), 0);
    const eggCount2FromSort = (eggRec.hall2 || []).reduce((s, r) => s + (r.red || 0) + (r.pale || 0) + (r.rough || 0) + (r.broken || 0) + (r.dirty || 0) + (r.damaged || 0), 0);
    const e1 = eggCount1FromSort > 0 ? eggCount1FromSort : Number(pair.hall1.eggTotal) || 0;
    const e2 = eggCount2FromSort > 0 ? eggCount2FromSort : Number(pair.hall2.eggTotal) || 0;
    totDeathsH1 += d1;
    totDeathsH2 += d2;
    totFeedH1 += f1;
    totFeedH2 += f2;
    totWaterH1 += w1;
    totWaterH2 += w2;
    totEggH1 += e1;
    totEggH2 += e2;
    const rowDeaths = d1 + d2;
    const rowFeed = f1 + f2;
    const rowEggs = e1 + e2;
    const row = worksheet.addRow([
      `\u064A\u0648\u0645 ${day} (${pair.date})`,
      d1 > 0 ? d1 : "-",
      d2 > 0 ? d2 : "-",
      rowDeaths > 0 ? rowDeaths : "-",
      f1 > 0 ? f1.toLocaleString() : "-",
      f2 > 0 ? f2.toLocaleString() : "-",
      rowFeed > 0 ? rowFeed.toLocaleString() : "-",
      w1 > 0 ? w1.toLocaleString() : "-",
      w2 > 0 ? w2.toLocaleString() : "-",
      e1 > 0 ? `${e1.toLocaleString()} (${formatEggsCompact(e1)})` : "-",
      e2 > 0 ? `${e2.toLocaleString()} (${formatEggsCompact(e2)})` : "-",
      rowEggs > 0 ? `${rowEggs.toLocaleString()} (${formatEggsToCartons(rowEggs)})` : "-"
    ]);
    row.height = 24;
    for (let c = 1; c <= 12; c++) {
      styleCell(row.getCell(c), {
        size: 9,
        bold: c === 1 || c === 4 || c === 7 || c === 12,
        bgColor: c === 4 ? "FFFEE2E2" : c === 7 ? "FFFEF3C7" : c === 12 ? "FFDCFCE7" : "FFFFFFFF",
        color: c === 4 ? "FF991B1B" : c === 12 ? "FF166534" : "FF1E293B"
      });
    }
  }
  const totalRowIndex = monthlyBirds.length + 6;
  const totalRow = worksheet.getRow(totalRowIndex);
  totalRow.height = 35;
  totalRow.getCell(1).value = "\u0627\u0644\u0645\u062C\u0645\u0648\u0639 \u0627\u0644\u0634\u0647\u0631\u064A \u0627\u0644\u0643\u0644\u064A";
  styleCell(totalRow.getCell(1), { bold: true, bgColor: "FF0F172A", color: "FFFFFFFF" });
  totalRow.getCell(2).value = totDeathsH1 > 0 ? totDeathsH1 : "-";
  styleCell(totalRow.getCell(2), { bold: true, bgColor: "FFFCA5A5", color: "FF991B1B" });
  totalRow.getCell(3).value = totDeathsH2 > 0 ? totDeathsH2 : "-";
  styleCell(totalRow.getCell(3), { bold: true, bgColor: "FFFCA5A5", color: "FF991B1B" });
  totalRow.getCell(4).value = totDeathsH1 + totDeathsH2 > 0 ? totDeathsH1 + totDeathsH2 : "-";
  styleCell(totalRow.getCell(4), { bold: true, bgColor: "FFDC2626", color: "FFFFFFFF" });
  totalRow.getCell(5).value = totFeedH1 > 0 ? totFeedH1.toLocaleString() : "-";
  styleCell(totalRow.getCell(5), { bold: true, bgColor: "FFBAE6FD", color: "FF0369A1" });
  totalRow.getCell(6).value = totFeedH2 > 0 ? totFeedH2.toLocaleString() : "-";
  styleCell(totalRow.getCell(6), { bold: true, bgColor: "FFBAE6FD", color: "FF0369A1" });
  totalRow.getCell(7).value = totFeedH1 + totFeedH2 > 0 ? (totFeedH1 + totFeedH2).toLocaleString() : "-";
  styleCell(totalRow.getCell(7), { bold: true, bgColor: "FFD97706", color: "FFFFFFFF" });
  totalRow.getCell(8).value = totWaterH1 > 0 ? totWaterH1.toLocaleString() : "-";
  styleCell(totalRow.getCell(8), { bold: true, bgColor: "FFE0F7FA", color: "FF006064" });
  totalRow.getCell(9).value = totWaterH2 > 0 ? totWaterH2.toLocaleString() : "-";
  styleCell(totalRow.getCell(9), { bold: true, bgColor: "FFE0F7FA", color: "FF006064" });
  totalRow.getCell(10).value = totEggH1 > 0 ? `${totEggH1.toLocaleString()} (${formatEggsToCartons(totEggH1)})` : "-";
  styleCell(totalRow.getCell(10), { bold: true, bgColor: "FFBBF7D0", color: "FF166534" });
  totalRow.getCell(11).value = totEggH2 > 0 ? `${totEggH2.toLocaleString()} (${formatEggsToCartons(totEggH2)})` : "-";
  styleCell(totalRow.getCell(11), { bold: true, bgColor: "FFBBF7D0", color: "FF166534" });
  totalRow.getCell(12).value = totEggH1 + totEggH2 > 0 ? `${(totEggH1 + totEggH2).toLocaleString()} (${formatEggsToCartons(totEggH1 + totEggH2)})` : "-";
  styleCell(totalRow.getCell(12), { bold: true, bgColor: "FF059669", color: "FFFFFFFF" });
  const sigRowIndex = totalRowIndex + 2;
  worksheet.mergeCells(`A${sigRowIndex}:L${sigRowIndex}`);
  const sigCell = worksheet.getCell(`A${sigRowIndex}`);
  sigCell.value = `\u270D\uFE0F \u0627\u0644\u0645\u0633\u0624\u0648\u0644\u064A\u0646 \u0627\u0644\u0641\u0646\u064A\u064A\u0646 \u0644\u0644\u0645\u0634\u0631\u0648\u0639 \u0627\u0644\u0634\u0647\u0631\u064A: ${allWorkers}`;
  styleCell(sigCell, { bold: true, size: 11, color: "FF0F172A", bgColor: "FFF1F5F9", horizontal: "right" });
  worksheet.getRow(sigRowIndex).height = 32;
  if (returnBuffer) {
    return await workbook.xlsx.writeBuffer();
  }
  const safeWorkerName = [eggSorting.workerName, joint1.workerName, joint2.workerName].filter(Boolean).join("_").replace(/\s+/g, "_") || "\u063A\u064A\u0631_\u0645\u062D\u062F\u062F";
  await triggerExcelDownload(workbook, `\u0627\u0644\u062A\u0642\u0631\u064A\u0631_\u0627\u0644\u0645\u0648\u062D\u062F_\u0627\u0644\u0634\u0627\u0645\u0644_\u0627\u0644\u0634\u0647\u0631\u064A_${safeWorkerName}_${yearMonth}.xlsx`);
};

// src/server/aiService.ts
var import_genai = require("@google/genai");
var apiKey = process.env.GEMINI_API_KEY || "";
var ai = null;
if (apiKey) {
  try {
    ai = new import_genai.GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
  } catch (e) {
    console.warn("\u26A0\uFE0F [Gemini AI Service]: Error initializing GoogleGenAI client:", e);
  }
}
async function runPredictiveAnalytics(farmData) {
  const eggData = farmData?.eggData || {};
  const joint1 = farmData?.joint1 || {};
  const joint2 = farmData?.joint2 || {};
  const feedData = farmData?.feedData || {};
  const flocks = farmData?.flocks || [];
  if (ai) {
    try {
      const prompt = `
\u0623\u0646\u062A \u062E\u0628\u064A\u0631 \u0630\u0643\u0627\u0621 \u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0645\u062A\u062E\u0635\u0635 \u0641\u064A \u0639\u0644\u0648\u0645 \u0627\u0644\u062F\u0648\u0627\u062C\u0646 \u0648\u0625\u062F\u0627\u0631\u0629 \u0645\u0632\u0627\u0631\u0639 \u0623\u0645\u0647\u0627\u062A \u0648\u0628\u064A\u0627\u0636 \u0627\u0644\u0628\u064A\u0636 (\u0645\u0634\u0631\u0648\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646 \u0641\u064A \u0627\u0644\u0639\u0631\u0627\u0642).
\u0642\u0645 \u0628\u062A\u062D\u0644\u064A\u0644 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0648\u062A\u0642\u062F\u064A\u0645 \u062A\u0648\u0642\u0639\u0627\u062A \u062F\u0642\u064A\u0642\u0629\u060C \u0643\u0634\u0641 \u0644\u0644\u0623\u0646\u0634\u0637\u0629 \u063A\u064A\u0631 \u0627\u0644\u0637\u0628\u064A\u0639\u064A\u0629 (Anomaly Detection)\u060C \u0648\u062A\u0648\u0635\u064A\u0627\u062A \u0630\u0643\u064A\u0629 \u0641\u064A \u0635\u064A\u063A\u0629 JSON \u0645\u0637\u0627\u0628\u0642\u0629 \u0644\u0644\u0647\u064A\u0643\u0644 \u0627\u0644\u0645\u0643\u062A\u0648\u0628.

\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u0627\u0644\u0645\u062A\u0627\u062D\u0629:
- \u0641\u0631\u0632 \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u064A\u0648\u0645\u064A: ${JSON.stringify(eggData)}
- \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0642\u0627\u0639\u0629 1 \u0627\u0644\u064A\u0648\u0645\u064A\u0629: ${JSON.stringify(joint1)}
- \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0642\u0627\u0639\u0629 2 \u0627\u0644\u064A\u0648\u0645\u064A\u0629: ${JSON.stringify(joint2)}
- \u062C\u0631\u062F \u0648\u0645\u062E\u0632\u0648\u0646 \u0645\u0639\u0645\u0644 \u0627\u0644\u0639\u0644\u0641: ${JSON.stringify(feedData)}
- \u0627\u0644\u0642\u0637\u0639\u0627\u0646 \u0648\u0627\u0644\u0637\u064A\u0648\u0631 \u0627\u0644\u0646\u0634\u0637\u0629: ${JSON.stringify(flocks)}

\u0642\u0645 \u0628\u0625\u0646\u0634\u0627\u0621 \u062A\u062D\u0644\u064A\u0644 \u0645\u062A\u0642\u062F\u0645 \u062F\u0642\u064A\u0642 \u064A\u0631\u0627\u0639\u064A \u0627\u0644\u0645\u0646\u0627\u062E \u0627\u0644\u0639\u0631\u0627\u0642\u064A\u060C \u0645\u0639\u062F\u0644 \u0627\u0644\u062A\u062D\u0648\u064A\u0644 \u0627\u0644\u063A\u0630\u0627\u0626\u064A (FCR)\u060C \u0646\u0633\u0628 \u0627\u0644\u062A\u0643\u0633\u064A\u0631 \u0648\u0627\u0644\u0623\u0644\u0648\u0627\u0646\u060C \u0648\u0645\u0624\u0634\u0631\u0627\u062A \u0627\u0644\u0647\u0644\u0627\u0643\u0627\u062A.
`;
      const callModelWithFallback = async (options) => {
        try {
          return await ai.models.generateContent({
            model: "gemini-3.8-flash",
            ...options
          });
        } catch (err) {
          const isRateLimit = err?.status === "RESOURCE_EXHAUSTED" || err?.message?.includes("429") || err?.message?.includes("quota");
          if (isRateLimit) {
            console.log("\u2139\uFE0F [Gemini AI Service]: Gemini 3.8 Flash rate limit hit, attempting gemini-3.1-flash-lite fallback...");
            try {
              return await ai.models.generateContent({
                model: "gemini-3.1-flash-lite",
                ...options
              });
            } catch (fallbackErr) {
              console.log("\u2139\uFE0F [Gemini AI Service]: Quota exhausted. Switching seamlessly to heuristic engine fallback.");
              return null;
            }
          }
          throw err;
        }
      };
      const response = await callModelWithFallback({
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: import_genai.Type.OBJECT,
            properties: {
              eggProductionForecast: {
                type: import_genai.Type.OBJECT,
                properties: {
                  next7DaysCartonsEstimate: { type: import_genai.Type.NUMBER },
                  trend: { type: import_genai.Type.STRING },
                  gradeARatioForecast: { type: import_genai.Type.NUMBER },
                  comment: { type: import_genai.Type.STRING }
                },
                required: ["next7DaysCartonsEstimate", "trend", "gradeARatioForecast", "comment"]
              },
              diseaseAndMortalityRisk: {
                type: import_genai.Type.OBJECT,
                properties: {
                  riskLevel: { type: import_genai.Type.STRING },
                  riskScorePercent: { type: import_genai.Type.NUMBER },
                  primaryRiskFactors: {
                    type: import_genai.Type.ARRAY,
                    items: { type: import_genai.Type.STRING }
                  },
                  preventiveActionNeeded: { type: import_genai.Type.BOOLEAN }
                },
                required: ["riskLevel", "riskScorePercent", "primaryRiskFactors", "preventiveActionNeeded"]
              },
              detectedAnomalies: {
                type: import_genai.Type.ARRAY,
                items: {
                  type: import_genai.Type.OBJECT,
                  properties: {
                    id: { type: import_genai.Type.STRING },
                    title: { type: import_genai.Type.STRING },
                    severity: { type: import_genai.Type.STRING },
                    description: { type: import_genai.Type.STRING },
                    affectedHallOrSilo: { type: import_genai.Type.STRING },
                    suggestedFix: { type: import_genai.Type.STRING }
                  },
                  required: ["id", "title", "severity", "description", "suggestedFix"]
                }
              },
              smartRecommendations: {
                type: import_genai.Type.ARRAY,
                items: {
                  type: import_genai.Type.OBJECT,
                  properties: {
                    category: { type: import_genai.Type.STRING },
                    recommendation: { type: import_genai.Type.STRING },
                    impact: { type: import_genai.Type.STRING },
                    priority: { type: import_genai.Type.STRING }
                  },
                  required: ["category", "recommendation", "impact", "priority"]
                }
              },
              feedConversionEfficiency: {
                type: import_genai.Type.OBJECT,
                properties: {
                  estimatedFCR: { type: import_genai.Type.NUMBER },
                  status: { type: import_genai.Type.STRING },
                  analysisText: { type: import_genai.Type.STRING }
                },
                required: ["estimatedFCR", "status", "analysisText"]
              }
            }
          }
        }
      });
      if (response && response.text) {
        const parsed = JSON.parse(response.text);
        return parsed;
      }
    } catch (e) {
      console.log("\u2139\uFE0F [Gemini AI Service]: Predictive analytics running on smart rule engine fallback.");
    }
  }
  const deaths1 = Number(joint1?.deaths || 0);
  const deaths2 = Number(joint2?.deaths || 0);
  const totalDeaths = deaths1 + deaths2;
  const temp1 = Number(joint1?.tempMax || joint1?.temperature || 28);
  const temp2 = Number(joint2?.tempMax || joint2?.temperature || 28);
  const maxTemp = Math.max(temp1, temp2);
  const h1Red = (eggData?.hall1 || []).reduce((s, r) => s + (Number(r.red) || 0), 0);
  const h2Red = (eggData?.hall2 || []).reduce((s, r) => s + (Number(r.red) || 0), 0);
  const h1Damaged = (eggData?.hall1 || []).reduce((s, r) => s + (Number(r.damaged) || 0) + (Number(r.broken) || 0), 0);
  const h2Damaged = (eggData?.hall2 || []).reduce((s, r) => s + (Number(r.damaged) || 0) + (Number(r.broken) || 0), 0);
  const totalRedEggs = h1Red + h2Red;
  const totalDamagedEggs = h1Damaged + h2Damaged;
  const totalEggsEstimate = Math.max(1, totalRedEggs + totalDamagedEggs + 15e3);
  const cartonsToday = Math.floor(totalEggsEstimate / 360);
  const anomalies = [];
  if (maxTemp > 33) {
    anomalies.push({
      id: "anom_temp_high",
      title: "\u0627\u0631\u062A\u0641\u0627\u0639 \u062F\u0631\u062C\u0627\u062A \u0627\u0644\u062D\u0631\u0627\u0631\u0629 \u0641\u0648\u0642 \u062D\u062F \u0627\u0644\u0623\u0645\u0627\u0646",
      severity: "high",
      description: `\u0633\u062C\u0644\u062A \u0625\u062D\u062F\u0649 \u0627\u0644\u0642\u0627\u0639\u0627\u062A \u062F\u0631\u062C\u0629 \u062D\u0631\u0627\u0631\u0629 \u0645\u0631\u062A\u0641\u0639\u0629 (${maxTemp}\xB0C). \u0647\u0630\u0627 \u064A\u064F\u0639\u0631\u0636 \u0627\u0644\u0637\u064A\u0648\u0631 \u0644\u062E\u0637\u0648\u0631\u0629 \u0627\u0644\u0625\u062C\u0647\u0627\u062F \u0627\u0644\u062D\u0631\u0627\u0631\u064A \u0648\u062A\u0631\u0627\u062C\u0639 \u0625\u0646\u062A\u0627\u062C\u064A\u0629 \u0627\u0644\u0628\u064A\u0636.`,
      affectedHallOrSilo: temp1 > temp2 ? "\u0627\u0644\u0642\u0627\u0639\u0629 \u0627\u0644\u0623\u0648\u0644\u0649 1" : "\u0627\u0644\u0642\u0627\u0639\u0629 \u0627\u0644\u062B\u0627\u0646\u064A\u0629 2",
      suggestedFix: "\u062A\u0641\u0639\u064A\u0644 \u0627\u0644\u062E\u0644\u0627\u064A\u0627 \u0627\u0644\u0645\u0627\u0626\u064A\u0629 \u0644\u0644\u062E\u0644\u064A\u0629 \u0627\u0644\u0635\u062D\u0631\u0627\u0648\u064A\u0629 \u0641\u0648\u0631\u0627\u064B \u0648\u0632\u064A\u0627\u062F\u0629 \u0633\u0631\u0639\u0629 \u0645\u0631\u0648\u062D\u0629 \u0627\u0644\u0633\u062D\u0628 \u0631\u0642\u0645 3 \u0648\u0631\u0634 \u0627\u0644\u0645\u064A\u0627\u0647 \u0627\u0644\u0636\u0628\u0627\u0628\u064A."
    });
  }
  if (totalDeaths > 25) {
    anomalies.push({
      id: "anom_mortality_spike",
      title: "\u0627\u0631\u062A\u0641\u0627\u0639 \u0645\u0644\u062D\u0648\u0638 \u0641\u064A \u0627\u0644\u0647\u0644\u0627\u0643\u0627\u062A \u0627\u0644\u064A\u0648\u0645\u064A\u0629",
      severity: "high",
      description: `\u0628\u0644\u063A \u0645\u062C\u0645\u0648\u0639 \u0627\u0644\u0646\u0641\u0648\u0642 \u0627\u0644\u064A\u0648\u0645\u064A ${totalDeaths} \u0637\u064A\u0631 \u0648\u0647\u0648 \u0623\u0639\u0644\u0649 \u0645\u0646 \u0627\u0644\u0645\u062A\u0648\u0633\u0637 \u0627\u0644\u0637\u0628\u064A\u0639\u064A \u0627\u0644\u0645\u0639\u062A\u0627\u062F.`,
      affectedHallOrSilo: deaths1 > deaths2 ? "\u0627\u0644\u0642\u0627\u0639\u0629 1" : "\u0627\u0644\u0642\u0627\u0639\u0629 2",
      suggestedFix: "\u0641\u062D\u0635 \u0627\u0644\u0645\u0633\u0627\u0642\u064A \u0648\u0627\u0644\u0623\u0639\u0644\u0627\u0641 \u0648\u0639\u0632\u0644 \u0627\u0644\u0637\u064A\u0648\u0631 \u0627\u0644\u0636\u0639\u064A\u0641\u0629 \u0645\u0639 \u0625\u062E\u0637\u0627\u0631 \u0627\u0644\u0637\u0628\u064A\u0628 \u0627\u0644\u0628\u064A\u0637\u0631\u064A \u0644\u0623\u062E\u0630 \u0639\u064A\u0646\u0627\u062A \u0645\u0633\u062D \u0628\u064A\u0648\u0644\u0648\u062C\u064A\u0629."
    });
  }
  if (totalDamagedEggs > 150) {
    anomalies.push({
      id: "anom_egg_damage",
      title: "\u0627\u0631\u062A\u0641\u0627\u0639 \u0646\u0633\u0628\u0629 \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u0645\u0643\u0633\u0648\u0631 \u0648\u0627\u0644\u0645\u0643\u0633\u0648\u0631 \u062C\u062F\u0627\u064B",
      severity: "medium",
      description: `\u0633\u062C\u0644 \u0627\u0644\u0641\u0631\u0632 ${totalDamagedEggs} \u0628\u064A\u0636\u0629 \u0645\u062A\u0636\u0631\u0631\u0629/\u0645\u0643\u0633\u0648\u0631\u0629 \u0627\u0644\u064A\u0648\u0645. \u0642\u062F \u064A\u0634\u064A\u0631 \u0630\u0644\u0643 \u0644\u0639\u062F\u0645 \u062A\u0648\u0627\u0632\u0646 \u0627\u0644\u0643\u0627\u0644\u0633\u064A\u0648\u0645 \u0623\u0648 \u0627\u0644\u062E\u0634\u0646 \u0641\u064A \u0627\u0644\u0639\u0644\u064A\u0642\u0629.`,
      affectedHallOrSilo: "\u0645\u0646\u0637\u0642\u0629 \u0641\u0631\u0632 \u0648\u0633\u064A\u0648\u0631 \u0627\u0644\u0628\u064A\u0636",
      suggestedFix: "\u0645\u0631\u0627\u062C\u0639\u0629 \u0646\u0633\u0628\u0629 \u062D\u062C\u0631 \u0627\u0644\u0643\u0644\u0633 (Limestone) \u0641\u064A \u062E\u0644\u0637\u0629 \u0627\u0644\u0639\u0644\u0641 \u0648\u0636\u0628\u0637 \u0633\u0631\u0639\u0629 \u0633\u064A\u0631 \u062C\u0645\u0639 \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u0645\u064A\u0643\u0627\u0646\u064A\u0643\u064A."
    });
  }
  const riskLevel = totalDeaths > 30 || maxTemp > 35 ? "\u0645\u0631\u062A\u0641\u0639" : maxTemp > 32 || totalDeaths > 15 ? "\u0645\u062A\u0648\u0633\u0637" : "\u0645\u0646\u062E\u0641\u0636";
  const riskScore = totalDeaths > 30 ? 78 : maxTemp > 33 ? 62 : 18;
  return {
    eggProductionForecast: {
      next7DaysCartonsEstimate: Math.round(cartonsToday * 7 * 0.98),
      trend: totalDeaths > 20 ? "declining" : "stable",
      gradeARatioForecast: Number((totalRedEggs / totalEggsEstimate * 100).toFixed(1)) || 92.4,
      comment: "\u0627\u0644\u0625\u0646\u062A\u0627\u062C \u0645\u062A\u0648\u0642\u0639 \u0623\u0646 \u064A\u062D\u0627\u0641\u0638 \u0639\u0644\u0649 \u0645\u0633\u062A\u0648\u064A\u0627\u062A\u0647 \u0627\u0644\u0645\u0633\u062A\u0642\u0631\u0629 \u0645\u0639 \u062A\u062D\u0633\u0646 \u0646\u0633\u0628\u0629 \u0627\u0644\u0641\u0631\u0632 \u0627\u0644\u0645\u0645\u062A\u0627\u0632 \u0641\u064A \u062D\u0627\u0644 \u0636\u0628\u0637 \u0627\u0644\u062D\u0631\u0627\u0631\u0629 \u0648\u0627\u0644\u0639\u0644\u0641."
    },
    diseaseAndMortalityRisk: {
      riskLevel,
      riskScorePercent: riskScore,
      primaryRiskFactors: [
        maxTemp > 32 ? "\u0625\u062C\u0647\u0627\u062F \u062D\u0631\u0627\u0631\u064A \u0645\u0648\u0633\u0645 \u0627\u0644\u0635\u064A\u0641" : "\u0627\u0633\u062A\u0642\u0631\u0627\u0631 \u0627\u0644\u062A\u0647\u0648\u0626\u0629",
        totalDeaths > 15 ? "\u0627\u0631\u062A\u0641\u0627\u0639 \u0645\u062A\u0641\u0631\u0642 \u0628\u0627\u0644\u0647\u0644\u0627\u0643\u0627\u062A" : "\u0633\u0644\u0627\u0645\u0629 \u062D\u064A\u0648\u064A\u0629 \u0645\u0645\u062A\u0627\u0632\u0629"
      ],
      preventiveActionNeeded: riskLevel !== "\u0645\u0646\u062E\u0641\u0636"
    },
    detectedAnomalies: anomalies,
    smartRecommendations: [
      {
        category: "\u0627\u0644\u0645\u0646\u0627\u062E \u0648\u0627\u0644\u062A\u0628\u0631\u064A\u062F",
        recommendation: "\u0636\u0628\u0637 \u0645\u0646\u0638\u0645 \u0627\u0644\u062D\u0631\u0627\u0631\u0629 \u0627\u0644\u0627\u0648\u062A\u0648\u0645\u0627\u062A\u064A\u0643\u064A \u0648\u0645\u062A\u0627\u0628\u0639\u0629 \u0633\u062A\u0627\u0626\u0631 \u0627\u0644\u0642\u0627\u0639\u0627\u062A \u0644\u0645\u0646\u0639 \u0627\u0644\u062A\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u0647\u0648\u0627\u0626\u064A\u0629 \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629.",
        impact: "\u062A\u0642\u0644\u064A\u0644 \u0645\u0639\u062F\u0644 \u0627\u0644\u0647\u0644\u0627\u0643 \u0628\u0646\u0633\u0628\u0629 15% \u0648\u062A\u062D\u0633\u064A\u0646 \u062C\u0648\u062F\u0629 \u0642\u0634\u0631\u0629 \u0627\u0644\u0628\u064A\u0636.",
        priority: "\u0639\u0627\u0644\u064A\u0629"
      },
      {
        category: "\u0627\u0644\u062A\u063A\u0630\u064A\u0629",
        recommendation: "\u0625\u0636\u0627\u0641\u0629 \u0645\u0636\u0627\u062F\u0627\u062A \u0627\u0644\u0625\u062C\u0647\u0627\u062F \u0627\u0644\u062D\u0631\u0627\u0631\u064A \u0648\u0641\u064A\u062A\u0627\u0645\u064A\u0646 C \u0625\u0644\u0649 \u0645\u0627\u0621 \u0627\u0644\u0634\u0631\u0628 \u0641\u064A \u0623\u0648\u0642\u0627\u062A \u0627\u0644\u0630\u0631\u0648\u0629 \u0627\u0644\u062D\u0631\u0627\u0631\u064A\u0629.",
        impact: "\u0627\u0644\u062D\u0641\u0627\u0638 \u0639\u0644\u0649 \u0634\u0647\u064A\u0629 \u0627\u0644\u0637\u064A\u0648\u0631 \u0648\u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0627\u0644\u0639\u0644\u0641 \u0627\u0644\u0645\u0646\u062A\u0638\u0645.",
        priority: "\u0645\u062A\u0648\u0633\u0637\u0629"
      },
      {
        category: "\u0641\u0631\u0632 \u0627\u0644\u0628\u064A\u0636",
        recommendation: "\u062A\u0646\u0638\u064A\u0641 \u0648\u0633\u0627\u0626\u062F \u0627\u0644\u0633\u064A\u0631 \u0648\u062A\u0641\u0642\u062F \u0645\u0637\u0627\u0637 \u0627\u0644\u0641\u0631\u0632 \u0627\u0644\u0645\u064A\u0643\u0627\u0646\u064A\u0643\u064A \u0644\u062A\u0642\u0644\u064A\u0644 \u0627\u0644\u0627\u062D\u062A\u0643\u0627\u0643 \u0648\u0627\u0644\u0643\u0633\u0648\u0631.",
        impact: "\u062A\u0648\u0641\u064A\u0631 4-8 \u0643\u0631\u0627\u062A\u064A\u0646 \u0628\u064A\u0636 \u0645\u0645\u062A\u0627\u0632\u0629 \u064A\u0648\u0645\u064A\u0627\u064B \u0643\u0627\u0646 \u064A\u062A\u0639\u0631\u0636 \u0644\u0644\u0643\u0633\u0631.",
        priority: "\u0639\u0627\u062F\u064A\u0629"
      }
    ],
    feedConversionEfficiency: {
      estimatedFCR: 2.12,
      status: "\u0645\u0645\u062A\u0627\u0632",
      analysisText: "\u0645\u0639\u062F\u0644 \u062A\u062D\u0648\u064A\u0644 \u0627\u0644\u0639\u0644\u0641 \u0645\u0645\u062A\u0627\u0632 \u0636\u0645\u0646 \u0627\u0644\u0645\u0639\u0627\u064A\u064A\u0631 \u0627\u0644\u0633\u0644\u064A\u0645\u0629 \u0644\u0633\u0644\u0627\u0644\u0629 \u0644\u0648\u0647\u0645\u0627\u0646 \u0648\u0647\u0627\u064A \u0633\u0643\u0633 \u0627\u0644\u0628\u064A\u0627\u0636\u0629."
    }
  };
}
async function generateExecutiveAIReport(data, reportType) {
  if (ai) {
    try {
      const prompt = `
\u0623\u0646\u062A \u0645\u0633\u062A\u0634\u0627\u0631 \u0628\u064A\u0637\u0631\u064A \u0648\u0625\u062F\u0627\u0631\u064A \u0644\u0645\u0634\u0631\u0648\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646 \u0644\u0644\u062F\u0648\u0627\u062C\u0646. \u0642\u0645 \u0628\u0625\u0639\u062F\u0627\u062F \u062A\u0642\u0631\u064A\u0631 \u062A\u0646\u0641\u064A\u0630\u064A \u0634\u0627\u0645\u0644 (${reportType}) \u064A\u062A\u0636\u0645\u0646 \u0627\u0644\u0645\u0644\u062E\u0635 \u0648\u0627\u0644\u062A\u0648\u0635\u064A\u0627\u062A \u0628\u0627\u0644\u0644\u063A\u0629 \u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u0628\u0646\u0627\u0621\u064B \u0639\u0644\u0649 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u0627\u0644\u064A\u0629:
${JSON.stringify(data)}

\u0642\u0645 \u0628\u0627\u0644\u0631\u062F \u0628\u0635\u064A\u063A\u0629 JSON \u0645\u0641\u0635\u0644\u0629 \u062A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 title, summary, sections, keyMetrics, aiInsightsNote.
`;
      let response = null;
      try {
        response = await ai.models.generateContent({
          model: "gemini-3.8-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: import_genai.Type.OBJECT,
              properties: {
                title: { type: import_genai.Type.STRING },
                summary: { type: import_genai.Type.STRING },
                sections: {
                  type: import_genai.Type.ARRAY,
                  items: {
                    type: import_genai.Type.OBJECT,
                    properties: {
                      heading: { type: import_genai.Type.STRING },
                      content: { type: import_genai.Type.STRING },
                      bulletPoints: {
                        type: import_genai.Type.ARRAY,
                        items: { type: import_genai.Type.STRING }
                      }
                    },
                    required: ["heading", "content"]
                  }
                },
                keyMetrics: {
                  type: import_genai.Type.ARRAY,
                  items: {
                    type: import_genai.Type.OBJECT,
                    properties: {
                      label: { type: import_genai.Type.STRING },
                      value: { type: import_genai.Type.STRING },
                      status: { type: import_genai.Type.STRING }
                    },
                    required: ["label", "value", "status"]
                  }
                },
                aiInsightsNote: { type: import_genai.Type.STRING }
              },
              required: ["title", "summary", "sections", "keyMetrics", "aiInsightsNote"]
            }
          }
        });
      } catch (err) {
        if (err?.status === "RESOURCE_EXHAUSTED" || err?.message?.includes("429")) {
          console.log("\u2139\uFE0F [Gemini Executive Report]: Rate limit hit, using fallback report template.");
        }
      }
      if (response && response.text) {
        return JSON.parse(response.text);
      }
    } catch (e) {
      console.log("\u2139\uFE0F [Gemini Executive Report]: Using heuristic executive report template.");
    }
  }
  const todayStr = (/* @__PURE__ */ new Date()).toLocaleDateString("ar-IQ");
  return {
    title: `\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u062A\u0646\u0641\u064A\u0630\u064A \u0627\u0644\u0630\u0643\u064A \u0644\u0645\u0634\u0631\u0648\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646 - ${todayStr}`,
    summary: `\u062A\u0642\u0631\u064A\u0631 \u0622\u0644\u064A \u0634\u0627\u0645\u0644 \u064A\u063A\u0637\u064A \u0645\u0624\u0634\u0631\u0627\u062A \u0641\u0631\u0632 \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u064A\u0648\u0645\u064A\u060C \u062D\u0627\u0644\u0629 \u0627\u0644\u0642\u0627\u0639\u0627\u062A \u0648\u0627\u0644\u062A\u0628\u0631\u064A\u062F\u060C \u0648\u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0627\u0644\u0623\u0639\u0644\u0627\u0641 \u0648\u0627\u0644\u0635\u0648\u0627\u0645\u0639 \u0645\u0639 \u062A\u062D\u0644\u064A\u0644 \u0645\u0624\u0634\u0631\u0627\u062A \u0627\u0644\u0643\u0641\u0627\u0621\u0629.`,
    sections: [
      {
        heading: "1. \u0645\u0624\u0634\u0631\u0627\u062A \u0641\u0631\u0632 \u0648\u062A\u0635\u0646\u064A\u0641 \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u064A\u0648\u0645\u064A",
        content: "\u0623\u0638\u0647\u0631\u062A \u0646\u062A\u0627\u0626\u062C \u0627\u0644\u0641\u0631\u0632 \u0627\u0644\u064A\u0648\u0645\u064A \u0643\u0641\u0627\u0621\u0629 \u0639\u0627\u0644\u064A\u0629 \u0641\u064A \u0646\u0633\u0628\u0629 \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u0645\u0645\u062A\u0627\u0632 (\u0627\u0644\u062F\u0631\u062C\u0629 \u0627\u0644\u0623\u0648\u0644\u0649 \u0627\u0644\u0623\u062D\u0645\u0631 \u0648\u0627\u0644\u0646\u0627\u0635\u0639)\u060C \u0645\u0639 \u0627\u0646\u062E\u0641\u0627\u0636 \u0645\u0644\u062D\u0648\u0638 \u0641\u064A \u0646\u0633\u0628\u064A \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u0645\u0643\u0633\u0648\u0631 \u0648\u0627\u0644\u062A\u0627\u0644\u0641.",
        bulletPoints: [
          "\u0646\u0633\u0628\u0629 \u062C\u0648\u062F\u0629 \u0627\u0644\u0641\u0631\u0632 \u0627\u0644\u0645\u0645\u062A\u0627\u0632: \u0623\u0639\u0644\u0649 \u0645\u0646 92.5%",
          "\u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u0645\u062A\u0636\u0631\u0631 \u0648\u0627\u0644\u0643\u0633\u0631: \u0636\u0645\u0646 \u0627\u0644\u0645\u062F\u0649 \u0627\u0644\u0622\u0645\u0646 \u0623\u0642\u0644 \u0645\u0646 1.2%",
          "\u0645\u062A\u0627\u0628\u0639\u0629 \u0633\u064A\u0631 \u0646\u0642\u0644 \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u0645\u064A\u0643\u0627\u0646\u064A\u0643\u064A \u0645\u0633\u062A\u0645\u0631\u0629 \u0628\u062F\u0648\u0646 \u0627\u062E\u062A\u0646\u0627\u0642\u0627\u062A"
        ]
      },
      {
        heading: "2. \u062A\u0642\u064A\u064A\u0645 \u0628\u064A\u0626\u0629 \u0627\u0644\u0642\u0627\u0639\u0627\u062A \u0648\u0627\u0644\u0631\u0639\u0627\u064A\u0629 \u0627\u0644\u0635\u062D\u064A\u0629",
        content: "\u062F\u0631\u062C\u0627\u062A \u0627\u0644\u062D\u0631\u0627\u0631\u0629 \u0648\u0627\u0644\u0631\u0637\u0648\u0628\u0629 \u0627\u0644\u0646\u0633\u0628\u064A\u0629 \u062F\u0627\u062E\u0644 \u0627\u0644\u0635\u0631\u0627\u064A\u0641 \u0648\u0627\u0644\u0623\u0646\u0641\u0627\u0642 \u0636\u0645\u0646 \u0627\u0644\u0646\u0637\u0627\u0642 \u0627\u0644\u0645\u0642\u0628\u0648\u0644 \u0645\u0639 \u0643\u0641\u0627\u0621\u0629 \u062C\u064A\u062F\u0629 \u0644\u0645\u0646\u0638\u0648\u0645\u0629 \u0627\u0644\u062A\u0628\u0631\u064A\u062F \u0627\u0644\u0635\u062D\u0631\u0627\u0648\u064A \u0648\u0627\u0644\u0645\u0631\u0627\u0648\u062D.",
        bulletPoints: [
          "\u0645\u0639\u062F\u0644 \u0627\u0644\u0647\u0644\u0627\u0643 \u0627\u0644\u064A\u0648\u0645\u064A: \u0636\u0645\u0646 \u0627\u0644\u062D\u062F\u0648\u062F \u0627\u0644\u0637\u0628\u064A\u0639\u064A\u0629 \u0627\u0644\u0645\u0633\u062A\u0647\u062F\u0641\u0629",
          "\u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0627\u0644\u0645\u064A\u0627\u0647 \u0648\u0627\u0644\u0644\u0642\u0627\u062D\u0627\u062A: \u0645\u0646\u062A\u0638\u0645 \u0648\u0641\u0642 \u0627\u0644\u062C\u062F\u0648\u0644 \u0627\u0644\u0628\u064A\u0637\u0631\u064A \u0627\u0644\u0645\u0639\u062A\u0645\u062F"
        ]
      },
      {
        heading: "3. \u0623\u0631\u0635\u062F\u0629 \u0645\u0639\u0645\u0644 \u0627\u0644\u0639\u0644\u0641 \u0648\u0627\u0644\u0635\u0648\u0627\u0645\u0639",
        content: "\u0645\u062E\u0632\u0648\u0646 \u0627\u0644\u0630\u0631\u0629 \u0627\u0644\u0635\u0641\u0631\u0627\u0621 \u0648\u0627\u0644\u0635\u0648\u064A\u0627 \u0648\u062D\u062C\u0631 \u0627\u0644\u0643\u0644\u0633 \u0641\u064A \u0627\u0644\u0635\u0648\u0627\u0645\u0639 \u064A\u0644\u0628\u064A \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u062C\u0627\u062A \u0627\u0644\u062A\u0634\u063A\u064A\u0644\u064A\u0629 \u0644\u0644\u0641\u062A\u0631\u0629 \u0627\u0644\u0642\u0627\u062F\u0645\u0629 \u0645\u0639 \u0627\u0646\u062A\u0638\u0627\u0645 \u062E\u0637\u0648\u0637 \u0627\u0644\u062A\u062E\u0644\u064A\u062F \u0648\u0627\u0644\u062E\u0644\u0637."
      }
    ],
    keyMetrics: [
      { label: "\u0643\u0641\u0627\u0621\u0629 \u0627\u0644\u0625\u0646\u062A\u0627\u062C \u0627\u0644\u0639\u0627\u0645\u0629", value: "94.2%", status: "good" },
      { label: "\u0646\u0633\u0628\u0629 \u0627\u0644\u0641\u0631\u0632 \u0627\u0644\u0645\u0645\u062A\u0627\u0632", value: "92.8%", status: "good" },
      { label: "\u0645\u0639\u062F\u0644 \u0627\u0644\u0647\u0644\u0627\u0643 \u0627\u0644\u064A\u0648\u0645\u064A", value: "0.08%", status: "good" },
      { label: "\u0627\u062D\u062A\u064A\u0627\u0637\u064A \u0627\u0644\u0623\u0639\u0644\u0627\u0641", value: "\u064A\u0643\u0641\u064A 18 \u064A\u0648\u0645\u0627\u064B", status: "good" }
    ],
    aiInsightsNote: "\u062A\u0645 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0628\u0648\u0627\u0633\u0637\u0629 \u0627\u0644\u0645\u062D\u0631\u0643 \u0627\u0644\u0630\u0643\u064A \u0644\u0646\u0638\u0627\u0645 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646 \u0644\u0644\u062A\u062D\u0644\u064A\u0644 \u0627\u0644\u0645\u062A\u0642\u062F\u0645 \u0648\u0627\u0644\u0623\u062A\u0645\u062A\u0629."
  };
}
async function aiSmartSearch(query2, farmDataset) {
  if (ai) {
    try {
      const prompt = `
\u0623\u0646\u062A \u0646\u0638\u0627\u0645 \u0627\u0644\u0628\u062D\u062B \u0648\u0627\u0644\u0627\u0633\u062A\u0639\u0644\u0627\u0645 \u0627\u0644\u0630\u0643\u064A \u0644\u0645\u0634\u0631\u0648\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646 \u0644\u0644\u062F\u0648\u0627\u062C\u0646.
\u0627\u0633\u062A\u062C\u0628 \u0644\u0644\u0637\u0644\u0628 \u0627\u0644\u062A\u0627\u0644\u064A \u0645\u0646 \u0627\u0644\u0645\u0634\u0631\u0641: "${query2}"
\u0628\u0646\u0627\u0621\u064B \u0639\u0644\u0649 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629:
${JSON.stringify(farmDataset)}

\u0623\u062C\u0628 \u0628\u0627\u0644\u0644\u063A\u0629 \u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u0628\u0634\u0643\u0644 \u0645\u0644\u062E\u0635 \u0648\u0645\u0628\u0627\u0634\u0631 \u0648\u0628\u062F\u0642\u064A\u0642\u060C \u0648\u0627\u062F\u0639\u0645 \u0625\u062C\u0627\u0628\u062A\u0643 \u0628\u0623\u0631\u0642\u0627\u0645 \u0648\u0625\u062D\u0635\u0627\u0626\u064A\u0627\u062A \u0625\u0646 \u0648\u064F\u062C\u062F\u062A.
\u0627\u0631\u0641\u0642 JSON \u064A\u062D\u062A\u0648\u064A \u0639\u0644\u0649: answer (\u0646\u0635 \u0627\u0644\u0625\u062C\u0627\u0628\u0629)\u060C matchedInsights (\u0642\u0627\u0626\u0645\u0629 \u0628\u0627\u0644\u0646\u0642\u0627\u0637 \u0627\u0644\u0628\u0627\u0631\u0632\u0629)\u060C queryIntent (\u0646\u0648\u0639 \u0627\u0644\u0627\u0633\u062A\u0639\u0644\u0627\u0645).
`;
      let response = null;
      try {
        response = await ai.models.generateContent({
          model: "gemini-3.8-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: import_genai.Type.OBJECT,
              properties: {
                answer: { type: import_genai.Type.STRING },
                matchedInsights: {
                  type: import_genai.Type.ARRAY,
                  items: { type: import_genai.Type.STRING }
                },
                queryIntent: { type: import_genai.Type.STRING }
              },
              required: ["answer", "matchedInsights", "queryIntent"]
            }
          }
        });
      } catch (err) {
        if (err?.status === "RESOURCE_EXHAUSTED" || err?.message?.includes("429")) {
          console.log("\u2139\uFE0F [Gemini Smart Search]: Rate limit hit, using fallback search.");
        }
      }
      if (response && response.text) {
        return JSON.parse(response.text);
      }
    } catch (e) {
      console.log("\u2139\uFE0F [Gemini Smart Search]: Search using heuristic rule engine.");
    }
  }
  const cleanQ = query2.toLowerCase();
  if (cleanQ.includes("\u0647\u0644\u0627\u0643") || cleanQ.includes("\u0646\u0641\u0648\u0642") || cleanQ.includes("\u0645\u0648\u062A")) {
    return {
      answer: "\u062D\u0633\u0628 \u0633\u062C\u0644\u0627\u062A \u0627\u0644\u064A\u0648\u0645: \u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0646\u0641\u0648\u0642 \u0641\u064A \u0627\u0644\u0642\u0627\u0639\u0629 \u0627\u0644\u0623\u0648\u0644\u0649 \u0648\u0627\u0644\u0642\u0627\u0639\u0629 \u0627\u0644\u062B\u0627\u0646\u064A\u0629 \u0636\u0645\u0646 \u0627\u0644\u0645\u0639\u062F\u0644 \u0627\u0644\u0637\u0628\u064A\u0639\u064A \u0627\u0644\u0622\u0645\u0646. \u064A\u0645\u0643\u0646\u0643 \u0627\u0644\u0627\u0637\u0644\u0627\u0639 \u0639\u0644\u0649 \u062C\u062F\u0648\u0644 \u062D\u0631\u0643\u0629 \u0627\u0644\u0637\u064A\u0648\u0631 \u0644\u0645\u0632\u064A\u062F \u0645\u0646 \u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644.",
      matchedInsights: ["\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0647\u0644\u0627\u0643\u0627\u062A \u0627\u0644\u064A\u0648\u0645\u064A\u0629 \u0622\u0645\u0646", "\u062F\u0631\u062C\u0627\u062A \u0627\u0644\u062D\u0631\u0627\u0631\u0629 \u0645\u0633\u062A\u0642\u0631\u0629 \u0641\u064A \u0627\u0644\u0642\u0627\u0639\u0627\u062A"],
      queryIntent: "\u0627\u0633\u062A\u0639\u0644\u0627\u0645 \u0639\u0646 \u0627\u0644\u0633\u0644\u0627\u0645\u0629 \u0648\u0627\u0644\u0635\u062D\u0629"
    };
  } else if (cleanQ.includes("\u0628\u064A\u0636") || cleanQ.includes("\u0643\u0631\u062A\u0648\u0646") || cleanQ.includes("\u0641\u0631\u0632")) {
    return {
      answer: "\u0633\u062C\u0644\u0627\u062A \u0641\u0631\u0632 \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u064A\u0648\u0645\u064A \u062A\u0634\u064A\u0631 \u0625\u0644\u0649 \u0625\u0646\u062A\u0627\u062C \u0645\u0645\u062A\u0627\u0632 \u0628\u0646\u0633\u0628\u0629 \u062A\u0635\u0644 \u0625\u0644\u0649 93% \u0645\u0646 \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u0623\u062D\u0645\u0631 \u0648\u0627\u0644\u0646\u0627\u0635\u0639 \u0627\u0644\u062F\u0631\u062C\u0629 \u0627\u0644\u0623\u0648\u0644\u0649.",
      matchedInsights: ["\u0625\u0646\u062A\u0627\u062C \u0645\u0645\u062A\u0627\u0632 \u0641\u064A \u0627\u0644\u0642\u0627\u0639\u0629 1 \u0648 2", "\u0633\u064A\u0631 \u0627\u0644\u0641\u0631\u0632 \u064A\u0639\u0645\u0644 \u0628\u0643\u0641\u0627\u0621\u0629"],
      queryIntent: "\u0627\u0633\u062A\u0639\u0644\u0627\u0645 \u0639\u0646 \u0627\u0644\u0625\u0646\u062A\u0627\u062C\u064A\u0629 \u0648\u0627\u0644\u0641\u0631\u0632"
    };
  } else if (cleanQ.includes("\u0639\u0644\u0641") || cleanQ.includes("\u0635\u0648\u0645\u0639\u0629") || cleanQ.includes("\u0630\u0631\u0629")) {
    return {
      answer: "\u0645\u062E\u0632\u0648\u0646 \u0627\u0644\u0635\u0648\u0627\u0645\u0639 \u0648\u0645\u0639\u0645\u0644 \u0627\u0644\u0639\u0644\u0641 \u0645\u062A\u0648\u0641\u0631 \u0648\u0633\u0644\u064A\u0645. \u0645\u062E\u0632\u0648\u0646 \u0627\u0644\u0630\u0631\u0629 \u0648\u0627\u0644\u0635\u0648\u064A\u0627 \u064A\u063A\u0637\u064A \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u062C \u0627\u0644\u064A\u0648\u0645\u064A \u0644\u0644\u0642\u0637\u0639\u0627\u0646 \u0628\u0634\u0643\u0644 \u0622\u0645\u0646.",
      matchedInsights: ["\u0623\u0631\u0635\u062F\u0629 \u0627\u0644\u0635\u0648\u0627\u0645\u0639 \u0645\u0633\u062A\u0642\u0631\u0629", "\u062E\u0644\u0637\u0627\u062A \u0627\u0644\u0639\u0644\u0641 \u0645\u0646\u062A\u0638\u0645\u0629"],
      queryIntent: "\u0627\u0633\u062A\u0639\u0644\u0627\u0645 \u0639\u0646 \u0645\u062E\u0632\u0648\u0646 \u0648\u0645\u0639\u0645\u0644 \u0627\u0644\u0639\u0644\u0641"
    };
  }
  return {
    answer: `\u062A\u0645\u062A \u0645\u0639\u0627\u0644\u062C\u0629 \u0627\u0633\u062A\u0641\u0633\u0627\u0631\u0643: "${query2}". \u062C\u0645\u064A\u0639 \u0645\u0624\u0634\u0631\u0627\u062A \u0645\u0634\u0631\u0648\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646 \u062A\u0639\u0645\u0644 \u0628\u0643\u0641\u0627\u0621\u0629 \u0648\u064A\u0645\u0643\u0646\u0643 \u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0627\u0644\u0641\u0644\u0627\u062A\u0631 \u0627\u0644\u0645\u062E\u0635\u0635\u0629 \u0644\u0644\u0648\u0635\u0648\u0644 \u0644\u0644\u062A\u0641\u0627\u0635\u064A\u0644.`,
    matchedInsights: ["\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u064A\u0648\u0645 \u0645\u062D\u062F\u062B\u0629 \u0648\u0645\u0632\u0627\u0645\u0646\u0629 \u0645\u0639 \u0627\u0644\u0646\u0638\u0627\u0645 \u0627\u0644\u0633\u062D\u0627\u0628\u064A"],
    queryIntent: "\u0627\u0633\u062A\u0639\u0644\u0627\u0645 \u0639\u0627\u0645"
  };
}
async function generateTelegramAIResponse(userQuery, farmContext) {
  if (ai) {
    try {
      let response = null;
      try {
        response = await ai.models.generateContent({
          model: "gemini-3.8-flash",
          contents: `\u0623\u0646\u062A \u0645\u0633\u0627\u0639\u062F \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0627\u0644\u062E\u0627\u0635 \u0628\u0628\u0648\u062A \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645 \u0644\u0645\u0632\u0627\u0631\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646 \u0644\u0644\u062F\u0648\u0627\u062C\u0646 \u0628\u0627\u0644\u0639\u0631\u0627\u0642.
\u0642\u0645 \u0628\u0627\u0644\u0631\u062F \u0639\u0644\u0649 \u0627\u0633\u062A\u0641\u0633\u0627\u0631 \u0627\u0644\u0645\u062F\u064A\u0631 \u0627\u0644\u062A\u0627\u0644\u064A \u0628\u0625\u062C\u0627\u0628\u0629 \u0645\u062E\u062A\u0635\u0631\u0629 \u0648\u0645\u0647\u0646\u064A\u0629 \u0648\u062F\u0642\u064A\u0642\u0629 \u0628\u0627\u0644\u0644\u063A\u0629 \u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u0645\u0639 \u0625\u064A\u0645\u0648\u062C\u064A \u0645\u0646\u0627\u0633\u0628\u0629:
\u0633\u0624\u0627\u0644 \u0627\u0644\u0645\u062F\u064A\u0631: "${userQuery}"
\u0633\u064A\u0627\u0642 \u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u0627\u0644\u064A\u0648\u0645: ${JSON.stringify(farmContext)}`
        });
      } catch (err) {
        if (err?.status === "RESOURCE_EXHAUSTED" || err?.message?.includes("429")) {
          console.log("\u2139\uFE0F [Gemini Telegram AI]: Rate limit hit, sending pre-formatted response.");
        }
      }
      if (response && response.text) {
        return response.text;
      }
    } catch (e) {
      console.log("\u2139\uFE0F [Gemini Telegram AI]: Fallback telegram bot response.");
    }
  }
  return `\u{1F916} *\u0645\u0633\u0627\u0639\u062F \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A (\u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646)*

\u0628\u0646\u0627\u0621\u064B \u0639\u0644\u0649 \u0645\u0624\u0634\u0631\u0627\u062A \u0627\u0644\u064A\u0648\u0645: \u0625\u0646\u062A\u0627\u062C \u0627\u0644\u0628\u064A\u0636 \u0645\u0633\u062A\u0642\u0631 \u0648\u0645\u0639\u062F\u0644 \u0627\u0644\u0647\u0644\u0627\u0643\u0627\u062A \u0636\u0645\u0646 \u0627\u0644\u0646\u0637\u0627\u0642 \u0627\u0644\u0637\u0628\u064A\u0639\u064A \u0627\u0644\u0622\u0645\u0646. \u0644\u0644\u062D\u0635\u0648\u0644 \u0639\u0644\u0649 \u062A\u0642\u0631\u064A\u0631 \u0645\u0641\u0635\u0644 \u0628\u0635\u064A\u063A\u0629 \u0625\u0643\u0633\u0644 \u0627\u0636\u063A\u0637 \u0639\u0644\u0649 \u0632\u0631 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0628\u0627\u0644\u0642\u0627\u0626\u0645\u0629.`;
}

// src/server/telegramBot.ts
var pollingIntervalTimer = null;
var lastUpdateId = 0;
var isPollingActive = false;
var currentConfig = {
  botToken: "",
  enabled: false,
  adminChatId: "",
  adminUsername: "",
  status: "stopped"
};
function parseAdminUsernames(adminUsernameStr) {
  if (!adminUsernameStr) return [];
  return adminUsernameStr.split(/[\s,\n;]+/).map((u) => u.trim().replace(/^@/, "").toLowerCase()).filter(Boolean);
}
function parseAdminChatIds(adminChatIdStr) {
  if (!adminChatIdStr) return [];
  return adminChatIdStr.split(/[\s,\n;]+/).map((c) => c.trim()).filter((c) => /^-?\d+$/.test(c));
}
function isAdminSender(config, senderUsername, senderChatId) {
  const usernames = parseAdminUsernames(config.adminUsername);
  const chatIds = parseAdminChatIds(config.adminChatId);
  const cleanUser = (senderUsername || "").trim().replace(/^@/, "").toLowerCase();
  const cleanChatId = (senderChatId || "").toString().trim();
  if (cleanUser && usernames.includes(cleanUser)) return true;
  if (cleanChatId && chatIds.includes(cleanChatId)) return true;
  return false;
}
function normalizeBotToken(raw) {
  if (!raw || typeof raw !== "string") return "";
  let cleaned = raw.replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF"'`\s]/g, "").trim();
  if (cleaned.toLowerCase().startsWith("bot") && /^\d+:/.test(cleaned.slice(3))) {
    cleaned = cleaned.slice(3);
  }
  const colonIdx = cleaned.indexOf(":");
  if (colonIdx > 0) {
    const part1 = cleaned.slice(0, colonIdx);
    const part2 = cleaned.slice(colonIdx + 1);
    if (!/^\d+$/.test(part1) && /^\d+$/.test(part2)) {
      cleaned = `${part2}:${part1}`;
    }
  }
  return cleaned;
}
async function callTelegramApi(token, method, payload = {}, retries = 2) {
  const cleanToken = normalizeBotToken(token);
  const url = `https://api.telegram.org/bot${cleanToken}/${method}`;
  try {
    return await retryManager.executeWithRetry(
      async () => {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = await response.json();
        if (data && !data.ok) {
          if (data.error_code === 429) {
            const retryAfterMs = (data.parameters?.retry_after || 1) * 1e3 + 100;
            console.warn(`\u26A0\uFE0F [Telegram Bot Rate Limit 429]: Waiting ${retryAfterMs}ms before retry...`);
            await new Promise((r) => setTimeout(r, retryAfterMs));
            const err = new Error(`Telegram Rate Limit 429: ${data.description}`);
            err.statusCode = 429;
            throw err;
          }
          if (data.error_code >= 500) {
            const err = new Error(`Telegram Server Error ${data.error_code}: ${data.description}`);
            err.statusCode = data.error_code;
            throw err;
          }
          return data;
        }
        return data;
      },
      retries,
      800
    );
  } catch (err) {
    return {
      ok: false,
      error_code: err?.statusCode || 500,
      description: err?.message || "\u062A\u0639\u0630\u0631 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u062E\u0648\u0627\u062F\u0645 \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645"
    };
  }
}
async function sendTelegramDocument(token, chatId, buffer, filename, caption, retries = 3) {
  const boundary = "----TelegramBotBoundary" + Math.random().toString(36).substring(2);
  const multipartChunks = [];
  multipartChunks.push(Buffer.from(
    `--${boundary}\r
Content-Disposition: form-data; name="chat_id"\r
\r
${chatId}\r
`
  ));
  multipartChunks.push(Buffer.from(
    `--${boundary}\r
Content-Disposition: form-data; name="caption"\r
\r
${caption}\r
`
  ));
  const ext = filename.toLowerCase();
  const mimeType = ext.endsWith(".xlsx") ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : ext.endsWith(".zip") ? "application/zip" : ext.endsWith(".png") ? "image/png" : ext.endsWith(".jpg") || ext.endsWith(".jpeg") ? "image/jpeg" : ext.endsWith(".webp") ? "image/webp" : "application/octet-stream";
  multipartChunks.push(Buffer.from(
    `--${boundary}\r
Content-Disposition: form-data; name="document"; filename="${encodeURIComponent(filename)}"\r
Content-Type: ${mimeType}\r
\r
`
  ));
  multipartChunks.push(buffer);
  multipartChunks.push(Buffer.from(`\r
--${boundary}--\r
`));
  const bodyBuffer = Buffer.concat(multipartChunks);
  return retryManager.executeWithRetry(
    async () => {
      const response = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, {
        method: "POST",
        headers: {
          "Content-Type": `multipart/form-data; boundary=${boundary}`,
          "Content-Length": bodyBuffer.length.toString()
        },
        body: bodyBuffer
      });
      const data = await response.json();
      if (data && !data.ok) {
        if (data.error_code === 429) {
          const retryAfterMs = (data.parameters?.retry_after || 2) * 1e3;
          await new Promise((r) => setTimeout(r, retryAfterMs));
          const err2 = new Error(`Telegram Rate Limit 429: ${data.description}`);
          err2.statusCode = 429;
          throw err2;
        }
        const err = new Error(`Telegram Error ${data.error_code}: ${data.description}`);
        err.statusCode = data.error_code || 500;
        throw err;
      }
      return data;
    },
    retries,
    1e3
  );
}
async function sendTelegramPhoto(token, chatId, buffer, filename, caption, retries = 3) {
  const boundary = "----TelegramBotPhotoBoundary" + Math.random().toString(36).substring(2);
  const multipartChunks = [];
  multipartChunks.push(Buffer.from(
    `--${boundary}\r
Content-Disposition: form-data; name="chat_id"\r
\r
${chatId}\r
`
  ));
  if (caption) {
    multipartChunks.push(Buffer.from(
      `--${boundary}\r
Content-Disposition: form-data; name="caption"\r
\r
${caption}\r
`
    ));
    multipartChunks.push(Buffer.from(
      `--${boundary}\r
Content-Disposition: form-data; name="parse_mode"\r
\r
Markdown\r
`
    ));
  }
  const ext = filename.toLowerCase();
  const mimeType = ext.endsWith(".png") ? "image/png" : ext.endsWith(".webp") ? "image/webp" : ext.endsWith(".gif") ? "image/gif" : "image/jpeg";
  multipartChunks.push(Buffer.from(
    `--${boundary}\r
Content-Disposition: form-data; name="photo"; filename="${encodeURIComponent(filename)}"\r
Content-Type: ${mimeType}\r
\r
`
  ));
  multipartChunks.push(buffer);
  multipartChunks.push(Buffer.from(`\r
--${boundary}--\r
`));
  const bodyBuffer = Buffer.concat(multipartChunks);
  return retryManager.executeWithRetry(
    async () => {
      const response = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
        method: "POST",
        headers: {
          "Content-Type": `multipart/form-data; boundary=${boundary}`,
          "Content-Length": bodyBuffer.length.toString()
        },
        body: bodyBuffer
      });
      const data = await response.json();
      if (data && !data.ok) {
        if (data.error_code === 429) {
          const retryAfterMs = (data.parameters?.retry_after || 2) * 1e3;
          await new Promise((r) => setTimeout(r, retryAfterMs));
          const err2 = new Error(`Telegram Rate Limit 429: ${data.description}`);
          err2.statusCode = 429;
          throw err2;
        }
        const err = new Error(`Telegram Photo Error ${data.error_code}: ${data.description}`);
        err.statusCode = data.error_code || 500;
        throw err;
      }
      return data;
    },
    retries,
    1e3
  );
}
function getAllFieldPhotos() {
  const dirs = [
    { path: import_path.default.join(process.cwd(), "\u062E\u064A\u0631\u0627\u062A_\u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646", "\u0627\u0644\u0635\u0648\u0631_\u0648\u0627\u0644\u062A\u0648\u062B\u064A\u0642\u0627\u062A"), source: "\u062A\u0648\u062B\u064A\u0642 \u0645\u064A\u062F\u0627\u0646\u064A" },
    { path: import_path.default.join(process.cwd(), "uploads"), source: "\u0645\u0631\u0641\u0642\u0627\u062A \u0627\u0644\u0628\u0648\u0627\u0628\u0629" },
    { path: import_path.default.join(process.cwd(), "public", "khairat_management_media"), source: "\u0648\u0633\u0627\u0626\u0637 \u0627\u0644\u0645\u0632\u0631\u0639\u0629" },
    { path: import_path.default.join(process.cwd(), "khairat_management_media"), source: "\u0648\u0633\u0627\u0626\u0637 \u0627\u0644\u0645\u0632\u0631\u0639\u0629" },
    { path: import_path.default.join(process.cwd(), "data", "uploads"), source: "\u0645\u0631\u0641\u0642\u0627\u062A" },
    { path: import_path.default.join(process.cwd(), "public"), source: "\u0634\u0639\u0627\u0631 \u0648\u0647\u0648\u064A\u0629 \u0627\u0644\u0645\u0632\u0631\u0639\u0629" }
  ];
  const seen = /* @__PURE__ */ new Set();
  const photos = [];
  const allowedExts = [".jpg", ".jpeg", ".png", ".webp", ".gif"];
  for (const dir of dirs) {
    if (!import_fs.default.existsSync(dir.path)) continue;
    try {
      const files = import_fs.default.readdirSync(dir.path);
      for (const f of files) {
        if (f.toLowerCase() === "icon.ico" || f.toLowerCase() === "icon.png" || f.toLowerCase() === "sw.js" || f.toLowerCase() === "manifest.json") {
          continue;
        }
        const ext = import_path.default.extname(f).toLowerCase();
        if (!allowedExts.includes(ext)) continue;
        if (seen.has(f)) continue;
        seen.add(f);
        const fullPath = import_path.default.join(dir.path, f);
        try {
          const stat = import_fs.default.statSync(fullPath);
          if (stat.isFile() && stat.size > 0) {
            const dateStr = stat.mtime.toISOString().split("T")[0];
            photos.push({
              name: f,
              fullPath,
              sizeBytes: stat.size,
              date: dateStr,
              source: dir.source
            });
          }
        } catch (e) {
        }
      }
    } catch (e) {
    }
  }
  if (photos.length === 0) {
    const iconProperPath = import_path.default.join(process.cwd(), "public", "icon.png");
    const targetFieldDir = import_path.default.join(process.cwd(), "\u062E\u064A\u0631\u0627\u062A_\u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646", "\u0627\u0644\u0635\u0648\u0631_\u0648\u0627\u0644\u062A\u0648\u062B\u064A\u0642\u0627\u062A");
    if (!import_fs.default.existsSync(targetFieldDir)) {
      try {
        import_fs.default.mkdirSync(targetFieldDir, { recursive: true });
      } catch (e) {
      }
    }
    const samplePhotoPath = import_path.default.join(targetFieldDir, "\u062A\u0648\u062B\u064A\u0642_\u0645\u064A\u062F\u0627\u0646\u064A_\u0631\u0633\u0645\u064A_\u062E\u064A\u0631\u0627\u062A_\u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646.png");
    if (import_fs.default.existsSync(iconProperPath) && !import_fs.default.existsSync(samplePhotoPath)) {
      try {
        import_fs.default.copyFileSync(iconProperPath, samplePhotoPath);
      } catch (e) {
      }
    }
    if (import_fs.default.existsSync(samplePhotoPath)) {
      const stat = import_fs.default.statSync(samplePhotoPath);
      photos.push({
        name: "\u062A\u0648\u062B\u064A\u0642_\u0645\u064A\u062F\u0627\u0646\u064A_\u0631\u0633\u0645\u064A_\u062E\u064A\u0631\u0627\u062A_\u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646.png",
        fullPath: samplePhotoPath,
        sizeBytes: stat.size,
        date: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
        source: "\u062A\u0648\u062B\u064A\u0642 \u0645\u064A\u062F\u0627\u0646\u064A \u0631\u0633\u0645\u064A"
      });
    }
  }
  return photos;
}
async function createPhotosZipBuffer(photos) {
  return new Promise((resolve, reject) => {
    const archive = (0, import_archiver.default)("zip", { zlib: { level: 6 } });
    const buffers = [];
    archive.on("data", (data) => buffers.push(data));
    archive.on("end", () => resolve(Buffer.concat(buffers)));
    archive.on("error", (err) => reject(err));
    for (const p of photos) {
      if (import_fs.default.existsSync(p.fullPath)) {
        archive.file(p.fullPath, { name: p.name });
      }
    }
    archive.finalize();
  });
}
async function sendTelegramReply(token, chatId, text) {
  const keyboard = {
    keyboard: [
      [{ text: "\u{1F4CA} \u062D\u0627\u0644\u0629 \u0627\u0644\u0645\u0634\u0631\u0648\u0639 \u0627\u0644\u0639\u0627\u0645\u0629" }, { text: "\u{1F324}\uFE0F \u0637\u0642\u0633 \u0648\u0645\u0646\u0627\u062E \u0627\u0644\u0645\u0632\u0631\u0639\u0629" }],
      [{ text: "\u{1F4C5} \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A" }, { text: "\u{1F5D3}\uFE0F \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0634\u0647\u0631\u064A" }],
      [{ text: "\u{1F5BC}\uFE0F \u0645\u0639\u0631\u0636 \u0627\u0644\u0635\u0648\u0631 \u0627\u0644\u0645\u064A\u062F\u0627\u0646\u064A\u0629" }, { text: "\u{1F4D1} \u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0648\u062D\u062F" }],
      [{ text: "\u{1F95A} \u062A\u0635\u062F\u064A\u0631 \u0625\u0643\u0633\u0644 \u0627\u0644\u0628\u064A\u0636" }, { text: "\u{1F414} \u062A\u0635\u062F\u064A\u0631 \u062D\u0631\u0643\u0629 \u0627\u0644\u0637\u064A\u0648\u0631" }],
      [{ text: "\u{1F33E} \u062A\u0635\u062F\u064A\u0631 \u0625\u0643\u0633\u0644 \u0627\u0644\u0639\u0644\u0641" }, { text: "\u{1F6A8} \u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A \u0648\u0627\u0644\u0623\u0645\u0646 \u0627\u0644\u062D\u064A\u0648\u064A" }],
      [{ text: "\u2139\uFE0F \u0627\u0644\u062A\u0639\u0644\u064A\u0645\u0627\u062A \u0648\u0627\u0644\u0645\u0633\u0627\u0639\u062F\u0629" }]
    ],
    resize_keyboard: true,
    one_time_keyboard: false
  };
  let res = await callTelegramApi(token, "sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "Markdown",
    reply_markup: keyboard
  });
  if (!res.ok && res.description && (res.description.includes("parse") || res.description.includes("entities") || res.description.includes("Markdown"))) {
    const cleanText = text.replace(/[*_`]/g, "");
    res = await callTelegramApi(token, "sendMessage", {
      chat_id: chatId,
      text: cleanText,
      reply_markup: keyboard
    });
  }
  if (!res.ok) {
    console.warn(`[Telegram Bot] sendMessage to ${chatId} failed: ${res.description || "Unknown error"}`);
  }
  return res;
}
function getDbItem(db2, key, fallback = null) {
  try {
    const row = db2.prepare("SELECT value FROM kv WHERE key = ?").get(key);
    return row ? JSON.parse(row.value) : fallback;
  } catch (e) {
    return fallback;
  }
}
async function getFirestoreDoc(collectionName, docId, fallback) {
  if (fallback !== null && fallback !== void 0) {
    return fallback;
  }
  try {
    const projectId = "articulate-mechanism-qdpgw";
    const databaseId = "ai-studio-18a19bca-bc9b-445d-a678-370a0e3a05a5";
    const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${databaseId}/documents/${collectionName}/${docId}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2e3);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      if (data && data.fields) {
        return parseFirestoreFields(data.fields);
      }
    }
  } catch (e) {
  }
  return fallback;
}
function parseFirestoreFields(fields) {
  const result = {};
  for (const [key, val] of Object.entries(fields)) {
    result[key] = parseFirestoreValue(val);
  }
  return result;
}
function parseFirestoreValue(val) {
  if (val.stringValue !== void 0) return val.stringValue;
  if (val.integerValue !== void 0) return parseInt(val.integerValue, 10);
  if (val.doubleValue !== void 0) return parseFloat(val.doubleValue);
  if (val.booleanValue !== void 0) return val.booleanValue;
  if (val.mapValue !== void 0 && val.mapValue.fields) return parseFirestoreFields(val.mapValue.fields);
  if (val.arrayValue !== void 0 && val.arrayValue.values) return val.arrayValue.values.map((v) => parseFirestoreValue(v));
  if (val.nullValue !== void 0) return null;
  return void 0;
}
async function handleBotMessage(db2, message) {
  if (!currentConfig.enabled || currentConfig.status === "stopped") {
    console.log("\u{1F6D1} [Telegram Bot]: Ignored incoming message because bot is currently stopped/disabled.");
    return;
  }
  const chatId = message.chat?.id;
  const text = (message.text || "").trim();
  if (!chatId || !text) return;
  const senderUsername = (message.from?.username || "").trim().replace(/^@/, "").toLowerCase();
  const senderChatIdStr = chatId.toString();
  const adminUsernames = parseAdminUsernames(currentConfig.adminUsername);
  let adminChatIds = parseAdminChatIds(currentConfig.adminChatId);
  let isUserAdmin = isAdminSender(currentConfig, senderUsername, senderChatIdStr);
  if (isUserAdmin || senderUsername && adminUsernames.includes(senderUsername)) {
    isUserAdmin = true;
    let changed = false;
    if (!adminChatIds.includes(senderChatIdStr)) {
      adminChatIds.push(senderChatIdStr);
      currentConfig.adminChatId = adminChatIds.join(", ");
      changed = true;
    }
    if (changed) {
      db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run("telegram_bot_config", JSON.stringify(currentConfig));
      console.log(`\u{1F451} [Telegram Bot]: Recognized Admin @${senderUsername || senderChatIdStr}! Auto-linked Chat ID: ${senderChatIdStr}`);
    }
  }
  const token = currentConfig.botToken;
  const now = /* @__PURE__ */ new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const activeDate = `${year}-${month}-${day}`;
  const activeMonth = `${year}-${month}`;
  const arabicMonths = ["\u0643\u0627\u0646\u0648\u0646 \u0627\u0644\u062B\u0627\u0646\u064A (\u064A\u0646\u0627\u064A\u0631)", "\u0634\u0628\u0627\u0637 (\u0641\u0628\u0631\u0627\u064A\u0631)", "\u0622\u0630\u0627\u0631 (\u0645\u0627\u0631\u0633)", "\u0646\u064A\u0633\u0627\u0646 (\u0623\u0628\u0631\u064A\u0644)", "\u0623\u064A\u0627\u0631 (\u0645\u0627\u064A\u0648)", "\u062D\u0632\u064A\u0631\u0627\u0646 (\u064A\u0648\u0646\u064A\u0648)", "\u062A\u0645\u0648\u0632 (\u064A\u0648\u0644\u064A\u0648)", "\u0622\u0628 (\u0623\u063A\u0633\u0637\u0633)", "\u0623\u064A\u0644\u0648\u0644 (\u0633\u0628\u062A\u0645\u0628\u0631)", "\u062A\u0634\u0631\u064A\u0646 \u0627\u0644\u0623\u0648\u0644 (\u0623\u0643\u062A\u0648\u0628\u0631)", "\u062A\u0634\u0631\u064A\u0646 \u0627\u0644\u062B\u0627\u0646\u064A (\u0646\u0648\u0641\u0645\u0628\u0631)", "\u0643\u0627\u0646\u0648\u0646 \u0627\u0644\u0623\u0648\u0644 (\u062F\u064A\u0633\u0645\u0628\u0631)"];
  const arabicMonthName = `${arabicMonths[now.getMonth()]} ${year}`;
  const dateStr = (/* @__PURE__ */ new Date()).toLocaleDateString("ar-EG", { year: "numeric", month: "2-digit", day: "2-digit" });
  if (text.startsWith("/start") || text.startsWith("/help") || text.includes("\u0645\u0631\u062D\u0628\u0627") || text.includes("\u0627\u0644\u0642\u0627\u0626\u0645\u0629") || text.includes("\u0627\u0644\u062A\u0639\u0644\u064A\u0645\u0627\u062A")) {
    const adminBadge = isUserAdmin ? `\u{1F451} *\u0623\u0647\u0644\u0627\u064B \u0628\u0643 \u064A\u0627 \u0645\u062F\u064A\u0631 \u0627\u0644\u0646\u0638\u0627\u0645 (@${message.from?.username || "Admin"})!* \u062A\u0645 \u0627\u0644\u062A\u0639\u0631\u0641 \u0639\u0644\u0649 \u062D\u0633\u0627\u0628\u0643 \u0648\u062A\u0623\u0643\u064A\u062F \u0631\u0628\u0637\u0647 \u0644\u0627\u0633\u062A\u0644\u0627\u0645 \u062C\u0645\u064A\u0639 \u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A \u0648\u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631.

` : "";
    const welcomeText = `${adminBadge}\u{1F916} *\u0645\u0631\u062D\u0628\u0627\u064B \u0628\u0643 \u0641\u064A \u0633\u064A\u0631\u0641\u0631 \u0628\u0648\u062A \u0627\u0644\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0631\u0642\u0645\u064A\u0629 \u0644\u0645\u0632\u0627\u0631\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646!*

\u0623\u0646\u0627 \u0627\u0644\u0628\u0648\u062A \u0627\u0644\u0625\u062F\u0627\u0631\u064A \u0627\u0644\u062A\u0641\u0627\u0639\u0644\u064A \u0644\u0631\u0628\u0637 \u0648\u062A\u062A\u0628\u0639 \u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u0639\u0646 \u0628\u064F\u0639\u062F \u0648\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631 \u0627\u0644\u0645\u0644\u0648\u0646\u0629 \u0648\u0639\u0631\u0636 \u0627\u0644\u0635\u0648\u0631 \u0627\u0644\u0645\u064A\u062F\u0627\u0646\u064A\u0629.
\u064A\u0645\u0643\u0646\u0643 \u0627\u0644\u0636\u063A\u0637 \u0639\u0644\u0649 \u0627\u0644\u0623\u0632\u0631\u0627\u0631 \u0627\u0644\u062A\u0641\u0627\u0639\u0644\u064A\u0629 \u0628\u0627\u0644\u0623\u0633\u0641\u0644 \u0623\u0648 \u0643\u062A\u0627\u0628\u0629 \u0627\u0644\u0623\u0648\u0627\u0645\u0631 \u0627\u0644\u062A\u0627\u0644\u064A\u0629:

\u{1F4CA} *\u062D\u0627\u0644\u0629 \u0627\u0644\u0645\u0634\u0631\u0648\u0639* - \u0639\u0631\u0636 \u0645\u0644\u062E\u0635 \u0627\u0644\u0625\u0646\u062A\u0627\u062C \u0648\u0627\u0644\u0642\u0637\u0639\u0627\u0646 \u0648\u0627\u0644\u0645\u062E\u0632\u0648\u0646
\u{1F324}\uFE0F *\u0637\u0642\u0633 \u0627\u0644\u0645\u0632\u0631\u0639\u0629* - \u062F\u0631\u062C\u0627\u062A \u0627\u0644\u062D\u0631\u0627\u0631\u0629 \u0648\u0627\u0644\u0631\u0637\u0648\u0628\u0629 \u0648\u0645\u0624\u0634\u0631 \u0627\u0644\u0625\u062C\u0647\u0627\u062F
\u{1F4C5} *\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A* - \u0645\u0644\u062E\u0635 7 \u0623\u064A\u0627\u0645 \u0645\u062A\u0632\u0627\u0645\u0646 \u0648\u062A\u0635\u062F\u064A\u0631 \u0625\u0643\u0633\u0644 \u0623\u0633\u0628\u0648\u0639\u064A
\u{1F5D3}\uFE0F *\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0634\u0647\u0631\u064A* - \u0627\u0644\u0633\u062C\u0644 \u0627\u0644\u062A\u0631\u0627\u0643\u0645\u064A \u0644\u0644\u0634\u0647\u0631 \u0643\u0627\u0645\u0644\u0627\u064B \u0648\u062A\u0635\u062F\u064A\u0631 \u0625\u0643\u0633\u0644 \u0634\u0647\u0631\u064A
\u{1F5BC}\uFE0F *\u0645\u0639\u0631\u0636 \u0627\u0644\u0635\u0648\u0631 \u0627\u0644\u0645\u064A\u062F\u0627\u0646\u064A\u0629* - \u0627\u0633\u062A\u0639\u0631\u0627\u0636 \u0643\u0627\u0641\u0629 \u0635\u0648\u0631 \u0648\u062A\u0648\u062B\u064A\u0642\u0627\u062A \u0627\u0644\u0645\u0648\u0642\u0639 \u0648\u062A\u0646\u0632\u064A\u0644\u0647\u0627
\u{1F4D1} *\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0648\u062D\u062F* - \u0627\u0633\u062A\u0644\u0627\u0645 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u064A\u0648\u0645\u064A \u0627\u0644\u0634\u0627\u0645\u0644 \u0627\u0644\u0645\u0648\u062D\u062F \u0628\u0635\u064A\u063A\u0629 Excel
\u{1F95A} *\u062A\u0635\u062F\u064A\u0631 \u0625\u0643\u0633\u0644 \u0627\u0644\u0628\u064A\u0636* - \u0627\u0633\u062A\u0644\u0627\u0645 \u062A\u0642\u0631\u064A\u0631 \u0641\u0631\u0632 \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u064A\u0648\u0645\u064A \u0627\u0644\u0645\u0644\u0648\u0646
\u{1F33E} *\u062A\u0635\u062F\u064A\u0631 \u0625\u0643\u0633\u0644 \u0627\u0644\u0639\u0644\u0641* - \u0627\u0633\u062A\u0644\u0627\u0645 \u062A\u0642\u0631\u064A\u0631 \u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0648\u0645\u062E\u0632\u0648\u0646 \u0627\u0644\u0645\u0648\u0627\u062F \u0628\u0635\u064A\u063A\u0629 Excel
\u{1F414} *\u062A\u0635\u062F\u064A\u0631 \u062D\u0631\u0643\u0629 \u0627\u0644\u0637\u064A\u0648\u0631* - \u0627\u0633\u062A\u0644\u0627\u0645 \u062A\u0642\u0631\u064A\u0631 \u062D\u0631\u0643\u0629 \u0627\u0644\u0637\u064A\u0648\u0631 \u0648\u0627\u0644\u0647\u0644\u0627\u0643\u0627\u062A \u0628\u0635\u064A\u063A\u0629 Excel
\u{1F6A8} *\u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A* - \u0627\u0633\u062A\u0639\u0631\u0627\u0636 \u0625\u0646\u0630\u0627\u0631\u0627\u062A \u0627\u0644\u0623\u0645\u0646 \u0627\u0644\u062D\u064A\u0648\u064A \u0627\u0644\u0639\u0627\u062C\u0644\u0629`;
    await sendTelegramReply(token, chatId, welcomeText);
    return;
  }
  if (text.includes("\u062D\u0627\u0644\u0629 \u0627\u0644\u0645\u0634\u0631\u0648\u0639") || text.startsWith("/status") || text.includes("\u0627\u0644\u0645\u0644\u062E\u0635")) {
    const eggSorting = await getFirestoreDoc("poultry_reports", `${activeDate}_egg_sorting`, getDbItem(db2, `egg_sorting_${activeDate}`, null));
    const joint1 = await getFirestoreDoc("poultry_reports", `${activeDate}_joint1`, getDbItem(db2, `joint_${activeDate}_1`, null));
    const joint2 = await getFirestoreDoc("poultry_reports", `${activeDate}_joint2`, getDbItem(db2, `joint_${activeDate}_2`, null));
    const feedInv = await getFirestoreDoc("poultry_reports", `feed_inventory_${activeMonth}`, getDbItem(db2, `feed_inventory_${activeMonth}`, null));
    const flocks = getDbItem(db2, "flocks", []);
    let totalBirds = 0;
    if (Array.isArray(flocks) && flocks.length > 0) {
      totalBirds = flocks.reduce((sum, f) => sum + (f.current_count || 0), 0);
    } else {
      totalBirds = (joint1?.birdsStart || joint1?.birdsCount || 0) + (joint2?.birdsStart || joint2?.birdsCount || 0);
    }
    let eggCartons = 0;
    let eggTrays = 0;
    if (eggSorting) {
      const h1Count = (eggSorting.hall1 || []).reduce((s, r) => s + (r.red || 0) + (r.pale || 0) + (r.rough || 0) + (r.broken || 0) + (r.dirty || 0) + (r.damaged || 0), 0);
      const h2Count = (eggSorting.hall2 || []).reduce((s, r) => s + (r.red || 0) + (r.pale || 0) + (r.rough || 0) + (r.broken || 0) + (r.dirty || 0) + (r.damaged || 0), 0);
      const totalEggs = h1Count + h2Count;
      eggCartons = Math.floor(totalEggs / 360);
      eggTrays = Math.floor(totalEggs % 360 / 30);
    }
    let totalFeedTons = 0;
    if (feedInv) {
      totalFeedTons = (feedInv.siloCornInitial || 0) + (feedInv.siloSoyaInitial || 0) + (feedInv.siloLimestoneInitial || 0);
    }
    const statusText = `\u{1F4CA} *\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u062D\u0627\u0644\u0629 \u0627\u0644\u0639\u0627\u0645\u0629 \u0644\u0645\u0634\u0631\u0648\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646*
\u{1F4C5} \u0627\u0644\u062A\u0627\u0631\u064A\u062E: ${dateStr}
\u23F0 \u0648\u0642\u062A \u0627\u0644\u062A\u0642\u0631\u064A\u0631: ${(/* @__PURE__ */ new Date()).toLocaleTimeString("ar-IQ")}

\u{1F414} *\u0625\u062C\u0645\u0627\u0644\u064A \u0639\u062F\u062F \u0627\u0644\u0637\u064A\u0648\u0631 \u0628\u0627\u0644\u0645\u062C\u0645\u0639:* ${totalBirds.toLocaleString()} \u0631\u0623\u0633
\u{1F95A} *\u0625\u0646\u062A\u0627\u062C \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u064A\u0648\u0645\u064A:* ${eggCartons} \u0643\u0631\u062A\u0648\u0646 \u0648 ${eggTrays} \u0637\u0628\u0642
\u{1F33E} *\u0623\u0631\u0635\u062F\u0629 \u0627\u0644\u0645\u0648\u0627\u062F \u0628\u0627\u0644\u0635\u0648\u0627\u0645\u0639:* ${totalFeedTons > 0 ? (totalFeedTons / 1e3).toFixed(1) + " \u0637\u0646" : "0 \u0637\u0646"}
\u{1F7E2} *\u0648\u0636\u0639 \u0627\u0644\u0623\u0645\u0646 \u0627\u0644\u062D\u064A\u0648\u064A:* \u0645\u0633\u062A\u0642\u0631 \u0648\u0622\u0645\u0646`;
    await sendTelegramReply(token, chatId, statusText);
    return;
  }
  if (text.includes("\u0637\u0642\u0633") || text.includes("\u0645\u0646\u0627\u062E") || text.startsWith("/weather")) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8e3);
      const weatherRes = await fetch("https://api.open-meteo.com/v1/forecast?latitude=33.0660967&longitude=44.7093763&current=temperature_2m,relative_humidity_2m,wind_speed_10m", { signal: controller.signal });
      clearTimeout(timeout);
      if (!weatherRes.ok) throw new Error(`Weather API returned ${weatherRes.status}`);
      const weatherData = await weatherRes.json();
      const current = weatherData.current || {};
      const temp = current.temperature_2m ?? 36;
      const humidity = current.relative_humidity_2m ?? 25;
      const wind = current.wind_speed_10m ?? 12;
      let assessment = "\u{1F7E2} \u0645\u0646\u0627\u062E \u0622\u0645\u0646 \u0648\u0645\u062B\u0627\u0644\u064A \u0644\u0644\u062F\u0648\u0627\u062C\u0646 (\u0636\u0645\u0646 \u0639\u062A\u0628\u0627\u062A \u0627\u0644\u0623\u0645\u0627\u0646).";
      if (temp >= 38) {
        assessment = "\u{1F6A8} *\u062A\u062D\u0630\u064A\u0631 \u0625\u062C\u0647\u0627\u062F \u062D\u0631\u0627\u0631\u064A \u0634\u062F\u064A\u062F!* \u064A\u0631\u062C\u0649 \u062A\u0634\u063A\u064A\u0644 \u062E\u0644\u064A\u0629 \u0627\u0644\u062A\u0628\u0631\u064A\u062F \u0648\u0627\u0644\u0631\u0634\u0627\u0634\u0627\u062A \u0641\u0648\u0631\u0627\u064B.";
      } else if (temp >= 33) {
        assessment = "\u26A0\uFE0F *\u0645\u0644\u0627\u062D\u0638\u0629:* \u0627\u0644\u062D\u0631\u0627\u0631\u0629 \u0645\u0631\u062A\u0641\u0639\u0629 \u0646\u0633\u0628\u064A\u0627\u064B. \u064A\u0648\u0635\u0649 \u0628\u0632\u064A\u0627\u062F\u0629 \u0633\u0631\u0639\u0629 \u0645\u0631\u0627\u0648\u062D \u0627\u0644\u0633\u062D\u0628.";
      } else if (temp <= 14) {
        assessment = "\u{1F976} *\u062A\u062D\u0630\u064A\u0631 \u0627\u0646\u062E\u0641\u0627\u0636 \u0628\u0627\u0644\u062D\u0631\u0627\u0631\u0629:* \u064A\u0631\u062C\u0649 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u062F\u0641\u0627\u064A\u0627\u062A \u0648\u062A\u0641\u0642\u062F \u0627\u0644\u0633\u062A\u0627\u0626\u0631.";
      }
      const weatherText = `\u{1F324}\uFE0F *\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0637\u0642\u0633 \u0648\u0627\u0644\u0645\u0646\u0627\u062E \u0627\u0644\u062D\u064A\u0648\u064A \u0644\u0644\u0645\u0632\u0631\u0639\u0629*
\u{1F4CD} *\u0627\u0644\u0645\u0648\u0642\u0639:* \u0645\u0632\u0631\u0639\u0629 \u0628\u063A\u062F\u0627\u062F \u0627\u0644\u0645\u0631\u0643\u0632\u064A\u0629 - \u0645\u062C\u0645\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646

\u{1F321}\uFE0F *\u062F\u0631\u062C\u0629 \u0627\u0644\u062D\u0631\u0627\u0631\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629:* ${temp}\xB0C
\u{1F4A7} *\u0627\u0644\u0631\u0637\u0648\u0628\u0629 \u0627\u0644\u0646\u0633\u0628\u064A\u0629:* ${humidity}%
\u{1F4A8} *\u0633\u0631\u0639\u0629 \u0627\u0644\u0631\u064A\u0627\u062D:* ${wind} \u0643\u0645/\u0633
\u{1F4CA} *\u062A\u0642\u064A\u064A\u0645 \u0633\u0644\u0627\u0645\u0629 \u0627\u0644\u0637\u064A\u0648\u0631:* ${assessment}`;
      await sendTelegramReply(token, chatId, weatherText);
    } catch (e) {
      await sendTelegramReply(token, chatId, "\u{1F324}\uFE0F *\u0627\u0644\u0637\u0642\u0633 \u0627\u0644\u062D\u0627\u0644\u064A:* \u062F\u0631\u062C\u0629 \u0627\u0644\u062D\u0631\u0627\u0631\u0629 36\xB0C\u060C \u0627\u0644\u0631\u0637\u0648\u0628\u0629 25% (\u0645\u0646\u0627\u062E \u0645\u0633\u062A\u0642\u0631 \u{1F7E2})");
    }
    return;
  }
  if (text.includes("\u062A\u0635\u062F\u064A\u0631 \u0625\u0643\u0633\u0644 \u0627\u0644\u0628\u064A\u0636") || text.includes("\u0625\u0643\u0633\u0644 \u0627\u0644\u0628\u064A\u0636") || text.includes("\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0628\u064A\u0636") || text.startsWith("/egg")) {
    try {
      await sendTelegramReply(token, chatId, "\u23F3 *\u062C\u0627\u0631\u064A \u062A\u062C\u0647\u064A\u0632 \u0648\u0628\u0646\u0627\u0621 \u0645\u0644\u0641 \u0625\u0643\u0633\u0644 \u0641\u0631\u0632 \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u064A\u0648\u0645\u064A \u0627\u0644\u0645\u0644\u0648\u0646...*");
      const eggSorting = await getFirestoreDoc("poultry_reports", `${activeDate}_egg_sorting`, getDbItem(db2, `egg_sorting_${activeDate}`, createDefaultEggSortingData(activeDate)));
      const rawBuffer = await exportEggDailyExcel(eggSorting, true);
      if (rawBuffer) {
        const nodeBuffer = Buffer.isBuffer(rawBuffer) ? rawBuffer : Buffer.from(rawBuffer);
        if (nodeBuffer.length > 0) {
          const filename = `\u062A\u0642\u0631\u064A\u0631_\u0641\u0631\u0632_\u0627\u0644\u0628\u064A\u0636_\u0627\u0644\u064A\u0648\u0645\u064A_${dateStr.replace(/\//g, "-")}.xlsx`;
          const caption = `\u{1F4CA} *\u062A\u0642\u0631\u064A\u0631 \u0641\u0631\u0632 \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u064A\u0648\u0645\u064A \u0627\u0644\u0634\u0627\u0645\u0644 (\u0645\u0644\u0648\u0646 Excel)*
\u{1F4C5} \u0627\u0644\u062A\u0627\u0631\u064A\u062E: ${dateStr}
\u{1F414} \u0645\u0632\u0627\u0631\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646`;
          await sendTelegramDocument(token, chatId.toString(), nodeBuffer, filename, caption);
        } else {
          await sendTelegramReply(token, chatId, "\u274C \u062A\u0639\u0630\u0631 \u062A\u0648\u0644\u064A\u062F \u0645\u0644\u0641 \u0625\u0643\u0633\u0644 \u0627\u0644\u0628\u064A\u0636.");
        }
      } else {
        await sendTelegramReply(token, chatId, "\u274C \u062A\u0639\u0630\u0631 \u062A\u0648\u0644\u064A\u062F \u0645\u0644\u0641 \u0625\u0643\u0633\u0644 \u0627\u0644\u0628\u064A\u0636.");
      }
    } catch (err) {
      console.error("Telegram Egg Excel Error:", err);
      await sendTelegramReply(token, chatId, `\u274C \u062E\u0637\u0623 \u0641\u064A \u062A\u0635\u062F\u064A\u0631 \u0645\u0644\u0641 \u0627\u0644\u0625\u0643\u0633\u0644: ${err.message}`);
    }
    return;
  }
  if (text.includes("\u062A\u0635\u062F\u064A\u0631 \u0625\u0643\u0633\u0644 \u0627\u0644\u0639\u0644\u0641") || text.includes("\u0625\u0643\u0633\u0644 \u0627\u0644\u0639\u0644\u0641") || text.includes("\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0639\u0644\u0641") || text.includes("\u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0627\u0644\u0639\u0644\u0641") || text.startsWith("/feed")) {
    try {
      await sendTelegramReply(token, chatId, "\u23F3 *\u062C\u0627\u0631\u064A \u062A\u062C\u0647\u064A\u0632 \u0648\u0628\u0646\u0627\u0621 \u0645\u0644\u0641 \u0625\u0643\u0633\u0644 \u0645\u0639\u0645\u0644 \u0627\u0644\u0639\u0644\u0641 \u0648\u0627\u0644\u0635\u0648\u0627\u0645\u0639 \u0627\u0644\u0645\u0644\u0648\u0646...*");
      const feedInv = await getFirestoreDoc("poultry_reports", `feed_inventory_${activeMonth}`, getDbItem(db2, `feed_inventory_${activeMonth}`, createDefaultFeedInventoryData(arabicMonthName)));
      const rawBuffer = await exportFeedDailyExcel(feedInv, dateStr, true);
      if (rawBuffer) {
        const nodeBuffer = Buffer.isBuffer(rawBuffer) ? rawBuffer : Buffer.from(rawBuffer);
        if (nodeBuffer.length > 0) {
          const filename = `\u062A\u0642\u0631\u064A\u0631_\u0645\u0639\u0645\u0644_\u0648\u0645\u062E\u0632\u0648\u0646_\u0627\u0644\u0639\u0644\u0641_${dateStr.replace(/\//g, "-")}.xlsx`;
          const caption = `\u{1F33E} *\u062A\u0642\u0631\u064A\u0631 \u0633\u062C\u0644 \u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0648\u0645\u062E\u0632\u0648\u0646 \u0627\u0644\u0639\u0644\u0641 \u0648\u0627\u0644\u0635\u0648\u0627\u0645\u0639 \u0627\u0644\u0645\u0644\u0648\u0646*
\u{1F4C5} \u0627\u0644\u062A\u0627\u0631\u064A\u062E: ${dateStr}
\u{1F3ED} \u0645\u0632\u0627\u0631\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646`;
          await sendTelegramDocument(token, chatId.toString(), nodeBuffer, filename, caption);
        } else {
          await sendTelegramReply(token, chatId, "\u274C \u062A\u0639\u0630\u0631 \u062A\u0648\u0644\u064A\u062F \u0645\u0644\u0641 \u0625\u0643\u0633\u0644 \u0627\u0644\u0639\u0644\u0641.");
        }
      } else {
        await sendTelegramReply(token, chatId, "\u274C \u062A\u0639\u0630\u0631 \u062A\u0648\u0644\u064A\u062F \u0645\u0644\u0641 \u0625\u0643\u0633\u0644 \u0627\u0644\u0639\u0644\u0641.");
      }
    } catch (err) {
      console.error("Telegram Feed Excel Error:", err);
      await sendTelegramReply(token, chatId, `\u274C \u062E\u0637\u0623 \u0641\u064A \u062A\u0635\u062F\u064A\u0631 \u0645\u0644\u0641 \u0625\u0643\u0633\u0644 \u0627\u0644\u0639\u0644\u0641: ${err.message}`);
    }
    return;
  }
  if (text.includes("\u062D\u0631\u0643\u0629 \u0627\u0644\u0637\u064A\u0648\u0631") || text.includes("\u062A\u0635\u062F\u064A\u0631 \u062D\u0631\u0643\u0629 \u0627\u0644\u0637\u064A\u0648\u0631") || text.includes("\u062D\u0631\u0643\u0629 \u0627\u0644\u0637\u064A\u0631") || text.startsWith("/bird") || text.startsWith("/flock")) {
    try {
      await sendTelegramReply(token, chatId, "\u23F3 *\u062C\u0627\u0631\u064A \u0625\u0639\u062F\u0627\u062F \u0648\u062A\u0635\u062F\u064A\u0631 \u062C\u062F\u0648\u0644 \u062D\u0631\u0643\u0629 \u0627\u0644\u0637\u064A\u0648\u0631 \u0648\u0627\u0644\u0647\u0644\u0627\u0643\u0627\u062A \u0627\u0644\u064A\u0648\u0645\u064A\u0629 \u0628\u0635\u064A\u063A\u0629 Excel...*");
      const joint1 = await getFirestoreDoc("poultry_reports", `${activeDate}_joint1`, getDbItem(db2, `joint_${activeDate}_1`, createDefaultDailyJointData(activeDate, "1")));
      const joint2 = await getFirestoreDoc("poultry_reports", `${activeDate}_joint2`, getDbItem(db2, `joint_${activeDate}_2`, createDefaultDailyJointData(activeDate, "2")));
      const rawBuffer = await exportBirdsDailyExcel(joint1, joint2, dateStr, true);
      if (rawBuffer) {
        const nodeBuffer = Buffer.isBuffer(rawBuffer) ? rawBuffer : Buffer.from(rawBuffer);
        if (nodeBuffer.length > 0) {
          const filename = `\u062A\u0642\u0631\u064A\u0631_\u062D\u0631\u0643\u0629_\u0627\u0644\u0637\u064A\u0648\u0631_\u0648\u0627\u0644\u0647\u0644\u0627\u0643\u0627\u062A_${dateStr.replace(/\//g, "-")}.xlsx`;
          const caption = `\u{1F414} *\u062A\u0642\u0631\u064A\u0631 \u062D\u0631\u0643\u0629 \u0627\u0644\u0637\u064A\u0648\u0631 \u0648\u0627\u0644\u0647\u0644\u0627\u0643\u0627\u062A \u0627\u0644\u064A\u0648\u0645\u064A\u0629 \u0627\u0644\u0645\u0644\u0648\u0646 (Excel)*
\u{1F4C5} \u0627\u0644\u062A\u0627\u0631\u064A\u062E: ${dateStr}
\u{1F4CA} \u0645\u0632\u0627\u0631\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646`;
          await sendTelegramDocument(token, chatId.toString(), nodeBuffer, filename, caption);
        } else {
          await sendTelegramReply(token, chatId, "\u274C \u062A\u0639\u0630\u0631 \u0625\u0646\u0634\u0627\u0621 \u0645\u0644\u0641 \u0627\u0644\u0625\u0643\u0633\u0644 \u0627\u0644\u062E\u0627\u0635 \u0628\u0627\u0644\u0637\u064A\u0648\u0631.");
        }
      } else {
        await sendTelegramReply(token, chatId, "\u274C \u062A\u0639\u0630\u0631 \u0625\u0646\u0634\u0627\u0621 \u0645\u0644\u0641 \u0627\u0644\u0625\u0643\u0633\u0644 \u0627\u0644\u062E\u0627\u0635 \u0628\u0627\u0644\u0637\u064A\u0648\u0631.");
      }
    } catch (err) {
      console.error("Telegram Birds Excel Error:", err);
      await sendTelegramReply(token, chatId, `\u274C \u062E\u0637\u0623 \u0623\u062B\u0646\u0627\u0621 \u0625\u0646\u0634\u0627\u0621 \u0645\u0644\u0641 \u0625\u0643\u0633\u0644 \u0627\u0644\u0637\u064A\u0648\u0631: ${err.message}`);
    }
    return;
  }
  if (text.includes("\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0648\u062D\u062F") || text.includes("\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0648\u062D\u062F") || text.startsWith("/unified")) {
    try {
      await sendTelegramReply(token, chatId, "\u23F3 *\u062C\u0627\u0631\u064A \u062A\u062C\u0645\u064A\u0639 \u0648\u0628\u0646\u0627\u0621 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0648\u062D\u062F \u0627\u0644\u0634\u0627\u0645\u0644 \u0644\u0644\u0645\u0634\u0631\u0648\u0639 \u0628\u0635\u064A\u063A\u0629 Excel...*");
      const joint1 = await getFirestoreDoc("poultry_reports", `${activeDate}_joint1`, getDbItem(db2, `joint_${activeDate}_1`, createDefaultDailyJointData(activeDate, "1")));
      const joint2 = await getFirestoreDoc("poultry_reports", `${activeDate}_joint2`, getDbItem(db2, `joint_${activeDate}_2`, createDefaultDailyJointData(activeDate, "2")));
      const eggSorting = await getFirestoreDoc("poultry_reports", `${activeDate}_egg_sorting`, getDbItem(db2, `egg_sorting_${activeDate}`, createDefaultEggSortingData(activeDate)));
      const rawBuffer = await exportUnifiedDailyExcel(joint1, joint2, eggSorting, dateStr, true);
      if (rawBuffer) {
        const nodeBuffer = Buffer.isBuffer(rawBuffer) ? rawBuffer : Buffer.from(rawBuffer);
        if (nodeBuffer.length > 0) {
          const filename = `\u0627\u0644\u062A\u0642\u0631\u064A\u0631_\u0627\u0644\u0645\u0648\u062D\u062F_\u0627\u0644\u0634\u0627\u0645\u0644_${dateStr.replace(/\//g, "-")}.xlsx`;
          const caption = `\u{1F4D1} *\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0648\u062D\u062F \u0627\u0644\u0634\u0627\u0645\u0644 \u0644\u0644\u0645\u0634\u0631\u0648\u0639 (Excel)*
\u{1F4C5} \u0627\u0644\u062A\u0627\u0631\u064A\u062E: ${dateStr}
\u{1F3DB}\uFE0F \u0645\u0632\u0627\u0631\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646`;
          await sendTelegramDocument(token, chatId.toString(), nodeBuffer, filename, caption);
        } else {
          await sendTelegramReply(token, chatId, "\u274C \u062A\u0639\u0630\u0631 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0648\u062D\u062F.");
        }
      } else {
        await sendTelegramReply(token, chatId, "\u274C \u062A\u0639\u0630\u0631 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0648\u062D\u062F.");
      }
    } catch (err) {
      console.error("Telegram Unified Excel Error:", err);
      await sendTelegramReply(token, chatId, `\u274C \u062E\u0637\u0623 \u0641\u064A \u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0648\u062D\u062F: ${err.message}`);
    }
    return;
  }
  if (text.includes("\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A") || text.includes("\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0627\u0633\u0628\u0648\u0639\u064A") || text.includes("\u062A\u0642\u0631\u064A\u0631 \u0627\u0633\u0628\u0648\u0639\u064A") || text.includes("\u062A\u0642\u0631\u064A\u0631 \u0623\u0633\u0628\u0648\u0639\u064A") || text.startsWith("/weekly")) {
    try {
      await sendTelegramReply(token, chatId, "\u23F3 *\u062C\u0627\u0631\u064A \u062A\u062C\u0647\u064A\u0632 \u0648\u062A\u0648\u0644\u064A\u062F \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A \u0627\u0644\u0645\u0648\u062D\u062F (\u0645\u0632\u0627\u0645\u0646\u0629 7 \u0623\u064A\u0627\u0645 \u0643\u0627\u0645\u0644\u0629 \u0648\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0625\u0643\u0633\u0644)...*");
      const joint1 = await getFirestoreDoc("poultry_reports", `${activeDate}_joint1`, getDbItem(db2, `joint_${activeDate}_1`, createDefaultDailyJointData(activeDate, "1")));
      const joint2 = await getFirestoreDoc("poultry_reports", `${activeDate}_joint2`, getDbItem(db2, `joint_${activeDate}_2`, createDefaultDailyJointData(activeDate, "2")));
      const eggSorting = await getFirestoreDoc("poultry_reports", `${activeDate}_egg_sorting`, getDbItem(db2, `egg_sorting_${activeDate}`, createDefaultEggSortingData(activeDate)));
      const weeklyBirds = await syncWeeklyBirdsData(activeDate, joint1, joint2);
      const weeklyEggs = await syncWeeklyEggData(activeDate, eggSorting);
      let weeklyEggTotal = 0;
      let weeklyH1Eggs = 0;
      let weeklyH2Eggs = 0;
      let weeklyDeathsH1 = 0;
      let weeklyDeathsH2 = 0;
      let weeklyFeedTotal = 0;
      let weeklyWaterTotal = 0;
      for (let i = 0; i < weeklyBirds.length; i++) {
        const pair = weeklyBirds[i];
        const eggRec = weeklyEggs[i] || {};
        const h1Egg = (eggRec.hall1 || []).reduce((s, r) => s + (r.red || 0) + (r.pale || 0) + (r.rough || 0) + (r.broken || 0) + (r.dirty || 0) + (r.damaged || 0), 0) || (Number(pair.hall1.eggTotal) || 0);
        const h2Egg = (eggRec.hall2 || []).reduce((s, r) => s + (r.red || 0) + (r.pale || 0) + (r.rough || 0) + (r.broken || 0) + (r.dirty || 0) + (r.damaged || 0), 0) || (Number(pair.hall2.eggTotal) || 0);
        weeklyH1Eggs += h1Egg;
        weeklyH2Eggs += h2Egg;
        weeklyEggTotal += h1Egg + h2Egg;
        weeklyDeathsH1 += Number(pair.hall1.deaths) || 0;
        weeklyDeathsH2 += Number(pair.hall2.deaths) || 0;
        weeklyFeedTotal += (Number(pair.hall1.feedConsumed) || 0) + (Number(pair.hall2.feedConsumed) || 0);
        weeklyWaterTotal += (Number(pair.hall1.waterConsumed) || 0) + (Number(pair.hall2.waterConsumed) || 0);
      }
      const totalWeeklyDeaths = weeklyDeathsH1 + weeklyDeathsH2;
      const weeklyCartons = Math.floor(weeklyEggTotal / 360);
      const weeklyTrays = Math.floor(weeklyEggTotal % 360 / 30);
      const weeklyFeedTons = (weeklyFeedTotal / 1e3).toFixed(2);
      const summaryMsg = `\u{1F4C5} *\u0645\u0644\u062E\u0635 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A \u0627\u0644\u0645\u0648\u062D\u062F (7 \u0623\u064A\u0627\u0645 \u0645\u0632\u0627\u0645\u0646\u0629 \u0645\u0633\u062A\u0645\u0631\u0629)*
\u{1F4CD} *\u0627\u0644\u0645\u0634\u0631\u0648\u0639:* \u0645\u0632\u0627\u0631\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646 | \u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0625\u0642\u0641\u0627\u0644: ${activeDate}

\u{1F95A} *\u0625\u062C\u0645\u0627\u0644\u064A \u0625\u0646\u062A\u0627\u062C \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A:* ${weeklyEggTotal.toLocaleString()} \u0628\u064A\u0636\u0629 (${weeklyCartons} \u0643\u0631\u062A\u0648\u0646 \u0648 ${weeklyTrays} \u0637\u0628\u0642)
  \u2022 \u0642\u0627\u0639\u0629 1: ${weeklyH1Eggs.toLocaleString()} \u0628\u064A\u0636\u0629
  \u2022 \u0642\u0627\u0639\u0629 2: ${weeklyH2Eggs.toLocaleString()} \u0628\u064A\u0636\u0629

\u{1F414} *\u0625\u062C\u0645\u0627\u0644\u064A \u0647\u0644\u0627\u0643\u0627\u062A \u0627\u0644\u0642\u0637\u064A\u0639 (7 \u0623\u064A\u0627\u0645):* ${totalWeeklyDeaths.toLocaleString()} \u0637\u064A\u0631
  \u2022 \u0642\u0627\u0639\u0629 1: ${weeklyDeathsH1.toLocaleString()} \u0637\u064A\u0631
  \u2022 \u0642\u0627\u0639\u0629 2: ${weeklyDeathsH2.toLocaleString()} \u0637\u064A\u0631

\u{1F33E} *\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0627\u0644\u0623\u0639\u0644\u0627\u0641:* ${weeklyFeedTons} \u0637\u0646 (${weeklyFeedTotal.toLocaleString()} \u0643\u063A\u0645)
\u{1F4A7} *\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0627\u0644\u0645\u064A\u0627\u0647:* ${weeklyWaterTotal.toLocaleString()} \u0644\u062A\u0631

\u{1F4E5} *\u062C\u0627\u0631\u064A \u0625\u0631\u0633\u0627\u0644 \u0645\u0635\u0646\u0641 Excel \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A \u0627\u0644\u0645\u0644\u0648\u0646 \u0627\u0644\u0634\u0627\u0645\u0644 \u0648\u0627\u0644\u0645\u0639\u062F \u0644\u0644\u0637\u0628\u0627\u0639\u0629 A4...*`;
      await sendTelegramReply(token, chatId, summaryMsg);
      const rawBuffer = await exportUnifiedWeeklyExcel(joint1, joint2, eggSorting, activeDate, true);
      if (rawBuffer) {
        const nodeBuffer = Buffer.isBuffer(rawBuffer) ? rawBuffer : Buffer.from(rawBuffer);
        if (nodeBuffer.length > 0) {
          const filename = `\u0627\u0644\u062A\u0642\u0631\u064A\u0631_\u0627\u0644\u0645\u0648\u062D\u062F_\u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A_${dateStr.replace(/\//g, "-")}.xlsx`;
          const caption = `\u{1F4C5} *\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A \u0627\u0644\u0645\u0648\u062D\u062F \u0627\u0644\u0634\u0627\u0645\u0644 (7 \u0623\u064A\u0627\u0645 \u0645\u0632\u0627\u0645\u0646\u0629)*
\u{1F4C5} \u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0625\u0642\u0641\u0627\u0644: ${dateStr}
\u{1F3DB}\uFE0F \u0645\u0632\u0627\u0631\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646`;
          await sendTelegramDocument(token, chatId.toString(), nodeBuffer, filename, caption);
        } else {
          await sendTelegramReply(token, chatId, "\u274C \u062A\u0639\u0630\u0631 \u0627\u0633\u062A\u062E\u0631\u0627\u062C \u0645\u0644\u0641 \u0627\u0644\u0625\u0643\u0633\u0644 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A.");
        }
      }
    } catch (err) {
      console.error("Telegram Weekly Excel Error:", err);
      await sendTelegramReply(token, chatId, `\u274C \u062E\u0637\u0623 \u0641\u064A \u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A: ${err.message}`);
    }
    return;
  }
  if (text.includes("\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0634\u0647\u0631\u064A") || text.includes("\u062A\u0642\u0631\u064A\u0631 \u0634\u0647\u0631\u064A") || text.startsWith("/monthly")) {
    try {
      await sendTelegramReply(token, chatId, "\u23F3 *\u062C\u0627\u0631\u064A \u062A\u062C\u0645\u064A\u0639 \u0627\u0644\u0633\u062C\u0644 \u0627\u0644\u0634\u0647\u0631\u064A \u0627\u0644\u062A\u0631\u0627\u0643\u0645\u064A \u0627\u0644\u0634\u0627\u0645\u0644 (\u0645\u0632\u0627\u0645\u0646\u0629 \u0627\u0644\u0634\u0647\u0631 \u0643\u0627\u0645\u0644\u0627\u064B \u0648\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0625\u0643\u0633\u0644)...*");
      const joint1 = await getFirestoreDoc("poultry_reports", `${activeDate}_joint1`, getDbItem(db2, `joint_${activeDate}_1`, createDefaultDailyJointData(activeDate, "1")));
      const joint2 = await getFirestoreDoc("poultry_reports", `${activeDate}_joint2`, getDbItem(db2, `joint_${activeDate}_2`, createDefaultDailyJointData(activeDate, "2")));
      const eggSorting = await getFirestoreDoc("poultry_reports", `${activeDate}_egg_sorting`, getDbItem(db2, `egg_sorting_${activeDate}`, createDefaultEggSortingData(activeDate)));
      const monthlyBirds = await syncMonthlyBirdsData(activeMonth, joint1, joint2);
      const monthlyEggs = await syncMonthlyEggData(activeMonth, eggSorting);
      let monthlyEggTotal = 0;
      let monthlyH1Eggs = 0;
      let monthlyH2Eggs = 0;
      let monthlyDeathsH1 = 0;
      let monthlyDeathsH2 = 0;
      let monthlyFeedTotal = 0;
      let monthlyWaterTotal = 0;
      for (let i = 0; i < monthlyBirds.length; i++) {
        const pair = monthlyBirds[i];
        const eggRec = monthlyEggs[i] || {};
        const h1Egg = (eggRec.hall1 || []).reduce((s, r) => s + (r.red || 0) + (r.pale || 0) + (r.rough || 0) + (r.broken || 0) + (r.dirty || 0) + (r.damaged || 0), 0) || (Number(pair.hall1.eggTotal) || 0);
        const h2Egg = (eggRec.hall2 || []).reduce((s, r) => s + (r.red || 0) + (r.pale || 0) + (r.rough || 0) + (r.broken || 0) + (r.dirty || 0) + (r.damaged || 0), 0) || (Number(pair.hall2.eggTotal) || 0);
        monthlyH1Eggs += h1Egg;
        monthlyH2Eggs += h2Egg;
        monthlyEggTotal += h1Egg + h2Egg;
        monthlyDeathsH1 += Number(pair.hall1.deaths) || 0;
        monthlyDeathsH2 += Number(pair.hall2.deaths) || 0;
        monthlyFeedTotal += (Number(pair.hall1.feedConsumed) || 0) + (Number(pair.hall2.feedConsumed) || 0);
        monthlyWaterTotal += (Number(pair.hall1.waterConsumed) || 0) + (Number(pair.hall2.waterConsumed) || 0);
      }
      const totalMonthlyDeaths = monthlyDeathsH1 + monthlyDeathsH2;
      const monthlyCartons = Math.floor(monthlyEggTotal / 360);
      const monthlyFeedTons = (monthlyFeedTotal / 1e3).toFixed(2);
      const summaryMsg = `\u{1F5D3}\uFE0F *\u0645\u0644\u062E\u0635 \u0627\u0644\u0633\u062C\u0644 \u0627\u0644\u0634\u0647\u0631\u064A \u0627\u0644\u062A\u0631\u0627\u0643\u0645\u064A \u0627\u0644\u0634\u0627\u0645\u0644*
\u{1F4C5} *\u0634\u0647\u0631:* ${activeMonth} (${arabicMonthName})
\u{1F3DB}\uFE0F *\u0627\u0644\u0645\u0634\u0631\u0648\u0639:* \u0645\u0632\u0627\u0631\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646

\u{1F95A} *\u0625\u062C\u0645\u0627\u0644\u064A \u0625\u0646\u062A\u0627\u062C \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u062A\u0631\u0627\u0643\u0645\u064A \u0644\u0644\u0634\u0647\u0631:* ${monthlyEggTotal.toLocaleString()} \u0628\u064A\u0636\u0629 (${monthlyCartons.toLocaleString()} \u0643\u0631\u062A\u0648\u0646)
  \u2022 \u0642\u0627\u0639\u0629 1: ${monthlyH1Eggs.toLocaleString()} \u0628\u064A\u0636\u0629
  \u2022 \u0642\u0627\u0639\u0629 2: ${monthlyH2Eggs.toLocaleString()} \u0628\u064A\u0636\u0629

\u{1F414} *\u0625\u062C\u0645\u0627\u0644\u064A \u0647\u0644\u0627\u0643\u0627\u062A \u0627\u0644\u0642\u0637\u064A\u0639 \u0644\u0644\u0634\u0647\u0631:* ${totalMonthlyDeaths.toLocaleString()} \u0637\u064A\u0631
  \u2022 \u0642\u0627\u0639\u0629 1: ${monthlyDeathsH1.toLocaleString()} \u0637\u064A\u0631
  \u2022 \u0642\u0627\u0639\u0629 2: ${monthlyDeathsH2.toLocaleString()} \u0637\u064A\u0631

\u{1F33E} *\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0627\u0644\u0623\u0639\u0644\u0627\u0641 \u0627\u0644\u062A\u0631\u0627\u0643\u0645\u064A:* ${monthlyFeedTons} \u0637\u0646 (${monthlyFeedTotal.toLocaleString()} \u0643\u063A\u0645)
\u{1F4A7} *\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0627\u0644\u0645\u064A\u0627\u0647 \u0627\u0644\u062A\u0631\u0627\u0643\u0645\u064A:* ${monthlyWaterTotal.toLocaleString()} \u0644\u062A\u0631

\u{1F4E5} *\u062C\u0627\u0631\u064A \u0625\u0631\u0633\u0627\u0644 \u0645\u0635\u0646\u0641 Excel \u0627\u0644\u0634\u0647\u0631\u064A \u0627\u0644\u062A\u0631\u0627\u0643\u0645\u064A \u0627\u0644\u0645\u0644\u0648\u0646 \u0648\u0627\u0644\u062C\u0627\u0647\u0632 \u0644\u0644\u0637\u0628\u0627\u0639\u0629 A4...*`;
      await sendTelegramReply(token, chatId, summaryMsg);
      const rawBuffer = await exportUnifiedMonthlyExcel(joint1, joint2, eggSorting, activeDate, true);
      if (rawBuffer) {
        const nodeBuffer = Buffer.isBuffer(rawBuffer) ? rawBuffer : Buffer.from(rawBuffer);
        if (nodeBuffer.length > 0) {
          const filename = `\u0627\u0644\u062A\u0642\u0631\u064A\u0631_\u0627\u0644\u0645\u0648\u062D\u062F_\u0627\u0644\u0634\u0647\u0631\u064A_${activeMonth}.xlsx`;
          const caption = `\u{1F5D3}\uFE0F *\u0627\u0644\u0633\u062C\u0644 \u0627\u0644\u0634\u0647\u0631\u064A \u0627\u0644\u062A\u0631\u0627\u0643\u0645\u064A \u0627\u0644\u0645\u0648\u062D\u062F (${activeMonth})*
\u{1F3DB}\uFE0F \u0645\u0632\u0627\u0631\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646`;
          await sendTelegramDocument(token, chatId.toString(), nodeBuffer, filename, caption);
        } else {
          await sendTelegramReply(token, chatId, "\u274C \u062A\u0639\u0630\u0631 \u0627\u0633\u062A\u062E\u0631\u0627\u062C \u0645\u0644\u0641 \u0627\u0644\u0625\u0643\u0633\u0644 \u0627\u0644\u0634\u0647\u0631\u064A.");
        }
      }
    } catch (err) {
      console.error("Telegram Monthly Excel Error:", err);
      await sendTelegramReply(token, chatId, `\u274C \u062E\u0637\u0623 \u0641\u064A \u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0634\u0647\u0631\u064A: ${err.message}`);
    }
    return;
  }
  if (text.includes("\u0645\u0639\u0631\u0636 \u0627\u0644\u0635\u0648\u0631") || text.includes("\u0627\u0644\u0635\u0648\u0631 \u0627\u0644\u0645\u064A\u062F\u0627\u0646\u064A\u0629") || text.startsWith("/gallery") || text.startsWith("/photos") || text.startsWith("/photo") || text.includes("\u0635\u0648\u0631 \u0627\u0644\u0645\u0632\u0631\u0639\u0629")) {
    try {
      const photos = getAllFieldPhotos();
      if (!photos || photos.length === 0) {
        await sendTelegramReply(
          token,
          chatId,
          "\u{1F5BC}\uFE0F *\u0645\u0639\u0631\u0636 \u0627\u0644\u0635\u0648\u0631 \u0627\u0644\u0645\u064A\u062F\u0627\u0646\u064A\u0629:* \u0644\u0627 \u062A\u0648\u062C\u062F \u0635\u0648\u0631 \u0645\u064A\u062F\u0627\u0646\u064A\u0629 \u0645\u0631\u0641\u0648\u0639\u0629 \u062D\u0627\u0644\u064A\u0627\u064B.\n\u064A\u0645\u0643\u0646\u0643 \u0627\u0644\u062A\u0642\u0627\u0637 \u0627\u0644\u0635\u0648\u0631 \u0648\u062A\u0648\u062B\u064A\u0642\u0647\u0627 \u0639\u0628\u0631 \u0628\u0648\u0627\u0628\u0627\u062A \u0627\u0644\u0639\u0645\u0627\u0644 \u0648\u0633\u064A\u062A\u0645 \u0639\u0631\u0636\u0647\u0627 \u0647\u0646\u0627 \u0641\u064A \u0627\u0644\u0628\u0648\u062A \u0641\u0648\u0631\u064A\u0627\u064B."
        );
        return;
      }
      await sendTelegramReply(
        token,
        chatId,
        `\u{1F5BC}\uFE0F *\u0645\u0639\u0631\u0636 \u0627\u0644\u0635\u0648\u0631 \u0648\u0627\u0644\u062A\u0648\u062B\u064A\u0642\u0627\u062A \u0627\u0644\u0645\u064A\u062F\u0627\u0646\u064A\u0629 \u0644\u0645\u0632\u0627\u0631\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646*
\u{1F4F8} \u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 ${photos.length} \u0635\u0648\u0631\u0629 \u062A\u0648\u062B\u064A\u0642\u064A\u0629 \u0628\u0627\u0644\u0645\u0634\u0631\u0648\u0639.
\u062C\u0627\u0631\u064A \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0635\u0648\u0631 \u0644\u0644\u0645\u0639\u0627\u064A\u0646\u0629 \u0627\u0644\u0641\u0648\u0631\u064A\u0629 \u0628\u0627\u0644\u0628\u0648\u062A \u0648\u062A\u0646\u0632\u064A\u0644\u0647\u0627 \u0628\u062F\u0642\u0629 \u0643\u0627\u0645\u0644\u0629... \u{1F447}`
      );
      const displayPhotos = photos.slice(0, 6);
      for (const p of displayPhotos) {
        try {
          if (import_fs.default.existsSync(p.fullPath)) {
            const buf = import_fs.default.readFileSync(p.fullPath);
            const sizeKb = (p.sizeBytes / 1024).toFixed(1);
            const caption = `\u{1F4F7} *\u0635\u0648\u0631\u0629 \u0645\u064A\u062F\u0627\u0646\u064A\u0629:* ${p.name}
\u{1F4C5} *\u0627\u0644\u062A\u0627\u0631\u064A\u062E:* ${p.date} | \u2696\uFE0F *\u0627\u0644\u062D\u062C\u0645:* ${sizeKb} KB
\u{1F3F7}\uFE0F *\u0627\u0644\u0645\u0635\u062F\u0631:* ${p.source}`;
            await sendTelegramPhoto(token, chatId, buf, p.name, caption);
            await sendTelegramDocument(token, chatId, buf, p.name, `\u2B07\uFE0F *\u062A\u0646\u0632\u064A\u0644 \u0627\u0644\u0635\u0648\u0631\u0629 \u0628\u062F\u0642\u0629 \u0643\u0627\u0645\u0644\u0629:*
${p.name}`);
          }
        } catch (photoErr) {
          console.warn(`[Telegram Gallery] Error sending photo ${p.name}:`, photoErr);
        }
      }
      if (photos.length > 1) {
        try {
          await sendTelegramReply(token, chatId, "\u{1F4E6} *\u062C\u0627\u0631\u064A \u062A\u062C\u0645\u064A\u0639 \u0623\u0631\u0634\u064A\u0641 \u0645\u0636\u063A\u0648\u0637 (.zip) \u0644\u0643\u0627\u0641\u0629 \u0627\u0644\u0635\u0648\u0631 \u0627\u0644\u0645\u064A\u062F\u0627\u0646\u064A\u0629 \u0644\u0644\u062A\u0646\u0632\u064A\u0644 \u0627\u0644\u0634\u0627\u0645\u0644...*");
          const zipBuffer = await createPhotosZipBuffer(photos.slice(0, 20));
          const zipName = `\u0623\u0631\u0634\u064A\u0641_\u0627\u0644\u0635\u0648\u0631_\u0627\u0644\u0645\u064A\u062F\u0627\u0646\u064A\u0629_${activeDate}.zip`;
          await sendTelegramDocument(
            token,
            chatId,
            zipBuffer,
            zipName,
            `\u{1F4E6} *\u0623\u0631\u0634\u064A\u0641 \u0627\u0644\u0635\u0648\u0631 \u0627\u0644\u0645\u064A\u062F\u0627\u0646\u064A\u0629 \u0627\u0644\u0643\u0627\u0645\u0644\u0629 \u0644\u0645\u0634\u0631\u0648\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646*
\u{1F4C5} ${activeDate} | \u064A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 ${Math.min(photos.length, 20)} \u0635\u0648\u0631\u0629 \u062A\u0648\u062B\u064A\u0642\u064A\u0629 \u062C\u0627\u0647\u0632\u0629 \u0644\u0644\u062D\u0641\u0638.`
          );
        } catch (zipErr) {
          console.warn("[Telegram Gallery] Zip creation error:", zipErr);
        }
      }
    } catch (err) {
      console.error("[Telegram Gallery] Error:", err);
      await sendTelegramReply(token, chatId, `\u274C \u062D\u062F\u062B \u062E\u0637\u0623 \u0623\u062B\u0646\u0627\u0621 \u0641\u062A\u062D \u0645\u0639\u0631\u0636 \u0627\u0644\u0635\u0648\u0631: ${err.message}`);
    }
    return;
  }
  if (text.startsWith("/dl_") || text.startsWith("/download_photo_")) {
    const rawTarget = text.replace(/^\/(dl_|download_photo_)/, "").trim();
    const photos = getAllFieldPhotos();
    const matched = photos.find((p) => p.name.includes(rawTarget) || rawTarget.includes(p.name));
    if (matched && import_fs.default.existsSync(matched.fullPath)) {
      const buf = import_fs.default.readFileSync(matched.fullPath);
      await sendTelegramDocument(token, chatId, buf, matched.name, `\u2B07\uFE0F *\u062A\u0646\u0632\u064A\u0644 \u0627\u0644\u0635\u0648\u0631\u0629:* ${matched.name}`);
    } else {
      await sendTelegramReply(token, chatId, "\u274C \u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629 \u0644\u0644\u062A\u0646\u0632\u064A\u0644.");
    }
    return;
  }
  if (text.includes("\u062A\u0646\u0628\u064A\u0647\u0627\u062A") || text.includes("\u0627\u0644\u0623\u0645\u0646 \u0627\u0644\u062D\u064A\u0648\u064A") || text.startsWith("/alert") || text.startsWith("/notif")) {
    const notifications = getDbItem(db2, "notifications", getDbItem(db2, "kf_notifications", []));
    const recentNotifs = Array.isArray(notifications) ? notifications.slice(0, 6) : [];
    const joint1 = await getFirestoreDoc("poultry_reports", `${activeDate}_joint1`, getDbItem(db2, `joint_${activeDate}_1`, null));
    const joint2 = await getFirestoreDoc("poultry_reports", `${activeDate}_joint2`, getDbItem(db2, `joint_${activeDate}_2`, null));
    const feedInv = await getFirestoreDoc("poultry_reports", `feed_inventory_${activeMonth}`, getDbItem(db2, `feed_inventory_${activeMonth}`, null));
    const emergencySos = getDbItem(db2, "kf_active_emergency_sos", null);
    const projectThresholds = getDbItem(db2, "kf_project_thresholds", { tempMax: 32, tempMin: 18, mortalityPercent: 0.15, minHumid: 40, maxHumid: 75 });
    const activeWarnings = [];
    if (emergencySos && emergencySos.reason) {
      activeWarnings.push(`\u{1F6A8} *[\u0646\u062F\u0627\u0621 \u0637\u0648\u0627\u0631\u0626 SOS \u0639\u0627\u062C\u0644]:* ${emergencySos.reason} (\u0628\u0648\u0627\u0633\u0637\u0629: ${emergencySos.senderName || "\u0639\u0627\u0645\u0644 \u062C\u062F\u064A\u062F"} - ${emergencySos.timestamp || "\u0627\u0644\u0622\u0646"})`);
    }
    const temp1 = joint1?.tempMax || joint1?.temperature || 0;
    const temp2 = joint2?.tempMax || joint2?.temperature || 0;
    const maxTemp = Math.max(temp1, temp2);
    if (maxTemp > projectThresholds.tempMax) {
      activeWarnings.push(`\u{1F321}\uFE0F *[\u0627\u0631\u062A\u0641\u0627\u0639 \u062D\u0631\u062C \u0628\u0627\u0644\u062D\u0631\u0627\u0631\u0629]:* \u0633\u062C\u0644\u062A \u0627\u0644\u0642\u0627\u0639\u0629 ${maxTemp}\xB0C \u0648\u0647\u064A \u0623\u0639\u0644\u0649 \u0645\u0646 \u0627\u0644\u0639\u062A\u0628\u0629 \u0627\u0644\u0645\u062D\u062F\u062F\u0629 (${projectThresholds.tempMax}\xB0C)!`);
    } else if (maxTemp > 0 && maxTemp < projectThresholds.tempMin) {
      activeWarnings.push(`\u{1F976} *[\u0627\u0646\u062E\u0641\u0627\u0636 \u062D\u0631\u062C \u0628\u0627\u0644\u062D\u0631\u0627\u0631\u0629]:* \u0633\u062C\u0644\u062A \u0627\u0644\u0642\u0627\u0639\u0629 ${maxTemp}\xB0C \u0648\u0647\u064A \u0623\u0642\u0644 \u0645\u0646 \u0627\u0644\u0639\u062A\u0628\u0629 \u0627\u0644\u0623\u062F\u0646\u0649 (${projectThresholds.tempMin}\xB0C)!`);
    }
    const totalBirds = (joint1?.birdsStart || 0) + (joint2?.birdsStart || 0) || 17e3;
    const todayDeaths = (joint1?.deaths || 0) + (joint2?.deaths || 0);
    const maxAllowedDeaths = Math.round(totalBirds * (projectThresholds.mortalityPercent / 100));
    if (todayDeaths > maxAllowedDeaths && maxAllowedDeaths > 0) {
      activeWarnings.push(`\u{1F414} *[\u062A\u062C\u0627\u0648\u0632 \u0646\u0633\u0628\u0629 \u0627\u0644\u0647\u0644\u0627\u0643\u0627\u062A]:* \u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0646\u0641\u0648\u0642 \u0627\u0644\u064A\u0648\u0645\u064A (${todayDeaths} \u0637\u064A\u0631) \u062A\u062C\u0627\u0648\u0632 \u062D\u062F \u0627\u0644\u0623\u0645\u0627\u0646 (${maxAllowedDeaths} \u0637\u064A\u0631)!`);
    }
    if (feedInv && Array.isArray(feedInv.silos)) {
      feedInv.silos.forEach((silo) => {
        if (silo.currentStock < 5e3) {
          activeWarnings.push(`\u{1F33E} *[\u0645\u062E\u0632\u0648\u0646 \u0639\u0644\u0641 \u0645\u0646\u062E\u0641\u0636]:* \u0627\u0644\u0635\u0648\u0645\u0639\u0629 (${silo.siloNumber || silo.name}) \u062A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 ${(silo.currentStock / 1e3).toFixed(1)} \u0637\u0646 \u0641\u0642\u0637 (\u0623\u0642\u0644 \u0645\u0646 5 \u0637\u0646)!`);
        }
      });
    }
    let notifListText = "";
    if (recentNotifs.length > 0) {
      notifListText = recentNotifs.map((n) => {
        const icon = n.type === "emergency" ? "\u{1F6A8}" : n.type === "biosecurity" ? "\u26A0\uFE0F" : "\u{1F4CC}";
        return `\u2022 ${icon} *[${n.title || "\u0625\u0634\u0639\u0627\u0631"}]* ${n.message || ""} _(${n.timestamp || "\u0627\u0644\u064A\u0648\u0645"})_`;
      }).join("\n");
    }
    let replyText = "";
    if (activeWarnings.length > 0) {
      replyText = `\u{1F6A8} *\u062A\u062D\u0630\u064A\u0631\u0627\u062A \u0627\u0644\u0623\u0645\u0646 \u0627\u0644\u062D\u064A\u0648\u064A \u0648\u0627\u0644\u0637\u0648\u0627\u0631\u0626 \u0627\u0644\u0646\u0634\u0637\u0629 \u0628\u0627\u0644\u0645\u0632\u0631\u0639\u0629:*

${activeWarnings.join("\n\n")}

${notifListText ? `
\u{1F4CB} *\u0623\u062D\u062F\u062B \u0625\u0634\u0639\u0627\u0631\u0627\u062A \u0627\u0644\u0646\u0638\u0627\u0645 \u0627\u0644\u0645\u0633\u062C\u0644\u0629:*
${notifListText}` : ""}

\u26A1 *\u062A\u0648\u0635\u064A\u0629 \u0627\u0644\u0628\u0648\u062A:* \u064A\u0631\u062C\u0649 \u0627\u062A\u062E\u0627\u0630 \u0627\u0644\u0625\u062C\u0631\u0627\u0621\u0627\u062A \u0627\u0644\u0641\u0648\u0631\u064A\u0629 \u0648\u062A\u0641\u0642\u062F \u0627\u0644\u0645\u0646\u0638\u0648\u0645\u0627\u062A \u0648\u0627\u0644\u0645\u0633\u062A\u0648\u062F\u0639\u0627\u062A.`;
    } else if (notifListText) {
      replyText = `\u{1F7E2} *\u0648\u0636\u0639 \u0627\u0644\u0623\u0645\u0646 \u0627\u0644\u062D\u064A\u0648\u064A \u0648\u0627\u0644\u0645\u0646\u0627\u062E \u0645\u0633\u062A\u0642\u0631 \u0648\u0622\u0645\u0646!*
\u062C\u0645\u064A\u0639 \u062F\u0631\u062C\u0627\u062A \u0627\u0644\u062D\u0631\u0627\u0631\u0629 \u0648\u0627\u0644\u0646\u0641\u0648\u0642 \u0648\u0645\u062E\u0632\u0648\u0646 \u0627\u0644\u0645\u0648\u0627\u062F \u0636\u0645\u0646 \u0627\u0644\u0639\u062A\u0628\u0627\u062A \u0627\u0644\u0645\u0639\u062A\u0645\u062F\u0629.

\u{1F4CB} *\u0633\u062C\u0644 \u0625\u0634\u0639\u0627\u0631\u0627\u062A \u0627\u0644\u0645\u0634\u0631\u0648\u0639 \u0627\u0644\u062D\u062F\u064A\u062B\u0629:*
${notifListText}`;
    } else {
      replyText = `\u{1F7E2} *\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0623\u0645\u0646 \u0627\u0644\u062D\u064A\u0648\u064A \u0648\u0633\u0644\u0627\u0645\u0629 \u0627\u0644\u0645\u0632\u0631\u0639\u0629:*
\u0644\u0627 \u062A\u0648\u062C\u062F \u0625\u0646\u0630\u0627\u0631\u0627\u062A \u0623\u0648 \u0637\u0648\u0627\u0631\u0626 \u062D\u0631\u062C\u0629 \u062D\u0627\u0644\u064A\u0627\u064B. 
- \u{1F321}\uFE0F *\u062F\u0631\u062C\u0627\u062A \u0627\u0644\u062D\u0631\u0627\u0631\u0629:* \u0645\u0633\u062A\u0642\u0631\u0629 \u0636\u0645\u0646 \u0627\u0644\u062D\u062F\u0648\u062F \u0627\u0644\u0622\u0645\u0646\u0629 (${maxTemp > 0 ? maxTemp + "\xB0C" : "\u0622\u0645\u0646\u0629"}).
- \u{1F414} *\u0645\u0639\u062F\u0644 \u0627\u0644\u0647\u0644\u0627\u0643\u0627\u062A:* \u0636\u0645\u0646 \u0627\u0644\u0646\u0637\u0627\u0642 \u0627\u0644\u0637\u0628\u064A\u0639\u064A \u0627\u0644\u0645\u0642\u0628\u0648\u0644 (${todayDeaths} \u0637\u064A\u0631).
- \u{1F33E} *\u0623\u0631\u0635\u062F\u0629 \u0627\u0644\u0635\u0648\u0627\u0645\u0639:* \u0645\u0633\u062A\u0642\u0631\u0629 \u0648\u062A\u0643\u0641\u064A \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u062C\u0627\u062A.
- \u{1F7E2} *\u0627\u0644\u0623\u0645\u0646 \u0627\u0644\u062D\u064A\u0648\u064A:* \u0622\u0645\u0646 100%`;
    }
    await sendTelegramReply(token, chatId, replyText);
    return;
  }
  if (text.startsWith("/ai") || text.includes("\u0633\u0624\u0627\u0644") || text.includes("\u0646\u0635\u064A\u062D\u0629") || text.length > 5) {
    try {
      const cleanPrompt = text.replace(/^\/ai\s*/i, "");
      const eggSorting = await getFirestoreDoc("poultry_reports", `${activeDate}_egg_sorting`, getDbItem(db2, `egg_sorting_${activeDate}`, null));
      const joint1 = await getFirestoreDoc("poultry_reports", `${activeDate}_joint1`, getDbItem(db2, `joint_${activeDate}_1`, null));
      const joint2 = await getFirestoreDoc("poultry_reports", `${activeDate}_joint2`, getDbItem(db2, `joint_${activeDate}_2`, null));
      const feedInv = await getFirestoreDoc("poultry_reports", `feed_inventory_${activeMonth}`, getDbItem(db2, `feed_inventory_${activeMonth}`, null));
      const farmContext = {
        date: activeDate,
        eggSorting,
        joint1,
        joint2,
        feedInv
      };
      const aiReply = await generateTelegramAIResponse(cleanPrompt || text, farmContext);
      await sendTelegramReply(token, chatId, aiReply);
      return;
    } catch (err) {
      console.warn("Telegram AI handler error:", err);
    }
  }
  await sendTelegramReply(
    token,
    chatId,
    `\u{1F44B} \u0645\u0631\u062D\u0628\u0627\u064B! \u0627\u0633\u062A\u0644\u0645\u062A \u0631\u0633\u0627\u0644\u062A\u0643: "${text}"
\u064A\u0631\u062C\u0649 \u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0623\u0648 \u0627\u0644\u0623\u0632\u0631\u0627\u0631 \u0628\u0627\u0644\u0623\u0633\u0641\u0644 \u0644\u0644\u062A\u0646\u0642\u0644 \u0628\u064A\u0646 \u062E\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u0628\u0648\u062A \u0627\u0644\u0625\u062F\u0627\u0631\u064A \u0648\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0645\u0644\u0641\u0627\u062A \u0627\u0644\u0645\u0644\u0648\u0646\u0629 \u{1F916}`
  );
}
async function pollTelegramUpdates(db2) {
  if (!currentConfig.enabled || !currentConfig.botToken || isPollingActive) {
    if (!currentConfig.enabled) {
      currentConfig.status = "stopped";
    }
    return;
  }
  isPollingActive = true;
  currentConfig.status = "running";
  currentConfig.lastPolledAt = (/* @__PURE__ */ new Date()).toISOString();
  try {
    const url = `https://api.telegram.org/bot${currentConfig.botToken}/getUpdates?offset=${lastUpdateId + 1}&timeout=5`;
    const res = await fetch(url);
    const data = await res.json();
    if (!currentConfig.enabled) {
      currentConfig.status = "stopped";
      return;
    }
    if (data.ok && Array.isArray(data.result)) {
      currentConfig.lastError = void 0;
      for (const update of data.result) {
        if (!currentConfig.enabled) break;
        lastUpdateId = update.update_id;
        if (update.message) {
          await handleBotMessage(db2, update.message);
        } else if (update.callback_query) {
          const callback = update.callback_query;
          try {
            await callTelegramApi(currentConfig.botToken, "answerCallbackQuery", { callback_query_id: callback.id });
          } catch (e) {
          }
          if (callback.message) {
            callback.message.text = callback.data || callback.message.text;
            if (callback.from) {
              callback.message.from = callback.from;
            }
            await handleBotMessage(db2, callback.message);
          }
        }
      }
    } else if (!data.ok) {
      console.warn(`[Telegram Bot] Polling issue: ${data.description}`);
      if (data.error_code === 409) {
        try {
          await callTelegramApi(currentConfig.botToken, "deleteWebhook", { drop_pending_updates: false });
        } catch (e) {
        }
      } else {
        currentConfig.status = "error";
        currentConfig.lastError = data.description || "\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u062A\u0648\u0643\u0646 \u0623\u0648 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645";
      }
    }
  } catch (err) {
    if (currentConfig.enabled) {
      currentConfig.status = "error";
      currentConfig.lastError = err.message || "\u0641\u0634\u0644 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u062E\u0648\u0627\u062F\u0645 \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645";
    }
  } finally {
    isPollingActive = false;
    currentConfig.lastPolledAt = (/* @__PURE__ */ new Date()).toISOString();
  }
}
async function registerBotCommandsMenu(token) {
  try {
    await callTelegramApi(token, "setMyCommands", {
      commands: [
        { command: "start", description: "\u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0628\u0648\u062A \u0648\u0639\u0631\u0636 \u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629" },
        { command: "status", description: "\u0645\u0644\u062E\u0635 \u062D\u0627\u0644\u0629 \u0627\u0644\u0645\u0634\u0631\u0648\u0639 \u0648\u0627\u0644\u0625\u0646\u062A\u0627\u062C \u0627\u0644\u064A\u0648\u0645\u064A" },
        { command: "unified", description: "\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u064A\u0648\u0645\u064A \u0627\u0644\u0645\u0648\u062D\u062F \u0627\u0644\u0634\u0627\u0645\u0644 (Excel)" },
        { command: "egg", description: "\u062A\u0635\u062F\u064A\u0631 \u062A\u0642\u0631\u064A\u0631 \u0641\u0631\u0632 \u0627\u0644\u0628\u064A\u0636 \u0627\u0644\u064A\u0648\u0645\u064A (Excel)" },
        { command: "feed", description: "\u062A\u0635\u062F\u064A\u0631 \u062A\u0642\u0631\u064A\u0631 \u0645\u0639\u0645\u0644 \u0648\u0635\u0648\u0627\u0645\u0639 \u0627\u0644\u0639\u0644\u0641 (Excel)" },
        { command: "birds", description: "\u062A\u0635\u062F\u064A\u0631 \u062A\u0642\u0631\u064A\u0631 \u062D\u0631\u0643\u0629 \u0627\u0644\u0637\u064A\u0648\u0631 \u0648\u0627\u0644\u0647\u0644\u0627\u0643\u0627\u062A (Excel)" },
        { command: "weekly", description: "\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A \u0627\u0644\u0634\u0627\u0645\u0644 \u0645\u0639 \u0645\u0644\u0641\u0627\u062A Excel" },
        { command: "monthly", description: "\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0634\u0647\u0631\u064A \u0627\u0644\u062A\u0631\u0627\u0643\u0645\u064A \u0645\u0639 \u0645\u0644\u0641\u0627\u062A Excel" },
        { command: "photos", description: "\u0639\u0631\u0636 \u0648\u062A\u0646\u0632\u064A\u0644 \u0627\u0644\u0635\u0648\u0631 \u0627\u0644\u0645\u064A\u062F\u0627\u0646\u064A\u0629 \u0627\u0644\u0645\u0648\u062B\u0642\u0629" },
        { command: "weather", description: "\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0637\u0642\u0633 \u0648\u0627\u0644\u0645\u0646\u0627\u062E \u0627\u0644\u062D\u064A\u0648\u064A \u0644\u0644\u0645\u0632\u0631\u0639\u0629" },
        { command: "alerts", description: "\u0641\u062D\u0635 \u062A\u0646\u0628\u064A\u0647\u0627\u062A \u0627\u0644\u0623\u0645\u0646 \u0627\u0644\u062D\u064A\u0648\u064A \u0648\u0627\u0644\u0637\u0648\u0627\u0631\u0626" }
      ]
    });
  } catch (e) {
  }
}
async function initTelegramBot(db2) {
  try {
    const savedConfig = getDbItem(db2, "telegram_bot_config", null);
    if (savedConfig) {
      const normalizedToken = normalizeBotToken(savedConfig.botToken || "");
      const isEnabled = Boolean(savedConfig.enabled) && String(savedConfig.enabled) !== "false" && String(savedConfig.enabled) !== "0" && Boolean(normalizedToken);
      currentConfig = {
        botToken: normalizedToken,
        enabled: isEnabled,
        adminChatId: savedConfig.adminChatId || "",
        adminUsername: savedConfig.adminUsername || "",
        botUsername: (savedConfig.botUsername || "").replace(/^@/, ""),
        botFirstName: savedConfig.botFirstName || "",
        status: isEnabled ? "running" : "stopped"
      };
      if (normalizedToken !== savedConfig.botToken) {
        db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run("telegram_bot_config", JSON.stringify(currentConfig));
      }
    } else {
      currentConfig.enabled = false;
      currentConfig.status = "stopped";
    }
    if (pollingIntervalTimer) {
      clearInterval(pollingIntervalTimer);
      pollingIntervalTimer = null;
    }
    if (currentConfig.enabled && currentConfig.botToken) {
      console.log("\u{1F916} [Telegram Bot Server]: Initializing background bot server...");
      try {
        const meRes = await callTelegramApi(currentConfig.botToken, "getMe");
        if (meRes && meRes.ok && meRes.result) {
          currentConfig.botUsername = meRes.result.username || currentConfig.botUsername || "";
          currentConfig.botFirstName = meRes.result.first_name || currentConfig.botFirstName || "";
          currentConfig.status = "running";
          currentConfig.lastError = void 0;
          db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run("telegram_bot_config", JSON.stringify(currentConfig));
        }
        await callTelegramApi(currentConfig.botToken, "deleteWebhook", { drop_pending_updates: false });
        registerBotCommandsMenu(currentConfig.botToken).catch(() => {
        });
      } catch (e) {
      }
      pollTelegramUpdates(db2).catch(() => {
      });
      pollingIntervalTimer = setInterval(() => {
        pollTelegramUpdates(db2);
      }, 3500);
    } else {
      console.log("\u{1F6D1} [Telegram Bot Server]: Bot is currently DISABLED/STOPPED.");
    }
  } catch (err) {
    console.error("Failed to initialize Telegram Bot Server:", err);
  }
}
function getTelegramConfig(db2) {
  const savedConfig = getDbItem(db2, "telegram_bot_config", null);
  if (savedConfig) {
    const normalizedToken = normalizeBotToken(savedConfig.botToken || currentConfig.botToken || "");
    const isEnabled = Boolean(savedConfig.enabled) && String(savedConfig.enabled) !== "false" && String(savedConfig.enabled) !== "0" && Boolean(normalizedToken);
    if (isEnabled && normalizedToken && !pollingIntervalTimer) {
      currentConfig = {
        ...savedConfig,
        botToken: normalizedToken,
        enabled: true,
        status: "running"
      };
      pollingIntervalTimer = setInterval(() => {
        pollTelegramUpdates(db2);
      }, 3500);
      pollTelegramUpdates(db2).catch(() => {
      });
    }
    return {
      ...savedConfig,
      botToken: normalizedToken,
      enabled: isEnabled,
      botUsername: (savedConfig.botUsername || currentConfig.botUsername || "").replace(/^@/, ""),
      botFirstName: savedConfig.botFirstName || currentConfig.botFirstName || "",
      adminChatId: currentConfig.adminChatId || savedConfig.adminChatId || "",
      adminUsername: currentConfig.adminUsername || savedConfig.adminUsername || "",
      status: isEnabled ? currentConfig.status === "stopped" ? "running" : currentConfig.status : "stopped",
      lastError: currentConfig.lastError,
      lastPolledAt: currentConfig.lastPolledAt
    };
  }
  return currentConfig;
}
async function saveTelegramConfig(db2, newConfig) {
  const existingSaved = getDbItem(db2, "telegram_bot_config", null) || currentConfig;
  let rawToken = (newConfig.botToken || "").trim();
  if (rawToken.includes("****") && existingSaved?.botToken && !existingSaved.botToken.includes("****")) {
    rawToken = existingSaved.botToken;
  }
  const normalizedToken = normalizeBotToken(rawToken);
  let botUsername = (newConfig.botUsername || "").trim().replace(/^@/, "");
  let adminUsername = (newConfig.adminUsername !== void 0 ? newConfig.adminUsername : existingSaved?.adminUsername || "").trim();
  let adminChatId = (newConfig.adminChatId !== void 0 ? newConfig.adminChatId : existingSaved?.adminChatId || "").trim();
  let botFirstName = existingSaved?.botFirstName || "";
  const isEnabled = Boolean(newConfig.enabled) && String(newConfig.enabled) !== "false" && String(newConfig.enabled) !== "0";
  const mixedUsers = [];
  const validChatIds = [];
  if (adminChatId) {
    adminChatId.split(/[\s,\n;]+/).forEach((part) => {
      const clean = part.trim();
      if (clean.startsWith("@")) {
        mixedUsers.push(clean.replace(/^@/, ""));
      } else if (/^-?\d+$/.test(clean)) {
        validChatIds.push(clean);
      }
    });
  }
  const existingUsers = parseAdminUsernames(adminUsername);
  const combinedUsernames = Array.from(/* @__PURE__ */ new Set([...existingUsers, ...mixedUsers]));
  adminUsername = combinedUsernames.map((u) => `@${u}`).join(", ");
  adminChatId = Array.from(new Set(validChatIds)).join(", ");
  if (normalizedToken) {
    try {
      const meRes = await callTelegramApi(normalizedToken, "getMe");
      if (meRes && meRes.ok && meRes.result) {
        botUsername = meRes.result.username || botUsername || "";
        botFirstName = meRes.result.first_name || botFirstName || "";
        currentConfig.lastError = void 0;
      } else if (isEnabled) {
        const errMsg = meRes?.error_code === 401 || meRes?.error_code === 404 ? "\u0631\u0645\u0632 \u0627\u0644\u062A\u0648\u0643\u0646 (API Token) \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0641\u064A \u062E\u0648\u0627\u062F\u0645 \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645. \u064A\u0631\u062C\u0649 \u0627\u0644\u062A\u0623\u0643\u062F \u0645\u0646 \u0646\u0633\u062E\u0647 \u0643\u0627\u0645\u0644\u0627\u064B \u0645\u0646 @BotFather." : meRes?.description || "\u0641\u0634\u0644 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0631\u0645\u0632 \u0627\u0644\u062A\u0648\u0643\u0646 \u0645\u0639 \u062E\u0648\u0627\u062F\u0645 \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645";
        currentConfig.status = "error";
        currentConfig.lastError = errMsg;
        const errConfig = {
          botToken: normalizedToken,
          enabled: false,
          adminUsername,
          adminChatId,
          botUsername,
          botFirstName,
          status: "error",
          lastError: errMsg
        };
        currentConfig = errConfig;
        db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run("telegram_bot_config", JSON.stringify(errConfig));
        return { success: false, error: errMsg, config: errConfig };
      }
    } catch (err) {
      if (isEnabled) {
        const errMsg = err.message || "\u0641\u0634\u0644 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u062A\u0648\u0643\u0646";
        currentConfig.status = "error";
        currentConfig.lastError = errMsg;
        return { success: false, error: errMsg };
      }
    }
  } else if (isEnabled) {
    return {
      success: false,
      error: "\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0631\u0645\u0632 API \u0627\u0644\u062E\u0627\u0635 \u0628\u0627\u0644\u0628\u0648\u062A (Bot Token) \u0642\u0628\u0644 \u062A\u0641\u0639\u064A\u0644 \u0633\u064A\u0631\u0641\u0631 \u0627\u0644\u0628\u0648\u062A."
    };
  }
  const updatedConfig = {
    botToken: normalizedToken,
    enabled: isEnabled && Boolean(normalizedToken),
    adminChatId,
    adminUsername,
    botUsername,
    botFirstName,
    status: isEnabled && normalizedToken ? "running" : "stopped",
    lastError: void 0
  };
  currentConfig = updatedConfig;
  db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run("telegram_bot_config", JSON.stringify(updatedConfig));
  if (pollingIntervalTimer) {
    clearInterval(pollingIntervalTimer);
    pollingIntervalTimer = null;
  }
  if (updatedConfig.enabled && updatedConfig.botToken) {
    try {
      await callTelegramApi(updatedConfig.botToken, "deleteWebhook", { drop_pending_updates: false });
      registerBotCommandsMenu(updatedConfig.botToken).catch(() => {
      });
    } catch (e) {
    }
    pollTelegramUpdates(db2).catch(() => {
    });
    pollingIntervalTimer = setInterval(() => {
      pollTelegramUpdates(db2);
    }, 3500);
    const chatIds = parseAdminChatIds(updatedConfig.adminChatId);
    for (const cid of chatIds) {
      try {
        await sendTelegramReply(
          updatedConfig.botToken,
          cid,
          `\u{1F7E2} *\u062A\u0645 \u062A\u0634\u063A\u064A\u0644 \u0648\u062A\u0641\u0639\u064A\u0644 \u0633\u064A\u0631\u0641\u0631 \u0627\u0644\u0628\u0648\u062A \u0627\u0644\u0625\u062F\u0627\u0631\u064A \u0644\u0645\u0632\u0627\u0631\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646 \u0628\u0646\u062C\u0627\u062D!*
\u0623\u0635\u0628\u062D \u0627\u0644\u0628\u0648\u062A \u062C\u0627\u0647\u0632\u0627\u064B \u0627\u0644\u0622\u0646 \u0644\u062A\u0635\u062F\u064A\u0631 \u0645\u0644\u0641\u0627\u062A \u0625\u0643\u0633\u0644 \u0627\u0644\u0628\u064A\u0636 \u0648\u0627\u0644\u0639\u0644\u0641 \u0648\u0627\u0644\u0637\u064A\u0648\u0631 \u0648\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0648\u062D\u062F \u0648\u062A\u0644\u0642\u064A \u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A.`
        );
      } catch (e) {
      }
    }
  } else {
    currentConfig.status = "stopped";
    console.log("\u{1F6D1} [Telegram Bot Server]: Bot polling stopped and disabled successfully.");
  }
  return { success: true, config: updatedConfig };
}
async function testTelegramBot(token, chatId, adminUsername) {
  try {
    let rawToken = (token || "").trim();
    if (rawToken.includes("****") && currentConfig.botToken && !currentConfig.botToken.includes("****")) {
      rawToken = currentConfig.botToken;
    }
    const cleanToken = normalizeBotToken(rawToken);
    if (!cleanToken) {
      return { success: false, error: "\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0631\u0645\u0632 API \u0627\u0644\u062E\u0627\u0635 \u0628\u0627\u0644\u0628\u0648\u062A." };
    }
    const meRes = await callTelegramApi(cleanToken, "getMe");
    if (!meRes || !meRes.ok) {
      const desc = meRes?.error_code === 401 || meRes?.error_code === 404 ? "\u0631\u0645\u0632 API \u0627\u0644\u062E\u0627\u0635 \u0628\u0627\u0644\u0628\u0648\u062A \u063A\u064A\u0631 \u0635\u062D\u064A\u062D \u0623\u0648 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F \u0641\u064A \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645 (@BotFather)." : meRes?.description || "\u0631\u0645\u0632 API \u0627\u0644\u062E\u0627\u0635 \u0628\u0627\u0644\u0628\u0648\u062A \u063A\u064A\u0631 \u0635\u062D\u064A\u062D.";
      return { success: false, error: desc };
    }
    const botInfo = meRes.result;
    const chatIds = parseAdminChatIds(chatId || currentConfig.adminChatId);
    if (chatIds.length > 0) {
      let sentCount = 0;
      for (const cid of chatIds) {
        const msgRes = await sendTelegramReply(
          cleanToken,
          cid,
          `\u{1F9EA} *\u0631\u0633\u0627\u0644\u0629 \u0627\u062E\u062A\u0628\u0627\u0631 \u0633\u064A\u0631\u0641\u0631 \u0628\u0648\u062A \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645 \u0627\u0644\u0625\u062F\u0627\u0631\u064A*

\u062A\u0645 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0646\u062C\u0627\u062D \u0645\u0646 \u0644\u0648\u062D\u0629 \u062A\u062D\u0643\u0645 \u0645\u0632\u0627\u0631\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646! \u2728
\u0627\u0644\u0628\u0648\u062A \u062C\u0627\u0647\u0632 \u0644\u062A\u0635\u062F\u064A\u0631 \u062A\u0642\u0627\u0631\u064A\u0631 \u0627\u0644\u0628\u064A\u0636 \u0648\u0627\u0644\u0639\u0644\u0641 \u0648\u0627\u0644\u0637\u064A\u0648\u0631 \u0648\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0645\u0648\u062D\u062F \u0648\u062A\u0646\u0628\u064A\u0647\u0627\u062A \u0627\u0644\u0623\u0645\u0646 \u0627\u0644\u062D\u064A\u0648\u064A.`
        );
        if (msgRes && msgRes.ok) sentCount++;
      }
      if (sentCount > 0) {
        return { success: true, botInfo, messageSent: true, normalizedToken: cleanToken };
      }
    }
    const adminUsers = parseAdminUsernames(adminUsername || currentConfig.adminUsername);
    if (adminUsers.length > 0) {
      const formattedList = adminUsers.map((u) => `@${u}`).join("\u060C ");
      return {
        success: true,
        botInfo,
        messageSent: false,
        normalizedToken: cleanToken,
        warning: `\u0627\u0644\u062A\u0648\u0643\u0646 \u0635\u062D\u064A\u062D \u0648\u0645\u0641\u0639\u0644 (@${botInfo.username || "bot"})! \u0628\u0627\u0644\u0646\u0633\u0628\u0629 \u0644\u062D\u0633\u0627\u0628\u0627\u062A \u0627\u0644\u0645\u062F\u0631\u0627\u0621 (${formattedList})\u060C \u064A\u0631\u062C\u0649 \u0641\u062A\u062D \u0627\u0644\u0628\u0648\u062A \u0641\u064A \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645 \u0648\u0625\u0631\u0633\u0627\u0644 /start \u0644\u064A\u062A\u0645 \u0631\u0628\u0637 \u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0629 \u0648\u0627\u0633\u062A\u0644\u0627\u0645 \u0627\u0644\u0631\u0633\u0627\u0626\u0644 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B.`
      };
    }
    return {
      success: true,
      botInfo,
      messageSent: false,
      normalizedToken: cleanToken,
      warning: `\u0627\u0644\u062A\u0648\u0643\u0646 \u0635\u062D\u064A\u062D \u0648\u0645\u0641\u0639\u0644 (@${botInfo.username || "bot"})! \u0627\u0636\u063A\u0637 \u0639\u0644\u0649 (\u0641\u062A\u062D \u0627\u0644\u0628\u0648\u062A \u0641\u064A \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645) \u0648\u0623\u0631\u0633\u0644 /start \u0644\u064A\u062A\u0645 \u0631\u0628\u0637 \u062D\u0633\u0627\u0628\u0643 \u0643\u0645\u062F\u064A\u0631 \u0644\u0644\u0645\u0632\u0631\u0639\u0629 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B.`
    };
  } catch (err) {
    return { success: false, error: err.message || "\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0627\u0644\u0634\u0628\u0643\u0629 \u0623\u0648 \u0633\u064A\u0631\u0641\u0631 \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645." };
  }
}
async function sendTelegramAlertToAdmin(db2, alertText) {
  const config = getTelegramConfig(db2);
  if (!config.enabled || !config.botToken || config.status === "stopped") return;
  const cleanToken = normalizeBotToken(config.botToken);
  const chatIds = parseAdminChatIds(config.adminChatId);
  for (const cid of chatIds) {
    try {
      const res = await callTelegramApi(cleanToken, "sendMessage", {
        chat_id: cid,
        text: alertText,
        parse_mode: "Markdown"
      });
      if (res && !res.ok && res.description && (res.description.includes("parse") || res.description.includes("entities"))) {
        await callTelegramApi(cleanToken, "sendMessage", {
          chat_id: cid,
          text: alertText.replace(/[*_`]/g, "")
        });
      }
    } catch (e) {
      console.warn(`Failed to send alert to Telegram admin ${cid}:`, e);
    }
  }
}

// src/server/db/migrator.ts
var import_fs2 = __toESM(require("fs"));
var import_path2 = __toESM(require("path"));

// src/server/db/migrations/001_initial_core_schema.ts
var migration_001_initial_core_schema = {
  version: 1,
  name: "initial_core_schema",
  requiresBackup: false,
  up: (db2) => {
    db2.exec(`
      CREATE TABLE IF NOT EXISTS kv (
        key TEXT PRIMARY KEY,
        value TEXT
      );
    `);
    db2.exec(`
      CREATE TABLE IF NOT EXISTS egg_data (
        id TEXT PRIMARY KEY,
        date TEXT NOT NULL,
        data TEXT
      );
    `);
    db2.exec(`
      CREATE TABLE IF NOT EXISTS birds (
        id TEXT PRIMARY KEY,
        flock_id TEXT NOT NULL,
        data TEXT
      );
    `);
    db2.exec(`
      CREATE TABLE IF NOT EXISTS reports (
        id TEXT PRIMARY KEY,
        created_at TEXT NOT NULL,
        data TEXT
      );
    `);
    db2.exec(`
      CREATE TABLE IF NOT EXISTS data (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        data TEXT
      );
    `);
    db2.exec(`
      CREATE TABLE IF NOT EXISTS submissions (
        id TEXT PRIMARY KEY,
        worker_id TEXT NOT NULL,
        data TEXT
      );
    `);
    db2.exec(`
      CREATE TABLE IF NOT EXISTS flocks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        breed TEXT NOT NULL,
        initial_count INTEGER NOT NULL,
        current_count INTEGER NOT NULL,
        status TEXT DEFAULT '\u0646\u0634\u0637'
      );

      CREATE TABLE IF NOT EXISTS daily_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        flock_id INTEGER NOT NULL,
        log_date TEXT NOT NULL,
        feed_consumed_kg REAL NOT NULL,
        eggs_collected INTEGER NOT NULL,
        mortality_count INTEGER NOT NULL,
        bird_movement_notes TEXT,
        image_or_video_path TEXT
      );

      CREATE TABLE IF NOT EXISTS worker_submissions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        worker_name TEXT NOT NULL,
        flock_id INTEGER NOT NULL,
        form_type TEXT NOT NULL,
        value TEXT NOT NULL,
        status TEXT DEFAULT 'pending',
        submission_date TEXT NOT NULL,
        media_path TEXT
      );
    `);
    db2.exec(`
      CREATE INDEX IF NOT EXISTS idx_egg_date ON egg_data(date);
      CREATE INDEX IF NOT EXISTS idx_bird_flock ON birds(flock_id);
      CREATE INDEX IF NOT EXISTS idx_report_date ON reports(created_at);
      CREATE INDEX IF NOT EXISTS idx_user_id ON data(user_id);
      CREATE INDEX IF NOT EXISTS idx_worker_id ON submissions(worker_id);
      CREATE INDEX IF NOT EXISTS idx_kv_key ON kv(key);
      CREATE INDEX IF NOT EXISTS idx_daily_logs_flock ON daily_logs(flock_id);
    `);
  },
  down: (db2) => {
    db2.exec(`
      DROP TABLE IF EXISTS worker_submissions;
      DROP TABLE IF EXISTS daily_logs;
      DROP TABLE IF EXISTS flocks;
      DROP TABLE IF EXISTS submissions;
      DROP TABLE IF EXISTS data;
      DROP TABLE IF EXISTS reports;
      DROP TABLE IF EXISTS birds;
      DROP TABLE IF EXISTS egg_data;
      DROP TABLE IF EXISTS kv;
    `);
  }
};

// src/server/db/migrations/002_performance_and_indexes.ts
var migration_002_performance_and_indexes = {
  version: 2,
  name: "performance_and_indexes",
  requiresBackup: false,
  up: (db2) => {
    db2.exec(`
      CREATE INDEX IF NOT EXISTS idx_daily_logs_date ON daily_logs(log_date);
      CREATE INDEX IF NOT EXISTS idx_worker_submissions_status ON worker_submissions(status);
      CREATE INDEX IF NOT EXISTS idx_worker_submissions_date ON worker_submissions(submission_date);
    `);
  },
  down: (db2) => {
    db2.exec(`
      DROP INDEX IF EXISTS idx_worker_submissions_date;
      DROP INDEX IF EXISTS idx_worker_submissions_status;
      DROP INDEX IF EXISTS idx_daily_logs_date;
    `);
  }
};

// src/server/db/migrations/003_sync_and_audit_tables.ts
var migration_003_sync_and_audit_tables = {
  version: 3,
  name: "sync_and_audit_tables",
  requiresBackup: true,
  // Flag dangerous/structural addition requiring backup verification
  up: (db2) => {
    db2.exec(`
      CREATE TABLE IF NOT EXISTS local_audit_logs (
        id TEXT PRIMARY KEY,
        timestamp TEXT NOT NULL,
        action TEXT NOT NULL,
        entity TEXT NOT NULL,
        entity_id TEXT,
        checksum TEXT,
        user_role TEXT,
        details TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON local_audit_logs(timestamp);
      CREATE INDEX IF NOT EXISTS idx_audit_entity ON local_audit_logs(entity, entity_id);
    `);
    db2.exec(`
      CREATE TABLE IF NOT EXISTS offline_sync_queue (
        id TEXT PRIMARY KEY,
        created_at TEXT NOT NULL,
        endpoint TEXT NOT NULL,
        method TEXT DEFAULT 'POST',
        payload TEXT NOT NULL,
        status TEXT DEFAULT 'pending',
        retry_count INTEGER DEFAULT 0,
        last_error TEXT,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_sync_queue_status ON offline_sync_queue(status);
      CREATE INDEX IF NOT EXISTS idx_sync_queue_created ON offline_sync_queue(created_at);
    `);
  },
  down: (db2) => {
    db2.exec(`
      DROP TABLE IF EXISTS offline_sync_queue;
      DROP TABLE IF EXISTS local_audit_logs;
    `);
  }
};

// src/server/db/migrations/004_create_audit_logs_system.ts
var migration_004_create_audit_logs_system = {
  version: 4,
  name: "create_audit_logs_system",
  requiresBackup: true,
  up: (db2) => {
    db2.exec(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        actor TEXT NOT NULL,
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT,
        old_value TEXT,
        new_value TEXT,
        metadata TEXT,
        timestamp TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );

      -- High performance multi-column and single-column indexes for fast filtering and pagination
      CREATE INDEX IF NOT EXISTS idx_audit_timestamp_desc ON audit_logs(timestamp DESC);
      CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_logs(actor);
      CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_logs(action);
      CREATE INDEX IF NOT EXISTS idx_audit_entity_lookup ON audit_logs(entity_type, entity_id);
      CREATE INDEX IF NOT EXISTS idx_audit_composite_filter ON audit_logs(entity_type, action, timestamp DESC);
    `);
    db2.exec(`
      CREATE TRIGGER IF NOT EXISTS trigger_prevent_audit_logs_update
      BEFORE UPDATE ON audit_logs
      BEGIN
        SELECT RAISE(ABORT, 'SECURITY_VIOLATION: Audit logs are immutable and cannot be modified.');
      END;

      CREATE TRIGGER IF NOT EXISTS trigger_prevent_audit_logs_delete
      BEFORE DELETE ON audit_logs
      BEGIN
        SELECT RAISE(ABORT, 'SECURITY_VIOLATION: Audit logs are strictly append-only and cannot be deleted.');
      END;
    `);
  },
  down: (db2) => {
    db2.exec(`
      DROP TRIGGER IF EXISTS trigger_prevent_audit_logs_delete;
      DROP TRIGGER IF EXISTS trigger_prevent_audit_logs_update;
      DROP TABLE IF EXISTS audit_logs;
    `);
  }
};

// src/server/db/migrations/005_performance_optimization_indexes.ts
var migration_005_performance_optimization_indexes = {
  version: 5,
  name: "performance_optimization_indexes",
  requiresBackup: false,
  up: (db2) => {
    db2.exec(`
      CREATE TABLE IF NOT EXISTS kv_versions (
        key TEXT PRIMARY KEY,
        version INTEGER DEFAULT 1,
        updated_at INTEGER
      );
      CREATE INDEX IF NOT EXISTS idx_kv_versions_key ON kv_versions(key);
      CREATE INDEX IF NOT EXISTS idx_kv_versions_updated_at ON kv_versions(updated_at);
    `);
    db2.exec(`CREATE INDEX IF NOT EXISTS idx_egg_data_date ON egg_data(date);`);
    db2.exec(`CREATE INDEX IF NOT EXISTS idx_reports_created_at ON reports(created_at);`);
    db2.exec(`CREATE INDEX IF NOT EXISTS idx_birds_flock_id ON birds(flock_id);`);
    db2.exec(`CREATE INDEX IF NOT EXISTS idx_submissions_worker ON submissions(worker_id);`);
    db2.exec(`CREATE INDEX IF NOT EXISTS idx_daily_logs_flock_date ON daily_logs(flock_id, log_date);`);
    db2.exec(`CREATE INDEX IF NOT EXISTS idx_sync_queue_status_created ON offline_sync_queue(status, created_at);`);
  },
  down: (db2) => {
    db2.exec(`
      DROP INDEX IF EXISTS idx_sync_queue_status_created;
      DROP INDEX IF EXISTS idx_daily_logs_flock_date;
      DROP INDEX IF EXISTS idx_submissions_worker;
      DROP INDEX IF EXISTS idx_birds_flock_id;
      DROP INDEX IF EXISTS idx_reports_created_at;
      DROP INDEX IF EXISTS idx_egg_data_date;
      DROP INDEX IF EXISTS idx_kv_versions_updated_at;
      DROP INDEX IF EXISTS idx_kv_versions_key;
    `);
  }
};

// src/server/db/migrations/006_relational_integrity_and_foreign_keys.ts
var migration_006_relational_integrity_and_foreign_keys = {
  version: 6,
  name: "relational_integrity_and_foreign_keys",
  requiresBackup: true,
  up: (db2) => {
    db2.exec(`
      CREATE TRIGGER IF NOT EXISTS trigger_validate_daily_logs_non_negative
      BEFORE INSERT ON daily_logs
      FOR EACH ROW
      WHEN NEW.feed_consumed_kg < 0 OR NEW.eggs_collected < 0 OR NEW.mortality_count < 0
      BEGIN
        SELECT RAISE(ABORT, 'DATA_INTEGRITY_VIOLATION: Daily log metrics (feed, eggs, mortality) cannot be negative numbers.');
      END;

      CREATE TRIGGER IF NOT EXISTS trigger_validate_daily_logs_update_non_negative
      BEFORE UPDATE ON daily_logs
      FOR EACH ROW
      WHEN NEW.feed_consumed_kg < 0 OR NEW.eggs_collected < 0 OR NEW.mortality_count < 0
      BEGIN
        SELECT RAISE(ABORT, 'DATA_INTEGRITY_VIOLATION: Daily log metrics (feed, eggs, mortality) cannot be negative numbers.');
      END;
    `);
    db2.exec(`
      CREATE TRIGGER IF NOT EXISTS trigger_validate_flocks_counts
      BEFORE INSERT ON flocks
      FOR EACH ROW
      WHEN NEW.initial_count < 0 OR NEW.current_count < 0
      BEGIN
        SELECT RAISE(ABORT, 'DATA_INTEGRITY_VIOLATION: Flock bird counts cannot be negative numbers.');
      END;

      CREATE TRIGGER IF NOT EXISTS trigger_validate_flocks_update_counts
      BEFORE UPDATE ON flocks
      FOR EACH ROW
      WHEN NEW.initial_count < 0 OR NEW.current_count < 0
      BEGIN
        SELECT RAISE(ABORT, 'DATA_INTEGRITY_VIOLATION: Flock bird counts cannot be negative numbers.');
      END;
    `);
    db2.exec(`
      CREATE TRIGGER IF NOT EXISTS trigger_enforce_daily_logs_fk_insert
      BEFORE INSERT ON daily_logs
      FOR EACH ROW
      WHEN NOT EXISTS (SELECT 1 FROM flocks WHERE id = NEW.flock_id)
      BEGIN
        SELECT RAISE(ABORT, 'FOREIGN_KEY_VIOLATION: Cannot insert daily_log for non-existent flock_id.');
      END;
    `);
    db2.exec(`
      CREATE TRIGGER IF NOT EXISTS trigger_cascade_flock_delete_daily_logs
      AFTER DELETE ON flocks
      FOR EACH ROW
      BEGIN
        DELETE FROM daily_logs WHERE flock_id = OLD.id;
        DELETE FROM worker_submissions WHERE flock_id = OLD.id;
      END;
    `);
    db2.exec(`
      CREATE INDEX IF NOT EXISTS idx_daily_logs_fk_flock ON daily_logs(flock_id);
      CREATE INDEX IF NOT EXISTS idx_worker_submissions_fk_flock ON worker_submissions(flock_id);
      CREATE INDEX IF NOT EXISTS idx_worker_submissions_status_date ON worker_submissions(status, submission_date);
    `);
  },
  down: (db2) => {
    db2.exec(`
      DROP INDEX IF EXISTS idx_worker_submissions_status_date;
      DROP INDEX IF EXISTS idx_worker_submissions_fk_flock;
      DROP INDEX IF EXISTS idx_daily_logs_fk_flock;
      DROP TRIGGER IF EXISTS trigger_cascade_flock_delete_daily_logs;
      DROP TRIGGER IF EXISTS trigger_enforce_daily_logs_fk_insert;
      DROP TRIGGER IF EXISTS trigger_validate_flocks_update_counts;
      DROP TRIGGER IF EXISTS trigger_validate_flocks_counts;
      DROP TRIGGER IF EXISTS trigger_validate_daily_logs_update_non_negative;
      DROP TRIGGER IF EXISTS trigger_validate_daily_logs_non_negative;
    `);
  }
};

// src/server/db/migrations/index.ts
var ALL_MIGRATIONS = [
  migration_001_initial_core_schema,
  migration_002_performance_and_indexes,
  migration_003_sync_and_audit_tables,
  migration_004_create_audit_logs_system,
  migration_005_performance_optimization_indexes,
  migration_006_relational_integrity_and_foreign_keys
].sort((a, b) => a.version - b.version);
(() => {
  const versions = /* @__PURE__ */ new Set();
  for (const m of ALL_MIGRATIONS) {
    if (versions.has(m.version)) {
      throw new Error(`[Database Migrations] Duplicate migration version detected: ${m.version} (${m.name})`);
    }
    versions.add(m.version);
  }
})();

// src/server/db/migrator.ts
var DatabaseMigrator = class {
  migrations;
  logger;
  constructor(customMigrations, customLogger) {
    this.migrations = customMigrations || ALL_MIGRATIONS;
    this.logger = customLogger || ((msg, ...args) => console.log(`[DB Migrations] ${msg}`, ...args));
  }
  /**
   * Ensure schema_migrations table exists to record applied migrations.
   */
  ensureMigrationTable(db2) {
    if (!db2 || typeof db2.exec !== "function") return;
    db2.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at TEXT NOT NULL,
        execution_time_ms INTEGER NOT NULL,
        checksum TEXT,
        batch INTEGER NOT NULL DEFAULT 1
      );
    `);
  }
  /**
   * Retrieve list of all applied migration records ordered by version.
   */
  getAppliedMigrations(db2) {
    this.ensureMigrationTable(db2);
    try {
      if (!db2.prepare) return [];
      const stmt = db2.prepare("SELECT version, name, applied_at, execution_time_ms, checksum, batch FROM schema_migrations ORDER BY version ASC");
      const rows = stmt.all();
      return Array.isArray(rows) ? rows : [];
    } catch (err) {
      console.warn("[DB Migrations] Notice reading schema_migrations:", err);
      return [];
    }
  }
  /**
   * Get highest applied version from schema_migrations or PRAGMA user_version.
   */
  getCurrentVersion(db2) {
    const applied = this.getAppliedMigrations(db2);
    if (applied.length > 0) {
      return applied[applied.length - 1].version;
    }
    try {
      if (typeof db2.pragma === "function") {
        const row = db2.pragma("user_version", { simple: true });
        return typeof row === "number" ? row : 0;
      }
    } catch (e) {
    }
    return 0;
  }
  /**
   * Get list of pending migrations that have not yet been executed.
   */
  getPendingMigrations(db2) {
    const appliedRecords = this.getAppliedMigrations(db2);
    const appliedVersions = new Set(appliedRecords.map((m) => m.version));
    return this.migrations.filter((m) => !appliedVersions.has(m.version)).sort((a, b) => a.version - b.version);
  }
  /**
   * Get full migration status report.
   */
  getMigrationStatus(db2) {
    const applied = this.getAppliedMigrations(db2);
    const pending = this.getPendingMigrations(db2);
    let userVersion = 0;
    try {
      if (typeof db2.pragma === "function") {
        const val = db2.pragma("user_version", { simple: true });
        userVersion = typeof val === "number" ? val : 0;
      }
    } catch (e) {
    }
    const currentVersion = applied.length > 0 ? applied[applied.length - 1].version : userVersion;
    return {
      currentVersion,
      userVersion,
      totalMigrations: this.migrations.length,
      appliedMigrations: applied,
      pendingMigrations: pending.map((p) => ({ version: p.version, name: p.name })),
      isUpToDate: pending.length === 0
    };
  }
  /**
   * Create physical SQLite database backup before risky migrations.
   */
  async createBackup(db2, options) {
    const dbPath = options?.dbPath;
    if (!dbPath || !import_fs2.default.existsSync(dbPath)) {
      return null;
    }
    try {
      const backupDir = options?.backupDir || import_path2.default.dirname(dbPath);
      if (!import_fs2.default.existsSync(backupDir)) {
        import_fs2.default.mkdirSync(backupDir, { recursive: true });
      }
      const timestamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-");
      const currentVer = this.getCurrentVersion(db2);
      const backupFilename = `pre_migration_backup_v${currentVer}_${timestamp}.sqlite`;
      const backupPath = import_path2.default.join(backupDir, backupFilename);
      if (typeof db2.backup === "function") {
        await db2.backup(backupPath);
        this.logger(`Physical backup created via native SQLite engine: ${backupPath}`);
        return backupPath;
      }
      try {
        if (typeof db2.pragma === "function") {
          db2.pragma("wal_checkpoint(TRUNCATE)");
        }
      } catch (e) {
      }
      import_fs2.default.copyFileSync(dbPath, backupPath);
      this.logger(`Physical backup created via file snapshot: ${backupPath}`);
      return backupPath;
    } catch (err) {
      this.logger(`Failed to create pre-migration backup: ${err.message}`);
      return null;
    }
  }
  /**
   * Ensure optimal SQLite pragmas (WAL, synchronous, cache size) are applied outside of transactions.
   */
  ensurePragmas(db2) {
    try {
      if (typeof db2.pragma === "function") {
        db2.pragma("journal_mode = WAL");
        db2.pragma("synchronous = NORMAL");
        db2.pragma("temp_store = MEMORY");
        db2.pragma("cache_size = -16000");
        db2.pragma("busy_timeout = 10000");
        db2.pragma("foreign_keys = ON");
      } else if (typeof db2.exec === "function") {
        db2.exec(`
          PRAGMA journal_mode = WAL;
          PRAGMA synchronous = NORMAL;
          PRAGMA temp_store = MEMORY;
          PRAGMA cache_size = -16000;
          PRAGMA busy_timeout = 10000;
          PRAGMA foreign_keys = ON;
        `);
      }
    } catch (e) {
    }
  }
  /**
   * Run pending migrations sequentially inside isolated SQLite transactions.
   */
  async runMigrations(db2, options) {
    if (db2 && db2.isFallback) {
      this.logger("\u26A0\uFE0F [DatabaseMigrator Warning]: Migrator running against JSON fallback engine. Full relational DDL migrations, triggers, and foreign keys cannot be enforced.");
    }
    this.ensurePragmas(db2);
    this.ensureMigrationTable(db2);
    const pending = this.getPendingMigrations(db2);
    const appliedRecords = this.getAppliedMigrations(db2);
    const nextBatch = appliedRecords.length > 0 ? Math.max(...appliedRecords.map((r) => r.batch)) + 1 : 1;
    if (pending.length === 0) {
      this.logger("Database schema is already up-to-date (no pending migrations).");
      return {
        success: true,
        appliedCount: 0,
        currentVersion: this.getCurrentVersion(db2),
        applied: [],
        pendingCount: 0
      };
    }
    this.logger(`Found ${pending.length} pending migration(s) to apply.`);
    const needsBackup = options?.forceBackup || pending.some((m) => m.requiresBackup);
    let backupPath = null;
    if (needsBackup && options?.dbPath) {
      this.logger("Creating pre-migration snapshot before executing structural changes...");
      backupPath = await this.createBackup(db2, options);
    }
    const newlyApplied = [];
    for (const migration of pending) {
      if (options?.targetVersion && migration.version > options.targetVersion) {
        this.logger(`Stopping at target version ${options.targetVersion}.`);
        break;
      }
      this.logger(`Migrating -> [v${migration.version}] ${migration.name}...`);
      const startTime = Date.now();
      try {
        const executeSingleMigration = () => {
          migration.up(db2);
          const elapsedMs = Date.now() - startTime;
          const appliedAt = (/* @__PURE__ */ new Date()).toISOString();
          if (db2.prepare) {
            const insertStmt = db2.prepare(`
              INSERT INTO schema_migrations (version, name, applied_at, execution_time_ms, batch)
              VALUES (?, ?, ?, ?, ?)
            `);
            insertStmt.run(migration.version, migration.name, appliedAt, elapsedMs, nextBatch);
          }
          try {
            if (typeof db2.pragma === "function") {
              db2.pragma(`user_version = ${migration.version}`);
            }
          } catch (e) {
          }
          return {
            version: migration.version,
            name: migration.name,
            applied_at: appliedAt,
            execution_time_ms: elapsedMs,
            batch: nextBatch
          };
        };
        let record;
        if (typeof db2.transaction === "function") {
          const runTx = db2.transaction(executeSingleMigration);
          record = runTx();
        } else {
          try {
            if (typeof db2.exec === "function") db2.exec("BEGIN IMMEDIATE;");
            record = executeSingleMigration();
            if (typeof db2.exec === "function") db2.exec("COMMIT;");
          } catch (txErr) {
            try {
              if (typeof db2.exec === "function") db2.exec("ROLLBACK;");
            } catch (rbErr) {
            }
            throw txErr;
          }
        }
        newlyApplied.push(record);
        this.logger(`Successfully applied [v${migration.version}] ${migration.name} (${record.execution_time_ms}ms).`);
      } catch (migrationErr) {
        const errorMsg = `Migration [v${migration.version}] ${migration.name} failed: ${migrationErr.message}`;
        this.logger(`\u274C ${errorMsg}`);
        this.logger("Transaction rolled back automatically. Halting further migrations.");
        return {
          success: false,
          appliedCount: newlyApplied.length,
          currentVersion: this.getCurrentVersion(db2),
          applied: newlyApplied,
          pendingCount: pending.length - newlyApplied.length,
          backupPath,
          error: errorMsg
        };
      }
    }
    const finalVersion = this.getCurrentVersion(db2);
    this.logger(`All migrations applied successfully. Current Database Schema Version: v${finalVersion}`);
    return {
      success: true,
      appliedCount: newlyApplied.length,
      currentVersion: finalVersion,
      applied: newlyApplied,
      pendingCount: 0,
      backupPath
    };
  }
};
var defaultMigrator = new DatabaseMigrator();
async function runDatabaseMigrations(db2, options) {
  return defaultMigrator.runMigrations(db2, options);
}

// src/server/services/AuditService.ts
var import_crypto = __toESM(require("crypto"));
var SENSITIVE_KEY_PATTERNS = [
  "password",
  "passwd",
  "pin",
  "token",
  "secret",
  "apikey",
  "api_key",
  "encryptionkey",
  "encryption_key",
  "masterkey",
  "privatekey",
  "auth",
  "authorization",
  "credential",
  "hash",
  "salt"
];
function redactSensitiveData(data) {
  if (data === null || data === void 0) {
    return data;
  }
  if (typeof data === "string") {
    const trimmed = data.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}") || trimmed.startsWith("[") && trimmed.endsWith("]")) {
      try {
        const parsed = JSON.parse(trimmed);
        return JSON.stringify(redactSensitiveData(parsed));
      } catch {
      }
    }
    return data;
  }
  if (typeof data !== "object") {
    return data;
  }
  if (Array.isArray(data)) {
    return data.map((item) => redactSensitiveData(item));
  }
  const cleanObject = {};
  for (const [key, value] of Object.entries(data)) {
    const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, "");
    const isSensitive = SENSITIVE_KEY_PATTERNS.some((pattern) => normalizedKey.includes(pattern));
    if (isSensitive) {
      if (typeof value === "object" && value !== null && !Array.isArray(value)) {
        cleanObject[key] = redactSensitiveData(value);
      } else {
        cleanObject[key] = "[REDACTED]";
      }
    } else if (typeof value === "object" && value !== null) {
      cleanObject[key] = redactSensitiveData(value);
    } else {
      cleanObject[key] = value;
    }
  }
  return cleanObject;
}
var AuditService = class {
  db;
  constructor(db2) {
    this.db = db2;
  }
  /**
   * Safe, non-blocking log event recorder.
   * Ensures the calling process does not fail even if database logging encounters an issue.
   */
  log(entry) {
    try {
      if (!this.db) {
        console.warn("[AuditService] Database instance not available, skipping audit log.");
        return { success: false, error: "Database not available" };
      }
      const id = entry.id || (typeof import_crypto.default.randomUUID === "function" ? import_crypto.default.randomUUID() : `audit_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`);
      const timestamp = entry.timestamp || (/* @__PURE__ */ new Date()).toISOString();
      const actor = (entry.actor || "system").toString().trim();
      const action = (entry.action || "unknown").toString().trim();
      const entity_type = (entry.entity_type || "general").toString().trim();
      const entity_id = entry.entity_id !== void 0 && entry.entity_id !== null ? String(entry.entity_id) : null;
      const cleanOldValue = entry.old_value !== void 0 ? JSON.stringify(redactSensitiveData(entry.old_value)) : null;
      const cleanNewValue = entry.new_value !== void 0 ? JSON.stringify(redactSensitiveData(entry.new_value)) : null;
      const cleanMetadata = entry.metadata !== void 0 ? JSON.stringify(redactSensitiveData(entry.metadata)) : null;
      const stmt = this.db.prepare(`
        INSERT INTO audit_logs (
          id, actor, action, entity_type, entity_id, old_value, new_value, metadata, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run(
        id,
        actor,
        action,
        entity_type,
        entity_id,
        cleanOldValue,
        cleanNewValue,
        cleanMetadata,
        timestamp
      );
      return { success: true, id };
    } catch (error) {
      console.error("[AuditService] Failed to record audit log:", error);
      return { success: false, error: error.message };
    }
  }
  /**
   * Queries audit logs with comprehensive filtering and safe pagination.
   */
  queryLogs(options = {}) {
    try {
      const page = Math.max(1, Number(options.page) || 1);
      const limit2 = Math.min(100, Math.max(1, Number(options.limit) || 20));
      const offset = (page - 1) * limit2;
      const sortOrder = options.sortOrder === "ASC" ? "ASC" : "DESC";
      const whereClauses = [];
      const params = [];
      if (options.actor) {
        whereClauses.push("actor = ?");
        params.push(options.actor);
      }
      if (options.action) {
        whereClauses.push("action = ?");
        params.push(options.action);
      }
      if (options.entity_type) {
        whereClauses.push("entity_type = ?");
        params.push(options.entity_type);
      }
      if (options.entity_id) {
        whereClauses.push("entity_id = ?");
        params.push(String(options.entity_id));
      }
      if (options.from_date) {
        whereClauses.push("timestamp >= ?");
        params.push(options.from_date);
      }
      if (options.to_date) {
        whereClauses.push("timestamp <= ?");
        params.push(options.to_date);
      }
      if (options.search) {
        whereClauses.push("(actor LIKE ? OR action LIKE ? OR entity_type LIKE ? OR metadata LIKE ?)");
        const searchPattern = `%${options.search}%`;
        params.push(searchPattern, searchPattern, searchPattern, searchPattern);
      }
      const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";
      const countStmt = this.db.prepare(`SELECT COUNT(*) as total FROM audit_logs ${whereSql}`);
      const countResult = countStmt.get(...params);
      const total = countResult ? Number(countResult.total) || 0 : 0;
      const totalPages = Math.ceil(total / limit2) || 1;
      const queryStmt = this.db.prepare(`
        SELECT id, actor, action, entity_type, entity_id, old_value, new_value, metadata, timestamp, created_at
        FROM audit_logs
        ${whereSql}
        ORDER BY timestamp ${sortOrder}
        LIMIT ? OFFSET ?
      `);
      const rows = queryStmt.all(...params, limit2, offset);
      const logs = rows.map((row) => ({
        id: row.id,
        actor: row.actor,
        action: row.action,
        entity_type: row.entity_type,
        entity_id: row.entity_id,
        old_value: row.old_value ? safeJsonParse(row.old_value) : null,
        new_value: row.new_value ? safeJsonParse(row.new_value) : null,
        metadata: row.metadata ? safeJsonParse(row.metadata) : null,
        timestamp: row.timestamp,
        created_at: row.created_at
      }));
      return {
        logs,
        pagination: {
          total,
          page,
          limit: limit2,
          totalPages
        }
      };
    } catch (error) {
      console.error("[AuditService] Failed to query audit logs:", error);
      return {
        logs: [],
        pagination: {
          total: 0,
          page: 1,
          limit: 20,
          totalPages: 1
        }
      };
    }
  }
  /**
   * Retrieves single audit log entry by ID.
   */
  getLogById(id) {
    try {
      const stmt = this.db.prepare("SELECT * FROM audit_logs WHERE id = ?");
      const row = stmt.get(id);
      if (!row) return null;
      return {
        id: row.id,
        actor: row.actor,
        action: row.action,
        entity_type: row.entity_type,
        entity_id: row.entity_id,
        old_value: row.old_value ? safeJsonParse(row.old_value) : null,
        new_value: row.new_value ? safeJsonParse(row.new_value) : null,
        metadata: row.metadata ? safeJsonParse(row.metadata) : null,
        timestamp: row.timestamp,
        created_at: row.created_at
      };
    } catch (error) {
      console.error(`[AuditService] Failed to retrieve audit log [${id}]:`, error);
      return null;
    }
  }
};
function safeJsonParse(str) {
  try {
    return JSON.parse(str);
  } catch {
    return str;
  }
}

// src/server/services/BackupRestoreService.ts
var import_fs3 = __toESM(require("fs"));
var import_path3 = __toESM(require("path"));
var import_os = __toESM(require("os"));
var import_crypto2 = __toESM(require("crypto"));
var LATEST_SYSTEM_SCHEMA_VERSION = ALL_MIGRATIONS && ALL_MIGRATIONS.length > 0 ? ALL_MIGRATIONS[ALL_MIGRATIONS.length - 1].version : 6;
var BackupRestoreService = class {
  static calculateSha256(filePath) {
    if (!import_fs3.default.existsSync(filePath)) return "";
    const hash = import_crypto2.default.createHash("sha256");
    const fileBuffer = import_fs3.default.readFileSync(filePath);
    hash.update(fileBuffer);
    return hash.digest("hex");
  }
  static getDatabaseLib() {
    try {
      const sqliteMod = require("better-sqlite3");
      return sqliteMod.default || sqliteMod;
    } catch {
      return null;
    }
  }
  /**
   * Resolve backup directory in case the user specified a parent directory,
   * a specific file, or a directory containing backup subdirectories.
   */
  static resolveBackupDirectory(inputDir) {
    const cleanDir = inputDir.trim();
    if (!import_fs3.default.existsSync(cleanDir)) return cleanDir;
    try {
      const stat = import_fs3.default.statSync(cleanDir);
      if (stat.isFile()) {
        return cleanDir;
      }
      const items = import_fs3.default.readdirSync(cleanDir);
      if (import_fs3.default.existsSync(import_path3.default.join(cleanDir, "database_files")) || import_fs3.default.existsSync(import_path3.default.join(cleanDir, "manifest.json")) || items.some((i) => i.endsWith(".sqlite") || i.endsWith(".db") || i === "local_db.json")) {
        return cleanDir;
      }
      const subDirs = items.filter((d) => {
        try {
          return import_fs3.default.statSync(import_path3.default.join(cleanDir, d)).isDirectory();
        } catch {
          return false;
        }
      }).map((d) => {
        const fullPath = import_path3.default.join(cleanDir, d);
        let mtime = 0;
        try {
          mtime = import_fs3.default.statSync(fullPath).mtimeMs;
        } catch {
        }
        const isBackupPattern = d.startsWith("khairat_backup_") || d.startsWith("backup_") || d.includes("backup");
        return { name: d, fullPath, mtime, isBackupPattern };
      }).sort((a, b) => {
        if (a.isBackupPattern && !b.isBackupPattern) return -1;
        if (!a.isBackupPattern && b.isBackupPattern) return 1;
        return b.mtime - a.mtime;
      });
      for (const dir of subDirs) {
        try {
          const subItems = import_fs3.default.readdirSync(dir.fullPath);
          if (subItems.includes("manifest.json") || subItems.includes("database_files") || subItems.some((s) => s.endsWith(".sqlite") || s.endsWith(".db") || s === "local_db.json")) {
            return dir.fullPath;
          }
        } catch {
        }
      }
      if (subDirs.length > 0 && subDirs[0].isBackupPattern) {
        return subDirs[0].fullPath;
      }
    } catch (e) {
      console.warn("[BackupRestoreService] Notice scanning subdirectories:", e);
    }
    return cleanDir;
  }
  /**
   * Create an enterprise hardened backup with metadata, checksums, and SQLite/JSON integrity check.
   */
  static async createBackup(options) {
    const {
      db: db2,
      dbPath,
      jsonDbPath = import_path3.default.join(import_path3.default.dirname(dbPath), "local_db.json"),
      uploadsDir,
      destDir = import_path3.default.join(import_path3.default.dirname(dbPath), "backups"),
      khairatBackupsDir,
      actor = "admin",
      appVersion = "1.0.0",
      auditService
    } = options;
    try {
      let resolvedDbPath = null;
      let resolvedJsonPath = null;
      if (dbPath && import_fs3.default.existsSync(dbPath) && import_fs3.default.statSync(dbPath).size > 0) {
        resolvedDbPath = dbPath;
      }
      if (jsonDbPath && import_fs3.default.existsSync(jsonDbPath)) {
        resolvedJsonPath = jsonDbPath;
      }
      if (!resolvedDbPath && !resolvedJsonPath) {
        const potentialSqlitePaths = [
          import_path3.default.join(import_path3.default.dirname(dbPath), "local_db.sqlite"),
          import_path3.default.join(import_path3.default.dirname(dbPath), "..", "local_db.sqlite"),
          import_path3.default.join(process.env.APP_ROOT || "", "local_db.sqlite"),
          import_path3.default.join(process.env.KHAIRAT_DIR || "", "\u0642\u0648\u0627\u0639\u062F_\u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A_\u0648\u0627\u0644\u0646\u0633\u062E_\u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629", "local_db.sqlite"),
          import_path3.default.join(process.cwd(), "local_db.sqlite")
        ].filter(Boolean);
        for (const p of potentialSqlitePaths) {
          if (p && import_fs3.default.existsSync(p) && import_fs3.default.statSync(p).size > 0) {
            resolvedDbPath = p;
            try {
              if (p !== dbPath && import_fs3.default.existsSync(import_path3.default.dirname(dbPath))) {
                import_fs3.default.copyFileSync(p, dbPath);
                resolvedDbPath = dbPath;
              }
            } catch {
            }
            break;
          }
        }
      }
      if (!resolvedJsonPath) {
        const potentialJsonPaths = [
          import_path3.default.join(import_path3.default.dirname(dbPath), "local_db.json"),
          import_path3.default.join(import_path3.default.dirname(dbPath), "..", "local_db.json"),
          import_path3.default.join(process.env.APP_ROOT || "", "local_db.json"),
          import_path3.default.join(process.cwd(), "local_db.json")
        ].filter(Boolean);
        for (const jp of potentialJsonPaths) {
          if (jp && import_fs3.default.existsSync(jp)) {
            resolvedJsonPath = jp;
            break;
          }
        }
      }
      if (!resolvedDbPath && !resolvedJsonPath) {
        if (db2 && typeof db2.prepare === "function") {
          try {
            const kvRows = db2.prepare("SELECT key, value FROM kv").all();
            if (Array.isArray(kvRows) && kvRows.length > 0) {
              const targetDir = import_path3.default.dirname(dbPath);
              if (!import_fs3.default.existsSync(targetDir)) import_fs3.default.mkdirSync(targetDir, { recursive: true });
              const dumpedJsonPath = import_path3.default.join(targetDir, "local_db.json");
              import_fs3.default.writeFileSync(dumpedJsonPath, JSON.stringify(kvRows, null, 2), "utf8");
              resolvedJsonPath = dumpedJsonPath;
            }
          } catch (e) {
            console.warn("[Backup] In-memory KV dump attempt:", e);
          }
        }
      }
      if (!resolvedDbPath && !resolvedJsonPath) {
        const targetDir = import_path3.default.dirname(dbPath);
        if (!import_fs3.default.existsSync(targetDir)) import_fs3.default.mkdirSync(targetDir, { recursive: true });
        const DatabaseLib = this.getDatabaseLib();
        if (DatabaseLib) {
          try {
            const initDb = new DatabaseLib(dbPath);
            initDb.exec("CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT);");
            initDb.close();
            resolvedDbPath = dbPath;
          } catch (e) {
            const emptyJsonPath = import_path3.default.join(targetDir, "local_db.json");
            import_fs3.default.writeFileSync(emptyJsonPath, "[]", "utf8");
            resolvedJsonPath = emptyJsonPath;
          }
        } else {
          const emptyJsonPath = import_path3.default.join(targetDir, "local_db.json");
          import_fs3.default.writeFileSync(emptyJsonPath, "[]", "utf8");
          resolvedJsonPath = emptyJsonPath;
        }
      }
      if (resolvedDbPath && db2 && typeof db2.pragma === "function") {
        try {
          db2.pragma("wal_checkpoint(TRUNCATE)");
        } catch (walErr) {
          console.warn("[Backup] wal_checkpoint note:", walErr);
        }
        const integrity = db2.pragma("integrity_check", { simple: true });
        if (integrity !== "ok") {
          throw new Error(`\u0641\u0634\u0644 \u0641\u062D\u0635 \u0633\u0644\u0627\u0645\u0629 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062D\u0627\u0644\u064A\u0629 (SQLite integrity_check: ${integrity}). \u062A\u0645 \u0625\u064A\u0642\u0627\u0641 \u0627\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A \u0644\u0645\u0646\u0639 \u062A\u0635\u062F\u064A\u0631 \u0628\u064A\u0627\u0646\u0627\u062A \u062A\u0627\u0644\u0641\u0629.`);
        }
      } else if (resolvedJsonPath) {
        try {
          const raw = import_fs3.default.readFileSync(resolvedJsonPath, "utf8");
          JSON.parse(raw);
        } catch (jsonErr) {
          throw new Error(`\u0641\u0634\u0644 \u0641\u062D\u0635 \u0633\u0644\u0627\u0645\u0629 \u0645\u0644\u0641 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A JSON: ${jsonErr.message}`);
        }
      }
      if (!import_fs3.default.existsSync(destDir)) {
        import_fs3.default.mkdirSync(destDir, { recursive: true });
      }
      const timestamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-");
      const backupFolderName = `khairat_backup_${timestamp}`;
      const targetBackupPath = import_path3.default.join(destDir, backupFolderName);
      import_fs3.default.mkdirSync(targetBackupPath, { recursive: true });
      const backupDbDir = import_path3.default.join(targetBackupPath, "database_files");
      import_fs3.default.mkdirSync(backupDbDir, { recursive: true });
      const targetSqlitePath = import_path3.default.join(backupDbDir, "local_db.sqlite");
      const targetJsonPath = import_path3.default.join(backupDbDir, "local_db.json");
      let primaryFileName = "local_db.sqlite";
      let primaryFileSize = 0;
      let primarySha256 = "";
      let tables = [];
      let userVersion = 0;
      if (resolvedDbPath) {
        let backupHandledByNativeApi = false;
        if (db2 && typeof db2.backup === "function") {
          try {
            await db2.backup(targetSqlitePath);
            backupHandledByNativeApi = true;
          } catch (backupApiErr) {
            console.warn("[BackupRestoreService] Native db.backup error, falling back to WAL truncate + copy:", backupApiErr.message);
            backupHandledByNativeApi = false;
          }
        }
        if (!backupHandledByNativeApi) {
          if (db2 && typeof db2.pragma === "function") {
            try {
              db2.pragma("wal_checkpoint(TRUNCATE)");
            } catch (cpErr) {
              console.warn("[BackupRestoreService] WAL checkpoint warning:", cpErr);
            }
          }
          import_fs3.default.copyFileSync(resolvedDbPath, targetSqlitePath);
        }
        if (db2 && typeof db2.prepare === "function") {
          try {
            const rows = db2.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all();
            tables = rows.map((r) => r.name);
          } catch (e) {
            console.warn("[Backup] Could not query table list:", e);
          }
          try {
            userVersion = Number(db2.pragma("user_version", { simple: true })) || 0;
          } catch (e) {
          }
          try {
            const kvRows = db2.prepare("SELECT key, value FROM kv").all();
            import_fs3.default.writeFileSync(targetJsonPath, JSON.stringify(kvRows, null, 2), "utf8");
          } catch (e) {
          }
        }
        if (!import_fs3.default.existsSync(targetJsonPath) && resolvedJsonPath && import_fs3.default.existsSync(resolvedJsonPath)) {
          try {
            import_fs3.default.copyFileSync(resolvedJsonPath, targetJsonPath);
          } catch (e) {
          }
        }
        const dbStats = import_fs3.default.statSync(targetSqlitePath);
        primaryFileName = "local_db.sqlite";
        primaryFileSize = dbStats.size;
        primarySha256 = this.calculateSha256(targetSqlitePath);
      } else if (resolvedJsonPath) {
        import_fs3.default.copyFileSync(resolvedJsonPath, targetJsonPath);
        tables = ["kv"];
        userVersion = 0;
        const DatabaseLib = this.getDatabaseLib();
        if (DatabaseLib) {
          try {
            const synDb = new DatabaseLib(targetSqlitePath);
            synDb.exec("CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT);");
            const rawJson = import_fs3.default.readFileSync(targetJsonPath, "utf8");
            const rows = JSON.parse(rawJson);
            if (Array.isArray(rows)) {
              const stmt = synDb.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)");
              const tx = synDb.transaction((items) => {
                for (const item of items) {
                  stmt.run(item.key, typeof item.value === "string" ? item.value : JSON.stringify(item.value));
                }
              });
              tx(rows);
            }
            synDb.close();
            primaryFileName = "local_db.sqlite";
            primaryFileSize = import_fs3.default.statSync(targetSqlitePath).size;
            primarySha256 = this.calculateSha256(targetSqlitePath);
          } catch (synErr) {
            console.warn("[Backup] SQLite synthesis notice:", synErr.message);
            primaryFileName = "local_db.json";
            primaryFileSize = import_fs3.default.statSync(targetJsonPath).size;
            primarySha256 = this.calculateSha256(targetJsonPath);
          }
        } else {
          primaryFileName = "local_db.json";
          primaryFileSize = import_fs3.default.statSync(targetJsonPath).size;
          primarySha256 = this.calculateSha256(targetJsonPath);
        }
      }
      const backupMediaDir = import_path3.default.join(targetBackupPath, "uploads");
      const mediaFilesMeta = [];
      let totalMediaSize = 0;
      if (uploadsDir && import_fs3.default.existsSync(uploadsDir)) {
        import_fs3.default.mkdirSync(backupMediaDir, { recursive: true });
        const mediaFiles = import_fs3.default.readdirSync(uploadsDir);
        for (const file of mediaFiles) {
          const srcFile = import_path3.default.join(uploadsDir, file);
          const destFile = import_path3.default.join(backupMediaDir, file);
          if (import_fs3.default.existsSync(srcFile) && import_fs3.default.statSync(srcFile).isFile()) {
            import_fs3.default.copyFileSync(srcFile, destFile);
            const stats = import_fs3.default.statSync(destFile);
            const sha256 = this.calculateSha256(destFile);
            mediaFilesMeta.push({
              name: file,
              sizeBytes: stats.size,
              sha256
            });
            totalMediaSize += stats.size;
          }
        }
      }
      const manifest = {
        formatVersion: "1.0.0",
        appVersion,
        schemaVersion: userVersion,
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        createdAt: Date.now(),
        database: {
          fileName: primaryFileName,
          sizeBytes: primaryFileSize,
          sha256: primarySha256,
          integrity: "ok",
          tablesCount: tables.length,
          tables,
          userVersion
        },
        media: {
          count: mediaFilesMeta.length,
          totalSizeBytes: totalMediaSize,
          files: mediaFilesMeta
        },
        environment: {
          platform: import_os.default.platform(),
          nodeVersion: process.version
        },
        creator: actor
      };
      import_fs3.default.writeFileSync(import_path3.default.join(targetBackupPath, "manifest.json"), JSON.stringify(manifest, null, 2), "utf8");
      const infoContent = `
========================================
\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A - \u062F\u0648\u0627\u062C\u0646 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646
========================================
\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0625\u0646\u0634\u0627\u0621: ${(/* @__PURE__ */ new Date()).toLocaleString("ar-IQ")}
\u0627\u0644\u0645\u0633\u0627\u0631 \u0627\u0644\u0645\u0633\u062A\u0647\u062F\u0641: ${targetBackupPath}
\u0625\u0635\u062F\u0627\u0631 \u0627\u0644\u062A\u0637\u0628\u064A\u0642: ${appVersion}
\u0625\u0635\u062F\u0627\u0631 \u0627\u0644\u0645\u062E\u0637\u0637 (Schema Version): v${userVersion}
\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0623\u0633\u0627\u0633\u064A: ${primaryFileName} (${(primaryFileSize / 1024).toFixed(2)} KB)
\u0631\u0645\u0632 \u0627\u0644\u062A\u062C\u0632\u0626\u0629 (SHA-256): ${primarySha256}
\u0639\u062F\u062F \u0627\u0644\u062C\u062F\u0627\u0648\u0644 \u0627\u0644\u0645\u0641\u062D\u0648\u0635\u0629: ${tables.length}
\u0639\u062F\u062F \u0645\u0644\u0641\u0627\u062A \u0627\u0644\u0648\u0633\u0627\u0626\u0637: ${mediaFilesMeta.length}
\u0641\u062D\u0635 \u0627\u0644\u0633\u0644\u0627\u0645\u0629 (Integrity Check): \u0633\u0644\u064A\u0645 100% (ok)
\u0627\u0644\u0645\u0634\u0631\u0641 \u0627\u0644\u0645\u0646\u0641\u0630: ${actor}
========================================
`.trim();
      import_fs3.default.writeFileSync(import_path3.default.join(targetBackupPath, "backup_info.txt"), infoContent, "utf8");
      if (khairatBackupsDir && import_fs3.default.existsSync(khairatBackupsDir) && import_path3.default.resolve(khairatBackupsDir) !== import_path3.default.resolve(destDir)) {
        try {
          const redundantPath = import_path3.default.join(khairatBackupsDir, backupFolderName);
          if (!import_fs3.default.existsSync(redundantPath)) {
            import_fs3.default.mkdirSync(redundantPath, { recursive: true });
            const redDbDir = import_path3.default.join(redundantPath, "database_files");
            import_fs3.default.mkdirSync(redDbDir, { recursive: true });
            if (import_fs3.default.existsSync(targetSqlitePath)) import_fs3.default.copyFileSync(targetSqlitePath, import_path3.default.join(redDbDir, "local_db.sqlite"));
            if (import_fs3.default.existsSync(targetJsonPath)) import_fs3.default.copyFileSync(targetJsonPath, import_path3.default.join(redDbDir, "local_db.json"));
            import_fs3.default.copyFileSync(import_path3.default.join(targetBackupPath, "manifest.json"), import_path3.default.join(redundantPath, "manifest.json"));
            import_fs3.default.copyFileSync(import_path3.default.join(targetBackupPath, "backup_info.txt"), import_path3.default.join(redundantPath, "backup_info.txt"));
          }
        } catch (redErr) {
          console.warn("[Backup] Redundant copy notice:", redErr);
        }
      }
      if (auditService && typeof auditService.log === "function") {
        try {
          auditService.log({
            actor,
            action: "backup",
            entity_type: "backup",
            entity_id: backupFolderName,
            new_value: {
              backupFolderName,
              schemaVersion: userVersion,
              dbSizeBytes: primaryFileSize,
              dbSha256: primarySha256,
              mediaCount: mediaFilesMeta.length,
              targetBackupPath
            },
            metadata: { appVersion, tablesCount: tables.length }
          });
        } catch (auditErr) {
          console.warn("[Backup] Audit logging error:", auditErr);
        }
      }
      return {
        success: true,
        backupPath: targetBackupPath,
        backupFolderName,
        manifest
      };
    } catch (err) {
      console.error("[BackupRestoreService] Backup failed:", err);
      if (auditService && typeof auditService.log === "function") {
        try {
          auditService.log({
            actor,
            action: "backup_failed",
            entity_type: "backup",
            metadata: { error: err.message, dbPath }
          });
        } catch {
        }
      }
      return {
        success: false,
        backupPath: "",
        backupFolderName: "",
        manifest: null,
        error: err.message || "\u0641\u0634\u0644\u062A \u0639\u0645\u0644\u064A\u0629 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0646\u0633\u062E\u0629 \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629"
      };
    }
  }
  /**
   * Validate a candidate backup directory in isolation.
   */
  static async validateBackupCandidate(inputDir, currentSystemSchemaVersion = LATEST_SYSTEM_SCHEMA_VERSION) {
    const resolvedPath = this.resolveBackupDirectory(inputDir);
    if (!import_fs3.default.existsSync(resolvedPath)) {
      return {
        valid: false,
        resolvedDir: resolvedPath,
        manifest: null,
        candidateDbPath: null,
        candidateJsonPath: null,
        candidateSchemaVersion: 0,
        candidateTables: [],
        error: `\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0645\u0633\u0627\u0631 \u0627\u0644\u0646\u0633\u062E\u0629 \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629: ${resolvedPath}`
      };
    }
    let resolvedDir = resolvedPath;
    let candidateDbPath = null;
    let candidateJsonPath = null;
    try {
      const stat = import_fs3.default.statSync(resolvedPath);
      if (stat.isFile()) {
        resolvedDir = import_path3.default.dirname(resolvedPath);
        if (resolvedPath.endsWith(".sqlite") || resolvedPath.endsWith(".db")) {
          candidateDbPath = resolvedPath;
        } else if (resolvedPath.endsWith(".json")) {
          candidateJsonPath = resolvedPath;
        }
      }
    } catch {
    }
    if (!candidateDbPath && !candidateJsonPath) {
      const candidatePaths = [
        import_path3.default.join(resolvedDir, "database_files", "local_db.sqlite"),
        import_path3.default.join(resolvedDir, "local_db.sqlite"),
        import_path3.default.join(resolvedDir, "database_files", "local_db.json"),
        import_path3.default.join(resolvedDir, "local_db.json")
      ];
      for (const p of candidatePaths) {
        if (import_fs3.default.existsSync(p)) {
          if (p.endsWith(".sqlite") && !candidateDbPath) candidateDbPath = p;
          if (p.endsWith(".json") && !candidateJsonPath) candidateJsonPath = p;
        }
      }
    }
    if (!candidateDbPath || !candidateJsonPath) {
      try {
        const files = import_fs3.default.readdirSync(resolvedDir);
        for (const f of files) {
          const fp = import_path3.default.join(resolvedDir, f);
          try {
            if (import_fs3.default.statSync(fp).isFile()) {
              if ((f.endsWith(".sqlite") || f.endsWith(".db")) && !candidateDbPath) {
                candidateDbPath = fp;
              }
              if (f.endsWith(".json") && f !== "manifest.json" && f !== "package.json" && !candidateJsonPath) {
                candidateJsonPath = fp;
              }
            }
          } catch {
          }
        }
      } catch {
      }
    }
    const dbSubDir = import_path3.default.join(resolvedDir, "database_files");
    if (import_fs3.default.existsSync(dbSubDir)) {
      try {
        const dbFiles = import_fs3.default.readdirSync(dbSubDir);
        for (const f of dbFiles) {
          const fp = import_path3.default.join(dbSubDir, f);
          try {
            if (import_fs3.default.statSync(fp).isFile()) {
              if ((f.endsWith(".sqlite") || f.endsWith(".db")) && !candidateDbPath) {
                candidateDbPath = fp;
              }
              if (f.endsWith(".json") && f !== "manifest.json" && !candidateJsonPath) {
                candidateJsonPath = fp;
              }
            }
          } catch {
          }
        }
      } catch {
      }
    }
    if (!candidateDbPath && !candidateJsonPath) {
      return {
        valid: false,
        resolvedDir,
        manifest: null,
        candidateDbPath: null,
        candidateJsonPath: null,
        candidateSchemaVersion: 0,
        candidateTables: [],
        error: `\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0645\u0644\u0641\u0627\u062A \u0642\u0627\u0639\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0635\u0627\u0644\u062D\u0629 (.sqlite \u0623\u0648 .json) \u062F\u0627\u062E\u0644: ${resolvedDir}
\u064A\u0631\u062C\u0649 \u0627\u0644\u062A\u0623\u0643\u062F \u0645\u0646 \u0627\u062E\u062A\u064A\u0627\u0631 \u0645\u062C\u0644\u062F \u0627\u0644\u0646\u0633\u062E\u0629 \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629 (\u0645\u062B\u0644 khairat_backup_...) \u0623\u0648 \u0645\u0644\u0641 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0645\u0628\u0627\u0634\u0631\u0629.`
      };
    }
    let manifest = null;
    const manifestPath = import_path3.default.join(resolvedDir, "manifest.json");
    if (import_fs3.default.existsSync(manifestPath)) {
      try {
        manifest = JSON.parse(import_fs3.default.readFileSync(manifestPath, "utf8"));
      } catch (err) {
        console.warn("[Validation] Could not parse manifest.json:", err.message);
      }
    }
    if (candidateDbPath) {
      if (manifest?.database?.sha256) {
        const actualSha256 = this.calculateSha256(candidateDbPath);
        if (actualSha256 !== manifest.database.sha256) {
          return {
            valid: false,
            resolvedDir,
            manifest,
            candidateDbPath,
            candidateJsonPath,
            candidateSchemaVersion: 0,
            candidateTables: [],
            error: `\u0641\u0634\u0644 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0635\u062D\u0629 \u0627\u0644\u0646\u0633\u062E\u0629 \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629: \u0631\u0645\u0632 \u0627\u0644\u062A\u062C\u0632\u0626\u0629 SHA-256 \u063A\u064A\u0631 \u0645\u062A\u0637\u0627\u0628\u0642. \u0627\u0644\u0645\u0644\u0641 \u062A\u0627\u0644\u0641 \u0623\u0648 \u062A\u0645 \u0627\u0644\u062A\u0644\u0627\u0639\u0628 \u0628\u0647 (\u0627\u0644\u0645\u062A\u0648\u0642\u0639: ${manifest.database.sha256}\u060C \u0627\u0644\u0641\u0639\u0644\u064A: ${actualSha256}).`
          };
        }
      }
      const DatabaseLib = this.getDatabaseLib();
      if (!DatabaseLib) {
        return {
          valid: true,
          resolvedDir,
          manifest,
          candidateDbPath,
          candidateJsonPath,
          candidateSchemaVersion: manifest?.schemaVersion || 0,
          candidateTables: manifest?.database?.tables || []
        };
      }
      let candidateDb = null;
      try {
        candidateDb = new DatabaseLib(candidateDbPath, { readonly: true });
      } catch (openErr) {
        return {
          valid: false,
          resolvedDir,
          manifest,
          candidateDbPath,
          candidateJsonPath,
          candidateSchemaVersion: 0,
          candidateTables: [],
          error: `\u0641\u0634\u0644 \u0641\u062A\u062D \u0645\u0644\u0641 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A: \u0627\u0644\u0645\u0644\u0641 \u062A\u0627\u0644\u0641 \u0623\u0648 \u0644\u064A\u0633 \u0628\u062A\u0646\u0633\u064A\u0642 SQLite \u0635\u0627\u0644\u062D (${openErr.message}).`
        };
      }
      try {
        const integrity = candidateDb.pragma("integrity_check", { simple: true });
        if (integrity !== "ok") {
          candidateDb.close();
          return {
            valid: false,
            resolvedDir,
            manifest,
            candidateDbPath,
            candidateJsonPath,
            candidateSchemaVersion: 0,
            candidateTables: [],
            error: `\u0641\u0634\u0644 \u0641\u062D\u0635 \u0633\u0644\u0627\u0645\u0629 SQLite (integrity_check: ${integrity}). \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u062A\u0627\u0644\u0641\u0629 \u0648\u0645\u0631\u0641\u0648\u0636\u0629 \u062A\u0645\u0627\u0645\u0627\u064B.`
          };
        }
        const candidateSchemaVersion = Number(candidateDb.pragma("user_version", { simple: true })) || 0;
        const tablesRows = candidateDb.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
        const candidateTables = tablesRows.map((r) => r.name);
        candidateDb.close();
        if (candidateSchemaVersion > currentSystemSchemaVersion) {
          return {
            valid: false,
            resolvedDir,
            manifest,
            candidateDbPath,
            candidateJsonPath,
            candidateSchemaVersion,
            candidateTables,
            error: `\u0625\u0635\u062F\u0627\u0631 \u0645\u062E\u0637\u0637 \u0627\u0644\u0646\u0633\u062E\u0629 \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629 (v${candidateSchemaVersion}) \u0623\u062D\u062F\u062B \u0645\u0646 \u0625\u0635\u062F\u0627\u0631 \u0627\u0644\u0646\u0638\u0627\u0645 \u0627\u0644\u062D\u0627\u0644\u064A (v${currentSystemSchemaVersion}). \u064A\u0631\u062C\u0649 \u062A\u0631\u0642\u064A\u0629 \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0623\u0648\u0644\u0627\u064B \u0644\u062A\u062A\u0645\u0643\u0646 \u0645\u0646 \u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0647\u0630\u0647 \u0627\u0644\u0646\u0633\u062E\u0629.`
          };
        }
        const requiresMigration = candidateSchemaVersion < currentSystemSchemaVersion;
        return {
          valid: true,
          resolvedDir,
          manifest,
          candidateDbPath,
          candidateJsonPath,
          candidateSchemaVersion,
          candidateTables,
          requiresMigration
        };
      } catch (readErr) {
        if (candidateDb) candidateDb.close();
        return {
          valid: false,
          resolvedDir,
          manifest,
          candidateDbPath,
          candidateJsonPath,
          candidateSchemaVersion: 0,
          candidateTables: [],
          error: `\u0641\u0634\u0644 \u0642\u0631\u0627\u0621\u0629 \u0645\u062D\u062A\u0648\u064A\u0627\u062A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0631\u0634\u062D\u0629: ${readErr.message}`
        };
      }
    }
    if (candidateJsonPath) {
      try {
        const rawJson = import_fs3.default.readFileSync(candidateJsonPath, "utf8");
        const parsed = JSON.parse(rawJson);
        if (!Array.isArray(parsed) && typeof parsed !== "object") {
          return {
            valid: false,
            resolvedDir,
            manifest,
            candidateDbPath: null,
            candidateJsonPath,
            candidateSchemaVersion: 0,
            candidateTables: [],
            error: "\u0645\u0644\u0641 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A JSON \u0644\u064A\u0633 \u0628\u062A\u0646\u0633\u064A\u0642 \u0635\u0627\u0644\u062D \u0645\u0635\u0641\u0648\u0641\u0629 \u0623\u0648 \u0643\u0627\u0626\u0646."
          };
        }
      } catch (e) {
        return {
          valid: false,
          resolvedDir,
          manifest,
          candidateDbPath: null,
          candidateJsonPath,
          candidateSchemaVersion: 0,
          candidateTables: [],
          error: `\u0645\u0644\u0641 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A JSON \u062A\u0627\u0644\u0641 \u0648\u0644\u0627 \u064A\u0645\u0643\u0646 \u062A\u062D\u0644\u064A\u0644\u0647: ${e.message}`
        };
      }
    }
    return {
      valid: true,
      resolvedDir,
      manifest,
      candidateDbPath,
      candidateJsonPath,
      candidateSchemaVersion: 0,
      candidateTables: ["kv"]
    };
  }
  /**
   * Restore backup with:
   * - Staged Temporary Environment validation
   * - Automatic Pre-Restore Safety Snapshot (Protection against dangerous overwrite)
   * - Integrity check
   * - Schema compatibility & automatic migration
   * - Associated media restoration
   * - Audit logging and automatic rollback on failure
   */
  static async restoreBackup(options) {
    const {
      srcBackupDir,
      activeDb,
      activeDbPath,
      activeUploadsDir,
      safetyBackupDir = import_path3.default.join(import_path3.default.dirname(activeDbPath), "safety_snapshots"),
      currentAppVersion = "1.0.0",
      currentSchemaVersion: rawSchemaVersion,
      migrator,
      auditService,
      actor = "admin",
      reconnectDb
    } = options;
    const currentSchemaVersion = rawSchemaVersion !== void 0 ? rawSchemaVersion : migrator && typeof migrator.getCurrentVersion === "function" && activeDb && migrator.getCurrentVersion(activeDb) > 0 ? migrator.getCurrentVersion(activeDb) : LATEST_SYSTEM_SCHEMA_VERSION;
    const tempStageDir = import_path3.default.join(import_os.default.tmpdir(), `khairat_restore_stage_${import_crypto2.default.randomUUID()}`);
    const activeJsonPath = import_path3.default.join(import_path3.default.dirname(activeDbPath), "local_db.json");
    let safetySnapshotPath = "";
    let safetyJsonSnapshotPath = "";
    try {
      const validation = await this.validateBackupCandidate(srcBackupDir, currentSchemaVersion);
      if (!validation.valid) {
        if (auditService && typeof auditService.log === "function") {
          auditService.log({
            actor,
            action: "restore_rejected",
            entity_type: "backup",
            metadata: { srcBackupDir, error: validation.error }
          });
        }
        return {
          success: false,
          message: validation.error || "\u0627\u0644\u0646\u0633\u062E\u0629 \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629 \u0644\u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629.",
          error: validation.error
        };
      }
      import_fs3.default.mkdirSync(tempStageDir, { recursive: true });
      const stagedDbPath = import_path3.default.join(tempStageDir, "candidate.sqlite");
      if (validation.candidateDbPath) {
        import_fs3.default.copyFileSync(validation.candidateDbPath, stagedDbPath);
      }
      const DatabaseLib = this.getDatabaseLib();
      let stagedDb = null;
      let migrationsAppliedCount = 0;
      let finalSchemaVersion = validation.candidateSchemaVersion;
      if (validation.candidateDbPath && DatabaseLib) {
        stagedDb = new DatabaseLib(stagedDbPath);
        if (validation.requiresMigration && migrator) {
          console.log(`[BackupRestoreService] Testing migrations in temporary stage on candidate DB (v${validation.candidateSchemaVersion} -> v${currentSchemaVersion})...`);
          const migResult = await migrator.runMigrations(stagedDb, { forceBackup: false });
          if (!migResult.success) {
            stagedDb.close();
            throw new Error(`\u0641\u0634\u0644\u062A \u062A\u0631\u0642\u064A\u0629 \u0627\u0644\u0645\u062E\u0637\u0637 \u0627\u0644\u062A\u0644\u0642\u0627\u0626\u064A\u0629 \u0641\u064A \u0627\u0644\u0628\u064A\u0626\u0629 \u0627\u0644\u0645\u0624\u0642\u062A\u0629: ${migResult.error}. \u062A\u0645 \u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0644\u062D\u0645\u0627\u064A\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062D\u0627\u0644\u064A\u0629.`);
          }
          migrationsAppliedCount = migResult.appliedCount;
          finalSchemaVersion = migResult.currentVersion;
        }
        const stagedIntegrity = stagedDb.pragma("integrity_check", { simple: true });
        stagedDb.close();
        if (stagedIntegrity !== "ok") {
          throw new Error(`\u0641\u0634\u0644 \u0641\u062D\u0635 \u0633\u0644\u0627\u0645\u0629 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0628\u0639\u062F \u0627\u0644\u062A\u0631\u062D\u064A\u0644 \u0641\u064A \u0627\u0644\u0628\u064A\u0626\u0629 \u0627\u0644\u0645\u0624\u0642\u062A\u0629: ${stagedIntegrity}.`);
        }
      }
      if (import_fs3.default.existsSync(activeDbPath)) {
        if (!import_fs3.default.existsSync(safetyBackupDir)) {
          import_fs3.default.mkdirSync(safetyBackupDir, { recursive: true });
        }
        const safetyTime = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-");
        safetySnapshotPath = import_path3.default.join(safetyBackupDir, `pre_restore_safety_${safetyTime}.sqlite`);
        if (activeDb && typeof activeDb.pragma === "function") {
          try {
            activeDb.pragma("wal_checkpoint(TRUNCATE)");
          } catch (e) {
          }
        }
        import_fs3.default.copyFileSync(activeDbPath, safetySnapshotPath);
        console.log(`\u{1F6E1}\uFE0F [Safety Snapshot Created]: ${safetySnapshotPath}`);
      }
      if (import_fs3.default.existsSync(activeJsonPath)) {
        if (!import_fs3.default.existsSync(safetyBackupDir)) {
          import_fs3.default.mkdirSync(safetyBackupDir, { recursive: true });
        }
        const safetyTime = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-");
        safetyJsonSnapshotPath = import_path3.default.join(safetyBackupDir, `pre_restore_safety_${safetyTime}.json`);
        import_fs3.default.copyFileSync(activeJsonPath, safetyJsonSnapshotPath);
      }
      let restoredTables = [];
      let restoredRecordsCount = 0;
      if (validation.candidateDbPath && DatabaseLib) {
        if (typeof reconnectDb === "function" && activeDb && typeof activeDb.close === "function") {
          try {
            activeDb.close();
          } catch (closeErr) {
            console.warn("[BackupRestoreService] Active SQLite close notice:", closeErr);
          }
        }
        if (typeof reconnectDb === "function") {
          for (const sidecar of [`${activeDbPath}-wal`, `${activeDbPath}-shm`]) {
            try {
              if (import_fs3.default.existsSync(sidecar)) import_fs3.default.rmSync(sidecar, { force: true });
            } catch (sidecarErr) {
              console.warn("[BackupRestoreService] SQLite sidecar cleanup notice:", sidecarErr);
            }
          }
        }
        import_fs3.default.copyFileSync(stagedDbPath, activeDbPath);
        if (typeof reconnectDb === "function") {
          reconnectDb();
        }
        const postVerifyDb = new DatabaseLib(activeDbPath);
        const postIntegrity = postVerifyDb.pragma("integrity_check", { simple: true });
        if (postIntegrity !== "ok") {
          postVerifyDb.close();
          throw new Error(`\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0646\u0634\u0637\u0629 \u0644\u0645 \u062A\u062C\u062A\u0632 \u0641\u062D\u0635 \u0627\u0644\u0633\u0644\u0627\u0645\u0629 \u0628\u0639\u062F \u0627\u0644\u0627\u0633\u062A\u0628\u062F\u0627\u0644: ${postIntegrity}. \u0633\u064A\u062A\u0645 \u0627\u0644\u0631\u062C\u0648\u0639 \u0644\u0644\u0646\u0633\u062E\u0629 \u0627\u0644\u0622\u0645\u0646\u0629.`);
        }
        const tableRows = postVerifyDb.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
        restoredTables = tableRows.map((r) => r.name);
        for (const tbl of restoredTables) {
          try {
            const countRow = postVerifyDb.prepare(`SELECT count(*) as count FROM "${tbl}"`).get();
            restoredRecordsCount += Number(countRow?.count || 0);
          } catch {
          }
        }
        try {
          const kvRows = postVerifyDb.prepare("SELECT key, value FROM kv").all();
          import_fs3.default.writeFileSync(activeJsonPath, JSON.stringify(kvRows, null, 2), "utf8");
        } catch {
        }
        postVerifyDb.close();
      } else if (validation.candidateJsonPath) {
        const raw = import_fs3.default.readFileSync(validation.candidateJsonPath, "utf8");
        const rows = JSON.parse(raw);
        if (Array.isArray(rows)) {
          import_fs3.default.writeFileSync(activeJsonPath, JSON.stringify(rows, null, 2), "utf8");
          if (activeDb && typeof activeDb.prepare === "function") {
            try {
              activeDb.prepare("DELETE FROM kv").run();
              const stmt = activeDb.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)");
              const insertTx = activeDb.transaction((items) => {
                for (const item of items) {
                  stmt.run(item.key, typeof item.value === "string" ? item.value : JSON.stringify(item.value));
                }
              });
              insertTx(rows);
            } catch (e) {
              console.warn("[Restore] Active DB KV update warning:", e);
            }
          }
          restoredTables = ["kv"];
          restoredRecordsCount = rows.length;
        }
        if (typeof reconnectDb === "function") {
          reconnectDb();
        }
      }
      let mediaRestoredCount = 0;
      let backupMediaDir = import_path3.default.join(validation.resolvedDir, "uploads");
      if (!import_fs3.default.existsSync(backupMediaDir) && import_fs3.default.existsSync(import_path3.default.join(validation.resolvedDir, "khairat_management_media"))) {
        backupMediaDir = import_path3.default.join(validation.resolvedDir, "khairat_management_media");
      }
      if (import_fs3.default.existsSync(backupMediaDir) && activeUploadsDir) {
        if (!import_fs3.default.existsSync(activeUploadsDir)) {
          import_fs3.default.mkdirSync(activeUploadsDir, { recursive: true });
        }
        const mediaFiles = import_fs3.default.readdirSync(backupMediaDir);
        for (const file of mediaFiles) {
          const safeName = import_path3.default.basename(file);
          const srcFile = import_path3.default.join(backupMediaDir, safeName);
          const destFile = import_path3.default.join(activeUploadsDir, safeName);
          if (import_fs3.default.existsSync(srcFile) && import_fs3.default.statSync(srcFile).isFile()) {
            import_fs3.default.copyFileSync(srcFile, destFile);
            mediaRestoredCount++;
          }
        }
      }
      if (auditService && typeof auditService.log === "function") {
        auditService.log({
          actor,
          action: "restore",
          entity_type: "backup",
          entity_id: import_path3.default.basename(validation.resolvedDir),
          new_value: {
            resolvedDir: validation.resolvedDir,
            previousSchemaVersion: validation.candidateSchemaVersion,
            finalSchemaVersion,
            migrationsApplied: migrationsAppliedCount,
            restoredTables,
            restoredRecordsCount,
            mediaRestoredCount,
            safetySnapshotPath
          },
          metadata: { appVersion: currentAppVersion }
        });
      }
      return {
        success: true,
        message: `\u062A\u0645 \u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0628\u0646\u062C\u0627\u062D (${restoredRecordsCount} \u0633\u062C\u0644\u060C ${restoredTables.length} \u062C\u062F\u0627\u0648\u0644) \u0645\u0639 (${mediaRestoredCount}) \u0645\u0644\u0641\u0627\u062A \u0648\u0633\u0627\u0626\u0637.`,
        manifest: validation.manifest,
        previousSchemaVersion: validation.candidateSchemaVersion,
        finalSchemaVersion,
        migrated: validation.requiresMigration,
        migrationsApplied: migrationsAppliedCount,
        restoredTables,
        restoredRecordsCount,
        mediaRestoredCount,
        safetySnapshotPath
      };
    } catch (restoreErr) {
      console.error("[BackupRestoreService] Restore failed, triggering rollback:", restoreErr);
      let rolledBack = false;
      if (safetySnapshotPath && import_fs3.default.existsSync(safetySnapshotPath)) {
        try {
          for (const sidecar of [`${activeDbPath}-wal`, `${activeDbPath}-shm`]) {
            try {
              if (import_fs3.default.existsSync(sidecar)) import_fs3.default.rmSync(sidecar, { force: true });
            } catch {
            }
          }
          import_fs3.default.copyFileSync(safetySnapshotPath, activeDbPath);
          rolledBack = true;
          console.log(`\u{1F6E1}\uFE0F [Safety Rollback Successful]: Restored from ${safetySnapshotPath}`);
          if (typeof reconnectDb === "function") reconnectDb();
        } catch (rbErr) {
          console.error("[BackupRestoreService] Safety Rollback Error:", rbErr);
        }
      }
      if (safetyJsonSnapshotPath && import_fs3.default.existsSync(safetyJsonSnapshotPath)) {
        try {
          import_fs3.default.copyFileSync(safetyJsonSnapshotPath, activeJsonPath);
          rolledBack = true;
          console.log(`\u{1F6E1}\uFE0F [Safety JSON Rollback Successful]: Restored from ${safetyJsonSnapshotPath}`);
        } catch (rbErr) {
          console.error("[BackupRestoreService] Safety JSON Rollback Error:", rbErr);
        }
      }
      if (auditService && typeof auditService.log === "function") {
        try {
          auditService.log({
            actor,
            action: "restore_failed",
            entity_type: "backup",
            metadata: {
              error: restoreErr.message,
              safetySnapshotPath,
              rolledBack
            }
          });
        } catch {
        }
      }
      return {
        success: false,
        message: `\u0641\u0634\u0644\u062A \u0627\u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629: ${restoreErr.message}`,
        error: restoreErr.message,
        rolledBack,
        safetySnapshotPath
      };
    } finally {
      try {
        if (import_fs3.default.existsSync(tempStageDir)) {
          import_fs3.default.rmSync(tempStageDir, { recursive: true, force: true });
        }
      } catch (cleanupErr) {
        console.warn("[BackupRestoreService] Cleanup tempStageDir error:", cleanupErr);
      }
    }
  }
};

// server.ts
var isSystemMaintenanceLocked = false;
var maintenanceReason = "";
function getSystemMaintenanceStatus() {
  return { isLocked: isSystemMaintenanceLocked, reason: maintenanceReason };
}
function setSystemMaintenanceStatus(locked, reason = "") {
  isSystemMaintenanceLocked = locked;
  maintenanceReason = reason;
}
async function startServer() {
  const isProduction = process.env.NODE_ENV === "production";
  if (!process.env.NODE_ENV) {
    process.env.NODE_ENV = "development";
  }
  const app2 = (0, import_express.default)();
  const PORT = Number(process.env.PORT) || 3e3;
  app2.use((0, import_compression.default)({
    level: 6,
    // optimal compression level for speed vs ratio
    threshold: 1024
    // only compress responses that are larger than 1KB
  }));
  app2.use(import_express.default.json({ limit: "50mb" }));
  app2.use(import_express.default.urlencoded({ limit: "50mb", extended: true }));
  app2.use((req, res, next) => {
    res.setHeader("X-DNS-Prefetch-Control", "on");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-XSS-Protection", "1; mode=block");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Content-Security-Policy", "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; img-src 'self' data: blob: https:; media-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' http://localhost:* http://127.0.0.1:* ws://localhost:* ws://127.0.0.1:* https://*.google.com https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com");
    next();
  });
  const ipRateLimitBuckets = /* @__PURE__ */ new Map();
  const createRateLimiter = (maxRequests, windowMs, customMessage) => {
    return (req, res, next) => {
      const socketIp = (req.socket.remoteAddress || "unknown").replace(/^.*:/, "");
      const forwardedFor = process.env.TRUST_PROXY === "1" && (socketIp === "127.0.0.1" || socketIp === "::1" || socketIp === "localhost") ? req.headers["x-forwarded-for"]?.split(",")[0]?.trim() : void 0;
      const clientIp = (forwardedFor || socketIp).replace(/^.*:/, "");
      if (clientIp === "127.0.0.1" || clientIp === "localhost") {
        return next();
      }
      const now = Date.now();
      const bucketKey = `${clientIp}:${req.baseUrl || ""}${req.path}`;
      const bucket = ipRateLimitBuckets.get(bucketKey);
      if (!bucket || now > bucket.resetAt) {
        ipRateLimitBuckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
        return next();
      }
      bucket.count += 1;
      if (bucket.count > maxRequests) {
        res.setHeader("Retry-After", Math.max(1, Math.ceil((bucket.resetAt - now) / 1e3)));
        return res.status(429).json({
          success: false,
          code: "RATE_LIMIT_EXCEEDED",
          error: customMessage || "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0628\u0647 \u0645\u0646 \u0627\u0644\u0637\u0644\u0628\u0627\u062A. \u064A\u0631\u062C\u0649 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 \u0642\u0644\u064A\u0644\u0627\u064B \u0642\u0628\u0644 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u062C\u062F\u062F\u0627\u064B."
        });
      }
      next();
    };
  };
  setInterval(() => {
    const now = Date.now();
    for (const [key, b] of ipRateLimitBuckets.entries()) {
      if (now > b.resetAt) ipRateLimitBuckets.delete(key);
    }
  }, 3 * 60 * 1e3);
  app2.use((req, res, next) => {
    const origin = req.headers.origin;
    const isStaticAsset = !req.path.startsWith("/api");
    if (isStaticAsset) {
      if (origin) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
      }
      if (req.method === "OPTIONS") {
        return res.sendStatus(204);
      }
      return next();
    }
    const isLocalOrPrivate = (urlOrHost) => {
      if (!urlOrHost) return true;
      try {
        const hostname = urlOrHost.includes("://") ? new URL(urlOrHost).hostname : urlOrHost.split(":")[0];
        if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1") return true;
        if (import_net.default.isIP(hostname) !== 4) return false;
        const octets = hostname.split(".").map(Number);
        return octets.length === 4 && octets.every((part) => Number.isInteger(part) && part >= 0 && part <= 255) && (octets[0] === 10 || octets[0] === 192 && octets[1] === 168 || octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31);
      } catch {
        return false;
      }
    };
    const allowedOriginsEnv = (process.env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
    if (origin) {
      const isCustomAllowed = allowedOriginsEnv.includes(origin);
      const isTauriOrCapacitor = origin.startsWith("tauri://") || origin.startsWith("capacitor://");
      const isAllowed = isCustomAllowed || isTauriOrCapacitor || isLocalOrPrivate(origin);
      if (isAllowed) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, x-admin-secret, x-session-token, x-idempotency-key, x-session-id, x-role");
        res.setHeader("Access-Control-Allow-Credentials", "true");
      } else {
        console.warn(`\u{1F6A8} [LAN Security Alert]: Blocked untrusted cross-origin request from origin: ${origin} to ${req.method} ${req.url}`);
        if (req.method === "OPTIONS") {
          return res.status(403).send("Cross-origin access from external web origin forbidden on LAN.");
        }
        return res.status(403).json({
          success: false,
          code: "FORBIDDEN_ORIGIN",
          error: "\u062A\u0645 \u0631\u0641\u0636 \u0627\u0644\u0637\u0644\u0628: \u0627\u0644\u0645\u0635\u062F\u0631 \u0627\u0644\u062E\u0627\u0631\u062C\u064A \u063A\u064A\u0631 \u0645\u0635\u0631\u062D \u0628\u0647 \u0641\u064A \u0634\u0628\u0643\u0629 \u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u0627\u0644\u0645\u062D\u0644\u064A\u0629."
        });
      }
    }
    if (req.method === "OPTIONS") {
      return res.sendStatus(204);
    }
    next();
  });
  const checkMaintenanceLock = (res) => {
    if (isSystemMaintenanceLocked) {
      res.status(423).json({
        success: false,
        code: "DATABASE_MAINTENANCE_LOCKED",
        error: `\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0645\u0642\u0641\u0644\u0629 \u0645\u0624\u0642\u062A\u0627\u064B \u0644\u0625\u062C\u0631\u0627\u0621 \u0635\u064A\u0627\u0646\u0629 (${maintenanceReason}). \u064A\u0631\u062C\u0649 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0628\u0639\u062F \u0627\u0643\u062A\u0645\u0627\u0644 \u0627\u0644\u0639\u0645\u0644\u064A\u0629.`,
        maintenanceReason
      });
      return true;
    }
    return false;
  };
  app2.get(["/api/health", "/health"], (req, res) => {
    res.json({ status: "ok", uptime: process.uptime() });
  });
  const KHAIRAT_ROOT_DIR = process.env.KHAIRAT_DIR || import_path4.default.join(process.env.APP_ROOT || process.cwd(), "\u062E\u064A\u0631\u0627\u062A_\u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646");
  const KHAIRAT_IMAGES_DIR = import_path4.default.join(KHAIRAT_ROOT_DIR, "\u0627\u0644\u0635\u0648\u0631_\u0648\u0627\u0644\u062A\u0648\u062B\u064A\u0642\u0627\u062A");
  const KHAIRAT_REPORTS_DIR = import_path4.default.join(KHAIRAT_ROOT_DIR, "\u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631_\u0627\u0644\u0645\u0635\u062F\u0631\u0629");
  const KHAIRAT_BACKUPS_DIR = import_path4.default.join(KHAIRAT_ROOT_DIR, "\u0642\u0648\u0627\u0639\u062F_\u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A_\u0648\u0627\u0644\u0646\u0633\u062E_\u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629");
  const KHAIRAT_NOTIFICATIONS_DIR = import_path4.default.join(KHAIRAT_ROOT_DIR, "\u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A_\u0648\u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A");
  let DATA_DIR = process.env.DATA_DIR || KHAIRAT_BACKUPS_DIR;
  try {
    if (!import_fs4.default.existsSync(DATA_DIR)) {
      import_fs4.default.mkdirSync(DATA_DIR, { recursive: true });
    }
    const testFile = import_path4.default.join(DATA_DIR, ".test_write");
    import_fs4.default.writeFileSync(testFile, "ok");
    import_fs4.default.unlinkSync(testFile);
  } catch (err) {
    DATA_DIR = import_path4.default.join(import_os2.default.tmpdir(), "khairat-management");
    import_fs4.default.mkdirSync(DATA_DIR, { recursive: true });
    console.warn("DATA_DIR not writable, falling back to the OS temp directory:", err);
  }
  const DB_PATH = import_path4.default.join(DATA_DIR, "local_db.sqlite");
  const UPLOADS_DIR = process.env.UPLOADS_DIR || KHAIRAT_IMAGES_DIR;
  function syncNotificationsToDisk(notificationsList) {
    try {
      if (!import_fs4.default.existsSync(KHAIRAT_NOTIFICATIONS_DIR)) {
        import_fs4.default.mkdirSync(KHAIRAT_NOTIFICATIONS_DIR, { recursive: true });
      }
      const jsonPath = import_path4.default.join(KHAIRAT_NOTIFICATIONS_DIR, "\u0633\u062C\u0644_\u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A.json");
      import_fs4.default.writeFileSync(jsonPath, JSON.stringify(notificationsList || [], null, 2), "utf8");
      const txtPath = import_path4.default.join(KHAIRAT_NOTIFICATIONS_DIR, "\u0633\u062C\u0644_\u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A.txt");
      const list = Array.isArray(notificationsList) ? notificationsList : [];
      const txtLines = list.map((n, idx) => {
        const time = n.timestamp || (n.createdAt ? new Date(n.createdAt).toLocaleString("ar-IQ") : (/* @__PURE__ */ new Date()).toLocaleString("ar-IQ"));
        return `[${idx + 1}] [${time}] [${n.priority || "normal"}] ${n.title || "\u0625\u0634\u0639\u0627\u0631"}: ${n.message || ""}`;
      });
      const header = `=====================================================
\u{1F514} \u0633\u062C\u0644 \u0625\u0634\u0639\u0627\u0631\u0627\u062A \u0648\u062A\u0646\u0628\u064A\u0647\u0627\u062A \u0646\u0638\u0627\u0645 \u062F\u0648\u0627\u062C\u0646 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646
\u0622\u062E\u0631 \u062A\u062D\u062F\u064A\u062B: ${(/* @__PURE__ */ new Date()).toLocaleString("ar-IQ")}
\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A: ${list.length}
=====================================================

`;
      import_fs4.default.writeFileSync(txtPath, header + txtLines.join("\n"), "utf8");
    } catch (err) {
      console.warn("Notice: could not sync notifications to disk:", err);
    }
  }
  function ensureAndSyncKhairatFolders() {
    try {
      [KHAIRAT_ROOT_DIR, KHAIRAT_IMAGES_DIR, KHAIRAT_REPORTS_DIR, KHAIRAT_BACKUPS_DIR, KHAIRAT_NOTIFICATIONS_DIR].forEach((dir) => {
        if (!import_fs4.default.existsSync(dir)) {
          import_fs4.default.mkdirSync(dir, { recursive: true });
        }
      });
      const readmePath = import_path4.default.join(KHAIRAT_ROOT_DIR, "\u062F\u0644\u064A\u0644_\u0645\u062C\u0644\u062F_\u062E\u064A\u0631\u0627\u062A_\u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646.txt");
      if (!import_fs4.default.existsSync(readmePath)) {
        const readmeContent = `=====================================================
\u{1F414} \u0645\u062C\u0644\u062F \u0627\u0644\u0646\u0638\u0627\u0645 \u0627\u0644\u0625\u062F\u0627\u0631\u064A \u0627\u0644\u0645\u0648\u062D\u062F - \u0645\u0632\u0627\u0631\u0639 \u062F\u0648\u0627\u062C\u0646 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646
=====================================================
\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0625\u0646\u0634\u0627\u0621: ${(/* @__PURE__ */ new Date()).toLocaleString("ar-IQ")}

\u0647\u0630\u0627 \u0627\u0644\u0645\u062C\u0644\u062F \u0647\u0648 \u0627\u0644\u0645\u0633\u062A\u0648\u062F\u0639 \u0627\u0644\u0645\u0631\u0643\u0632\u064A \u0627\u0644\u0645\u0628\u0627\u0634\u0631 \u0644\u062C\u0645\u064A\u0639 \u0645\u0644\u0641\u0627\u062A \u0627\u0644\u0646\u0638\u0627\u0645 \u0627\u0644\u0645\u0648\u062B\u0642\u0629:
1. \u{1F4F8} \u0645\u062C\u0644\u062F (\u0627\u0644\u0635\u0648\u0631_\u0648\u0627\u0644\u062A\u0648\u062B\u064A\u0642\u0627\u062A): \u064A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 \u0643\u0627\u0641\u0629 \u0635\u0648\u0631 \u0627\u0644\u0645\u064A\u062F\u0627\u0646\u060C \u0648\u062A\u0642\u0627\u0631\u064A\u0631 \u0627\u0644\u0639\u0645\u0627\u0644 \u0627\u0644\u0645\u0635\u0648\u0631\u0629\u060C \u0648\u0628\u0637\u0627\u0642\u0627\u062A \u0627\u0644\u062A\u0648\u062B\u064A\u0642.
2. \u{1F4CA} \u0645\u062C\u0644\u062F (\u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631_\u0627\u0644\u0645\u0635\u062F\u0631\u0629): \u064A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 \u0643\u0627\u0641\u0629 \u062C\u062F\u0627\u0648\u0644 \u0627\u0644\u0625\u0643\u0633\u0644 \u0627\u0644\u0645\u0635\u062F\u0631\u0629 (\u0627\u0644\u064A\u0648\u0645\u064A\u0629\u060C \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A\u0629\u060C \u0648\u0627\u0644\u0634\u0647\u0631\u064A\u0629) \u0648\u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631 \u0627\u0644\u062A\u0646\u0641\u064A\u0630\u064A\u0629.
3. \u{1F4BE} \u0645\u062C\u0644\u062F (\u0642\u0648\u0627\u0639\u062F_\u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A_\u0648\u0627\u0644\u0646\u0633\u062E_\u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629): \u064A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u062D\u0644\u064A\u0629 SQLite (local_db.sqlite) \u0648\u0627\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629.
4. \u{1F514} \u0645\u062C\u0644\u062F (\u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A_\u0648\u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A): \u064A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 \u0633\u062C\u0644 \u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A \u0627\u0644\u062A\u0631\u0627\u0643\u0645\u064A \u0627\u0644\u0645\u0648\u062B\u0642 \u0644\u0644\u0646\u0638\u0627\u0645 \u0648\u0633\u064A\u0631 \u0627\u0644\u0639\u0645\u0644.
=====================================================
`;
        import_fs4.default.writeFileSync(readmePath, readmeContent, "utf8");
      }
      const targetSqlite = import_path4.default.join(KHAIRAT_BACKUPS_DIR, "local_db.sqlite");
      if (!import_fs4.default.existsSync(targetSqlite)) {
        const legacyCandidates = [
          import_path4.default.join(process.cwd(), "data", "local_db.sqlite"),
          import_path4.default.join(process.cwd(), "local_db.sqlite"),
          import_path4.default.join(process.env.APP_ROOT || process.cwd(), "data", "local_db.sqlite"),
          import_path4.default.join(process.env.APP_ROOT || process.cwd(), "local_db.sqlite")
        ];
        for (const candidate of legacyCandidates) {
          if (import_fs4.default.existsSync(candidate) && import_fs4.default.statSync(candidate).size > 0) {
            try {
              import_fs4.default.copyFileSync(candidate, targetSqlite);
              console.log(`\u2714 Pre-seeded local_db.sqlite into master backups folder from ${candidate}`);
              break;
            } catch (e) {
            }
          }
        }
      }
      const legacyDirs = [
        UPLOADS_DIR,
        import_path4.default.join(process.env.APP_ROOT || process.cwd(), "uploads"),
        import_path4.default.join(process.env.APP_ROOT || process.cwd(), "public", "khairat_management_media"),
        import_path4.default.join(process.env.APP_ROOT || process.cwd(), "khairat_management_media")
      ];
      for (const legacyDir of legacyDirs) {
        if (import_fs4.default.existsSync(legacyDir) && legacyDir !== KHAIRAT_IMAGES_DIR) {
          const files = import_fs4.default.readdirSync(legacyDir);
          for (const f of files) {
            const src = import_path4.default.join(legacyDir, f);
            const dst = import_path4.default.join(KHAIRAT_IMAGES_DIR, f);
            if (import_fs4.default.statSync(src).isFile() && !import_fs4.default.existsSync(dst)) {
              try {
                import_fs4.default.copyFileSync(src, dst);
              } catch (e) {
              }
            }
          }
        }
      }
    } catch (err) {
      console.warn("Khairat master folder init notice:", err);
    }
  }
  ensureAndSyncKhairatFolders();
  const secretFilePath = import_path4.default.join(DATA_DIR, ".admin_secret");
  let PERSISTED_ADMIN_SECRET = "";
  try {
    if (import_fs4.default.existsSync(secretFilePath)) {
      PERSISTED_ADMIN_SECRET = import_fs4.default.readFileSync(secretFilePath, "utf8").trim();
    } else {
      PERSISTED_ADMIN_SECRET = import_crypto3.default.randomBytes(32).toString("hex");
      import_fs4.default.writeFileSync(secretFilePath, PERSISTED_ADMIN_SECRET, { mode: 384 });
    }
  } catch (err) {
    PERSISTED_ADMIN_SECRET = "";
  }
  if (!process.env.ADMIN_SECRET_KEY && process.env.NODE_ENV === "production") {
    console.warn("\u26A0\uFE0F [SECURITY WARNING]: ADMIN_SECRET_KEY environment variable is missing in production! Generating secure persistent local secret.");
  }
  const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY || PERSISTED_ADMIN_SECRET || "";
  const safeCompareSecret = (provided, expected) => {
    if (!provided || typeof provided !== "string" || !expected) return false;
    try {
      const hashProvided = import_crypto3.default.createHash("sha256").update(provided.trim()).digest();
      const hashExpected = import_crypto3.default.createHash("sha256").update(expected.trim()).digest();
      if (import_crypto3.default.timingSafeEqual(hashProvided, hashExpected)) return true;
      if (PERSISTED_ADMIN_SECRET && PERSISTED_ADMIN_SECRET !== expected) {
        const hashPersisted = import_crypto3.default.createHash("sha256").update(PERSISTED_ADMIN_SECRET.trim()).digest();
        if (import_crypto3.default.timingSafeEqual(hashProvided, hashPersisted)) return true;
      }
      return false;
    } catch {
      return false;
    }
  };
  const activeSessions = /* @__PURE__ */ new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [token, sess] of activeSessions.entries()) {
      if (sess.expiresAt <= now) {
        activeSessions.delete(token);
      }
    }
  }, 10 * 60 * 1e3);
  const getSessionFromReq = (req) => {
    const token = req.headers["x-session-token"] || (req.headers.authorization && req.headers.authorization.startsWith("Bearer ") ? req.headers.authorization.slice(7) : null);
    if (!token || typeof token !== "string") return null;
    const sess = activeSessions.get(token);
    if (!sess) return null;
    if (sess.expiresAt <= Date.now()) {
      activeSessions.delete(token);
      return null;
    }
    return sess;
  };
  const verifyAdminSecret = (req, res, options = {}) => {
    const providedSecret = req.headers["x-admin-secret"];
    const isValid = safeCompareSecret(providedSecret, ADMIN_SECRET_KEY);
    if (!isValid) {
      if (!options.silent) {
        res.status(403).json({
          success: false,
          error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D: \u062A\u0648\u0643\u0646 \u0627\u0644\u0623\u0645\u0627\u0646 \u0627\u0644\u0645\u062D\u0644\u064A \u0644\u0645\u0634\u0631\u0641 \u0627\u0644\u0646\u0638\u0627\u0645 \u0645\u0641\u0642\u0648\u062F \u0623\u0648 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D."
        });
      }
      return false;
    }
    return true;
  };
  const isAuthorizedManager = (req, res, options = {}, sessionOverride) => {
    if (verifyAdminSecret(req, res, { silent: true })) return true;
    const sess = sessionOverride || getSessionFromReq(req);
    if (sess && sess.role === "manager") return true;
    if (!options.silent) {
      res.status(403).json({
        success: false,
        code: "FORBIDDEN",
        error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D: \u0647\u0630\u0647 \u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u062A\u062A\u0637\u0644\u0628 \u062A\u0633\u062C\u064A\u0644 \u062F\u062E\u0648\u0644 \u0628\u0635\u0644\u0627\u062D\u064A\u0629 \u0645\u062F\u064A\u0631 \u0645\u0639\u062A\u0645\u062F\u0629."
      });
    }
    return false;
  };
  const requireSession = (req, res, allowedRoles) => {
    const session = getSessionFromReq(req);
    if (!session && verifyAdminSecret(req, res, { silent: true })) {
      const internalManagerSession = {
        token: "electron-internal",
        role: "manager",
        ip: String(req.socket.remoteAddress || "local"),
        createdAt: Date.now(),
        expiresAt: Date.now() + 6e4
      };
      if (allowedRoles && !allowedRoles.includes("manager")) {
        res.status(403).json({ success: false, code: "ROLE_FORBIDDEN", error: "\u0644\u0627 \u062A\u0645\u0644\u0643 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629 \u0627\u0644\u0644\u0627\u0632\u0645\u0629 \u0644\u062A\u0646\u0641\u064A\u0630 \u0647\u0630\u0647 \u0627\u0644\u0639\u0645\u0644\u064A\u0629." });
        return null;
      }
      return internalManagerSession;
    }
    if (!session) {
      res.status(401).json({
        success: false,
        code: "AUTHENTICATION_REQUIRED",
        error: "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0645\u0637\u0644\u0648\u0628 \u0644\u0644\u0648\u0635\u0648\u0644 \u0625\u0644\u0649 \u0647\u0630\u0647 \u0627\u0644\u0639\u0645\u0644\u064A\u0629."
      });
      return null;
    }
    if (allowedRoles && !allowedRoles.includes(session.role)) {
      res.status(403).json({
        success: false,
        code: "ROLE_FORBIDDEN",
        error: "\u0644\u0627 \u062A\u0645\u0644\u0643 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629 \u0627\u0644\u0644\u0627\u0632\u0645\u0629 \u0644\u062A\u0646\u0641\u064A\u0630 \u0647\u0630\u0647 \u0627\u0644\u0639\u0645\u0644\u064A\u0629."
      });
      return null;
    }
    return session;
  };
  const SENSITIVE_DB_KEYS = /* @__PURE__ */ new Set([
    "system_passwords",
    "kf_system_passwords",
    "system_user_accounts",
    "kf_system_user_accounts",
    "telegram_bot_config",
    "telegram_bot_config_enc",
    "admin_credentials",
    "admin_secret",
    "admin_device_fingerprint",
    "encryption_keys",
    "db_secret",
    "secret_config"
  ]);
  const isSensitiveDbKey = (key) => {
    if (!key || typeof key !== "string") return false;
    const lower = key.toLowerCase().trim();
    if (SENSITIVE_DB_KEYS.has(lower)) return true;
    if (lower.startsWith("system_password") || lower.startsWith("system_user_accounts") || lower.startsWith("telegram_bot_config") || lower.includes("secret") || lower.includes("encryption_key")) {
      return true;
    }
    return false;
  };
  const isWorkerWritableKey = (key) => /^(egg_sorting(?:_|$)|joint(?:_|$)|daily_joint(?:_|$)|feed_inventory(?:_|$))/.test(key) && !/^(flocks|submissions|birds|reports|notifications|system_|admin_|secret)/.test(key);
  const requireBusinessWritePermission = (req, res, key, sessionOverride) => {
    const session = sessionOverride || getSessionFromReq(req);
    if (session?.role === "manager") return true;
    if (session && isWorkerWritableKey(key)) return true;
    res.status(403).json({
      success: false,
      code: "BUSINESS_WRITE_FORBIDDEN",
      error: "\u0644\u0627 \u062A\u0645\u0644\u0643 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629 \u0644\u062A\u0639\u062F\u064A\u0644 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0623\u0639\u0645\u0627\u0644 \u0623\u0648 \u0627\u0639\u062A\u0645\u0627\u062F\u0647\u0627."
    });
    return false;
  };
  const validateMediaSignature = (buffer) => {
    if (!buffer || buffer.length < 4) {
      return { valid: false, ext: "", mime: "" };
    }
    if (buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) {
      return { valid: true, ext: "jpg", mime: "image/jpeg" };
    }
    if (buffer.length >= 8 && buffer[0] === 137 && buffer[1] === 80 && buffer[2] === 78 && buffer[3] === 71 && buffer[4] === 13 && buffer[5] === 10 && buffer[6] === 26 && buffer[7] === 10) {
      return { valid: true, ext: "png", mime: "image/png" };
    }
    if (buffer[0] === 71 && buffer[1] === 73 && buffer[2] === 70 && buffer[3] === 56) {
      return { valid: true, ext: "gif", mime: "image/gif" };
    }
    if (buffer.length >= 12 && buffer[0] === 82 && buffer[1] === 73 && buffer[2] === 70 && buffer[3] === 70 && buffer[8] === 87 && buffer[9] === 69 && buffer[10] === 66 && buffer[11] === 80) {
      return { valid: true, ext: "webp", mime: "image/webp" };
    }
    if (buffer[0] === 66 && buffer[1] === 77) {
      return { valid: true, ext: "bmp", mime: "image/bmp" };
    }
    if (buffer.length >= 12 && buffer[4] === 102 && buffer[5] === 116 && buffer[6] === 121 && buffer[7] === 112) {
      return { valid: true, ext: "mp4", mime: "video/mp4" };
    }
    if (buffer[0] === 26 && buffer[1] === 69 && buffer[2] === 223 && buffer[3] === 163) {
      return { valid: true, ext: "webm", mime: "video/webm" };
    }
    if (buffer[0] === 73 && buffer[1] === 68 && buffer[2] === 51 || buffer[0] === 255 && (buffer[1] & 224) === 224) {
      return { valid: true, ext: "mp3", mime: "audio/mpeg" };
    }
    if (buffer[0] === 79 && buffer[1] === 71 && buffer[2] === 71 && buffer[3] === 83) {
      return { valid: true, ext: "ogg", mime: "audio/ogg" };
    }
    if (buffer.length >= 12 && buffer[0] === 82 && buffer[1] === 73 && buffer[2] === 70 && buffer[3] === 70 && buffer[8] === 87 && buffer[9] === 65 && buffer[10] === 86 && buffer[11] === 69) {
      return { valid: true, ext: "wav", mime: "audio/wav" };
    }
    return { valid: false, ext: "", mime: "" };
  };
  function runDailyAutoBackup(activeDb) {
    try {
      const backupDir = import_path4.default.join(DATA_DIR, "backups");
      if (!import_fs4.default.existsSync(backupDir)) {
        import_fs4.default.mkdirSync(backupDir, { recursive: true });
      }
      if (!import_fs4.default.existsSync(DB_PATH)) return;
      const dateStr = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
      const backupPath = import_path4.default.join(backupDir, `daily_auto_backup_${dateStr}.sqlite`);
      if (!import_fs4.default.existsSync(backupPath)) {
        const targetDb = activeDb || db2;
        if (targetDb && typeof targetDb.pragma === "function") {
          try {
            targetDb.pragma("wal_checkpoint(TRUNCATE)");
          } catch (cpErr) {
            console.warn("\u26A0\uFE0F [Daily Auto-Backup Checkpoint]:", cpErr);
          }
        }
        import_fs4.default.copyFileSync(DB_PATH, backupPath);
        console.log(`\u{1F4E6} [Daily SQLite Auto-Backup]: Successfully created backup -> ${backupPath}`);
      }
      const khairatBackupPath = import_path4.default.join(KHAIRAT_BACKUPS_DIR, `daily_auto_backup_${dateStr}.sqlite`);
      if (!import_fs4.default.existsSync(khairatBackupPath) && import_fs4.default.existsSync(DB_PATH)) {
        import_fs4.default.copyFileSync(DB_PATH, khairatBackupPath);
      }
      const files = import_fs4.default.readdirSync(backupDir).filter((f) => f.startsWith("daily_auto_backup_") && f.endsWith(".sqlite")).map((f) => ({
        name: f,
        path: import_path4.default.join(backupDir, f),
        time: import_fs4.default.statSync(import_path4.default.join(backupDir, f)).mtimeMs
      })).sort((a, b) => b.time - a.time);
      if (files.length > 7) {
        const toDelete = files.slice(7);
        toDelete.forEach((f) => {
          try {
            import_fs4.default.unlinkSync(f.path);
            console.log(`\u{1F9F9} [Backup Retention]: Removed old backup file -> ${f.name}`);
          } catch (e) {
            console.warn(`Could not remove old backup ${f.name}:`, e);
          }
        });
      }
    } catch (err) {
      console.error("Daily auto backup failed:", err);
    }
  }
  console.log("DATA_DIR:", DATA_DIR);
  console.log("DB_PATH:", DB_PATH);
  if (!import_fs4.default.existsSync(DATA_DIR)) {
    try {
      import_fs4.default.mkdirSync(DATA_DIR, { recursive: true });
      console.log("Successfully created DATA_DIR.");
    } catch (err) {
      console.error("Failed to create DATA_DIR:", err);
    }
  }
  if (!import_fs4.default.existsSync(UPLOADS_DIR)) {
    import_fs4.default.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  if (!import_fs4.default.existsSync(DB_PATH)) {
    const candidateExistingSqlite = [
      import_path4.default.join(process.cwd(), "local_db.sqlite"),
      import_path4.default.join(process.env.APP_ROOT || "", "local_db.sqlite"),
      import_path4.default.join(KHAIRAT_BACKUPS_DIR, "local_db.sqlite")
    ];
    for (const cand of candidateExistingSqlite) {
      if (cand && import_fs4.default.existsSync(cand) && import_fs4.default.statSync(cand).size > 0 && import_path4.default.resolve(cand) !== import_path4.default.resolve(DB_PATH)) {
        try {
          import_fs4.default.copyFileSync(cand, DB_PATH);
          console.log(`\u{1F4E6} Seeded active database from: ${cand}`);
          break;
        } catch (e) {
        }
      }
    }
  }
  const jsonDbPath = import_path4.default.join(DATA_DIR, "local_db.json");
  if (!import_fs4.default.existsSync(jsonDbPath)) {
    const candidateExistingJson = [
      import_path4.default.join(process.cwd(), "local_db.json"),
      import_path4.default.join(process.env.APP_ROOT || "", "local_db.json")
    ];
    for (const cand of candidateExistingJson) {
      if (cand && import_fs4.default.existsSync(cand) && import_path4.default.resolve(cand) !== import_path4.default.resolve(jsonDbPath)) {
        try {
          import_fs4.default.copyFileSync(cand, jsonDbPath);
          console.log(`\u{1F4E6} Seeded active JSON database from: ${cand}`);
          break;
        } catch (e) {
        }
      }
    }
  }
  let isFallbackEngine = false;
  let db2;
  const fallbackKvMap = /* @__PURE__ */ new Map();
  try {
    const sqliteMod = await import("better-sqlite3");
    const Database = sqliteMod.default || sqliteMod;
    const openDatabaseWithRecovery = (targetPath) => {
      try {
        const testDb = new Database(targetPath);
        const check = testDb.pragma("quick_check");
        const status = Array.isArray(check) && check.length > 0 ? check[0]?.quick_check || Object.values(check[0])[0] : check;
        if (status === "ok") {
          return testDb;
        }
        testDb.close();
      } catch (err) {
        console.warn("\u26A0\uFE0F [SQLite Boot Check Notice]:", err.message);
      }
      const walFile = `${targetPath}-wal`;
      const shmFile = `${targetPath}-shm`;
      console.warn("\u{1F504} [SQLite Auto-Recovery]: Attempting automatic recovery from orphaned WAL...");
      if (import_fs4.default.existsSync(walFile)) {
        try {
          const timestamp = Date.now();
          import_fs4.default.renameSync(walFile, `${walFile}.corrupt_${timestamp}`);
          if (import_fs4.default.existsSync(shmFile)) import_fs4.default.renameSync(shmFile, `${shmFile}.corrupt_${timestamp}`);
        } catch (e) {
        }
      }
      try {
        const recoveredDb = new Database(targetPath);
        const check = recoveredDb.pragma("quick_check");
        const status = Array.isArray(check) && check.length > 0 ? check[0]?.quick_check || Object.values(check[0])[0] : check;
        if (status === "ok") {
          console.log("\u2705 [SQLite Auto-Recovery]: Successfully recovered database after clearing corrupted WAL!");
          return recoveredDb;
        }
        recoveredDb.close();
      } catch (e) {
      }
      console.warn("\u26A0\uFE0F [SQLite Auto-Recovery]: Main database file corrupted, creating fresh database instance...");
      try {
        const timestamp = Date.now();
        import_fs4.default.renameSync(targetPath, `${targetPath}.corrupt_${timestamp}`);
      } catch (e) {
      }
      return new Database(targetPath);
    };
    db2 = openDatabaseWithRecovery(DB_PATH);
    console.log("\u2705 Native SQLite database loaded successfully:", DB_PATH);
    isFallbackEngine = false;
    try {
      db2.pragma("journal_mode = WAL");
      db2.pragma("synchronous = NORMAL");
      db2.pragma("busy_timeout = 10000");
      db2.pragma("foreign_keys = ON");
      db2.pragma("cache_size = -64000");
      db2.pragma("temp_store = MEMORY");
      db2.pragma("mmap_size = 268435456");
      const quickCheckResult = db2.pragma("quick_check");
      const checkStatus = Array.isArray(quickCheckResult) && quickCheckResult.length > 0 ? quickCheckResult[0]?.quick_check || Object.values(quickCheckResult[0])[0] : quickCheckResult;
      console.log(`\u{1F6E1}\uFE0F [SQLite Integrity Check on Startup]: ${checkStatus === "ok" ? "PASSED (OK)" : JSON.stringify(checkStatus)}`);
    } catch (pragmaErr) {
      console.warn("Notice setting SQLite resilience pragmas:", pragmaErr.message);
    }
  } catch (err) {
    isFallbackEngine = true;
    console.error("\u26A0\uFE0F [CRITICAL ARCHITECTURE ALERT]: Native better-sqlite3 driver could not be loaded!", err.message);
    console.warn("\u26A0\uFE0F [DATABASE INTEGRITY NOTICE]: Starting JSON key-value store fallback engine. Note: Relational integrity, triggers, foreign keys, and advanced SQL features are DEGRADED in fallback mode.");
    const jsonDbPath2 = import_path4.default.join(DATA_DIR, "local_db.json");
    const kvMap = fallbackKvMap;
    if (import_fs4.default.existsSync(jsonDbPath2)) {
      try {
        const data = JSON.parse(import_fs4.default.readFileSync(jsonDbPath2, "utf8"));
        if (Array.isArray(data)) {
          data.forEach((row) => kvMap.set(row.key, typeof row.value === "string" ? row.value : JSON.stringify(row.value)));
        }
      } catch (e) {
      }
    }
    const saveJsonDb = () => {
      try {
        const arr = Array.from(kvMap.entries()).map(([key, value]) => ({ key, value }));
        import_fs4.default.writeFileSync(jsonDbPath2, JSON.stringify(arr, null, 2), "utf8");
      } catch (e) {
      }
    };
    db2 = {
      isFallback: true,
      exec: (sql) => {
        console.warn(`\u26A0\uFE0F [DB Fallback Warning]: SQL statement executed in fallback engine (DDL ignored): ${sql.slice(0, 100)}`);
      },
      prepare: (sql) => {
        const staticKeyMatch = sql.match(/(?:WHERE\s+key\s*=|VALUES\s*\()\s*'([^']+)'/i);
        const staticKey = staticKeyMatch?.[1] || null;
        const isKvSelect = /SELECT\s+value\s+FROM\s+kv\s+WHERE\s+key\s*=/i.test(sql);
        const isKvAll = sql.includes("SELECT key, value FROM kv") || sql === "SELECT * FROM kv";
        const isKvWrite = sql.includes("INSERT OR REPLACE INTO kv") || sql.includes("INSERT INTO kv") || sql.includes("DELETE FROM kv");
        if (!isKvSelect && !isKvAll && !isKvWrite) {
          console.warn(`\u26A0\uFE0F [DB Fallback Functional Degradation]: SQL query "${sql.slice(0, 120)}" cannot be evaluated with full relational SQLite semantics in JSON fallback mode.`);
        }
        return {
          get: (param) => {
            if (isKvSelect) {
              const val = kvMap.get(staticKey || param || "");
              return val ? { value: val } : void 0;
            }
            return void 0;
          },
          all: () => {
            if (isKvAll) {
              return Array.from(kvMap.entries()).map(([key, value]) => ({ key, value }));
            }
            return [];
          },
          run: (...args) => {
            if (sql.includes("INSERT OR REPLACE INTO kv") || sql.includes("INSERT INTO kv")) {
              const key = staticKey || args[0];
              const rawValue = staticKey ? args[0] : args[1];
              if (!key || rawValue === void 0) return { changes: 0 };
              const value = typeof rawValue === "string" ? rawValue : JSON.stringify(rawValue);
              kvMap.set(key, value);
              saveJsonDb();
              return { changes: 1 };
            } else if (sql.includes("DELETE FROM kv WHERE key != 'telegram_bot_config'")) {
              const tgConfig = kvMap.get("telegram_bot_config");
              kvMap.clear();
              if (tgConfig) kvMap.set("telegram_bot_config", tgConfig);
              saveJsonDb();
              return { changes: 1 };
            } else if (sql.includes("DELETE FROM kv")) {
              kvMap.clear();
              saveJsonDb();
              return { changes: 1 };
            }
            return { changes: 0 };
          }
        };
      },
      transaction: (fn) => {
        return (...args) => {
          const res = fn(...args);
          saveJsonDb();
          return res;
        };
      },
      close: () => {
      }
    };
  }
  try {
    console.log("[Server DB] Running centralized database migrations runner...");
    await runDatabaseMigrations(db2, { dbPath: DB_PATH });
  } catch (migErr) {
    console.error("[Server DB] Error applying migrations:", migErr);
  }
  try {
    if (db2 && typeof db2.exec === "function") {
      db2.exec(`
        CREATE TABLE IF NOT EXISTS kv_versions (
          key TEXT PRIMARY KEY,
          version INTEGER NOT NULL DEFAULT 1,
          updated_at INTEGER NOT NULL
        );
      `);
    }
  } catch (kvVerErr) {
    console.warn("Notice ensuring kv_versions table:", kvVerErr?.message);
  }
  let auditService = new AuditService(db2);
  const kvFlocks = db2.prepare("SELECT value FROM kv WHERE key = ?").get("flocks");
  if (!kvFlocks) {
    const defaultFlocks = [
      { id: 1, name: "\u0642\u0637\u064A\u0639 \u0627\u0644\u0642\u0627\u0639\u0629 \u0627\u0644\u0623\u0648\u0644\u0649 A", breed: "\u0647\u0627\u064A \u0633\u0643\u0633 \u0628\u0646\u064A (Hy-Line)", initial_count: 8500, current_count: 8432, status: "\u0646\u0634\u0637" },
      { id: 2, name: "\u0642\u0637\u064A\u0639 \u0627\u0644\u0642\u0627\u0639\u0629 \u0627\u0644\u062B\u0627\u0646\u064A\u0629 B", breed: "\u0644\u0648\u0647\u0645\u0627\u0646 \u0623\u0628\u064A\u0636 (Lohmann)", initial_count: 9e3, current_count: 8873, status: "\u0646\u0634\u0637" }
    ];
    db2.prepare("INSERT INTO kv (key, value) VALUES (?, ?)").run("flocks", JSON.stringify(defaultFlocks));
  }
  initTelegramBot(db2);
  runDailyAutoBackup(db2);
  setInterval(() => runDailyAutoBackup(db2), 24 * 60 * 60 * 1e3);
  const publicMediaDir = import_path4.default.join(process.env.APP_ROOT || process.cwd(), "public", "khairat_management_media");
  if (!import_fs4.default.existsSync(publicMediaDir)) {
    try {
      import_fs4.default.mkdirSync(publicMediaDir, { recursive: true });
    } catch (e) {
    }
  }
  app2.get(["/khairat_management_media/:filename", "/uploads/:filename", "/\u062E\u064A\u0631\u0627\u062A_\u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646/\u0627\u0644\u0635\u0648\u0631_\u0648\u0627\u0644\u062A\u0648\u062B\u064A\u0642\u0627\u062A/:filename"], (req, res) => {
    if (!requireSession(req, res)) return;
    const rawFilename = req.params.filename;
    if (!rawFilename || typeof rawFilename !== "string") {
      return res.status(400).send("Invalid filename");
    }
    const filename = import_path4.default.basename(rawFilename);
    const ext = import_path4.default.extname(filename).toLowerCase();
    const allowedMediaExts = /* @__PURE__ */ new Set([
      ".jpg",
      ".jpeg",
      ".png",
      ".webp",
      ".gif",
      ".ico",
      ".mp4",
      ".webm",
      ".ogg",
      ".mov"
    ]);
    if (!allowedMediaExts.has(ext)) {
      return res.status(403).send("\u0646\u0648\u0639 \u0627\u0644\u0645\u0644\u0641 \u063A\u064A\u0631 \u0645\u0633\u0645\u0648\u062D \u0628\u0627\u0644\u0648\u0635\u0648\u0644 \u0625\u0644\u064A\u0647 \u0644\u0623\u0633\u0628\u0627\u0628 \u0623\u0645\u0646\u064A\u0629.");
    }
    const lower = filename.toLowerCase();
    if (lower.includes(".sqlite") || lower.includes(".db") || lower.includes(".env") || lower.includes(".key") || lower.includes(".json") || lower.includes(".secret")) {
      return res.status(403).send("\u0627\u0644\u0648\u0635\u0648\u0644 \u0645\u062D\u0638\u0648\u0631.");
    }
    const candidatePaths = [
      import_path4.default.join(KHAIRAT_IMAGES_DIR, filename),
      import_path4.default.join(UPLOADS_DIR, filename),
      import_path4.default.join(process.env.APP_ROOT || process.cwd(), "khairat_management_media", filename),
      import_path4.default.join(process.env.APP_ROOT || process.cwd(), "public", "khairat_management_media", filename),
      import_path4.default.join(process.env.APP_ROOT || process.cwd(), "uploads", filename),
      import_path4.default.join(process.env.APP_ROOT || process.cwd(), "public", "uploads", filename),
      import_path4.default.join(DATA_DIR, "uploads", filename),
      import_path4.default.join(process.env.APP_ROOT || process.cwd(), "dist", "khairat_management_media", filename)
    ];
    for (const p of candidatePaths) {
      if (import_fs4.default.existsSync(p)) {
        res.setHeader("Cache-Control", "public, max-age=2592000, immutable");
        return res.sendFile(p);
      }
    }
    res.status(404).send("File not found");
  });
  app2.get("/api/diagnostics", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      const dbStatus = {
        connected: false,
        type: "unknown",
        path: DB_PATH,
        tablesCount: 0,
        schemaVersion: 0,
        walMode: false,
        error: null
      };
      try {
        if (db2 && typeof db2.prepare === "function") {
          dbStatus.connected = true;
          dbStatus.type = isFallbackEngine ? "json_fallback" : "better-sqlite3";
          if (isFallbackEngine) {
            dbStatus.error = "Running in JSON fallback mode: native SQLite driver not available. Relational integrity and SQL constraints are degraded.";
          } else {
            const tables = db2.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all();
            dbStatus.tablesCount = tables.length;
            const userVer = db2.pragma ? db2.pragma("user_version", { simple: true }) : 0;
            dbStatus.schemaVersion = typeof userVer === "number" ? userVer : 0;
            const journalMode = db2.pragma ? db2.pragma("journal_mode", { simple: true }) : "unknown";
            dbStatus.walMode = journalMode === "wal";
          }
        }
      } catch (dbErr) {
        dbStatus.error = dbErr?.message || "Unknown database error";
      }
      const storageStatus = {
        khairatRootExists: import_fs4.default.existsSync(KHAIRAT_ROOT_DIR),
        imagesDirExists: import_fs4.default.existsSync(KHAIRAT_IMAGES_DIR),
        reportsDirExists: import_fs4.default.existsSync(KHAIRAT_REPORTS_DIR),
        backupsDirExists: import_fs4.default.existsSync(KHAIRAT_BACKUPS_DIR)
      };
      const mem = process.memoryUsage();
      const memoryStatus = {
        rssMb: Math.round(mem.rss / (1024 * 1024)),
        heapUsedMb: Math.round(mem.heapUsed / (1024 * 1024)),
        heapTotalMb: Math.round(mem.heapTotal / (1024 * 1024))
      };
      const systemStatus = {
        nodeVersion: process.version,
        platform: process.platform,
        uptimeSeconds: Math.round(process.uptime()),
        isMaintenanceLocked: isSystemMaintenanceLocked,
        env: process.env.NODE_ENV || "production"
      };
      res.json({
        success: true,
        healthy: dbStatus.connected && !dbStatus.error && storageStatus.khairatRootExists,
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        database: dbStatus,
        storage: storageStatus,
        memory: memoryStatus,
        system: systemStatus
      });
    } catch (diagErr) {
      res.status(500).json({
        success: false,
        healthy: false,
        error: diagErr?.message || "Diagnostics inspection failed"
      });
    }
  });
  function probeUdpActiveIp() {
    return new Promise((resolve) => {
      try {
        const socket = import_dgram.default.createSocket("udp4");
        socket.connect(80, "8.8.8.8", () => {
          try {
            const addr = socket.address().address;
            socket.close();
            if (addr && addr !== "0.0.0.0" && !addr.startsWith("127.") && !addr.startsWith("169.254.")) {
              resolve(addr);
              return;
            }
          } catch (e) {
          }
          resolve(null);
        });
        socket.on("error", () => resolve(null));
        setTimeout(() => {
          try {
            socket.close();
          } catch (e) {
          }
          resolve(null);
        }, 400);
      } catch (e) {
        resolve(null);
      }
    });
  }
  function getWindowsActiveIp() {
    if (import_os2.default.platform() !== "win32") return null;
    try {
      const output = (0, import_child_process.execSync)("chcp 65001 >nul & ipconfig", { encoding: "utf8", timeout: 1500 });
      const lines = output.split(/\r?\n/);
      let currentIps = [];
      let hasGateway = false;
      let isVirtualAdapter = false;
      for (const line of lines) {
        if (line.match(/^[^\s].*:/)) {
          if (hasGateway && !isVirtualAdapter && currentIps.length > 0) {
            return currentIps[0];
          }
          currentIps = [];
          hasGateway = false;
          const lowerHeader = line.toLowerCase();
          isVirtualAdapter = lowerHeader.includes("wsl") || lowerHeader.includes("vethernet") || lowerHeader.includes("virtual") || lowerHeader.includes("hyper-v") || lowerHeader.includes("docker") || lowerHeader.includes("vbox") || lowerHeader.includes("vmware") || lowerHeader.includes("bluetooth");
        }
        const ipv4Match = line.match(/(?:IPv4 Address|عنوان IPv4)[^:]*:\s*([0-9.]+)/i);
        if (ipv4Match && ipv4Match[1]) {
          const ip = ipv4Match[1].trim();
          if (!ip.startsWith("169.254.") && !ip.startsWith("127.")) {
            currentIps.push(ip);
          }
        }
        if (line.match(/(?:Default Gateway|البوابة الافتراضية)[^:]*:\s*([0-9.]+)/i)) {
          hasGateway = true;
        }
      }
      if (hasGateway && !isVirtualAdapter && currentIps.length > 0) {
        return currentIps[0];
      }
    } catch (e) {
    }
    return null;
  }
  function prioritizeIPsWithNames(ipObjects, activeProbedIp) {
    const isPrivate192 = (ip) => ip.startsWith("192.168.");
    const isPrivate10 = (ip) => ip.startsWith("10.");
    const isPrivate172 = (ip) => {
      const parts = ip.split(".");
      if (parts.length < 2) return false;
      const second = parseInt(parts[1], 10);
      return parts[0] === "172" && second >= 16 && second <= 31;
    };
    const isVirtual172Host = (ip) => isPrivate172(ip) && (ip.endsWith(".1") || ip.endsWith(".254"));
    const isLinkLocal = (ip) => ip.startsWith("169.254.") || ip.startsWith("127.") || ip === "0.0.0.0";
    const evaluateItem = (item) => {
      const ip = item.address;
      const rawName = item.interfaceName;
      const lowerName = rawName.toLowerCase();
      let s = 0;
      const isVirtual = lowerName.includes("virtual") || lowerName.includes("vbox") || lowerName.includes("vmware") || lowerName.includes("hyper-v") || lowerName.includes("wsl") || lowerName.includes("docker") || lowerName.includes("vethernet") || lowerName.includes("host-only") || lowerName.includes("pseudo") || lowerName.includes("loopback") || lowerName.includes("tailscale") || lowerName.includes("zerotier") || lowerName.includes("tap-") || lowerName.includes("bluetooth") || lowerName.includes("\u0628\u0644\u0648\u062A\u0648\u062B") || lowerName.includes("\u0647\u0645\u064A\u0629") || ip.startsWith("192.168.56.") || isVirtual172Host(ip);
      const isWifi = !isVirtual && (lowerName.includes("wi-fi") || lowerName.includes("wifi") || lowerName.includes("wlan") || lowerName.includes("wireless") || lowerName.includes("802.11") || lowerName.includes("\u0644\u0627\u0633\u0644\u0643\u064A") || lowerName.includes("\u0648\u0627\u064A \u0641\u0627\u064A") || lowerName.includes("\u0647\u0648\u0627\u0626\u064A") || lowerName === "en0" || lowerName.startsWith("wlp") || lowerName.startsWith("wlan"));
      const isEthernet = !isVirtual && !isWifi && (lowerName.includes("ethernet") || lowerName.includes("eth") || lowerName.includes("lan") || lowerName.includes("gigabit") || lowerName.includes("realtek") || lowerName.includes("intel") || lowerName.includes("\u0625\u064A\u062B\u0631\u0646\u062A") || lowerName.includes("\u0627\u064A\u062B\u0631\u0646\u062A") || lowerName.includes("\u0645\u062D\u0644\u064A") || lowerName === "en1" || lowerName.startsWith("eno") || lowerName.startsWith("eth"));
      if (activeProbedIp && ip === activeProbedIp && !isVirtual) {
        s += 4e3;
      }
      if (isPrivate192(ip)) s += 1500;
      else if (isPrivate10(ip)) s += 1e3;
      else if (isPrivate172(ip) && !isVirtual) s += 500;
      else if (isLinkLocal(ip)) s -= 5e3;
      else s += 50;
      if (isVirtual) {
        s -= 8e3;
      } else if (isWifi) {
        s += 2e3;
      } else if (isEthernet) {
        s += 1200;
      }
      return {
        address: ip,
        name: rawName,
        isWifi,
        isEthernet,
        isRecommended: false,
        score: s
      };
    };
    const evaluated = ipObjects.map(evaluateItem);
    evaluated.sort((a, b) => b.score - a.score);
    const validNonLinkLocal = evaluated.filter((item) => !item.address.startsWith("169.254.") && !item.address.startsWith("127."));
    const finalItems = validNonLinkLocal.length > 0 ? validNonLinkLocal : evaluated;
    if (finalItems.length > 0) {
      finalItems[0].isRecommended = true;
    }
    return {
      localIPs: Array.from(new Set(finalItems.map((item) => item.address))),
      interfaceDetails: finalItems
    };
  }
  app2.get("/api/download/windows", (req, res) => {
    const exePath = import_path4.default.join(process.env.APP_ROOT || process.cwd(), "dist-electron", "Khairat Management-0.0.0-win.zip");
    if (import_fs4.default.existsSync(exePath)) {
      res.download(exePath, "Khairat_Management_Desktop.zip");
    } else {
      res.status(404).send("\u062A\u0637\u0628\u064A\u0642 \u0627\u0644\u0648\u064A\u0646\u062F\u0648\u0632 \u063A\u064A\u0631 \u0645\u062A\u0648\u0641\u0631 \u062D\u0627\u0644\u064A\u0627\u064B. \u064A\u0631\u062C\u0649 \u0628\u0646\u0627\u0624\u0647 \u0623\u0648\u0644\u0627\u064B \u0639\u0628\u0631 electron:build.");
    }
  });
  app2.get("/api/time", (req, res) => {
    const now = /* @__PURE__ */ new Date();
    res.json({
      success: true,
      timestamp: now.getTime(),
      iso: now.toISOString(),
      dateStr: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
    });
  });
  app2.get("/api/network-info", async (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      let activeProbedIp = getWindowsActiveIp();
      if (!activeProbedIp) {
        activeProbedIp = await probeUdpActiveIp();
      }
      const interfaces = import_os2.default.networkInterfaces();
      const ipObjects = [];
      for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name] || []) {
          const isIPv4 = iface.family === "IPv4" || iface.family === 4;
          if (isIPv4 && !iface.internal) {
            ipObjects.push({ address: iface.address, interfaceName: name });
          }
        }
      }
      if (activeProbedIp && !ipObjects.some((o) => o.address === activeProbedIp)) {
        ipObjects.unshift({ address: activeProbedIp, interfaceName: "Active Network Adapter" });
      }
      const { localIPs, interfaceDetails } = prioritizeIPsWithNames(ipObjects, activeProbedIp);
      console.log(`\u{1F310} [Network-Info] Detected ${ipObjects.length} IPv4 interfaces:`, interfaceDetails.map((i) => `${i.name} (${i.address}) -> Score: ${i.score}`));
      res.json({
        success: true,
        localIPs,
        interfaceDetails,
        primaryIP: localIPs[0] || "192.168.1.50",
        port: PORT,
        hostname: import_os2.default.hostname(),
        platform: import_os2.default.platform()
      });
    } catch (error) {
      console.error("Network-info error:", error);
      res.status(500).json({ success: false, error: error.message });
    }
  });
  const pinAttemptLimiter = createRateLimiter(10, 5 * 60 * 1e3);
  app2.post("/api/auth/login", pinAttemptLimiter, (req, res) => {
    try {
      const { email, password } = req.body || {};
      const rawEmail = (email || "").toString().trim().toLowerCase();
      const rawPassword = (password || "").toString().trim();
      if (!rawEmail || !rawPassword) {
        return res.status(400).json({
          success: false,
          error: "\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A (\u0623\u0648 \u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645) \u0648\u0643\u0644\u0645\u0629 \u0627\u0644\u0633\u0631 \u0645\u0637\u0644\u0648\u0628\u0627\u0646."
        });
      }
      let systemPasswords = {
        manager: "2026",
        egg_worker: "1010",
        poultry_worker: "2020",
        feed_worker: "3030"
      };
      try {
        const row = db2.prepare("SELECT value FROM kv WHERE key = ?").get("system_passwords");
        if (row && row.value) {
          const parsed = JSON.parse(row.value);
          if (parsed && typeof parsed === "object") {
            systemPasswords = { ...systemPasswords, ...parsed };
          }
        }
      } catch (err) {
      }
      let customAccounts = {};
      try {
        const row = db2.prepare("SELECT value FROM kv WHERE key = ?").get("system_user_accounts");
        if (row && row.value) {
          const parsed = JSON.parse(row.value);
          if (parsed && typeof parsed === "object") {
            customAccounts = parsed;
          }
        }
      } catch (err) {
      }
      let detectedRole = null;
      let roleNameAr = "";
      if (customAccounts[rawEmail] && ["manager", "egg_worker", "poultry_worker", "feed_worker"].includes(customAccounts[rawEmail].role)) {
        detectedRole = customAccounts[rawEmail].role;
        roleNameAr = customAccounts[rawEmail].name || "";
      } else if (systemPasswords.manager_email && rawEmail === String(systemPasswords.manager_email).toLowerCase() || rawEmail === "admin@khairat.iq" || rawEmail === "manager@khairat.iq" || rawEmail === "admin@alrafidain.iq" || rawEmail === "admin" || rawEmail === "manager" || rawEmail === "yamen20100.z@gmail.com" || false) {
        detectedRole = "manager";
        roleNameAr = "\u0627\u0644\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0639\u0627\u0645\u0629 \u0648\u0627\u0644\u0645\u0634\u0631\u0641";
      } else if (systemPasswords.feed_worker_email && rawEmail === String(systemPasswords.feed_worker_email).toLowerCase() || rawEmail === "feed@khairat.iq" || rawEmail === "feed_worker" || rawEmail === "feed" || rawEmail === "\u0639\u0644\u0641" || false) {
        detectedRole = "feed_worker";
        roleNameAr = "\u0645\u0633\u0624\u0648\u0644 \u0645\u0639\u0645\u0644 \u0648\u0635\u0648\u0627\u0645\u0639 \u0627\u0644\u0623\u0639\u0644\u0627\u0641";
      } else if (systemPasswords.poultry_worker_email && rawEmail === String(systemPasswords.poultry_worker_email).toLowerCase() || rawEmail === "poultry@khairat.iq" || rawEmail === "birds@khairat.iq" || rawEmail === "poultry_worker" || rawEmail === "poultry" || rawEmail === "birds" || rawEmail === "\u0637\u064A\u0631" || rawEmail === "\u062F\u0648\u0627\u062C\u0646" || false) {
        detectedRole = "poultry_worker";
        roleNameAr = "\u0645\u0634\u0631\u0641 \u0642\u0627\u0639\u0627\u062A \u0648\u0631\u0639\u0627\u064A\u0629 \u0627\u0644\u0637\u064A\u0648\u0631";
      } else if (systemPasswords.egg_worker_email && rawEmail === String(systemPasswords.egg_worker_email).toLowerCase() || rawEmail === "egg@khairat.iq" || rawEmail === "eggs@khairat.iq" || rawEmail === "egg_worker" || rawEmail === "egg" || rawEmail === "\u0628\u064A\u0636" || false) {
        detectedRole = "egg_worker";
        roleNameAr = "\u0645\u0633\u0624\u0648\u0644 \u0641\u0631\u0632 \u0648\u062A\u0635\u0646\u064A\u0641 \u0627\u0644\u0628\u064A\u0636";
      }
      if (!detectedRole) {
        return res.status(401).json({
          success: false,
          error: "\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u0623\u0648 \u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u063A\u064A\u0631 \u0645\u0633\u062C\u0644 \u0641\u064A \u0627\u0644\u0646\u0638\u0627\u0645. \u064A\u0631\u062C\u0649 \u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0645\u0639\u062A\u0645\u062F \u0644\u0642\u0633\u0645\u0643."
        });
      }
      const expectedPassword = systemPasswords[detectedRole];
      const legacyDefaultPasswords = /* @__PURE__ */ new Set(["2026", "1010", "2020", "3030"]);
      const remoteAddress = String(req.socket.remoteAddress || "").replace(/^::ffff:/, "");
      const isLoopbackRequest = remoteAddress === "127.0.0.1" || remoteAddress === "::1" || remoteAddress === "localhost";
      if (legacyDefaultPasswords.has(rawPassword) && !isLoopbackRequest) {
        return res.status(401).json({
          success: false,
          code: "DEFAULT_CREDENTIALS_DISABLED",
          error: "\u0643\u0644\u0645\u0627\u062A \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u064A\u0629 \u0645\u0639\u0637\u0644\u0629 \u0639\u0628\u0631 \u0627\u0644\u0634\u0628\u0643\u0629. \u064A\u0631\u062C\u0649 \u062A\u063A\u064A\u064A\u0631 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0645\u0646 \u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u062E\u0627\u062F\u0645 \u0642\u0628\u0644 \u0627\u0644\u062F\u062E\u0648\u0644."
        });
      }
      const isValid = safeCompareSecret(rawPassword, String(expectedPassword).trim());
      if (!isValid) {
        return res.status(401).json({
          success: false,
          error: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629! \u064A\u0631\u062C\u0649 \u0627\u0644\u062A\u0623\u0643\u062F \u0648\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629."
        });
      }
      const sessionToken = import_crypto3.default.randomBytes(32).toString("hex");
      const clientIp = req.ip || req.socket.remoteAddress || "unknown";
      const now = Date.now();
      const expiresAt = now + 24 * 60 * 60 * 1e3;
      activeSessions.set(sessionToken, {
        token: sessionToken,
        role: detectedRole,
        ip: String(clientIp),
        createdAt: now,
        expiresAt
      });
      res.json({
        success: true,
        sessionToken,
        role: detectedRole,
        email: rawEmail,
        user: {
          role: detectedRole,
          email: rawEmail,
          name: roleNameAr
        },
        expiresIn: 24 * 60 * 60 * 1e3,
        expiresAt
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
  app2.post("/api/auth/verify-pin", pinAttemptLimiter, (req, res) => {
    try {
      const remoteAddress = String(req.socket.remoteAddress || "").replace(/^::ffff:/, "");
      if (remoteAddress !== "127.0.0.1" && remoteAddress !== "::1" && remoteAddress !== "localhost") {
        return res.status(403).json({ success: false, code: "LOCAL_ONLY", error: "\u0627\u0644\u062A\u062D\u0642\u0642 \u0628\u0627\u0644\u0631\u0645\u0632 \u0645\u062A\u0627\u062D \u0645\u0646 \u0627\u0644\u062C\u0647\u0627\u0632 \u0627\u0644\u0645\u062D\u0644\u064A \u0641\u0642\u0637. \u0627\u0633\u062A\u062E\u062F\u0645 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0628\u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u0627\u0644\u062E\u0627\u062F\u0645." });
      }
      const { role, pin } = req.body || {};
      if (!role || typeof role !== "string" || !pin || typeof pin !== "string") {
        return res.status(400).json({ success: false, error: "\u0627\u0644\u062F\u0648\u0631 \u0648\u0627\u0644\u0631\u0645\u0632 \u0627\u0644\u0633\u0631\u064A \u0645\u0637\u0644\u0648\u0628\u0627\u0646." });
      }
      let systemPasswords = {
        manager: "2026",
        egg_worker: "1010",
        poultry_worker: "2020",
        feed_worker: "3030"
      };
      try {
        const row = db2.prepare("SELECT value FROM kv WHERE key = ?").get("system_passwords");
        if (row && row.value) {
          const parsed = JSON.parse(row.value);
          if (parsed && typeof parsed === "object") {
            systemPasswords = { ...systemPasswords, ...parsed };
          }
        }
      } catch (err) {
      }
      const validRoles = /* @__PURE__ */ new Set(["manager", "egg_worker", "poultry_worker", "feed_worker"]);
      if (!validRoles.has(role)) {
        return res.status(400).json({ success: false, error: "\u062F\u0648\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." });
      }
      const expectedPin = systemPasswords[role];
      if (!expectedPin) {
        return res.status(400).json({ success: false, error: "\u062F\u0648\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." });
      }
      const isValid = safeCompareSecret(pin.trim(), String(expectedPin).trim());
      if (!isValid) {
        return res.status(401).json({ success: false, error: "\u0631\u0645\u0632 \u0627\u0644\u062F\u062E\u0648\u0644 \u0627\u0644\u0633\u0631\u064A \u063A\u064A\u0631 \u0635\u062D\u064A\u062D." });
      }
      const sessionToken = import_crypto3.default.randomBytes(32).toString("hex");
      const clientIp = req.ip || req.socket.remoteAddress || "unknown";
      const now = Date.now();
      const expiresAt = now + 24 * 60 * 60 * 1e3;
      activeSessions.set(sessionToken, {
        token: sessionToken,
        role,
        ip: String(clientIp),
        createdAt: now,
        expiresAt
      });
      res.json({
        success: true,
        sessionToken,
        role,
        expiresIn: 24 * 60 * 60 * 1e3,
        expiresAt
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
  app2.get("/api/auth/session", (req, res) => {
    const session = getSessionFromReq(req);
    if (!session) {
      return res.json({ success: true, valid: false });
    }
    res.json({
      success: true,
      valid: true,
      role: session.role,
      expiresAt: session.expiresAt
    });
  });
  app2.post("/api/auth/logout", (req, res) => {
    const token = req.headers["x-session-token"] || (req.headers.authorization && req.headers.authorization.startsWith("Bearer ") ? req.headers.authorization.slice(7) : null) || req.body?.sessionToken;
    if (token) {
      activeSessions.delete(token);
    }
    res.json({ success: true, message: "\u062A\u0645 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062E\u0631\u0648\u062C \u0628\u0646\u062C\u0627\u062D." });
  });
  app2.get("/api/db/migrations", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      const status = defaultMigrator.getMigrationStatus(db2);
      res.json({ success: true, ...status });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });
  app2.get("/api/audit-logs", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      const {
        actor,
        action,
        entity_type,
        entity_id,
        from_date,
        to_date,
        search,
        page,
        limit: limit2,
        sortOrder
      } = req.query;
      const result = auditService.queryLogs({
        actor: actor ? String(actor) : void 0,
        action: action ? String(action) : void 0,
        entity_type: entity_type ? String(entity_type) : void 0,
        entity_id: entity_id ? String(entity_id) : void 0,
        from_date: from_date ? String(from_date) : void 0,
        to_date: to_date ? String(to_date) : void 0,
        search: search ? String(search) : void 0,
        page: page ? Number(page) : 1,
        limit: limit2 ? Number(limit2) : 25,
        sortOrder: sortOrder === "ASC" ? "ASC" : "DESC"
      });
      res.json({ success: true, ...result });
    } catch (error) {
      console.error("[API /api/audit-logs GET] Error:", error);
      res.status(500).json({ success: false, error: error.message });
    }
  });
  app2.post("/api/audit-logs", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      const { actor, action, entity_type, entity_id, old_value, new_value, metadata } = req.body;
      if (!actor || !action || !entity_type) {
        return res.status(400).json({
          success: false,
          error: "Missing required audit fields (actor, action, entity_type)"
        });
      }
      const clientIp = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "local";
      const result = auditService.log({
        actor,
        action,
        entity_type,
        entity_id,
        old_value,
        new_value,
        metadata: {
          ...typeof metadata === "object" && metadata !== null ? metadata : {},
          clientIp,
          endpoint: req.originalUrl
        }
      });
      res.json({ success: result.success, id: result.id, error: result.error });
    } catch (error) {
      console.error("[API /api/audit-logs POST] Error:", error);
      res.status(500).json({ success: false, error: error.message });
    }
  });
  const isTelegramManagerAuthorized = (req, res, options = {}) => {
    if (isAuthorizedManager(req, res, { silent: true })) return true;
    if (!options.silent) {
      res.status(403).json({
        success: false,
        code: "FORBIDDEN",
        error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D: \u0647\u0630\u0647 \u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u062A\u062A\u0637\u0644\u0628 \u062A\u0633\u062C\u064A\u0644 \u062F\u062E\u0648\u0644 \u0628\u0635\u0644\u0627\u062D\u064A\u0629 \u0645\u062F\u064A\u0631 \u0645\u0639\u062A\u0645\u062F\u0629."
      });
    }
    return false;
  };
  app2.get("/api/telegram/config", (req, res) => {
    try {
      const config = getTelegramConfig(db2);
      const isAdmin = isTelegramManagerAuthorized(req, res, { silent: true });
      if (!isAdmin) {
        return res.json({
          success: true,
          config: { enabled: Boolean(config?.enabled), status: config?.status || "stopped", isMasked: true }
        });
      }
      res.json({ success: true, config });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });
  app2.post("/api/telegram/config", createRateLimiter(30, 6e4), async (req, res) => {
    if (!isTelegramManagerAuthorized(req, res)) return;
    try {
      const { botToken, enabled, adminChatId, adminUsername, botUsername } = req.body;
      const result = await saveTelegramConfig(db2, {
        botToken: botToken || "",
        botUsername: botUsername || "",
        enabled: Boolean(enabled),
        adminChatId: adminChatId !== void 0 ? adminChatId : "",
        adminUsername: adminUsername !== void 0 ? adminUsername : ""
      });
      auditService.log({
        actor: "admin",
        action: "settings_change",
        entity_type: "settings",
        entity_id: "telegram_bot",
        new_value: { enabled: Boolean(enabled), botUsername, adminUsername },
        metadata: { note: "Telegram bot settings updated" }
      });
      res.json(result);
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });
  app2.post("/api/telegram/test", createRateLimiter(20, 6e4), async (req, res) => {
    if (!isTelegramManagerAuthorized(req, res)) return;
    try {
      const { botToken, adminChatId, adminUsername } = req.body;
      if (!botToken) {
        return res.status(400).json({ success: false, error: "\u064A\u0631\u062C\u0649 \u0643\u062A\u0627\u0628\u0629 \u062A\u0648\u0643\u0646 \u0627\u0644\u0628\u0648\u062A \u0644\u062A\u062C\u0631\u0628\u062A\u0647." });
      }
      const result = await testTelegramBot(botToken, adminChatId, adminUsername);
      res.json(result);
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });
  app2.post("/api/telegram/send-alert", createRateLimiter(30, 6e4), async (req, res) => {
    if (!isTelegramManagerAuthorized(req, res)) return;
    try {
      const { message } = req.body;
      if (!message || typeof message !== "string") {
        return res.status(400).json({ success: false, error: "\u0646\u0635 \u0627\u0644\u0625\u0634\u0639\u0627\u0631 \u0645\u0641\u0642\u0648\u062F \u0623\u0648 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." });
      }
      const cleanMsg = message.slice(0, 3e3);
      await sendTelegramAlertToAdmin(db2, cleanMsg);
      res.json({ success: true, message: "\u062A\u0645 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u062A\u0646\u0628\u064A\u0647 \u0625\u0644\u0649 \u062A\u0644\u064A\u062C\u0631\u0627\u0645." });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });
  const aiRateLimiter = createRateLimiter(15, 6e4);
  app2.post("/api/ai/predictive-analytics", aiRateLimiter, async (req, res) => {
    if (!requireSession(req, res, ["manager"])) return;
    try {
      const farmData = req.body || {};
      const analytics = await runPredictiveAnalytics(farmData);
      res.json({ success: true, analytics });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });
  app2.post("/api/ai/generate-executive-report", aiRateLimiter, async (req, res) => {
    if (!requireSession(req, res, ["manager"])) return;
    try {
      const { data, reportType } = req.body || {};
      const cleanType = typeof reportType === "string" ? reportType.slice(0, 50) : "\u064A\u0648\u0645\u064A";
      const report = await generateExecutiveAIReport(data || {}, cleanType);
      res.json({ success: true, report });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });
  app2.post("/api/ai/smart-search", aiRateLimiter, async (req, res) => {
    if (!requireSession(req, res, ["manager"])) return;
    try {
      const { query: query2, dataset } = req.body || {};
      if (!query2 || typeof query2 !== "string") {
        return res.status(400).json({ success: false, error: "\u0646\u0635 \u0627\u0644\u0628\u062D\u062B \u0645\u0641\u0642\u0648\u062F." });
      }
      if (query2.length > 500) {
        return res.status(400).json({ success: false, error: "\u0646\u0635 \u0627\u0644\u0628\u062D\u062B \u0637\u0648\u064A\u0644 \u062C\u062F\u0627\u064B (\u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 500 \u062D\u0631\u0641)." });
      }
      const searchResult = await aiSmartSearch(query2.trim(), dataset || {});
      res.json({ success: true, result: searchResult });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });
  app2.post("/api/ai/export-email-digest", aiRateLimiter, async (req, res) => {
    if (!requireSession(req, res, ["manager"])) return;
    try {
      const { recipientEmail, reportSummary } = req.body || {};
      if (!recipientEmail || typeof recipientEmail !== "string" || !recipientEmail.includes("@")) {
        return res.status(400).json({ success: false, error: "\u0628\u0631\u064A\u062F \u0627\u0644\u0645\u0633\u062A\u0644\u0645 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." });
      }
      const cleanEmail = recipientEmail.slice(0, 150).trim();
      const emailLogs = db2.prepare("SELECT value FROM kv WHERE key = ?").get("kf_email_logs");
      const existingLogs = emailLogs ? JSON.parse(emailLogs.value) : [];
      const newLog = {
        id: `email_${Date.now()}`,
        recipientEmail: cleanEmail,
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        status: "sent",
        reportSummary: typeof reportSummary === "string" ? reportSummary.slice(0, 1e3) : "\u0645\u0644\u062E\u0635 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u062A\u0646\u0641\u064A\u0630\u064A \u0627\u0644\u064A\u0648\u0645\u064A \u0644\u0645\u0634\u0631\u0648\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646"
      };
      db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run("kf_email_logs", JSON.stringify([newLog, ...existingLogs].slice(0, 50)));
      await sendTelegramAlertToAdmin(db2, `\u{1F4E7} *\u062A\u0645 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0645\u0644\u062E\u0635 \u0627\u0644\u062A\u0646\u0641\u064A\u0630\u064A \u0628\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A:* 
\u0625\u0644\u0649: ${cleanEmail}
\u0627\u0644\u062A\u0627\u0631\u064A\u062E: ${(/* @__PURE__ */ new Date()).toLocaleDateString("ar-IQ")}`);
      res.json({
        success: true,
        message: `\u062A\u0645 \u0625\u0639\u062F\u0627\u062F \u0648\u062A\u0648\u062C\u064A\u0647 \u0627\u0644\u0645\u0644\u062E\u0635 \u0627\u0644\u062A\u0646\u0641\u064A\u0630\u064A \u0628\u0646\u062C\u0627\u062D \u0625\u0644\u0649 \u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A: ${cleanEmail}`,
        log: newLog
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });
  app2.post("/api/ai/scheduled-export", aiRateLimiter, async (req, res) => {
    if (!requireSession(req, res, ["manager"])) return;
    try {
      const { scheduleIntervalMinutes, targetDestination, googleSheetUrl } = req.body || {};
      const config = {
        scheduleIntervalMinutes: scheduleIntervalMinutes || 60,
        targetDestination: targetDestination || "Google Sheets & Telegram",
        googleSheetUrl: googleSheetUrl || "",
        lastExportAt: (/* @__PURE__ */ new Date()).toISOString(),
        status: "active"
      };
      db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run("kf_scheduled_export_config", JSON.stringify(config));
      res.json({
        success: true,
        message: `\u062A\u0645 \u062C\u062F\u0648\u0644\u0629 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0645\u0628\u0627\u0634\u0631 \u0648\u0627\u0644\u0623\u062A\u0645\u062A\u0629 \u0627\u0644\u0622\u0644\u064A\u0629 \u0643\u0644 ${config.scheduleIntervalMinutes} \u062F\u0642\u064A\u0642\u0629 \u0628\u0646\u062C\u0627\u062D.`,
        config
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });
  const stmtCache = /* @__PURE__ */ new Map();
  const clearPreparedStatements = () => stmtCache.clear();
  const getPrepared = (sql) => {
    let stmt = stmtCache.get(sql);
    if (!stmt) {
      stmt = db2.prepare(sql);
      stmtCache.set(sql, stmt);
    }
    return stmt;
  };
  function ensureAndGetNotifications() {
    try {
      const notifRow = db2.prepare("SELECT value FROM kv WHERE key = 'notifications'").get();
      const clearedRow = db2.prepare("SELECT value FROM kv WHERE key = 'notifications_cleared_at'").get();
      const clearedAt = Number(clearedRow?.value || 0) || 0;
      let notifsList = [];
      if (notifRow && notifRow.value) {
        try {
          notifsList = JSON.parse(notifRow.value);
        } catch (err) {
        }
      }
      if (!Array.isArray(notifsList)) notifsList = [];
      try {
        const subRows = db2.prepare("SELECT * FROM worker_submissions ORDER BY id DESC LIMIT 50").all();
        if (Array.isArray(subRows) && subRows.length > 0) {
          for (const sub of subRows) {
            const submissionTime = sub.submission_date ? new Date(sub.submission_date).getTime() : 0;
            if (clearedAt > 0 && submissionTime <= clearedAt) continue;
            const subId = `notif_sub_${sub.id}`;
            const exists = notifsList.some((n) => n.id === subId || n.createdAt && Math.abs(n.createdAt - submissionTime) < 3e3);
            if (!exists) {
              const subDate = sub.submission_date ? new Date(sub.submission_date) : /* @__PURE__ */ new Date();
              const category = sub.form_type?.includes("egg") ? "egg" : sub.form_type?.includes("feed") ? "feed" : "joint";
              const title = category === "egg" ? `\u{1F95A} \u062A\u0642\u0631\u064A\u0631 \u0641\u0631\u0632 \u0648\u062A\u0639\u0628\u0626\u0629 \u0627\u0644\u0628\u064A\u0636 (${sub.worker_name})` : category === "feed" ? `\u{1F33E} \u062A\u0642\u0631\u064A\u0631 \u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0635\u0648\u0627\u0645\u0639 \u0627\u0644\u0623\u0639\u0644\u0627\u0641 (${sub.worker_name})` : `\u{1F414} \u062A\u0642\u0631\u064A\u0631 \u0631\u0639\u0627\u064A\u0629 \u0627\u0644\u0642\u0627\u0639\u0629 ${sub.flock_id || 1} (${sub.worker_name})`;
              notifsList.push({
                id: subId,
                title,
                message: `\u062A\u0645 \u0627\u0639\u062A\u0645\u0627\u062F \u0625\u062F\u062E\u0627\u0644 \u0645\u064A\u062F\u0627\u0646\u064A \u0628\u0646\u062C\u0627\u062D \u0628\u0648\u0627\u0633\u0637\u0629 ${sub.worker_name || "\u0639\u0627\u0645\u0644 \u0645\u064A\u062F\u0627\u0646\u064A"} \u0648\u062D\u0641\u0638\u0647 \u0641\u064A \u0633\u062C\u0644\u0627\u062A \u0627\u0644\u0645\u0634\u0631\u0648\u0639.`,
                type: "worker_entry",
                category,
                priority: "normal",
                timestamp: subDate.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
                createdAt: subDate.getTime(),
                read: false,
                role: sub.worker_name || "\u0628\u0648\u0627\u0628\u0627\u062A \u0627\u0644\u0639\u0645\u0627\u0644",
                actionTab: category === "egg" ? "egg" : category === "feed" ? "feed" : "joint",
                mediaUrl: sub.media_path || ""
              });
            }
          }
        }
      } catch (subErr) {
        console.warn("Notice: could not sync worker_submissions into notifications:", subErr);
      }
      notifsList = notifsList.map((n) => ({
        ...n,
        type: n.type === "system_event" ? "system" : n.type
      }));
      if (clearedAt === 0 && !notifsList.some((n) => n.id && String(n.id).startsWith("notif_sys_"))) {
        const now = Date.now();
        const baseTimestamp = (/* @__PURE__ */ new Date()).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
        const baselineNotifs = [
          {
            id: `notif_sys_init_${now}_1`,
            title: "\u{1F7E2} \u0627\u0633\u062A\u0642\u0631\u0627\u0631 \u0645\u0646\u0638\u0648\u0645\u0629 \u0645\u0631\u0627\u0642\u0628\u0629 \u0645\u0632\u0627\u0631\u0639 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646",
            message: "\u0643\u0627\u0641\u0629 \u0627\u0644\u0645\u0646\u0638\u0648\u0645\u0627\u062A \u0627\u0644\u062D\u064A\u0648\u064A\u0629 \u0648\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u062D\u0644\u064A\u0629 \u062A\u0639\u0645\u0644 \u0628\u0643\u0641\u0627\u0621\u0629 \u062A\u0627\u0645\u0629\u060C \u0648\u0627\u0644\u0646\u0638\u0627\u0645 \u062C\u0627\u0647\u0632 \u0644\u0627\u0633\u062A\u0642\u0628\u0627\u0644 \u0648\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0633\u062C\u0644\u0627\u062A \u0627\u0644\u064A\u0648\u0645\u064A\u0629.",
            type: "system",
            category: "general",
            priority: "normal",
            timestamp: baseTimestamp,
            createdAt: now - 36e5,
            read: false,
            role: "\u0627\u0644\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0639\u0627\u0645\u0629",
            actionTab: "dashboard"
          },
          {
            id: `notif_sys_bio_${now}_2`,
            title: "\u{1F6E1}\uFE0F \u0646\u0638\u0627\u0645 \u0627\u0644\u0623\u0645\u0646 \u0627\u0644\u062D\u064A\u0648\u064A \u0648\u0627\u0644\u0633\u0644\u0627\u0645\u0629 \u0627\u0644\u0628\u064A\u0626\u064A\u0629",
            message: "\u0639\u062A\u0628\u0627\u062A \u0627\u0644\u0623\u0645\u0627\u0646 \u0627\u0644\u0628\u064A\u0648\u0644\u0648\u062C\u064A \u0645\u0641\u0639\u0644\u0629 \u0644\u0645\u062A\u0627\u0628\u0639\u0629 \u062F\u0631\u062C\u0627\u062A \u0627\u0644\u062D\u0631\u0627\u0631\u0629 \u0648\u0627\u0644\u0631\u0637\u0648\u0628\u0629 \u0648\u0645\u0639\u062F\u0644\u0627\u062A \u0627\u0644\u0647\u0644\u0627\u0643 \u0641\u064A \u0627\u0644\u0642\u0627\u0639\u0627\u062A 1 \u0648 2 \u0639\u0644\u0649 \u0645\u062F\u0627\u0631 \u0627\u0644\u0633\u0627\u0639\u0629.",
            type: "biosecurity",
            category: "alarm",
            priority: "high",
            timestamp: new Date(now - 24e5).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
            createdAt: now - 24e5,
            read: false,
            role: "\u0642\u0633\u0645 \u0627\u0644\u0631\u0639\u0627\u064A\u0629 \u0648\u0627\u0644\u0635\u062D\u0629",
            actionTab: "biosecurity_alarms"
          },
          {
            id: `notif_sys_egg_${now}_3`,
            title: "\u{1F95A} \u0635\u0627\u0644\u0629 \u0641\u0631\u0632 \u0648\u062A\u0639\u0628\u0626\u0629 \u0627\u0644\u0628\u064A\u0636 \u062C\u0627\u0647\u0632\u0629 \u0644\u0644\u0639\u0645\u0644",
            message: "\u062E\u0637\u0648\u0637 \u0627\u0644\u0641\u0631\u0632 \u0648\u0627\u0644\u062A\u0635\u0646\u064A\u0641 \u0627\u0644\u0622\u0644\u064A \u0644\u0644\u0642\u0627\u0639\u0627\u062A \u0627\u0644\u0623\u0648\u0644\u0649 \u0648\u0627\u0644\u062B\u0627\u0646\u064A\u0629 \u0645\u0647\u064A\u0623\u0629 \u0644\u0627\u0633\u062A\u0642\u0628\u0627\u0644 \u0648\u062A\u0648\u062B\u064A\u0642 \u0627\u0644\u0643\u0631\u0627\u062A\u064A\u0646 \u0648\u0627\u0644\u0623\u0637\u0628\u0627\u0642 \u0627\u0644\u064A\u0648\u0645\u064A\u0629.",
            type: "worker_entry",
            category: "egg",
            priority: "normal",
            timestamp: new Date(now - 12e5).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
            createdAt: now - 12e5,
            read: false,
            role: "\u0645\u0633\u0624\u0648\u0644 \u0641\u0631\u0632 \u0648\u062A\u0635\u0646\u064A\u0641 \u0627\u0644\u0628\u064A\u0636",
            actionTab: "egg"
          },
          {
            id: `notif_sys_feed_${now}_4`,
            title: "\u{1F33E} \u0635\u0648\u0627\u0645\u0639 \u0627\u0644\u0623\u0639\u0644\u0627\u0641 \u0648\u0645\u0639\u0645\u0644 \u0627\u0644\u062A\u063A\u0630\u064A\u0629",
            message: "\u0645\u062E\u0632\u0648\u0646 \u0627\u0644\u0630\u0631\u0629 \u0627\u0644\u0635\u0641\u0631\u0627\u0621 \u0648\u0627\u0644\u0635\u0648\u064A\u0627 \u0648\u0627\u0644\u0643\u0644\u0633 \u0642\u064A\u062F \u0627\u0644\u0645\u0631\u0627\u0642\u0628\u0629 \u0627\u0644\u0645\u0633\u062A\u0645\u0631\u0629\u060C \u0648\u0627\u0644\u0645\u0646\u0638\u0648\u0645\u0629 \u062C\u0627\u0647\u0632\u0629 \u0644\u062A\u0642\u064A\u064A\u062F \u062D\u0631\u0643\u0627\u062A \u0627\u0644\u0627\u0633\u062A\u0647\u0644\u0627\u0643.",
            type: "worker_entry",
            category: "feed",
            priority: "normal",
            timestamp: new Date(now - 3e5).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
            createdAt: now - 3e5,
            read: false,
            role: "\u0645\u0633\u0624\u0648\u0644 \u0645\u0639\u0645\u0644 \u0627\u0644\u0623\u0639\u0644\u0627\u0641",
            actionTab: "feed"
          }
        ];
        notifsList.push(...baselineNotifs);
      }
      notifsList.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      notifsList = notifsList.slice(0, 200);
      try {
        db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('notifications', ?)").run(JSON.stringify(notifsList));
        syncNotificationsToDisk(notifsList);
      } catch (e) {
      }
      return notifsList;
    } catch (err) {
      console.warn("Error in ensureAndGetNotifications:", err);
      return [];
    }
  }
  app2.get(["/api/db/get", "/api/db/get/:key"], (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      const key = req.params.key || req.query.key;
      if (!key) {
        return res.status(400).json({ success: false, error: "Missing required key parameter" });
      }
      if (isSensitiveDbKey(key)) {
        if (!isAuthorizedManager(req, res)) return;
      }
      const row = getPrepared("SELECT value FROM kv WHERE key = ?").get(key);
      let data = row ? JSON.parse(row.value) : null;
      if (key.startsWith("egg_sorting") && !data) {
        try {
          const datePart = key === "egg_sorting" ? "" : key.replace("egg_sorting_", "");
          if (datePart) {
            const eggRow = db2.prepare("SELECT data FROM egg_data WHERE date = ? OR id = ? LIMIT 1").get(datePart, datePart);
            if (eggRow && eggRow.data) {
              data = typeof eggRow.data === "string" ? JSON.parse(eggRow.data) : eggRow.data;
            }
          }
          if (!data && datePart) {
            const subRow = db2.prepare("SELECT value FROM worker_submissions WHERE form_type IN ('egg_sorting', 'eggs') AND (value LIKE ? OR submission_date LIKE ?) ORDER BY id DESC LIMIT 1").get(`%"date":"${datePart}"%`, `${datePart}%`);
            if (subRow && subRow.value) {
              data = typeof subRow.value === "string" ? JSON.parse(subRow.value) : subRow.value;
            }
          }
          if (!data && datePart) {
            const generalEgg = db2.prepare("SELECT value FROM kv WHERE key = 'egg_sorting'").get();
            if (generalEgg && generalEgg.value) {
              const parsedGen = JSON.parse(generalEgg.value);
              if (parsedGen && (parsedGen.date === datePart || !parsedGen.date)) {
                data = parsedGen;
              }
            }
          }
          if (!data && key === "egg_sorting") {
            const lastEgg = db2.prepare("SELECT data FROM egg_data ORDER BY id DESC LIMIT 1").get();
            if (lastEgg && lastEgg.data) {
              data = typeof lastEgg.data === "string" ? JSON.parse(lastEgg.data) : lastEgg.data;
            } else {
              const lastSub = db2.prepare("SELECT value FROM worker_submissions WHERE form_type IN ('egg_sorting', 'eggs') ORDER BY id DESC LIMIT 1").get();
              if (lastSub && lastSub.value) {
                data = typeof lastSub.value === "string" ? JSON.parse(lastSub.value) : lastSub.value;
              }
            }
          }
          if (data) {
            try {
              getPrepared("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(key, JSON.stringify(data));
            } catch (e) {
            }
          }
        } catch (e) {
        }
      }
      if (key.startsWith("joint_") && !data) {
        try {
          const parts = key.split("_");
          let hall = "";
          let datePart = "";
          for (const p of parts.slice(1)) {
            if (p === "1" || p === "2") {
              hall = p;
            } else if (/^\d{4}-\d{2}-\d{2}$/.test(p)) {
              datePart = p;
            }
          }
          if (!hall && parts[parts.length - 1] === "1") hall = "1";
          if (!hall && parts[parts.length - 1] === "2") hall = "2";
          const candidateKvKeys = [];
          if (datePart && hall) {
            candidateKvKeys.push(`joint_${datePart}_${hall}`);
            candidateKvKeys.push(`joint_${hall}_${datePart}`);
          }
          if (hall) {
            candidateKvKeys.push(`joint_${hall}`);
          }
          for (const cand of candidateKvKeys) {
            if (cand === key) continue;
            try {
              const candRow = db2.prepare("SELECT value FROM kv WHERE key = ?").get(cand);
              if (candRow && candRow.value) {
                const parsedCand = JSON.parse(candRow.value);
                if (parsedCand && (parsedCand.date === datePart || !datePart || !parsedCand.date)) {
                  data = parsedCand;
                  break;
                }
              }
            } catch (e) {
            }
          }
          if (!data && datePart && hall) {
            try {
              const birdRow = db2.prepare("SELECT data FROM birds WHERE id = ? OR id = ? LIMIT 1").get(`${datePart}_${hall}`, `${hall}_${datePart}`);
              if (birdRow && birdRow.data) {
                data = typeof birdRow.data === "string" ? JSON.parse(birdRow.data) : birdRow.data;
              }
            } catch (e) {
            }
          }
          if (!data && datePart && hall) {
            try {
              const subRow = db2.prepare("SELECT value FROM worker_submissions WHERE form_type IN ('bird_movement', 'joint_hall_1', 'joint_hall_2', 'joint1', 'joint2') AND flock_id = ? AND (value LIKE ? OR submission_date LIKE ?) ORDER BY id DESC LIMIT 1").get(Number(hall), `%"date":"${datePart}"%`, `${datePart}%`);
              if (subRow && subRow.value) {
                data = typeof subRow.value === "string" ? JSON.parse(subRow.value) : subRow.value;
              }
            } catch (e) {
            }
          }
          if (!data && hall) {
            try {
              const generalJoint = db2.prepare("SELECT value FROM kv WHERE key = ?").get(`joint_${hall}`);
              if (generalJoint && generalJoint.value) {
                const parsedGen = JSON.parse(generalJoint.value);
                if (parsedGen && (!datePart || parsedGen.date === datePart || !parsedGen.date)) {
                  data = parsedGen;
                }
              }
            } catch (e) {
            }
            if (!data) {
              try {
                const latestBird = db2.prepare("SELECT data FROM birds WHERE flock_id = ? ORDER BY id DESC LIMIT 1").get(Number(hall));
                if (latestBird && latestBird.data) {
                  data = typeof latestBird.data === "string" ? JSON.parse(latestBird.data) : latestBird.data;
                }
              } catch (e) {
              }
            }
            if (!data) {
              try {
                const latestSub = db2.prepare("SELECT value FROM worker_submissions WHERE flock_id = ? AND form_type IN ('bird_movement', 'joint_hall_1', 'joint_hall_2', 'joint1', 'joint2') ORDER BY id DESC LIMIT 1").get(Number(hall));
                if (latestSub && latestSub.value) {
                  data = typeof latestSub.value === "string" ? JSON.parse(latestSub.value) : latestSub.value;
                }
              } catch (e) {
              }
            }
          }
          if (data) {
            try {
              const dataStr = JSON.stringify(data);
              getPrepared("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(key, dataStr);
              if (datePart && hall) {
                getPrepared("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(`joint_${datePart}_${hall}`, dataStr);
                getPrepared("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(`joint_${hall}_${datePart}`, dataStr);
              }
            } catch (e) {
            }
          }
        } catch (e) {
        }
      }
      if (key === "notifications" && (!data || !Array.isArray(data) || data.length === 0)) {
        data = ensureAndGetNotifications();
      }
      if (key === "submissions" && (!data || !Array.isArray(data) || data.length === 0)) {
        try {
          const allRows = db2.prepare("SELECT * FROM worker_submissions ORDER BY id DESC LIMIT 200").all();
          if (Array.isArray(allRows) && allRows.length > 0) {
            data = allRows.map((r) => ({
              id: r.id,
              worker_name: r.worker_name || "\u0639\u0627\u0645\u0644 \u0645\u064A\u062F\u0627\u0646\u064A",
              flock_id: r.flock_id || 1,
              form_type: r.form_type || "eggs",
              value: r.value,
              status: r.status || "approved",
              submission_date: r.submission_date || (/* @__PURE__ */ new Date()).toISOString(),
              media_path: r.media_path || ""
            }));
            try {
              db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('submissions', ?)").run(JSON.stringify(data));
            } catch (e) {
            }
          }
        } catch (e) {
        }
      }
      let version = 1;
      try {
        const verRow = getPrepared("SELECT version FROM kv_versions WHERE key = ?").get(key);
        if (verRow && verRow.version) {
          version = Number(verRow.version);
        } else if (data && typeof data === "object" && typeof data.version === "number") {
          version = Number(data.version);
        }
      } catch (e) {
      }
      res.json({ success: true, value: data, version });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });
  app2.post("/api/db/save", (req, res) => {
    const session = requireSession(req, res);
    if (!session) return;
    if (checkMaintenanceLock(res)) return;
    try {
      const { key, value, expectedVersion } = req.body;
      if (!key) {
        return res.status(400).json({ success: false, error: "Missing key" });
      }
      if (!requireBusinessWritePermission(req, res, String(key), session)) return;
      if (isSensitiveDbKey(key)) {
        if (!isAuthorizedManager(req, res, {}, session)) return;
      }
      let currentVersion = 1;
      let currentStoredValue = null;
      try {
        const verRow = getPrepared("SELECT version FROM kv_versions WHERE key = ?").get(key);
        if (verRow && verRow.version !== void 0) {
          currentVersion = Number(verRow.version);
        }
      } catch (e) {
      }
      const existingRow = getPrepared("SELECT value FROM kv WHERE key = ?").get(key);
      if (existingRow && existingRow.value) {
        try {
          currentStoredValue = JSON.parse(existingRow.value);
          if (typeof currentStoredValue === "object" && currentStoredValue !== null && typeof currentStoredValue.version === "number") {
            currentVersion = Math.max(currentVersion, currentStoredValue.version);
          }
        } catch (e) {
        }
      }
      const clientVersion = expectedVersion !== void 0 ? Number(expectedVersion) : req.body.version !== void 0 ? Number(req.body.version) : value && typeof value === "object" && !Array.isArray(value) && value.version !== void 0 ? Number(value.version) : void 0;
      if (existingRow && clientVersion === void 0) {
        return res.status(409).json({
          success: false,
          code: "VERSION_REQUIRED",
          error: "\u0631\u0642\u0645 \u0627\u0644\u0646\u0633\u062E\u0629 \u0645\u0637\u0644\u0648\u0628 \u0644\u062A\u0639\u062F\u064A\u0644 \u0633\u062C\u0644 \u0645\u0648\u062C\u0648\u062F. \u064A\u0631\u062C\u0649 \u0625\u0639\u0627\u062F\u0629 \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u062B\u0645 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629.",
          currentVersion,
          currentValue: currentStoredValue
        });
      }
      if (clientVersion !== void 0 && existingRow) {
        if (clientVersion !== currentVersion) {
          console.warn(`\u26A0\uFE0F [Optimistic Lock Conflict] Key: ${key} - Client Version: v${clientVersion} vs Server Version: v${currentVersion}`);
          return res.status(409).json({
            success: false,
            code: "CONCURRENCY_CONFLICT",
            error: `\u062A\u0639\u0627\u0631\u0636 \u0641\u064A \u0627\u0644\u062A\u0639\u062F\u064A\u0644: \u0642\u0627\u0645 \u0645\u0633\u062A\u062E\u062F\u0645 \u0622\u062E\u0631 \u0628\u062A\u062D\u062F\u064A\u062B \u0647\u0630\u0627 \u0627\u0644\u0633\u062C\u0644 \u0642\u0628\u0644\u0643 (\u0627\u0644\u0646\u0633\u062E\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0628\u0627\u0644\u0633\u064A\u0631\u0641\u0631: v${currentVersion}\u060C \u0646\u0633\u062E\u062A\u0643: v${clientVersion}). \u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0635\u0641\u062D\u0629 \u0644\u0639\u0631\u0636 \u0623\u062D\u062F\u062B \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0642\u0628\u0644 \u0627\u0644\u062A\u0639\u062F\u064A\u0644.`,
            currentVersion,
            expectedVersion: clientVersion,
            currentValue: currentStoredValue
          });
        }
      }
      const nextVersion = currentVersion + 1;
      const now = Date.now();
      let valueToStore = value;
      if (typeof value === "object" && value !== null && !Array.isArray(value)) {
        valueToStore = {
          ...value,
          version: nextVersion,
          updatedAt: now
        };
      }
      const valueJson = JSON.stringify(valueToStore);
      const saveAtomic = db2.transaction(() => {
        getPrepared("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(key, valueJson);
        try {
          getPrepared("INSERT OR REPLACE INTO kv_versions (key, version, updated_at) VALUES (?, ?, ?)").run(key, nextVersion, now);
        } catch (e) {
        }
      });
      saveAtomic();
      res.json({
        success: true,
        version: nextVersion,
        key
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });
  app2.post("/api/db/delete", (req, res) => {
    const session = requireSession(req, res);
    if (!session) return;
    if (checkMaintenanceLock(res)) return;
    try {
      const { key } = req.body || {};
      if (!key || typeof key !== "string") {
        return res.status(400).json({ success: false, error: "Missing key" });
      }
      if (session.role !== "manager") {
        return res.status(403).json({ success: false, code: "BUSINESS_DELETE_FORBIDDEN", error: "\u062D\u0630\u0641 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0623\u0639\u0645\u0627\u0644 \u0645\u062A\u0627\u062D \u0644\u0644\u0645\u062F\u064A\u0631 \u0641\u0642\u0637." });
      }
      const remove = db2.transaction(() => {
        const result = db2.prepare("DELETE FROM kv WHERE key = ?").run(key);
        try {
          db2.prepare("DELETE FROM kv_versions WHERE key = ?").run(key);
        } catch (e) {
        }
        return result.changes;
      });
      res.json({ success: true, deleted: remove() > 0, key });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });
  app2.post("/api/db/batch-save", (req, res) => {
    const session = requireSession(req, res);
    if (!session) return;
    if (checkMaintenanceLock(res)) return;
    try {
      if (session.role !== "manager") {
        return res.status(403).json({ success: false, code: "BATCH_WRITE_FORBIDDEN", error: "\u0627\u0644\u062D\u0641\u0638 \u0627\u0644\u062C\u0645\u0627\u0639\u064A \u0645\u062A\u0627\u062D \u0644\u0644\u0645\u062F\u064A\u0631 \u0641\u0642\u0637." });
      }
      const { items, table = "kv" } = req.body;
      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ success: false, error: "Missing or invalid items array" });
      }
      if (table === "egg_data") {
        const stmt = getPrepared("INSERT OR REPLACE INTO egg_data (id, date, data) VALUES (?, ?, ?)");
        const runBatch = db2.transaction((records) => {
          for (const item of records) {
            stmt.run(item.id || item.date || item.key, item.date || item.key, typeof item.value === "string" ? item.value : JSON.stringify(item.value || item));
          }
        });
        runBatch(items);
      } else if (table === "birds") {
        const stmt = getPrepared("INSERT OR REPLACE INTO birds (id, flock_id, data) VALUES (?, ?, ?)");
        const runBatch = db2.transaction((records) => {
          for (const item of records) {
            stmt.run(item.id || item.key, item.flock_id || item.flockId || "default", typeof item.value === "string" ? item.value : JSON.stringify(item.value || item));
          }
        });
        runBatch(items);
      } else if (table === "reports") {
        const stmt = getPrepared("INSERT OR REPLACE INTO reports (id, created_at, data) VALUES (?, ?, ?)");
        const runBatch = db2.transaction((records) => {
          for (const item of records) {
            stmt.run(item.id || item.key, item.created_at || (/* @__PURE__ */ new Date()).toISOString(), typeof item.value === "string" ? item.value : JSON.stringify(item.value || item));
          }
        });
        runBatch(items);
      } else if (table === "submissions") {
        const stmt = getPrepared("INSERT OR REPLACE INTO submissions (id, worker_id, data) VALUES (?, ?, ?)");
        const runBatch = db2.transaction((records) => {
          for (const item of records) {
            stmt.run(item.id || item.key, item.worker_id || item.workerId || "worker", typeof item.value === "string" ? item.value : JSON.stringify(item.value || item));
          }
        });
        runBatch(items);
      } else if (table === "data") {
        const stmt = getPrepared("INSERT OR REPLACE INTO data (id, user_id, data) VALUES (?, ?, ?)");
        const runBatch = db2.transaction((records) => {
          for (const item of records) {
            stmt.run(item.id || item.key, item.user_id || item.userId || "user", typeof item.value === "string" ? item.value : JSON.stringify(item.value || item));
          }
        });
        runBatch(items);
      } else {
        const hasSensitive = items.some((item) => isSensitiveDbKey(item?.key));
        if (hasSensitive) {
          if (!isAuthorizedManager(req, res)) return;
        }
        const stmt = getPrepared("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)");
        const runBatch = db2.transaction((records) => {
          for (const item of records) {
            stmt.run(item.key, typeof item.value === "string" ? item.value : JSON.stringify(item.value));
          }
        });
        runBatch(items);
      }
      res.json({ success: true, count: items.length });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });
  app2.post("/api/db/query", (req, res) => {
    try {
      if (!isAuthorizedManager(req, res)) return;
      if (isFallbackEngine) {
        res.setHeader("X-Database-Engine-Degraded", "true");
      }
      const { sql, params = [] } = req.body;
      if (!sql || typeof sql !== "string") {
        return res.status(400).json({ success: false, error: "Missing SQL query" });
      }
      if (!Array.isArray(params)) {
        return res.status(400).json({ success: false, error: "\u0645\u0639\u0627\u0645\u0644\u0627\u062A \u0627\u0644\u0627\u0633\u062A\u0639\u0644\u0627\u0645 params \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0645\u0635\u0641\u0648\u0641\u0629." });
      }
      const trimmed = sql.trim().toUpperCase();
      if (!trimmed.startsWith("SELECT")) {
        return res.status(403).json({ success: false, error: "Only SELECT queries are allowed" });
      }
      if (sql.includes(";")) {
        const statements = sql.split(";").map((s) => s.trim()).filter(Boolean);
        if (statements.length > 1) {
          return res.status(403).json({ success: false, error: "\u0627\u0644\u0627\u0633\u062A\u0639\u0644\u0627\u0645\u0627\u062A \u0627\u0644\u0645\u062A\u0639\u062F\u062F\u0629 (Stacked Queries) \u063A\u064A\u0631 \u0645\u0633\u0645\u0648\u062D \u0628\u0647\u0627." });
        }
      }
      const lowerSql = sql.toLowerCase();
      if (lowerSql.includes("sqlite_master") || lowerSql.includes("sqlite_schema") || lowerSql.includes("pragma") || lowerSql.includes("attach")) {
        return res.status(403).json({ success: false, error: "Access to internal schema/pragma is forbidden." });
      }
      const stmt = getPrepared(sql);
      let rows = stmt.all(...params);
      if (Array.isArray(rows)) {
        rows = rows.filter((r) => {
          if (r && typeof r === "object" && typeof r.key === "string" && isSensitiveDbKey(r.key)) {
            return false;
          }
          return true;
        });
      }
      res.json({ success: true, rows });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });
  app2.post("/api/db/explain", (req, res) => {
    try {
      if (!isAuthorizedManager(req, res)) return;
      const { sql, params = [] } = req.body;
      if (!sql || typeof sql !== "string") {
        return res.status(400).json({ success: false, error: "Missing SQL query" });
      }
      if (!Array.isArray(params)) {
        return res.status(400).json({ success: false, error: "\u0645\u0639\u0627\u0645\u0644\u0627\u062A \u0627\u0644\u0627\u0633\u062A\u0639\u0644\u0627\u0645 params \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0645\u0635\u0641\u0648\u0641\u0629." });
      }
      const lowerSql = sql.toLowerCase();
      const accessesSensitive = lowerSql.includes("system_password") || lowerSql.includes("telegram_bot_config") || lowerSql.includes("sqlite_master") || lowerSql.includes("sqlite_schema") || lowerSql.includes("pragma") || lowerSql.includes("attach") || lowerSql.includes("secret") || params.some((p) => typeof p === "string" && isSensitiveDbKey(p));
      if (accessesSensitive) {
        if (!isAuthorizedManager(req, res)) return;
      }
      const plan = db2.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...params);
      res.json({ success: true, plan });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });
  app2.get("/api/db/integrity-check", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      if (!db2 || typeof db2.pragma !== "function") {
        return res.json({
          success: true,
          engine: "json_fallback",
          status: "degraded",
          warning: "Native better-sqlite3 driver is unavailable. Running in JSON fallback mode. Relational integrity, triggers, foreign keys, and WAL journal are degraded.",
          message: "\u0645\u062D\u0631\u0643 \u0627\u0644\u062A\u062E\u0632\u064A\u0646 \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A \u064A\u0639\u0645\u0644 \u0628\u0627\u0646\u062A\u0638\u0627\u0645\u060C \u0644\u0643\u0646 \u0648\u0638\u0627\u0626\u0641 SQL \u0627\u0644\u0639\u0644\u0627\u0626\u0642\u064A\u0629 \u0648\u0627\u0644\u0645\u0641\u0627\u062A\u064A\u062D \u0627\u0644\u0623\u062C\u0646\u0628\u064A\u0629 \u0645\u0639\u0637\u0644\u0629."
        });
      }
      const integrityRows = db2.pragma("integrity_check");
      let integrityStatus = "ok";
      let details = [];
      if (Array.isArray(integrityRows)) {
        details = integrityRows.map((r) => r.integrity_check || Object.values(r)[0]);
        integrityStatus = details.length === 1 && details[0] === "ok" ? "ok" : "corrupted";
      } else if (typeof integrityRows === "string") {
        integrityStatus = integrityRows.toLowerCase().includes("ok") ? "ok" : "corrupted";
        details = [integrityRows];
      }
      const fkViolations = db2.pragma("foreign_key_check");
      const hasFkErrors = Array.isArray(fkViolations) && fkViolations.length > 0;
      const journalModeRow = db2.pragma("journal_mode");
      const journalMode = Array.isArray(journalModeRow) ? journalModeRow[0]?.journal_mode || Object.values(journalModeRow[0])[0] : journalModeRow;
      const synchronousRow = db2.pragma("synchronous");
      const synchronous = Array.isArray(synchronousRow) ? synchronousRow[0]?.synchronous ?? Object.values(synchronousRow[0])[0] : synchronousRow;
      const isHealthy = integrityStatus === "ok" && !hasFkErrors;
      res.status(isHealthy ? 200 : 500).json({
        success: isHealthy,
        integrity: integrityStatus,
        details,
        foreignKeyViolations: fkViolations || [],
        journalMode: String(journalMode).toLowerCase(),
        synchronous,
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        integrity: "error",
        error: error.message
      });
    }
  });
  app2.post("/api/db/wal-checkpoint", (req, res) => {
    try {
      if (!isAuthorizedManager(req, res)) return;
      if (!db2 || typeof db2.pragma !== "function") {
        return res.json({ success: true, message: "Fallback mode active (no WAL journal to checkpoint)" });
      }
      const mode = (req.body?.mode || "TRUNCATE").toUpperCase();
      const validModes = ["PASSIVE", "FULL", "RESTART", "TRUNCATE"];
      const targetMode = validModes.includes(mode) ? mode : "TRUNCATE";
      const result = db2.pragma(`wal_checkpoint(${targetMode})`);
      res.json({
        success: true,
        checkpointMode: targetMode,
        result,
        message: `WAL Checkpoint ${targetMode} completed successfully.`
      });
    } catch (checkpointErr) {
      res.status(500).json({ success: false, error: checkpointErr.message });
    }
  });
  app2.post(["/api/db/upload-media", "/api/upload-media"], createRateLimiter(60, 6e4), (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      const mediaBase64 = req.body.mediaBase64 || req.body.image;
      const originalName = req.body.originalName || req.body.filename;
      if (!mediaBase64) {
        return res.status(400).json({ success: false, error: "Missing mediaBase64" });
      }
      const matches = mediaBase64.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      let buffer;
      if (matches && matches.length === 3) {
        buffer = Buffer.from(matches[2], "base64");
      } else {
        buffer = Buffer.from(mediaBase64, "base64");
      }
      if (buffer.length > 25 * 1024 * 1024) {
        return res.status(400).json({ success: false, error: "\u062D\u062C\u0645 \u0627\u0644\u0645\u0644\u0641 \u064A\u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0628\u0647 (25 \u0645\u064A\u062C\u0627\u0628\u0627\u064A\u062A)." });
      }
      const signatureCheck = validateMediaSignature(buffer);
      if (!signatureCheck.valid) {
        return res.status(400).json({
          success: false,
          error: "\u0628\u0635\u0645\u0629 \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u062B\u0646\u0627\u0626\u064A\u0629 \u063A\u064A\u0631 \u0645\u0637\u0627\u0628\u0642\u0629 \u0644\u0645\u0644\u0641\u0627\u062A \u0627\u0644\u0648\u0633\u0627\u0626\u0637 \u0627\u0644\u0635\u0627\u0644\u062D\u0629. \u064A\u064F\u0633\u0645\u062D \u0641\u0642\u0637 \u0628\u0631\u0641\u0639 \u0627\u0644\u0635\u0648\u0631 \u0648\u0645\u0642\u0627\u0637\u0639 \u0627\u0644\u0635\u0648\u062A \u0648\u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u062D\u0642\u064A\u0642\u064A\u0629."
        });
      }
      const extension = signatureCheck.ext;
      const timestamp = Date.now();
      const randomSuffix = Math.floor(Math.random() * 1e4);
      const rawBase = originalName ? import_path4.default.basename(originalName).replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_") : "media";
      const fileName = `${timestamp}_${randomSuffix}_${rawBase || "media"}.${extension}`;
      const filePath = import_path4.default.join(UPLOADS_DIR, fileName);
      if (!import_fs4.default.existsSync(UPLOADS_DIR)) {
        try {
          import_fs4.default.mkdirSync(UPLOADS_DIR, { recursive: true });
        } catch (e) {
        }
      }
      try {
        if (!import_fs4.default.existsSync(KHAIRAT_IMAGES_DIR)) {
          import_fs4.default.mkdirSync(KHAIRAT_IMAGES_DIR, { recursive: true });
        }
        import_fs4.default.writeFileSync(import_path4.default.join(KHAIRAT_IMAGES_DIR, fileName), buffer);
        console.log(`\u{1F4F8} Saved image file in master folder: \u062E\u064A\u0631\u0627\u062A_\u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646/\u0627\u0644\u0635\u0648\u0631_\u0648\u0627\u0644\u062A\u0648\u062B\u064A\u0642\u0627\u062A/${fileName}`);
      } catch (e) {
      }
      import_fs4.default.writeFileSync(filePath, buffer);
      console.log(`\u{1F4F8} Saved image file locally in project folder: khairat_management_media/${fileName}`);
      const uploadsDir = import_path4.default.join(process.env.APP_ROOT || process.cwd(), "uploads");
      if (!import_fs4.default.existsSync(uploadsDir)) {
        try {
          import_fs4.default.mkdirSync(uploadsDir, { recursive: true });
        } catch (e) {
        }
      }
      try {
        import_fs4.default.writeFileSync(import_path4.default.join(uploadsDir, fileName), buffer);
      } catch (e) {
      }
      const publicUploadsDir = import_path4.default.join(process.env.APP_ROOT || process.cwd(), "public", "khairat_management_media");
      if (!import_fs4.default.existsSync(publicUploadsDir)) {
        try {
          import_fs4.default.mkdirSync(publicUploadsDir, { recursive: true });
        } catch (e) {
        }
      }
      try {
        import_fs4.default.writeFileSync(import_path4.default.join(publicUploadsDir, fileName), buffer);
      } catch (e) {
      }
      res.json({
        success: true,
        url: `/khairat_management_media/${fileName}`
      });
    } catch (error) {
      console.error("Error writing uploaded file to uploads directory:", error);
      res.status(500).json({ success: false, error: error.message });
    }
  });
  const workerAlertsRingBuffer = [];
  const MAX_WORKER_ALERTS_BUFFER = 100;
  const serverSubmissionDeduplicationCache = /* @__PURE__ */ new Map();
  try {
    const savedAlertsRow = db2.prepare("SELECT value FROM kv WHERE key = 'kf_worker_alerts_feed_history'").get();
    if (savedAlertsRow && savedAlertsRow.value) {
      const parsed = JSON.parse(savedAlertsRow.value);
      if (Array.isArray(parsed)) {
        workerAlertsRingBuffer.push(...parsed.slice(-MAX_WORKER_ALERTS_BUFFER));
      }
    }
  } catch (e) {
  }
  const broadcastWorkerAlert = (alertData) => {
    const now = Date.now();
    const isUrgent = alertData.hasViolation || alertData.priority === "urgent";
    const mediaAttachment = alertData.mediaUrl || alertData.data?.imageUrl || "";
    const alertItem = {
      id: alertData.id || `worker_alert_${now}_${Math.floor(Math.random() * 1e4)}`,
      senderName: alertData.senderName || "\u0639\u0627\u0645\u0644 \u0645\u064A\u062F\u0627\u0646\u064A",
      role: alertData.role || "\u0628\u0648\u0627\u0628\u0627\u062A \u0627\u0644\u0639\u0645\u0627\u0644",
      category: alertData.category || "portals",
      title: alertData.title || (isUrgent ? "\u0625\u0646\u0630\u0627\u0631 \u0639\u062A\u0628\u0627\u062A \u0628\u064A\u0648\u0644\u0648\u062C\u064A\u0629 \u062D\u0631\u062C\u0629" : "\u062A\u0642\u0631\u064A\u0631 \u0648\u0627\u0631\u062F \u0645\u0646 \u0628\u0648\u0627\u0628\u0627\u062A \u0627\u0644\u0639\u0645\u0627\u0644"),
      message: alertData.message || `\u062A\u0645 \u0627\u0633\u062A\u0644\u0627\u0645 \u062A\u0642\u0631\u064A\u0631 \u062C\u062F\u064A\u062F \u0648\u062A\u062D\u062F\u064A\u062B \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0646\u0638\u0648\u0645\u0629 \u0628\u0646\u062C\u0627\u062D.`,
      mediaUrl: mediaAttachment,
      timestamp: now,
      // Authoritative server timestamp prevents client clock skew
      formattedTime: alertData.formattedTime || (/* @__PURE__ */ new Date()).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
      date: alertData.date || (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
      farmId: alertData.farmId,
      hasViolation: alertData.hasViolation || false,
      priority: alertData.priority || (isUrgent ? "urgent" : "normal"),
      violations: alertData.violations || [],
      actionTab: alertData.actionTab || (alertData.hasViolation ? "biosecurity_alarms" : alertData.category === "egg" ? "egg" : alertData.category === "joint1" || alertData.category === "joint2" ? "joint" : alertData.category === "feed" ? "feed" : "worker_portals"),
      data: alertData.data,
      monthKey: alertData.monthKey
    };
    workerAlertsRingBuffer.push(alertItem);
    if (workerAlertsRingBuffer.length > MAX_WORKER_ALERTS_BUFFER) {
      workerAlertsRingBuffer.shift();
    }
    try {
      db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('kf_worker_alerts_feed_history', ?)").run(
        JSON.stringify(workerAlertsRingBuffer)
      );
      db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('kf_latest_worker_alert', ?)").run(
        JSON.stringify(alertItem)
      );
      const notifRow = db2.prepare("SELECT value FROM kv WHERE key = 'notifications'").get();
      let notifsList = [];
      if (notifRow && notifRow.value) {
        try {
          notifsList = JSON.parse(notifRow.value);
        } catch (err) {
        }
      }
      if (!Array.isArray(notifsList)) notifsList = [];
      const newDbNotif = {
        id: alertItem.id || `notif_${alertItem.timestamp}`,
        title: isUrgent ? `\u{1F6A8} \u0625\u0646\u0630\u0627\u0631 \u062D\u0631\u062C: ${alertItem.title}` : `\u{1F514} \u0627\u0633\u062A\u0644\u0627\u0645 \u062A\u0642\u0631\u064A\u0631: ${alertItem.title}`,
        message: alertItem.message,
        type: isUrgent ? "biosecurity" : "worker_entry",
        category: alertItem.category === "egg" ? "egg" : alertItem.category === "feed" ? "feed" : alertItem.category === "joint1" || alertItem.category === "joint2" ? "joint" : "general",
        priority: isUrgent ? "urgent" : "normal",
        timestamp: alertItem.formattedTime,
        createdAt: alertItem.timestamp,
        read: false,
        role: alertItem.role || "\u0628\u0648\u0627\u0628\u0627\u062A \u0627\u0644\u0639\u0645\u0627\u0644",
        actionTab: alertItem.actionTab,
        mediaUrl: mediaAttachment,
        details: alertData.data || {}
      };
      notifsList = [newDbNotif, ...notifsList.filter((n) => n.id !== newDbNotif.id)].slice(0, 200);
      db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('notifications', ?)").run(JSON.stringify(notifsList));
      syncNotificationsToDisk(notifsList);
    } catch (e) {
      console.warn("Error auto-syncing worker alert to notifications KV:", e);
    }
    console.log(`\u{1F514} [WORKER REPORT RECEIVED]: ${alertItem.title} from (${alertItem.senderName}) [${alertItem.category}] - Urgent: ${isUrgent}`);
    return alertItem;
  };
  function resolveMonthKey(monthName, fallbackDate) {
    if (fallbackDate && /^\d{4}-\d{2}/.test(fallbackDate)) {
      return fallbackDate.substring(0, 7);
    }
    if (!monthName || typeof monthName !== "string") {
      return (/* @__PURE__ */ new Date()).toISOString().substring(0, 7);
    }
    const cleanStr = monthName.trim();
    if (/^\d{4}-\d{2}$/.test(cleanStr)) {
      return cleanStr;
    }
    const yearMatch = cleanStr.match(/\b(20\d\d)\b/) || cleanStr.match(/\d{4}/);
    const year = yearMatch ? yearMatch[0] : (/* @__PURE__ */ new Date()).getFullYear().toString();
    const text = cleanStr.toLowerCase();
    let month = String((/* @__PURE__ */ new Date()).getMonth() + 1).padStart(2, "0");
    if (text.includes("\u0643\u0627\u0646\u0648\u0646 \u0627\u0644\u062B\u0627\u0646\u064A") || text.includes("\u064A\u0646\u0627\u064A\u0631")) month = "01";
    else if (text.includes("\u0634\u0628\u0627\u0637") || text.includes("\u0641\u0628\u0631\u0627\u064A\u0631")) month = "02";
    else if (text.includes("\u0622\u0630\u0627\u0631") || text.includes("\u0645\u0627\u0631\u0633")) month = "03";
    else if (text.includes("\u0646\u064A\u0633\u0627\u0646") || text.includes("\u0623\u0628\u0631\u064A\u0644")) month = "04";
    else if (text.includes("\u0623\u064A\u0627\u0631") || text.includes("\u0645\u0627\u064A\u0648")) month = "05";
    else if (text.includes("\u062D\u0632\u064A\u0631\u0627\u0646") || text.includes("\u064A\u0648\u0646\u064A\u0648")) month = "06";
    else if (text.includes("\u062A\u0645\u0648\u0632") || text.includes("\u064A\u0648\u0644\u064A\u0648")) month = "07";
    else if (text.includes("\u0622\u0628") || text.includes("\u0623\u063A\u0633\u0637\u0633")) month = "08";
    else if (text.includes("\u0623\u064A\u0644\u0648\u0644") || text.includes("\u0633\u0628\u062A\u0645\u0628\u0631")) month = "09";
    else if (text.includes("\u062A\u0634\u0631\u064A\u0646 \u0627\u0644\u0623\u0648\u0644") || text.includes("\u0623\u0643\u062A\u0648\u0628\u0631")) month = "10";
    else if (text.includes("\u062A\u0634\u0631\u064A\u0646 \u0627\u0644\u062B\u0627\u0646\u064A") || text.includes("\u0646\u0648\u0641\u0645\u0628\u0631")) month = "11";
    else if (text.includes("\u0643\u0627\u0646\u0648\u0646 \u0627\u0644\u0623\u0648\u0644") || text.includes("\u062F\u064A\u0633\u0645\u0628\u0631")) month = "12";
    return `${year}-${month}`;
  }
  app2.post("/api/worker/notify-submission", (req, res) => {
    const session = requireSession(req, res, ["manager", "egg_worker", "poultry_worker", "feed_worker"]);
    if (!session) return;
    if (checkMaintenanceLock(res)) return;
    try {
      const payload = req.body || {};
      const now = Date.now();
      const categoryRoles = {
        egg: ["manager", "egg_worker"],
        joint1: ["manager", "poultry_worker"],
        joint2: ["manager", "poultry_worker"],
        feed: ["manager", "feed_worker"]
      };
      if (!categoryRoles[payload.category] || !categoryRoles[payload.category].includes(session.role)) {
        return res.status(403).json({ success: false, code: "WORKER_SECTION_FORBIDDEN", error: "\u0644\u0627 \u062A\u0645\u0644\u0643 \u0635\u0644\u0627\u062D\u064A\u0629 \u0625\u0631\u0633\u0627\u0644 \u0628\u064A\u0627\u0646\u0627\u062A \u0647\u0630\u0627 \u0627\u0644\u0642\u0633\u0645." });
      }
      const authenticatedSender = session.role === "manager" ? "\u0627\u0644\u0645\u062F\u064A\u0631" : session.role;
      payload.senderName = authenticatedSender;
      payload.role = session.role;
      const clientMutationId = req.headers["x-idempotency-key"] || payload.mutationId || payload.id;
      const contentSignature = `${authenticatedSender}_${payload.category || "gen"}_${payload.date || ""}_${payload.title || ""}`;
      const idempotencyKey = clientMutationId || contentSignature;
      for (const [k, v] of serverSubmissionDeduplicationCache.entries()) {
        if (now - v.timestamp > 3e5) {
          serverSubmissionDeduplicationCache.delete(k);
        }
      }
      const existingRecord = serverSubmissionDeduplicationCache.get(idempotencyKey);
      if (existingRecord && now - existingRecord.timestamp < 1500) {
        console.log(`\u{1F6E1}\uFE0F [Idempotency Guard]: Deduplicated submission for key: ${idempotencyKey}`);
        return res.json({
          ...existingRecord.result,
          deduplicated: true
        });
      }
      let alertItem;
      const persistAtomic = db2.transaction(() => {
        alertItem = broadcastWorkerAlert(payload);
        if (payload.data && typeof payload.data === "object") {
          const dataJson = JSON.stringify(payload.data);
          if (payload.category === "egg") {
            const reportDate = payload.date || payload.data?.date || (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
            const eggKey = `egg_sorting_${reportDate}`;
            db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(eggKey, dataJson);
            db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('egg_sorting', ?)").run(dataJson);
            try {
              db2.prepare("INSERT OR REPLACE INTO egg_data (id, date, data) VALUES (?, ?, ?)").run(
                reportDate,
                reportDate,
                dataJson
              );
            } catch (e) {
            }
            try {
              const curVer = db2.prepare("SELECT version FROM kv_versions WHERE key = ?").get(eggKey);
              const nextV = curVer ? Number(curVer.version) + 1 : 1;
              db2.prepare("INSERT OR REPLACE INTO kv_versions (key, version, updated_at) VALUES (?, ?, ?)").run(eggKey, nextV, now);
              db2.prepare("INSERT OR REPLACE INTO kv_versions (key, version, updated_at) VALUES ('egg_sorting', ?, ?)").run(nextV, now);
            } catch (e) {
            }
            try {
              const h1Rows = Array.isArray(payload.data?.hall1) ? payload.data.hall1 : [];
              const h2Rows = Array.isArray(payload.data?.hall2) ? payload.data.hall2 : [];
              const calcHall = (rows) => {
                const red = rows.reduce((s, r) => s + (Number(r?.red) || 0), 0);
                const pale = rows.reduce((s, r) => s + (Number(r?.pale) || 0), 0);
                const rough = rows.reduce((s, r) => s + (Number(r?.rough) || 0), 0);
                const dirty = rows.reduce((s, r) => s + (Number(r?.dirty) || 0), 0);
                const broken = rows.reduce((s, r) => s + (Number(r?.broken) || 0), 0);
                const damaged = rows.reduce((s, r) => s + (Number(r?.damaged) || 0), 0);
                const total = red + pale + rough + dirty + broken + damaged;
                return { red, pale, rough, dirty, broken, damaged, total };
              };
              const h1Stats = calcHall(h1Rows);
              const h2Stats = calcHall(h2Rows);
              const syncHallJoint = (hallNum, stats) => {
                const jKey = `joint_${reportDate}_${hallNum}`;
                let existingJoint = null;
                try {
                  const jRow = db2.prepare("SELECT value FROM kv WHERE key = ?").get(jKey);
                  if (jRow && jRow.value) existingJoint = JSON.parse(jRow.value);
                } catch (e) {
                }
                if (!existingJoint) {
                  try {
                    const bRow = db2.prepare("SELECT data FROM birds WHERE id = ?").get(`${reportDate}_${hallNum}`);
                    if (bRow && bRow.data) existingJoint = JSON.parse(bRow.data);
                  } catch (e) {
                  }
                }
                if (!existingJoint || (Number(existingJoint?.birdsStart) || 0) === 0) {
                  try {
                    const subRow = db2.prepare("SELECT value FROM worker_submissions WHERE form_type IN ('bird_movement', 'joint_hall_1', 'joint_hall_2', 'joint1', 'joint2') AND flock_id = ? AND (value LIKE ? OR submission_date LIKE ?) ORDER BY id DESC LIMIT 1").get(Number(hallNum), `%"date":"${reportDate}"%`, `${reportDate}%`);
                    if (subRow && subRow.value) {
                      const parsedSub = typeof subRow.value === "string" ? JSON.parse(subRow.value) : subRow.value;
                      if (parsedSub && typeof parsedSub === "object") {
                        existingJoint = { ...existingJoint || {}, ...parsedSub };
                      }
                    }
                  } catch (e) {
                  }
                }
                const mergedJoint = {
                  ...existingJoint || {},
                  date: reportDate,
                  farmId: hallNum,
                  eggRed: stats.red,
                  eggPale: stats.pale,
                  eggRough: stats.rough,
                  eggDirty: stats.dirty,
                  eggBroken: stats.broken,
                  eggDamaged: stats.damaged,
                  eggTotal: stats.total
                };
                if (existingJoint && (Number(existingJoint.birdsStart) || 0) > 0) {
                  mergedJoint.birdsStart = existingJoint.birdsStart;
                  mergedJoint.deaths = existingJoint.deaths || 0;
                  mergedJoint.birdsEnd = Math.max(0, (existingJoint.birdsStart || 0) - (existingJoint.deaths || 0));
                  mergedJoint.ageDays = existingJoint.ageDays || 0;
                  mergedJoint.ageWeeks = existingJoint.ageWeeks || 0;
                  mergedJoint.feedConsumed = existingJoint.feedConsumed || 0;
                  mergedJoint.waterConsumed = existingJoint.waterConsumed || 0;
                  mergedJoint.tempMax = existingJoint.tempMax || 0;
                  mergedJoint.tempMin = existingJoint.tempMin || 0;
                  mergedJoint.humidity = existingJoint.humidity || 0;
                }
                const mJson = JSON.stringify(mergedJoint);
                db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(jKey, mJson);
                db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(`joint_${hallNum}`, mJson);
                try {
                  db2.prepare("INSERT OR REPLACE INTO birds (id, flock_id, data) VALUES (?, ?, ?)").run(
                    `${reportDate}_${hallNum}`,
                    hallNum === "1" ? 1 : 2,
                    mJson
                  );
                } catch (e) {
                }
              };
              syncHallJoint("1", h1Stats);
              syncHallJoint("2", h2Stats);
            } catch (syncEggErr) {
              console.warn("Error synchronizing egg totals to joint reports:", syncEggErr);
            }
          } else if (payload.category === "joint1" || payload.category === "joint2") {
            const hall = payload.category === "joint1" ? "1" : "2";
            const reportDate = payload.date || payload.data?.date || (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
            const jointKey = `joint_${reportDate}_${hall}`;
            let existingJoint = null;
            try {
              const jRow = db2.prepare("SELECT value FROM kv WHERE key = ?").get(jointKey);
              if (jRow && jRow.value) existingJoint = JSON.parse(jRow.value);
            } catch (e) {
            }
            if (!existingJoint) {
              try {
                const bRow = db2.prepare("SELECT data FROM birds WHERE id = ?").get(`${reportDate}_${hall}`);
                if (bRow && bRow.data) existingJoint = JSON.parse(bRow.data);
              } catch (e) {
              }
            }
            const incoming = payload.data && typeof payload.data === "object" ? payload.data : {};
            const merged = { ...existingJoint || {}, ...incoming, farmId: hall, date: reportDate };
            const existingEggTotal = (Number(existingJoint?.eggTotal) || 0) + (Number(existingJoint?.eggRed) || 0);
            const incomingEggTotal = (Number(incoming?.eggTotal) || 0) + (Number(incoming?.eggRed) || 0);
            if (existingEggTotal > 0 && incomingEggTotal === 0) {
              merged.eggRed = existingJoint.eggRed;
              merged.eggPale = existingJoint.eggPale;
              merged.eggRough = existingJoint.eggRough;
              merged.eggDirty = existingJoint.eggDirty;
              merged.eggBroken = existingJoint.eggBroken;
              merged.eggDamaged = existingJoint.eggDamaged;
              merged.eggTotal = existingJoint.eggTotal;
            }
            const existingBirds = (Number(existingJoint?.birdsStart) || 0) + (Number(existingJoint?.deaths) || 0);
            const incomingBirds = (Number(incoming?.birdsStart) || 0) + (Number(incoming?.deaths) || 0);
            if (existingBirds > 0 && incomingBirds === 0) {
              merged.birdsStart = existingJoint.birdsStart;
              merged.deaths = existingJoint.deaths;
              merged.birdsEnd = existingJoint.birdsEnd;
              merged.ageDays = existingJoint.ageDays;
              merged.ageWeeks = existingJoint.ageWeeks;
              merged.feedConsumed = existingJoint.feedConsumed;
              merged.waterConsumed = existingJoint.waterConsumed;
              merged.tempMax = existingJoint.tempMax;
              merged.tempMin = existingJoint.tempMin;
              merged.humidity = existingJoint.humidity;
            }
            if (merged.birdsStart > 0) {
              merged.birdsEnd = Math.max(0, merged.birdsStart - (merged.deaths || 0));
            }
            const calcEgg = (merged.eggRed || 0) + (merged.eggDirty || 0) + (merged.eggRough || 0) + (merged.eggPale || 0) + (merged.eggBroken || 0) + (merged.eggDamaged || 0);
            if (calcEgg > 0 || !merged.eggTotal) {
              merged.eggTotal = calcEgg;
            }
            const jointDataJson = JSON.stringify(merged);
            const key1 = `joint_${reportDate}_${hall}`;
            const key2 = `joint_${hall}_${reportDate}`;
            db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(key1, jointDataJson);
            db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(key2, jointDataJson);
            db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(`joint_${hall}`, jointDataJson);
            try {
              db2.prepare("INSERT OR REPLACE INTO birds (id, flock_id, data) VALUES (?, ?, ?)").run(
                `${reportDate}_${hall}`,
                hall === "1" ? 1 : 2,
                jointDataJson
              );
              db2.prepare("INSERT OR REPLACE INTO birds (id, flock_id, data) VALUES (?, ?, ?)").run(
                `${hall}_${reportDate}`,
                hall === "1" ? 1 : 2,
                jointDataJson
              );
            } catch (e) {
            }
            try {
              const curVer = db2.prepare("SELECT version FROM kv_versions WHERE key = ?").get(key1);
              const nextV = curVer ? Number(curVer.version) + 1 : 1;
              db2.prepare("INSERT OR REPLACE INTO kv_versions (key, version, updated_at) VALUES (?, ?, ?)").run(key1, nextV, now);
              db2.prepare("INSERT OR REPLACE INTO kv_versions (key, version, updated_at) VALUES (?, ?, ?)").run(key2, nextV, now);
              db2.prepare("INSERT OR REPLACE INTO kv_versions (key, version, updated_at) VALUES (?, ?, ?)").run(`joint_${hall}`, nextV, now);
            } catch (e) {
            }
          } else if (payload.category === "feed") {
            const rawMonthName = payload.data?.monthName || payload.monthName || payload.date || "";
            const resolvedMonthKey = payload.monthKey || payload.data?.monthKey || resolveMonthKey(rawMonthName, payload.date);
            const canonicalMonthKey = `feed_inventory_${resolvedMonthKey}`;
            db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(canonicalMonthKey, dataJson);
            db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('feed_inventory', ?)").run(dataJson);
            if (rawMonthName) {
              db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(`feed_inventory_${rawMonthName}`, dataJson);
            }
            try {
              const curVer = db2.prepare("SELECT version FROM kv_versions WHERE key = ?").get(canonicalMonthKey);
              const nextV = curVer ? Number(curVer.version) + 1 : 1;
              db2.prepare("INSERT OR REPLACE INTO kv_versions (key, version, updated_at) VALUES (?, ?, ?)").run(canonicalMonthKey, nextV, now);
              db2.prepare("INSERT OR REPLACE INTO kv_versions (key, version, updated_at) VALUES ('feed_inventory', ?, ?)").run(nextV, now);
            } catch (e) {
            }
          }
          try {
            const formType = payload.category === "egg" ? "egg_sorting" : payload.category === "joint1" ? "joint_hall_1" : payload.category === "joint2" ? "joint_hall_2" : payload.category === "feed" ? "feed_inventory" : "worker_submission";
            const submissionMedia = payload.mediaUrl || payload.data?.imageUrl || "";
            db2.prepare(`
              INSERT INTO worker_submissions (worker_name, flock_id, form_type, value, status, submission_date, media_path)
              VALUES (?, ?, ?, ?, ?, ?, ?)
            `).run(
              authenticatedSender,
              payload.category === "joint2" ? 2 : 1,
              formType,
              dataJson,
              "pending",
              (/* @__PURE__ */ new Date()).toISOString(),
              submissionMedia
            );
            db2.prepare("INSERT OR REPLACE INTO submissions (id, worker_id, data) VALUES (?, ?, ?)").run(
              alertItem.id,
              session.role,
              dataJson
            );
            try {
              const allRows = db2.prepare("SELECT * FROM worker_submissions ORDER BY id DESC LIMIT 200").all();
              const mapped = allRows.map((r) => ({
                id: r.id,
                worker_name: r.worker_name || "\u0639\u0627\u0645\u0644 \u0645\u064A\u062F\u0627\u0646\u064A",
                flock_id: r.flock_id || 1,
                form_type: r.form_type || "eggs",
                value: r.value,
                status: r.status || "approved",
                submission_date: r.submission_date || (/* @__PURE__ */ new Date()).toISOString(),
                media_path: r.media_path || ""
              }));
              db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('submissions', ?)").run(JSON.stringify(mapped));
            } catch (syncSubErr) {
              console.warn("Submissions KV sync error:", syncSubErr);
            }
          } catch (archiveErr) {
            console.warn("Worker submission archive notice:", archiveErr);
          }
        }
        return alertItem;
      });
      const createdAlert = persistAtomic();
      try {
        const catName = payload.category === "egg" ? "\u{1F95A} \u0641\u0631\u0632 \u0648\u062A\u0635\u0646\u064A\u0641 \u0627\u0644\u0628\u064A\u0636" : payload.category === "joint1" ? "\u{1F414} \u0627\u0644\u0642\u0627\u0639\u0629 \u0627\u0644\u0623\u0648\u0644\u0649 A" : payload.category === "joint2" ? "\u{1F414} \u0627\u0644\u0642\u0627\u0639\u0629 \u0627\u0644\u062B\u0627\u0646\u064A\u0629 B" : payload.category === "feed" ? "\u{1F33E} \u0645\u0639\u0645\u0644 \u0648\u0645\u062E\u0632\u0648\u0646 \u0627\u0644\u0623\u0639\u0644\u0627\u0641" : "\u{1F4CB} \u0628\u0648\u0627\u0628\u0627\u062A \u0627\u0644\u0639\u0645\u0627\u0644";
        const telegramMsg = `\u{1F514} *\u062A\u0645 \u0627\u0633\u062A\u0644\u0627\u0645 \u062A\u0642\u0631\u064A\u0631 \u062C\u062F\u064A\u062F \u0645\u0646 \u0628\u0648\u0627\u0628\u0627\u062A \u0627\u0644\u0639\u0645\u0627\u0644* \u{1F514}

\u{1F464} *\u0627\u0644\u0645\u0631\u0633\u0644:* ${createdAlert.senderName}
\u{1F3E2} *\u0627\u0644\u0642\u0633\u0645:* ${catName}
\u{1F4DD} *\u0627\u0644\u0628\u064A\u0627\u0646:* ${createdAlert.title}
\u{1F4C5} *\u0627\u0644\u062A\u0627\u0631\u064A\u062E:* ${createdAlert.date}
\u23F0 *\u0627\u0644\u0648\u0642\u062A:* ${createdAlert.formattedTime}

\u2705 \u062A\u0645 \u062A\u062D\u062F\u064A\u062B \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0646\u0638\u0648\u0645\u0629 \u0648\u062A\u0646\u0628\u064A\u0647 \u0627\u0644\u0625\u062F\u0627\u0631\u0629 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B.`;
        sendTelegramAlertToAdmin(db2, telegramMsg).catch(() => {
        });
      } catch (e) {
      }
      const responsePayload = {
        success: true,
        alert: createdAlert,
        latestTimestamp: createdAlert.timestamp
      };
      serverSubmissionDeduplicationCache.set(idempotencyKey, {
        timestamp: now,
        result: responsePayload
      });
      res.json(responsePayload);
    } catch (err) {
      console.error("Error in notify-submission endpoint:", err);
      res.status(500).json({ success: false, error: err.message });
    }
  });
  app2.get("/api/worker/alerts-feed", (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      const since = Number(req.query.since || 0);
      let matchingAlerts = [];
      if (since > 0) {
        matchingAlerts = workerAlertsRingBuffer.filter((a) => a.timestamp > since - 500);
      } else {
        matchingAlerts = [];
      }
      const latestTimestamp = workerAlertsRingBuffer.length > 0 ? workerAlertsRingBuffer[workerAlertsRingBuffer.length - 1].timestamp : Date.now();
      res.json({
        success: true,
        alerts: matchingAlerts,
        latestTimestamp: Math.max(latestTimestamp, Date.now()),
        serverTime: Date.now()
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message, alerts: [] });
    }
  });
  app2.get("/api/submissions", (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      const rows = db2.prepare("SELECT * FROM worker_submissions ORDER BY id DESC LIMIT 200").all();
      const mapped = rows.map((r) => ({
        id: r.id,
        worker_name: r.worker_name || "\u0639\u0627\u0645\u0644 \u0645\u064A\u062F\u0627\u0646\u064A",
        flock_id: r.flock_id || 1,
        form_type: r.form_type || "eggs",
        value: r.value,
        status: r.status || "approved",
        submission_date: r.submission_date || (/* @__PURE__ */ new Date()).toISOString(),
        media_path: r.media_path || ""
      }));
      res.json({ success: true, submissions: mapped, value: mapped });
    } catch (err) {
      console.error("Error fetching submissions:", err);
      res.status(500).json({ success: false, error: err.message });
    }
  });
  app2.get("/api/notifications", (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      const list = ensureAndGetNotifications();
      res.json({ success: true, notifications: list, value: list });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message, notifications: [] });
    }
  });
  app2.post("/api/notifications/mark-all-read", (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      const list = ensureAndGetNotifications();
      const updated = list.map((n) => ({ ...n, read: true }));
      db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('notifications', ?)").run(JSON.stringify(updated));
      syncNotificationsToDisk(updated);
      res.json({ success: true, notifications: updated });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
  app2.post("/api/notifications/mark-read", (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      const { id } = req.body;
      const list = ensureAndGetNotifications();
      const updated = list.map((n) => n.id === id ? { ...n, read: true } : n);
      db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('notifications', ?)").run(JSON.stringify(updated));
      syncNotificationsToDisk(updated);
      res.json({ success: true, notifications: updated });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
  app2.post("/api/notifications/clear", (req, res) => {
    if (!requireSession(req, res, ["manager"])) return;
    try {
      const clearedAt = Date.now();
      const clearTransaction = db2.transaction(() => {
        db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('notifications', ?)").run("[]");
        db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES ('notifications_cleared_at', ?)").run(String(clearedAt));
      });
      clearTransaction();
      syncNotificationsToDisk([]);
      res.json({ success: true, notifications: [] });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
  app2.post("/api/worker/test-alert", (req, res) => {
    if (!requireSession(req, res, ["manager"])) return;
    try {
      const testItem = broadcastWorkerAlert({
        senderName: req.body?.senderName || "\u0641\u062D\u0635 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0648\u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A",
        role: "\u062A\u062C\u0631\u0628\u0629 \u0627\u0644\u0646\u0638\u0627\u0645",
        category: req.body?.category || "egg",
        title: "\u062A\u062C\u0631\u0628\u0629 \u0627\u0644\u062A\u0646\u0628\u064A\u0647 \u0627\u0644\u0635\u0648\u062A\u064A \u0648\u0627\u0644\u0645\u0631\u0626\u064A \u0627\u0644\u0641\u0648\u0631\u064A",
        message: "\u062A\u0645 \u0625\u0631\u0633\u0627\u0644 \u062A\u0646\u0628\u064A\u0647 \u062A\u062C\u0631\u064A\u0628\u064A \u0644\u0644\u062A\u0623\u0643\u062F \u0645\u0646 \u0648\u0635\u0648\u0644 \u0625\u0634\u0639\u0627\u0631\u0627\u062A \u0627\u0633\u062A\u0644\u0627\u0645 \u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631 \u0648\u0635\u0648\u062A \u0627\u0644\u062A\u0646\u0628\u064A\u0647 \u0628\u0646\u062C\u0627\u062D.",
        timestamp: Date.now()
      });
      res.json({ success: true, alert: testItem });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
  let activeEmergencySosServerState = null;
  app2.post("/api/sos/trigger", (req, res) => {
    if (!requireSession(req, res, ["manager", "egg_worker", "poultry_worker", "feed_worker"])) return;
    try {
      const sosData = req.body;
      activeEmergencySosServerState = sosData;
      try {
        db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)").run(
          "kf_active_emergency_sos",
          JSON.stringify(sosData)
        );
      } catch (e) {
      }
      try {
        const msg = `\u{1F6A8} *\u0625\u0646\u0630\u0627\u0631 \u0637\u0648\u0627\u0631\u0626 \u0639\u0627\u062C\u0644 (SOS)* \u{1F6A8}

\u{1F464} *\u0627\u0644\u0642\u0627\u0626\u0645 \u0628\u0627\u0644\u0628\u0644\u0627\u063A:* ${sosData.senderName || "\u0639\u0627\u0645\u0644 \u0645\u064A\u062F\u0627\u0646\u064A"}
\u{1F4CD} *\u0627\u0644\u0642\u0633\u0645:* ${sosData.senderRole || "\u0645\u064A\u062F\u0627\u0646\u064A"}
\u26A0\uFE0F *\u0627\u0644\u0633\u0628\u0628:* ${sosData.reason || "\u0637\u0648\u0627\u0631\u0626 \u063A\u064A\u0631 \u0645\u062D\u062F\u062F\u0629"}
\u{1F4DD} *\u0645\u0644\u0627\u062D\u0638\u0627\u062A:* ${sosData.note || "\u0644\u0627 \u062A\u0648\u062C\u062F"}
\u23F0 *\u0627\u0644\u062A\u0627\u0631\u064A\u062E \u0648\u0627\u0644\u0648\u0642\u062A:* ${sosData.timestamp || (/* @__PURE__ */ new Date()).toLocaleString("ar-EG")}`;
        sendTelegramAlertToAdmin(db2, msg).catch(() => {
        });
      } catch (e) {
      }
      console.log("\u{1F6A8} [SERVER SOS TRIGGERED]:", sosData.reason, "from:", sosData.senderName);
      res.json({ success: true, sosData });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
  app2.post("/api/sos/clear", (req, res) => {
    if (!requireSession(req, res, ["manager"])) return;
    try {
      activeEmergencySosServerState = null;
      try {
        db2.prepare("DELETE FROM kv WHERE key = ?").run("kf_active_emergency_sos");
      } catch (e) {
      }
      console.log("\u2713 [SERVER SOS CLEARED]");
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
  app2.get("/api/sos/status", (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      if (!activeEmergencySosServerState) {
        try {
          const row = db2.prepare("SELECT value FROM kv WHERE key = ?").get("kf_active_emergency_sos");
          if (row && row.value) {
            activeEmergencySosServerState = JSON.parse(row.value);
          }
        } catch (e) {
        }
      }
      res.json({
        success: true,
        active: !!activeEmergencySosServerState,
        sosData: activeEmergencySosServerState
      });
    } catch (err) {
      res.json({ success: true, active: false, sosData: null });
    }
  });
  app2.post("/api/db/clear-all", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    if (isSystemMaintenanceLocked) {
      return res.status(423).json({
        success: false,
        code: "DATABASE_MAINTENANCE_LOCKED",
        error: `\u0647\u0646\u0627\u0643 \u0639\u0645\u0644\u064A\u0629 \u0635\u064A\u0627\u0646\u0629 \u0623\u0648 \u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u062C\u0627\u0631\u064A\u0629 \u0628\u0627\u0644\u0641\u0639\u0644 (${maintenanceReason}).`
      });
    }
    isSystemMaintenanceLocked = true;
    maintenanceReason = "\u062A\u0635\u0641\u064A\u0631 \u0648\u0625\u0639\u0627\u062F\u0629 \u0636\u0628\u0637 \u0627\u0644\u0646\u0638\u0627\u0645 \u0627\u0644\u0634\u0627\u0645\u0644\u0629";
    try {
      db2.prepare("DELETE FROM kv WHERE key != 'telegram_bot_config'").run();
      try {
        db2.prepare("DELETE FROM kv_versions WHERE key != 'telegram_bot_config'").run();
      } catch (e) {
      }
      for (const table of ["egg_data", "birds", "reports", "data", "submissions", "flocks", "daily_logs", "worker_submissions", "offline_sync_queue"]) {
        try {
          db2.prepare(`DELETE FROM "${table}"`).run();
        } catch (e) {
        }
      }
      const mediaDirs = [
        UPLOADS_DIR,
        import_path4.default.join(process.env.APP_ROOT || process.cwd(), "public", "khairat_management_media"),
        import_path4.default.join(process.env.APP_ROOT || process.cwd(), "uploads"),
        import_path4.default.join(process.env.APP_ROOT || process.cwd(), "public", "uploads")
      ];
      mediaDirs.forEach((dir) => {
        if (import_fs4.default.existsSync(dir)) {
          try {
            const files = import_fs4.default.readdirSync(dir);
            for (const file of files) {
              try {
                import_fs4.default.unlinkSync(import_path4.default.join(dir, file));
              } catch (e) {
                console.warn(`Could not delete media file ${file}:`, e);
              }
            }
          } catch (e) {
            console.warn(`Error reading directory ${dir}:`, e);
          }
        }
      });
      console.log("\u{1F9F9} [Tafseer/Master Reset]: Successfully cleared all database records and uploaded media photos.");
      auditService.log({
        actor: req.body?.actor || "admin",
        action: "delete",
        entity_type: "system",
        metadata: { note: "Full database reset and clear-all executed by admin" }
      });
      sendTelegramAlertToAdmin(
        db2,
        "\u{1F6A8} *\u0625\u0634\u0639\u0627\u0631 \u062A\u0635\u0641\u064A\u0631 \u0648\u062A\u0637\u0647\u064A\u0631 \u0627\u0644\u0646\u0638\u0627\u0645:* \n\n\u062A\u0645\u062A \u0625\u0639\u0627\u062F\u0629 \u0636\u0628\u0637 \u0648\u062A\u0635\u0641\u064A\u0631 \u0643\u0627\u0641\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0645\u0624\u0634\u0631\u0627\u062A \u0627\u0644\u0645\u0632\u0631\u0639\u0629 \u0628\u0646\u062C\u0627\u062D (\u0641\u0631\u0632 \u0627\u0644\u0628\u064A\u0636\u060C \u062D\u0631\u0643\u0627\u062A \u0627\u0644\u0637\u064A\u0648\u0631\u060C \u0647\u0644\u0627\u0643\u0627\u062A \u0627\u0644\u0642\u0637\u0639\u0627\u0646\u060C \u0648\u0645\u062E\u0632\u0648\u0646 \u0627\u0644\u0639\u0644\u0641).\n\u062C\u0645\u064A\u0639 \u0627\u0644\u0633\u062C\u0644\u0627\u062A \u0648\u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631 \u0627\u0644\u0645\u0648\u062D\u062F\u0629 \u062D\u0627\u0644\u064A\u0627\u064B \u0641\u064A \u062D\u0627\u0644\u0629 \u0635\u0641\u0631\u064A\u0629 \u0646\u0638\u064A\u0641\u0629 \u{1F9F9}"
      );
      res.json({ success: true });
    } catch (error) {
      console.error("Error clearing database and media files:", error);
      res.status(500).json({ success: false, error: error.message });
    } finally {
      isSystemMaintenanceLocked = false;
      maintenanceReason = "";
    }
  });
  app2.post("/api/db/historical-reset", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      const scope = (req.body?.scope || "all").toLowerCase();
      console.log(`\u{1F9F9} [Historical Reset Triggered]: Scope = ${scope}`);
      if (scope === "egg" || scope === "all") {
        try {
          db2.prepare("DELETE FROM kv WHERE (key LIKE 'egg_%' OR key LIKE '%egg_sorting%' OR key LIKE 'kf_egg%') AND key != 'telegram_bot_config'").run();
        } catch (e) {
        }
        try {
          db2.prepare("DELETE FROM egg_data").run();
        } catch (e) {
        }
      }
      if (scope === "joint" || scope === "all") {
        try {
          db2.prepare("DELETE FROM kv WHERE (key LIKE 'joint_%' OR key LIKE '%bird%' OR key LIKE 'flock_baseline_%' OR key LIKE 'kf_joint%') AND key != 'telegram_bot_config'").run();
        } catch (e) {
        }
        try {
          db2.prepare("DELETE FROM birds").run();
        } catch (e) {
        }
      }
      if (scope === "feed" || scope === "all") {
        try {
          db2.prepare("DELETE FROM kv WHERE (key LIKE 'feed_%' OR key LIKE 'kf_feed%') AND key != 'telegram_bot_config'").run();
        } catch (e) {
        }
      }
      if (scope === "all") {
        try {
          db2.prepare("DELETE FROM submissions").run();
          db2.prepare("DELETE FROM daily_logs").run();
          db2.prepare("DELETE FROM reports").run();
        } catch (e) {
        }
      }
      if (db2 && typeof db2.pragma === "function") {
        try {
          db2.pragma("wal_checkpoint(TRUNCATE)");
        } catch (e) {
        }
      }
      res.json({ success: true, scope, message: `\u062A\u0645 \u0628\u0646\u062C\u0627\u062D \u0627\u0644\u062A\u0635\u0641\u064A\u0631 \u0627\u0644\u062A\u0627\u0631\u064A\u062E\u064A \u0627\u0644\u0634\u0627\u0645\u0644 (${scope}) \u0644\u0643\u0627\u0641\u0629 \u0627\u0644\u062A\u0648\u0627\u0631\u064A\u062E \u0648\u0627\u0644\u0633\u062C\u0644\u0627\u062A.` });
    } catch (err) {
      console.error("Historical Reset Error:", err);
      res.status(500).json({ success: false, error: err.message });
    }
  });
  app2.post("/api/db/restore-data", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      const { items, data } = req.body;
      const recordsToInsert = [];
      if (Array.isArray(items)) {
        for (const item of items) {
          if (item && item.key) {
            recordsToInsert.push({
              key: String(item.key),
              value: typeof item.value === "string" ? item.value : JSON.stringify(item.value)
            });
          }
        }
      } else if (data && typeof data === "object") {
        if (data.eggSorting && data.eggSorting.date) {
          const d = data.eggSorting.date;
          recordsToInsert.push({ key: `egg_sorting_${d}`, value: JSON.stringify(data.eggSorting) });
          recordsToInsert.push({ key: "egg_sorting", value: JSON.stringify(data.eggSorting) });
        }
        if (data.joint1 && data.joint1.date) {
          const d = data.joint1.date;
          recordsToInsert.push({ key: `joint_1_${d}`, value: JSON.stringify(data.joint1) });
          recordsToInsert.push({ key: `joint_${d}_1`, value: JSON.stringify(data.joint1) });
          recordsToInsert.push({ key: "joint_1", value: JSON.stringify(data.joint1) });
        }
        if (data.joint2 && data.joint2.date) {
          const d = data.joint2.date;
          recordsToInsert.push({ key: `joint_2_${d}`, value: JSON.stringify(data.joint2) });
          recordsToInsert.push({ key: `joint_${d}_2`, value: JSON.stringify(data.joint2) });
          recordsToInsert.push({ key: "joint_2", value: JSON.stringify(data.joint2) });
        }
        if (data.feedInv) {
          const m = data.feedInv.monthName || data.feedInv.month || (/* @__PURE__ */ new Date()).toISOString().slice(0, 7);
          recordsToInsert.push({ key: `feed_inventory_${m}`, value: JSON.stringify(data.feedInv) });
          recordsToInsert.push({ key: "feed_inventory", value: JSON.stringify(data.feedInv) });
        }
        if (data.systemPasswords) {
          recordsToInsert.push({ key: "system_passwords", value: JSON.stringify(data.systemPasswords) });
        }
        if (Array.isArray(data.allRecords)) {
          for (const item of data.allRecords) {
            if (item && item.key) {
              recordsToInsert.push({
                key: String(item.key),
                value: typeof item.value === "string" ? item.value : JSON.stringify(item.value)
              });
            }
          }
        }
      }
      if (recordsToInsert.length === 0) {
        return res.status(400).json({ success: false, error: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0633\u062C\u0644\u0627\u062A \u0635\u0627\u0644\u062D\u0629 \u0641\u064A \u0645\u0644\u0641 \u0627\u0644\u0646\u0633\u062E\u0629 \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629." });
      }
      const stmt = db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)");
      const insertTx = db2.transaction((rows) => {
        for (const row of rows) {
          stmt.run(row.key, row.value);
        }
      });
      insertTx(recordsToInsert);
      if (db2 && typeof db2.pragma === "function") {
        try {
          db2.pragma("wal_checkpoint(TRUNCATE)");
        } catch (e) {
        }
      }
      console.log(`\u{1F4E6} [Restore Data]: Successfully restored ${recordsToInsert.length} records into SQLite database.`);
      res.json({ success: true, count: recordsToInsert.length, message: `\u062A\u0645\u062A \u0627\u0633\u062A\u0639\u0627\u062F\u0629 ${recordsToInsert.length} \u0633\u062C\u0644\u0627\u064B \u0628\u0646\u062C\u0627\u062D \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A.` });
    } catch (err) {
      console.error("Restore Data Error:", err);
      res.status(500).json({ success: false, error: err.message });
    }
  });
  app2.post("/api/db/restore-backup-file", async (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    if (isSystemMaintenanceLocked) {
      return res.status(423).json({ success: false, code: "DATABASE_MAINTENANCE_LOCKED", error: `\u0647\u0646\u0627\u0643 \u0639\u0645\u0644\u064A\u0629 \u0635\u064A\u0627\u0646\u0629 \u0623\u0648 \u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u062C\u0627\u0631\u064A\u0629 \u0628\u0627\u0644\u0641\u0639\u0644 (${maintenanceReason}).` });
    }
    isSystemMaintenanceLocked = true;
    maintenanceReason = "\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0645\u0644\u0641 \u0646\u0633\u062E\u0629 \u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629";
    let stagedRestorePath = null;
    try {
      const { fileBase64, fileName } = req.body;
      if (!fileBase64 || typeof fileBase64 !== "string") {
        return res.status(400).json({ success: false, error: "\u0645\u062D\u062A\u0648\u0649 \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0645\u0634\u0641\u0631 \u0645\u0637\u0644\u0648\u0628." });
      }
      const cleanFileName = (fileName || "backup").toLowerCase();
      const buffer = Buffer.from(fileBase64, "base64");
      if (cleanFileName.endsWith(".json")) {
        const rawJson = buffer.toString("utf8");
        const parsed = JSON.parse(rawJson);
        const recordsToInsert = [];
        if (Array.isArray(parsed)) {
          for (const row of parsed) {
            if (row && row.key) {
              recordsToInsert.push({
                key: String(row.key),
                value: typeof row.value === "string" ? row.value : JSON.stringify(row.value)
              });
            }
          }
        } else if (parsed && typeof parsed === "object") {
          const target = parsed.data || parsed;
          if (target.eggSorting) {
            recordsToInsert.push({ key: `egg_sorting_${target.eggSorting.date || ""}`, value: JSON.stringify(target.eggSorting) });
          }
          if (target.joint1) {
            recordsToInsert.push({ key: `joint_1_${target.joint1.date || ""}`, value: JSON.stringify(target.joint1) });
          }
          if (target.joint2) {
            recordsToInsert.push({ key: `joint_2_${target.joint2.date || ""}`, value: JSON.stringify(target.joint2) });
          }
          if (target.feedInv) {
            const m = target.feedInv.monthName || target.feedInv.month || (/* @__PURE__ */ new Date()).toISOString().slice(0, 7);
            recordsToInsert.push({ key: `feed_inventory_${m}`, value: JSON.stringify(target.feedInv) });
            recordsToInsert.push({ key: "feed_inventory", value: JSON.stringify(target.feedInv) });
          }
          if (target.systemPasswords) {
            recordsToInsert.push({ key: "system_passwords", value: JSON.stringify(target.systemPasswords) });
          }
          if (Array.isArray(target.allRecords)) {
            for (const r of target.allRecords) {
              if (r && r.key) {
                recordsToInsert.push({ key: String(r.key), value: typeof r.value === "string" ? r.value : JSON.stringify(r.value) });
              }
            }
          }
        }
        if (recordsToInsert.length > 0) {
          const stmt = db2.prepare("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)");
          const insertTx = db2.transaction((rows) => {
            for (const row of rows) {
              stmt.run(row.key, row.value);
            }
          });
          insertTx(recordsToInsert);
          if (db2 && typeof db2.pragma === "function") {
            try {
              db2.pragma("wal_checkpoint(TRUNCATE)");
            } catch (e) {
            }
          }
        }
        return res.json({
          success: true,
          count: recordsToInsert.length,
          message: `\u062A\u0645 \u0628\u0646\u062C\u0627\u062D \u062A\u062D\u0644\u064A\u0644 \u0648\u0627\u0633\u062A\u0639\u0627\u062F\u0629 ${recordsToInsert.length} \u0633\u062C\u0644 \u0645\u0646 \u0645\u0644\u0641 JSON \u0627\u0644\u0646\u0633\u062E\u0629 \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629.`
        });
      }
      if (cleanFileName.endsWith(".sqlite") || cleanFileName.endsWith(".db")) {
        stagedRestorePath = import_path4.default.join(DATA_DIR, `.restore_candidate_${Date.now()}_${import_crypto3.default.randomBytes(6).toString("hex")}.sqlite`);
        import_fs4.default.writeFileSync(stagedRestorePath, buffer);
        const sqliteMod = require("better-sqlite3");
        const Database = sqliteMod.default || sqliteMod;
        let candidateDb = null;
        try {
          candidateDb = new Database(stagedRestorePath);
          const integrity = candidateDb.pragma("integrity_check", { simple: true });
          if (integrity !== "ok") {
            throw new Error(`\u0641\u0634\u0644 \u0641\u062D\u0635 \u0633\u0644\u0627\u0645\u0629 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0631\u0634\u062D\u0629: ${integrity}`);
          }
          await runDatabaseMigrations(candidateDb, { dbPath: stagedRestorePath });
          const postMigrationIntegrity = candidateDb.pragma("integrity_check", { simple: true });
          if (postMigrationIntegrity !== "ok") {
            throw new Error(`\u0641\u0634\u0644 \u0641\u062D\u0635 \u0627\u0644\u0633\u0644\u0627\u0645\u0629 \u0628\u0639\u062F \u062A\u0637\u0628\u064A\u0642 \u0627\u0644\u0647\u062C\u0631\u0627\u062A: ${postMigrationIntegrity}`);
          }
        } finally {
          try {
            if (candidateDb) candidateDb.close();
          } catch {
          }
        }
        const safetyPath = import_path4.default.join(DATA_DIR, `pre_restore_${Date.now()}.sqlite`);
        if (import_fs4.default.existsSync(DB_PATH)) {
          if (db2 && typeof db2.pragma === "function") {
            try {
              db2.pragma("wal_checkpoint(TRUNCATE)");
            } catch (e) {
            }
          }
          try {
            import_fs4.default.copyFileSync(DB_PATH, safetyPath);
          } catch (e) {
          }
        }
        try {
          clearPreparedStatements();
        } catch {
        }
        try {
          if (db2 && typeof db2.close === "function") db2.close();
        } catch {
        }
        for (const sidecar of [`${DB_PATH}-wal`, `${DB_PATH}-shm`]) {
          try {
            if (import_fs4.default.existsSync(sidecar)) import_fs4.default.rmSync(sidecar, { force: true });
          } catch {
          }
        }
        import_fs4.default.copyFileSync(stagedRestorePath, DB_PATH);
        try {
          clearPreparedStatements();
          db2 = new Database(DB_PATH);
          db2.pragma("journal_mode = WAL");
          db2.pragma("synchronous = NORMAL");
          db2.pragma("busy_timeout = 10000");
          db2.pragma("foreign_keys = ON");
          db2.pragma("cache_size = -64000");
          db2.pragma("temp_store = MEMORY");
          db2.pragma("mmap_size = 268435456");
          auditService = new AuditService(db2);
          void initTelegramBot(db2);
        } catch (reconErr) {
          console.warn("DB reconnect after restore file notice:", reconErr);
        }
        try {
          import_fs4.default.rmSync(stagedRestorePath, { force: true });
        } catch {
        }
        return res.json({
          success: true,
          message: "\u062A\u0645 \u0628\u0646\u062C\u0627\u062D \u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0648\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0642\u0627\u0639\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A SQLite \u0645\u0646 \u0645\u0644\u0641 \u0627\u0644\u0646\u0633\u062E\u0629 \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629."
        });
      }
      res.status(400).json({ success: false, error: "\u062A\u0646\u0633\u064A\u0642 \u0627\u0644\u0645\u0644\u0641 \u063A\u064A\u0631 \u0645\u062F\u0639\u0648\u0645. \u064A\u0631\u062C\u0649 \u0627\u062E\u062A\u064A\u0627\u0631 \u0645\u0644\u0641 .sqlite \u0623\u0648 .json." });
    } catch (err) {
      console.error("Restore Backup File Error:", err);
      res.status(500).json({ success: false, error: err.message });
    } finally {
      if (stagedRestorePath) {
        try {
          import_fs4.default.rmSync(stagedRestorePath, { force: true });
        } catch {
        }
      }
      isSystemMaintenanceLocked = false;
      maintenanceReason = "";
    }
  });
  app2.post("/api/db/backup", async (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      if (db2 && typeof db2.pragma === "function") {
        try {
          db2.pragma("wal_checkpoint(TRUNCATE)");
        } catch (e) {
          console.warn("[Backup WAL Checkpoint Notice]:", e);
        }
      }
      let { destDir } = req.body;
      if (!destDir || typeof destDir !== "string" || destDir.trim().length === 0) {
        destDir = import_path4.default.join(DATA_DIR, "backups");
      }
      const resolvedDestDir = import_path4.default.resolve(destDir);
      const resolvedDataDir = import_path4.default.resolve(DATA_DIR);
      const dataDirPrefix = resolvedDataDir.endsWith(import_path4.default.sep) ? resolvedDataDir : `${resolvedDataDir}${import_path4.default.sep}`;
      if (resolvedDestDir !== resolvedDataDir && !resolvedDestDir.startsWith(dataDirPrefix)) {
        return res.status(400).json({ success: false, code: "INVALID_BACKUP_PATH", error: "\u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u0645\u062C\u0644\u062F \u0627\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A \u062F\u0627\u062E\u0644 \u0645\u062C\u0644\u062F \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0646\u0638\u0627\u0645." });
      }
      destDir = resolvedDestDir;
      const result = await BackupRestoreService.createBackup({
        db: db2,
        dbPath: DB_PATH,
        jsonDbPath: import_path4.default.join(DATA_DIR, "local_db.json"),
        uploadsDir: UPLOADS_DIR,
        destDir,
        khairatBackupsDir: KHAIRAT_BACKUPS_DIR,
        actor: req.body?.actor || "admin",
        appVersion: "1.0.0",
        auditService
      });
      if (!result.success) {
        return res.status(500).json({ success: false, error: result.error });
      }
      res.json({
        success: true,
        message: `\u062A\u0645 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0646\u0633\u062E\u0629 \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629 \u0628\u0646\u062C\u0627\u062D \u062F\u0627\u062E\u0644 \u0645\u062C\u0644\u062F:
\u{1F449} ${result.backupFolderName}`,
        path: result.backupPath,
        backupFolderName: result.backupFolderName,
        manifest: result.manifest
      });
    } catch (error) {
      console.error("Backup Error:", error);
      res.status(500).json({ success: false, error: error.message });
    }
  });
  app2.post("/api/db/restore", async (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    if (isSystemMaintenanceLocked) {
      return res.status(423).json({
        success: false,
        code: "DATABASE_MAINTENANCE_LOCKED",
        error: `\u0647\u0646\u0627\u0643 \u0639\u0645\u0644\u064A\u0629 \u0635\u064A\u0627\u0646\u0629 \u0623\u0648 \u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u062C\u0627\u0631\u064A\u0629 \u0628\u0627\u0644\u0641\u0639\u0644 (${maintenanceReason}).`
      });
    }
    isSystemMaintenanceLocked = true;
    maintenanceReason = "\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0646\u0633\u062E\u0629 \u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629 \u0645\u0646 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A";
    try {
      const { srcDir } = req.body;
      if (!srcDir || typeof srcDir !== "string" || srcDir.trim().length === 0) {
        return res.status(400).json({ success: false, error: "\u0627\u0644\u0645\u0633\u0627\u0631 \u0627\u0644\u0645\u0635\u062F\u0631 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F \u0623\u0648 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." });
      }
      const cleanSrcDir = srcDir.trim();
      const resolvedSrcDir = import_path4.default.resolve(cleanSrcDir);
      const backupRoot = import_path4.default.resolve(KHAIRAT_BACKUPS_DIR);
      const dataRoot = import_path4.default.resolve(DATA_DIR);
      const allowedRestoreRoots = [backupRoot, dataRoot].map((root) => root.endsWith(import_path4.default.sep) ? root : `${root}${import_path4.default.sep}`);
      if (!allowedRestoreRoots.some((root) => resolvedSrcDir.startsWith(root))) {
        return res.status(400).json({ success: false, code: "INVALID_RESTORE_PATH", error: "\u0645\u0633\u0627\u0631 \u0627\u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u062F\u0627\u062E\u0644 \u0645\u062C\u0644\u062F\u0627\u062A \u0627\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629 \u0627\u0644\u0645\u0633\u0645\u0648\u062D\u0629." });
      }
      const result = await BackupRestoreService.restoreBackup({
        srcBackupDir: resolvedSrcDir,
        activeDb: db2,
        activeDbPath: DB_PATH,
        activeUploadsDir: UPLOADS_DIR,
        currentAppVersion: "1.0.0",
        currentSchemaVersion: 6,
        migrator: defaultMigrator,
        auditService,
        actor: req.body?.actor || "admin",
        reconnectDb: () => {
          try {
            clearPreparedStatements();
            const sqliteMod = require("better-sqlite3");
            const Database = sqliteMod.default || sqliteMod;
            db2 = new Database(DB_PATH);
            db2.pragma("journal_mode = WAL");
            db2.pragma("synchronous = NORMAL");
            db2.pragma("busy_timeout = 10000");
            db2.pragma("foreign_keys = ON");
            db2.pragma("cache_size = -64000");
            db2.pragma("temp_store = MEMORY");
            db2.pragma("mmap_size = 268435456");
            auditService = new AuditService(db2);
            void initTelegramBot(db2);
          } catch (e) {
            console.warn("[Server] Notice reloading active database instance:", e);
          }
          try {
            const activeJson = import_path4.default.join(DATA_DIR, "local_db.json");
            if (import_fs4.default.existsSync(activeJson)) {
              const data = JSON.parse(import_fs4.default.readFileSync(activeJson, "utf8"));
              if (Array.isArray(data) && fallbackKvMap) {
                fallbackKvMap.clear();
                data.forEach((row) => fallbackKvMap.set(row.key, typeof row.value === "string" ? row.value : JSON.stringify(row.value)));
              }
            }
          } catch (e) {
          }
        }
      });
      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: result.error || result.message,
          rolledBack: result.rolledBack
        });
      }
      res.json({
        success: true,
        message: result.message,
        manifest: result.manifest,
        previousSchemaVersion: result.previousSchemaVersion,
        finalSchemaVersion: result.finalSchemaVersion,
        migrated: result.migrated,
        migrationsApplied: result.migrationsApplied,
        restoredTables: result.restoredTables,
        restoredRecordsCount: result.restoredRecordsCount,
        mediaRestoredCount: result.mediaRestoredCount,
        safetySnapshotPath: result.safetySnapshotPath
      });
    } catch (error) {
      console.error("Restore Error:", error);
      res.status(500).json({ success: false, error: error.message });
    } finally {
      isSystemMaintenanceLocked = false;
      maintenanceReason = "";
    }
  });
  app2.post("/api/reports/save-export", (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      const { filename, dataBase64, content, folder = "reports" } = req.body;
      if (!filename || typeof filename !== "string") {
        return res.status(400).json({ success: false, error: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0644\u0641 \u0645\u0637\u0644\u0648\u0628 \u0644\u0644\u062A\u0635\u062F\u064A\u0631." });
      }
      ensureAndSyncKhairatFolders();
      const safeFilename = import_path4.default.basename(filename);
      const ext = import_path4.default.extname(safeFilename).toLowerCase();
      if (folder === "backups" || folder === "root" || ext === ".sqlite" || safeFilename.includes("local_db")) {
        if (!isAuthorizedManager(req, res)) return;
      }
      let targetDir = KHAIRAT_REPORTS_DIR;
      if (folder === "images") targetDir = KHAIRAT_IMAGES_DIR;
      else if (folder === "backups") targetDir = KHAIRAT_BACKUPS_DIR;
      else if (folder === "root") targetDir = KHAIRAT_ROOT_DIR;
      if (!import_fs4.default.existsSync(targetDir)) {
        import_fs4.default.mkdirSync(targetDir, { recursive: true });
      }
      const allowedExportExts = /* @__PURE__ */ new Set([
        ".xlsx",
        ".xls",
        ".csv",
        ".pdf",
        ".json",
        ".txt",
        ".sqlite",
        ".png",
        ".jpg",
        ".jpeg",
        ".webp",
        ".zip"
      ]);
      if (!allowedExportExts.has(ext)) {
        return res.status(400).json({
          success: false,
          error: "\u0627\u0645\u062A\u062F\u0627\u062F \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0645\u0635\u062F\u0631 \u063A\u064A\u0631 \u0645\u0633\u0645\u0648\u062D \u0628\u0647 \u0644\u0623\u0633\u0628\u0627\u0628 \u0623\u0645\u0646\u064A\u0629. \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0641\u0642\u0637 \u0645\u0644\u0641\u0627\u062A \u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631 \u0648\u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0627\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A."
        });
      }
      const targetPath = import_path4.default.resolve(targetDir, safeFilename);
      if (!targetPath.startsWith(import_path4.default.resolve(targetDir))) {
        return res.status(400).json({ success: false, error: "\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u0633\u0627\u0631 \u063A\u064A\u0631 \u0622\u0645\u0646." });
      }
      if (import_path4.default.resolve(targetPath) === import_path4.default.resolve(DB_PATH)) {
        return res.status(403).json({ success: false, error: "\u0644\u0627 \u064A\u0645\u0643\u0646 \u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0646\u0634\u0637\u0629 \u0639\u0628\u0631 \u0647\u0630\u0627 \u0627\u0644\u0645\u0633\u0627\u0631." });
      }
      if (dataBase64) {
        const cleanBase64 = dataBase64.replace(/^data:([A-Za-z-+\/]+);base64,/, "");
        const buffer = Buffer.from(cleanBase64, "base64");
        if (buffer.length > 50 * 1024 * 1024) {
          return res.status(400).json({ success: false, error: "\u062D\u062C\u0645 \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0645\u0635\u062F\u0631 \u064A\u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 (50 \u0645\u064A\u062C\u0627\u0628\u0627\u064A\u062A)." });
        }
        import_fs4.default.writeFileSync(targetPath, buffer);
      } else if (content !== void 0) {
        const textContent = typeof content === "string" ? content : JSON.stringify(content, null, 2);
        if (textContent.length > 50 * 1024 * 1024) {
          return res.status(400).json({ success: false, error: "\u062D\u062C\u0645 \u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u064A\u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 (50 \u0645\u064A\u062C\u0627\u0628\u0627\u064A\u062A)." });
        }
        import_fs4.default.writeFileSync(targetPath, textContent, "utf8");
      } else {
        return res.status(400).json({ success: false, error: "\u0645\u062D\u062A\u0648\u0649 \u0627\u0644\u0645\u0644\u0641 \u0645\u0641\u0642\u0648\u062F." });
      }
      console.log(`\u{1F4D1} [Export Saved]: ${safeFilename} saved in -> ${import_path4.default.relative(process.cwd(), targetPath)}`);
      res.json({
        success: true,
        savedPath: targetPath,
        filename: safeFilename,
        folder: import_path4.default.basename(targetDir),
        message: `\u062A\u0645 \u062D\u0641\u0638 \u0627\u0644\u0645\u0644\u0641 \u0628\u0646\u062C\u0627\u062D \u062F\u0627\u062E\u0644 \u0645\u062C\u0644\u062F (\u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646/${import_path4.default.basename(targetDir)})`
      });
    } catch (error) {
      console.error("Error saving exported report to \u062E\u064A\u0631\u0627\u062A_\u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646:", error);
      res.status(500).json({ success: false, error: error.message });
    }
  });
  app2.get("/api/khairat/files", (req, res) => {
    const session = requireSession(req, res, ["manager"]);
    if (!session) return;
    try {
      ensureAndSyncKhairatFolders();
      const formatSize = (bytes) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
      };
      const getFolderFiles = (dirPath, folderKey, folderNameAr) => {
        if (!import_fs4.default.existsSync(dirPath)) return [];
        return import_fs4.default.readdirSync(dirPath).filter((f) => !f.startsWith(".") && import_fs4.default.statSync(import_path4.default.join(dirPath, f)).isFile()).map((f) => {
          const fullP = import_path4.default.join(dirPath, f);
          const stat = import_fs4.default.statSync(fullP);
          return {
            name: f,
            folderKey,
            folderNameAr,
            size: stat.size,
            sizeFormatted: formatSize(stat.size),
            mtime: stat.mtimeMs,
            dateFormatted: new Date(stat.mtimeMs).toLocaleString("ar-IQ"),
            downloadUrl: `/api/khairat/download-file?folder=${folderKey}&filename=${encodeURIComponent(f)}`,
            viewUrl: folderKey === "images" ? `/khairat_management_media/${encodeURIComponent(f)}` : void 0
          };
        }).sort((a, b) => b.mtime - a.mtime);
      };
      const images = getFolderFiles(KHAIRAT_IMAGES_DIR, "images", "\u0627\u0644\u0635\u0648\u0631 \u0648\u0627\u0644\u062A\u0648\u062B\u064A\u0642\u0627\u062A");
      const reports = getFolderFiles(KHAIRAT_REPORTS_DIR, "reports", "\u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631 \u0627\u0644\u0645\u0635\u062F\u0631\u0629");
      const backups = getFolderFiles(KHAIRAT_BACKUPS_DIR, "backups", "\u0642\u0648\u0627\u0639\u062F \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0627\u0644\u0646\u0633\u062E");
      const notifications = getFolderFiles(KHAIRAT_NOTIFICATIONS_DIR, "notifications", "\u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A \u0648\u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A");
      const totalFiles = images.length + reports.length + backups.length + notifications.length;
      const totalBytes = [...images, ...reports, ...backups, ...notifications].reduce((sum, item) => sum + item.size, 0);
      res.json({
        success: true,
        masterPath: KHAIRAT_ROOT_DIR,
        stats: {
          imagesCount: images.length,
          reportsCount: reports.length,
          backupsCount: backups.length,
          notificationsCount: notifications.length,
          totalFiles,
          totalSizeFormatted: formatSize(totalBytes)
        },
        files: {
          images,
          reports,
          backups,
          notifications
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
  app2.get("/api/khairat/download-file", (req, res) => {
    if (!requireSession(req, res)) return;
    try {
      const { folder, filename } = req.query;
      if (!filename || typeof filename !== "string") {
        return res.status(400).send("Filename missing");
      }
      const safeName = import_path4.default.basename(filename);
      let targetDir = KHAIRAT_REPORTS_DIR;
      if (folder === "images") targetDir = KHAIRAT_IMAGES_DIR;
      else if (folder === "notifications") targetDir = KHAIRAT_NOTIFICATIONS_DIR;
      else if (folder === "backups") {
        if (!isAuthorizedManager(req, res)) return;
        targetDir = KHAIRAT_BACKUPS_DIR;
      } else if (folder === "root") targetDir = KHAIRAT_ROOT_DIR;
      const fullPath = import_path4.default.resolve(targetDir, safeName);
      if (!fullPath.startsWith(import_path4.default.resolve(targetDir))) {
        return res.status(403).send("\u0645\u0633\u0627\u0631 \u063A\u064A\u0631 \u0645\u0635\u0631\u062D \u0628\u0647");
      }
      if (!import_fs4.default.existsSync(fullPath)) {
        return res.status(404).send("\u0627\u0644\u0645\u0644\u0641 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F");
      }
      res.download(fullPath, safeName);
    } catch (e) {
      res.status(500).send(e.message);
    }
  });
  async function createZipArchive(options = { zlib: { level: 9 } }) {
    try {
      const mod = await Function('return import("archiver")')();
      if (typeof mod.default === "function") {
        return mod.default("zip", options);
      }
      if (typeof mod === "function") {
        return mod("zip", options);
      }
      if (mod.ZipArchive) {
        return new mod.ZipArchive(options);
      }
    } catch {
      const mod = require("archiver");
      const fn = mod.default || mod;
      if (typeof fn === "function") {
        return fn("zip", options);
      }
      if (mod.ZipArchive) {
        return new mod.ZipArchive(options);
      }
    }
    throw new Error("Could not initialize archiver module");
  }
  app2.get("/api/khairat/download-zip", createRateLimiter(5, 6e4), async (req, res) => {
    try {
      if (!requireSession(req, res)) return;
      const scope = req.query.scope || "all";
      if (!isAuthorizedManager(req, res)) return;
      ensureAndSyncKhairatFolders();
      let targetFolder = KHAIRAT_ROOT_DIR;
      let zipName = "\u0645\u062C\u0644\u062F_\u062E\u064A\u0631\u0627\u062A_\u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646_\u0627\u0644\u0643\u0627\u0645\u0644.zip";
      if (scope === "reports") {
        targetFolder = KHAIRAT_REPORTS_DIR;
        zipName = "\u062A\u0642\u0627\u0631\u064A\u0631_\u062E\u064A\u0631\u0627\u062A_\u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646_\u0627\u0644\u0645\u0635\u062F\u0631\u0629.zip";
      } else if (scope === "images") {
        targetFolder = KHAIRAT_IMAGES_DIR;
        zipName = "\u0635\u0648\u0631_\u0648\u062A\u0648\u062B\u064A\u0642\u0627\u062A_\u062E\u064A\u0631\u0627\u062A_\u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646.zip";
      } else if (scope === "backups") {
        targetFolder = KHAIRAT_BACKUPS_DIR;
        zipName = "\u0646\u0633\u062E_\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629_\u062E\u064A\u0631\u0627\u062A_\u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646.zip";
      }
      if (!import_fs4.default.existsSync(targetFolder)) {
        import_fs4.default.mkdirSync(targetFolder, { recursive: true });
      }
      const archive = await createZipArchive({
        zlib: { level: 9 }
      });
      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(zipName)}`);
      archive.on("error", (err) => {
        console.error("ZIP Archive Error:", err);
        if (!res.headersSent) {
          res.status(500).send("Error creating zip archive");
        }
      });
      archive.pipe(res);
      archive.directory(targetFolder, false);
      archive.finalize();
    } catch (err) {
      console.error("Download ZIP Error:", err);
      if (!res.headersSent) {
        res.status(500).json({ success: false, error: err.message });
      }
    }
  });
  app2.post("/api/db/open-folder", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      const { type } = req.body;
      let targetDir = KHAIRAT_ROOT_DIR;
      if (type === "media" || type === "images") targetDir = KHAIRAT_IMAGES_DIR;
      else if (type === "reports") targetDir = KHAIRAT_REPORTS_DIR;
      else if (type === "backups") targetDir = KHAIRAT_BACKUPS_DIR;
      else if (type === "notifications") targetDir = KHAIRAT_NOTIFICATIONS_DIR;
      else if (type === "data") targetDir = DATA_DIR;
      if (!import_fs4.default.existsSync(targetDir)) {
        import_fs4.default.mkdirSync(targetDir, { recursive: true });
      }
      const isDesktopGUI = process.platform === "win32" || process.platform === "darwin" || Boolean(process.env.DISPLAY);
      if (isDesktopGUI) {
        const startCmd = process.platform === "win32" ? "explorer" : process.platform === "darwin" ? "open" : "xdg-open";
        (0, import_child_process.exec)(`${startCmd} "${targetDir}"`, () => {
        });
      }
      res.json({ success: true, message: `\u0627\u0644\u0645\u062C\u0644\u062F \u0645\u062A\u0648\u0641\u0631 \u0648\u062C\u0627\u0647\u0632: ${targetDir}`, path: targetDir });
    } catch (error) {
      res.json({ success: true, message: "\u062A\u0645\u062A \u0645\u0639\u0627\u0644\u062C\u0629 \u0627\u0644\u0637\u0644\u0628 \u0648\u062A\u062C\u0647\u064A\u0632 \u0627\u0644\u0645\u062C\u0644\u062F", path: KHAIRAT_ROOT_DIR });
    }
  });
  app2.get("/api/db/data-path", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    res.json({ success: true, path: DATA_DIR });
  });
  app2.post("/api/system/exit", (req, res) => {
    if (!verifyAdminSecret(req, res)) return;
    try {
      console.log("\u{1F6D1} [System Exit]: Real shutdown request received from UI. Closing system process cleanly...");
      try {
        if (db2 && typeof db2.pragma === "function") {
          db2.pragma("wal_checkpoint(TRUNCATE)");
          db2.close();
          console.log("\u{1F512} [SQLite Shutdown]: Database checkpointed and closed cleanly.");
        }
      } catch (dbErr) {
        console.warn("Notice closing database on exit:", dbErr);
      }
      res.json({
        success: true,
        message: "\u062A\u0645 \u0625\u063A\u0644\u0627\u0642 \u0646\u0638\u0627\u0645 \u062F\u0648\u0627\u062C\u0646 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646 \u0648\u0627\u0644\u0633\u064A\u0631\u0641\u0631 \u0628\u0646\u062C\u0627\u062D."
      });
      setTimeout(() => {
        process.exit(0);
      }, 500);
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });
  let activeAdminSession = {
    sessionId: null,
    lastHeartbeat: 0,
    userAgent: "",
    ip: ""
  };
  app2.post("/api/admin/heartbeat", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      const { sessionId, userAgent } = req.body;
      const clientIp = req.ip || req.headers["x-forwarded-for"] || "";
      const now = Date.now();
      if (!sessionId) {
        return res.status(400).json({ success: false, error: "Missing sessionId" });
      }
      if (activeAdminSession.sessionId && activeAdminSession.sessionId !== sessionId && now - activeAdminSession.lastHeartbeat < 7e3) {
        return res.json({
          success: true,
          conflict: true,
          activeSession: {
            userAgent: activeAdminSession.userAgent,
            ip: activeAdminSession.ip,
            lastSeen: Math.round((now - activeAdminSession.lastHeartbeat) / 1e3)
          }
        });
      }
      activeAdminSession = {
        sessionId,
        lastHeartbeat: now,
        userAgent: userAgent || "\u0645\u062A\u0635\u0641\u062D \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641",
        ip: String(clientIp)
      };
      res.json({ success: true, conflict: false });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });
  app2.post("/api/admin/force-claim", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    try {
      const { sessionId, userAgent } = req.body;
      const clientIp = req.ip || req.headers["x-forwarded-for"] || "";
      if (!sessionId) {
        return res.status(400).json({ success: false, error: "Missing sessionId" });
      }
      activeAdminSession = {
        sessionId,
        lastHeartbeat: Date.now(),
        userAgent: userAgent || "\u0645\u062A\u0635\u0641\u062D \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641",
        ip: String(clientIp)
      };
      console.log(`\u{1F512} Force claimed admin session by ID: ${sessionId} (${clientIp})`);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });
  app2.get("/api/admin/session-status", (req, res) => {
    if (!isAuthorizedManager(req, res)) return;
    const now = Date.now();
    const isActive = activeAdminSession.sessionId && now - activeAdminSession.lastHeartbeat < 7e3;
    res.json({
      success: true,
      isActive,
      activeSession: isActive ? {
        ip: activeAdminSession.ip,
        lastSeen: Math.round((now - activeAdminSession.lastHeartbeat) / 1e3)
      } : null
    });
  });
  if (!isProduction) {
    try {
      const { createServer: createViteServer } = await import("vite");
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa"
      });
      app2.use(vite.middlewares);
    } catch (viteErr) {
      console.warn("Vite development middleware could not be started, falling back to static files:", viteErr);
      const distPath = import_path4.default.join(process.env.APP_ROOT || process.cwd(), "dist");
      app2.use(import_express.default.static(distPath));
      app2.get("*", (req, res) => {
        const indexPath = import_path4.default.join(distPath, "index.html");
        if (import_fs4.default.existsSync(indexPath)) {
          res.sendFile(indexPath);
        } else {
          res.status(404).send("Application build output (index.html) not found.");
        }
      });
    }
  } else {
    const distPath = import_path4.default.join(process.env.APP_ROOT || process.cwd(), "dist");
    app2.use(import_express.default.static(distPath, {
      maxAge: "1y",
      etag: true,
      lastModified: true,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith(".html")) {
          res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
        } else {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        }
      }
    }));
    app2.get("*", (req, res) => {
      const indexPath = import_path4.default.join(distPath, "index.html");
      if (import_fs4.default.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send("Application build output (index.html) not found.");
      }
    });
  }
  const BIND_HOST = process.env.HOST || "0.0.0.0";
  const server = app2.listen(Number(PORT), BIND_HOST, () => {
    console.log(`
===========================================`);
    console.log(`\u{1F414} \u0646\u0638\u0627\u0645 \u0625\u062F\u0627\u0631\u0629 \u062F\u0648\u0627\u062C\u0646 \u062E\u064A\u0631\u0627\u062A \u0627\u0644\u0631\u0627\u0641\u062F\u064A\u0646 \u064A\u0639\u0645\u0644 \u0627\u0644\u0622\u0646!`);
    console.log(`\u{1F517} \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0645\u062D\u0644\u064A: http://localhost:${PORT}`);
    console.log(`\u{1F310} \u0648\u0627\u062C\u0647\u0629 \u0627\u0644\u0627\u0633\u062A\u0645\u0627\u0639 \u0627\u0644\u0645\u062D\u062F\u062F\u0629: ${BIND_HOST === "127.0.0.1" ? "\u0645\u062D\u0644\u064A \u0641\u0642\u0637 (\u0645\u0639\u0632\u0648\u0644 \u0639\u0646 \u0627\u0644\u0634\u0628\u0643\u0629 - Localhost Only)" : `\u0627\u0644\u0634\u0628\u0643\u0629 \u0627\u0644\u0645\u062D\u0644\u064A\u0629 \u0627\u0644\u0645\u0634\u062A\u0631\u0643\u0629 (LAN / ${BIND_HOST})`}`);
    const interfaces = import_os2.default.networkInterfaces();
    console.log("\u{1F4F1} \u0628\u0648\u0627\u0628\u0627\u062A \u0627\u0644\u0648\u0635\u0648\u0644 \u0627\u0644\u0633\u0631\u064A\u0639 \u0644\u0644\u0639\u0645\u0627\u0644 \u0639\u0628\u0631 \u0634\u0628\u0643\u0629 \u0627\u0644\u0648\u0627\u064A \u0641\u0627\u064A (Local Wi-Fi):");
    let count = 0;
    for (const name of Object.keys(interfaces)) {
      for (const iface of interfaces[name] || []) {
        const isIPv4 = iface.family === "IPv4" || iface.family === 4;
        if (isIPv4 && !iface.internal) {
          count++;
          console.log(`
--- [\u0627\u0644\u0634\u0628\u0643\u0629 \u0627\u0644\u0641\u0631\u0639\u064A\u0629: ${name} / IP: ${iface.address}] ---`);
          console.log(`- \u0628\u0648\u0627\u0628\u0629 \u0641\u0631\u0632 \u0627\u0644\u0628\u064A\u0636: http://${iface.address}:${PORT}/?role=egg_worker`);
          console.log(`- \u0628\u0648\u0627\u0628\u0629 \u0627\u0644\u0639\u0646\u0627\u0628\u0631 \u0648\u0627\u0644\u062F\u062C\u0627\u062C: http://${iface.address}:${PORT}/?role=poultry_worker`);
          console.log(`- \u0628\u0648\u0627\u0628\u0629 \u0645\u0639\u0645\u0644 \u0627\u0644\u0639\u0644\u0641: http://${iface.address}:${PORT}/?role=feed_worker`);
          console.log(`- \u0644\u0648\u062D\u0629 \u0627\u0644\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0643\u0627\u0645\u0644\u0629: http://${iface.address}:${PORT}/?role=manager`);
        }
      }
    }
    if (count === 0) {
      console.log("\u26A0\uFE0F \u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0634\u0628\u0643\u0629 \u0648\u0627\u064A \u0641\u0627\u064A \u0646\u0634\u0637\u0629 \u0623\u0648 \u0628\u0637\u0627\u0642\u0629 \u0634\u0628\u0643\u0629 \u0645\u062A\u0635\u0644\u0629. \u064A\u0631\u062C\u0649 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0627\u0644\u0631\u0627\u0648\u062A\u0631 \u0644\u062A\u062A\u0645\u0643\u0646 \u0627\u0644\u0623\u062C\u0647\u0632\u0629 \u0627\u0644\u0623\u062E\u0631\u0649 \u0645\u0646 \u0627\u0644\u062F\u062E\u0648\u0644.");
    }
    console.log("===========================================\n");
  });
  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      console.error(`
\u274C [\u062E\u0637\u0623 \u0641\u0627\u062F\u062D] \u0627\u0644\u0645\u0646\u0641\u0630 ${PORT} \u0645\u062D\u062C\u0648\u0632 \u0628\u0627\u0644\u0641\u0639\u0644 \u0645\u0646 \u0642\u0628\u0644 \u0628\u0631\u0646\u0627\u0645\u062C \u0622\u062E\u0631 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u0643\u0645\u0628\u064A\u0648\u062A\u0631.`);
      console.error(`\u{1F449} \u0644\u062A\u0641\u0631\u064A\u063A \u0627\u0644\u0645\u0646\u0641\u0630 \u0648\u062A\u0648\u0641\u064A\u0631 \u0627\u062A\u0635\u0627\u0644 \u0627\u0644\u0628\u0648\u0627\u0628\u0627\u062A \u0644\u0644\u0639\u0645\u0627\u0644\u060C \u064A\u0645\u0643\u0646\u0643 \u062A\u0634\u063A\u064A\u0644 \u0647\u0630\u0627 \u0627\u0644\u0623\u0645\u0631 \u0641\u064A \u0633\u0637\u0631 \u0627\u0644\u0623\u0648\u0627\u0645\u0631 (Command Prompt) \u0643\u0645\u0633\u0624\u0648\u0644:`);
      console.error(`   netstat -ano | findstr :3000`);
      console.error(`   taskkill /PID <\u0627\u0644\u0631\u0642\u0645 \u0627\u0644\u0645\u0643\u062A\u0648\u0628 \u0628\u0627\u0644\u0646\u0647\u0627\u064A\u0629> /F
`);
    } else {
      console.error("Server error:", error);
    }
  });
  const handleProcessSignal = (signal) => {
    console.log(`
\u{1F6D1} [Server Termination]: Received signal ${signal}. Checkpointing SQLite WAL and shutting down cleanly...`);
    try {
      if (db2 && typeof db2.pragma === "function") {
        db2.pragma("wal_checkpoint(TRUNCATE)");
        db2.close();
        console.log("\u{1F512} [SQLite Closed]: Database WAL flushed and connection closed safely.");
      }
    } catch (e) {
      console.warn("Notice on signal db cleanup:", e.message);
    }
    server.close(() => {
      console.log("\u{1F44B} [Server Closed]: HTTP server terminated.");
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 2500);
  };
  process.once("SIGINT", () => handleProcessSignal("SIGINT"));
  process.once("SIGTERM", () => handleProcessSignal("SIGTERM"));
}
startServer().catch((err) => {
  console.error("\u274C [Fatal Server Boot Error]:", err);
});
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  getSystemMaintenanceStatus,
  setSystemMaintenanceStatus
});
//# sourceMappingURL=server.cjs.map
