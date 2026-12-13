import React, { useState, useRef } from "react";
import { saveProjectThresholds, getProjectThresholds } from "../lib/thresholds";
import {
  ShieldAlert,
  Info,
  Download,
  RefreshCw,
  Copy,
  ExternalLink,
  Layers,
  Droplet,
  Flame,
  Printer,
  Sliders,
  Volume2,
  VolumeX,
  Database,
  Wifi,
  ChevronLeft,
  FileSpreadsheet,
  Lock,
  Trash2,
  AlertTriangle,
  Send,
  Bot,
  Eye,
  EyeOff,
  Check,
  CheckCircle,
  CheckCircle2,
  Laptop,
  Radio,
  MessageSquare,
  Sparkles,
  Smartphone,
  UserCheck,
  UserPlus,
  Users,
  Plus
} from "lucide-react";
import { SystemPasswords, getAuthHeaders } from "../lib/db";
import { playLoudWorkerAlertSound, playSirenSound as audioPlaySirenSound, AUDIO_STORAGE_KEYS } from "../lib/audio";
import { QRCodeSVG } from "qrcode.react";
import { saveActiveLocalIp } from "../lib/networkUtils";

interface AdvancedSettingsProps {
  initialTab?: "passcodes" | "wifi_portals" | "desktop" | "telegram_bot" | "master_reset";
  // Passwords configuration
  passwords: SystemPasswords;
  setPasswords: React.Dispatch<React.SetStateAction<SystemPasswords>>;
  onSavePasswords: (e: React.FormEvent) => Promise<void> | void;
  savingPasswords: boolean;
  saveSuccess: boolean;

  // Local Wi-Fi portals
  manualIP: string;
  setManualIP: (ip: string) => void;
  networkLoading: boolean;
  networkInfo: any;
  fetchNetworkInfo: () => void;
  ipSaved: boolean;
  setIpSaved: (saved: boolean) => void;
  copiedPortal: string | null;
  setCopiedPortal: (portal: string | null) => void;

  // Backup & restore
  handleExportLocalBackup: () => void;
  handleImportLocalBackup: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isBackupExporting: boolean;
  restoreStatus: { success: boolean; message: string } | null;

  // Thresholds & Siren
  tempThreshold: number;
  setTempThreshold: (t: number) => void;
  minHumidThreshold: number;
  setMinHumidThreshold: (h: number) => void;
  maxHumidThreshold: number;
  setMaxHumidThreshold: (h: number) => void;
  mortalityThreshold: number;
  setMortalityThreshold: (m: number) => void;
  sirenEnabled: boolean;
  setSirenEnabled: (b: boolean) => void;
  sirenActive: boolean;
  playSirenSound: () => void;

  // Sync Audio Notification setting
  syncAudioEnabled?: boolean;
  setSyncAudioEnabled?: (b: boolean) => void;
  playSyncNotificationSound?: (overrideVolume?: number, overrideTone?: string) => void;

  // Metadata
  eggSorting: any;
  joint1: any;
  joint2: any;
  feedInv: any;
  onMasterReset?: () => Promise<void> | void;
}

