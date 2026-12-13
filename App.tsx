import React, { useState, useEffect, useCallback } from "react";
import { getProjectThresholds } from "./lib/thresholds";
import { User } from "firebase/auth";
import { safeStorage } from "./lib/storage";
import {
  initAuth,
  googleSignIn,
  googleSignOut,
  setCustomAccessToken,
  createPoultrySpreadsheet,
  formatSheetsRTLAndGrid,
  populateSpreadsheetData,
} from "./lib/googleApi";
import {
  createDefaultEggSortingData,
  createDefaultDailyJointData,
  createDefaultFeedInventoryData,
  normalizeEggSortingData,
  normalizeDailyJointData,
  normalizeFeedInventoryData,
  mergeDailyJointData,
  hasBirdMovementData,
  hasEggProductionData,
} from "./lib/defaultData";
import { createAutoCalculatedJointData, resetFlockBaselines } from "./lib/flockManagement";
import { EggSortingData, DailyJointData, FeedInventoryData } from "./types";
import { AppLogo } from "./components/AppLogo";
import { electronBridge } from "./lib/electronBridge";
import { playSyncNotificationSound, playLoudWorkerAlertSound, playSirenSound, startEmergencySirenLoop, stopEmergencySirenLoop, setupGlobalAudioUnlock } from "./lib/audio";
import {
  getEggSortingFromDb,
  getJointReportFromDb,
  getFeedInventoryFromDb,
  listenToEggSorting,
  listenToJointReport,
  listenToFeedInventory,
  listenToSystemPasswords,
  listenToAllPoultryReports,
  SystemPasswords,
  DEFAULT_PASSWORDS,
  sanitizePasswords,
  saveEggSortingToDb,
  saveJointReportToDb,
  saveFeedInventoryToDb,
  deleteEggSortingFromDb,
  deleteJointReportFromDb,
  deleteFeedInventoryFromDb,
  deleteReportById,
  saveSystemPasswords,
  parseMonthNameToKey,
  getLocalDateString,
  fetchNetworkDateString,
  addDaysToLocalDateString,
  formatArabicDateDisplay,
  saveActiveDateToDb,
  listenToActiveDate,
  deleteAllPoultryReportsFromDb,
  listenToSosEmergencyFromDb,
  clearSosEmergencyInDb,
  listenToNotificationsFromDb,
  fetchNotificationsFromServer,
  markNotificationAsReadInDb,
  markAllNotificationsAsReadInDb,
  clearAllNotificationsInDb,
  AppNotification,
  getLocalKv,
  getAuthHeaders,
  saveLocalKv,
  invalidateKvCache,
  clearDatabaseReadCaches,
} from "./lib/db";
import {
  isSupabaseConfigured,
  getEggSortingFromSupabase,
  getJointReportFromSupabase,
  getFeedInventoryFromSupabase,
  getPasswordsFromSupabase,
} from "./lib/supabase";

import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "./lib/firebase";
import { Header } from "./components/Header";
import { SidebarNavigation } from "./components/SidebarNavigation";
import { CustomTitlebar } from "./components/CustomTitlebar";
import { StackedNotificationPopup } from "./components/StackedNotificationPopup";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { useUIStore } from "./store/useUIStore";

import Dashboard from "./components/Dashboard";
import SheetsSyncHub from "./components/SheetsSyncHub";
import EggSortingForm from "./components/EggSortingForm";
import DailyReportForm from "./components/DailyReportForm";
import FeedInventoryForm from "./components/FeedInventoryForm";
import WorkerPortals from "./components/WorkerPortals";
import ReportsExport from "./components/ReportsExport";
import FieldGallery from "./components/FieldGallery";
import BiosecurityAlarms from "./components/BiosecurityAlarms";
import GoogleAuthModal from "./components/GoogleAuthModal";
import DesktopDownloadModal from "./components/DesktopDownloadModal";
import DesktopShortcutsModal from "./components/DesktopShortcutsModal";
import NotificationCenter from "./components/NotificationCenter";
import TreatmentsInventory from "./components/TreatmentsInventory";

import { Layers, FileSpreadsheet, Sparkles, CheckCircle2, UserCheck, Lock, Smartphone, ArrowLeft, LogOut, ShieldAlert, AlertTriangle, Eye, EyeOff, Mail, LogIn, KeyRound, ShieldCheck, LayoutGrid, Wifi, Calendar, Volume2, Siren, BellOff, QrCode } from "lucide-react";
import { detectAndSyncLocalIp } from "./lib/networkUtils";

export const getArabicMonthName = (monthStr: string): string => {
  if (!monthStr) return "تموز (يوليو) 2026";
  const parts = monthStr.split("-");
  const monthNum = parts.length > 1 ? parseInt(parts[1]) : parseInt(parts[0]);
  const year = parts.length > 1 ? parts[0] : "2026";
  const months = [
    "كانون الثاني (يناير)",
    "شباط (فبراير)",
    "آذار (مارس)",
    "نيسان (أبريل)",
    "أيار (مايو)",
    "حزيران (يونيو)",
    "تموز (يوليو)",
    "آب (أغسطس)",
    "أيلول (سبتمبر)",
    "تشرين الأول (أكتوبر)",
    "تشرين الثاني (نوفمبر)",
    "كانون الأول (ديسمبر)",
  ];
  return `${months[monthNum - 1] || months[6]} ${year}`;
};

export const countEggsInSorting = (d: EggSortingData | null | undefined): number => {
  if (!d) return 0;
  const h1 = Array.isArray(d.hall1) ? d.hall1 : [];
  const h2 = Array.isArray(d.hall2) ? d.hall2 : [];
  return [...h1, ...h2].reduce(
    (s, r) =>
      s +
      (Number(r?.red) || 0) +
      (Number(r?.pale) || 0) +
      (Number(r?.rough) || 0) +
      (Number(r?.broken) || 0) +
      (Number(r?.dirty) || 0) +
      (Number(r?.damaged) || 0),
    0
  );
};