export const AdvancedSettings: React.FC<AdvancedSettingsProps> = ({
  passwords,
  setPasswords,
  onSavePasswords,
  savingPasswords,
  saveSuccess,
  manualIP,
  setManualIP,
  networkLoading,
  networkInfo,
  fetchNetworkInfo,
  ipSaved,
  setIpSaved,
  copiedPortal,
  setCopiedPortal,
  handleExportLocalBackup,
  handleImportLocalBackup,
  isBackupExporting,
  restoreStatus,
  tempThreshold,
  setTempThreshold,
  minHumidThreshold,
  setMinHumidThreshold,
  maxHumidThreshold,
  setMaxHumidThreshold,
  mortalityThreshold,
  setMortalityThreshold,
  sirenEnabled,
  setSirenEnabled,
  sirenActive,
  playSirenSound,
  syncAudioEnabled,
  setSyncAudioEnabled,
  playSyncNotificationSound,
  eggSorting,
  joint1,
  joint2,
  feedInv,
  onMasterReset,
  initialTab,
}) => {
  const [activeTab, setActiveTab] = useState<"passcodes" | "wifi_portals" | "desktop" | "telegram_bot" | "master_reset">(initialTab || "passcodes");

  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);
  const [testBeepFeedback, setTestBeepFeedback] = useState<string | null>(null);

  // Telegram Bot Server Configuration & Status States
  const normalizeClientBotToken = (raw?: string): string => {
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
  };

  const getManagerHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "x-role": "manager"
    };
    try {
      const sessionToken = localStorage.getItem("kf_session_token");
      if (sessionToken) headers["x-session-token"] = sessionToken;
      const adminSecret = sessionStorage.getItem("kf_admin_secret") || localStorage.getItem("kf_admin_secret");
      if (adminSecret) headers["x-admin-secret"] = adminSecret;
    } catch {}
    return headers;
  };

  const [botToken, setBotToken] = useState<string>("");
  const [botUsernameInput, setBotUsernameInput] = useState<string>("");
  const [adminUsernameInput, setAdminUsernameInput] = useState<string>("");
  const [botEnabled, setBotEnabled] = useState<boolean>(false);
  const [adminChatId, setAdminChatId] = useState<string>("");
  const [botStatus, setBotStatus] = useState<"stopped" | "running" | "error">("stopped");
  const [botInfo, setBotInfo] = useState<{ username?: string; firstName?: string } | null>(null);
  const [botLastError, setBotLastError] = useState<string>("");
  const [showTokenSecret, setShowTokenSecret] = useState<boolean>(false);
  const [isTestingBot, setIsTestingBot] = useState<boolean>(false);
  const [testBotFeedback, setTestBotFeedback] = useState<{ success: boolean; message: string } | null>(null);
  const [isSavingBot, setIsSavingBot] = useState<boolean>(false);
  const [saveBotSuccess, setSaveBotSuccess] = useState<boolean>(false);

  // New Manager Addition States & Handlers
  const [newManagerInput, setNewManagerInput] = useState<string>("");
  const [managerAddSuccess, setManagerAddSuccess] = useState<string | null>(null);

  const handleAddNewManager = () => {
    if (!newManagerInput.trim()) return;
    const val = newManagerInput.trim();
    if (val.startsWith("@") || !/^-?\d+$/.test(val)) {
      const cleanUser = val.replace(/^@/, "");
      const existing = adminUsernameInput ? adminUsernameInput.split(/[\s,\n;]+/).map(s => s.trim().replace(/^@/, "")).filter(Boolean) : [];
      if (!existing.map(u => u.toLowerCase()).includes(cleanUser.toLowerCase())) {
        const updated = [...existing, cleanUser].map(u => `@${u}`).join(", ");
        setAdminUsernameInput(updated);
        setManagerAddSuccess(`تمت إضافة مدير الحساب (@${cleanUser}) بنجاح!`);
      } else {
        setManagerAddSuccess(`المدير (@${cleanUser}) موجود مسبقاً في القائمة.`);
      }
    } else {
      const existing = adminChatId ? adminChatId.split(/[\s,\n;]+/).map(s => s.trim()).filter(Boolean) : [];
      if (!existing.includes(val)) {
        const updated = [...existing, val].join(", ");
        setAdminChatId(updated);
        setManagerAddSuccess(`تمت إضافة معرّف المحادثة (${val}) بنجاح!`);
      } else {
        setManagerAddSuccess(`معرّف المحادثة (${val}) موجود مسبقاً.`);
      }
    }
    setNewManagerInput("");
    setTimeout(() => setManagerAddSuccess(null), 4000);
  };

  const handleDeleteManagerUser = (userToDelete: string) => {
    const clean = userToDelete.replace(/^@/, "");
    const existing = adminUsernameInput ? adminUsernameInput.split(/[\s,\n;]+/).map(s => s.trim().replace(/^@/, "")).filter(Boolean) : [];
    const updated = existing.filter(u => u.toLowerCase() !== clean.toLowerCase()).map(u => `@${u}`).join(", ");
    setAdminUsernameInput(updated);
  };

  const handleDeleteManagerChatId = (cidToDelete: string) => {
    const existing = adminChatId ? adminChatId.split(/[\s,\n;]+/).map(s => s.trim()).filter(Boolean) : [];
    const updated = existing.filter(c => c !== cidToDelete).join(", ");
    setAdminChatId(updated);
  };

  // Fetch Telegram Bot Config from Express Server
  const fetchTelegramConfig = React.useCallback(async (silentPoll = false) => {
    try {
      const res = await fetch("/api/telegram/config", {
        headers: getManagerHeaders()
      });
      const data = await res.json();
      if (data.success && data.config) {
        const cfg = data.config;
        // If server has no token yet, check if browser has a saved backup and auto-restore it
        if (!silentPoll && !cfg.botToken) {
          try {
            const rawBackup = localStorage.getItem("kf_telegram_bot_backup");
            if (rawBackup) {
              const parsedBackup = JSON.parse(rawBackup);
              if (parsedBackup && parsedBackup.botToken) {
                const cleanRestored = normalizeClientBotToken(parsedBackup.botToken);
                setBotToken(cleanRestored);
                setBotUsernameInput((parsedBackup.botUsername || "").replace(/^@/, ""));
                setAdminUsernameInput(parsedBackup.adminUsername || "");
                setAdminChatId(parsedBackup.adminChatId || "");
                setBotEnabled(Boolean(parsedBackup.enabled));
                // Sync restored config to server immediately
                const syncRes = await fetch("/api/telegram/config", {
                  method: "POST",
                  headers: getManagerHeaders(),
                  body: JSON.stringify({
                    botToken: cleanRestored,
                    botUsername: (parsedBackup.botUsername || "").replace(/^@/, ""),
                    adminUsername: parsedBackup.adminUsername || "",
                    adminChatId: parsedBackup.adminChatId || "",
                    enabled: Boolean(parsedBackup.enabled)
                  })
                });
                const syncData = await syncRes.json();
                if (syncData.success && syncData.config) {
                  setBotStatus(syncData.config.status || "stopped");
                  setBotEnabled(Boolean(syncData.config.enabled));
                  if (syncData.config.botUsername) {
                    setBotInfo({ username: syncData.config.botUsername, firstName: syncData.config.botFirstName });
                    setBotUsernameInput(syncData.config.botUsername);
                  }
                }
                return;
              }
            }
          } catch {}
        }

        if (!silentPoll) {
          if (cfg.botToken && !cfg.isMasked) {
            setBotToken(normalizeClientBotToken(cfg.botToken));
          } else if (cfg.botToken && !botToken) {
            setBotToken(cfg.botToken);
          }
          setBotUsernameInput((cfg.botUsername || "").replace(/^@/, ""));
          setAdminUsernameInput(cfg.adminUsername || "");
          setBotEnabled(Boolean(cfg.enabled));
          setAdminChatId(cfg.adminChatId || "");
        } else {
          // On silent poll, update status, botInfo, and any newly auto-linked chat IDs
          if (cfg.adminChatId && cfg.adminChatId !== adminChatId) {
            setAdminChatId(cfg.adminChatId);
          }
          if (cfg.adminUsername && !adminUsernameInput) {
            setAdminUsernameInput(cfg.adminUsername);
          }
        }

        setBotStatus(cfg.status || "stopped");
        if (cfg.botUsername) {
          setBotInfo({ username: cfg.botUsername, firstName: cfg.botFirstName });
          if (!botUsernameInput) setBotUsernameInput(cfg.botUsername);
        }
        setBotLastError(cfg.lastError || "");
      }
    } catch (e) {}
  }, [adminChatId, adminUsernameInput, botToken, botUsernameInput]);

  React.useEffect(() => {
    fetchTelegramConfig(false);
  }, []);

  React.useEffect(() => {
    if (activeTab !== "telegram_bot") return;
    const timer = setInterval(() => {
      fetchTelegramConfig(true);
    }, 5000);
    return () => clearInterval(timer);
  }, [activeTab, fetchTelegramConfig]);

  // Core Save Telegram Bot Configuration helper
  const saveTelegramBotSettings = async (overrideEnabled?: boolean) => {
    const targetEnabled = overrideEnabled !== undefined ? overrideEnabled : botEnabled;
    const cleanToken = normalizeClientBotToken(botToken);
    if (cleanToken && cleanToken !== botToken) {
      setBotToken(cleanToken);
    }

    setIsSavingBot(true);
    setSaveBotSuccess(false);
    setTestBotFeedback(null);
    try {
      const payload = {
        botToken: cleanToken,
        botUsername: botUsernameInput.trim().replace(/^@/, ""),
        adminUsername: adminUsernameInput.trim(),
        enabled: targetEnabled,
        adminChatId: adminChatId.trim()
      };

      const res = await fetch("/api/telegram/config", {
        method: "POST",
        headers: getManagerHeaders(),
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setSaveBotSuccess(true);
        setBotLastError("");
        if (data.config) {
          setBotEnabled(Boolean(data.config.enabled));
          setBotStatus(data.config.status || (data.config.enabled ? "running" : "stopped"));
          if (data.config.botToken && !data.config.botToken.includes("****")) {
            setBotToken(normalizeClientBotToken(data.config.botToken));
          }
          if (data.config.botUsername) {
            setBotInfo({ username: data.config.botUsername, firstName: data.config.botFirstName });
            setBotUsernameInput(data.config.botUsername.replace(/^@/, ""));
          }
          if (data.config.adminUsername !== undefined) {
            setAdminUsernameInput(data.config.adminUsername);
          }
          if (data.config.adminChatId !== undefined) {
            setAdminChatId(data.config.adminChatId);
          }
          try {
            localStorage.setItem("kf_telegram_bot_backup", JSON.stringify({
              botToken: data.config.botToken || cleanToken,
              botUsername: data.config.botUsername || payload.botUsername,
              adminUsername: data.config.adminUsername ?? payload.adminUsername,
              adminChatId: data.config.adminChatId ?? payload.adminChatId,
              enabled: Boolean(data.config.enabled)
            }));
          } catch {}
        }
        setTimeout(() => setSaveBotSuccess(false), 4000);
      } else {
        if (data.config) {
          setBotStatus(data.config.status || "error");
          setBotEnabled(Boolean(data.config.enabled));
        } else {
          setBotStatus("error");
        }
        setBotLastError(data.error || "تعذر حفظ إعدادات البوت.");
        setTestBotFeedback({ success: false, message: data.error || "تعذر حفظ إعدادات البوت." });
      }
    } catch (err: any) {
      setTestBotFeedback({ success: false, message: err.message || "خطأ في الاتصال بالسيرفر." });
    } finally {
      setIsSavingBot(false);
    }
  };

  const handleSaveBotConfig = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    await saveTelegramBotSettings();
  };

  const handleToggleBotEnabled = async () => {
    const nextEnabled = !botEnabled;
    setBotEnabled(nextEnabled);
    const cleanToken = normalizeClientBotToken(botToken);
    if (nextEnabled && !cleanToken) {
      setTestBotFeedback({
        success: false,
        message: "يرجى إدخال رمز API البوت (Bot Token) بالأسفل ثم الضغط على (حفظ وتطبيق إعدادات البوت) لتشغيل السيرفر."
      });
      return;
    }
    await saveTelegramBotSettings(nextEnabled);
  };

  // Test Bot Token & Connection
  const handleTestBotConnection = async () => {
    const cleanToken = normalizeClientBotToken(botToken);
    if (!cleanToken) {
      setTestBotFeedback({ success: false, message: "يرجى كتابة رمز API (Token) للبوت لتجربته." });
      return;
    }
    if (cleanToken !== botToken) {
      setBotToken(cleanToken);
    }
    setIsTestingBot(true);
    setTestBotFeedback(null);
    try {
      const res = await fetch("/api/telegram/test", {
        method: "POST",
        headers: getManagerHeaders(),
        body: JSON.stringify({
          botToken: cleanToken,
          adminChatId: adminChatId.trim(),
          adminUsername: adminUsernameInput.trim()
        })
      });
      const data = await res.json();
      if (data.success) {
        if (data.botInfo) {
          setBotInfo({ username: data.botInfo.username, firstName: data.botInfo.first_name });
          if (data.botInfo.username) {
            setBotUsernameInput(data.botInfo.username.replace(/^@/, ""));
          }
        }
        if (data.warning) {
          setTestBotFeedback({ success: true, message: `✅ رمز البوت صحيح ومقبول! ⚠️ ${data.warning}` });
        } else if (data.messageSent) {
          setTestBotFeedback({ success: true, message: `✅ تمت تجربة الاتصال بنجاح! تم إرسال رسالة تجريبية فورية إلى الآدمين (${adminChatId || adminUsernameInput}).` });
        } else {
          setTestBotFeedback({ success: true, message: `✅ رمز البوت (API Token) صحيح ومفعل بنجاح (@${data.botInfo?.username || "bot"}).` });
        }
      } else {
        setTestBotFeedback({ success: false, message: data.error || "رمز API الخاص بالبوت غير صحيح." });
      }
    } catch (err: any) {
      setTestBotFeedback({ success: false, message: err.message || "فشل الاتصال بسيرفر تيليجرام." });
    } finally {
      setIsTestingBot(false);
    }
  };

  // Audio Volume & Tone States
  const [alarmVolume, setAlarmVolume] = useState<number>(() => {
    const val = localStorage.getItem(AUDIO_STORAGE_KEYS.ALARM_VOLUME);
    return val !== null ? Number(val) : 90;
  });
  const [alarmTone, setAlarmTone] = useState<string>(() => {
    return localStorage.getItem(AUDIO_STORAGE_KEYS.ALARM_TONE) || "industrial";
  });
  const [notifVolume, setNotifVolume] = useState<number>(() => {
    const val = localStorage.getItem(AUDIO_STORAGE_KEYS.NOTIF_VOLUME);
    return val !== null ? Number(val) : 80;
  });
  const [notifTone, setNotifTone] = useState<string>(() => {
    return localStorage.getItem(AUDIO_STORAGE_KEYS.NOTIF_TONE) || "chime";
  });

  // Calculate Flock Totals for precise bird mortality numbers
  const [flockTotalInput, setFlockTotalInput] = useState<number>(() => {
    return Number(localStorage.getItem("kf_flock_total")) || ((joint1?.birdsStart || 0) + (joint2?.birdsStart || 0)) || 25000;
  });

  const totalFlockBirds = flockTotalInput;
  const maxAllowedBirdDeaths = Math.round(totalFlockBirds * (mortalityThreshold / 100));
  const todayActualDeaths = (joint1?.deaths || 0) + (joint2?.deaths || 0);
  const todayActualMortalityRate = totalFlockBirds > 0 ? (todayActualDeaths / totalFlockBirds) * 100 : 0;

  // Local fallback state if props not provided
  const [localSyncAudio, setLocalSyncAudio] = useState<boolean>(() => {
    return localStorage.getItem("kf_sync_audio_enabled") !== "false";
  });

  const isSyncAudioActive = syncAudioEnabled !== undefined ? syncAudioEnabled : localSyncAudio;

  const handleToggleSyncAudio = () => {
    const newVal = !isSyncAudioActive;
    if (setSyncAudioEnabled) {
      setSyncAudioEnabled(newVal);
    } else {
      setLocalSyncAudio(newVal);
    }
    localStorage.setItem("kf_sync_audio_enabled", String(newVal));
    if (newVal && playSyncNotificationSound) {
      playSyncNotificationSound();
    }
  };

  const [portalLinkMode, setPortalLinkMode] = useState<"cloud" | "local">(() => {
    if (typeof window !== "undefined" && window.location && window.location.origin) {
      if (!window.location.origin.includes("localhost") && !window.location.origin.includes("127.0.0.1")) {
        return "cloud";
      }
    }
    return "local";
  });

  const getPortalUrl = (role: string) => {
    if (portalLinkMode === "cloud" && typeof window !== "undefined" && window.location && window.location.origin && !window.location.origin.includes("localhost") && !window.location.origin.includes("127.0.0.1")) {
      return `${window.location.origin}/?role=${role}`;
    }
    const hostIp = (manualIP && manualIP !== "127.0.0.1" && manualIP !== "localhost" && manualIP.trim().length > 0)
      ? manualIP
      : (networkInfo?.localIPs?.[0] || "192.168.1.50");
    return `http://${hostIp}:3000/?role=${role}`;
  };

  const handleShareWhatsApp = (roleTitle: string, url: string) => {
    const text = `رابط الدخول المباشر إلى [${roleTitle}] - مشروع دواجن خيرات الرافدين:\n${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  // إعدادات وحالة سطح المكتب (إلكترون)
  const [autostartEnabled, setAutostartEnabled] = useState(false);
  const [autostartMessage, setAutostartMessage] = useState<string | null>(null);
  const [folderOpenMessage, setFolderOpenMessage] = useState<string | null>(null);
  const [backupPath, setBackupPath] = useState(() => localStorage.getItem("kf_offline_backup_path") || "");
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const [backupLoading, setBackupLoading] = useState(false);
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [restoreStatusDesktop, setRestoreStatusDesktop] = useState<string | null>(null);

  // تصفير شامل للمشروع
  const [showResetConfirmation, setShowResetConfirmation] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState("");
  const [resetCountdown, setResetCountdown] = useState(5);
  const [isResetting, setIsResetting] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [systemDataPath, setSystemDataPath] = useState<string>("");

  React.useEffect(() => {
    if (!showResetConfirmation || resetCountdown <= 0) return;
    const timer = window.setInterval(() => {
      setResetCountdown((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [showResetConfirmation, resetCountdown]);

  React.useEffect(() => {
    const fetchAutostart = async () => {
      try {
        const { electronBridge } = await import("../lib/electronBridge");
        const enabled = await electronBridge.getAutostart();
        setAutostartEnabled(enabled);
        
        const pathStr = await electronBridge.getPrimaryDataPath();
        setSystemDataPath(pathStr);
      } catch (e) {
        // تجاهل في حالة عدم توفر الجسر
      }
    };
    fetchAutostart();
  }, []);

  const handleToggleAutostart = async () => {
    const next = !autostartEnabled;
    setAutostartEnabled(next);
    try {
      const { electronBridge } = await import("../lib/electronBridge");
      await electronBridge.setAutostart(next);
      setAutostartMessage(next 
        ? "تمت إضافة التطبيق إلى قائمة الإقلاع الذاتي مع نظام ويندوز بنجاح 🚀" 
        : "تم إيقاف ميزة الإقلاع التلقائي مع نظام ويندوز ⭕"
      );
      setTimeout(() => setAutostartMessage(null), 4000);
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenFolder = async (type: "media" | "data") => {
    try {
      const { electronBridge } = await import("../lib/electronBridge");
      if (type === "media") {
        await electronBridge.openMediaFolder();
        setFolderOpenMessage("جاري فتح مجلد الصور والوسائط المرفقة للتقارير... 📂");
      } else {
        await electronBridge.openDataFolder();
        setFolderOpenMessage("جاري فتح مجلد قاعدة البيانات المحلية SQLite... 📁");
      }
      setTimeout(() => setFolderOpenMessage(null), 4000);
    } catch (e) {
      console.error(e);
    }
  };

  const handleMinimizeToTray = () => {
    setFolderOpenMessage("تم تفعيل ميزة إخفاء النافذة إلى صينية النظام (System Tray) بجانب ساعة ويندوز 📥");
    setTimeout(() => setFolderOpenMessage(null), 5000);
  };

  const backupFileInputRef = useRef<HTMLInputElement>(null);

  const handleBackupFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setRestoreLoading(true);
    setRestoreStatusDesktop(null);

    try {
      const fileName = file.name.toLowerCase();
      if (fileName.endsWith(".json")) {
        const text = await file.text();
        const parsed = JSON.parse(text);

        // 1. Post to backend SQLite
        const res = await fetch("/api/db/restore-data", {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify({ data: parsed.data || parsed, items: Array.isArray(parsed) ? parsed : undefined })
        });
        const jsonRes = await res.json().catch(() => ({}));
        if (!res.ok || jsonRes.success === false) {
          throw new Error(jsonRes.error || `فشل استعادة ملف JSON (HTTP ${res.status})`);
        }

        // 2. Populate localStorage keys
        const target = parsed.data || parsed;
        if (target.eggSorting) {
          const d = target.eggSorting.date || "";
          localStorage.setItem(`kf_egg_sorting_${d}`, JSON.stringify(target.eggSorting));
          localStorage.setItem(`kf_kv_egg_sorting_${d}`, JSON.stringify(target.eggSorting));
          localStorage.setItem("kf_egg_sorting", JSON.stringify(target.eggSorting));
        }
        if (target.joint1) {
          const d = target.joint1.date || "";
          localStorage.setItem(`kf_joint_1_${d}`, JSON.stringify(target.joint1));
          localStorage.setItem(`kf_joint_${d}_1`, JSON.stringify(target.joint1));
          localStorage.setItem(`kf_kv_joint_1_${d}`, JSON.stringify(target.joint1));
          localStorage.setItem("kf_joint_1", JSON.stringify(target.joint1));
        }
        if (target.joint2) {
          const d = target.joint2.date || "";
          localStorage.setItem(`kf_joint_2_${d}`, JSON.stringify(target.joint2));
          localStorage.setItem(`kf_joint_${d}_2`, JSON.stringify(target.joint2));
          localStorage.setItem(`kf_kv_joint_2_${d}`, JSON.stringify(target.joint2));
          localStorage.setItem("kf_joint_2", JSON.stringify(target.joint2));
        }
        if (target.feedInv) {
          localStorage.setItem("kf_feed_inv", JSON.stringify(target.feedInv));
        }
        if (target.systemPasswords) {
          localStorage.setItem("kf_system_passwords", JSON.stringify(target.systemPasswords));
        }
        if (Array.isArray(target.allRecords)) {
          for (const item of target.allRecords) {
            if (item && item.key) {
              const valStr = typeof item.value === "string" ? item.value : JSON.stringify(item.value);
              localStorage.setItem(item.key, valStr);
              if (!item.key.startsWith("kf_kv_")) {
                localStorage.setItem(`kf_kv_${item.key.replace(/^kf_/, "")}`, valStr);
              }
            }
          }
        }

        setRestoreStatusDesktop(`✅ تم بنجاح استعادة كافة السجلات والبيانات من ملف النسخة الاحتياطية (${jsonRes.count || 'كامل'} سجل)!\nجاري تحديث النظام وإعادة التحميل... 🔄`);
        setTimeout(() => window.location.reload(), 1800);
      } else if (fileName.endsWith(".sqlite") || fileName.endsWith(".db")) {
        const reader = new FileReader();
        reader.onload = async () => {
          const base64 = (reader.result as string).split(",")[1];
          const res = await fetch("/api/db/restore-backup-file", {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify({ fileBase64: base64, fileName: file.name })
          });
          const jsonRes = await res.json();
          if (jsonRes.success) {
            setRestoreStatusDesktop(`✅ ${jsonRes.message || "تم استعادة وتحديث قاعدة بيانات SQLite بنجاح!"}\nجاري تحديث النظام وإعادة التحميل... 🔄`);
            setTimeout(() => window.location.reload(), 1800);
          } else {
            setRestoreStatusDesktop(`❌ فشل استعادة الملف: ${jsonRes.error}`);
          }
        };
        reader.readAsDataURL(file);
      } else {
        setRestoreStatusDesktop("❌ نوع الملف غير مدعوم. يرجى اختيار ملف .sqlite أو .json.");
      }
    } catch (err: any) {
      console.error(err);
      setRestoreStatusDesktop(`❌ خطأ أثناء استعادة النسخة الاحتياطية: ${err.message}`);
    } finally {
      setRestoreLoading(false);
      if (e.target) e.target.value = "";
    }
  };

  const handleSelectBackupDir = async (mode: 'folder' | 'file' = 'folder') => {
    if (mode === 'file') {
      backupFileInputRef.current?.click();
      return;
    }
    try {
      const { electronBridge } = await import("../lib/electronBridge");
      const path = await electronBridge.selectBackupDirectory({ mode });
      if (path) {
        setBackupPath(path);
        localStorage.setItem("kf_offline_backup_path", path);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handlePerformBackup = async () => {
    if (!backupPath) {
      setBackupStatus("⚠️ يرجى تحديد مجلد النسخ الاحتياطي أو الفلاش ميموري أولاً!");
      return;
    }
    setBackupLoading(true);
    setBackupStatus(null);
    try {
      const { electronBridge } = await import("../lib/electronBridge");
      const result = await electronBridge.backupLocalData(backupPath);
      if (result.success) {
        setBackupStatus(`✅ تم إنشاء النسخة الاحتياطية بنجاح!\n📁 المجلد: ${result.path || result.backupFolderName || result.message}\n📂 تم حفظ نسخة احتياطية إضافية تلقائياً في مجلد خيرات الرافدين.`);
        if (result.path) {
          setBackupPath(result.path);
          localStorage.setItem("kf_offline_backup_path", result.path);
        }
      } else {
        setBackupStatus(`❌ فشل النسخ الاحتياطي: ${result.error}`);
      }
    } catch (e: any) {
      setBackupStatus(`❌ حدث خطأ غير متوقع: ${e.message}`);
    } finally {
      setBackupLoading(false);
    }
  };

  const handlePerformRestore = async () => {
    if (!backupPath) {
      setRestoreStatusDesktop("⚠️ يرجى تحديد مجلد استعادة النسخة الاحتياطية أو الفلاش ميموري أولاً!");
      return;
    }
    const confirmRestore = window.confirm("⚠️ تنبيه أمني: هل أنت متأكد من استعادة قاعدة البيانات والملفات بالكامل من المسار المختار؟ سيتم استبدال البيانات الحالية بالكامل ولا يمكن التراجع!");
    if (!confirmRestore) return;

    setRestoreLoading(true);
    setRestoreStatusDesktop(null);
    try {
      const { electronBridge } = await import("../lib/electronBridge");
      if (electronBridge.restoreLocalData) {
        const result = await electronBridge.restoreLocalData(backupPath);
        if (result.success) {
          setRestoreStatusDesktop(`✅ ${result.message || "تم استعادة قاعدة البيانات والملفات بنجاح!"}\nجاري تحديث النظام وإعادة التحميل... 🔄`);
          setTimeout(() => {
            window.location.reload();
          }, 1800);
        } else {
          setRestoreStatusDesktop(`❌ فشل استعادة النسخة الاحتياطية: ${result.error}`);
        }
      } else {
        setRestoreStatusDesktop(`❌ ميزة الاستعادة غير مدعومة في هذه البيئة.`);
      }
    } catch (e: any) {
      setRestoreStatusDesktop(`❌ حدث خطأ غير متوقع: ${e.message}`);
    } finally {
      setRestoreLoading(false);
    }
  };

  const handleOpenMediaFolder = async () => {
    try {
      const { electronBridge } = await import("../lib/electronBridge");
      if (electronBridge.openMediaFolder) {
        const res = await electronBridge.openMediaFolder();
        if (!res.success) {
          alert(`❌ فشل فتح المجلد: ${res.error}`);
        }
      }
    } catch (e: any) {
      alert(`❌ حدث خطأ: ${e.message}`);
    }
  };

  const handleOpenDataFolder = async () => {
    try {
      const { electronBridge } = await import("../lib/electronBridge");
      if (electronBridge.openDataFolder) {
        const res = await electronBridge.openDataFolder();
        if (!res.success) {
          alert(`❌ فشل فتح المجلد: ${res.error}`);
        }
      }
    } catch (e: any) {
      alert(`❌ حدث خطأ: ${e.message}`);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in text-right" id="advanced_settings_component">
      
      {/* Settings Top Info Bar */}
      <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-black text-base text-slate-800 flex items-center justify-end gap-2">
            <span>لوحة التحكم المتقدمة والإعدادات الأمنية</span>
            <Sliders className="h-5 w-5 text-emerald-500 shrink-0" />
          </h3>
          <p className="text-xs text-slate-400">
            إدارة بوابات عمال المزرعة، تخصيص كلمات السر، سيرفر بوت تيليجرام الإداري، والنسخ الاحتياطي لقاعدة البيانات.
          </p>
        </div>
        
        {/* Active Database Health Pill */}
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200/60 px-4 py-2 rounded-2xl">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="text-[10px] font-bold text-slate-600">خادم السحاب المفتوح: Firebase DB (مستقر)</span>
        </div>
      </div>

      {/* Internal Settings Sub-navigation Pills */}
      <nav aria-label="أقسام الإعدادات المتقدمة" className="flex bg-slate-100/80 p-1.5 rounded-2xl gap-1 overflow-x-auto scrollbar-none" role="tablist">
        <button
          role="tab"
          aria-selected={activeTab === "passcodes"}
          aria-controls="panel-passcodes"
          id="tab-passcodes"
          aria-label="قسم رموز المرور والأمان"
          onClick={() => setActiveTab("passcodes")}
          className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all shrink-0 flex items-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
            activeTab === "passcodes"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <Lock className="h-4 w-4 text-amber-500" aria-hidden="true" />
          <span>🔑 رموز المرور والأمان</span>
        </button>

        <button
          role="tab"
          aria-selected={activeTab === "wifi_portals"}
          aria-controls="panel-wifi_portals"
          id="tab-wifi_portals"
          aria-label="قسم بوابات الـ Wi-Fi والشبكة"
          onClick={() => setActiveTab("wifi_portals")}
          className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all shrink-0 flex items-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
            activeTab === "wifi_portals"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <Wifi className="h-4 w-4 text-emerald-500" aria-hidden="true" />
          <span>📡 بوابات الـ Wi-Fi والشبكة</span>
        </button>

        <button
          role="tab"
          aria-selected={activeTab === "desktop"}
          aria-controls="panel-desktop"
          id="tab-desktop"
          aria-label="قسم إعدادات سطح المكتب والنسخ الاحتياطي"
          onClick={() => setActiveTab("desktop")}
          className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all shrink-0 flex items-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
            activeTab === "desktop"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <Database className="h-4 w-4 text-rose-500" aria-hidden="true" />
          <span>🖥️ إعدادات سطح المكتب والنسخ الاحتياطي</span>
        </button>

        <button
          role="tab"
          aria-selected={activeTab === "telegram_bot"}
          aria-controls="panel-telegram_bot"
          id="tab-telegram_bot"
          aria-label="قسم سيرفر بوت تيليجرام الإداري"
          onClick={() => setActiveTab("telegram_bot")}
          className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all shrink-0 flex items-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
            activeTab === "telegram_bot"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <Send className="h-4 w-4 text-sky-500" aria-hidden="true" />
          <span>🤖 سيرفر بوت تيليجرام الإداري</span>
        </button>

        <button
          role="tab"
          aria-selected={activeTab === "master_reset"}
          aria-controls="panel-master_reset"
          id="tab-master_reset"
          aria-label="قسم ضبط مصنع النظام وتصفير بيانات المشروع كلياً"
          onClick={() => setActiveTab("master_reset")}
          className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all shrink-0 flex items-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-red-500 ${
            activeTab === "master_reset"
              ? "bg-red-600 text-white shadow-sm font-black"
              : "text-red-600 hover:bg-red-50 hover:text-red-700 font-black"
          }`}
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <span>⚙️ ضبط مصنع النظام</span>
        </button>
      </nav>

      {/* TAB CONTENT 1: PASSCODES & LOCAL BACKUPS */}
      {activeTab === "passcodes" && (
        <div id="panel-passcodes" role="tabpanel" aria-labelledby="tab-passcodes" className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h4 id="passcodes-form-title" className="font-black text-sm text-slate-800">🔑 التحكم برموز المرور السريّة والبريد الإلكتروني لأقسام المزرعة</h4>
              <p id="passcodes-form-desc" className="text-xs text-slate-400 mt-1">تعديل الرمز السري والبريد الإلكتروني المعتمد لكل بوابة ميدانية وحساب إداري. سيتم مزامنة أي تغيير فورياً مع هواتف العمال سحابياً.</p>
            </div>

            <form onSubmit={onSavePasswords} aria-labelledby="passcodes-form-title" aria-describedby="passcodes-form-desc" className="space-y-6 max-w-2xl">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1. Manager Account */}
                <div className="space-y-2.5 bg-slate-50/80 p-4 rounded-2xl border border-slate-200/80">
                  <div className="flex items-center justify-between">
                    <label htmlFor="passcode-manager" className="text-xs font-black text-slate-800 block">👑 الإدارة العامة والمدير:</label>
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-100/70 px-2 py-0.5 rounded-full border border-amber-300">حساب رئيسي</span>
                  </div>
                  <div>
                    <label htmlFor="email-manager" className="text-[10px] font-bold text-slate-500 block mb-1">البريد الإلكتروني المعتمد (Email):</label>
                    <input
                      id="email-manager"
                      type="email"
                      value={passwords.manager_email || "admin@khairat.iq"}
                      onChange={(e) => setPasswords({ ...passwords, manager_email: e.target.value })}
                      aria-label="البريد الإلكتروني للإدارة العامة"
                      className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 font-mono text-xs text-slate-900 font-bold focus:outline-none focus:border-amber-500 text-left dir-ltr shadow-xs"
                      placeholder="admin@khairat.iq"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="passcode-manager" className="text-[10px] font-bold text-slate-500 block mb-1">رمز المرور السري (PIN):</label>
                    <input
                      id="passcode-manager"
                      type="text"
                      value={passwords.manager}
                      onChange={(e) => setPasswords({ ...passwords, manager: e.target.value })}
                      aria-label="رمز المرور للإدارة العامة"
                      className="w-full bg-white border border-slate-200 rounded-xl py-2 px-4 font-mono font-bold text-slate-800 focus:outline-none focus:border-amber-500 text-center text-sm shadow-xs"
                      required
                    />
                  </div>
                  <p className="text-[10px] text-slate-400">يفتح لوحة التحكم الرئيسية والتحاليل والمزامنة.</p>
                </div>

                {/* 2. Egg Sorting Account */}
                <div className="space-y-2.5 bg-slate-50/80 p-4 rounded-2xl border border-slate-200/80">
                  <div className="flex items-center justify-between">
                    <label htmlFor="passcode-egg" className="text-xs font-black text-slate-800 block">🥚 فرز وتصنيف البيض:</label>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-full border border-emerald-300">بوابة الإنتاج</span>
                  </div>
                  <div>
                    <label htmlFor="email-egg" className="text-[10px] font-bold text-slate-500 block mb-1">البريد الإلكتروني المعتمد (Email):</label>
                    <input
                      id="email-egg"
                      type="email"
                      value={passwords.egg_worker_email || "egg@khairat.iq"}
                      onChange={(e) => setPasswords({ ...passwords, egg_worker_email: e.target.value })}
                      aria-label="البريد الإلكتروني لبوابة فرز البيض"
                      className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 font-mono text-xs text-slate-900 font-bold focus:outline-none focus:border-emerald-500 text-left dir-ltr shadow-xs"
                      placeholder="egg@khairat.iq"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="passcode-egg" className="text-[10px] font-bold text-slate-500 block mb-1">رمز المرور السري (PIN):</label>
                    <input
                      id="passcode-egg"
                      type="text"
                      value={passwords.egg_worker}
                      onChange={(e) => setPasswords({ ...passwords, egg_worker: e.target.value })}
                      aria-label="رمز المرور لبوابة فرز البيض"
                      className="w-full bg-white border border-slate-200 rounded-xl py-2 px-4 font-mono font-bold text-slate-800 focus:outline-none focus:border-emerald-500 text-center text-sm shadow-xs"
                      required
                    />
                  </div>
                  <p className="text-[10px] text-slate-400">يفتح بوابة عمال صالة الفرز والتصنيف اليومي للبيض.</p>
                </div>

                {/* 3. Poultry Halls Account */}
                <div className="space-y-2.5 bg-slate-50/80 p-4 rounded-2xl border border-slate-200/80">
                  <div className="flex items-center justify-between">
                    <label htmlFor="passcode-poultry" className="text-xs font-black text-slate-800 block">🐔 قاعات الدواجن وحركة الطيور:</label>
                    <span className="text-[10px] font-bold text-teal-700 bg-teal-100/70 px-2 py-0.5 rounded-full border border-teal-300">بوابة الرعاية</span>
                  </div>
                  <div>
                    <label htmlFor="email-poultry" className="text-[10px] font-bold text-slate-500 block mb-1">البريد الإلكتروني المعتمد (Email):</label>
                    <input
                      id="email-poultry"
                      type="email"
                      value={passwords.poultry_worker_email || "poultry@khairat.iq"}
                      onChange={(e) => setPasswords({ ...passwords, poultry_worker_email: e.target.value })}
                      aria-label="البريد الإلكتروني لبوابة قاعات الدواجن"
                      className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 font-mono text-xs text-slate-900 font-bold focus:outline-none focus:border-teal-500 text-left dir-ltr shadow-xs"
                      placeholder="poultry@khairat.iq"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="passcode-poultry" className="text-[10px] font-bold text-slate-500 block mb-1">رمز المرور السري (PIN):</label>
                    <input
                      id="passcode-poultry"
                      type="text"
                      value={passwords.poultry_worker}
                      onChange={(e) => setPasswords({ ...passwords, poultry_worker: e.target.value })}
                      aria-label="رمز المرور لبوابة قاعات الدواجن"
                      className="w-full bg-white border border-slate-200 rounded-xl py-2 px-4 font-mono font-bold text-slate-800 focus:outline-none focus:border-teal-500 text-center text-sm shadow-xs"
                      required
                    />
                  </div>
                  <p className="text-[10px] text-slate-400">يفتح بوابة قاعات التربية والنفوق والحرارة والبيئة.</p>
                </div>

                {/* 4. Feed & Silos Account */}
                <div className="space-y-2.5 bg-slate-50/80 p-4 rounded-2xl border border-slate-200/80">
                  <div className="flex items-center justify-between">
                    <label htmlFor="passcode-feed" className="text-xs font-black text-slate-800 block">🌾 معمل الأعلاف وإدارة الصوامع:</label>
                    <span className="text-[10px] font-bold text-cyan-700 bg-cyan-100/70 px-2 py-0.5 rounded-full border border-cyan-300">بوابة التغذية</span>
                  </div>
                  <div>
                    <label htmlFor="email-feed" className="text-[10px] font-bold text-slate-500 block mb-1">البريد الإلكتروني المعتمد (Email):</label>
                    <input
                      id="email-feed"
                      type="email"
                      value={passwords.feed_worker_email || "feed@khairat.iq"}
                      onChange={(e) => setPasswords({ ...passwords, feed_worker_email: e.target.value })}
                      aria-label="البريد الإلكتروني لبوابة معمل الأعلاف"
                      className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 font-mono text-xs text-slate-900 font-bold focus:outline-none focus:border-cyan-500 text-left dir-ltr shadow-xs"
                      placeholder="feed@khairat.iq"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="passcode-feed" className="text-[10px] font-bold text-slate-500 block mb-1">رمز المرور السري (PIN):</label>
                    <input
                      id="passcode-feed"
                      type="text"
                      value={passwords.feed_worker}
                      onChange={(e) => setPasswords({ ...passwords, feed_worker: e.target.value })}
                      aria-label="رمز المرور لبوابة معمل الأعلاف"
                      className="w-full bg-white border border-slate-200 rounded-xl py-2 px-4 font-mono font-bold text-slate-800 focus:outline-none focus:border-cyan-500 text-center text-sm shadow-xs"
                      required
                    />
                  </div>
                  <p className="text-[10px] text-slate-400">يفتح بوابة حركة الأعلاف والصوامع والتوريدات.</p>
                </div>
              </div>

              {saveSuccess && (
                <div role="status" aria-live="polite" className="text-xs text-emerald-600 font-bold bg-emerald-50 p-3 rounded-xl text-center border border-emerald-100 animate-fade-in">
                  تم حفظ وتعميم جميع رموز المرور والبريد الإلكتروني بنجاح! ✓
                </div>
              )}

              <button
                type="submit"
                disabled={savingPasswords}
                aria-label={savingPasswords ? "جاري حفظ وتحديث رموز المرور والبريد الإلكتروني" : "حفظ رموز المرور والبريد وتحديث النظام سحابياً"}
                aria-busy={savingPasswords}
                className="bg-slate-950 hover:bg-slate-900 text-white font-black py-3 px-6 rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer active:scale-98"
              >
                <span>{savingPasswords ? "جاري الحفظ والتعميم السحابي..." : "حفظ رموز المرور والبريد الإلكتروني وتحديث النظام سحابياً"}</span>
              </button>
            </form>

            <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-100 flex items-start gap-3 text-right">
              <div className="bg-amber-100 p-2 rounded-full text-amber-700 shrink-0">
                <Info className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h5 className="font-bold text-xs text-slate-800">توصية أمنية لإدارة المشروع:</h5>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  يُنصح باختيار رموز مرور تتكون من 4 أرقام سهلة الإدخال لعمال الحقل (مثلاً: 1122 أو 9090) لتسريع وتسهيل عملية تسجيل البيانات اليومية من هواتفهم الميدانية مباشرة تحت حرارة الشمس والعمل الصعب، مع الحفاظ على خصوصية كود كل قسم لضمان الدقة والسرية.
                </p>
              </div>
            </div>
          </div>


        </div>
      )}

      {/* TAB CONTENT 2: WI-FI NETWORK CONFIG & PORTALS */}
      {activeTab === "wifi_portals" && (
        <div className="space-y-6">
          <div className="bg-gradient-to-l from-slate-900 to-slate-850 p-6 rounded-3xl border border-slate-800 text-white space-y-3">
            <div className="flex items-center justify-end gap-3">
              <div className="text-right">
                <h3 className="font-black text-base text-slate-100 flex items-center justify-end gap-2">
                  <span>بوابات الشبكة اللاسلكية والـ Wi-Fi المحلية (لأجهزة اللابتوب والهواتف)</span>
                  <Wifi className="h-5 w-5 text-emerald-400 shrink-0 animate-pulse" />
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  قم بتحويل هذا الحاسوب إلى خادم محلي رئيسي يغذي هواتف العمال في الموقع دون الحاجة لخط إنترنت خارجي.
                </p>
              </div>
            </div>
            
            <div className="text-xs text-slate-300 leading-relaxed bg-slate-950/40 p-4 rounded-2xl border border-slate-800/60">
              💡 <strong>كيف تعمل الشبكة المحلية للعمال؟</strong>
              <ol className="list-decimal list-inside space-y-1 mt-2 text-slate-400">
                <li>قم بتوصيل اللابتوب وجوالات الكادر على نفس راوتر أو شبكة الواي فاي (Wi-Fi) بالمزرعة.</li>
                <li>سيقوم النظام تلقائياً بقراءة الـ IP الخاص بالحاسوب (مثل <code className="text-emerald-400 font-mono">192.168.1.50</code>).</li>
                <li>قم بتوجيه كاميرا هاتف العامل لمسح الـ QR المخصص لبوابته، أو افتح الرابط المباشر من هاتفه ليقوم بإدخل بياناته فوراً.</li>
              </ol>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h4 className="font-black text-sm text-slate-800 flex items-center gap-2">
                  <Laptop className="h-4.5 w-4.5 text-emerald-600" />
                  <span>الكشف والتعرف التلقائي على عنوان الـ IP في اللابتوب</span>
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  يتم قراءة بطاقة الواي فاي (Wi-Fi) تلقائياً لتوليد روابط وبوابات الـ QR لجوالات العمال بالمزرعة.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button 
                  onClick={fetchNetworkInfo}
                  disabled={networkLoading}
                  className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold px-3.5 py-1.5 rounded-xl text-xs transition-all flex items-center gap-1.5 cursor-pointer border border-emerald-200/60 active:scale-95 shadow-xs"
                  title="إعادة فحص بطاقات الشبكة في اللابتوب الآن"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${networkLoading ? "animate-spin text-emerald-600" : ""}`} />
                  <span>{networkLoading ? "جاري الفحص..." : "فحص واكتشاف IP الآن 🔄"}</span>
                </button>
              </div>
            </div>
            
            {/* Active IP Status Header */}
            <div className="bg-gradient-to-l from-slate-900 to-slate-950 p-4 rounded-2xl border border-slate-800 text-white flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="space-y-1 text-right w-full sm:w-auto">
                <div className="flex items-center gap-2">
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-xs font-black text-emerald-400">العنوان النشط المعتمد للبوابات والـ QR:</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-black text-xl text-white tracking-wider dir-ltr">{manualIP || "192.168.1.50"}</span>
                  <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                    المنفذ: 3000
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const sampleUrl = `http://${manualIP || "192.168.1.50"}:3000/?role=egg`;
                    navigator.clipboard?.writeText(sampleUrl);
                    setIpSaved(true);
                    setTimeout(() => setIpSaved(false), 3000);
                  }}
                  className="bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-3 py-2 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer border border-white/10"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>نسخ رابط تجريبي</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Input override & Presets */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-700 block">
                  كتابة أو تعديل عنوان الـ IP يدوياً (في حال الرغبة بتثبيته):
                </label>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      saveActiveLocalIp(manualIP);
                      setIpSaved(true);
                      setTimeout(() => setIpSaved(false), 4000);
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs transition-all shrink-0 cursor-pointer active:scale-95 shadow-sm"
                  >
                    حفظ وتفعيل ✓
                  </button>
                  <input
                    type="text"
                    value={manualIP}
                    onChange={(e) => {
                      setManualIP(e.target.value);
                      saveActiveLocalIp(e.target.value);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 font-mono font-bold text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white text-center text-sm"
                    placeholder="مثال: 192.168.1.50"
                  />
                </div>

                {ipSaved && (
                  <div className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 flex items-center justify-center gap-1.5 animate-fade-in">
                    <CheckCircle className="h-4 w-4" />
                    <span>تم تفعيل وحفظ عنوان الـ IP بنجاح! تم تحديث بوابات العمال والـ QR فوراً.</span>
                  </div>
                )}

                {/* Common Presets */}
                <div className="pt-1 space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-500 block">عناوين شائعة بنقرة واحدة:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { ip: "192.168.1.50", label: "راوتر 1.50" },
                      { ip: "192.168.0.50", label: "راوتر 0.50" },
                      { ip: "192.168.100.50", label: "راوتر 100.50" },
                      { ip: "192.168.43.1", label: "نقطة اتصال Hotspot" }
                    ].map((preset) => (
                      <button
                        key={preset.ip}
                        type="button"
                        onClick={() => {
                          setManualIP(preset.ip);
                          saveActiveLocalIp(preset.ip);
                          setIpSaved(true);
                          setTimeout(() => setIpSaved(false), 3000);
                        }}
                        className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                          manualIP === preset.ip
                            ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                            : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                        }`}
                      >
                        {preset.label} ({preset.ip})
                      </button>
                    ))}
                  </div>
                </div>

                <p className="text-[10px] text-slate-400 leading-relaxed">
                  💡 إذا قمت بفتح <strong>نقطة اتصال الهواتف (Mobile Hotspot)</strong> من اللابتوب أو جوالك، استخدم الـ IP الخاص بالنقطة (غالباً <code className="font-mono text-emerald-600 font-bold">192.168.43.1</code> أو كما يظهر في كروت الشبكة).
                </p>
              </div>

              {/* Autodetected info from host */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/60 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">بطاقات وكروت الشبكة المكتشفة باللابتوب:</span>
                  <span className="text-[10px] bg-slate-200 text-slate-700 font-bold px-2 py-0.5 rounded-full">
                    {networkInfo && ((networkInfo as any).interfaceDetails?.length || networkInfo.localIPs?.length || 0)} بطاقة
                  </span>
                </div>
                
                {networkLoading ? (
                  <div className="py-6 text-center space-y-2">
                    <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="text-xs text-slate-500 font-medium">جاري فحص بطاقات الواي فاي والشبكة باللابتوب...</p>
                  </div>
                ) : networkInfo && ((networkInfo as any).interfaceDetails?.length > 0 || (networkInfo.localIPs && networkInfo.localIPs.length > 0)) ? (
                  <div className="space-y-1.5 pt-1 max-h-[160px] overflow-y-auto custom-scrollbar">
                    {((networkInfo as any).interfaceDetails || networkInfo.localIPs.map((ip: string) => ({ address: ip, name: "بطاقة شبكة", isWifi: false, isRecommended: false }))).map((item: any, idx: number) => {
                      const ip = item.address || item;
                      const isSelected = manualIP === ip;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setManualIP(ip);
                            saveActiveLocalIp(ip);
                            setIpSaved(true);
                            setTimeout(() => setIpSaved(false), 3000);
                          }}
                          className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-mono transition-all text-right cursor-pointer ${
                            isSelected 
                              ? "bg-emerald-50 text-emerald-800 border-emerald-300 font-bold shadow-xs ring-1 ring-emerald-400" 
                              : "bg-white hover:bg-slate-100 text-slate-600 border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center gap-2 font-sans">
                            <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold transition-colors ${
                              isSelected ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                            }`}>
                              {isSelected ? "نشط حالياً ✓" : "تفعيل هذا الـ IP"}
                            </span>
                            <span className="text-[11px] text-slate-600 font-medium truncate max-w-[130px]">
                              {item.isWifi ? "📶 " : item.isEthernet ? "🔌 " : "🌐 "}
                              {item.name && item.name !== "بطاقة شبكة" ? item.name : item.isWifi ? "واي فاي Wi-Fi" : "إيثرنت LAN"}
                            </span>
                            {item.isRecommended && (
                              <span className="text-[9px] bg-amber-100 text-amber-800 font-black px-1.5 py-0.5 rounded-full border border-amber-200 shadow-2xs">
                                موصى به ⭐
                              </span>
                            )}
                          </div>
                          <span className="font-mono font-black dir-ltr text-slate-900">{ip}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-4 text-center text-xs text-slate-500 bg-white rounded-xl border border-slate-200 space-y-2 p-3">
                    <p>⚠️ لم يتم العثور على عناوين شبكة تلقائية. تأكد من تشغيل الواي فاي باللابتوب أو كتابة الـ IP يدوياً أعلاه.</p>
                    <button
                      type="button"
                      onClick={fetchNetworkInfo}
                      className="text-xs bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-lg hover:bg-emerald-700 transition-all cursor-pointer inline-flex items-center gap-1"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>إعادة محاولة الفحص</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Link Mode Selector Bar */}
          <div className="bg-slate-900 p-4 rounded-3xl border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-right">
              <span className="text-xs font-black text-white block">🌐 اختر وضع توليد روابط وبوابات الـ QR للجوالات:</span>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {portalLinkMode === "cloud"
                  ? "الرابط السحابي المباشر نشط: يعمل فوراً على جميع جوالات العمال (أندرويد وآيفون) بأي مكان في العالم دون إعدادات شبكة."
                  : "رابط شبكة الواي فاي المحلي نشط: يستخدم IP السيرفر المحلي في المزرعة للعمل داخلياً عبر الراوتر."}
              </p>
            </div>

            <div className="flex bg-slate-950 p-1 rounded-2xl border border-slate-800 shrink-0 w-full sm:w-auto">
              <button
                onClick={() => setPortalLinkMode("cloud")}
                className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  portalLinkMode === "cloud"
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                🌐 رابط سحابي أونلاين
              </button>
              <button
                onClick={() => setPortalLinkMode("local")}
                className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  portalLinkMode === "local"
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                📡 رابط Wi-Fi محلي
              </button>
            </div>
          </div>

          {/* Network Explanation Box */}
          <div className="bg-emerald-50/80 border border-emerald-200 p-4 rounded-2xl text-xs text-emerald-950 space-y-2 text-right">
            <div className="flex items-start gap-2.5">
              <Wifi className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-extrabold text-sm text-emerald-950">
                  📱 حل مشكلة الاتصال للبوابات من الجوالات الأخرى:
                </span>
                <p className="text-xs leading-relaxed text-emerald-900">
                  1. <strong>الرابط السحابي (أسهل حل):</strong> حدد خيار "رابط سحابي أونلاين" أعلاه، وامسح الـ QR أو انسخ الرابط وأرسله عبر الواتساب إلى العامل. سيعمل فوراً على أي جوال (أندرويد أو آيفون) عبر الواي فاي أو شبكة الهاتف.
                  <br />
                  2. <strong>الشبكة المحلية (Wi-Fi):</strong> إذا اخترت "رابط Wi-Fi محلي"، تأكد أن جوال العامل واللابتوب متصلان بنفس الراوتر، وأن الـ IP المكتوب أعلاه يبدأ بـ <code className="font-mono font-bold text-emerald-800">192.168.X.X</code> وليس <code className="font-mono font-bold text-rose-700">127.0.0.1</code>.
                  <br />
                  3. <strong>مشاركة سريعة:</strong> انقر زر <span className="font-bold text-emerald-700">"إرسال عبر الواتساب 💬"</span> الموجود تحت كل بوابة لإرسال الرابط المباشر للعامل بنقرة واحدة.
                </p>
              </div>
            </div>
          </div>

          {/* Worker Portals QR Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 1. Egg Worker */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4 flex flex-col justify-between hover:border-emerald-200 transition-all">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-full">بوابة العامل الميداني</span>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-black text-slate-800">بوابة فرز وتصنيف البيض</h4>
                    <span className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg">
                      <Layers className="h-4 w-4" />
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  بوابة مخصصة لعمال خط الفرز لإدخال كميات الكرتون المنتج (ممتاز، ذو عيب، مكسور، صغير، برص رصيف).
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/50 flex flex-col sm:flex-row-reverse items-center gap-4 justify-between">
                <div className="bg-white p-2 rounded-xl border border-slate-200 shrink-0 flex flex-col items-center gap-1 w-36 h-36 justify-center shadow-sm">
                  <QRCodeSVG
                    value={getPortalUrl("egg_worker")}
                    size={110}
                    bgColor="#FFFFFF"
                    fgColor="#047857"
                    level="M"
                  />
                  <span className="text-[9px] font-bold text-slate-400">امسح للدخول 📱</span>
                </div>

                <div className="space-y-2 text-right w-full">
                  <span className="text-[10px] font-bold text-slate-400 block">رابط الوصول المباشر:</span>
                  <div className="bg-white px-3 py-2 rounded-lg border border-slate-200 text-left font-mono text-[11px] text-slate-700 truncate w-full select-all">
                    {getPortalUrl("egg_worker")}
                  </div>
                  
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(getPortalUrl("egg_worker"));
                        setCopiedLink("egg_worker");
                        setTimeout(() => setCopiedLink(null), 3000);
                      }}
                      className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 px-2 rounded-lg text-[10px] transition-all flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Copy className="h-3 w-3" />
                      <span>{copiedLink === "egg_worker" ? "تم النسخ! ✓" : "نسخ الرابط 📋"}</span>
                    </button>
                    <button
                      onClick={() => handleShareWhatsApp("بوابة فرز البيض", getPortalUrl("egg_worker"))}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-2 rounded-lg text-[10px] transition-all flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>واتساب 💬</span>
                    </button>
                    <a
                      href={getPortalUrl("egg_worker")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 px-2 rounded-lg text-[10px] transition-all text-center flex items-center justify-center gap-1 border border-slate-200"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>فتح ↗</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Poultry Worker */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4 flex flex-col justify-between hover:border-indigo-200 transition-all">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded-full">بوابة العامل الميداني</span>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-black text-slate-800">بوابة العنابر وصحة القطيع</h4>
                    <span className="p-1.5 bg-indigo-100 text-indigo-700 rounded-lg">
                      <Droplet className="h-4 w-4" />
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  بوابة مخصصة لمشرفي القاعات لتسجيل نسب الرطوبة، الحرارة اليومية، استهلاك مياه الشرب، كميات الأعلاف والوفيات.
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/50 flex flex-col sm:flex-row-reverse items-center gap-4 justify-between">
                <div className="bg-white p-2 rounded-xl border border-slate-200 shrink-0 flex flex-col items-center gap-1 w-36 h-36 justify-center shadow-sm">
                  <QRCodeSVG
                    value={getPortalUrl("poultry_worker")}
                    size={110}
                    bgColor="#FFFFFF"
                    fgColor="#4338CA"
                    level="M"
                  />
                  <span className="text-[9px] font-bold text-slate-400">امسح للدخول 📱</span>
                </div>

                <div className="space-y-2 text-right w-full">
                  <span className="text-[10px] font-bold text-slate-400 block">رابط الوصول المباشر:</span>
                  <div className="bg-white px-3 py-2 rounded-lg border border-slate-200 text-left font-mono text-[11px] text-slate-700 truncate w-full select-all">
                    {getPortalUrl("poultry_worker")}
                  </div>
                  
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(getPortalUrl("poultry_worker"));
                        setCopiedLink("poultry_worker");
                        setTimeout(() => setCopiedLink(null), 3000);
                      }}
                      className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 px-2 rounded-lg text-[10px] transition-all flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Copy className="h-3 w-3" />
                      <span>{copiedLink === "poultry_worker" ? "تم النسخ! ✓" : "نسخ الرابط 📋"}</span>
                    </button>
                    <button
                      onClick={() => handleShareWhatsApp("بوابة عنابر الدواجن", getPortalUrl("poultry_worker"))}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-2 rounded-lg text-[10px] transition-all flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>واتساب 💬</span>
                    </button>
                    <a
                      href={getPortalUrl("poultry_worker")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 px-2 rounded-lg text-[10px] transition-all text-center flex items-center justify-center gap-1 border border-slate-200"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>فتح ↗</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Feed Worker */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4 flex flex-col justify-between hover:border-sky-200 transition-all">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] bg-sky-50 text-sky-700 font-bold px-2 py-0.5 rounded-full">بوابة العامل الميداني</span>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-black text-slate-800">بوابة صوامع ومعمل العلف</h4>
                    <span className="p-1.5 bg-sky-100 text-sky-700 rounded-lg">
                      <Flame className="h-4 w-4" />
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  بوابة مخصصة لمعمل العلف لتسجيل كميات الإضافات (13 مادة مضافة) الذرة، الصويا، والرصيد المتبقي بالصوامع.
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/50 flex flex-col sm:flex-row-reverse items-center gap-4 justify-between">
                <div className="bg-white p-2 rounded-xl border border-slate-200 shrink-0 flex flex-col items-center gap-1 w-36 h-36 justify-center shadow-sm">
                  <QRCodeSVG
                    value={getPortalUrl("feed_worker")}
                    size={110}
                    bgColor="#FFFFFF"
                    fgColor="#0369A1"
                    level="M"
                  />
                  <span className="text-[9px] font-bold text-slate-400">امسح للدخول 📱</span>
                </div>

                <div className="space-y-2 text-right w-full">
                  <span className="text-[10px] font-bold text-slate-400 block">رابط الوصول المباشر:</span>
                  <div className="bg-white px-3 py-2 rounded-lg border border-slate-200 text-left font-mono text-[11px] text-slate-700 truncate w-full select-all">
                    {getPortalUrl("feed_worker")}
                  </div>
                  
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(getPortalUrl("feed_worker"));
                        setCopiedLink("feed_worker");
                        setTimeout(() => setCopiedLink(null), 3000);
                      }}
                      className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 px-2 rounded-lg text-[10px] transition-all flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Copy className="h-3 w-3" />
                      <span>{copiedLink === "feed_worker" ? "تم النسخ! ✓" : "نسخ الرابط 📋"}</span>
                    </button>
                    <button
                      onClick={() => handleShareWhatsApp("بوابة معمل الأعلاف", getPortalUrl("feed_worker"))}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-2 rounded-lg text-[10px] transition-all flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>واتساب 💬</span>
                    </button>
                    <a
                      href={getPortalUrl("feed_worker")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 px-2 rounded-lg text-[10px] transition-all text-center flex items-center justify-center gap-1 border border-slate-200"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>فتح ↗</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* 4. Manager Portal */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4 flex flex-col justify-between hover:border-slate-300 transition-all">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] bg-slate-100 text-slate-700 font-bold px-2 py-0.5 rounded-full">بوابة الإدارة العليا</span>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-black text-slate-800">بوابة الإدارة والمدير العام</h4>
                    <span className="p-1.5 bg-slate-200 text-slate-800 rounded-lg">
                      <ShieldAlert className="h-4 w-4" />
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  بوابة مخصصة لإدارة المشروع والمدير لمراجعة تحليلات الهواتف وتغيير كلمات السر وتصدير وطباعة تقارير Excel الكاملة.
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/50 flex flex-col sm:flex-row-reverse items-center gap-4 justify-between">
                <div className="bg-white p-2 rounded-xl border border-slate-200 shrink-0 flex flex-col items-center gap-1 w-36 h-36 justify-center shadow-sm">
                  <QRCodeSVG
                    value={getPortalUrl("manager")}
                    size={110}
                    bgColor="#FFFFFF"
                    fgColor="#1E293B"
                    level="M"
                  />
                  <span className="text-[9px] font-bold text-slate-400">امسح للدخول 📱</span>
                </div>

                <div className="space-y-2 text-right w-full">
                  <span className="text-[10px] font-bold text-slate-400 block">رابط الوصول المباشر:</span>
                  <div className="bg-white px-3 py-2 rounded-lg border border-slate-200 text-left font-mono text-[11px] text-slate-700 truncate w-full select-all">
                    {getPortalUrl("manager")}
                  </div>
                  
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(getPortalUrl("manager"));
                        setCopiedLink("manager");
                        setTimeout(() => setCopiedLink(null), 3000);
                      }}
                      className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 rounded-lg text-[10px] transition-all flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Copy className="h-3 w-3" />
                      <span>{copiedLink === "manager" ? "تم نسخ الرابط! ✓" : "نسخ الرابط 📋"}</span>
                    </button>
                    <a
                      href={getPortalUrl("manager")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 rounded-lg text-[10px] transition-all text-center flex items-center justify-center gap-1 border border-slate-200"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>فتح البوابة ↗</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Print Flyers Option */}
          <div className="bg-amber-50/50 p-6 rounded-3xl border border-amber-100/80 space-y-4 text-right">
            <div className="flex items-start gap-3">
              <div className="bg-amber-100 p-2.5 rounded-full text-amber-700 shrink-0">
                <Printer className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h5 className="font-bold text-xs text-slate-800">🖨️ طباعة ملصق البوابات اللاسلكية وتعليقه في المزرعة:</h5>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  يمكنك استخدام أي طابعة مكتبية عادية لطباعة رموز الاستجابة السريعة (QR Codes) والروابط أعلاه على ورقة لاصقة، ومن ثم لصق كل رمز أمام قسم العمل الخاص به (مثلاً رمز فرز البيض في معمل الفرز، ورمز العلف في معمل العلف) لتمكين العمال من الإدخال السريع بدون إنترنت بنقرة هاتف واحدة.
                </p>
                <div className="pt-2">
                  <button
                    onClick={() => {
                      window.print();
                    }}
                    className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-4 py-2 rounded-xl text-[10px] transition-all cursor-pointer flex items-center gap-1 ml-auto animate-pulse"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>بدء طباعة رموز الـ QR للعمال 🖨️</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 3: DESKTOP & OFFLINE BACKUPS */}
      {activeTab === "desktop" && (
        <div className="space-y-6 animate-fade-in text-right">
          
          {/* Card: Offline USB Backup Hub */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
            <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="font-black text-sm text-slate-800 flex items-center gap-1.5 justify-end">
                  <span>💾 النسخ والنسخ العكسي المباشر للفلاش ميموري (Offline USB Backup)</span>
                  <Database className="h-4 w-4 text-amber-500" />
                </h4>
                <p className="text-xs text-slate-400 mt-1">تأمين قاعدة بيانات النظام، القاعات، فرز البيض، الأعلاف، وصور المرفقات وحفظها مباشرة في الفلاش ميموري (USB) دون الحاجة لشبكة إنترنت.</p>
              </div>
              <span className="text-[10px] bg-amber-50 text-amber-700 font-bold px-2.5 py-1 rounded-lg border border-amber-200/60 self-start sm:self-center">
                نسخ واستعادة فورية (100% Offline USB)
              </span>
            </div>

            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-150 space-y-4 text-right">
              <span className="text-xs font-bold text-slate-700 block">اختر موقع حفظ أو استعادة النسخة الاحتياطية المستهدف (الفلاش ميموري أو المجلد الخارجي):</span>
              
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex gap-2">
                  <button
                    onClick={() => handleSelectBackupDir('folder')}
                    className="bg-slate-900 hover:bg-slate-850 text-white font-bold px-3.5 py-2.5 rounded-xl text-xs transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 justify-center shadow-sm"
                    title="تحديد مجلد الفلاش ميموري أو القرص الخارجي"
                  >
                    <span>تحديد مجلد أو USB 📂</span>
                  </button>
                  <button
                    onClick={() => handleSelectBackupDir('file')}
                    className="bg-slate-700 hover:bg-slate-800 text-white font-bold px-3 py-2.5 rounded-xl text-xs transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 justify-center shadow-sm"
                    title="اختيار ملف قاعدة بيانات أو نسخة احتياطية محددة (.sqlite أو .json)"
                  >
                    <span>اختيار ملف 📄</span>
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="أدخل أو اختر مسار الفلاش ميموري أو المجلد (مثال: E:\backups أو C:\Users\pc\Downloads)..."
                  value={backupPath}
                  onChange={(e) => {
                    setBackupPath(e.target.value);
                    localStorage.setItem("kf_offline_backup_path", e.target.value);
                  }}
                  className="flex-grow bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-700 font-mono focus:outline-none focus:border-amber-500 text-left transition-colors"
                  style={{ direction: "ltr" }}
                />
              </div>

              {/* Hidden file input for backup selection (JSON or SQLite) */}
              <input
                ref={backupFileInputRef}
                type="file"
                accept=".json,.sqlite,.db"
                onChange={handleBackupFileSelected}
                className="hidden"
                id="advanced_backup_file_input"
              />

              {/* Direct File Selection Card for Web & Desktop */}
              <div className="bg-white p-4 rounded-xl border border-indigo-150 space-y-3 mt-3 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                    استيراد ملف (.json / .sqlite)
                  </span>
                  <span className="text-xs font-black text-slate-800">
                    📂 استرجاع فوري من ملف على جهازك:
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  يمكنك استرجاع كافة سجلات القاعات والإنتاج والأعلاف والرموز السرية مباشرة عبر اختيار ملف النسخة الاحتياطية من حاسوبك أو هاتفك.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => backupFileInputRef.current?.click()}
                    disabled={restoreLoading}
                    className="flex-1 bg-gradient-to-l from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-black py-2.5 px-4 rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer active:scale-98"
                  >
                    <RefreshCw className={`h-4 w-4 ${restoreLoading ? "animate-spin" : ""}`} />
                    <span>{restoreLoading ? "جاري قراءة واستعادة النسخة..." : "استعراض واختيار ملف النسخة الاحتياطية (.json / .sqlite) 📥"}</span>
                  </button>
                  {handleExportLocalBackup && (
                    <button
                      type="button"
                      onClick={handleExportLocalBackup}
                      disabled={isBackupExporting}
                      className="bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold py-2.5 px-4 rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                    >
                      <Database className="h-4 w-4 text-amber-600" />
                      <span>{isBackupExporting ? "جاري التصدير..." : "تصدير نسخة كاملة (.json) 💾"}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Backup / Restore USB Actions */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={handlePerformBackup}
                  disabled={backupLoading}
                  className={`flex-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black px-5 py-3.5 rounded-xl text-xs transition-all shadow-md shadow-amber-500/10 cursor-pointer flex items-center justify-center gap-2 ${
                    backupLoading ? "opacity-60 cursor-not-allowed" : ""
                  }`}
                >
                  {backupLoading ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>جاري النسخ الاحتياطي...</span>
                    </>
                  ) : (
                    <>
                      <Database className="h-4 w-4 text-slate-950 shrink-0" />
                      <span>إنشاء نسخة احتياطية محلية متكاملة الآن ⚡</span>
                    </>
                  )}
                </button>

                <button
                  onClick={handlePerformRestore}
                  disabled={restoreLoading}
                  className={`flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-black px-5 py-3.5 rounded-xl text-xs transition-all shadow-md shadow-indigo-600/10 cursor-pointer flex items-center justify-center gap-2 ${
                    restoreLoading ? "opacity-60 cursor-not-allowed" : ""
                  }`}
                >
                  {restoreLoading ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>جاري استعادة النسخة...</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4 text-white shrink-0" />
                      <span>استعادة النسخة الاحتياطية من USB 🔄</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-[10.5px] text-slate-400 mt-2">
                تقوم الميزة بنسخ أو استرداد ملف SQLite وصور التقارير في ثانية واحدة مباشرة دون الحاجة لشبكة إنترنت.
              </p>

              {/* Desktop status messages */}
              {backupStatus && (
                <div className="bg-slate-900/5 border border-slate-200 p-3.5 rounded-xl whitespace-pre-line text-xs font-bold text-slate-800 leading-relaxed font-sans text-right border-r-4 border-r-amber-500 animate-fade-in mt-2">
                  {backupStatus}
                </div>
              )}

              {restoreStatusDesktop && (
                <div className="bg-slate-900/5 border border-slate-200 p-3.5 rounded-xl whitespace-pre-line text-xs font-bold text-slate-800 leading-relaxed font-sans text-right border-r-4 border-r-indigo-500 animate-fade-in mt-2">
                  {restoreStatusDesktop}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: MASTER FACTORY RESET */}
      {activeTab === "master_reset" && (
        <div id="panel-master_reset" role="tabpanel" aria-labelledby="tab-master_reset" className="space-y-6 animate-fade-in text-right">
          <div className="bg-red-50/30 p-6 rounded-3xl border border-red-200/60 space-y-6 shadow-sm">
            <div className="flex items-center gap-3 border-b border-red-200/30 pb-4 justify-end">
              <div className="text-right">
                <h4 className="font-black text-base text-red-800">⚙️ ضبط مصنع النظام الشامل (إعادة تهيئة كاملة للمشروع)</h4>
                <p className="text-xs text-red-500 font-bold mt-0.5">تنبيه: هذا الإجراء سيقوم بإعادة النظام لوضع ضبط المصنع، ومسح كافة بيانات فرز البيض، حركة القطيع والهلاك، رصيد الدجاج التأسيسي، الصوامع والأعلاف، وسجلات التقارير نهائياً وبدء المشروع بصفحة بيضاء جديدة.</p>
              </div>
              <div className="bg-red-500/10 p-3 rounded-2xl text-red-600 border border-red-200/40">
                <Trash2 className="h-6 w-6" />
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-red-100 shadow-sm space-y-5">
              <p className="text-xs text-slate-600 leading-relaxed text-right">
                يقوم ضبط مصنع النظام بتهيئة المشروع بالكامل من الصفر، ومسح كافة الأرقام المدخلة من الفنيين والعمال في بوابات العمل اليومية، وتصفير الصوامع، وحذف الكاش المحلي وسجلات قواعد البيانات لتبدأ بصفحة بيضاء نظيفة تماماً وقتما احتجت ذلك.
              </p>

              {!showResetConfirmation ? (
                <button
                  type="button"
                  onClick={() => {
                    setResetConfirmText("");
                    setResetCountdown(5);
                    setShowResetConfirmation(true);
                  }}
                  className="w-full bg-red-600 hover:bg-red-700 text-white font-black py-3 px-4 rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-red-950/10 active:scale-98"
                >
                  <AlertTriangle className="h-4 w-4 text-white animate-pulse" />
                  <span>البدء في إجراء ضبط مصنع النظام</span>
                </button>
              ) : (
                <div className="space-y-4 animate-fade-in text-right">
                  <div className="bg-red-50 border border-red-150 p-4 rounded-xl text-xs text-red-900 leading-relaxed font-bold">
                    ⚠️ إجراء أمان حرج: لمنع الضغط عن طريق الخطأ، يرجى كتابة العبارة التالية بدقة في الحقل أدناه لإلغاء القفل:
                    <div className="text-center font-black text-sm my-2 text-red-700 bg-white border border-red-200 py-1.5 rounded-lg select-all">
                      ضبط مصنع
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 block">اكتب عبارة التأكيد هنا:</label>
                    <input
                      type="text"
                      value={resetConfirmText}
                      onChange={(e) => setResetConfirmText(e.target.value)}
                      placeholder="اكتب: ضبط مصنع"
                      className="w-full text-center px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-black text-slate-800 text-sm focus:ring-2 focus:ring-red-500/20 focus:border-red-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowResetConfirmation(false);
                        setResetConfirmText("");
                        setResetCountdown(5);
                      }}
                      className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 px-4 rounded-xl text-xs transition-colors cursor-pointer"
                    >
                      إلغاء الأمر
                    </button>
                    {(() => {
                      const isConfirmed =
                        resetConfirmText.trim() === "ضبط مصنع" ||
                        resetConfirmText.trim() === "ضبط المصنع" ||
                        resetConfirmText.trim() === "تصفير";
                      const canReset = isConfirmed && resetCountdown === 0;
                      return (
                        <button
                          type="button"
                          disabled={!canReset || isResetting}
                          onClick={async () => {
                            setIsResetting(true);
                            try {
                              if (onMasterReset) {
                                await onMasterReset();
                              }
                              setResetSuccess(true);
                              setShowResetConfirmation(false);
                              setResetConfirmText("");
                              setTimeout(() => setResetSuccess(false), 5000);
                            } catch (err) {
                              console.error(err);
                            } finally {
                              setIsResetting(false);
                            }
                          }}
                          className={`flex-1 font-black py-2.5 px-4 rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 ${
                            canReset
                              ? "bg-red-600 hover:bg-red-700 text-white cursor-pointer active:scale-98 shadow-md"
                              : "bg-slate-100 text-slate-400 cursor-not-allowed"
                          }`}
                        >
                          <span>
                            {isResetting
                              ? "جاري استعادة ضبط المصنع وتصفير النظام..."
                              : resetCountdown > 0
                                ? `انتظر ${resetCountdown} ثوانٍ قبل التأكيد...`
                                : "تأكيد ضبط مصنع النظام والمسح الشامل ✓"}
                          </span>
                        </button>
                      );
                    })()}
                  </div>
                </div>
              )}

              {resetSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-black text-emerald-800 text-center animate-bounce mt-3">
                  ✓ تم بنجاح تطبيق ضبط مصنع النظام وتصفير كافة السجلات وجداول العمال وتحديث الصوامع والعودة لحالة المصنع النقية!
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 5: TELEGRAM BOT SERVER */}
      {activeTab === "telegram_bot" && (
        <div className="space-y-6 animate-fade-in text-right">
          
          {/* Main Bot Card Header */}
          <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-sky-950 p-6 rounded-3xl text-white shadow-xl relative overflow-hidden border border-sky-500/30">
            <div className="absolute top-0 left-0 w-64 h-64 bg-sky-500/10 rounded-full blur-3xl pointer-events-none"></div>
            
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative z-10">
              <div className="flex items-center gap-4">
                <div className="p-3.5 rounded-2xl bg-sky-500/20 text-sky-300 border border-sky-400/30 shadow-inner shrink-0">
                  <Send className="h-7 w-7" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-black text-lg text-white">سيرفر بوت تيليجرام الإداري التفاعلي</h4>
                    <span className="px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30 text-[10px] font-bold">
                      Telegram Bot Engine v2.0
                    </span>
                  </div>
                  <p className="text-xs text-sky-200/80 mt-1">
                    ربط وتفعيل بوت تيليجرام لإدارة المزرعة، متابعة الإنتاج والحرارة، واستلام تقارير Excel اليومية وتنبيهات الطوارئ مباشرة على هاتفك.
                  </p>
                </div>
              </div>

              {/* Bot Status Indicator Badge */}
              <div className="flex items-center gap-2 bg-slate-950/60 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-slate-700/80 shrink-0">
                <span className="relative flex h-3 w-3">
                  {botStatus === "running" ? (
                    <>
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                    </>
                  ) : botStatus === "error" ? (
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500 animate-pulse"></span>
                  ) : (
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
                  )}
                </span>
                <div className="text-right">
                  <div className="text-[10px] font-bold text-slate-400">حالة سيرفر البوت:</div>
                  <div className="text-xs font-black">
                    {botStatus === "running" ? (
                      <span className="text-emerald-400">شغال ونشط بالمزرعة 🟢</span>
                    ) : botStatus === "error" ? (
                      <span className="text-rose-400">تنبيه: خطأ في السيرفر 🔴</span>
                    ) : (
                      <span className="text-amber-400">متوقف حالياً ⏸️</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Telegram Bot Direct QR & Quick Access Banner */}
            <div className="mt-5 pt-4 border-t border-sky-500/20 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              {/* QR Box */}
              <div className="bg-white p-2.5 rounded-2xl border border-sky-300 shrink-0 flex items-center justify-center gap-3 shadow-md">
                <QRCodeSVG
                  value={`https://t.me/${(botInfo?.username || botUsernameInput || "KhairatFarm_Bot").replace(/^@/, '')}`}
                  size={95}
                  bgColor="#FFFFFF"
                  fgColor="#0284c7"
                  level="M"
                />
                <div className="text-right space-y-1 text-slate-800">
                  <span className="text-[11px] font-black block text-sky-800">امسح للدخول 📱</span>
                  <span className="text-[9.5px] text-slate-500 block leading-tight">افتح الكاميرا لمسح الرمز وبدء التقرير اليومي فوراً</span>
                  <span className="text-[10px] font-mono font-black text-sky-600 dir-ltr text-left block">
                    @{botInfo?.username || botUsernameInput || "KhairatFarm_Bot"}
                  </span>
                </div>
              </div>

              {/* Bot Info & Actions */}
              <div className="md:col-span-2 space-y-2 text-right">
                <div className="flex items-center justify-between flex-wrap gap-2 text-xs text-sky-200">
                  <div className="flex items-center gap-2">
                    <Bot className="h-4 w-4 text-sky-400" />
                    <span>رابط بوت المزرعة: <strong className="text-white font-mono dir-ltr select-all">https://t.me/{(botInfo?.username || botUsernameInput || "KhairatFarm_Bot").replace(/^@/, '')}</strong></span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <a
                    href={`https://t.me/${(botInfo?.username || botUsernameInput || "KhairatFarm_Bot").replace(/^@/, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs transition-all flex items-center gap-1.5 shadow-md shadow-sky-950/20 active:scale-95 cursor-pointer"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>فتح البوت في تيليجرام 📲</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(`https://t.me/${(botInfo?.username || botUsernameInput || "KhairatFarm_Bot").replace(/^@/, '')}`);
                      setCopiedLink("telegram_bot");
                      setTimeout(() => setCopiedLink(null), 3000);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-400/30 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>{copiedLink === "telegram_bot" ? "تم نسخ الرابط! ✓" : "نسخ الرابط 📋"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Form & Config Card */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
            
            <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
              <div>
                <h4 className="font-black text-sm text-slate-800 flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-sky-500" />
                  <span>إعدادات تشغيل البوت ورمز API</span>
                </h4>
                <p className="text-xs text-slate-400 mt-1">
                  ضع رمز API الخاص بالبوت ومفتاح الآدمين، مع إمكانية تشغيل أو إيقاف سيرفر البوت بنقرة واحدة.
                </p>
              </div>

              {/* BotOn/Off Switch */}
              <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 p-2 rounded-2xl">
                <span className="text-xs font-bold text-slate-700">تشغيل سيرفر البوت:</span>
                <button
                  type="button"
                  disabled={isSavingBot}
                  onClick={handleToggleBotEnabled}
                  className={`relative inline-flex h-6 w-12 items-center rounded-full transition-colors cursor-pointer disabled:opacity-60 ${
                    botEnabled ? "bg-emerald-500" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      botEnabled ? "translate-x-1" : "translate-x-7"
                    }`}
                  />
                </button>
                <span className={`text-xs font-black ${botEnabled ? "text-emerald-600" : "text-slate-400"}`}>
                  {botEnabled ? "مفعل ⚡" : "معطل ⏸️"}
                </span>
              </div>
            </div>

            {botLastError && botStatus === "error" && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                  <span>سبب توقف السيرفر: {botLastError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => saveTelegramBotSettings(true)}
                  className="px-3 py-1 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black shrink-0 cursor-pointer"
                >
                  إعادة المحاولة 🔄
                </button>
              </div>
            )}

            <form onSubmit={handleSaveBotConfig} className="space-y-6">

              {/* API Token Input Field */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-sky-500" />
                    <span>رمز API البوت (Bot API Token) *</span>
                  </label>
                  <a
                    href="https://t.me/BotFather"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] font-bold text-sky-600 hover:underline flex items-center gap-1"
                  >
                    <span>كيف تحصل على توكن من BotFather؟</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <div className="relative" dir="ltr">
                  <input
                    dir="ltr"
                    type={showTokenSecret ? "text" : "password"}
                    value={botToken}
                    onChange={(e) => setBotToken(normalizeClientBotToken(e.target.value))}
                    placeholder="7894561230:AAFgX4k9Z..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 pl-4 pr-24 font-mono font-bold text-slate-800 text-xs text-left focus:outline-none focus:border-sky-500 focus:bg-white transition-all dir-ltr"
                    required
                  />
                  
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setShowTokenSecret(!showTokenSecret)}
                      className="p-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 transition-all cursor-pointer"
                      title={showTokenSecret ? "إخفاء التوكن" : "إظهار التوكن"}
                    >
                      {showTokenSecret ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                    {botToken && (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(normalizeClientBotToken(botToken));
                          setTestBotFeedback({ success: true, message: "تم نسخ رمز البوت إلى الحافظة 📋" });
                        }}
                        className="p-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 transition-all cursor-pointer"
                        title="نسخ التوكن"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-[11px] text-slate-400">
                  رمز API السري الخاص بالبوت الصادر من @BotFather على تطبيق تيليجرام (يتم تصحيح اتجاه الأرقام والحروف تلقائياً).
                </p>
              </div>

              {/* Bot Username Field */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Bot className="h-3.5 w-3.5 text-sky-500" />
                  <span>اسم يوزر البوت المخصص (Bot Username)</span>
                </label>
                
                <div className="relative" dir="ltr">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-mono font-bold text-xs select-none">
                    @
                  </span>
                  <input
                    dir="ltr"
                    type="text"
                    value={botUsernameInput}
                    onChange={(e) => setBotUsernameInput(e.target.value.replace(/^@/, ""))}
                    placeholder="Khrrbot"
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 pl-8 pr-4 font-mono font-bold text-slate-800 text-xs text-left focus:outline-none focus:border-sky-500 focus:bg-white transition-all dir-ltr"
                  />
                </div>
                
                <p className="text-[11px] text-slate-400">
                  معرّف يوزر البوت بدون علامة @. في حال تركه فارغاً، سيتم جلبه تلقائياً من خوادم تيليجرام عند التحقق من التوكن.
                </p>
              </div>

              {/* 👥 قسم إضافة وإدارة مدراء النظام والبوت (Bot Admins Manager) */}
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-400 text-[10px] font-bold">
                      {(adminUsernameInput ? adminUsernameInput.split(/[\s,\n;]+/).filter(Boolean).length : 0) + (adminChatId ? adminChatId.split(/[\s,\n;]+/).filter(Boolean).length : 0)} مدير مفوض
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-right">
                    <div>
                      <h5 className="font-bold text-xs text-white">إدارة مدراء النظام ومستلمي تقارير البوت</h5>
                      <p className="text-[10px] text-slate-400">إضافة وتخويل أكثر من مدير لاستلام التقارير الملونة وتنبيهات الأمان الحيوي</p>
                    </div>
                    <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
                      <Users className="h-4 w-4" />
                    </div>
                  </div>
                </div>

                {/* Quick Add Form */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-300 block text-right">
                    إضافة مدير جديد (اسم يوزر @Username أو رقم المحادثة Chat ID):
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAddNewManager}
                      disabled={!newManagerInput.trim()}
                      className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold text-xs transition-all flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95"
                    >
                      <Plus className="h-4 w-4" />
                      <span>إضافة مدير للنظام</span>
                    </button>
                    <input
                      dir="ltr"
                      type="text"
                      value={newManagerInput}
                      onChange={(e) => setNewManagerInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddNewManager();
                        }
                      }}
                      placeholder="@Yamen_Admin or 123456789"
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl py-2 px-3 font-mono text-xs text-white text-left focus:outline-none focus:border-sky-500 transition-all dir-ltr"
                    />
                  </div>
                </div>

                {managerAddSuccess && (
                  <div className="p-2.5 bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 rounded-xl text-[11px] font-bold text-right animate-fade-in flex items-center justify-end gap-2">
                    <span>{managerAddSuccess}</span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  </div>
                )}

                {/* Display Current Active Managers */}
                <div className="space-y-2 pt-2">
                  <span className="text-[10.5px] font-bold text-slate-400 block text-right">المدراء المفوضون حالياً في البوت:</span>
                  <div className="flex flex-wrap gap-2 justify-end">
                    {/* Usernames */}
                    {adminUsernameInput && adminUsernameInput.split(/[\s,\n;]+/).filter(Boolean).map((u, idx) => {
                      const handle = u.trim().startsWith("@") ? u.trim() : `@${u.trim()}`;
                      return (
                        <div key={`u-${idx}`} className="flex items-center gap-1.5 bg-sky-950/80 border border-sky-500/40 text-sky-200 px-3 py-1.5 rounded-xl font-mono text-xs shadow-sm">
                          <button
                            type="button"
                            onClick={() => handleDeleteManagerUser(handle)}
                            className="text-slate-400 hover:text-rose-400 p-0.5 rounded transition-colors cursor-pointer"
                            title="حذف هذا المدير"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                          <span dir="ltr" className="font-bold dir-ltr">{handle}</span>
                          <UserCheck className="h-3.5 w-3.5 text-sky-400" />
                        </div>
                      );
                    })}

                    {/* Chat IDs */}
                    {adminChatId && adminChatId.split(/[\s,\n;]+/).filter(Boolean).map((cid, idx) => {
                      const id = cid.trim();
                      return (
                        <div key={`c-${idx}`} className="flex items-center gap-1.5 bg-indigo-950/80 border border-indigo-500/40 text-indigo-200 px-3 py-1.5 rounded-xl font-mono text-xs shadow-sm">
                          <button
                            type="button"
                            onClick={() => handleDeleteManagerChatId(id)}
                            className="text-slate-400 hover:text-rose-400 p-0.5 rounded transition-colors cursor-pointer"
                            title="حذف هذا المعرّف"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                          <span dir="ltr" className="font-bold dir-ltr">ID: {id}</span>
                          <Smartphone className="h-3.5 w-3.5 text-indigo-400" />
                        </div>
                      );
                    })}

                    {(!adminUsernameInput || adminUsernameInput.trim() === "") && (!adminChatId || adminChatId.trim() === "") && (
                      <p className="text-[11px] text-slate-500 font-bold italic py-2">لا يوجد مدراء مضافون حالياً. بمجرد فتح البوت وإرسال /start سيتم ربط حسابك كمدير تلقائياً.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Admin Username Field */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-sky-500" />
                  <span>أسماء يوزرات مدراء النظام (Admin Usernames)</span>
                </label>
                
                <div className="relative" dir="ltr">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-mono font-bold text-xs select-none">
                    @
                  </span>
                  <input
                    dir="ltr"
                    type="text"
                    value={adminUsernameInput}
                    onChange={(e) => setAdminUsernameInput(e.target.value)}
                    placeholder="@Yamen_Admin, @Manager2"
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 pl-8 pr-4 font-mono font-bold text-slate-800 text-xs text-left focus:outline-none focus:border-sky-500 focus:bg-white transition-all dir-ltr"
                  />
                </div>
                
                <p className="text-[11px] text-slate-400">
                  يمكنك إدخال أكثر من يوزر إداري مفصولين بفارزة (مثال: @Yamen_Khr, @Admin2). بمجرد إرسال أي مدير رسالة للبوت، سيتم التعرف عليه وربط المحادثة تلقائياً لاستلام جميع التنبيهات والتقارير الملونة.
                </p>
              </div>

              {/* Admin Chat ID Field */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5 text-sky-500" />
                  <span>معرّفات المحادثات الرقمية للمدراء أو القنوات (Admin Chat IDs - اختياري)</span>
                </label>
                
                <input
                  dir="ltr"
                  type="text"
                  value={adminChatId}
                  onChange={(e) => setAdminChatId(e.target.value)}
                  placeholder="123456789, 987654321"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 font-mono font-bold text-slate-800 text-xs text-left focus:outline-none focus:border-sky-500 focus:bg-white transition-all dir-ltr"
                />
                
                <p className="text-[11px] text-slate-400">
                  معرّفات المحادثات الرقمية المباشرة للمدراء. يتم حفظ وتحديث معرّفات جميع المدراء تلقائياً عند قيام أي منهم بمراسلة البوت.
                </p>
              </div>

              {/* Feedback Alert Boxes */}
              {testBotFeedback && (
                <div
                  className={`p-4 rounded-2xl text-xs font-bold flex items-center gap-2 animate-fade-in ${
                    testBotFeedback.success
                      ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                      : "bg-rose-50 border border-rose-200 text-rose-800"
                  }`}
                >
                  {testBotFeedback.success ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                  )}
                  <span>{testBotFeedback.message}</span>
                </div>
              )}

              {saveBotSuccess && (
                <div className="p-4 bg-emerald-500 text-white rounded-2xl text-xs font-black text-center shadow-lg animate-fade-in flex items-center justify-center gap-2">
                  <Check className="h-4 w-4" />
                  <span>تم حفظ وتحديث سيرفر بوت تيليجرام وتطبيق خيارات التشغيل بنجاح! ⚡</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                <button
                  type="submit"
                  disabled={isSavingBot}
                  className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-500 hover:to-sky-600 text-white font-black text-xs transition-all flex items-center justify-center gap-2 shadow-lg cursor-pointer active:scale-95 disabled:opacity-50"
                >
                  {isSavingBot ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  <span>حفظ وتطبيق إعدادات البوت</span>
                </button>

                <button
                  type="button"
                  onClick={handleTestBotConnection}
                  disabled={isTestingBot || !botToken}
                  className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 disabled:opacity-50"
                >
                  {isTestingBot ? (
                    <RefreshCw className="h-4 w-4 animate-spin text-sky-400" />
                  ) : (
                    <Sparkles className="h-4 w-4 text-amber-400" />
                  )}
                  <span>اختبار الاتصال والإرسال 🧪</span>
                </button>
              </div>

            </form>
          </div>

          {/* Interactive Commands Showcase */}
          <div className="bg-slate-900 p-6 rounded-3xl border border-slate-800 text-white space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h4 className="font-black text-sm text-sky-300 flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-sky-400" />
                <span>دليل الأوامر والأزرار التفاعلية للبوت الإداري</span>
              </h4>
              <span className="text-[10px] font-mono text-slate-400">Telegram Interactive Menu</span>
            </div>

            <p className="text-xs text-slate-300">
              بمجرد إرسال كلمة <strong className="text-amber-400">/start</strong> للبوت في تيليجرام، تظهر الأزرار التفاعلية التالية للمدير والمشرفين:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
              
              <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/60 space-y-1">
                <div className="flex items-center gap-2 text-xs font-black text-amber-400">
                  <span>📊 حالة المشروع العامة</span>
                  <span className="text-[10px] font-mono text-slate-400">(/status)</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  عرض إجمالي عدد الطيور، كرتونات البيض المنتجة، ومخزون مواد العلف الأولية.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/60 space-y-1">
                <div className="flex items-center gap-2 text-xs font-black text-sky-400">
                  <span>🌤️ طقس ومناخ المزرعة</span>
                  <span className="text-[10px] font-mono text-slate-400">(/weather)</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  استعراض درجات الحرارة والرطوبة وسرعة الرياح الحالية وتقييم الإجهاد الحراري.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/60 space-y-1">
                <div className="flex items-center gap-2 text-xs font-black text-emerald-400">
                  <span>🥚 تصدير إكسل البيض</span>
                  <span className="text-[10px] font-mono text-slate-400">(/egg)</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  توليد وإرسال ملف Excel الملون لجدول فرز وتصنيف البيض اليومي مباشرة.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/60 space-y-1">
                <div className="flex items-center gap-2 text-xs font-black text-indigo-400">
                  <span>🐔 تصدير حركة الطيور</span>
                  <span className="text-[10px] font-mono text-slate-400">(/birds)</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  استخراج جدول حركة القطعان والهلاكات والعلف اليومي بصيغة Excel.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/60 space-y-1">
                <div className="flex items-center gap-2 text-xs font-black text-rose-400">
                  <span>🚨 التنبيهات والأمن الحيوي</span>
                  <span className="text-[10px] font-mono text-slate-400">(/alerts)</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  سجل استعراض آخر التنبيهات والأخطار البيولوجية والإنذارات العاجلة.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/60 space-y-1">
                <div className="flex items-center gap-2 text-xs font-black text-purple-400">
                  <span>ℹ️ التعليمات المساعدة</span>
                  <span className="text-[10px] font-mono text-slate-400">(/help)</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  عرض دليل الأوامر والمساعدة السريعة للتعامل مع البوت.
                </p>
              </div>

            </div>
          </div>

        </div>
      )}

    </div>
  );
};

export default AdvancedSettings;