export default function App() {
  const isDarkMode = useUIStore((state) => state.isDarkMode);
  const brightness = useUIStore((state) => state.brightness);
  const syncAudioEnabled = useUIStore((state) => state.syncAudioEnabled);
  const setSyncAudioEnabled = useUIStore((state) => state.setSyncAudioEnabled);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      if (isDarkMode) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }, [isDarkMode]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.style.filter = brightness === 100 ? '' : `brightness(${brightness}%)`;
    }
  }, [brightness]);

  const todayStr = getLocalDateString();

  const [currentDate, setCurrentDate] = useState<string>(() => {
    return safeStorage.getItem("kf_current_date") || todayStr;
  });

  // Auto-sync real network/system date on app mount
  useEffect(() => {
    let isMounted = true;
    fetchNetworkDateString().then((realDate) => {
      if (isMounted && realDate) {
        setCurrentDate((prev) => {
          // Update if default today string changed or if sync returned real internet/system date
          return realDate;
        });
      }
    }).catch(console.error);

    return () => { isMounted = false; };
  }, []);

  const currentMonthKey = currentDate.substring(0, 7); // e.g. "2026-07"

  const currentDateRef = React.useRef(currentDate);
  useEffect(() => {
    currentDateRef.current = currentDate;
  }, [currentDate]);

  const currentMonthKeyRef = React.useRef(currentMonthKey);
  useEffect(() => {
    currentMonthKeyRef.current = currentMonthKey;
  }, [currentMonthKey]);

  // Unified app role selector state (gateway, manager, egg_worker, poultry_worker, feed_worker)
  // SECURITY REQUIREMENT: Protect the system from opening without email and password.
  // When opening via QR code or URL, the system ALWAYS shows the main login gateway screen.
  const [appRole, setAppRole] = useState<string>("gateway");

  // QR code / URL Target detection
  const [qrTargetInfo] = useState<{
    role: string;
    label: string;
    icon: string;
    defaultEmail: string;
    hall?: string;
  } | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const target = params.get("target") || params.get("role");
      const hall = params.get("hall");
      if (target) {
        if (target === "egg_worker") {
          return { role: "egg_worker", label: "بوابة فرز وتصنيف البيض", icon: "🥚", defaultEmail: "egg@khairat.iq" };
        } else if (target === "poultry_worker") {
          return { role: "poultry_worker", label: hall === "2" ? "بوابة حركة القاعة 2 (الدواجن)" : "بوابة حركة القاعة 1 (الدواجن)", icon: "🐔", defaultEmail: "poultry@khairat.iq", hall: hall || "1" };
        } else if (target === "feed_worker") {
          return { role: "feed_worker", label: "بوابة معمل وصوامع الأعلاف", icon: "🌾", defaultEmail: "feed@khairat.iq" };
        } else if (target === "manager") {
          return { role: "manager", label: "لوحة الإدارة العامة والمشرف", icon: "👑", defaultEmail: "admin@khairat.iq" };
        }
      }
    } catch {}
    return null;
  });

  const appRoleRef = React.useRef(appRole);
  useEffect(() => {
    appRoleRef.current = appRole;
  }, [appRole]);

  // Unified Email & Password Login states
  const [loginEmail, setLoginEmail] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const target = params.get("target") || params.get("role");
      if (target === "egg_worker") return "egg@khairat.iq";
      if (target === "poultry_worker") return "poultry@khairat.iq";
      if (target === "feed_worker") return "feed@khairat.iq";
      if (target === "manager") return "admin@khairat.iq";
      return localStorage.getItem("kf_remembered_email") || "";
    } catch {
      return "";
    }
  });
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // PIN validation states (maintained for legacy compatibility)
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [selectedRoleForPin, setSelectedRoleForPin] = useState<string | null>(null);

  // Local Network IPs state
  const [localIps, setLocalIps] = useState<string[]>([]);

  // System dynamic passwords state
  const [systemPasswords, setSystemPasswords] = useState<SystemPasswords>(() => {
    try {
      const saved = localStorage.getItem("kf_system_passwords");
      if (saved) {
        return sanitizePasswords(JSON.parse(saved));
      }
    } catch (e) {}
    return DEFAULT_PASSWORDS;
  });
  const [allReports, setAllReports] = useState<any[]>([]);

  // Auth State
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // --- ADMIN CONCURRENCY AND DEVICE FINGERPRINT LOCK SYSTEM STATES ---
  const [tabSessionId] = useState(() => Math.random().toString(36).substring(2, 15));
  const [deviceFingerprint, setDeviceFingerprint] = useState(() => {
    let fp = null;
    try { fp = localStorage.getItem("kf_device_fingerprint"); } catch {}
    if (!fp) {
      const rand = Math.floor(Math.random() * 1000000000);
      const screenFp = `${window.screen.width}x${window.screen.height}_${navigator.hardwareConcurrency || 4}`;
      fp = `FP_${screenFp}_${rand}`;
      try { localStorage.setItem("kf_device_fingerprint", fp); } catch {}
    }
    return fp;
  });
  const [registeredFp, setRegisteredFp] = useState<string>("");
  const [isDeviceAuthorized, setIsDeviceAuthorized] = useState<boolean>(true);
  const [concurrencyConflict, setConcurrencyConflict] = useState<boolean>(false);
  const [conflictSession, setConflictSession] = useState<any>(null);
  const [deviceRegError, setDeviceRegError] = useState<string>("");
  const [regPasscode, setRegPasscode] = useState<string>("");

  // Check and register device fingerprint + Concurrency Heartbeat
  useEffect(() => {
    if (appRole !== "manager") {
      setConcurrencyConflict(false);
      return;
    }

    const checkDeviceAuthorization = async () => {
      try {
        const module = await import("./lib/electronBridge");
        const electronBridge = module.electronBridge;
        if (electronBridge.getRegisteredFingerprint) {
          const registered = await electronBridge.getRegisteredFingerprint();
          setRegisteredFp(registered || "");

          if (!registered) {
            setIsDeviceAuthorized(true); // Allow onboarding registration
          } else {
            setIsDeviceAuthorized(registered === deviceFingerprint);
          }
        }
      } catch (e) {
        console.error("Failed to check device fingerprint:", e);
      }
    };

    checkDeviceAuthorization();

    // Heartbeat for concurrency lock
    let heartbeatInterval: any;

    const runHeartbeat = async () => {
      try {
        const { electronBridge } = await import("./lib/electronBridge");
        if (electronBridge.sendAdminHeartbeat) {
          const res = await electronBridge.sendAdminHeartbeat(tabSessionId, navigator.userAgent);
          if (res && res.success) {
            if (res.conflict) {
              setConcurrencyConflict(true);
              setConflictSession(res.activeSession);
            } else {
              setConcurrencyConflict(false);
              setConflictSession(null);
            }
          }
        }
      } catch (e) {
        console.error("Heartbeat error:", e);
      }
    };

    runHeartbeat();
    heartbeatInterval = setInterval(runHeartbeat, 3000);

    return () => {
      if (heartbeatInterval) clearInterval(heartbeatInterval);
    };
  }, [appRole, deviceFingerprint, tabSessionId]);

  // Business States
  const [eggSorting, setEggSorting] = useState<EggSortingData>(() => {
    const startSelectedDate = safeStorage.getItem("kf_current_date") || todayStr;
    const cached = safeStorage.getItem(`kf_egg_sorting_${startSelectedDate}`) || safeStorage.getItem(`kf_kv_egg_sorting_${startSelectedDate}`);
    try {
      return cached ? normalizeEggSortingData(JSON.parse(cached), startSelectedDate) : createDefaultEggSortingData(startSelectedDate);
    } catch (e) {
      console.error("Failed to parse cached egg sorting data, resetting to default:", e);
      return createDefaultEggSortingData(startSelectedDate);
    }
  });

  const [joint1, setJoint1] = useState<DailyJointData>(() => {
    const startSelectedDate = safeStorage.getItem("kf_current_date") || todayStr;
    const candidates = [
      `kf_joint_1_${startSelectedDate}`,
      `kf_joint_${startSelectedDate}_1`,
      `kf_kv_joint_1_${startSelectedDate}`,
      `kf_kv_joint_${startSelectedDate}_1`,
      "kf_joint_1",
      "kf_kv_joint_1"
    ];
    let cached: string | null = null;
    for (const k of candidates) {
      const v = safeStorage.getItem(k);
      if (v) {
        try {
          const p = JSON.parse(v);
          if (p && (p.date === startSelectedDate || !p.date || k.includes(startSelectedDate))) {
            cached = v;
            break;
          }
        } catch {}
      }
    }
    try {
      return cached ? normalizeDailyJointData(JSON.parse(cached), startSelectedDate, "1") : createAutoCalculatedJointData(startSelectedDate, "1");
    } catch (e) {
      console.error("Failed to parse cached joint1 data, resetting to default:", e);
      return createAutoCalculatedJointData(startSelectedDate, "1");
    }
  });

  const [joint2, setJoint2] = useState<DailyJointData>(() => {
    const startSelectedDate = safeStorage.getItem("kf_current_date") || todayStr;
    const candidates = [
      `kf_joint_2_${startSelectedDate}`,
      `kf_joint_${startSelectedDate}_2`,
      `kf_kv_joint_2_${startSelectedDate}`,
      `kf_kv_joint_${startSelectedDate}_2`,
      "kf_joint_2",
      "kf_kv_joint_2"
    ];
    let cached: string | null = null;
    for (const k of candidates) {
      const v = safeStorage.getItem(k);
      if (v) {
        try {
          const p = JSON.parse(v);
          if (p && (p.date === startSelectedDate || !p.date || k.includes(startSelectedDate))) {
            cached = v;
            break;
          }
        } catch {}
      }
    }
    try {
      return cached ? normalizeDailyJointData(JSON.parse(cached), startSelectedDate, "2") : createAutoCalculatedJointData(startSelectedDate, "2");
    } catch (e) {
      console.error("Failed to parse cached joint2 data, resetting to default:", e);
      return createAutoCalculatedJointData(startSelectedDate, "2");
    }
  });

  const [feedInv, setFeedInv] = useState<FeedInventoryData>(() => {
    const startSelectedDate = safeStorage.getItem("kf_current_date") || todayStr;
    const startMonth = startSelectedDate.substring(0, 7);
    const cached = safeStorage.getItem(`kf_feed_inv_${startMonth}`) || safeStorage.getItem("kf_feed_inv");
    try {
      return cached ? normalizeFeedInventoryData(JSON.parse(cached), getArabicMonthName(startMonth)) : createDefaultFeedInventoryData(getArabicMonthName(startMonth));
    } catch (e) {
      console.error("Failed to parse cached feed inventory data, resetting to default:", e);
      return createDefaultFeedInventoryData(getArabicMonthName(startMonth));
    }
  });

  // UI States
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const activeTabRef = React.useRef(activeTab);
  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  const [layoutDensity, setLayoutDensity] = useState<"cozy" | "compact">(() => {
    return (safeStorage.getItem("kf_layout_density") as "cozy" | "compact") || "cozy";
  });
  const [isSyncing, setIsSyncing] = useState(false);
  const [sheetUrl, setSheetUrl] = useState<string | null>(() => {
    return safeStorage.getItem("kf_sheet_url") || null;
  });
  const [lastSynced, setLastSynced] = useState<string | null>(() => {
    return safeStorage.getItem("kf_last_synced") || null;
  });

  // Worker Sync Audio Alert state
  const syncAudioEnabledRef = React.useRef(syncAudioEnabled);
  useEffect(() => {
    syncAudioEnabledRef.current = syncAudioEnabled;
  }, [syncAudioEnabled]);
  const [syncAlertToast, setSyncAlertToast] = useState<string | null>(null);
  const isInitialSyncDoneRef = React.useRef(false);
  const lastEggSubmittedAtRef = React.useRef<string | null>(null);
  const lastJoint1SubmittedAtRef = React.useRef<string | null>(null);
  const lastJoint2SubmittedAtRef = React.useRef<string | null>(null);
  const lastFeedSubmittedAtRef = React.useRef<string | null>(null);
  const lastAlertTimeRef = React.useRef<number>(0);

  // Unread Reports +1 Badge State across fields and tabs
  const [unreadCounts, setUnreadCounts] = useState<{
    egg: number;
    joint1: number;
    joint2: number;
    feed: number;
    portals: number;
    notifications?: number;
  }>(() => {
    try {
      const saved = localStorage.getItem("kf_unread_counts");
      return saved ? JSON.parse(saved) : { egg: 0, joint1: 0, joint2: 0, feed: 0, portals: 0, notifications: 0 };
    } catch {
      return { egg: 0, joint1: 0, joint2: 0, feed: 0, portals: 0, notifications: 0 };
    }
  });

  // Emergency SOS State
  const [emergencySos, setEmergencySos] = useState<{
    id: string;
    reason: string;
    note?: string;
    senderName: string;
    senderRole: string;
    timestamp: string;
  } | null>(() => {
    try {
      const saved = localStorage.getItem("kf_active_emergency_sos");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Notifications State & Realtime Sync
  const [appNotifications, setAppNotifications] = useState<AppNotification[]>([]);

  const handleRefreshNotifications = useCallback(async () => {
    invalidateKvCache("notifications");
    const updated = await fetchNotificationsFromServer();
    if (Array.isArray(updated) && updated.length > 0) {
      setAppNotifications(updated);
    }
  }, []);

  useEffect(() => {
    const unsubscribeNotifs = listenToNotificationsFromDb((list) => {
      setAppNotifications(list);
    });
    return () => unsubscribeNotifs();
  }, []);

  // When switching to the notifications tab, fetch latest notifications from server
  useEffect(() => {
    if (activeTab === "notifications") {
      handleRefreshNotifications();
    }
  }, [activeTab, handleRefreshNotifications]);

  // When switching to the egg sorting tab or changing role to manager, re-sync egg sorting data
  const handleRefreshEggSorting = useCallback(async (targetDate?: string) => {
    const dateToLoad = targetDate || currentDateRef.current;
    try {
      // 1. Try localStorage
      const cached = localStorage.getItem(`kf_egg_sorting_${dateToLoad}`) || localStorage.getItem(`kf_kv_egg_sorting_${dateToLoad}`);
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (parsed && (parsed.date === dateToLoad || !parsed.date)) {
            setEggSorting(normalizeEggSortingData(parsed, dateToLoad));
          }
        } catch (e) {}
      }

      // 2. Fetch directly from SQLite / Server KV
      const dbEgg = await getEggSortingFromDb(dateToLoad);
      if (dbEgg) {
        const safe = normalizeEggSortingData(dbEgg, dateToLoad);
        setEggSorting((prev) => {
          if (!prev) return safe;
          if (safe.date && prev.date && safe.date !== dateToLoad && prev.date === dateToLoad) return prev;
          const prevTotal = countEggsInSorting(prev);
          const newTotal = countEggsInSorting(safe);
          if (prevTotal > 0 && newTotal === 0 && prev.date === dateToLoad) {
            return prev;
          }
          if (prevTotal > 0 && (prev.version || 0) > (safe.version || 0)) {
            return prev;
          }
          return safe;
        });
        if (countEggsInSorting(safe) > 0) {
          try {
            localStorage.setItem(`kf_egg_sorting_${dateToLoad}`, JSON.stringify(safe));
            localStorage.setItem("kf_egg_sorting", JSON.stringify(safe));
          } catch (e) {}
        }
      }
    } catch (err) {
      console.warn("Failed refreshing egg sorting:", err);
    }
  }, []);

  // Re-sync joint poultry reports from SQLite & localStorage across all key formats
  const handleRefreshJointReports = useCallback(async (targetDate?: string) => {
    const dateToLoad = targetDate || currentDateRef.current;
    if (!dateToLoad) return;

    // 1. Direct localStorage check with all key variations for zero latency
    const candidateKeys1 = [
      `kf_joint_1_${dateToLoad}`,
      `kf_joint_${dateToLoad}_1`,
      `kf_kv_joint_1_${dateToLoad}`,
      `kf_kv_joint_${dateToLoad}_1`,
      "kf_joint_1",
      "kf_kv_joint_1"
    ];
    let cachedJ1: any = null;
    for (const k of candidateKeys1) {
      try {
        const raw = localStorage.getItem(k);
        if (raw) {
          const p = JSON.parse(raw);
          if (p && (p.date === dateToLoad || !p.date || k.includes(dateToLoad))) {
            cachedJ1 = p;
            break;
          }
        }
      } catch (e) {}
    }
    if (cachedJ1) {
      const safe = normalizeDailyJointData(cachedJ1, dateToLoad, "1");
      if ((safe.birdsStart || 0) === 0) {
        const auto = createAutoCalculatedJointData(dateToLoad, "1");
        safe.birdsStart = auto.birdsStart;
        safe.birdsEnd = Math.max(0, auto.birdsStart - (safe.deaths || 0));
        if (!safe.ageDays) { safe.ageDays = auto.ageDays; safe.ageWeeks = auto.ageWeeks; }
      }
      setJoint1((prev) => (prev && prev.date === dateToLoad ? mergeDailyJointData(prev, safe) : safe));
    } else {
      const auto = createAutoCalculatedJointData(dateToLoad, "1");
      setJoint1(auto);
    }

    const candidateKeys2 = [
      `kf_joint_2_${dateToLoad}`,
      `kf_joint_${dateToLoad}_2`,
      `kf_kv_joint_2_${dateToLoad}`,
      `kf_kv_joint_${dateToLoad}_2`,
      "kf_joint_2",
      "kf_kv_joint_2"
    ];
    let cachedJ2: any = null;
    for (const k of candidateKeys2) {
      try {
        const raw = localStorage.getItem(k);
        if (raw) {
          const p = JSON.parse(raw);
          if (p && (p.date === dateToLoad || !p.date || k.includes(dateToLoad))) {
            cachedJ2 = p;
            break;
          }
        }
      } catch (e) {}
    }
    if (cachedJ2) {
      const safe = normalizeDailyJointData(cachedJ2, dateToLoad, "2");
      if ((safe.birdsStart || 0) === 0) {
        const auto = createAutoCalculatedJointData(dateToLoad, "2");
        safe.birdsStart = auto.birdsStart;
        safe.birdsEnd = Math.max(0, auto.birdsStart - (safe.deaths || 0));
        if (!safe.ageDays) { safe.ageDays = auto.ageDays; safe.ageWeeks = auto.ageWeeks; }
      }
      setJoint2((prev) => (prev && prev.date === dateToLoad ? mergeDailyJointData(prev, safe) : safe));
    } else {
      const auto = createAutoCalculatedJointData(dateToLoad, "2");
      setJoint2(auto);
    }

    // 2. Fetch authoritative from server / SQLite
    try {
      const [dbJ1, dbJ2] = await Promise.all([
        getJointReportFromDb(dateToLoad, "1"),
        getJointReportFromDb(dateToLoad, "2")
      ]);

      if (dbJ1) {
        const safe1 = normalizeDailyJointData(dbJ1, dateToLoad, "1");
        if ((safe1.birdsStart || 0) === 0) {
          const auto = createAutoCalculatedJointData(dateToLoad, "1");
          safe1.birdsStart = auto.birdsStart;
          safe1.birdsEnd = Math.max(0, auto.birdsStart - (safe1.deaths || 0));
          if (!safe1.ageDays) { safe1.ageDays = auto.ageDays; safe1.ageWeeks = auto.ageWeeks; }
        }
        setJoint1((prev) => {
          const merged = mergeDailyJointData(prev, safe1);
          try {
            localStorage.setItem(`kf_joint_1_${dateToLoad}`, JSON.stringify(merged));
            localStorage.setItem(`kf_joint_${dateToLoad}_1`, JSON.stringify(merged));
            localStorage.setItem("kf_joint_1", JSON.stringify(merged));
            localStorage.setItem(`kf_kv_joint_1_${dateToLoad}`, JSON.stringify(merged));
            localStorage.setItem(`kf_kv_joint_${dateToLoad}_1`, JSON.stringify(merged));
            localStorage.setItem("kf_kv_joint_1", JSON.stringify(merged));
          } catch (e) {}
          return merged;
        });
      }

      if (dbJ2) {
        const safe2 = normalizeDailyJointData(dbJ2, dateToLoad, "2");
        if ((safe2.birdsStart || 0) === 0) {
          const auto = createAutoCalculatedJointData(dateToLoad, "2");
          safe2.birdsStart = auto.birdsStart;
          safe2.birdsEnd = Math.max(0, auto.birdsStart - (safe2.deaths || 0));
          if (!safe2.ageDays) { safe2.ageDays = auto.ageDays; safe2.ageWeeks = auto.ageWeeks; }
        }
        setJoint2((prev) => {
          const merged = mergeDailyJointData(prev, safe2);
          try {
            localStorage.setItem(`kf_joint_2_${dateToLoad}`, JSON.stringify(merged));
            localStorage.setItem(`kf_joint_${dateToLoad}_2`, JSON.stringify(merged));
            localStorage.setItem("kf_joint_2", JSON.stringify(merged));
            localStorage.setItem(`kf_kv_joint_2_${dateToLoad}`, JSON.stringify(merged));
            localStorage.setItem(`kf_kv_joint_${dateToLoad}_2`, JSON.stringify(merged));
            localStorage.setItem("kf_kv_joint_2", JSON.stringify(merged));
          } catch (e) {}
          return merged;
        });
      }
    } catch (err) {
      console.warn("Failed refreshing joint reports:", err);
    }
  }, []);

  const handleDateChange = useCallback((newDate: string) => {
    if (!newDate) return;
    setCurrentDate(newDate);
    saveActiveDateToDb(newDate).catch(console.error);
    try {
      localStorage.setItem("kf_current_date", newDate);
    } catch {}

    // 1. Egg sorting: load specific record for this date or initialize clean zeroed record
    const cachedEgg = localStorage.getItem(`kf_egg_sorting_${newDate}`) ||
                      localStorage.getItem(`kf_kv_egg_sorting_${newDate}`);
    if (cachedEgg) {
      try {
        setEggSorting(normalizeEggSortingData(JSON.parse(cachedEgg), newDate));
      } catch {
        setEggSorting(createDefaultEggSortingData(newDate));
      }
    } else {
      setEggSorting(createDefaultEggSortingData(newDate));
      getEggSortingFromDb(newDate).then((dbEgg) => {
        if (dbEgg) setEggSorting(normalizeEggSortingData(dbEgg, newDate));
      }).catch(() => {});
    }

    // 2. Refresh Joint Reports for the new date
    handleRefreshJointReports(newDate);
  }, [handleRefreshJointReports]);

  useEffect(() => {
    if (activeTab === "egg" || (appRole === "manager" && activeTab === "egg")) {
      handleRefreshEggSorting();
    }
    if (activeTab === "joint" || activeTab === "worker_portals" || appRole === "poultry_worker" || (appRole === "manager" && activeTab === "joint")) {
      handleRefreshJointReports();
    }
  }, [activeTab, appRole, handleRefreshEggSorting, handleRefreshJointReports]);

  // Unconditionally fetch and populate latest reports from SQLite database on startup
  useEffect(() => {
    handleRefreshEggSorting();
    handleRefreshJointReports();
  }, [handleRefreshEggSorting, handleRefreshJointReports]);
  const [globalBiosecurityAlarm, setGlobalBiosecurityAlarm] = useState<{
    message: string;
    isIgnored: boolean;
  } | null>(null);

  // Monitor thresholds continuously globally
  useEffect(() => {
    // Only process if not ignored
    if (globalBiosecurityAlarm?.isIgnored) return;

    const thresholds = getProjectThresholds();
    if (!thresholds.sirenEnabled) {
      setGlobalBiosecurityAlarm(null);
      return;
    }

    const totalFlockBirds = (joint1?.birdsStart || 0) > 0 ? joint1.birdsStart : thresholds.flockTotal;
    const maxAllowedBirdDeaths = Math.round(totalFlockBirds * (thresholds.mortalityPercent / 100));
    const todayActualDeaths = (joint1?.deaths || 0) + (joint2?.deaths || 0);

    const temp1 = joint1?.tempMax || joint1?.temperature || 0;
    const temp2 = joint2?.tempMax || joint2?.temperature || 0;
    const maxActualTemp = Math.max(temp1, temp2);

    const hum1 = joint1?.humidity || 0;
    const hum2 = joint2?.humidity || 0;
    const activeHumidities = [hum1, hum2].filter((h) => h > 0);
    const avgHumid = activeHumidities.length > 0 ? Math.round(activeHumidities.reduce((a, b) => a + b, 0) / activeHumidities.length) : 0;

    const isTempTriggered = maxActualTemp > thresholds.tempMax;
    const isMortalityTriggered = todayActualDeaths > maxAllowedBirdDeaths;
    const isHumidLowTriggered = avgHumid > 0 && avgHumid < thresholds.minHumid;
    const isHumidHighTriggered = avgHumid > 0 && avgHumid > thresholds.maxHumid;

    if (isTempTriggered || isMortalityTriggered || isHumidLowTriggered || isHumidHighTriggered) {
      let reasons = [];
      if (isTempTriggered) reasons.push(`درجة الحرارة (${maxActualTemp} °م) تجاوزت الحد المسموح (${thresholds.tempMax} °م)`);
      if (isMortalityTriggered) reasons.push(`معدل النفوق اليومي (${todayActualDeaths} طير) تجاوز الحد المسموح (${maxAllowedBirdDeaths} طير - ${thresholds.mortalityPercent}%)`);
      if (isHumidLowTriggered) reasons.push(`الرطوبة النسبية (${avgHumid}%) أقل من الحد الأدنى المقبول (${thresholds.minHumid}%)`);
      if (isHumidHighTriggered) reasons.push(`الرطوبة النسبية (${avgHumid}%) أعلى من الحد الأقصى المقبول (${thresholds.maxHumid}%)`);
      
      setGlobalBiosecurityAlarm({
        message: reasons.join(" • "),
        isIgnored: false
      });
    } else {
      setGlobalBiosecurityAlarm(null);
    }
  }, [joint1, joint2, globalBiosecurityAlarm?.isIgnored]);

  // Listen to threshold update events globally
  useEffect(() => {
    const handleThresholdUpdate = () => {
      // Force trigger re-evaluation
      setGlobalBiosecurityAlarm((prev) => (prev ? { ...prev, isIgnored: false } : null));
    };
    window.addEventListener("storage", handleThresholdUpdate);
    window.addEventListener("thresholds-updated", handleThresholdUpdate);
    return () => {
      window.removeEventListener("storage", handleThresholdUpdate);
      window.removeEventListener("thresholds-updated", handleThresholdUpdate);
    };
  }, []);

  // Repeated sound for threshold alarms - STRICTLY RESTRICTED TO MANAGER ROLE
  useEffect(() => {
    let interval: any;
    const isManagerRole = appRole === "manager" || !appRole;
    if (isManagerRole && syncAudioEnabled && globalBiosecurityAlarm && !globalBiosecurityAlarm.isIgnored) {
      playSirenSound(); // Initial play
      interval = setInterval(() => {
        playSirenSound();
      }, 5000); // Repeat every 5 seconds
    }
    return () => clearInterval(interval);
  }, [globalBiosecurityAlarm, syncAudioEnabled, appRole]);

  useEffect(() => {
    setupGlobalAudioUnlock();
    detectAndSyncLocalIp().catch(() => {});
    const timer = setTimeout(() => {
      isInitialSyncDoneRef.current = true;
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  // Global event listeners for Worker Alerts & Emergency SOS
  useEffect(() => {
    if (emergencySos) {
      startEmergencySirenLoop(1.0);
      if (typeof window !== "undefined" && window.navigator && window.navigator.vibrate) {
        window.navigator.vibrate([400, 100, 400, 100, 500]);
      }
    } else {
      stopEmergencySirenLoop();
    }
  }, [emergencySos]);

  useEffect(() => {
    const handleWorkerEmergency = (e: any) => {
      const sosData = e?.detail || (localStorage.getItem("kf_active_emergency_sos") ? JSON.parse(localStorage.getItem("kf_active_emergency_sos")!) : null);
      if (sosData) {
        setEmergencySos(sosData);
      }
    };

    const handleWorkerAlert = (e: any) => {
      const detail = e?.detail;
      triggerSyncAlert(detail?.senderName || "بوابات العمال الميدانية", "portals");
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "kf_active_emergency_sos") {
        if (e.newValue) {
          try {
            const sosData = JSON.parse(e.newValue);
            setEmergencySos(sosData);
          } catch (err) {}
        } else {
          setEmergencySos(null);
        }
      }
    };

    let sosBroadcastChannel: BroadcastChannel | null = null;
    try {
      sosBroadcastChannel = new BroadcastChannel("kf_sos_channel");
      sosBroadcastChannel.onmessage = (event) => {
        if (event.data?.type === "SOS_ALERT" && event.data?.sosData) {
          setEmergencySos(event.data.sosData);
        } else if (event.data?.type === "SOS_CLEAR") {
          setEmergencySos(null);
        }
      };
    } catch (e) {}

    let reportsBroadcastChannel: BroadcastChannel | null = null;
    try {
      reportsBroadcastChannel = new BroadcastChannel("kf_reports_channel");
      reportsBroadcastChannel.onmessage = (event) => {
        if (event.data?.type === "WORKER_SUBMISSION" || event.data?.type === "GALLERY_SYNC") {
          const senderName = event.data.senderName || "عامل ميداني";
          const category = event.data.category || "portals";
          const isUrgent = event.data.hasViolation || event.data.priority === "urgent";
          triggerSyncAlert(senderName, category, undefined, undefined, isUrgent);

          if (event.data.data) {
            const incoming = event.data.data;
            const targetDate = event.data.date || incoming.date || currentDateRef.current;
            if (category === "joint1") {
              const safe = normalizeDailyJointData(incoming, targetDate, "1");
              if (targetDate === currentDateRef.current) {
                setJoint1(prev => {
                  const merged = mergeDailyJointData(prev || createDefaultDailyJointData(targetDate, "1"), safe);
                  try {
                    localStorage.setItem(`kf_joint_1_${targetDate}`, JSON.stringify(merged));
                    localStorage.setItem("kf_joint_1", JSON.stringify(merged));
                    localStorage.setItem(`kf_kv_joint_1_${targetDate}`, JSON.stringify(merged));
                    localStorage.setItem("kf_kv_joint_1", JSON.stringify(merged));
                    saveLocalKv(`joint_${targetDate}_1`, merged).catch(() => {});
                    saveLocalKv("joint_1", merged).catch(() => {});
                  } catch (e) {}
                  return merged;
                });
              } else {
                try {
                  localStorage.setItem(`kf_joint_1_${targetDate}`, JSON.stringify(safe));
                  localStorage.setItem("kf_joint_1", JSON.stringify(safe));
                  localStorage.setItem(`kf_kv_joint_1_${targetDate}`, JSON.stringify(safe));
                  localStorage.setItem("kf_kv_joint_1", JSON.stringify(safe));
                  saveLocalKv(`joint_${targetDate}_1`, safe).catch(() => {});
                  saveLocalKv("joint_1", safe).catch(() => {});
                } catch (e) {}
              }
            } else if (category === "joint2") {
              const safe = normalizeDailyJointData(incoming, targetDate, "2");
              if (targetDate === currentDateRef.current) {
                setJoint2(prev => {
                  const merged = mergeDailyJointData(prev || createDefaultDailyJointData(targetDate, "2"), safe);
                  try {
                    localStorage.setItem(`kf_joint_2_${targetDate}`, JSON.stringify(merged));
                    localStorage.setItem("kf_joint_2", JSON.stringify(merged));
                    localStorage.setItem(`kf_kv_joint_2_${targetDate}`, JSON.stringify(merged));
                    localStorage.setItem("kf_kv_joint_2", JSON.stringify(merged));
                    saveLocalKv(`joint_${targetDate}_2`, merged).catch(() => {});
                    saveLocalKv("joint_2", merged).catch(() => {});
                  } catch (e) {}
                  return merged;
                });
              } else {
                try {
                  localStorage.setItem(`kf_joint_2_${targetDate}`, JSON.stringify(safe));
                  localStorage.setItem("kf_joint_2", JSON.stringify(safe));
                  localStorage.setItem(`kf_kv_joint_2_${targetDate}`, JSON.stringify(safe));
                  localStorage.setItem("kf_kv_joint_2", JSON.stringify(safe));
                  saveLocalKv(`joint_${targetDate}_2`, safe).catch(() => {});
                  saveLocalKv("joint_2", safe).catch(() => {});
                } catch (e) {}
              }
            } else if (category === "egg") {
              const safeEgg = normalizeEggSortingData(incoming, targetDate);
              try {
                localStorage.setItem(`kf_egg_sorting_${targetDate}`, JSON.stringify(safeEgg));
                localStorage.setItem("kf_egg_sorting", JSON.stringify(safeEgg));
                localStorage.setItem(`kf_kv_egg_sorting_${targetDate}`, JSON.stringify(safeEgg));
                localStorage.setItem("kf_kv_egg_sorting", JSON.stringify(safeEgg));
                saveLocalKv(`egg_sorting_${targetDate}`, safeEgg).catch(() => {});
                saveLocalKv("egg_sorting", safeEgg).catch(() => {});
              } catch (e) {}
              if (targetDate === currentDateRef.current) {
                setEggSorting((prev) => {
                  if (!prev) return safeEgg;
                  if (countEggsInSorting(prev) > 0 && countEggsInSorting(safeEgg) === 0 && prev.date === targetDate) return prev;
                  return safeEgg;
                });
                const h1Rows = Array.isArray(safeEgg?.hall1) ? safeEgg.hall1 : [];
                const h2Rows = Array.isArray(safeEgg?.hall2) ? safeEgg.hall2 : [];
                const calcH = (rows: any[]) => {
                  const red = rows.reduce((s: number, r: any) => s + (Number(r?.red) || 0), 0);
                  const pale = rows.reduce((s: number, r: any) => s + (Number(r?.pale) || 0), 0);
                  const rough = rows.reduce((s: number, r: any) => s + (Number(r?.rough) || 0), 0);
                  const dirty = rows.reduce((s: number, r: any) => s + (Number(r?.dirty) || 0), 0);
                  const broken = rows.reduce((s: number, r: any) => s + (Number(r?.broken) || 0), 0);
                  const damaged = rows.reduce((s: number, r: any) => s + (Number(r?.damaged) || 0), 0);
                  const total = red + pale + rough + dirty + broken + damaged;
                  return { red, pale, rough, dirty, broken, damaged, total };
                };
                const h1 = calcH(h1Rows);
                const h2 = calcH(h2Rows);
                setJoint1(prev => {
                  const merged = {
                    ...(prev || createDefaultDailyJointData(targetDate, "1")),
                    date: targetDate,
                    farmId: "1" as const,
                    eggRed: h1.red, eggPale: h1.pale, eggRough: h1.rough, eggDirty: h1.dirty, eggBroken: h1.broken, eggDamaged: h1.damaged, eggTotal: h1.total
                  };
                  try {
                    localStorage.setItem(`kf_joint_1_${targetDate}`, JSON.stringify(merged));
                    localStorage.setItem("kf_joint_1", JSON.stringify(merged));
                    localStorage.setItem(`kf_kv_joint_1_${targetDate}`, JSON.stringify(merged));
                    localStorage.setItem("kf_kv_joint_1", JSON.stringify(merged));
                    saveLocalKv(`joint_${targetDate}_1`, merged).catch(() => {});
                    saveLocalKv("joint_1", merged).catch(() => {});
                  } catch (e) {}
                  return merged;
                });
                setJoint2(prev => {
                  const merged = {
                    ...(prev || createDefaultDailyJointData(targetDate, "2")),
                    date: targetDate,
                    farmId: "2" as const,
                    eggRed: h2.red, eggPale: h2.pale, eggRough: h2.rough, eggDirty: h2.dirty, eggBroken: h2.broken, eggDamaged: h2.damaged, eggTotal: h2.total
                  };
                  try {
                    localStorage.setItem(`kf_joint_2_${targetDate}`, JSON.stringify(merged));
                    localStorage.setItem("kf_joint_2", JSON.stringify(merged));
                    localStorage.setItem(`kf_kv_joint_2_${targetDate}`, JSON.stringify(merged));
                    localStorage.setItem("kf_kv_joint_2", JSON.stringify(merged));
                    saveLocalKv(`joint_${targetDate}_2`, merged).catch(() => {});
                    saveLocalKv("joint_2", merged).catch(() => {});
                  } catch (e) {}
                  return merged;
                });
              }
            }
          }

          window.dispatchEvent(new CustomEvent("kf_gallery_reset"));
          window.dispatchEvent(new Event("kf_data_updated"));
          window.dispatchEvent(new Event("joint-data-updated"));
          window.dispatchEvent(new Event("egg-data-updated"));
        }
      };
    } catch (e) {}

    let notifBroadcastChannel: BroadcastChannel | null = null;
    try {
      notifBroadcastChannel = new BroadcastChannel("kf_notifications_channel");
      notifBroadcastChannel.onmessage = (event) => {
        if (event.data?.type === "NEW_NOTIFICATION" && event.data.notif) {
          const fullNotif = event.data.notif;
          setAppNotifications((prev) => [fullNotif, ...prev.filter((n) => n.id !== fullNotif.id)]);
          setUnreadCounts((prev) => {
            const next = { ...prev, notifications: (prev.notifications || 0) + 1 };
            try { localStorage.setItem("kf_unread_counts", JSON.stringify(next)); } catch (e) {}
            return next;
          });
        }
      };
    } catch (e) {}

    // Initial check from local storage / SQLite
    getLocalKv("kf_active_emergency_sos").then((localSos) => {
      if (localSos && localSos.id) {
        setEmergencySos(localSos);
      }
    }).catch(() => {});

    // Periodic Server SOS polling for cross-device LAN synchronisation
    const pollServerSos = async () => {
      try {
        const res = await fetch("/api/sos/status", { headers: getAuthHeaders() });
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.active && data.sosData) {
            setEmergencySos(data.sosData);
          } else if (data.success && !data.active) {
            if (!localStorage.getItem("kf_active_emergency_sos")) {
              setEmergencySos(null);
            }
          }
        }
      } catch (err) {}
    };

    pollServerSos();
    const serverSosInterval = setInterval(pollServerSos, 3000);

    // Periodic Server Worker Alerts Feed polling for multi-device cross-network live alerts
    let lastPolledAlertTimestamp = 0;
    let isInitialFeedPoll = true;
    const pollWorkerAlertsFeed = async () => {
      try {
        const res = await fetch(`/api/worker/alerts-feed?since=${lastPolledAlertTimestamp}`, { headers: getAuthHeaders() });
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.alerts) && json.alerts.length > 0) {
            const wasInitial = isInitialFeedPoll;
            isInitialFeedPoll = false;
            lastPolledAlertTimestamp = json.latestTimestamp || Date.now();

            json.alerts.forEach((alert: any) => {
              const isUrgent = alert.hasViolation || alert.priority === "urgent";
              
              // Only play audio alarm and full banner popup if this alert arrived after app initialization
              if (!wasInitial) {
                triggerSyncAlert(alert.senderName, alert.category, alert.title, alert.message, isUrgent);
              }

              // 1. Immediately apply worker report data directly into React state & localStorage for instant zero-latency view
              if (alert.data && typeof alert.data === "object") {
                if (alert.category === "egg") {
                  const targetDate = alert.date || alert.data.date;
                  const safeEgg = normalizeEggSortingData(alert.data, targetDate);
                  try {
                    localStorage.setItem(`kf_egg_sorting_${targetDate}`, JSON.stringify(safeEgg));
                    localStorage.setItem("kf_egg_sorting", JSON.stringify(safeEgg));
                  } catch (e) {}
                  if (targetDate === currentDateRef.current) {
                    setEggSorting((prev) => {
                      if (!prev) return safeEgg;
                      if (countEggsInSorting(prev) > 0 && countEggsInSorting(safeEgg) === 0 && prev.date === targetDate) return prev;
                      return safeEgg;
                    });
                    const h1Rows = Array.isArray(safeEgg?.hall1) ? safeEgg.hall1 : [];
                    const h2Rows = Array.isArray(safeEgg?.hall2) ? safeEgg.hall2 : [];
                    const calcH = (rows: any[]) => {
                      const red = rows.reduce((s: number, r: any) => s + (Number(r?.red) || 0), 0);
                      const pale = rows.reduce((s: number, r: any) => s + (Number(r?.pale) || 0), 0);
                      const rough = rows.reduce((s: number, r: any) => s + (Number(r?.rough) || 0), 0);
                      const dirty = rows.reduce((s: number, r: any) => s + (Number(r?.dirty) || 0), 0);
                      const broken = rows.reduce((s: number, r: any) => s + (Number(r?.broken) || 0), 0);
                      const damaged = rows.reduce((s: number, r: any) => s + (Number(r?.damaged) || 0), 0);
                      const total = red + pale + rough + dirty + broken + damaged;
                      return { red, pale, rough, dirty, broken, damaged, total };
                    };
                    const h1 = calcH(h1Rows);
                    const h2 = calcH(h2Rows);
                    setJoint1(prev => {
                      const base = prev || createDefaultDailyJointData(targetDate, "1");
                      const eggData = {
                        date: targetDate,
                        farmId: "1" as const,
                        eggRed: h1.red, eggPale: h1.pale, eggRough: h1.rough, eggDirty: h1.dirty, eggBroken: h1.broken, eggDamaged: h1.damaged, eggTotal: h1.total
                      };
                      const merged = mergeDailyJointData(base, eggData);
                      try {
                        localStorage.setItem(`kf_joint_1_${targetDate}`, JSON.stringify(merged));
                        localStorage.setItem("kf_joint_1", JSON.stringify(merged));
                        localStorage.setItem(`kf_kv_joint_1_${targetDate}`, JSON.stringify(merged));
                        localStorage.setItem("kf_kv_joint_1", JSON.stringify(merged));
                        saveLocalKv(`joint_${targetDate}_1`, merged).catch(() => {});
                        saveLocalKv("joint_1", merged).catch(() => {});
                      } catch (e) {}
                      return merged;
                    });
                    setJoint2(prev => {
                      const base = prev || createDefaultDailyJointData(targetDate, "2");
                      const eggData = {
                        date: targetDate,
                        farmId: "2" as const,
                        eggRed: h2.red, eggPale: h2.pale, eggRough: h2.rough, eggDirty: h2.dirty, eggBroken: h2.broken, eggDamaged: h2.damaged, eggTotal: h2.total
                      };
                      const merged = mergeDailyJointData(base, eggData);
                      try {
                        localStorage.setItem(`kf_joint_2_${targetDate}`, JSON.stringify(merged));
                        localStorage.setItem("kf_joint_2", JSON.stringify(merged));
                        localStorage.setItem(`kf_kv_joint_2_${targetDate}`, JSON.stringify(merged));
                        localStorage.setItem("kf_kv_joint_2", JSON.stringify(merged));
                        saveLocalKv(`joint_${targetDate}_2`, merged).catch(() => {});
                        saveLocalKv("joint_2", merged).catch(() => {});
                      } catch (e) {}
                      return merged;
                    });
                  }
                  try {
                    saveLocalKv(`egg_sorting_${targetDate}`, safeEgg);
                    saveLocalKv("egg_sorting", safeEgg);
                  } catch (e) {}
                  try {
                    window.dispatchEvent(new Event("storage"));
                  } catch (e) {}
                } else if (alert.category === "joint1") {
                  const targetDate = alert.date || alert.data.date;
                  const safe = normalizeDailyJointData(alert.data, targetDate, "1");
                  if (targetDate === currentDateRef.current) {
                    setJoint1(prev => {
                      const merged = mergeDailyJointData(prev || createDefaultDailyJointData(targetDate, "1"), safe);
                      try {
                        localStorage.setItem(`kf_joint_1_${targetDate}`, JSON.stringify(merged));
                        localStorage.setItem("kf_joint_1", JSON.stringify(merged));
                        localStorage.setItem(`kf_kv_joint_1_${targetDate}`, JSON.stringify(merged));
                        localStorage.setItem("kf_kv_joint_1", JSON.stringify(merged));
                        saveLocalKv(`joint_${targetDate}_1`, merged).catch(() => {});
                        saveLocalKv("joint_1", merged).catch(() => {});
                      } catch (e) {}
                      return merged;
                    });
                  } else {
                    try {
                      localStorage.setItem(`kf_joint_1_${targetDate}`, JSON.stringify(safe));
                      localStorage.setItem("kf_joint_1", JSON.stringify(safe));
                      localStorage.setItem(`kf_kv_joint_1_${targetDate}`, JSON.stringify(safe));
                      localStorage.setItem("kf_kv_joint_1", JSON.stringify(safe));
                      saveLocalKv(`joint_${targetDate}_1`, safe).catch(() => {});
                      saveLocalKv("joint_1", safe).catch(() => {});
                    } catch (e) {}
                  }
                  invalidateKvCache(`joint_${targetDate}_1`);
                  invalidateKvCache("joint_1");
                  try {
                    window.dispatchEvent(new Event("kf_data_updated"));
                    window.dispatchEvent(new Event("storage"));
                  } catch (e) {}
                } else if (alert.category === "joint2") {
                  const targetDate = alert.date || alert.data.date;
                  const safe = normalizeDailyJointData(alert.data, targetDate, "2");
                  if (targetDate === currentDateRef.current) {
                    setJoint2(prev => {
                      const merged = mergeDailyJointData(prev || createDefaultDailyJointData(targetDate, "2"), safe);
                      try {
                        localStorage.setItem(`kf_joint_2_${targetDate}`, JSON.stringify(merged));
                        localStorage.setItem("kf_joint_2", JSON.stringify(merged));
                        localStorage.setItem(`kf_kv_joint_2_${targetDate}`, JSON.stringify(merged));
                        localStorage.setItem("kf_kv_joint_2", JSON.stringify(merged));
                        saveLocalKv(`joint_${targetDate}_2`, merged).catch(() => {});
                        saveLocalKv("joint_2", merged).catch(() => {});
                      } catch (e) {}
                      return merged;
                    });
                  } else {
                    try {
                      localStorage.setItem(`kf_joint_2_${targetDate}`, JSON.stringify(safe));
                      localStorage.setItem("kf_joint_2", JSON.stringify(safe));
                      localStorage.setItem(`kf_kv_joint_2_${targetDate}`, JSON.stringify(safe));
                      localStorage.setItem("kf_kv_joint_2", JSON.stringify(safe));
                      saveLocalKv(`joint_${targetDate}_2`, safe).catch(() => {});
                      saveLocalKv("joint_2", safe).catch(() => {});
                    } catch (e) {}
                  }
                  invalidateKvCache(`joint_${targetDate}_2`);
                  invalidateKvCache("joint_2");
                  try {
                    window.dispatchEvent(new Event("kf_data_updated"));
                    window.dispatchEvent(new Event("storage"));
                  } catch (e) {}
                } else if (alert.category === "feed") {
                  const resolvedKey = alert.monthKey || currentMonthKeyRef.current;
                  try {
                    localStorage.setItem(`kf_feed_inv_${resolvedKey}`, JSON.stringify(alert.data));
                    localStorage.setItem("kf_feed_inv", JSON.stringify(alert.data));
                  } catch (e) {}
                  setFeedInv(normalizeFeedInventoryData(alert.data, getArabicMonthName(resolvedKey)));
                  invalidateKvCache(`feed_inventory_${resolvedKey}`);
                  invalidateKvCache("feed_inventory");
                  try {
                    window.dispatchEvent(new Event("kf_data_updated"));
                    window.dispatchEvent(new Event("storage"));
                  } catch (e) {}
                }
              }

              const newAppNotif: AppNotification = {
                id: alert.id || `notif_${alert.timestamp}_${Math.random().toString(36).substring(2, 6)}`,
                title: isUrgent ? `🚨 إنذار حرج: ${alert.title}` : `🔔 استلام تقرير: ${alert.title}`,
                message: alert.message || `تم استلام تقرير جديد من ${alert.senderName} وتحديث المنظومة بنجاح.`,
                type: isUrgent ? "biosecurity" : "worker_entry",
                category: alert.category === "egg" ? "egg" :
                          alert.category === "feed" ? "feed" :
                          alert.category === "joint1" || alert.category === "joint2" ? "joint" : "general",
                priority: isUrgent ? "urgent" : "normal",
                timestamp: alert.formattedTime || new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
                createdAt: alert.timestamp || Date.now(),
                read: false,
                role: alert.role || "بوابات العمال",
                actionTab: alert.actionTab || (alert.category === "egg" ? "egg" : alert.category === "feed" ? "feed" : "joint"),
                mediaUrl: alert.mediaUrl || alert.data?.imageUrl || ""
              };

              setAppNotifications((prev) => {
                const nextList = [newAppNotif, ...prev.filter((n) => n.id !== newAppNotif.id)].slice(0, 200);
                try {
                  localStorage.setItem("kf_notifications", JSON.stringify(nextList));
                } catch (e) {}
                return nextList;
              });
            });

            // Trigger global data refresh so all views fetch updated records from SQLite
            window.dispatchEvent(new Event("kf_notifications_updated"));
            window.dispatchEvent(new Event("kf_data_updated"));
            window.dispatchEvent(new Event("storage"));
            window.dispatchEvent(new CustomEvent("kf_gallery_reset"));
          } else if (json.latestTimestamp) {
            isInitialFeedPoll = false;
            lastPolledAlertTimestamp = Math.max(lastPolledAlertTimestamp, json.latestTimestamp);
          }
        }
      } catch (e) {}
    };

    // Run first check after a brief start delay
    const initialAlertTimeout = setTimeout(pollWorkerAlertsFeed, 1000);
    const workerAlertsInterval = setInterval(pollWorkerAlertsFeed, 2000);

    const unsubscribeSos = listenToSosEmergencyFromDb((sosData) => {
      if (sosData) {
        setEmergencySos(sosData);
      } else {
        if (!localStorage.getItem("kf_active_emergency_sos")) {
          setEmergencySos(null);
        }
      }
    });

    const handleNavigateTab = (e: any) => {
      if (e?.detail) {
        handleSetActiveTab(e.detail);
      }
    };
    window.addEventListener("kf_navigate_tab", handleNavigateTab);
    window.addEventListener("kf_worker_emergency_alert", handleWorkerEmergency);
    window.addEventListener("kf_worker_alert", handleWorkerAlert);
    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("kf_navigate_tab", handleNavigateTab);
      window.removeEventListener("kf_worker_emergency_alert", handleWorkerEmergency);
      window.removeEventListener("kf_worker_alert", handleWorkerAlert);
      window.removeEventListener("storage", handleStorageChange);
      if (sosBroadcastChannel) sosBroadcastChannel.close();
      if (reportsBroadcastChannel) reportsBroadcastChannel.close();
      if (notifBroadcastChannel) notifBroadcastChannel.close();
      clearInterval(serverSosInterval);
      clearInterval(workerAlertsInterval);
      clearTimeout(initialAlertTimeout);
      unsubscribeSos();
      stopEmergencySirenLoop();
    };
  }, []);

  const triggerSyncAlert = (
    portalName?: string, 
    category: "egg" | "joint1" | "joint2" | "feed" | "portals" = "portals",
    customTitle?: string,
    customMsg?: string,
    isUrgent: boolean = false
  ) => {
    const now = Date.now();
    // Sound alarms are strictly restricted to Manager / Administration devices
    const isManagerRole = appRoleRef.current === "manager" || !appRoleRef.current;
    const canPlaySound = isManagerRole && syncAudioEnabledRef.current && (now - lastAlertTimeRef.current > 2000);

    if (canPlaySound) {
      lastAlertTimeRef.current = now;
      if (isUrgent) {
        playSirenSound();
      } else {
        playLoudWorkerAlertSound();
      }
      if (typeof window !== "undefined" && window.navigator && window.navigator.vibrate) {
        window.navigator.vibrate([300, 100, 300]);
      }
    }

    const currentTab = activeTabRef.current;
    let shouldIncrement = true;
    if (category === "egg" && currentTab === "egg") shouldIncrement = false;
    if ((category === "joint1" || category === "joint2") && currentTab === "joint") shouldIncrement = false;
    if (category === "feed" && currentTab === "feed") shouldIncrement = false;
    if (category === "portals" && currentTab === "worker_portals") shouldIncrement = false;

    if (shouldIncrement) {
      setUnreadCounts((prev) => {
        const next = { 
          ...prev, 
          [category]: (prev[category] || 0) + 1,
          notifications: (prev.notifications || 0) + 1 
        };
        try { localStorage.setItem("kf_unread_counts", JSON.stringify(next)); } catch (e) {}
        return next;
      });
    }

    const titleText = customTitle || (
      category === "egg" ? "تقرير فرز البيض" :
      category === "joint1" ? "تقرير القاعة الأولى" :
      category === "joint2" ? "تقرير القاعة الثانية" :
      category === "feed" ? "تقرير معمل العلف" : "تقرير بوابات العمال"
    );

    const msg = customMsg || (
      isUrgent
        ? `🚨 إنذار حرج: وصل (${titleText}) من (${portalName || "بوابات العمال"}) يتضمن تجاوزات بيولوجية/حرارية!`
        : `🔔 تم استلام التقرير: وصل (${titleText}) من (${portalName || "بوابات العمال"})! تم تحديث البيانات وتنبيه النظام 🔊`
    );
    setSyncAlertToast(msg);
    setTimeout(() => {
      setSyncAlertToast(null);
    }, 6500);
  };

  const handleSetActiveTab = (tab: string) => {
    let targetTab = tab;
    if (tab === "biosecurity" || tab === "biosecurity_alarm" || tab === "alarms") {
      targetTab = "biosecurity_alarms";
    }

    const VALID_TABS = [
      "dashboard",
      "biosecurity_alarms",
      "notifications",
      "settings",
      "gallery",
      "worker_portals",
      "egg",
      "joint",
      "feed",
      "treatments",
      "reports_export"
    ];

    if (!VALID_TABS.includes(targetTab)) {
      targetTab = "dashboard";
    }

    setActiveTab(targetTab);
    if (targetTab === "egg") {
      handleRefreshEggSorting();
      setUnreadCounts((prev) => {
        const next = { ...prev, egg: 0 };
        try { localStorage.setItem("kf_unread_counts", JSON.stringify(next)); } catch (e) {}
        return next;
      });
    } else if (tab === "joint") {
      setUnreadCounts((prev) => {
        const next = { ...prev, joint1: 0, joint2: 0 };
        try { localStorage.setItem("kf_unread_counts", JSON.stringify(next)); } catch (e) {}
        return next;
      });
    } else if (tab === "feed") {
      setUnreadCounts((prev) => {
        const next = { ...prev, feed: 0 };
        try { localStorage.setItem("kf_unread_counts", JSON.stringify(next)); } catch (e) {}
        return next;
      });
    } else if (tab === "worker_portals") {
      setUnreadCounts((prev) => {
        const next = { ...prev, portals: 0 };
        try { localStorage.setItem("kf_unread_counts", JSON.stringify(next)); } catch (e) {}
        return next;
      });
    }
  };

  // Desktop App UI Modals States
  const [isDesktopDownloadOpen, setIsDesktopDownloadOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);

  // Quick backup export handler
  const handleQuickDesktopBackup = () => {
    try {
      const filename = `نسخة_احتياطية_مكتبيّة_خيرات_الرافدين_${currentDate}.json`;
      const backupData = {
        exportedAt: new Date().toISOString(),
        system: "مشروع دواجن خيرات الرافدين - تطبيق سطح المكتب",
        activeDate: currentDate,
        eggSorting,
        joint1,
        joint2,
        feedInv,
      };
      const jsonStr = JSON.stringify(backupData, null, 2);
      const blob = new Blob([jsonStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      // Also automatically archive into master folder: خيرات_الرافدين/قواعد_البيانات_والنسخ_الاحتياطية
      fetch("/api/reports/save-export", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          filename,
          content: jsonStr,
          folder: "backups",
          type: "json"
        })
      }).catch(() => {});
    } catch (e) {
      console.error("Backup creation error:", e);
    }
  };

  // Global Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl + S
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleQuickDesktopBackup();
      }
      // Ctrl + K
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsShortcutsOpen((prev) => !prev);
      }
      // Ctrl + Shift + B
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "b") {
        e.preventDefault();
        handleQuickDesktopBackup();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentDate, eggSorting, joint1, joint2, feedInv]);

  const handleToggleDensity = () => {
    const next = layoutDensity === "cozy" ? "compact" : "cozy";
    setLayoutDensity(next);
    localStorage.setItem("kf_layout_density", next);
  };

  // Fetch Local Laptop IPs on startup to show network connection gateway status and initialize QR codes
  useEffect(() => {
    const fetchIPs = async () => {
      try {
        const { detectAndSyncLocalIp } = await import("./lib/networkUtils");
        const netData = await detectAndSyncLocalIp();
        if (netData && netData.localIPs && netData.localIPs.length > 0) {
          setLocalIps(netData.localIPs);
        }
      } catch (err) {
        console.error("Could not fetch network info on startup:", err);
      }
    };
    fetchIPs();
  }, []);

  // Load Auth on startup
  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, accessToken) => {
        setUser(currentUser);
        setToken(accessToken);
        setNeedsAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  // Save local draft changes to localStorage for offline cache
  useEffect(() => {
    if (eggSorting && eggSorting.date) {
      localStorage.setItem(`kf_egg_sorting_${eggSorting.date}`, JSON.stringify(eggSorting));
      localStorage.setItem("kf_egg_sorting", JSON.stringify(eggSorting));
    }
  }, [eggSorting]);

  useEffect(() => {
    if (joint1 && joint1.date) {
      localStorage.setItem(`kf_joint_1_${joint1.date}`, JSON.stringify(joint1));
      localStorage.setItem("kf_joint_1", JSON.stringify(joint1));
    }
  }, [joint1]);

  useEffect(() => {
    if (joint2 && joint2.date) {
      localStorage.setItem(`kf_joint_2_${joint2.date}`, JSON.stringify(joint2));
      localStorage.setItem("kf_joint_2", JSON.stringify(joint2));
    }
  }, [joint2]);

  useEffect(() => {
    if (feedInv && feedInv.monthName) {
      const monthKey = parseMonthNameToKey(feedInv.monthName);
      localStorage.setItem(`kf_feed_inv_${monthKey}`, JSON.stringify(feedInv));
      localStorage.setItem("kf_feed_inv", JSON.stringify(feedInv));
    }
  }, [feedInv]);

  // Set browser title dynamically to cover white-label brand perfectly
  useEffect(() => {
    if (appRole && appRole !== "gateway") {
      let roleText = "بوابة العمال";
      if (appRole === "egg_worker") roleText = "بوابة فرز البيض";
      if (appRole === "poultry_worker") roleText = "بوابة حركة الدجاج والبيئة";
      if (appRole === "feed_worker") roleText = "بوابة معمل العلف";
      if (appRole === "manager") roleText = "لوحة التحكم الإدارية";
      document.title = `${roleText} - مشروع دواجن خيرات الرافدين`;
    } else {
      document.title = "نظام إدارة مشروع دواجن خيرات الرافدين";
    }
  }, [appRole]);

  // Subscribe to real-time Firestore changes for live manager update
  useEffect(() => {
    const activeDate = currentDate;
    const activeMonth = currentMonthKey;

    // Save activeDate in localStorage so it persists across reloads
    localStorage.setItem("kf_current_date", activeDate);

    // Load local storage fallbacks strictly for activeDate
    const cachedEgg = localStorage.getItem(`kf_egg_sorting_${activeDate}`) ||
                      localStorage.getItem(`kf_kv_egg_sorting_${activeDate}`);
    if (cachedEgg) {
      try {
        const parsed = JSON.parse(cachedEgg);
        setEggSorting(normalizeEggSortingData(parsed, activeDate));
      } catch {
        setEggSorting(createDefaultEggSortingData(activeDate));
      }
    } else {
      setEggSorting(createDefaultEggSortingData(activeDate));
    }

    const cachedJ1 = localStorage.getItem(`kf_joint_1_${activeDate}`) ||
                     localStorage.getItem(`kf_kv_joint_1_${activeDate}`);
    if (cachedJ1) {
      try {
        const parsed = JSON.parse(cachedJ1);
        setJoint1(normalizeDailyJointData(parsed, activeDate, "1"));
      } catch {
        setJoint1(createAutoCalculatedJointData(activeDate, "1"));
      }
    } else {
      setJoint1(createAutoCalculatedJointData(activeDate, "1"));
    }

    const cachedJ2 = localStorage.getItem(`kf_joint_2_${activeDate}`) ||
                     localStorage.getItem(`kf_kv_joint_2_${activeDate}`);
    if (cachedJ2) {
      try {
        const parsed = JSON.parse(cachedJ2);
        setJoint2(normalizeDailyJointData(parsed, activeDate, "2"));
      } catch {
        setJoint2(createAutoCalculatedJointData(activeDate, "2"));
      }
    } else {
      setJoint2(createAutoCalculatedJointData(activeDate, "2"));
    }

    const cachedFeed = localStorage.getItem(`kf_feed_inv_${activeMonth}`);
    if (cachedFeed) {
      try {
        setFeedInv(normalizeFeedInventoryData(JSON.parse(cachedFeed), getArabicMonthName(activeMonth)));
      } catch {
        setFeedInv(createDefaultFeedInventoryData(getArabicMonthName(activeMonth)));
      }
    } else {
      setFeedInv(createDefaultFeedInventoryData(getArabicMonthName(activeMonth)));
    }

    // Live SQLite DB fetch across multi-device LAN for active date
    getEggSortingFromDb(activeDate).then((dbEgg) => {
      if (dbEgg) {
        const safe = normalizeEggSortingData(dbEgg, activeDate);
        setEggSorting((prev) => {
          if (!prev) return safe;
          if (safe.date && prev.date && safe.date !== activeDate && prev.date === activeDate) return prev;
          const prevTotal = countEggsInSorting(prev);
          const newTotal = countEggsInSorting(safe);
          if (prevTotal > 0 && newTotal === 0 && prev.date === activeDate) {
            return prev;
          }
          if (prevTotal > 0 && (prev.version || 0) > (safe.version || 0)) {
            return prev;
          }
          return safe;
        });
        if (countEggsInSorting(safe) > 0) {
          try {
            localStorage.setItem(`kf_egg_sorting_${activeDate}`, JSON.stringify(safe));
            localStorage.setItem("kf_egg_sorting", JSON.stringify(safe));
            localStorage.setItem(`kf_kv_egg_sorting_${activeDate}`, JSON.stringify(safe));
            localStorage.setItem("kf_kv_egg_sorting", JSON.stringify(safe));
          } catch (e) {}
        }
      }
    }).catch(() => {});

    getJointReportFromDb(activeDate, "1").then((dbJ1) => {
      if (dbJ1) {
        const safe = normalizeDailyJointData(dbJ1, activeDate, "1");
        setJoint1((prev) => {
          const res = prev && prev.date === activeDate ? mergeDailyJointData(prev, safe) : safe;
          try { localStorage.setItem(`kf_joint_1_${activeDate}`, JSON.stringify(res)); } catch (e) {}
          return res;
        });
      }
    }).catch(() => {});

    getJointReportFromDb(activeDate, "2").then((dbJ2) => {
      if (dbJ2) {
        const safe = normalizeDailyJointData(dbJ2, activeDate, "2");
        setJoint2((prev) => {
          const res = prev && prev.date === activeDate ? mergeDailyJointData(prev, safe) : safe;
          try { localStorage.setItem(`kf_joint_2_${activeDate}`, JSON.stringify(res)); } catch (e) {}
          return res;
        });
      }
    }).catch(() => {});

    getFeedInventoryFromDb(activeMonth).then((dbFeed) => {
      if (dbFeed) {
        const safe = normalizeFeedInventoryData(dbFeed, getArabicMonthName(activeMonth));
        setFeedInv(safe);
        try { localStorage.setItem(`kf_feed_inv_${activeMonth}`, JSON.stringify(safe)); } catch (e) {}
      }
    }).catch(() => {});

    // Subscribe to Firestore changes
    const unsubEgg = listenToEggSorting(activeDate, (data) => {
      console.log("Listener triggered for egg sorting:", data);
      if (data) {
        const safe = normalizeEggSortingData(data, activeDate);
        setEggSorting(safe);
        localStorage.setItem(`kf_egg_sorting_${activeDate}`, JSON.stringify(safe));

        if (data.submittedAt && data.submittedAt !== lastEggSubmittedAtRef.current) {
          const isNew = lastEggSubmittedAtRef.current !== null;
          lastEggSubmittedAtRef.current = data.submittedAt;
          if (isNew && appRoleRef.current === "manager") {
            triggerSyncAlert("بوابة فرز وتصنيف البيض", "egg");
          }
        }
      } else {
        // If Firestore has no record (or running in local SQLite / offline mode),
        // DO NOT reset existing in-memory state to zero if it already has valid counts for activeDate!
        const cached = localStorage.getItem(`kf_egg_sorting_${activeDate}`) || localStorage.getItem(`kf_kv_egg_sorting_${activeDate}`);
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            if (parsed && (parsed.date === activeDate || !parsed.date)) {
              const safeParsed = normalizeEggSortingData(parsed, activeDate);
              setEggSorting((prev) => {
                if (countEggsInSorting(prev) > 0 && countEggsInSorting(safeParsed) === 0 && prev.date === activeDate) return prev;
                return safeParsed;
              });
              return;
            }
          } catch (e) {}
        }
        // Fallback to SQLite DB before zeroing
        getEggSortingFromDb(activeDate).then((dbEgg) => {
          if (dbEgg) {
            const safe = normalizeEggSortingData(dbEgg, activeDate);
            setEggSorting((prev) => {
              if (!prev) return safe;
              if (countEggsInSorting(prev) > 0 && countEggsInSorting(safe) === 0 && prev.date === activeDate) return prev;
              return safe;
            });
          }
        }).catch(() => {});
      }
    });

    const unsubJoint1 = listenToJointReport(activeDate, "1", (data) => {
      if (data) {
        const safe = normalizeDailyJointData(data, activeDate, "1");
        setJoint1(prev => {
          if (!prev) return safe;
          if (safe.date && prev.date && safe.date !== activeDate && prev.date === activeDate) return prev;
          const prevBirds = hasBirdMovementData(prev);
          const newBirds = hasBirdMovementData(safe);
          const prevEggs = hasEggProductionData(prev);
          const newEggs = hasEggProductionData(safe);
          if ((prevBirds || prevEggs) && !newBirds && !newEggs && prev.date === activeDate) {
            return prev;
          }
          if ((prev?.version || 0) > (safe?.version || (data as any)?.version || 0) && (prevBirds || prevEggs)) {
            return mergeDailyJointData(safe, prev);
          }
          const merged = mergeDailyJointData(prev, safe);
          try {
            localStorage.setItem(`kf_joint_1_${activeDate}`, JSON.stringify(merged));
            localStorage.setItem(`kf_joint_${activeDate}_1`, JSON.stringify(merged));
            localStorage.setItem("kf_joint_1", JSON.stringify(merged));
            localStorage.setItem(`kf_kv_joint_1_${activeDate}`, JSON.stringify(merged));
            localStorage.setItem(`kf_kv_joint_${activeDate}_1`, JSON.stringify(merged));
            localStorage.setItem("kf_kv_joint_1", JSON.stringify(merged));
          } catch (e) {}
          return merged;
        });

        if (data.submittedAt && data.submittedAt !== lastJoint1SubmittedAtRef.current) {
          const isNew = lastJoint1SubmittedAtRef.current !== null;
          lastJoint1SubmittedAtRef.current = data.submittedAt;
          if (isNew && appRoleRef.current === "manager") {
            triggerSyncAlert("بوابة حركة القاعة الأولى", "joint1");
          }
        }
      } else {
        // When Firebase has no record (or offline / local SQLite mode),
        // NEVER reset existing in-memory state to blank if it already has valid records for activeDate!
        const candidateKeys = [
          `kf_joint_1_${activeDate}`,
          `kf_joint_${activeDate}_1`,
          `kf_kv_joint_1_${activeDate}`,
          `kf_kv_joint_${activeDate}_1`,
          "kf_joint_1",
          "kf_kv_joint_1"
        ];
        let foundCached: any = null;
        for (const ck of candidateKeys) {
          const raw = localStorage.getItem(ck);
          if (raw) {
            try {
              const p = JSON.parse(raw);
              if (p && (p.date === activeDate || !p.date || ck.includes(activeDate))) {
                foundCached = p;
                break;
              }
            } catch (e) {}
          }
        }

        if (foundCached) {
          const safe = normalizeDailyJointData(foundCached, activeDate, "1");
          setJoint1(prev => {
            if (!prev) return safe;
            if (safe.date && prev.date && safe.date !== activeDate && prev.date === activeDate) return prev;
            const prevBirds = hasBirdMovementData(prev);
            const newBirds = hasBirdMovementData(safe);
            if (prevBirds && !newBirds && prev.date === activeDate) return prev;
            return mergeDailyJointData(prev, safe);
          });
        }

        // Fallback to SQLite DB before keeping current
        getJointReportFromDb(activeDate, "1").then((dbJ1) => {
          if (dbJ1) {
            const safe = normalizeDailyJointData(dbJ1, activeDate, "1");
            setJoint1(prev => {
              if (!prev) return safe;
              if (safe.date && prev.date && safe.date !== activeDate && prev.date === activeDate) return prev;
              const prevBirds = hasBirdMovementData(prev);
              const newBirds = hasBirdMovementData(safe);
              const prevEggs = hasEggProductionData(prev);
              const newEggs = hasEggProductionData(safe);
              if ((prevBirds || prevEggs) && !newBirds && !newEggs && prev.date === activeDate) {
                return prev;
              }
              if ((prev?.version || 0) > (safe?.version || (dbJ1 as any)?.version || 0) && (prevBirds || prevEggs)) {
                return mergeDailyJointData(safe, prev);
              }
              const merged = mergeDailyJointData(prev, safe);
              try {
                localStorage.setItem(`kf_joint_1_${activeDate}`, JSON.stringify(merged));
                localStorage.setItem(`kf_joint_${activeDate}_1`, JSON.stringify(merged));
                localStorage.setItem("kf_joint_1", JSON.stringify(merged));
                localStorage.setItem(`kf_kv_joint_1_${activeDate}`, JSON.stringify(merged));
                localStorage.setItem(`kf_kv_joint_${activeDate}_1`, JSON.stringify(merged));
                localStorage.setItem("kf_kv_joint_1", JSON.stringify(merged));
              } catch (e) {}
              return merged;
            });
          }
          // If neither Firestore nor SQLite has a record, preserve in-memory state (do NOT blank out)
        }).catch(() => {});
      }
    });

    const unsubJoint2 = listenToJointReport(activeDate, "2", (data) => {
      if (data) {
        const safe = normalizeDailyJointData(data, activeDate, "2");
        setJoint2(prev => {
          if (!prev) return safe;
          if (safe.date && prev.date && safe.date !== activeDate && prev.date === activeDate) return prev;
          const prevBirds = hasBirdMovementData(prev);
          const newBirds = hasBirdMovementData(safe);
          const prevEggs = hasEggProductionData(prev);
          const newEggs = hasEggProductionData(safe);
          if ((prevBirds || prevEggs) && !newBirds && !newEggs && prev.date === activeDate) {
            return prev;
          }
          if ((prev?.version || 0) > (safe?.version || (data as any)?.version || 0) && (prevBirds || prevEggs)) {
            return mergeDailyJointData(safe, prev);
          }
          const merged = mergeDailyJointData(prev, safe);
          try {
            localStorage.setItem(`kf_joint_2_${activeDate}`, JSON.stringify(merged));
            localStorage.setItem(`kf_joint_${activeDate}_2`, JSON.stringify(merged));
            localStorage.setItem("kf_joint_2", JSON.stringify(merged));
            localStorage.setItem(`kf_kv_joint_2_${activeDate}`, JSON.stringify(merged));
            localStorage.setItem(`kf_kv_joint_${activeDate}_2`, JSON.stringify(merged));
            localStorage.setItem("kf_kv_joint_2", JSON.stringify(merged));
          } catch (e) {}
          return merged;
        });

        if (data.submittedAt && data.submittedAt !== lastJoint2SubmittedAtRef.current) {
          const isNew = lastJoint2SubmittedAtRef.current !== null;
          lastJoint2SubmittedAtRef.current = data.submittedAt;
          if (isNew && appRoleRef.current === "manager") {
            triggerSyncAlert("بوابة حركة القاعة الثانية", "joint2");
          }
        }
      } else {
        // When Firebase has no record (or offline / local SQLite mode),
        // NEVER reset existing in-memory state to blank if it already has valid records for activeDate!
        const candidateKeys = [
          `kf_joint_2_${activeDate}`,
          `kf_joint_${activeDate}_2`,
          `kf_kv_joint_2_${activeDate}`,
          `kf_kv_joint_${activeDate}_2`,
          "kf_joint_2",
          "kf_kv_joint_2"
        ];
        let foundCached: any = null;
        for (const ck of candidateKeys) {
          const raw = localStorage.getItem(ck);
          if (raw) {
            try {
              const p = JSON.parse(raw);
              if (p && (p.date === activeDate || !p.date || ck.includes(activeDate))) {
                foundCached = p;
                break;
              }
            } catch (e) {}
          }
        }

        if (foundCached) {
          const safe = normalizeDailyJointData(foundCached, activeDate, "2");
          setJoint2(prev => {
            if (!prev) return safe;
            if (safe.date && prev.date && safe.date !== activeDate && prev.date === activeDate) return prev;
            const prevBirds = hasBirdMovementData(prev);
            const newBirds = hasBirdMovementData(safe);
            if (prevBirds && !newBirds && prev.date === activeDate) return prev;
            return mergeDailyJointData(prev, safe);
          });
        }

        // Fallback to SQLite DB before keeping current
        getJointReportFromDb(activeDate, "2").then((dbJ2) => {
          if (dbJ2) {
            const safe = normalizeDailyJointData(dbJ2, activeDate, "2");
            setJoint2(prev => {
              if (!prev) return safe;
              if (safe.date && prev.date && safe.date !== activeDate && prev.date === activeDate) return prev;
              const prevBirds = hasBirdMovementData(prev);
              const newBirds = hasBirdMovementData(safe);
              const prevEggs = hasEggProductionData(prev);
              const newEggs = hasEggProductionData(safe);
              if ((prevBirds || prevEggs) && !newBirds && !newEggs && prev.date === activeDate) {
                return prev;
              }
              if ((prev?.version || 0) > (safe?.version || (dbJ2 as any)?.version || 0) && (prevBirds || prevEggs)) {
                return mergeDailyJointData(safe, prev);
              }
              const merged = mergeDailyJointData(prev, safe);
              try {
                localStorage.setItem(`kf_joint_2_${activeDate}`, JSON.stringify(merged));
                localStorage.setItem(`kf_joint_${activeDate}_2`, JSON.stringify(merged));
                localStorage.setItem("kf_joint_2", JSON.stringify(merged));
                localStorage.setItem(`kf_kv_joint_2_${activeDate}`, JSON.stringify(merged));
                localStorage.setItem(`kf_kv_joint_${activeDate}_2`, JSON.stringify(merged));
                localStorage.setItem("kf_kv_joint_2", JSON.stringify(merged));
              } catch (e) {}
              return merged;
            });
          }
          // If neither Firestore nor SQLite has a record, preserve in-memory state (do NOT blank out)
        }).catch(() => {});
      }
    });

    const unsubFeed = listenToFeedInventory(activeMonth, (data) => {
      if (data) {
        setFeedInv(data);
        localStorage.setItem(`kf_feed_inv_${activeMonth}`, JSON.stringify(data));

        if (data.submittedAt && data.submittedAt !== lastFeedSubmittedAtRef.current) {
          const isNew = lastFeedSubmittedAtRef.current !== null;
          lastFeedSubmittedAtRef.current = data.submittedAt;
          if (isNew && appRoleRef.current === "manager") {
            triggerSyncAlert("بوابة معمل العلف والإنتاج", "feed");
          }
        }
      } else {
        const cached = localStorage.getItem(`kf_feed_inv_${activeMonth}`);
        if (cached) {
          try { setFeedInv(JSON.parse(cached)); return; } catch (e) {}
        }
        getFeedInventoryFromDb(activeMonth).then((sqliteData) => {
          if (sqliteData) {
            setFeedInv(sqliteData);
            try { localStorage.setItem(`kf_feed_inv_${activeMonth}`, JSON.stringify(sqliteData)); } catch (e) {}
          } else {
            setFeedInv(createDefaultFeedInventoryData(getArabicMonthName(activeMonth)));
          }
        }).catch(() => {
          setFeedInv(createDefaultFeedInventoryData(getArabicMonthName(activeMonth)));
        });
      }
    });

    const handleCustomDataUpdate = async () => {
      // 1. Sync local SOS alarm from SQLite DB backend over LAN (safe for all roles)
      try {
        const dbSos = await getLocalKv("kf_active_emergency_sos");
        if (dbSos && dbSos.id) {
          setEmergencySos((prev) => {
            if (!prev || prev.id !== dbSos.id) {
              playSirenSound();
              if (typeof window !== "undefined" && window.navigator && window.navigator.vibrate) {
                window.navigator.vibrate([400, 100, 400, 100, 500]);
              }
            }
            return dbSos;
          });
        }
      } catch (e) {}

      // 2. CRITICAL: Never clobber active draft data while workers are filling forms or in worker portals
      const currentRole = appRoleRef.current;
      const currentTab = activeTabRef.current;
      const isWorkerActive = (currentRole && currentRole !== "manager" && currentRole !== "gateway") || currentTab === "worker_portals";
      if (isWorkerActive) {
        return;
      }

      const cachedEgg = localStorage.getItem(`kf_egg_sorting_${activeDate}`);
      if (cachedEgg) {
        try {
          const parsed = JSON.parse(cachedEgg);
          const safeCached = normalizeEggSortingData(parsed, activeDate);
          setEggSorting((prev) => {
            if (!prev) return safeCached;
            const countEggs = (d: EggSortingData) => {
              if (!d) return 0;
              const h1 = Array.isArray(d.hall1) ? d.hall1 : [];
              const h2 = Array.isArray(d.hall2) ? d.hall2 : [];
              return [...h1, ...h2].reduce((s, r) => s + (Number(r?.red) || 0) + (Number(r?.pale) || 0) + (Number(r?.rough) || 0) + (Number(r?.broken) || 0) + (Number(r?.dirty) || 0) + (Number(r?.damaged) || 0), 0);
            };
            if (countEggs(prev) > 0 && countEggs(safeCached) === 0 && prev.date === activeDate) {
              return prev;
            }
            return safeCached;
          });
        } catch (e) {}
      }
      const cachedJ1 = localStorage.getItem(`kf_joint_1_${activeDate}`) ||
                       localStorage.getItem(`kf_kv_joint_1_${activeDate}`);
      if (cachedJ1) {
        try {
          const parsed = JSON.parse(cachedJ1);
          const safeCached = normalizeDailyJointData(parsed, activeDate, "1");
          setJoint1((prev) => (prev && prev.date === activeDate ? mergeDailyJointData(prev, safeCached) : safeCached));
        } catch (e) {}
      }

      const cachedJ2 = localStorage.getItem(`kf_joint_2_${activeDate}`) ||
                       localStorage.getItem(`kf_kv_joint_2_${activeDate}`);
      if (cachedJ2) {
        try {
          const parsed = JSON.parse(cachedJ2);
          const safeCached = normalizeDailyJointData(parsed, activeDate, "2");
          setJoint2((prev) => (prev && prev.date === activeDate ? mergeDailyJointData(prev, safeCached) : safeCached));
        } catch (e) {}
      }
      const cachedFeed = localStorage.getItem(`kf_feed_inv_${activeMonth}`);
      if (cachedFeed) { try { setFeedInv(normalizeFeedInventoryData(JSON.parse(cachedFeed), getArabicMonthName(activeMonth))); } catch (e) {} }

      // Try fetching directly from local DB (SQLite / Server KV) for multi-device LAN sync for manager
      try {
        const dbEgg = await getEggSortingFromDb(activeDate);
        if (dbEgg) {
          const safe = normalizeEggSortingData(dbEgg, activeDate);
          setEggSorting((prev) => {
            if (!prev) return safe;
            if (safe.date && prev.date && safe.date !== activeDate && prev.date === activeDate) return prev;
            const prevTotal = countEggsInSorting(prev);
            const newTotal = countEggsInSorting(safe);
            if (prevTotal > 0 && newTotal === 0 && prev.date === activeDate) {
              return prev;
            }
            if ((prev?.version || 0) > (safe?.version || (dbEgg as any)?.version || 0) && prevTotal > 0) {
              return prev;
            }
            return safe;
          });
          if (countEggsInSorting(safe) > 0) {
            localStorage.setItem(`kf_egg_sorting_${activeDate}`, JSON.stringify(safe));
            localStorage.setItem("kf_egg_sorting", JSON.stringify(safe));
          }
        }
        const dbJ1 = await getJointReportFromDb(activeDate, "1");
        if (dbJ1) {
          const safe = normalizeDailyJointData(dbJ1, activeDate, "1");
          setJoint1((prev) => {
            const merged = mergeDailyJointData(prev, safe);
            try {
              localStorage.setItem(`kf_joint_1_${activeDate}`, JSON.stringify(merged));
            } catch (e) {}
            return merged;
          });
        }
        const dbJ2 = await getJointReportFromDb(activeDate, "2");
        if (dbJ2) {
          const safe = normalizeDailyJointData(dbJ2, activeDate, "2");
          setJoint2((prev) => {
            const merged = mergeDailyJointData(prev, safe);
            try {
              localStorage.setItem(`kf_joint_2_${activeDate}`, JSON.stringify(merged));
            } catch (e) {}
            return merged;
          });
        }
        const dbFeed = await getFeedInventoryFromDb(activeMonth);
        if (dbFeed) {
          const safe = normalizeFeedInventoryData(dbFeed, getArabicMonthName(activeMonth));
          setFeedInv(safe);
          localStorage.setItem(`kf_feed_inv_${activeMonth}`, JSON.stringify(safe));
        }
      } catch (e) {}
    };

    const handleEggDataUpdated = () => {
      const currentRole = appRoleRef.current;
      const currentTab = activeTabRef.current;
      const isWorkerActive = (currentRole && currentRole !== "manager" && currentRole !== "gateway") || currentTab === "worker_portals";
      if (isWorkerActive) {
        return;
      }

      const activeDate = currentDateRef.current;
      const cachedEgg = localStorage.getItem(`kf_egg_sorting_${activeDate}`) || localStorage.getItem(`kf_kv_egg_sorting_${activeDate}`);
      if (cachedEgg) {
        try {
          const parsed = JSON.parse(cachedEgg);
          const safeCached = normalizeEggSortingData(parsed, activeDate);
          setEggSorting((prev) => {
            if (!prev) return safeCached;
            const countEggs = (d: EggSortingData) => {
              if (!d) return 0;
              const h1 = Array.isArray(d.hall1) ? d.hall1 : [];
              const h2 = Array.isArray(d.hall2) ? d.hall2 : [];
              return [...h1, ...h2].reduce((s, r) => s + (Number(r?.red) || 0) + (Number(r?.pale) || 0) + (Number(r?.rough) || 0) + (Number(r?.broken) || 0) + (Number(r?.dirty) || 0) + (Number(r?.damaged) || 0), 0);
            };
            if (countEggs(prev) > 0 && countEggs(safeCached) === 0 && prev.date === activeDate) {
              return prev;
            }
            return safeCached;
          });
        } catch (e) {}
      }
      getEggSortingFromDb(activeDate).then((dbEgg) => {
        if (dbEgg) {
          const safe = normalizeEggSortingData(dbEgg, activeDate);
          setEggSorting((prev) => {
            if (!prev) return safe;
            if (safe.date && prev.date && safe.date !== activeDate && prev.date === activeDate) return prev;
            const prevTotal = countEggsInSorting(prev);
            const newTotal = countEggsInSorting(safe);
            if (prevTotal > 0 && newTotal === 0 && prev.date === activeDate) {
              return prev;
            }
            if ((prev?.version || 0) > (safe?.version || (dbEgg as any)?.version || 0) && prevTotal > 0) {
              return prev;
            }
            return safe;
          });
          if (countEggsInSorting(safe) > 0) {
            localStorage.setItem(`kf_egg_sorting_${activeDate}`, JSON.stringify(safe));
            localStorage.setItem("kf_egg_sorting", JSON.stringify(safe));
          }
        }
      }).catch(() => {});
    };

    const handleJointDataUpdated = () => {
      const currentRole = appRoleRef.current;
      const currentTab = activeTabRef.current;
      const isWorkerActive = (currentRole && currentRole !== "manager" && currentRole !== "gateway") || currentTab === "worker_portals";
      if (isWorkerActive) {
        return;
      }

      const activeDate = currentDateRef.current;
      const cachedJ1 = localStorage.getItem(`kf_joint_1_${activeDate}`) ||
                       localStorage.getItem(`kf_kv_joint_1_${activeDate}`);
      if (cachedJ1) {
        try {
          const parsed = JSON.parse(cachedJ1);
          const safeCached = normalizeDailyJointData(parsed, activeDate, "1");
          setJoint1((prev) => (prev && prev.date === activeDate ? mergeDailyJointData(prev, safeCached) : safeCached));
        } catch (e) {}
      }

      const cachedJ2 = localStorage.getItem(`kf_joint_2_${activeDate}`) ||
                       localStorage.getItem(`kf_kv_joint_2_${activeDate}`);
      if (cachedJ2) {
        try {
          const parsed = JSON.parse(cachedJ2);
          const safeCached = normalizeDailyJointData(parsed, activeDate, "2");
          setJoint2((prev) => (prev && prev.date === activeDate ? mergeDailyJointData(prev, safeCached) : safeCached));
        } catch (e) {}
      }

      getJointReportFromDb(activeDate, "1").then((dbJ1) => {
        if (dbJ1) {
          const safe = normalizeDailyJointData(dbJ1, activeDate, "1");
          setJoint1((prev) => {
            const merged = mergeDailyJointData(prev, safe);
            try {
              localStorage.setItem(`kf_joint_1_${activeDate}`, JSON.stringify(merged));
            } catch (e) {}
            return merged;
          });
        }
      }).catch(() => {});

      getJointReportFromDb(activeDate, "2").then((dbJ2) => {
        if (dbJ2) {
          const safe = normalizeDailyJointData(dbJ2, activeDate, "2");
          setJoint2((prev) => {
            const merged = mergeDailyJointData(prev, safe);
            try {
              localStorage.setItem(`kf_joint_2_${activeDate}`, JSON.stringify(merged));
            } catch (e) {}
            return merged;
          });
        }
      }).catch(() => {});
    };

    window.addEventListener("kf_data_updated", handleCustomDataUpdate);
    window.addEventListener("egg-data-updated", handleEggDataUpdated);
    window.addEventListener("joint-data-updated", handleJointDataUpdated);

    // Periodic light poll every 6 seconds to sync local DB updates for manager
    const localDbInterval = setInterval(() => {
      const currentRole = appRoleRef.current;
      const currentTab = activeTabRef.current;
      const isWorkerActive = (currentRole && currentRole !== "manager" && currentRole !== "gateway") || currentTab === "worker_portals";
      if (!isWorkerActive && currentRole === "manager") {
        handleCustomDataUpdate();
      }
    }, 6000);

    return () => {
      unsubEgg();
      unsubJoint1();
      unsubJoint2();
      unsubFeed();
      clearInterval(localDbInterval);
      window.removeEventListener("kf_data_updated", handleCustomDataUpdate);
      window.removeEventListener("egg-data-updated", handleEggDataUpdated);
      window.removeEventListener("joint-data-updated", handleJointDataUpdated);
    };
  }, [currentDate, currentMonthKey]);

  // Subscribe to real-time active date synchronization across manager and worker devices
  useEffect(() => {
    const unsubActiveDate = listenToActiveDate((remoteDate) => {
      if (remoteDate && remoteDate !== currentDate) {
        setCurrentDate(remoteDate);
      }
    });
    return () => unsubActiveDate();
  }, [currentDate]);

  // Subscribe to real-time system passwords
  useEffect(() => {
    const unsubPasswords = listenToSystemPasswords((updatedPasswords) => {
      if (updatedPasswords) {
        setSystemPasswords(updatedPasswords);
      }
    });
    const unsubReports = listenToAllPoultryReports((reports) => {
      setAllReports(reports);
    });

    const handleLocalUpdate = () => {
      try {
        const saved = localStorage.getItem("kf_system_passwords");
        if (saved) {
          setSystemPasswords({ ...DEFAULT_PASSWORDS, ...JSON.parse(saved) });
        }
      } catch (e) {}
    };

    window.addEventListener("storage", handleLocalUpdate);
    window.addEventListener("kf_passwords_updated", handleLocalUpdate as EventListener);

    return () => {
      unsubPasswords();
      unsubReports();
      window.removeEventListener("storage", handleLocalUpdate);
      window.removeEventListener("kf_passwords_updated", handleLocalUpdate as EventListener);
    };
  }, []);

  // Subscribe to real-time / polling fallback for Supabase Cloud Database (Anti-403)
  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    const pullFromSupabase = async () => {
      try {
        const eggData = await getEggSortingFromSupabase(currentDate);
        if (eggData) setEggSorting(normalizeEggSortingData(eggData, currentDate));

        const j1 = await getJointReportFromSupabase(currentDate, "1");
        if (j1) setJoint1(j1);

        const j2 = await getJointReportFromSupabase(currentDate, "2");
        if (j2) setJoint2(j2);

        const feedData = await getFeedInventoryFromSupabase();
        if (feedData) setFeedInv(feedData);

        const pws = await getPasswordsFromSupabase();
        if (pws) setSystemPasswords(pws);
      } catch (err) {
        console.error("Error pulling data from Supabase fallback:", err);
      }
    };

    // Pull immediately on start/date change
    pullFromSupabase();

    // Set up a 8-second interval for real-time manager updates
    const interval = setInterval(pullFromSupabase, 8000);
    return () => clearInterval(interval);
  }, [currentDate]);

  // Role and Gateway helpers
  const handleSelectRole = (role: string) => {
    setAppRole(role);
    localStorage.setItem("kf_remembered_role", role);
    if (role === "manager") {
      handleRefreshEggSorting();
      handleRefreshJointReports();
    } else if (role === "poultry_worker") {
      handleRefreshJointReports();
    } else if (role === "egg_worker") {
      handleRefreshEggSorting();
    }
  };

  const handleExitToGateway = () => {
    const sessionToken = localStorage.getItem("kf_session_token");
    setAppRole("gateway");
    localStorage.removeItem("kf_remembered_role");
    localStorage.removeItem("kf_session_token");
    fetch("/api/auth/logout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(sessionToken ? { "x-session-token": sessionToken } : {})
      }
    }).catch(() => {});
    setLoginPassword("");
    setLoginError("");
    setPinInput("");
    setPinError("");
    setSelectedRoleForPin(null);
    // Clear url query param to prevent lock-in
    const url = new URL(window.location.href);
    url.searchParams.delete("role");
    window.history.replaceState({}, "", url.toString());
  };

  const handleUnifiedLogin = async (e?: React.FormEvent, directEmail?: string, directPassword?: string) => {
    if (e) e.preventDefault();
    const emailToUse = (directEmail !== undefined ? directEmail : loginEmail).toString().trim();
    const passToUse = (directPassword !== undefined ? directPassword : loginPassword).toString().trim();

    if (!emailToUse) {
      setLoginError("يرجى إدخال البريد الإلكتروني أو اسم المستخدم المعتمد.");
      return;
    }
    if (!passToUse) {
      setLoginError("النظام محمي ومقفل! يرجى إدخال كلمة المرور السرية المعتمدة للمتابعة.");
      return;
    }

    setLoginLoading(true);
    setLoginError("");

    try {
      // 1. Authoritative Server-side login verification
      const resp = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailToUse, password: passToUse })
      });

      if (resp.ok) {
        const data = await resp.json();
        if (data && data.success && data.role) {
          if (data.sessionToken) {
            localStorage.setItem("kf_session_token", data.sessionToken);
          }
          localStorage.setItem("kf_remembered_email", emailToUse);
          handleSelectRole(data.role);
          setLoginPassword("");
          setLoginError("");
          setLoginLoading(false);
          return;
        }
      } else if (resp.status === 401 || resp.status === 400) {
        const data = await resp.json().catch(() => ({}));
        setLoginError(data.error || "البريد الإلكتروني أو كلمة المرور غير صحيحة.");
        setLoginLoading(false);
        return;
      }
    } catch (netErr) {
      setLoginError("تعذر الاتصال بخادم المصادقة. لا يمكن الدخول دون تحقق الخادم.");
    }
    setLoginLoading(false);
  };

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoleForPin) return;

    const enteredPin = (pinInput || "").toString().trim();
    if (!enteredPin) {
      setPinError("يرجى إدخال رمز الدخول السري.");
      return;
    }

    try {
      // 1. Authoritative Server-side verification and session token generation
      const resp = await fetch("/api/auth/verify-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: selectedRoleForPin, pin: enteredPin })
      });

      if (resp.ok) {
        const data = await resp.json();
        if (data && data.success && data.sessionToken) {
          localStorage.setItem("kf_session_token", data.sessionToken);
          handleSelectRole(selectedRoleForPin);
          setPinInput("");
          setPinError("");
          setSelectedRoleForPin(null);
          return;
        }
      } else if (resp.status === 401 || resp.status === 400) {
        const data = await resp.json().catch(() => ({}));
        setPinError(data.error || "رمز الدخول غير صحيح! يرجى التأكد من كلمة المرور وإعادة المحاولة.");
        return;
      }
    } catch (netErr) {
      setPinError("تعذر الاتصال بخادم المصادقة. لا يمكن الدخول دون تحقق الخادم.");
    }
  };

  // Auth operations
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const handleBypassLogin = (customToken?: string, customEmail?: string) => {
    const mockUser = {
      email: customEmail || "admin@kheirat.com",
      displayName: "مدير النظام (ربط مباشر)",
      uid: "direct_admin_user",
    } as User;
    const activeTok = customToken || "local_bypass_token";
    setCustomAccessToken(activeTok);
    setUser(mockUser);
    setToken(activeTok);
    setNeedsAuth(false);
    setAuthError(null);
  };

  const handleLogin = async () => {
    setIsAuthModalOpen(true);
  };

  const handleLogout = async () => {
    try {
      const sessionToken = localStorage.getItem("kf_session_token");
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(sessionToken ? { "x-session-token": sessionToken } : {})
        }
      }).catch(() => {});
      localStorage.removeItem("kf_session_token");
      await googleSignOut();
      setUser(null);
      setToken(null);
      setNeedsAuth(true);
      setSheetUrl(null);
      setLastSynced(null);
      localStorage.removeItem("kf_sheet_url");
      localStorage.removeItem("kf_last_synced");
    } catch (err) {
      console.error("Sign out failed:", err);
    }
  };

  // Google Sheets integration logic
  const handleSyncToSheets = async (customTitle?: string): Promise<string | null> => {
    const activeToken = token;
    if (!activeToken) {
      // Prompt login
      await handleLogin();
      return null;
    }

    setIsSyncing(true);
    try {
      const title = customTitle || `نظام إدارة دواجن خيرات الرافدين - تحديث ${eggSorting.date}`;
      
      // 1. Create a brand new Spreadsheet
      const sheetResult = await createPoultrySpreadsheet(activeToken, title);
      
      // 2. Format columns & set RTL direction
      await formatSheetsRTLAndGrid(activeToken, sheetResult.spreadsheetId, sheetResult.sheets);
      
      // 3. Populate data
      await populateSpreadsheetData(
        activeToken,
        sheetResult.spreadsheetId,
        sheetResult.sheets,
        eggSorting,
        joint1,
        joint2,
        feedInv
      );

      const generatedUrl = `https://docs.google.com/spreadsheets/d/${sheetResult.spreadsheetId}`;
      const nowStr = new Date().toLocaleTimeString("ar-SA") + " " + new Date().toLocaleDateString("ar-SA");

      setSheetUrl(generatedUrl);
      setLastSynced(nowStr);

      localStorage.setItem("kf_sheet_url", generatedUrl);
      localStorage.setItem("kf_last_synced", nowStr);

      setIsSyncing(false);
      return sheetResult.spreadsheetId;
    } catch (err: any) {
      console.error("Sync error:", err);
      setIsSyncing(false);
      const msg = err?.message || String(err);
      if (
        msg.includes("EXPIRED_OR_INVALID_GOOGLE_TOKEN") ||
        msg.includes("UNAUTHENTICATED") ||
        msg.includes("401") ||
        msg.includes("Invalid Credentials")
      ) {
        setToken(null);
        localStorage.removeItem("kf_google_access_token");
        setAuthError("انتهت صلاحية جلسة دخول غوغل (OAuth Access Token). يرجى الضغط أسفله لتسجيل الدخول المباشر وتجديد الرمز، أو يمكنك تحميل ملف Excel الملون مباشرة على جهازك.");
        setIsAuthModalOpen(true);
      }
      throw err;
    }
  };

  // Resets

  if (appRole === "gateway") {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-4 antialiased font-sans" style={{ direction: "rtl" }}>
        <div className="max-w-xl w-full space-y-6 my-6">
          
          {/* Logo & Brand Header */}
          <div className="text-center space-y-3">
            <div className="inline-flex bg-gradient-to-br from-amber-500/20 to-slate-900 p-3 rounded-3xl text-amber-400 border border-amber-500/30 shadow-xl shadow-amber-500/10">
              <AppLogo size="xl" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-black bg-gradient-to-l from-amber-400 via-amber-300 to-yellow-200 bg-clip-text text-transparent tracking-tight">
                مـشـروع دواجـن خـيـرات الـرافـديـن
              </h1>
              <p className="text-xs text-slate-400 max-w-md mx-auto font-medium leading-relaxed">
                بوابة تسجيل الدخول الموحدة لكادر الميدان والإدارة العامة للمزرعة
              </p>
            </div>
          </div>

          {/* Unified Login Card */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden backdrop-blur-md space-y-6">
            <div className="absolute top-0 right-0 w-40 h-40 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-40 h-40 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

            <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
              <div className="text-right">
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-amber-400" />
                  <span>تسجيل الدخول الموحد للبوابات</span>
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  أدخل بريدك الإلكتروني المعتمد وكلمة المرور لتوجيهك تلقائياً لبوابتك
                </p>
              </div>
              <div className="h-10 w-10 bg-slate-800 rounded-2xl flex items-center justify-center text-amber-400 border border-slate-700/60 shadow-inner">
                <KeyRound className="h-5 w-5" />
              </div>
            </div>

            {/* QR Scan Target Notification Banner */}
            {qrTargetInfo && (
              <div className="bg-gradient-to-r from-emerald-500/10 via-amber-500/10 to-emerald-500/10 border border-emerald-500/40 rounded-2xl p-4 flex items-center justify-between gap-3 text-right animate-fade-in shadow-md">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-xl shrink-0">
                    {qrTargetInfo.icon}
                  </div>
                  <div>
                    <div className="text-xs font-black text-white flex items-center gap-1.5">
                      <QrCode className="h-3.5 w-3.5 text-emerald-400" />
                      <span>تم مسح رمز QR بنجاح: {qrTargetInfo.label}</span>
                    </div>
                    <p className="text-[11px] text-emerald-300/80 font-medium mt-0.5">
                      النظام محمي ومقفل 🔒 - يرجى إدخال كلمة المرور السرية المعتمدة لحسابك للمتابعة والدخول
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-black bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-lg border border-emerald-500/30 shrink-0 hidden sm:inline-block">
                  دخول محمي 🔒
                </span>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleUnifiedLogin} className="space-y-4 text-right">
              {/* Email / Username Field */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 block">
                  البريد الإلكتروني أو اسم المستخدم:
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="مثال: admin@khairat.iq أو feed@khairat.iq"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-3 px-10 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all font-mono"
                    style={{ direction: "ltr", textAlign: "left" }}
                    autoComplete="username"
                  />
                  <Mail className="h-4 w-4 text-slate-500 absolute right-3.5 top-3.5 pointer-events-none" />
                </div>
              </div>

              {/* Password Field */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-300 block">
                    كلمة المرور السرية:
                  </label>
                  <span className="text-[10px] text-amber-400/90 font-bold flex items-center gap-1">
                    <Lock className="w-3 h-3 text-amber-400" />
                    <span>مطلوبة لحماية النظام</span>
                  </span>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-3 px-10 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all font-mono tracking-wider"
                    style={{ direction: "ltr", textAlign: "left" }}
                    autoComplete="current-password"
                  />
                  <Lock className="h-4 w-4 text-slate-500 absolute right-3.5 top-3.5 pointer-events-none" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3 top-3 text-slate-500 hover:text-slate-300 transition-colors p-0.5"
                    title={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Error Message */}
              {loginError && (
                <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-3 rounded-2xl text-xs font-bold flex items-center gap-2 animate-fade-in">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                  <span>{loginError}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loginLoading}
                className="w-full bg-gradient-to-l from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black py-3.5 px-4 rounded-2xl text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 active:scale-[0.99] cursor-pointer disabled:opacity-60"
              >
                {loginLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                    <span>جاري التحقق والدخول...</span>
                  </div>
                ) : (
                  <>
                    <LogIn className="h-4 w-4" />
                    <span>تسجيل الدخول</span>
                  </>
                )}
              </button>
            </form>

            {/* Quick Access Account Selectors (Click to select email, requires password entry) */}
            <div className="border-t border-slate-800/80 pt-4 space-y-3">
              <div className="flex items-center justify-between text-[11px] text-slate-400 font-bold">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                  <span>الحسابات المعتمدة لأقسام المزرعة:</span>
                </span>
                <span className="text-[10px] text-slate-500">(اضغط لتحديد البريد ثم أدخل كلمة المرور)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-right">
                {/* Manager Chip */}
                <button
                  type="button"
                  onClick={() => {
                    setLoginEmail(systemPasswords.manager_email || "admin@khairat.iq");
                    setLoginPassword("");
                    setLoginError("");
                  }}
                  className="bg-slate-950/70 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/40 p-2.5 rounded-2xl text-right transition-all flex items-center justify-between group cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-base">👑</span>
                    <div>
                      <div className="text-xs font-black text-white group-hover:text-amber-400 transition-colors">لوحة الإدارة الرئيسية</div>
                      <div className="text-[10px] text-slate-400 font-mono">{systemPasswords.manager_email || "admin@khairat.iq"}</div>
                    </div>
                  </div>
                  <span className="text-[10px] bg-slate-900 text-amber-400/90 px-2 py-0.5 rounded-lg border border-slate-800 font-mono flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5 text-amber-400" />
                    <span>محمي</span>
                  </span>
                </button>

                {/* Feed Worker Chip */}
                <button
                  type="button"
                  onClick={() => {
                    setLoginEmail(systemPasswords.feed_worker_email || "feed@khairat.iq");
                    setLoginPassword("");
                    setLoginError("");
                  }}
                  className="bg-slate-950/70 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/40 p-2.5 rounded-2xl text-right transition-all flex items-center justify-between group cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-base">🌾</span>
                    <div>
                      <div className="text-xs font-black text-white group-hover:text-cyan-400 transition-colors">معمل وصوامع الأعلاف</div>
                      <div className="text-[10px] text-slate-400 font-mono">{systemPasswords.feed_worker_email || "feed@khairat.iq"}</div>
                    </div>
                  </div>
                  <span className="text-[10px] bg-slate-900 text-cyan-400/90 px-2 py-0.5 rounded-lg border border-slate-800 font-mono flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5 text-cyan-400" />
                    <span>محمي</span>
                  </span>
                </button>

                {/* Poultry Worker Chip */}
                <button
                  type="button"
                  onClick={() => {
                    setLoginEmail(systemPasswords.poultry_worker_email || "poultry@khairat.iq");
                    setLoginPassword("");
                    setLoginError("");
                  }}
                  className="bg-slate-950/70 hover:bg-slate-800 border border-slate-800 hover:border-teal-500/40 p-2.5 rounded-2xl text-right transition-all flex items-center justify-between group cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-base">🐔</span>
                    <div>
                      <div className="text-xs font-black text-white group-hover:text-teal-400 transition-colors">قاعات الطير والرعاية</div>
                      <div className="text-[10px] text-slate-400 font-mono">{systemPasswords.poultry_worker_email || "poultry@khairat.iq"}</div>
                    </div>
                  </div>
                  <span className="text-[10px] bg-slate-900 text-teal-400/90 px-2 py-0.5 rounded-lg border border-slate-800 font-mono flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5 text-teal-400" />
                    <span>محمي</span>
                  </span>
                </button>

                {/* Egg Worker Chip */}
                <button
                  type="button"
                  onClick={() => {
                    setLoginEmail(systemPasswords.egg_worker_email || "egg@khairat.iq");
                    setLoginPassword("");
                    setLoginError("");
                  }}
                  className="bg-slate-950/70 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/40 p-2.5 rounded-2xl text-right transition-all flex items-center justify-between group cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-base">🥚</span>
                    <div>
                      <div className="text-xs font-black text-white group-hover:text-emerald-400 transition-colors">فرز وتصنيف طبق البيض</div>
                      <div className="text-[10px] text-slate-400 font-mono">{systemPasswords.egg_worker_email || "egg@khairat.iq"}</div>
                    </div>
                  </div>
                  <span className="text-[10px] bg-slate-900 text-emerald-400/90 px-2 py-0.5 rounded-lg border border-slate-800 font-mono flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5 text-emerald-400" />
                    <span>محمي</span>
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (appRole === "egg_worker" || appRole === "poultry_worker" || appRole === "feed_worker") {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col antialiased" style={{ direction: "rtl" }}>
        {/* Standalone Worker Portal Header */}
        <header className="bg-slate-950 border-b border-slate-800/60 py-4 px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AppLogo size="md" />
            <div className="text-right">
              <h1 className="text-sm font-black text-white">مشروع دواجن خيرات الرافدين</h1>
              <p className="text-[10px] text-slate-400">البوابة المباشرة والمحمية لإدخال البيانات للعمال</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="hidden sm:inline-block text-[10px] bg-slate-800 text-slate-300 px-3 py-1.5 rounded-xl font-mono">
              التاريخ: {todayStr}
            </span>
            <button
              onClick={handleExitToGateway}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-rose-950/30 text-slate-300 hover:text-red-400 px-3.5 py-2 rounded-xl text-xs font-black border border-slate-700/60 transition-all cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>↩ تسجيل الخروج للرئيسية</span>
            </button>
          </div>
        </header>

        <main className="flex-grow w-full max-w-5xl mx-auto px-2 sm:px-4 py-3 sm:py-6">
          <WorkerPortals
            currentDate={currentDate}
            onDateChange={handleDateChange}
            eggSorting={eggSorting}
            setEggSorting={setEggSorting}
            joint1={joint1}
            setJoint1={setJoint1}
            joint2={joint2}
            setJoint2={setJoint2}
            feedInv={feedInv}
            setFeedInv={setFeedInv}
            initialRole={appRole as any}
            standalone={true}
            layoutDensity={layoutDensity}
          />
        </main>

        <footer className="bg-slate-950 border-t border-slate-900 py-4 text-center text-[10px] text-slate-500">
          بوابة العمال الإلكترونية © {new Date().getFullYear()} - مشروع دواجن خيرات الرافدين
        </footer>
      </div>
    );
  }

  const handleRestoreData = async (data: any) => {
    try {
      // 1. Sync full payload to backend SQLite
      const restoreResponse = await fetch("/api/db/restore-data", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ data })
      });
      if (!restoreResponse.ok) {
        const errorBody = await restoreResponse.json().catch(() => ({}));
        throw new Error(errorBody.error || `فشل استعادة البيانات (HTTP ${restoreResponse.status})`);
      }

      // 2. Restore all historical records if present in the backup
      if (Array.isArray(data.allRecords)) {
        for (const item of data.allRecords) {
          if (item && item.key) {
            try {
              const valStr = typeof item.value === "string" ? item.value : JSON.stringify(item.value);
              localStorage.setItem(item.key, valStr);
              if (!item.key.startsWith("kf_kv_")) {
                localStorage.setItem(`kf_kv_${item.key.replace(/^kf_/, "")}`, valStr);
              }
            } catch (e) {}
          }
        }
      }

      // 3. Restore egg sorting with date key and current key
      if (data.eggSorting) {
        const d = data.eggSorting.date || currentDate;
        const safe = normalizeEggSortingData(data.eggSorting, d);
        setEggSorting(safe);
        localStorage.setItem(`kf_egg_sorting_${d}`, JSON.stringify(safe));
        localStorage.setItem(`kf_kv_egg_sorting_${d}`, JSON.stringify(safe));
        localStorage.setItem("kf_egg_sorting", JSON.stringify(safe));
        await saveEggSortingToDb(safe).catch(console.error);
      }

      // 4. Restore Hall 1 joint report with date keys
      if (data.joint1) {
        const d = data.joint1.date || currentDate;
        setJoint1(data.joint1);
        localStorage.setItem(`kf_joint_1_${d}`, JSON.stringify(data.joint1));
        localStorage.setItem(`kf_joint_${d}_1`, JSON.stringify(data.joint1));
        localStorage.setItem(`kf_kv_joint_1_${d}`, JSON.stringify(data.joint1));
        localStorage.setItem("kf_joint_1", JSON.stringify(data.joint1));
        await saveJointReportToDb(data.joint1).catch(console.error);
      }

      // 5. Restore Hall 2 joint report with date keys
      if (data.joint2) {
        const d = data.joint2.date || currentDate;
        setJoint2(data.joint2);
        localStorage.setItem(`kf_joint_2_${d}`, JSON.stringify(data.joint2));
        localStorage.setItem(`kf_joint_${d}_2`, JSON.stringify(data.joint2));
        localStorage.setItem(`kf_kv_joint_2_${d}`, JSON.stringify(data.joint2));
        localStorage.setItem("kf_joint_2", JSON.stringify(data.joint2));
        await saveJointReportToDb(data.joint2).catch(console.error);
      }

      // 6. Restore Feed Inventory
      if (data.feedInv) {
        setFeedInv(data.feedInv);
        localStorage.setItem("kf_feed_inv", JSON.stringify(data.feedInv));
        await saveFeedInventoryToDb(data.feedInv).catch(console.error);
      }

      // 7. Restore Passwords
      if (data.systemPasswords) {
        setSystemPasswords(data.systemPasswords);
        await saveSystemPasswords(data.systemPasswords).catch(console.error);
      }

      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new Event("kf_data_updated"));
    } catch (err) {
      console.error("Error restoring data:", err);
      throw err;
    }
  };

  const handleMasterReset = async () => {
    // Professional Comprehensive System Factory Reset across ALL days, history and baselines
    try {
      // 0. Reset persistent flock baselines back to defaults
      resetFlockBaselines();

      // 1. Clear SQLite, submissions and uploaded media through the authenticated endpoint.
      if (electronBridge.clearAllSubmissionsAndMedia) {
        const resetResult = await electronBridge.clearAllSubmissionsAndMedia();
        if (!resetResult.success) throw new Error(resetResult.error || "فشل التصفير على الخادم");
      } else {
        throw new Error("مسار التصفير المحلي غير متاح");
      }

      // 2. Delete all poultry reports across ALL dates from Firestore
      await deleteAllPoultryReportsFromDb().catch(console.error);

      // 4. Clear system notifications & emergency SOS alarms from Firestore
      await clearAllNotificationsInDb().catch(console.error);
      await clearSosEmergencyInDb().catch(console.error);

      // Also explicitly delete active date documents in Firestore
      const activeDate = currentDate;
      await deleteReportById(`${activeDate}_egg_sorting`).catch(() => {});
      await deleteReportById(`${activeDate}_joint1`).catch(() => {});
      await deleteReportById(`${activeDate}_joint2`).catch(() => {});

      // Reset internal notification & alarm states immediately
      setAppNotifications([]);
      setEmergencySos(null);
      setGlobalBiosecurityAlarm(null);

      // 2. Clear ALL localStorage data keys starting with "kf_", "khairat_", or media/gallery keys, EXCEPT system configuration & passwords
      const keysToRemove: string[] = [];
      const protectedKeys = [
        "kf_system_passwords",
        "kf_registered_fp",
        "kf_device_fingerprint",
        "kf_layout_density",
        "kf_app_theme",
        "kf_manual_local_ip"
      ];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (
          key &&
          !protectedKeys.includes(key) &&
          (key.startsWith("kf_") ||
            key.startsWith("khairat_") ||
            key.includes("media") ||
            key.includes("gallery") ||
            key.includes("submission") ||
            key.includes("photo") ||
            key.includes("image"))
        ) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => localStorage.removeItem(key));
      localStorage.removeItem("khairat_deleted_gallery_ids");
      localStorage.removeItem("kf_remembered_role");
      // The server and localStorage are now empty; discard stale values that
      // may still be held by db.ts memory/query caches from before the reset.
      clearDatabaseReadCaches();

      // Ensure passwords remain clean and valid
      const cleanPws = sanitizePasswords(systemPasswords);
      setSystemPasswords(cleanPws);
      await saveSystemPasswords(cleanPws).catch(console.error);

      // Reset navigation state to gateway
      setAppRole("gateway");
      setSelectedRoleForPin(null);
      setPinInput("");
      setPinError("");

      // 3. Prepare zeroed-out templates
      const activeMonth = currentMonthKey;
      const monthName = getArabicMonthName(activeMonth);
      const FLOORS = ["السادس", "الخامس", "الرابع", "الثالث", "الثاني", "الأول"];

      const zeroedEgg: EggSortingData = {
        date: activeDate,
        hall1: FLOORS.map(floor => ({ floor, red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 })),
        hall2: FLOORS.map(floor => ({ floor, red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 }))
      };

      const zeroedJoint1: DailyJointData = {
        date: activeDate,
        farmId: "1",
        ageDays: 0,
        ageWeeks: 0,
        birdsStart: 0,
        deaths: 0,
        birdsEnd: 0,
        feedConsumed: 0,
        waterConsumed: 0,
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

      const zeroedJoint2: DailyJointData = {
        date: activeDate,
        farmId: "2",
        ageDays: 0,
        ageWeeks: 0,
        birdsStart: 0,
        deaths: 0,
        birdsEnd: 0,
        feedConsumed: 0,
        waterConsumed: 0,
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

      const zeroedFeed: FeedInventoryData = {
        monthName,
        siloCornInitial: 0,
        siloSoyaInitial: 0,
        siloLimestoneInitial: 0,
        usages: Array.from({ length: 31 }, (_, i) => ({
          day: i + 1,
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
        }))
      };

      // 4. Update local state
      setAllReports([]);
      setEggSorting(zeroedEgg);
      setJoint1(zeroedJoint1);
      setJoint2(zeroedJoint2);
      setFeedInv(zeroedFeed);

      // Do not save zeroed records again: the factory reset above deliberately
      // leaves SQLite, submissions, media and reports empty. The in-memory
      // templates are only used until the reload below and must not recreate data.

      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("kf_notifications_updated"));
        window.dispatchEvent(new Event("kf_weather_reset"));
      }

      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err) {
      console.error("Factory Reset error:", err);
      throw err;
    }
  };

  // Helper to compute dynamic grand total of egg sorting data
  const getEggSortingGrandTotal = () => {
    const hall1 = Array.isArray(eggSorting?.hall1) ? eggSorting.hall1 : [];
    const hall2 = Array.isArray(eggSorting?.hall2) ? eggSorting.hall2 : [];
    const sum1 = hall1.reduce(
      (sum, row) =>
        sum +
        ((Number(row?.red) || 0) +
          (Number(row?.pale) || 0) +
          (Number(row?.rough) || 0) +
          (Number(row?.broken) || 0) +
          (Number(row?.dirty) || 0) +
          (Number(row?.damaged) || 0)),
      0
    );
    const sum2 = hall2.reduce(
      (sum, row) =>
        sum +
        ((Number(row?.red) || 0) +
          (Number(row?.pale) || 0) +
          (Number(row?.rough) || 0) +
          (Number(row?.broken) || 0) +
          (Number(row?.dirty) || 0) +
          (Number(row?.damaged) || 0)),
      0
    );
    return sum1 + sum2;
  };

  if (appRole === "manager" && !isDeviceAuthorized) {
    // Check if there is NO registered fingerprint yet, then we can show the onboarding registration view
    const isOnboarding = !registeredFp;

    const handleRegisterDevice = async () => {
      try {
        const { electronBridge } = await import("./lib/electronBridge");
        if (electronBridge.saveRegisteredFingerprint) {
          await electronBridge.saveRegisteredFingerprint(deviceFingerprint);
          setRegisteredFp(deviceFingerprint);
          setIsDeviceAuthorized(true);
          setDeviceRegError("");
        }
      } catch (e: any) {
        setDeviceRegError("فشل في تسجيل هذا اللابتوب. يرجى المحاولة لاحقاً.");
      }
    };

    const handleReauthorizeWithPasscode = async (e: React.FormEvent) => {
      e.preventDefault();
      const cleanPws = sanitizePasswords(systemPasswords);
      const managerCorrectPin = cleanPws.manager;
      if (regPasscode.trim() === managerCorrectPin) {
        // Success, register this device!
        await handleRegisterDevice();
      } else {
        setDeviceRegError("رمز مرور الإدارة غير صحيح! لا يمكن ترخيص هذا الجهاز.");
      }
    };

    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-4 antialiased font-sans" style={{ direction: "rtl" }}>
        <div className="max-w-xl w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden space-y-6">
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-3xl" />
          
          <div className="text-center space-y-3 relative">
            <div className="inline-flex bg-slate-800 p-4 rounded-3xl border border-slate-700/50 shadow-md">
              <ShieldAlert className="h-10 w-10 text-amber-500 animate-pulse" />
            </div>
            <h2 className="text-2xl font-black text-white">
              {isOnboarding ? "خطوة أخيرة: ترخيص لابتوب المشروع المعتمد" : "⚠️ جهاز غير مصرح له كـ لابتوب المشروع"}
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed px-4">
              {isOnboarding 
                ? "لتفعيل الحماية الفائقة ومنع فتح الإدارة من أي أجهزة مجهولة على شبكة الواي فاي، يجب تسجيل هذا الكمبيوتر كاللابتوب الرسمي الأساسي للإدارة."
                : "لأسباب أمنية ولحماية خصوصية بيانات مشروع دواجن خيرات الرافدين، لا يمكن الدخول للوحة التحكم الإدارية إلا من خلال لابتوب المشروع المعتمد."}
            </p>
          </div>

          <div className="bg-slate-950/60 rounded-2xl p-5 border border-slate-800/80 space-y-3 text-right">
            <h4 className="text-xs font-black text-amber-400">البصمة الرقمية الفنية لهذا الجهاز:</h4>
            <div className="bg-slate-950 px-4 py-2.5 rounded-xl text-center text-xs font-mono select-all text-slate-300 border border-slate-800 break-all text-ellipsis overflow-hidden">
              {deviceFingerprint}
            </div>
            {!isOnboarding && registeredFp && (
              <>
                <h4 className="text-xs font-black text-slate-500 mt-2">البصمة المسجلة لـ لابتوب المشروع الحالي:</h4>
                <div className="bg-slate-950/40 px-4 py-2.5 rounded-xl text-center text-xs font-mono text-slate-500 border border-slate-900/60 break-all text-ellipsis overflow-hidden">
                  {registeredFp}
                </div>
              </>
            )}
          </div>

          {isOnboarding ? (
            <div className="space-y-3">
              <button
                onClick={handleRegisterDevice}
                className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-black py-3.5 px-4 rounded-2xl text-xs transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-500/10 active:scale-[0.98] cursor-pointer"
              >
                <span>تسجيل هذا اللابتوب وتفعيله كجهاز الإدارة الرسمي الوحيد 💻</span>
              </button>
              
              <button
                onClick={handleExitToGateway}
                className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-3 px-4 rounded-2xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>العودة للبوابة الرئيسية</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleReauthorizeWithPasscode} className="space-y-4 text-right">
              <div className="space-y-2">
                <label className="text-xs text-slate-400 block font-bold">
                  إذا كان هذا هو لابتوب المشروع وقمت بتحديث المتصفح، يرجى إدخال رمز مرور الإدارة (Master Passcode) لإعادة ترخيص هذا الجهاز:
                </label>
                <input
                  type="password"
                  placeholder="••••"
                  value={regPasscode}
                  onChange={(e) => setRegPasscode(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-3.5 px-4 text-center font-bold font-mono tracking-widest text-lg text-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all"
                />
              </div>

              {deviceRegError && (
                <p className="text-xs text-rose-400 font-bold bg-rose-500/10 p-3 rounded-2xl text-center border border-rose-500/20">
                  {deviceRegError}
                </p>
              )}

              <button
                type="submit"
                className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-black py-3.5 px-4 rounded-2xl text-xs transition-all cursor-pointer"
              >
                تأكيد ترخيص الجهاز وإتاحة الدخول 🔑
              </button>
            </form>
          )}

          <button
            onClick={handleExitToGateway}
            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-3 px-4 rounded-2xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>العودة لبوابة العمال والشبكة المحلية</span>
          </button>
        </div>
      </div>
    );
  }

  const currentTabTheme = {
    dashboard: {
      name: "المؤشرات والرسوم البيانات والتحليلات",
      pageBgDark: "bg-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-950/70 via-slate-950 to-slate-950 text-amber-50",
      pageBgLight: "bg-amber-50/80 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-100/90 via-amber-50/40 to-slate-50 text-slate-900",
      badgeDark: "bg-amber-500/20 text-amber-300 border-amber-500/40",
      badgeLight: "bg-amber-100 text-amber-900 border-amber-300 font-black",
      contentBorderDark: "border-amber-500/40 shadow-amber-950/30",
      contentBorderLight: "border-amber-300/80 shadow-amber-900/10",
      contentGlowBgDark: "bg-gradient-to-b from-amber-950/30 via-slate-900/90 to-slate-950",
      contentGlowBgLight: "bg-gradient-to-b from-amber-50/90 via-white to-amber-50/50 text-slate-900 shadow-xl",
      topBarGradient: "from-amber-500 via-orange-400 to-yellow-500",
    },
    notifications: {
      name: "مركز الإشعارات والتنبيهات الميدانية الحية",
      pageBgDark: "bg-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-950/70 via-slate-950 to-slate-950 text-amber-50",
      pageBgLight: "bg-amber-50/80 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-100/90 via-amber-50/40 to-slate-50 text-slate-900",
      badgeDark: "bg-amber-500/20 text-amber-300 border-amber-500/40",
      badgeLight: "bg-amber-100 text-amber-900 border-amber-300 font-black",
      contentBorderDark: "border-amber-500/40 shadow-amber-950/30",
      contentBorderLight: "border-amber-300/80 shadow-amber-900/10",
      contentGlowBgDark: "bg-gradient-to-b from-amber-950/30 via-slate-900/90 to-slate-950",
      contentGlowBgLight: "bg-gradient-to-b from-amber-50/90 via-white to-amber-50/50 text-slate-900 shadow-xl",
      topBarGradient: "from-amber-500 via-orange-400 to-yellow-500",
    },
    biosecurity_alarms: {
      name: "عتبات الإنذار والأمن الحيوية والإنذارات",
      pageBgDark: "bg-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-rose-950/70 via-slate-950 to-slate-950 text-rose-50",
      pageBgLight: "bg-rose-50/80 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-rose-100/90 via-rose-50/40 to-slate-50 text-slate-900",
      badgeDark: "bg-rose-500/20 text-rose-300 border-rose-500/40",
      badgeLight: "bg-rose-100 text-rose-900 border-rose-300 font-black",
      contentBorderDark: "border-rose-500/40 shadow-rose-950/30",
      contentBorderLight: "border-rose-300/80 shadow-rose-900/10",
      contentGlowBgDark: "bg-gradient-to-b from-rose-950/30 via-slate-900/90 to-slate-950",
      contentGlowBgLight: "bg-gradient-to-b from-rose-50/90 via-white to-rose-50/50 text-slate-900 shadow-xl",
      topBarGradient: "from-rose-500 via-red-500 to-amber-400",
    },
    gallery: {
      name: "معرض الصور والتوثيق الميداني",
      pageBgDark: "bg-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-950/70 via-slate-950 to-slate-950 text-purple-50",
      pageBgLight: "bg-purple-50/80 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-100/90 via-purple-50/40 to-slate-50 text-slate-900",
      badgeDark: "bg-purple-500/20 text-purple-300 border-purple-500/40",
      badgeLight: "bg-purple-100 text-purple-900 border-purple-300 font-black",
      contentBorderDark: "border-purple-500/40 shadow-purple-950/30",
      contentBorderLight: "border-purple-300/80 shadow-purple-900/10",
      contentGlowBgDark: "bg-gradient-to-b from-purple-950/30 via-slate-900/90 to-slate-950",
      contentGlowBgLight: "bg-gradient-to-b from-purple-50/90 via-white to-purple-50/50 text-slate-900 shadow-xl",
      topBarGradient: "from-purple-500 via-fuchsia-500 to-pink-400",
    },
    worker_portals: {
      name: "بوابات مدخلات وسجلات العمال",
      pageBgDark: "bg-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-950/70 via-slate-950 to-slate-950 text-cyan-50",
      pageBgLight: "bg-cyan-50/80 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-100/90 via-cyan-50/40 to-slate-50 text-slate-900",
      badgeDark: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40",
      badgeLight: "bg-cyan-100 text-cyan-900 border-cyan-300 font-black",
      contentBorderDark: "border-cyan-500/40 shadow-cyan-950/30",
      contentBorderLight: "border-cyan-300/80 shadow-cyan-900/10",
      contentGlowBgDark: "bg-gradient-to-b from-cyan-950/30 via-slate-900/90 to-slate-950",
      contentGlowBgLight: "bg-gradient-to-b from-cyan-50/90 via-white to-cyan-50/50 text-slate-900 shadow-xl",
      topBarGradient: "from-cyan-500 via-teal-400 to-sky-400",
    },
    egg: {
      name: "فرز وتصنيف البيض اليومي القاعات 1 و 2",
      pageBgDark: "bg-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-950/70 via-slate-950 to-slate-950 text-emerald-50",
      pageBgLight: "bg-emerald-50/80 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-100/90 via-emerald-50/40 to-slate-50 text-slate-900",
      badgeDark: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
      badgeLight: "bg-emerald-100 text-emerald-900 border-emerald-300 font-black",
      contentBorderDark: "border-emerald-500/40 shadow-emerald-950/30",
      contentBorderLight: "border-emerald-300/80 shadow-emerald-900/10",
      contentGlowBgDark: "bg-gradient-to-b from-emerald-950/30 via-slate-900/90 to-slate-950",
      contentGlowBgLight: "bg-gradient-to-b from-emerald-50/90 via-white to-emerald-50/50 text-slate-900 shadow-xl",
      topBarGradient: "from-emerald-500 via-teal-500 to-lime-400",
    },
    joint: {
      name: "التقرير اليومي المشترك - حركة القاعات",
      pageBgDark: "bg-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-950/70 via-slate-950 to-slate-950 text-blue-50",
      pageBgLight: "bg-blue-50/80 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-100/90 via-blue-50/40 to-slate-50 text-slate-900",
      badgeDark: "bg-blue-500/20 text-blue-300 border-blue-500/40",
      badgeLight: "bg-blue-100 text-blue-900 border-blue-300 font-black",
      contentBorderDark: "border-blue-500/40 shadow-blue-950/30",
      contentBorderLight: "border-blue-300/80 shadow-blue-900/10",
      contentGlowBgDark: "bg-gradient-to-b from-blue-950/30 via-slate-900/90 to-slate-950",
      contentGlowBgLight: "bg-gradient-to-b from-blue-50/90 via-white to-blue-50/50 text-slate-900 shadow-xl",
      topBarGradient: "from-blue-500 via-indigo-500 to-cyan-400",
    },
    feed: {
      name: "سجل ومخزون الأعلاف والمكونات الخامات",
      pageBgDark: "bg-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-yellow-950/70 via-slate-950 to-slate-950 text-yellow-50",
      pageBgLight: "bg-yellow-50/80 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-yellow-100/90 via-yellow-50/40 to-slate-50 text-slate-900",
      badgeDark: "bg-yellow-500/20 text-yellow-300 border-yellow-500/40",
      badgeLight: "bg-yellow-100 text-yellow-900 border-yellow-300 font-black",
      contentBorderDark: "border-yellow-500/40 shadow-yellow-950/30",
      contentBorderLight: "border-yellow-300/80 shadow-yellow-900/10",
      contentGlowBgDark: "bg-gradient-to-b from-yellow-950/30 via-slate-900/90 to-slate-950",
      contentGlowBgLight: "bg-gradient-to-b from-yellow-50/90 via-white to-yellow-50/50 text-slate-900 shadow-xl",
      topBarGradient: "from-yellow-500 via-amber-400 to-orange-400",
    },
    treatments: {
      name: "مخزن العلاجات والجرعات للقاعتين",
      pageBgDark: "bg-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-violet-950/70 via-slate-950 to-slate-950 text-violet-50",
      pageBgLight: "bg-violet-50/80 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-violet-100/90 via-violet-50/40 to-slate-50 text-slate-900",
      badgeDark: "bg-violet-500/20 text-violet-300 border-violet-500/40",
      badgeLight: "bg-violet-100 text-violet-900 border-violet-300 font-black",
      contentBorderDark: "border-violet-500/40 shadow-violet-950/30",
      contentBorderLight: "border-violet-300/80 shadow-violet-900/10",
      contentGlowBgDark: "bg-gradient-to-b from-violet-950/30 via-slate-900/90 to-slate-950",
      contentGlowBgLight: "bg-gradient-to-b from-violet-50/90 via-white to-violet-50/50 text-slate-900 shadow-xl",
      topBarGradient: "from-violet-500 via-fuchsia-500 to-purple-400",
    },
    reports_export: {
      name: "تصدير طباعة التقارير الملونة Excel/PDF",
      pageBgDark: "bg-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-lime-950/70 via-slate-950 to-slate-950 text-lime-50",
      pageBgLight: "bg-lime-50/80 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-lime-100/90 via-lime-50/40 to-slate-50 text-slate-900",
      badgeDark: "bg-lime-500/20 text-lime-300 border-lime-500/40",
      badgeLight: "bg-lime-100 text-lime-900 border-lime-300 font-black",
      contentBorderDark: "border-lime-500/40 shadow-lime-950/30",
      contentBorderLight: "border-lime-300/80 shadow-lime-900/10",
      contentGlowBgDark: "bg-gradient-to-b from-lime-950/30 via-slate-900/90 to-slate-950",
      contentGlowBgLight: "bg-gradient-to-b from-lime-50/90 via-white to-lime-50/50 text-slate-900 shadow-xl",
      topBarGradient: "from-lime-500 via-emerald-400 to-yellow-400",
    },
    settings: {
      name: "الإعدادات العامة والأمان والمزامنة",
      pageBgDark: "bg-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/70 via-slate-950 to-slate-950 text-indigo-50",
      pageBgLight: "bg-indigo-50/80 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-100/90 via-indigo-50/40 to-slate-50 text-slate-900",
      badgeDark: "bg-indigo-500/20 text-indigo-300 border-indigo-500/40",
      badgeLight: "bg-indigo-100 text-indigo-900 border-indigo-300 font-black",
      contentBorderDark: "border-indigo-500/40 shadow-indigo-950/30",
      contentBorderLight: "border-indigo-300/80 shadow-indigo-900/10",
      contentGlowBgDark: "bg-gradient-to-b from-indigo-950/30 via-slate-900/90 to-slate-950",
      contentGlowBgLight: "bg-gradient-to-b from-indigo-50/90 via-white to-indigo-50/50 text-slate-900 shadow-xl",
      topBarGradient: "from-indigo-500 via-purple-500 to-slate-400",
    },
  }[activeTab] || {
    name: "المؤشرات والرسوم البيانات والتحليلات",
    pageBgDark: "bg-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-950/70 via-slate-950 to-slate-950 text-amber-50",
    pageBgLight: "bg-amber-50/80 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-100/90 via-amber-50/40 to-slate-50 text-slate-900",
    badgeDark: "bg-amber-500/20 text-amber-300 border-amber-500/40",
    badgeLight: "bg-amber-100 text-amber-900 border-amber-300 font-black",
    contentBorderDark: "border-amber-500/40 shadow-amber-950/30",
    contentBorderLight: "border-amber-300/80 shadow-amber-900/10",
    contentGlowBgDark: "bg-gradient-to-b from-amber-950/30 via-slate-900/90 to-slate-950",
    contentGlowBgLight: "bg-gradient-to-b from-amber-50/90 via-white to-amber-50/50 text-slate-900 shadow-xl",
    topBarGradient: "from-amber-500 via-orange-400 to-yellow-500",
  };

  return (
    <>
      <div className={`min-h-screen transition-all duration-500 flex flex-col antialiased pb-10 ${isDarkMode ? currentTabTheme.pageBgDark : currentTabTheme.pageBgLight}`} style={{ direction: "rtl" }}>
      {/* Skip to Main Content Link for Screen Readers and Keyboard Navigation */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:right-4 focus:z-[9999] focus:px-4 focus:py-2.5 focus:bg-amber-500 focus:text-slate-950 focus:font-black focus:rounded-xl shadow-2xl border border-amber-300"
      >
        الانتقال إلى المحتوى الرئيسي
      </a>

      {/* Global ARIA Live Region for Screen Reader Announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {syncAlertToast && `إشعار جديد: ${syncAlertToast}`}
        {globalBiosecurityAlarm && !globalBiosecurityAlarm.isIgnored && `تنبيه أمن حيوي: ${globalBiosecurityAlarm.message}`}
        {emergencySos && `إنذار طوارئ من ${emergencySos.senderName}: ${emergencySos.reason}`}
      </div>

      <CustomTitlebar
        onOpenDesktopDownload={() => setIsDesktopDownloadOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
        setActiveTab={setActiveTab}
        onQuickSave={handleQuickDesktopBackup}
      />
      {/* Floating Stacked Notification Cards (iOS / macOS Stack Video Style) */}
      <StackedNotificationPopup
        notifications={appNotifications}
        onNavigateToTab={handleSetActiveTab}
        onMarkRead={(id) => markNotificationAsReadInDb(id)}
        onClearAll={() => {
          // Mark all active notifications as read to dismiss floating popups,
          // while PRESERVING all notification records & history completely inside "خانة الإشعارات" (NotificationCenter)!
          setAppNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
          markAllNotificationsAsReadInDb().catch(console.error);
        }}
      />

      <Header
        user={user}
        needsAuth={needsAuth}
        onLogin={handleLogin}
        onLogout={handleLogout}
        onGoogleSuccess={(u, t) => {
          setUser(u);
          setToken(t);
          setNeedsAuth(false);
          setAuthError(null);
        }}
        isLoggingIn={isLoggingIn}
        activeTab={activeTab}
        setActiveTab={handleSetActiveTab}
        isSyncing={isSyncing}
        onSync={() => handleSyncToSheets()}
        sheetUrl={sheetUrl}
        onOpenDesktopDownload={() => setIsDesktopDownloadOpen(true)}
        layoutDensity={layoutDensity}
        onToggleDensity={handleToggleDensity}
        unreadCounts={unreadCounts}
        notificationsCount={unreadCounts.notifications}
        onPlayTestLoudSound={() => playLoudWorkerAlertSound()}
        currentDate={currentDate}
        setCurrentDate={handleDateChange}
        formatArabicDateDisplay={formatArabicDateDisplay}
        saveActiveDateToDb={saveActiveDateToDb}
        getLocalDateString={getLocalDateString}
        addDaysToLocalDateString={addDaysToLocalDateString}
        getArabicMonthName={getArabicMonthName}
        currentMonthKey={currentMonthKey}
        appRole={appRole}
        onExitToGateway={handleExitToGateway}
      />

      {/* Main Content Workspace Layout */}
      <div className="max-w-[1850px] w-full mx-auto px-2 sm:px-4 lg:px-6 py-2 sm:py-3">
        
        {/* Main Navigation Sidebar / Tabs Bar */}
        <SidebarNavigation
          activeTab={activeTab}
          setActiveTab={handleSetActiveTab}
          unreadCounts={unreadCounts}
          notificationsCount={appNotifications.filter(n => !n.read).length}
          user={user}
        />

        {/* Workspace Content Canvas */}
        <main id="main-content" className="w-full space-y-3 sm:space-y-4" tabIndex={-1}>
        
        {/* EMERGENCY WORKER SOS BANNER FOR MANAGER & DASHBOARD */}
        {emergencySos && (
          <div className="bg-slate-950/95 border-2 border-amber-500/80 shadow-2xl rounded-2xl p-3.5 text-white animate-bounce-once">
            <div className="flex flex-col md:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-right">
                <div className="p-2.5 bg-amber-500/20 border border-amber-400 text-amber-300 rounded-xl animate-pulse shrink-0 shadow-lg">
                  <Siren className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="bg-amber-500 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full">
                      تنبيه طوارئ ميداني ⚠️
                    </span>
                    <span className="text-xs text-amber-200/80 font-mono">{emergencySos.timestamp}</span>
                  </div>
                  <h3 className="text-sm font-black text-white mt-0.5">
                    {emergencySos.reason}
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    المرسل: <strong className="text-white">{emergencySos.senderName}</strong> ({emergencySos.senderRole})
                    {emergencySos.note && <span className="mr-2 border-r border-slate-700 pr-2">ملاحظة: {emergencySos.note}</span>}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 w-full md:w-auto">
                <button
                  onClick={() => {
                    playSirenSound();
                  }}
                  className="flex-1 md:flex-initial px-3 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg shadow-md flex items-center justify-center gap-1.5 cursor-pointer border border-amber-300"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>تشغيل التنبيه 🔊</span>
                </button>

                <button
                  onClick={() => {
                    stopEmergencySirenLoop();
                    setEmergencySos(null);
                    clearSosEmergencyInDb();
                    saveLocalKv("kf_active_emergency_sos", null);
                    try { localStorage.removeItem("kf_active_emergency_sos"); } catch(e){}
                    try {
                      fetch('/api/sos/clear', { method: 'POST', headers: getAuthHeaders() });
                    } catch (e) {}
                    try {
                      const channel = new BroadcastChannel("kf_sos_channel");
                      channel.postMessage({ type: "SOS_CLEAR" });
                      channel.close();
                    } catch (e) {}
                    window.dispatchEvent(new CustomEvent("kf_worker_emergency_cleared"));
                    window.dispatchEvent(new Event("storage"));
                  }}
                  className="flex-1 md:flex-initial px-4 py-2 bg-white text-slate-950 font-black text-xs rounded-lg shadow-lg hover:bg-slate-100 transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200"
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>إيقاف الصوت وتأكيد الاستلام ✓</span>
                </button>
              </div>
            </div>
          </div>
        )}
        
        {/* Global Threshold Biosecurity Alarm Alert */}
        {globalBiosecurityAlarm && !globalBiosecurityAlarm.isIgnored && activeTab !== "biosecurity_alarms" && (
          <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[100] w-[95%] max-w-2xl bg-slate-950/95 backdrop-blur-xl border border-amber-500/60 p-3 rounded-2xl shadow-2xl">
            <div className="flex flex-col md:flex-row items-center gap-3 justify-between">
              <div className="flex items-center gap-2.5 w-full md:w-auto">
                <div className="h-10 w-10 bg-amber-500/20 text-amber-300 rounded-full flex items-center justify-center shrink-0 border border-amber-500/40">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div className="text-right flex-1">
                  <div className="flex items-center gap-2">
                    <span className="bg-amber-500 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full">
                      تنبيه أمان حيوي ⚠️
                    </span>
                  </div>
                  <h3 className="text-xs font-black text-white mt-0.5">
                    {globalBiosecurityAlarm.message}
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 w-full md:w-auto">
                <button
                  onClick={() => {
                    setActiveTab("biosecurity_alarms");
                  }}
                  className="flex-1 md:flex-initial px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg shadow-md flex items-center justify-center gap-1 cursor-pointer border border-amber-300"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>معاينة العتبات</span>
                </button>

                <button
                  onClick={() => {
                    setGlobalBiosecurityAlarm((prev) => prev ? { ...prev, isIgnored: true } : null);
                  }}
                  className="flex-1 md:flex-initial px-3 py-1.5 bg-slate-800 text-white font-bold text-xs rounded-lg shadow-md hover:bg-slate-700 transition-all flex items-center justify-center gap-1 cursor-pointer border border-slate-700"
                >
                  <BellOff className="h-3.5 w-3.5 text-slate-400" />
                  <span>إغلاق التنبيه ✕</span>
                </button>
              </div>
            </div>
          </div>
        )}
        
        {/* Floating Real-Time Worker Sync Toast Alert */}
        {syncAlertToast && (
          <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white font-bold py-2 px-4 rounded-xl text-xs shadow-2xl flex items-center gap-2.5 border border-emerald-400 animate-bounce">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white"></span>
            </span>
            <span>{syncAlertToast}</span>
            <button
              onClick={() => setSyncAlertToast(null)}
              className="mr-2 text-white/80 hover:text-white font-bold text-xs bg-emerald-700/80 hover:bg-emerald-800 px-1.5 py-0.5 rounded-md"
            >
              ✕
            </button>
          </div>
        )}

        {/* Tab Content Container Card with Matching Color Scheme */}
        <div className={`relative rounded-2xl p-2 sm:p-3.5 border transition-all duration-500 space-y-3 sm:space-y-4 overflow-visible shadow-xl ${
          isDarkMode 
            ? `${currentTabTheme.contentBorderDark} ${currentTabTheme.contentGlowBgDark}`
            : `${currentTabTheme.contentBorderLight} ${currentTabTheme.contentGlowBgLight}`
        }`}>


          {/* Tab content renders */}
          <ErrorBoundary>
            <React.Suspense fallback={
              <div className="p-12 flex flex-col items-center justify-center gap-3 text-slate-400 animate-pulse">
                <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-bold">جاري تحميل البيانات والمكونات...</span>
              </div>
            }>
            <div className="transition-all duration-150">
          {activeTab === "dashboard" && (
            <div className="space-y-8 animate-fade-in">
              <Dashboard
                eggSorting={eggSorting}
                joint1={joint1}
                joint2={joint2}
                feedInv={feedInv}
                onSync={() => handleSyncToSheets()}
                isSyncing={isSyncing}
                sheetUrl={sheetUrl}
                user={user}
                onLogin={handleLogin}
                onRestoreData={handleRestoreData}
                layoutDensity={layoutDensity}
                initialSubTab="analytics"
                onUpdateJoint1={(data) => {
                  setJoint1(data);
                  localStorage.setItem(`kf_joint_1_${currentDate}`, JSON.stringify(data));
                  saveJointReportToDb(data).catch(console.error);
                }}
                onUpdateJoint2={(data) => {
                  setJoint2(data);
                  localStorage.setItem(`kf_joint_2_${currentDate}`, JSON.stringify(data));
                  saveJointReportToDb(data).catch(console.error);
                }}
                onMasterReset={handleMasterReset}
                allReports={allReports}
                syncAudioEnabled={syncAudioEnabled}
                setSyncAudioEnabled={setSyncAudioEnabled}
                playSyncNotificationSound={playSyncNotificationSound}
                onNavigateToNotifications={() => handleSetActiveTab("notifications")}
              />
            </div>
          )}

          {activeTab === "biosecurity_alarms" && (
            <div className="space-y-8 animate-fade-in">
              <BiosecurityAlarms joint1={joint1} joint2={joint2} />
            </div>
          )}

          {activeTab === "notifications" && (
            <div className="space-y-8 animate-fade-in">
              <NotificationCenter
                notifications={appNotifications}
                onNavigateToTab={handleSetActiveTab}
                onRefresh={handleRefreshNotifications}
              />
            </div>
          )}

          {activeTab === "settings" && (
            <div className="space-y-8 animate-fade-in">
              <Dashboard
                eggSorting={eggSorting}
                joint1={joint1}
                joint2={joint2}
                feedInv={feedInv}
                onSync={() => handleSyncToSheets()}
                isSyncing={isSyncing}
                sheetUrl={sheetUrl}
                user={user}
                onLogin={handleLogin}
                onRestoreData={handleRestoreData}
                layoutDensity={layoutDensity}
                initialSubTab="settings"
                initialSettingsTab="passcodes"
                onUpdateJoint1={(data) => {
                  setJoint1(data);
                  localStorage.setItem(`kf_joint_1_${currentDate}`, JSON.stringify(data));
                  saveJointReportToDb(data).catch(console.error);
                }}
                onUpdateJoint2={(data) => {
                  setJoint2(data);
                  localStorage.setItem(`kf_joint_2_${currentDate}`, JSON.stringify(data));
                  saveJointReportToDb(data).catch(console.error);
                }}
                onMasterReset={handleMasterReset}
                allReports={allReports}
                syncAudioEnabled={syncAudioEnabled}
                setSyncAudioEnabled={setSyncAudioEnabled}
                playSyncNotificationSound={playSyncNotificationSound}
                onNavigateToNotifications={() => handleSetActiveTab("notifications")}
              />
            </div>
          )}






          {activeTab === "gallery" && (
            <div className="animate-fade-in">
              <FieldGallery
                eggSorting={eggSorting}
                joint1={joint1}
                joint2={joint2}
                feedInv={feedInv}
              />
            </div>
          )}

          {activeTab === "worker_portals" && (
            <div className="animate-fade-in">
              <WorkerPortals
                currentDate={currentDate}
                onDateChange={handleDateChange}
                eggSorting={eggSorting}
                setEggSorting={setEggSorting}
                joint1={joint1}
                setJoint1={setJoint1}
                joint2={joint2}
                setJoint2={setJoint2}
                feedInv={feedInv}
                setFeedInv={setFeedInv}
                layoutDensity={layoutDensity}
                unreadCounts={unreadCounts}
              />
            </div>
          )}

          {activeTab === "egg" && (
            <div className="animate-fade-in">
              <EggSortingForm
                data={eggSorting}
                onChange={(newData) => {
                  if (newData && newData.date && newData.date !== currentDate) {
                    handleDateChange(newData.date);
                    return;
                  }
                  setEggSorting(newData);
                  try {
                    const d = newData.date || currentDate;
                    localStorage.setItem(`kf_egg_sorting_${d}`, JSON.stringify(newData));
                    localStorage.setItem(`kf_kv_egg_sorting_${d}`, JSON.stringify(newData));
                    localStorage.setItem("kf_egg_sorting", JSON.stringify(newData));
                  } catch (e) {}
                  saveEggSortingToDb(newData).catch(() => {});
                }}
                onRefresh={() => handleRefreshEggSorting(currentDate)}
                onSave={() => {
                  const timestamp = new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }) + " - " + new Date().toLocaleDateString("ar-EG");
                  saveEggSortingToDb({
                    ...eggSorting,
                    submittedAt: timestamp,
                    workerId: user?.uid || "manager",
                    workerName: user?.displayName || user?.email || "إدارة المشروع"
                  }).then(() => alert("✓ تم حفظ وتحديث سجل فرز وتصنيف البيض في السحابة بنجاح!")).catch(console.error);
                }}
                onReset={async () => {
                  const doHistorical = window.confirm("⚠️ تصفير سجلات فرز وتصنيف البيض:\n\n• اضغط [موافق OK] لتصفير تاريخي شامل لكافة التواريخ والسجلات (موصى به لتطهير المنظومة بالكامل).\n• اضغط [إلغاء Cancel] لاختيار تصفير سجل اليوم فقط أو التراجع.");
                  if (doHistorical) {
                    const defaultData = createDefaultEggSortingData(currentDate);
                    setEggSorting(defaultData);
                    const keys: string[] = [];
                    for (let i = 0; i < localStorage.length; i++) {
                      const k = localStorage.key(i);
                      if (k && (k.startsWith("kf_egg_sorting") || k.startsWith("kf_kv_egg_sorting") || k === "kf_egg_sorting")) {
                        keys.push(k);
                      }
                    }
                    keys.forEach((k) => localStorage.removeItem(k));
                    await fetch("/api/db/historical-reset", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ scope: "egg" })
                    }).catch(console.error);
                    alert("✓ تم بنجاح التصفير التاريخي الشامل لكافة سجلات فرز البيض عبر جميع التواريخ!");
                  } else {
                    if (window.confirm(`هل ترغب في تصفير سجل فرز البيض لليوم الحالي فقط (${currentDate})؟`)) {
                      const defaultData = createDefaultEggSortingData(currentDate);
                      setEggSorting(defaultData);
                      deleteEggSortingFromDb(currentDate);
                    }
                  }
                }}
                onHistoricalReset={async () => {
                  if (window.confirm("⚠️ تنبيه أمني: هل أنت متأكد من إجراء تصفير تاريخي شامل لفرز البيض؟ سيتم مسح كافة سجلات فرز وتصنيف البيض عبر جميع التواريخ نهائياً ولا يمكن التراجع!")) {
                    const defaultData = createDefaultEggSortingData(currentDate);
                    setEggSorting(defaultData);
                    // Clear all localStorage egg keys
                    const keys: string[] = [];
                    for (let i = 0; i < localStorage.length; i++) {
                      const k = localStorage.key(i);
                      if (k && (k.startsWith("kf_egg_sorting") || k.startsWith("kf_kv_egg_sorting") || k === "kf_egg_sorting")) {
                        keys.push(k);
                      }
                    }
                    keys.forEach((k) => localStorage.removeItem(k));
                    await fetch("/api/db/historical-reset", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ scope: "egg" })
                    }).catch(console.error);
                    alert("✓ تم بنجاح التصفير التاريخي الشامل لكافة سجلات فرز البيض عبر جميع التواريخ!");
                  }
                }}
                layoutDensity={layoutDensity}
              />
            </div>
          )}

          {activeTab === "joint" && (
            <div className="animate-fade-in">
              <DailyReportForm
                joint1={joint1}
                joint2={joint2}
                onChange={(farmId, updated) => {
                  if (updated && updated.date && updated.date !== currentDate) {
                    setCurrentDate(updated.date);
                    saveActiveDateToDb(updated.date).catch(console.error);
                  }
                  if (farmId === "1") {
                    setJoint1(updated);
                  } else {
                    setJoint2(updated);
                  }
                  // Instant local persistence for zero data loss on close/reopen
                  try {
                    const d = updated.date || currentDate;
                    localStorage.setItem(`kf_joint_${farmId}_${d}`, JSON.stringify(updated));
                    localStorage.setItem(`kf_joint_${d}_${farmId}`, JSON.stringify(updated));
                    localStorage.setItem(`kf_joint_${farmId}`, JSON.stringify(updated));
                    localStorage.setItem(`kf_kv_joint_${farmId}_${d}`, JSON.stringify(updated));
                    localStorage.setItem(`kf_kv_joint_${d}_${farmId}`, JSON.stringify(updated));
                    localStorage.setItem(`kf_kv_joint_${farmId}`, JSON.stringify(updated));
                  } catch (e) {}
                }}
                onRefresh={() => handleRefreshJointReports(currentDate)}
                onSave={(farmId) => {
                  const target = farmId === "1" ? joint1 : joint2;
                  const timestamp = new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }) + " - " + new Date().toLocaleDateString("ar-EG");
                  saveJointReportToDb({
                    ...target,
                    submittedAt: timestamp,
                    workerId: user?.uid || "manager",
                    workerName: user?.displayName || user?.email || "إدارة المشروع"
                  }).then(() => alert(`✓ تم حفظ وتحديث تقرير حركة القاعة ${farmId} سحابياً بنجاح!`)).catch(console.error);
                }}
                onReset={async (farmId) => {
                  const doHistorical = window.confirm(`⚠️ تصفير سجلات حركة القطيع والطيور للقاعة ${farmId}:\n\n• اضغط [موافق OK] لتصفير تاريخي شامل لكافة التواريخ والهلاكات (موصى به لتطهير المنظومة).\n• اضغط [إلغاء Cancel] لتصفير سجل اليوم فقط أو التراجع.`);
                  if (doHistorical) {
                    const defaultData = createDefaultDailyJointData(currentDate, farmId);
                    if (farmId === "1") setJoint1(defaultData);
                    else setJoint2(defaultData);
                    const keys: string[] = [];
                    for (let i = 0; i < localStorage.length; i++) {
                      const k = localStorage.key(i);
                      if (k && (k.includes(`joint_${farmId}`) || k.includes(`joint_1`) || k.includes(`joint_2`) || k.includes(`flock_baseline_${farmId}`))) {
                        keys.push(k);
                      }
                    }
                    keys.forEach((k) => localStorage.removeItem(k));
                    await fetch("/api/db/historical-reset", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ scope: "joint" })
                    }).catch(console.error);
                    alert(`✓ تم بنجاح التصفير التاريخي الشامل لكافة سجلات حركة القطيع للقاعة ${farmId}!`);
                  } else {
                    if (window.confirm(`هل ترغب في تصفير سجل القاعة ${farmId} لليوم الحالي فقط (${currentDate})؟`)) {
                      const defaultData = createDefaultDailyJointData(currentDate, farmId);
                      if (farmId === "1") setJoint1(defaultData);
                      else setJoint2(defaultData);
                      deleteJointReportFromDb(currentDate, farmId);
                    }
                  }
                }}
                onHistoricalReset={async (farmId) => {
                  if (window.confirm(`⚠️ تنبيه أمني: هل أنت متأكد من إجراء تصفير تاريخي شامل لحركة القطيع والطيور للقاعة ${farmId}؟ سيتم حذف كافة السجلات اليومية والهلاك والتواريخ!`)) {
                    const defaultData = createDefaultDailyJointData(currentDate, farmId);
                    if (farmId === "1") setJoint1(defaultData);
                    else setJoint2(defaultData);
                    // Clear all localStorage joint keys for this hall
                    const keys: string[] = [];
                    for (let i = 0; i < localStorage.length; i++) {
                      const k = localStorage.key(i);
                      if (k && (k.includes(`joint_${farmId}`) || k.includes(`joint_1`) || k.includes(`joint_2`) || k.includes(`flock_baseline_${farmId}`))) {
                        keys.push(k);
                      }
                    }
                    keys.forEach((k) => localStorage.removeItem(k));
                    await fetch("/api/db/historical-reset", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ scope: "joint" })
                    }).catch(console.error);
                    alert(`✓ تم بنجاح التصفير التاريخي الشامل لكافة سجلات حركة القطيع للقاعة ${farmId}!`);
                  }
                }}
                layoutDensity={layoutDensity}
              />
            </div>
          )}

          {activeTab === "feed" && (
            <div className="animate-fade-in">
              <FeedInventoryForm
                data={feedInv}
                onChange={(newData) => {
                  setFeedInv(newData);
                }}
                onSave={() => {
                  const timestamp = new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }) + " - " + new Date().toLocaleDateString("ar-EG");
                  saveFeedInventoryToDb({
                    ...feedInv,
                    submittedAt: timestamp,
                    workerId: user?.uid || "manager",
                    workerName: user?.displayName || user?.email || "إدارة المشروع"
                  }, parseMonthNameToKey(feedInv.monthName)).then(() => alert("✓ تم حفظ وتحديث سجل إنتاج ومخزون الأعلاف سحابياً بنجاح!")).catch(console.error);
                }}
                onReset={async () => {
                  const doHistorical = window.confirm("⚠️ تصفير سجلات ومخزون الأعلاف:\n\n• اضغط [موافق OK] لتصفير تاريخي شامل لمخزون الأعلاف عبر كافة الشهور والتواريخ.\n• اضغط [إلغاء Cancel] لتصفير بيانات الشهر الحالي فقط أو التراجع.");
                  if (doHistorical) {
                    const defaultData = createDefaultFeedInventoryData(feedInv.monthName);
                    setFeedInv(defaultData);
                    const keys: string[] = [];
                    for (let i = 0; i < localStorage.length; i++) {
                      const k = localStorage.key(i);
                      if (k && (k.startsWith("kf_feed") || k.startsWith("kf_kv_feed") || k === "kf_feed_inv")) {
                        keys.push(k);
                      }
                    }
                    keys.forEach((k) => localStorage.removeItem(k));
                    await fetch("/api/db/historical-reset", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ scope: "feed" })
                    }).catch(console.error);
                    alert("✓ تم بنجاح التصفير التاريخي الشامل لكافة سجلات ومخزون الأعلاف عبر جميع الشهور!");
                  } else {
                    if (window.confirm("هل ترغب في إعادة تعيين بيانات الأعلاف للشهر الحالي فقط؟")) {
                      const defaultData = createDefaultFeedInventoryData(feedInv.monthName);
                      setFeedInv(defaultData);
                      deleteFeedInventoryFromDb(parseMonthNameToKey(feedInv.monthName));
                    }
                  }
                }}
                onHistoricalReset={async () => {
                  if (window.confirm("⚠️ تنبيه أمني: هل أنت متأكد من إجراء تصفير تاريخي شامل لمخزون واستخدامات الأعلاف عبر كافة الشهور؟")) {
                    const defaultData = createDefaultFeedInventoryData(feedInv.monthName);
                    setFeedInv(defaultData);
                    const keys: string[] = [];
                    for (let i = 0; i < localStorage.length; i++) {
                      const k = localStorage.key(i);
                      if (k && (k.startsWith("kf_feed") || k.startsWith("kf_kv_feed") || k === "kf_feed_inv")) {
                        keys.push(k);
                      }
                    }
                    keys.forEach((k) => localStorage.removeItem(k));
                    await fetch("/api/db/historical-reset", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ scope: "feed" })
                    }).catch(console.error);
                    alert("✓ تم بنجاح التصفير التاريخي الشامل لسجلات الأعلاف عبر كافة الشهور!");
                  }
                }}
                layoutDensity={layoutDensity}
              />
            </div>
          )}

          {activeTab === "treatments" && (
            <div className="animate-fade-in">
              <TreatmentsInventory joint1={joint1} joint2={joint2} />
            </div>
          )}

          {activeTab === "reports_export" && (
            <div className="animate-fade-in">
              <ReportsExport
                eggSorting={eggSorting}
                joint1={joint1}
                joint2={joint2}
                feedInv={feedInv}
                user={user}
                token={token}
                onLogin={handleLogin}
                onBypassLogin={handleBypassLogin}
                isSyncing={isSyncing}
                onSync={handleSyncToSheets}
                sheetUrl={sheetUrl}
                lastSynced={lastSynced}
                authError={authError}
                allReports={allReports}
                currentDate={currentDate}
              />
            </div>
          )}
        </div>
        </React.Suspense>
        </ErrorBoundary>
      </div>

      </main>
      </div>

      {/* Modals wrapped in Suspense */}
      <React.Suspense fallback={null}>
        {/* Google Auth Options Modal */}
        <GoogleAuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onSuccess={(u, t) => {
            setUser(u);
            setToken(t);
            setNeedsAuth(false);
            setAuthError(null);
            setIsAuthModalOpen(false);
          }}
          initialError={authError}
        />

        {/* Desktop Download & Installation Guide Modal */}
        <DesktopDownloadModal
          isOpen={isDesktopDownloadOpen}
          onClose={() => setIsDesktopDownloadOpen(false)}
        />

        {/* Desktop Keyboard Shortcuts Modal */}
        <DesktopShortcutsModal
          isOpen={isShortcutsOpen}
          onClose={() => setIsShortcutsOpen(false)}
        />
      </React.Suspense>
    </div>
    </>
  );
}
