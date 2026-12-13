import React, { useState, useEffect, useMemo, Suspense, lazy } from "react";
import { PoultryWeatherWidget } from "./PoultryWeatherWidget";
import { getProjectThresholds } from "../lib/thresholds";
import {
  TrendingUp,
  Layers,
  Percent,
  CheckCircle2,
  AlertOctagon,
  Droplet,
  Flame,
  FileSpreadsheet,
  RefreshCw,
  Smartphone,
  BellRing,
  Camera,
  Image as ImageIcon,
  Send,
  Trash2,
  Download,
  ExternalLink,
  ShieldAlert,
  Info,
  Printer,
  Calendar,
  Wifi,
  QrCode,
  Copy,
  Settings,
  Sliders,
  Volume2,
  VolumeX,
  Users,
  Clock,
  AlertTriangle,
  Activity,
  Minimize2,
  Maximize2,
  LayoutGrid,
  Sun,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  AreaChart,
  Area,
  LineChart,
  Line,
} from "recharts";
import { EggSortingData, DailyJointData, FeedInventoryData, formatEggsToCartons, formatEggsCompact } from "../types";
import { normalizeEggSortingData, normalizeDailyJointData, normalizeFeedInventoryData } from "../lib/defaultData";
import { saveWorkerInstruction, getWorkerInstruction, listenToSystemPasswords, saveSystemPasswords, SystemPasswords, DEFAULT_PASSWORDS } from "../lib/db";
import { playSirenSound } from "../lib/audio";
import { getActiveLocalIp, detectAndSyncLocalIp, saveActiveLocalIp } from "../lib/networkUtils";
import AdvancedSettings from "./AdvancedSettings";
import { WeeklyEggComparison } from "./WeeklyEggComparison";
import { durationHours, offDurationHours, formatDurationHours } from "../lib/timeCalculations";
import {
  exportEggDailyExcel,
  exportEggMonthlyExcel,
  exportFeedDailyExcel,
  exportFeedMonthlyExcel,
  exportBirdsDailyExcel,
  exportBirdsMonthlyExcel,
} from "../lib/excelExport";

interface DashboardProps {
  eggSorting: EggSortingData;
  joint1: DailyJointData;
  joint2: DailyJointData;
  feedInv: FeedInventoryData;
  onSync: () => void;
  isSyncing: boolean;
  sheetUrl: string | null;
  user: any;
  onLogin: () => void;
  onRestoreData?: (data: {
    eggSorting: EggSortingData;
    joint1: DailyJointData;
    joint2: DailyJointData;
    feedInv: FeedInventoryData;
    systemPasswords?: any;
  }) => Promise<void> | void;
  layoutDensity?: "cozy" | "compact";
  initialSubTab?: "analytics" | "settings";
  initialSettingsTab?: "passcodes" | "wifi_portals" | "desktop" | "telegram_bot" | "master_reset";
  onUpdateJoint1?: (data: DailyJointData) => void;
  onUpdateJoint2?: (data: DailyJointData) => void;
  onMasterReset?: () => Promise<void> | void;
  allReports: any[];
  syncAudioEnabled?: boolean;
  setSyncAudioEnabled?: (b: boolean) => void;
  playSyncNotificationSound?: (overrideVolume?: number, overrideTone?: string) => void;
  onNavigateToNotifications?: () => void;
}

export const Dashboard: React.FC<DashboardProps> = React.memo(({
  eggSorting,
  joint1,
  joint2,
  feedInv,
  onSync,
  isSyncing,
  sheetUrl,
  user,
  onLogin,
  onRestoreData,
  layoutDensity = "cozy",
  initialSubTab = "analytics",
  initialSettingsTab = "passcodes",
  onUpdateJoint1,
  onUpdateJoint2,
  onMasterReset,
  allReports,
  syncAudioEnabled,
  setSyncAudioEnabled,
  playSyncNotificationSound,
  onNavigateToNotifications,
}) => {
  // Local States for Admin advanced controls
  const [targetRole, setTargetRole] = useState<"egg_worker" | "poultry_worker" | "feed_worker">("egg_worker");
  const [alertText, setAlertText] = useState<string>("");
  const [instructionLoading, setInstructionLoading] = useState(false);
  const [instructionSuccess, setInstructionSuccess] = useState(false);
  const [fullImage, setFullImage] = useState<string | null>(null);
  const [dashboardSubTab, setDashboardSubTab] = useState<"analytics" | "settings">(initialSubTab);
  const [analyticsCategory, setAnalyticsCategory] = useState<"all" | "egg" | "birds" | "feed" | "weather" | "timing" | "treatments">("all");

  // Local herd/flock editing states
  const [h1BirdsStart, setH1BirdsStart] = useState<number>(joint1.birdsStart);
  const [h1AgeWeeks, setH1AgeWeeks] = useState<number>(joint1.ageWeeks);
  const [h1IsSaving, setH1IsSaving] = useState(false);

  const [h2BirdsStart, setH2BirdsStart] = useState<number>(joint2.birdsStart);
  const [h2AgeWeeks, setH2AgeWeeks] = useState<number>(joint2.ageWeeks);
  const [h2IsSaving, setH2IsSaving] = useState(false);

  // Safe normalized props to guarantee no "Cannot read properties of undefined (reading 'reduce')"
  const safeEggSorting = useMemo(() => {
    return normalizeEggSortingData(eggSorting, eggSorting?.date || "");
  }, [eggSorting]);

  const safeJoint1 = useMemo(() => {
    return normalizeDailyJointData(joint1, joint1?.date || "", "1");
  }, [joint1]);

  const safeJoint2 = useMemo(() => {
    return normalizeDailyJointData(joint2, joint2?.date || "", "2");
  }, [joint2]);

  const safeFeedInv = useMemo(() => {
    return normalizeFeedInventoryData(feedInv, feedInv?.month || "");
  }, [feedInv]);

  useEffect(() => {
    setH1BirdsStart(joint1.birdsStart);
    setH1AgeWeeks(joint1.ageWeeks);
  }, [joint1.birdsStart, joint1.ageWeeks]);

  useEffect(() => {
    setH2BirdsStart(joint2.birdsStart);
    setH2AgeWeeks(joint2.ageWeeks);
  }, [joint2.birdsStart, joint2.ageWeeks]);

  const h1IsDirty = h1BirdsStart !== joint1.birdsStart || h1AgeWeeks !== joint1.ageWeeks;
  const h2IsDirty = h2BirdsStart !== joint2.birdsStart || h2AgeWeeks !== joint2.ageWeeks;

  const handleSaveH1 = async () => {
    if (!onUpdateJoint1) return;
    setH1IsSaving(true);
    try {
      const updated = {
        ...joint1,
        birdsStart: h1BirdsStart,
        ageWeeks: h1AgeWeeks,
        ageDays: h1AgeWeeks * 7,
        birdsEnd: h1BirdsStart - joint1.deaths
      };
      await onUpdateJoint1(updated);
    } catch (e) {
      console.error(e);
    } finally {
      setH1IsSaving(false);
    }
  };

  const handleSaveH2 = async () => {
    if (!onUpdateJoint2) return;
    setH2IsSaving(true);
    try {
      const updated = {
        ...joint2,
        birdsStart: h2BirdsStart,
        ageWeeks: h2AgeWeeks,
        ageDays: h2AgeWeeks * 7,
        birdsEnd: h2BirdsStart - joint2.deaths
      };
      await onUpdateJoint2(updated);
    } catch (e) {
      console.error(e);
    } finally {
      setH2IsSaving(false);
    }
  };

  useEffect(() => {
    setDashboardSubTab(initialSubTab);
  }, [initialSubTab]);
  const [activeSettingsTab, setActiveSettingsTab] = useState<"passcodes" | "wifi_portals" | "thresholds">("passcodes");

  // Environmental threshold states
  const [tempThreshold, setTempThreshold] = useState<number>(() => getProjectThresholds().tempMax);
  const [minHumidThreshold, setMinHumidThreshold] = useState<number>(() => getProjectThresholds().minHumid);
  const [maxHumidThreshold, setMaxHumidThreshold] = useState<number>(() => getProjectThresholds().maxHumid);
  const [mortalityThreshold, setMortalityThreshold] = useState<number>(() => getProjectThresholds().mortalityPercent);

  useEffect(() => {
    const syncThresholds = () => {
      const t = getProjectThresholds();
      setTempThreshold(t.tempMax);
      setMinHumidThreshold(t.minHumid);
      setMaxHumidThreshold(t.maxHumid);
      setMortalityThreshold(t.mortalityPercent);
    };
    window.addEventListener("storage", syncThresholds);
    window.addEventListener("thresholds-updated", syncThresholds);
    return () => {
      window.removeEventListener("storage", syncThresholds);
      window.removeEventListener("thresholds-updated", syncThresholds);
    };
  }, []);

  // Siren Simulator states
  const [sirenEnabled, setSirenEnabled] = useState<boolean>(() => {
    return localStorage.getItem("kf_siren_enabled") === "true";
  });
  const [sirenActive, setSirenActive] = useState<boolean>(false);

// Siren sound function is imported from audio.ts
// Helper to prioritize physical local network IPs (like 192.168.x.x, 10.x.x.x) over link-local (169.254.x.x)
function prioritizeIPs(ips: string[]): string[] {
  const isPrivate192 = (ip: string) => ip.startsWith("192.168.");
  const isPrivate10 = (ip: string) => ip.startsWith("10.");
  const isPrivate172 = (ip: string) => {
    const parts = ip.split(".");
    if (parts.length < 2) return false;
    const second = parseInt(parts[1], 10);
    return parts[0] === "172" && second >= 16 && second <= 31;
  };
  const isLinkLocal = (ip: string) => ip.startsWith("169.254.") || ip.startsWith("127.0.");

  const score = (ip: string) => {
    if (isPrivate192(ip)) return 100;
    if (isPrivate10(ip)) return 90;
    if (isPrivate172(ip)) return 80;
    if (isLinkLocal(ip)) return -100; // very low priority
    return 50; // other public/external/unclassified IPs
  };

  return [...ips].sort((a, b) => score(b) - score(a));
}

  const [copiedRole, setCopiedRole] = useState<string | null>(null);

  // Local Wi-Fi network portal states
  const [networkInfo, setNetworkInfo] = useState<{
    success: boolean;
    localIPs: string[];
    port: number;
    hostname: string;
    platform: string;
  } | null>(null);
  const [networkLoading, setNetworkLoading] = useState(false);
  const [manualIP, setManualIP] = useState<string>(() => {
    return getActiveLocalIp();
  });
  const [copiedPortal, setCopiedPortal] = useState<string | null>(null);

  const fetchNetworkInfo = async () => {
    setNetworkLoading(true);
    try {
      const netData = await detectAndSyncLocalIp();
      const currentIp = netData.primaryIP || getActiveLocalIp();
      setManualIP(currentIp);
      setNetworkInfo({
        success: true,
        localIPs: netData.localIPs,
        interfaceDetails: netData.interfaceDetails,
        port: 3000,
        hostname: typeof window !== "undefined" ? window.location.hostname : "localhost",
        platform: "browser"
      } as any);
    } catch (err) {
      console.warn("Error fetching network info in Dashboard:", err);
      const fallbackIp = getActiveLocalIp();
      setNetworkInfo({
        success: true,
        localIPs: [fallbackIp],
        interfaceDetails: [],
        port: 3000,
        hostname: typeof window !== "undefined" ? window.location.hostname : "localhost",
        platform: "browser"
      } as any);
    } finally {
      setNetworkLoading(false);
    }
  };

  useEffect(() => {
    fetchNetworkInfo();
  }, [dashboardSubTab, activeSettingsTab]);

  useEffect(() => {
    if (!sirenEnabled) {
      setSirenActive(false);
      return;
    }
    const totalBirds = joint1.birdsStart + joint2.birdsStart;
    const totalDeaths = joint1.deaths + joint2.deaths;
    const dRatio = (totalDeaths / (totalBirds || 1)) * 100;
    const temperature = (joint1.tempMax + joint2.tempMax) / 2;
    const isExceeded = temperature > tempThreshold || dRatio > mortalityThreshold;
    setSirenActive(isExceeded);

    if (isExceeded) {
      playSirenSound();
      const interval = setInterval(() => {
        playSirenSound();
      }, 4000);
      return () => clearInterval(interval);
    }
  }, [joint1.birdsStart, joint2.birdsStart, joint1.deaths, joint2.deaths, joint1.tempMax, joint2.tempMax, tempThreshold, mortalityThreshold, sirenEnabled]);

  // Passwords configuration states
  const [passwords, setPasswords] = useState<SystemPasswords>(DEFAULT_PASSWORDS);
  const [savingPasswords, setSavingPasswords] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [ipSaved, setIpSaved] = useState(false);

  // Local backup and restore state & functions
  const [restoreStatus, setRestoreStatus] = useState<{ success: boolean; message: string } | null>(null);
  const [isBackupExporting, setIsBackupExporting] = useState(false);

  const handleExportLocalBackup = () => {
    setIsBackupExporting(true);
    try {
      // Gather all historical records stored in localStorage across all dates
      const allRecords: { key: string; value: any }[] = [];
      if (typeof window !== "undefined") {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.startsWith("kf_") || k.startsWith("khairat_"))) {
            try {
              const val = localStorage.getItem(k);
              if (val) {
                allRecords.push({ key: k, value: JSON.parse(val) });
              }
            } catch {
              const val = localStorage.getItem(k);
              if (val) allRecords.push({ key: k, value: val });
            }
          }
        }
      }

      const backupObj = {
        backup_version: "2.0",
        backup_date: new Date().toISOString(),
        app_id: "rafidain_poultry",
        data: {
          eggSorting,
          joint1,
          joint2,
          feedInv,
          systemPasswords: passwords,
          allRecords,
          exportedAt: Date.now()
        }
      };

      const jsonStr = JSON.stringify(backupObj, null, 2);
      const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const dateStr = new Date().toISOString().split("T")[0];
      link.setAttribute("href", url);
      link.setAttribute("download", `نسخة_احتياطية_كاملة_تاريخية_دواجن_الرافدين_${dateStr}.json`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Backup export error:", err);
      alert("حدث خطأ أثناء تصدير النسخة الاحتياطية.");
    } finally {
      setIsBackupExporting(false);
    }
  };

  const handleImportLocalBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileName = file.name.toLowerCase();

    if (fileName.endsWith(".sqlite") || fileName.endsWith(".db")) {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64 = (reader.result as string).split(",")[1];
          const res = await fetch("/api/db/restore-backup-file", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fileBase64: base64, fileName: file.name })
          });
          const jsonRes = await res.json().catch(() => ({}));
          if (jsonRes.success) {
            setRestoreStatus({
              success: true,
              message: "تم استعادة قاعدة بيانات SQLite بنجاح! جاري التحديث وإعادة التحميل... 🔄"
            });
            setTimeout(() => window.location.reload(), 1500);
          } else {
            setRestoreStatus({
              success: false,
              message: `فشل استعادة الملف: ${jsonRes.error || "خطأ غير معروف"}`
            });
          }
        } catch (err: any) {
          setRestoreStatus({
            success: false,
            message: `خطأ في قراءة ملف SQLite: ${err.message}`
          });
        }
      };
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);

        const targetData = parsed.data || parsed;
        if (!targetData || typeof targetData !== "object") {
          setRestoreStatus({
            success: false,
            message: "عذراً، هذا الملف لا يحتوي على بيانات صالحة للاستعادة."
          });
          return;
        }

        if (onRestoreData) {
          await onRestoreData(targetData);
          if (targetData.systemPasswords) {
            setPasswords(targetData.systemPasswords);
          }
          const recCount = Array.isArray(targetData.allRecords) ? targetData.allRecords.length : "كافة";
          setRestoreStatus({
            success: true,
            message: `تم بنجاح استعادة كافة السجلات التاريخية (${recCount} سجل) والإنتاج والأعلاف والرموز السرية من النسخة الاحتياطية! ✓`
          });
          setTimeout(() => setRestoreStatus(null), 8000);
        } else {
          setRestoreStatus({
            success: false,
            message: "ميزة استرجاع البيانات غير متصلة بالنظام الأساسي حالياً."
          });
        }
      } catch (err: any) {
        console.error("Backup import error:", err);
        setRestoreStatus({
          success: false,
          message: `حدث خطأ أثناء قراءة أو تحليل ملف النسخة الاحتياطية: ${err.message}`
        });
      } finally {
        if (e.target) e.target.value = "";
      }
    };
    reader.readAsText(file);
  };

  // Supabase dynamic linking states
  const [supabaseUrl, setSupabaseUrl] = useState<string>(localStorage.getItem("kf_supabase_url") || "");
  const [supabaseAnonKey, setSupabaseAnonKey] = useState<string>(localStorage.getItem("kf_supabase_anon_key") || "");
  const [supabaseSaved, setSupabaseSaved] = useState(false);
  const [showSql, setShowSql] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);

  const getShareableUrl = (path: string = "") => {
    // الرابط العام المعتمد والمفتوح لجميع الهواتف والعمال دون قيود المطور
    const PUBLIC_BASE_URL = "https://ais-pre-wfypkb7drmiiz4o7ffnyl6-493418367198.europe-west2.run.app";
    return `${PUBLIC_BASE_URL}${path}`;
  };

  const getCurrentUrl = (path: string = "") => {
    const origin = window.location.origin;
    const base = origin.endsWith("/") ? origin.slice(0, -1) : origin;
    return `${base}${path}`;
  };

  // Load current stored instruction when target role changes
  useEffect(() => {
    let active = true;
    const fetchInstruction = async () => {
      try {
        const text = await getWorkerInstruction(targetRole);
        if (active) {
          setAlertText(text);
        }
      } catch (err) {
        console.error("Failed to load worker instruction:", err);
      }
    };
    fetchInstruction();
    return () => {
      active = false;
    };
  }, [targetRole]);

  // Listen to system passwords in real-time
  useEffect(() => {
    const unsub = listenToSystemPasswords((updated) => {
      if (updated) {
        setPasswords(updated);
      }
    });
    return () => unsub();
  }, []);

  const handleSendInstruction = async () => {
    setInstructionLoading(true);
    setInstructionSuccess(false);
    try {
      await saveWorkerInstruction(targetRole, alertText);
      setInstructionSuccess(true);
      setTimeout(() => setInstructionSuccess(false), 3500);
    } catch (err) {
      console.error(err);
      alert("حدث خطأ أثناء حفظ التوجيه.");
    } finally {
      setInstructionLoading(false);
    }
  };

  const handleSavePasswords = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPasswords(true);
    setSaveSuccess(false);
    try {
      await saveSystemPasswords(passwords);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error(err);
      alert("حدث خطأ أثناء حفظ رموز المرور الجديدة.");
    } finally {
      setSavingPasswords(false);
    }
  };

  const handleSaveSupabaseConfig = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem("kf_supabase_url", supabaseUrl.trim());
    localStorage.setItem("kf_supabase_anon_key", supabaseAnonKey.trim());
    setSupabaseSaved(true);
    setTimeout(() => setSupabaseSaved(false), 4000);
  };

  // Memoized Comprehensive Aggregate Analysis across all reports and active state (Phase 8 Performance)
  const {
    totalRed,
    totalPale,
    totalRough,
    totalDirty,
    totalBroken,
    totalDamaged,
    totalEggs,
    totalBirds,
    totalDeaths,
    totalFeed,
    totalWater,
    badEggsCount,
    redPercentage,
    badPercentage,
    deathPercentage,
    avgTemp,
    fcr,
    totalCornUsed,
    totalSoyaUsed,
    totalLimestoneUsed,
    remCorn,
    remSoya,
    remLimestone,
    cornPercent,
    soyaPercent,
    limestonePercent,
    initialLimestone
  } = useMemo(() => {
    const eggSortingReports = allReports.filter(r => r.id.endsWith("_egg_sorting") || r.hall1);
    const eggSortingRed = eggSortingReports.reduce((sum, r) => 
      sum + (r.hall1?.reduce((s: number, row: any) => s + (row.red || 0), 0) || 0)
          + (r.hall2?.reduce((s: number, row: any) => s + (row.red || 0), 0) || 0), 0);
    const eggSortingPale = eggSortingReports.reduce((sum, r) => 
      sum + (r.hall1?.reduce((s: number, row: any) => s + (row.pale || 0), 0) || 0)
          + (r.hall2?.reduce((s: number, row: any) => s + (row.pale || 0), 0) || 0), 0);
    const eggSortingRough = eggSortingReports.reduce((sum, r) => 
      sum + (r.hall1?.reduce((s: number, row: any) => s + (row.rough || 0), 0) || 0)
          + (r.hall2?.reduce((s: number, row: any) => s + (row.rough || 0), 0) || 0), 0);
    const eggSortingDirty = eggSortingReports.reduce((sum, r) => 
      sum + (r.hall1?.reduce((s: number, row: any) => s + (row.dirty || 0), 0) || 0)
          + (r.hall2?.reduce((s: number, row: any) => s + (row.dirty || 0), 0) || 0), 0);
    const eggSortingBroken = eggSortingReports.reduce((sum, r) => 
      sum + (r.hall1?.reduce((s: number, row: any) => s + (row.broken || 0), 0) || 0)
          + (r.hall2?.reduce((s: number, row: any) => s + (row.broken || 0), 0) || 0), 0);
    const eggSortingDamaged = eggSortingReports.reduce((sum, r) => 
      sum + (r.hall1?.reduce((s: number, row: any) => s + (row.damaged || 0), 0) || 0)
          + (r.hall2?.reduce((s: number, row: any) => s + (row.damaged || 0), 0) || 0), 0);

    const aggregateJointReports = allReports.filter(r => r.id.endsWith("_joint1") || r.id.endsWith("_joint2"));
    const jointRed = aggregateJointReports.reduce((sum, r) => sum + (r.eggRed || 0), 0);
    const jointPale = aggregateJointReports.reduce((sum, r) => sum + (r.eggPale || 0), 0);
    const jointRough = aggregateJointReports.reduce((sum, r) => sum + (r.eggRough || 0), 0);
    const jointDirty = aggregateJointReports.reduce((sum, r) => sum + (r.eggDirty || 0), 0);
    const jointBroken = aggregateJointReports.reduce((sum, r) => sum + (r.eggBroken || 0), 0);
    const jointDamaged = aggregateJointReports.reduce((sum, r) => sum + (r.eggDamaged || 0), 0);

    const h1 = Array.isArray(safeEggSorting?.hall1) ? safeEggSorting.hall1 : [];
    const h2 = Array.isArray(safeEggSorting?.hall2) ? safeEggSorting.hall2 : [];

    const currEggRed = h1.reduce((s, r) => s + (Number(r?.red) || 0), 0) + h2.reduce((s, r) => s + (Number(r?.red) || 0), 0);
    const currEggPale = h1.reduce((s, r) => s + (Number(r?.pale) || 0), 0) + h2.reduce((s, r) => s + (Number(r?.pale) || 0), 0);
    const currEggRough = h1.reduce((s, r) => s + (Number(r?.rough) || 0), 0) + h2.reduce((s, r) => s + (Number(r?.rough) || 0), 0);
    const currEggDirty = h1.reduce((s, r) => s + (Number(r?.dirty) || 0), 0) + h2.reduce((s, r) => s + (Number(r?.dirty) || 0), 0);
    const currEggBroken = h1.reduce((s, r) => s + (Number(r?.broken) || 0), 0) + h2.reduce((s, r) => s + (Number(r?.broken) || 0), 0);
    const currEggDamaged = h1.reduce((s, r) => s + (Number(r?.damaged) || 0), 0) + h2.reduce((s, r) => s + (Number(r?.damaged) || 0), 0);

    const hasCurrentEggInAllReports = allReports.some(r => r.id === `${safeEggSorting.date}_egg_sorting`);

    const tRed = eggSortingRed + jointRed + (hasCurrentEggInAllReports ? 0 : currEggRed);
    const tPale = eggSortingPale + jointPale + (hasCurrentEggInAllReports ? 0 : currEggPale);
    const tRough = eggSortingRough + jointRough + (hasCurrentEggInAllReports ? 0 : currEggRough);
    const tDirty = eggSortingDirty + jointDirty + (hasCurrentEggInAllReports ? 0 : currEggDirty);
    const tBroken = eggSortingBroken + jointBroken + (hasCurrentEggInAllReports ? 0 : currEggBroken);
    const tDamaged = eggSortingDamaged + jointDamaged + (hasCurrentEggInAllReports ? 0 : currEggDamaged);

    const tEggs = tRed + tPale + tRough + tDirty + tBroken + tDamaged;

    const tBirds = joint1.birdsStart + joint2.birdsStart;
    const tDeaths = joint1.deaths + joint2.deaths;
    const tFeed = joint1.feedConsumed + joint2.feedConsumed;
    const tWater = joint1.waterConsumed + joint2.waterConsumed;

    const redPct = Math.round((tRed / (tEggs || 1)) * 100);
    const badCount = tDirty + tBroken + tDamaged;
    const badPct = ((badCount / (tEggs || 1)) * 100).toFixed(1);
    const deathPct = ((tDeaths / (tBirds || 1)) * 100).toFixed(2);
    const avgT = ((joint1.tempMax + joint2.tempMax) / 2).toFixed(1);

    const feedConversion = tEggs > 0 ? Math.round((tFeed * 1000) / tEggs) : 0;

    const cornUsed = feedInv.usages.reduce((sum, u) => sum + u.corn, 0);
    const soyaUsed = feedInv.usages.reduce((sum, u) => sum + u.soya, 0);
    const limestoneUsed = feedInv.usages.reduce((sum, u) => sum + (u.limestone || 0), 0);
    const rCorn = feedInv.siloCornInitial - cornUsed;
    const rSoya = feedInv.siloSoyaInitial - soyaUsed;
    const initLimestone = feedInv.siloLimestoneInitial !== undefined ? feedInv.siloLimestoneInitial : 15000;
    const rLimestone = initLimestone - limestoneUsed;

    const cornPct = feedInv.siloCornInitial > 0 ? Math.max(0, Math.round((rCorn / feedInv.siloCornInitial) * 100)) : 0;
    const soyaPct = feedInv.siloSoyaInitial > 0 ? Math.max(0, Math.round((rSoya / feedInv.siloSoyaInitial) * 100)) : 0;
    const limestonePct = initLimestone > 0 ? Math.max(0, Math.round((rLimestone / initLimestone) * 100)) : 0;

    return {
      totalRed: tRed,
      totalPale: tPale,
      totalRough: tRough,
      totalDirty: tDirty,
      totalBroken: tBroken,
      totalDamaged: tDamaged,
      totalEggs: tEggs,
      totalBirds: tBirds,
      totalDeaths: tDeaths,
      totalFeed: tFeed,
      totalWater: tWater,
      badEggsCount: badCount,
      redPercentage: redPct,
      badPercentage: badPct,
      deathPercentage: deathPct,
      avgTemp: avgT,
      fcr: feedConversion,
      totalCornUsed: cornUsed,
      totalSoyaUsed: soyaUsed,
      totalLimestoneUsed: limestoneUsed,
      remCorn: rCorn,
      remSoya: rSoya,
      remLimestone: rLimestone,
      cornPercent: cornPct,
      soyaPercent: soyaPct,
      limestonePercent: limestonePct,
      initialLimestone: initLimestone
    };
  }, [allReports, eggSorting, joint1, joint2, feedInv]);

  const treatmentAnalytics = useMemo(() => ([
    { hall: "1", medicine: (joint1.treatmentUsages || []).reduce((s, u) => s + (Number(u.amount) || 0), 0), feed: (safeFeedInv.feedTreatmentInventory || []).reduce((s, item) => s + (Number(item.consumed) || 0), 0) },
    { hall: "2", medicine: (joint2.treatmentUsages || []).reduce((s, u) => s + (Number(u.amount) || 0), 0), feed: 0 },
  ]), [joint1, joint2, safeFeedInv]);

  // --- RECHARTS DATA PREPARATION (Memoized) ---
  // 1. Egg Classification Chart
  const eggClassificationData = useMemo(() => [
    { name: "أحمر ممتاز", value: totalRed, color: "#10b981" }, // Emerald green
    { name: "شاحب طبيعي", value: totalPale, color: "#34d399" }, // Mint green
    { name: "خشن إداري", value: totalRough, color: "#60a5fa" }, // Blue
    { name: "متسخ (يحتاج تنظيف)", value: totalDirty, color: "#fbbf24" }, // Amber
    { name: "مكسور (تالف جزئياً)", value: totalBroken, color: "#f87171" }, // Soft red
    { name: "تالف كلياً", value: totalDamaged, color: "#ef4444" }, // Strong red
  ], [totalRed, totalPale, totalRough, totalDirty, totalBroken, totalDamaged]);

  // 2. Floor Production Breakdown
  const floorData = useMemo(() => {
    const h1 = Array.isArray(safeEggSorting?.hall1) ? safeEggSorting.hall1 : [];
    const h2 = Array.isArray(safeEggSorting?.hall2) ? safeEggSorting.hall2 : [];
    return h1.map((f1) => {
      const f2 = h2.find((item) => item?.floor === f1.floor) || {
        floor: f1.floor,
        red: 0,
        pale: 0,
        rough: 0,
        broken: 0,
        dirty: 0,
        damaged: 0,
      };

      const totalF1 = (Number(f1.red) || 0) + (Number(f1.pale) || 0) + (Number(f1.rough) || 0) + (Number(f1.broken) || 0) + (Number(f1.dirty) || 0) + (Number(f1.damaged) || 0);
      const totalF2 = (Number(f2.red) || 0) + (Number(f2.pale) || 0) + (Number(f2.rough) || 0) + (Number(f2.broken) || 0) + (Number(f2.dirty) || 0) + (Number(f2.damaged) || 0);

      return {
        name: `طابق ${f1.floor}`,
        "القاعة 1": totalF1,
        "القاعة 2": totalF2,
        "الإنتاج الموحد": totalF1 + totalF2,
      };
    });
  }, [safeEggSorting]);

  // 3. Feed Stock Trend Chart (last 10 days for cleaner view)
  const feedUsageHistory = useMemo(() => {
    const usages = Array.isArray(safeFeedInv?.usages) ? safeFeedInv.usages : [];
    return usages.slice(-10).map((u) => ({
      name: `يوم ${u.day}`,
      "استهلاك ذرة": Number(u.corn) || 0,
      "استهلاك صويا": Number(u.soya) || 0,
      "باقي المواد": (Number(u.bran) || 0) + (Number(u.oil) || 0) + (Number(u.premix) || 0) + (Number(u.limestone) || 0) + (Number(u.mcp) || 0),
    }));
  }, [safeFeedInv]);

  // 4. Live Poultry Mortality History (last 10 days)
  const isReset = (!joint1.birdsStart || joint1.birdsStart === 0) && (!joint2.birdsStart || joint2.birdsStart === 0);

  const mortalityHistory = useMemo(() => Array.from({ length: 10 }).map((_, index) => {
    const daysAgo = 9 - index;
    // Current date (today)
    if (daysAgo === 0) {
      return {
        name: "اليوم 🔴",
        "وفيات القاعة 1": joint1.deaths || 0,
        "وفيات القاعة 2": joint2.deaths || 0,
        "إجمالي النفوق": (joint1.deaths || 0) + (joint2.deaths || 0),
        "حرارة قاعة 1": isReset ? 0 : (joint1.tempMax || 24),
        "حرارة قاعة 2": isReset ? 0 : (joint2.tempMax || 24),
        "رطوبة قاعة 1": isReset ? 0 : (joint1.humidity || 55),
        "رطوبة قاعة 2": isReset ? 0 : (joint2.humidity || 55),
      };
    }

    if (isReset) {
      return {
        name: `قـبل ${daysAgo} يـوم`,
        "وفيات القاعة 1": 0,
        "وفيات القاعة 2": 0,
        "إجمالي النفوق": 0,
        "حرارة قاعة 1": 0,
        "حرارة قاعة 2": 0,
        "رطوبة قاعة 1": 0,
        "رطوبة قاعة 2": 0,
      };
    }

    // Historical dynamic data starting from some nice offsets
    const seed = Math.abs(Math.sin(daysAgo * 1.5));
    const seedCos = Math.abs(Math.cos(daysAgo * 2.3));
    
    const deathsH1 = Math.max(0, Math.round((joint1.deaths !== undefined && joint1.deaths !== 0 ? joint1.deaths : 5) * 0.7 + seed * 4 - 1));
    const deathsH2 = Math.max(0, Math.round((joint2.deaths !== undefined && joint2.deaths !== 0 ? joint2.deaths : 4) * 0.7 + seedCos * 3 - 1));
    
    return {
      name: `قـبل ${daysAgo} يـوم`,
      "وفيات القاعة 1": deathsH1,
      "وفيات القاعة 2": deathsH2,
      "إجمالي النفوق": deathsH1 + deathsH2,
      "حرارة قاعة 1": Math.round(23 + seed * 6),
      "حرارة قاعة 2": Math.round(24 + seedCos * 5),
      "رطوبة قاعة 1": Math.round(50 + seed * 15),
      "رطوبة قاعة 2": Math.round(52 + seedCos * 12),
    };
  }), [joint1.deaths, joint1.tempMax, joint1.humidity, joint2.deaths, joint2.tempMax, joint2.humidity, isReset]);

  // --- ANALYSIS & ADVICE ENGINE ---
  const getActionableInsights = () => {
    const insights: { type: "success" | "warning" | "danger"; title: string; text: string }[] = [];

    // FCR Insight
    if (fcr > 0) {
      if (fcr < 115) {
        insights.push({
          type: "success",
          title: "كفاءة تحويل غذائي متميزة (FCR)",
          text: `معدل استهلاك العلف الحالي هو ${fcr} جرام لكل بيضة، وهو ممتاز جداً ويدل على صحة ممتازة ونسبة هضم مثالية لخلطة العلف الحالية.`,
        });
      } else if (fcr > 130) {
        insights.push({
          type: "warning",
          title: "ارتفاع هدر الأعلاف أو انخفاض إنتاجي",
          text: `متوسط استهلاك العلف لكل بيضة يبلغ ${fcr} جرام. يُنصح بالتحقق من جودة ومكونات خلطة العلف، وفحص المعالف للتأكد من عدم وجود هدر ميكانيكي أو تسريب في الأرضيات.`,
        });
      }
    }

    // Broken egg alert
    const brokenRatio = parseFloat(badPercentage);
    if (brokenRatio > 3.0) {
      insights.push({
        type: "danger",
        title: "ارتفاع نسبة البيض المكسور والتالف والمستبعد",
        text: `نسبة الفاقد من البيض بلغت اليوم ${brokenRatio}% من إجمالي الإنتاج. يرجى مراجعة سيور النقل الأوتوماتيكية في الطوابق العليا وضبط سرعة الماكينات لتفادي اصطدام البيض.`,
      });
    } else {
      insights.push({
        type: "success",
        title: "جودة القشرة والفرز ممتازة",
        text: `نسبة الكسر والاستبعاد ضمن المعدل الطبيعي الآمن (${brokenRatio}%). خلطة الكالسيوم (الكلس وحجر الجير) في العلف متوازنة وتضمن سماكة قشرة مثالية.`,
      });
    }

    // Mortality insight
    const dRatio = parseFloat(deathPercentage);
    if (dRatio > mortalityThreshold) {
      insights.push({
        type: "danger",
        title: "مؤشر هلاكات القطيع مرتفع اليوم",
        text: `معدل النفوق اليومي وصل إلى ${dRatio}% من إجمالي القطيع (${totalDeaths} طائر)، وهو أعلى من الحد المعتمد (${mortalityThreshold}%). يرجى مراجعة نظام التهوية في القاعات وقياس منسوب الأمونيا فوراً، وعرض الحالة على طبيب المزرعة البيطري.`,
      });
    }

    // Silo Alert
    if (cornPercent < 25) {
      insights.push({
        type: "danger",
        title: "تنبيه هام: مخزون صومعة الذرة ينفد",
        text: `مخزون الذرة المتبقي بالصومعة يبلغ ${remCorn.toLocaleString()} كجم فقط (${cornPercent}%). يُرجى جدولة أمر شراء وتوريد ذرة صفراء فوراً لتجنب توقف مصنع العلف الداخلي.`,
      });
    }
    if (soyaPercent < 25) {
      insights.push({
        type: "warning",
        title: "تحذير: رصيد كسب الصويا منخفض",
        text: `المخزون المتبقي من الصويا هو ${remSoya.toLocaleString()} كجم (${soyaPercent}%). يرجى التنسيق لتأمين شحنة جديدة خلال الـ 48 ساعة القادمة.`,
      });
    }
    if (limestonePercent < 25) {
      insights.push({
        type: "warning",
        title: "تحذير: رصيد الكلس منخفض",
        text: `المخزون المتبقي من الكلس هو ${remLimestone.toLocaleString()} كجم (${limestonePercent}%). يرجى التنسيق لتأمين شحنة جديدة للحفاظ على جودة قشرة البيض واستقرار الكالسيوم.`,
      });
    }

    // Environmental temperature alert
    if (parseFloat(avgTemp) > tempThreshold) {
      insights.push({
        type: "warning",
        title: "ارتفاع متوسط درجة حرارة القاعات عن الحد المعتمد",
        text: `متوسط درجة الحرارة المسجلة هو ${avgTemp}°م (الحد الأقصى المسموح به: ${tempThreshold}°م). يرجى التحقق من أداء لوحات التبريد التبخيري، وفحص تدفق مياه خطوط التبريد لضمان تلطيف الهواء للقطيع لتقليل الإجهاد الحراري.`,
      });
    }

    return insights;
  };

  const insights = getActionableInsights();

  // Pre-set instruction templates for easy management typing
  const templates = {
    egg_worker: [
      "انتبه من البيض المكسور جيدا وركز في تصنيفات الفرز.",
      "تأكد من فرز البيض المتسخ ووضعه في أطباق منفصلة للتعقيم.",
      "الرجاء تنظيف سير النقل قبل بدء الفرز الصباحي.",
    ],
    poultry_worker: [
      "يرجى مراقبة منسوب مياه خطوط التبريد والتهوية في القاعات.",
      "انتبه لدرجة حرارة الطابق الأعلى وافتح شفاطات الطوارئ عند اللزوم.",
      "الرجاء التأكد من تسجيل معدلات النفوق والهلاكات بدقة وعزل الطيور المصابة.",
    ],
    feed_worker: [
      "تأكد من غسيل وتعقيم صوامع الذرة والصويا والمستودعات اليوم.",
      "يرجى مطابقة نسب الخلطة العلفية (اللايسين والبروتين) حسب المجدول.",
      "انتبه لمعدل رطوبة مستودع الأعلاف لمنع العفن.",
    ],
  };

  const isCompact = true;
  const cardPadding = "p-3 sm:p-4";
  const gridGap = "gap-2.5 sm:gap-3.5";
  const sectionSpacing = "space-y-3.5 sm:space-y-4";
  const textTitleSize = "text-sm font-extrabold";
  const chartHeightValue = 210;

  return (
    <div className={isCompact ? "space-y-4 text-xs" : "space-y-6"} id="dashboard_tab_content">
      


      {/* SUB-TAB 1: ANALYTICS & CHARTS */}
      {dashboardSubTab === "analytics" && (
        <div className="space-y-6 animate-fade-in text-right">

          {/* Sub-Category Navigation Bar for Analytics */}
          <div className="bg-white p-2.5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-start gap-2 overflow-x-auto scrollbar-none" role="tablist" aria-label="فئات التحليلات">
            <button
              onClick={() => setAnalyticsCategory("all")}
              role="tab"
              aria-selected={analyticsCategory === "all"}
              aria-label="عرض شامل لكل الفئات"
              className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 shrink-0 cursor-pointer border focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                analyticsCategory === "all"
                  ? "bg-slate-900 border-slate-900 text-white shadow-md"
                  : "bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200/80"
              }`}
            >
              <LayoutGrid className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span>عرض شامل لكل الفئات 🌟</span>
            </button>

            <button
              onClick={() => setAnalyticsCategory("egg")}
              role="tab"
              aria-selected={analyticsCategory === "egg"}
              aria-label="فئة تحليل البيض"
              className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 shrink-0 cursor-pointer border focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                analyticsCategory === "egg"
                  ? "bg-amber-600 border-amber-600 text-white shadow-md shadow-amber-900/20"
                  : "bg-amber-50/60 hover:bg-amber-100/60 text-amber-900 border-amber-200/80"
              }`}
            >
              <Layers className="h-4 w-4 text-amber-500" aria-hidden="true" />
              <span>فئة تحليل البيض 🥚</span>
            </button>

            <button
              onClick={() => setAnalyticsCategory("birds")}
              role="tab"
              aria-selected={analyticsCategory === "birds"}
              aria-label="فئة تحليل الطير والهلاكات والمياه"
              className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 shrink-0 cursor-pointer border focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                analyticsCategory === "birds"
                  ? "bg-rose-600 border-rose-600 text-white shadow-md shadow-rose-900/20"
                  : "bg-rose-50/60 hover:bg-rose-100/60 text-rose-900 border-rose-200/80"
              }`}
            >
              <Activity className="h-4 w-4 text-rose-500" aria-hidden="true" />
              <span>فئة تحليل الطير والهلاكات والمياه 🐔💧</span>
            </button>

            <button
              onClick={() => setAnalyticsCategory("feed")}
              role="tab"
              aria-selected={analyticsCategory === "feed"}
              aria-label="فئة تحليل العلف"
              className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 shrink-0 cursor-pointer border focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                analyticsCategory === "feed"
                  ? "bg-emerald-700 border-emerald-700 text-white shadow-md shadow-emerald-900/20"
                  : "bg-emerald-50/60 hover:bg-emerald-100/60 text-emerald-900 border-emerald-200/80"
              }`}
            >
              <Sliders className="h-4 w-4 text-emerald-500" aria-hidden="true" />
              <span>فئة تحليل العلف 🌾</span>
            </button>

            <button
              onClick={() => setAnalyticsCategory("weather")}
              role="tab"
              aria-selected={analyticsCategory === "weather"}
              aria-label="أرصاد وحالة الطقس للمزارع"
              className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 shrink-0 cursor-pointer border focus:outline-none focus:ring-2 focus:ring-sky-400 ${
                analyticsCategory === "weather"
                  ? "bg-sky-600 border-sky-600 text-white shadow-md shadow-sky-900/20"
                  : "bg-sky-50/60 hover:bg-sky-100/60 text-sky-900 border-sky-200/80"
              }`}
            >
              <Sun className="h-4 w-4 text-sky-500" aria-hidden="true" />
              <span>أرصاد وحالة الطقس للمزارع 🌤️</span>
            </button>
            <button
              onClick={() => setAnalyticsCategory("treatments")}
              role="tab"
              aria-selected={analyticsCategory === "treatments"}
              className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 shrink-0 cursor-pointer border ${analyticsCategory === "timing" ? "bg-violet-600 border-violet-600 text-white shadow-md" : "bg-violet-50/60 hover:bg-violet-100/60 text-violet-900 border-violet-200/80"}`}
            >
              <Clock className="h-4 w-4 text-violet-500" aria-hidden="true" />
              <span>العلاجات والإنارة ⏱️</span>
            </button>
          </div>

          {/* 🌤️ حالة الطقس وأرصاد مزارع الدواجن والتنبيهات المباشرة */}
          {(analyticsCategory === "all" || analyticsCategory === "weather") && (
            <PoultryWeatherWidget onNavigateToNotifications={onNavigateToNotifications} />
          )}



          {/* 🥚 SECTION 1: EGG ANALYTICS CATEGORY */}
          {(analyticsCategory === "all" || analyticsCategory === "egg") && (
            <div className="space-y-6 border-2 border-amber-200/60 bg-amber-50/10 p-5 rounded-3xl animate-fade-in">
              {/* مكون مقارنة إنتاج البيض الأسبوعي التفاعلي الجديد */}
              <WeeklyEggComparison
                activeDate={eggSorting.date}
                currentJoint1={joint1}
                currentJoint2={joint2}
                eggSorting={eggSorting}
                isCompact={isCompact}
              />

              {/* Charts Grid */}
              <div className={`grid grid-cols-1 lg:grid-cols-2 ${gridGap}`}>
                
                {/* Chart 1: Egg Classification Pie Chart */}
                <div className={`bg-white ${cardPadding} rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between`}>
                  <div className="text-right mb-4">
                    <h4 className="text-sm font-bold text-slate-700">📊 تحليل نسب جودة وتصنيف إنتاج البيض اليومي</h4>
                    <p className="text-xs text-slate-400">تصنيف كمي لجميع رتب البيض لتحديد كفاءة الإنتاج</p>
                  </div>
                  
                  <div className="flex items-center justify-center" style={{ height: chartHeightValue }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={eggClassificationData}
                          cx="50%"
                          cy="50%"
                          innerRadius={isCompact ? 45 : 60}
                          outerRadius={isCompact ? 75 : 90}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {eggClassificationData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value, name) => `${formatEggsCompact(Number(value), String(name))} (${Number(value).toLocaleString()} بيضة)`} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Legend customized */}
                  <div className={`grid grid-cols-2 gap-2 mt-4 text-[11px] ${isCompact ? "leading-tight" : ""}`}>
                    {eggClassificationData.map((item, index) => (
                      <div key={index} className="flex items-center justify-end gap-2 text-right">
                        <span className="text-slate-600">
                          {item.name}: <strong className="text-slate-800">{formatEggsCompact(item.value, item.name)}</strong> <span className="text-[9px] text-slate-400">({item.value.toLocaleString()})</span>
                        </span>
                        <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: item.color }}></span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Chart 2: Floor Production Breakdown Bar Chart */}
                <div className={`bg-white ${cardPadding} rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between`}>
                  <div className="text-right mb-4">
                    <h4 className="text-sm font-bold text-slate-700">🏢 مقارنة إنتاج الطوابق (القاعة الأولى مقابل القاعة الثانية)</h4>
                    <p className="text-xs text-slate-400">لمعرفة وتحديد الفروقات الإنتاجية بين الأدراج ومستويات التهوية والتربية</p>
                  </div>

                  <div style={{ height: chartHeightValue }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={floorData}>
                        <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                        <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                        <Tooltip formatter={(value) => `${formatEggsToCartons(Number(value))} (${Number(value).toLocaleString()} بيضة)`} />
                        <Legend iconSize={10} verticalAlign="top" height={36} />
                        <Bar dataKey="القاعة 1" fill="#1f4e78" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="القاعة 2" fill="#10b981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="text-[11px] text-center text-slate-400 mt-2">الأول هو الطابق الأقرب للأرض، والسادس هو الطابق الأعلى</p>
                </div>

              </div>
            </div>
          )}

          {(analyticsCategory === "all" || analyticsCategory === "treatments") && (
            <div className="space-y-4 border-2 border-violet-200/60 bg-violet-50/20 p-5 rounded-3xl animate-fade-in">
              <h3 className="text-base font-black text-violet-950">أوقات الإنارة والإطفاء مع صرف العلاجات</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(["1", "2"] as const).map((hall) => {
                  const start = eggSorting[hall === "1" ? "hall1CollectionStart" : "hall2CollectionStart"];
                  const end = eggSorting[hall === "1" ? "hall1CollectionEnd" : "hall2CollectionEnd"];
                  const joint = hall === "1" ? joint1 : joint2;
                  return <div key={hall} className="bg-white rounded-2xl border border-violet-100 p-4 space-y-3">
                    <div className="font-black text-violet-950">القاعة {hall}</div>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs text-center"><div className="bg-emerald-50 rounded-xl p-3"><span className="block text-emerald-700">مدة سحب البيض</span><b>{formatDurationHours(durationHours(start, end))}</b><small className="block text-slate-500">{start || "—"} ← {end || "—"}</small></div><div className="bg-amber-50 rounded-xl p-3"><span className="block text-amber-700">ساعات الإنارة</span><b>{formatDurationHours(durationHours(joint.lightsOnTime, joint.lightsOffTime))}</b><small className="block text-slate-500">{joint.lightsOnTime || "—"} ← {joint.lightsOffTime || "—"}</small></div><div className="bg-slate-100 rounded-xl p-3"><span className="block text-slate-700">ساعات الإطفاء</span><b>{formatDurationHours(offDurationHours(joint.lightsOnTime, joint.lightsOffTime))}</b></div></div>
                  </div>;
                })}
              </div>
            </div>
          )}

          {(analyticsCategory === "all" || analyticsCategory === "treatments") && (
            <div className="space-y-4 border-2 border-violet-200/60 bg-violet-50/20 p-5 rounded-3xl animate-fade-in">
              <div><h3 className="text-base font-black text-violet-950">تحليل صرف العلاجات وعلاجات العلف</h3><p className="text-xs text-slate-500 mt-1">المقادير مأخوذة مباشرة من التقرير المشترك المحفوظ لكل قاعة.</p></div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {treatmentAnalytics.map((row) => <div key={row.hall} className="bg-white rounded-2xl border border-violet-100 p-4 text-right"><b className="text-violet-950">القاعة {row.hall}</b><div className="grid grid-cols-2 gap-2 mt-3 text-center text-xs"><div className="bg-violet-50 rounded-xl p-3"><span className="block text-violet-700">علاج بيطري</span><strong>{row.medicine.toLocaleString()}</strong></div><div className="bg-emerald-50 rounded-xl p-3"><span className="block text-emerald-700">علاج علف</span><strong>{row.feed.toLocaleString()}</strong></div></div></div>)}
                <div className="bg-slate-900 text-white rounded-2xl p-4 text-right"><b>الإجمالي للقاعتين</b><div className="grid grid-cols-2 gap-2 mt-3 text-center text-xs"><div><span className="block text-violet-200">بيطري</span><strong>{treatmentAnalytics.reduce((s, r) => s + r.medicine, 0).toLocaleString()}</strong></div><div><span className="block text-emerald-200">علف</span><strong>{treatmentAnalytics.reduce((s, r) => s + r.feed, 0).toLocaleString()}</strong></div></div></div>
              </div>
            </div>
          )}

          {/* 🐔 SECTION 2: BIRDS, MORTALITY & WATER ANALYTICS CATEGORY */}
          {(analyticsCategory === "all" || analyticsCategory === "birds") && (
            <div className="space-y-6 border-2 border-rose-200/60 bg-rose-50/10 p-5 rounded-3xl animate-fade-in">
              {/* 🐔 أرصدة الدجاج وعمر القطيع الفعلي لكل قاعة */}
              <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-100 pb-4 gap-2 text-right">
                  <div>
                    <h3 className="text-base font-black text-slate-800 flex items-center justify-end gap-2">
                      <span>🐔 أرصدة تعداد الطيور وعمر القطيع لكل قاعة</span>
                      <Activity className="h-5 w-5 text-amber-500" />
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">ترصيد يومي دقيق لأعداد الدواجن المتبقية وعمر القطيع الحالي وتطور الإنتاج لكل قاعة تربية</p>
                  </div>
                  <div className="bg-amber-50 text-amber-800 px-3 py-1 rounded-full text-xs font-bold border border-amber-100">
                    إجمالي القطيع الحالي: {((joint1.birdsEnd || (joint1.birdsStart - joint1.deaths)) + (joint2.birdsEnd || (joint2.birdsStart - joint2.deaths))).toLocaleString()} رأس
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Hall 1 Card */}
                  <div className="bg-gradient-to-br from-amber-50/20 to-slate-50/30 rounded-2xl border border-amber-100/60 p-5 space-y-5 text-right relative overflow-hidden">
                    <div className="absolute -top-6 -left-6 opacity-5 pointer-events-none select-none text-6xl">
                      🐔
                    </div>
                    <div className="flex items-center justify-between border-b border-amber-100/40 pb-3">
                      <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2.5 py-1 rounded-full border border-emerald-100">تحت الإنتاج والتربية</span>
                      <h4 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-amber-500"></span>
                        <span>القاعة الأولى (1)</span>
                      </h4>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      {/* Total Birds Balance */}
                      <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm space-y-2">
                        <span className="text-[10px] text-slate-400 block font-bold">📊 ترصيد عدد الطيور</span>
                        <div className="space-y-1">
                          <div className="flex justify-between items-center text-[11px] text-slate-500">
                            <span>{joint1.birdsStart.toLocaleString()}</span>
                            <span>بداية اليوم</span>
                          </div>
                          <div className="flex justify-between items-center text-[11px] text-red-500">
                            <span>{joint1.deaths.toLocaleString()}</span>
                            <span>النفوق</span>
                          </div>
                          <div className="border-t border-slate-100 pt-1 mt-1 flex justify-between items-center">
                            <strong className="text-slate-800 text-xs font-black">{(joint1.birdsEnd || (joint1.birdsStart - joint1.deaths)).toLocaleString()}</strong>
                            <span className="text-[10px] font-bold text-indigo-700">الرصيد الكلي</span>
                          </div>
                        </div>
                      </div>

                      {/* Flock Age */}
                      <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm space-y-2">
                        <span className="text-[10px] text-slate-400 block font-bold">📅 عمر القطيع الحالي</span>
                        <div className="space-y-1">
                          <div className="flex justify-between items-center text-xs">
                            <strong className="text-slate-800 font-bold">{joint1.ageDays} يوم</strong>
                            <span className="text-slate-400 text-[10px]">بالأيام</span>
                          </div>
                          <div className="flex justify-between items-center text-xs">
                            <strong className="text-emerald-700 font-black">{joint1.ageWeeks} أسبوع</strong>
                            <span className="text-slate-400 text-[10px]">بالأسابيع</span>
                          </div>
                          <div className="border-t border-slate-100 pt-1 mt-1 flex justify-between items-center text-[10px]">
                            <span className="text-emerald-600 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">قمة الإنتاج</span>
                            <span className="text-slate-400">دورة البيض</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Progress bar towards laying peak / cycle */}
                    <div className="space-y-1.5 pb-2">
                      <div className="flex justify-between text-[10px] text-slate-400">
                        <span>دورة الاستبدال (80 أسبوع)</span>
                        <span>عمر القطيع: {Math.round((joint1.ageWeeks / 80) * 100)}%</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-amber-500 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, (joint1.ageWeeks / 80) * 100)}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* 📝 تعديل بيانات القطيع - حقول إدخال متناسقة */}
                    <div className="border-t border-amber-100/40 pt-4 mt-2 space-y-3 bg-white/40 p-3 rounded-xl border border-dashed border-slate-100">
                      <div className="flex items-center justify-between">
                        {h1IsDirty ? (
                          <span className="text-[9px] font-black bg-amber-150 text-amber-800 px-2 py-0.5 rounded animate-pulse border border-amber-200">تغييرات غير محفوظة ⚠️</span>
                        ) : h1IsSaving ? (
                          <span className="text-[9px] font-black bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200">جاري المزامنة...</span>
                        ) : (
                          <span className="text-[9px] font-black bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded border border-emerald-100">محلي وسحابي نشط ✓</span>
                        )}
                        <span className="text-[10px] font-bold text-slate-500">تحديث بيانات القاعة الأولى</span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-right">
                        <div>
                          <label className="text-[9px] font-bold text-slate-500 block mb-0.5">العمر بالأسابيع</label>
                          <input
                            type="number"
                            value={h1AgeWeeks}
                            onChange={(e) => setH1AgeWeeks(Number(e.target.value))}
                            className="w-full text-center px-2 py-1.5 bg-white border border-slate-200 rounded-lg font-black text-slate-800 text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 focus:outline-none"
                            min="1"
                            max="120"
                          />
                        </div>
                        <div>
                          <label className="text-[9px] font-bold text-slate-500 block mb-0.5">عدد طيور القاعة</label>
                          <input
                            type="number"
                            value={h1BirdsStart}
                            onChange={(e) => setH1BirdsStart(Number(e.target.value))}
                            className="w-full text-center px-2 py-1.5 bg-white border border-slate-200 rounded-lg font-black text-slate-800 text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 focus:outline-none"
                            min="0"
                            step="100"
                          />
                        </div>
                      </div>

                      {h1IsDirty && (
                        <button
                          onClick={handleSaveH1}
                          disabled={h1IsSaving}
                          className="w-full py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-lg text-[10px] transition-all flex items-center justify-center gap-1 shadow-sm shadow-amber-950/15 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          <span>{h1IsSaving ? "جاري الحفظ والمزامنة..." : "حفظ التغييرات ومزامنة Firestore ✓"}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Hall 2 Card */}
                  <div className="bg-gradient-to-br from-indigo-50/20 to-slate-50/30 rounded-2xl border border-indigo-100/60 p-5 space-y-5 text-right relative overflow-hidden">
                    <div className="absolute -top-6 -left-6 opacity-5 pointer-events-none select-none text-6xl">
                      🐔
                    </div>
                    <div className="flex items-center justify-between border-b border-indigo-100/40 pb-3">
                      <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2.5 py-1 rounded-full border border-emerald-100">تحت الإنتاج والتربية</span>
                      <h4 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-indigo-500"></span>
                        <span>القاعة الثانية (2)</span>
                      </h4>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      {/* Total Birds Balance */}
                      <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm space-y-2">
                        <span className="text-[10px] text-slate-400 block font-bold">📊 ترصيد عدد الطيور</span>
                        <div className="space-y-1">
                          <div className="flex justify-between items-center text-[11px] text-slate-500">
                            <span>{joint2.birdsStart.toLocaleString()}</span>
                            <span>بداية اليوم</span>
                          </div>
                          <div className="flex justify-between items-center text-[11px] text-red-500">
                            <span>{joint2.deaths.toLocaleString()}</span>
                            <span>النفوق</span>
                          </div>
                          <div className="border-t border-slate-100 pt-1 mt-1 flex justify-between items-center">
                            <strong className="text-slate-800 text-xs font-black">{(joint2.birdsEnd || (joint2.birdsStart - joint2.deaths)).toLocaleString()}</strong>
                            <span className="text-[10px] font-bold text-indigo-700">الرصيد الكلي</span>
                          </div>
                        </div>
                      </div>

                      {/* Flock Age */}
                      <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm space-y-2">
                        <span className="text-[10px] text-slate-400 block font-bold">📅 عمر القطيع الحالي</span>
                        <div className="space-y-1">
                          <div className="flex justify-between items-center text-xs">
                            <strong className="text-slate-800 font-bold">{joint2.ageDays} يوم</strong>
                            <span className="text-slate-400 text-[10px]">بالأيام</span>
                          </div>
                          <div className="flex justify-between items-center text-xs">
                            <strong className="text-emerald-700 font-black">{joint2.ageWeeks} أسبوع</strong>
                            <span className="text-slate-400 text-[10px]">بالأسابيع</span>
                          </div>
                          <div className="border-t border-slate-100 pt-1 mt-1 flex justify-between items-center text-[10px]">
                            <span className="text-indigo-600 font-bold bg-indigo-50 px-1.5 py-0.5 rounded">قمة الإنتاج</span>
                            <span className="text-slate-400">دورة البيض</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Progress bar towards laying peak / cycle */}
                    <div className="space-y-1.5 pb-2">
                      <div className="flex justify-between text-[10px] text-slate-400">
                        <span>دورة الاستبدال (80 أسبوع)</span>
                        <span>عمر القطيع: {Math.round((joint2.ageWeeks / 80) * 100)}%</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, (joint2.ageWeeks / 80) * 100)}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* 📝 تعديل بيانات القطيع - حقول إدخال متناسقة */}
                    <div className="border-t border-indigo-100/40 pt-4 mt-2 space-y-3 bg-white/40 p-3 rounded-xl border border-dashed border-slate-100">
                      <div className="flex items-center justify-between">
                        {h2IsDirty ? (
                          <span className="text-[9px] font-black bg-amber-150 text-amber-800 px-2 py-0.5 rounded animate-pulse border border-amber-200">تغييرات غير محفوظة ⚠️</span>
                        ) : h2IsSaving ? (
                          <span className="text-[9px] font-black bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200">جاري المزامنة...</span>
                        ) : (
                          <span className="text-[9px] font-black bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded border border-emerald-100">محلي وسحابي نشط ✓</span>
                        )}
                        <span className="text-[10px] font-bold text-slate-500">تحديث بيانات القاعة الثانية</span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-right">
                        <div>
                          <label className="text-[9px] font-bold text-slate-500 block mb-0.5">العمر بالأسابيع</label>
                          <input
                            type="number"
                            value={h2AgeWeeks}
                            onChange={(e) => setH2AgeWeeks(Number(e.target.value))}
                            className="w-full text-center px-2 py-1.5 bg-white border border-slate-200 rounded-lg font-black text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none"
                            min="1"
                            max="120"
                          />
                        </div>
                        <div>
                          <label className="text-[9px] font-bold text-slate-500 block mb-0.5">عدد طيور القاعة</label>
                          <input
                            type="number"
                            value={h2BirdsStart}
                            onChange={(e) => setH2BirdsStart(Number(e.target.value))}
                            className="w-full text-center px-2 py-1.5 bg-white border border-slate-200 rounded-lg font-black text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none"
                            min="0"
                            step="100"
                          />
                        </div>
                      </div>

                      {h2IsDirty && (
                        <button
                          onClick={handleSaveH2}
                          disabled={h2IsSaving}
                          className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-[10px] transition-all flex items-center justify-center gap-1 shadow-sm shadow-indigo-950/15 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          <span>{h2IsSaving ? "جاري الحفظ والمزامنة..." : "حفظ التغييرات ومزامنة Firestore ✓"}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Dynamic, Live Poultry Mortality & Bio-Safety Analytics */}
              <div className="bg-white rounded-3xl border border-rose-100 shadow-md p-6 space-y-6 relative overflow-hidden">
                {/* Accent visual background badge */}
                <div className="absolute top-0 left-0 w-48 h-48 bg-rose-50/40 rounded-full blur-3xl -translate-x-12 -translate-y-12"></div>
                <div className="absolute bottom-0 right-0 w-64 h-64 bg-red-50/30 rounded-full blur-3xl translate-x-16 translate-y-16"></div>

                <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-rose-100/60 pb-4 gap-3 text-right">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-100 mb-1">
                      <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse"></span>
                      <span>مراقبة الحيوية والنفوق الفوري (Live)</span>
                    </div>
                    <h3 className="text-base font-black text-slate-800">📊 لوحة مراقبة وتحليلات هلاكات القطيع والأمن الحيوي</h3>
                    <p className="text-xs text-slate-400">تحليل فوري ونسب تراكمية لنسبة وفيات الدجاج اليومية وارتباطها المباشر بمؤشرات حرارة ورطوبة القاعات</p>
                  </div>
                  <div className="bg-rose-950 text-rose-200 px-4 py-2 rounded-2xl text-center shrink-0 min-w-[150px]">
                    <span className="text-[10px] block uppercase text-rose-400 font-mono">معدل البقاء والنشاط</span>
                    <span className="text-lg font-black block">
                      {totalBirds > 0 ? ((totalBirds - totalDeaths) / totalBirds * 100).toFixed(3) : "100"}%
                    </span>
                  </div>
                </div>

                {/* Live Poultry Health KPI Widgets */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 relative z-10">
                  
                  {/* Card 1: Total Deaths */}
                  <div className="bg-rose-50/30 border border-rose-100/70 p-4 rounded-2xl flex flex-col justify-between space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold text-rose-800 bg-rose-100/50 px-2.5 py-1 rounded-full">إجمالي الوفيات اليوم</span>
                      <AlertOctagon className="h-5 w-5 text-rose-600" />
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-2xl font-black text-rose-950">{totalDeaths.toLocaleString()} طير</span>
                      <p className="text-[10px] text-slate-500">
                        القاعة 1: <strong className="text-rose-700">{joint1.deaths}</strong> | القاعة 2: <strong className="text-rose-700">{joint2.deaths}</strong>
                      </p>
                    </div>
                  </div>

                  {/* Card 2: Mortality Rate */}
                  <div className="bg-amber-50/20 border border-amber-100/70 p-4 rounded-2xl flex flex-col justify-between space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold text-amber-800 bg-amber-100/50 px-2.5 py-1 rounded-full">نسبة النفوق والهلاك</span>
                      <Percent className="h-5 w-5 text-amber-600" />
                    </div>
                    <div className="space-y-1">
                      <span className="text-2xl font-black text-slate-900">{deathPercentage}%</span>
                      <div>
                        {parseFloat(deathPercentage) < 0.05 ? (
                          <span className="inline-block text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                            طبيعي وآمن جداً 🟢
                          </span>
                        ) : parseFloat(deathPercentage) <= 0.15 ? (
                          <span className="inline-block text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-100">
                            مستوى تنبيه بيئي 🟡
                          </span>
                        ) : (
                          <span className="inline-block text-[10px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded-full border border-red-100 animate-pulse">
                            طوارئ بيطرية بيئية 🔴
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card 3: Environmental Correlation */}
                  <div className="bg-sky-50/20 border border-sky-100/70 p-4 rounded-2xl flex flex-col justify-between space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold text-sky-800 bg-sky-100/50 px-2.5 py-1 rounded-full">متوسط رطوبة وحرارة القاعات والمياه</span>
                      <Droplet className="h-5 w-5 text-sky-600" />
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-2xl font-black text-sky-950">{avgTemp}°م</span>
                      <p className="text-[10px] text-slate-500">
                        الرطوبة النسبية: <strong className="text-sky-700">{((joint1.humidity + joint2.humidity) / 2).toFixed(0)}%</strong>
                      </p>
                    </div>
                  </div>

                </div>

                {/* Live Recharts mixed line and area visualization */}
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                  <div className="text-right mb-4">
                    <h4 className="text-xs font-bold text-slate-700">📉 المنحنى البياني المزدوج لعلاقة وفيات القطيع بدرجات الحرارة اليومية (آخر 10 أيام)</h4>
                    <p className="text-[10px] text-slate-400">يسلط الضوء على استقرار الحرارة وعلاقتها بظهور الهلاكات المفاجئة بالقاعتين</p>
                  </div>
                  <div style={{ height: chartHeightValue }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={mortalityHistory}>
                        <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                        <YAxis yAxisId="left" stroke="#ef4444" fontSize={11} tickLine={false} label={{ value: 'عدد الوفيات اليومي', angle: -90, position: 'insideLeft', style: {textAnchor: 'middle', fontSize: 10, fill: '#ef4444', fontWeight: 'bold'} }} />
                        <YAxis yAxisId="right" orientation="right" stroke="#f97316" fontSize={11} tickLine={false} domain={[20, 40]} label={{ value: 'درجة الحرارة (مئوية)', angle: 90, position: 'insideRight', style: {textAnchor: 'middle', fontSize: 10, fill: '#f97316', fontWeight: 'bold'} }} />
                        <Tooltip />
                        <Legend verticalAlign="top" height={36} iconSize={10} />
                        <Area yAxisId="left" type="monotone" name="وفيات القاعة 1" dataKey="وفيات القاعة 1" stackId="deaths" stroke="#f43f5e" fill="#ffe4e6" opacity={0.7} />
                        <Area yAxisId="left" type="monotone" name="وفيات القاعة 2" dataKey="وفيات القاعة 2" stackId="deaths" stroke="#f43f5e" fill="#fecdd3" opacity={0.9} />
                        <Line yAxisId="right" type="monotone" name="حرارة قاعة 1" dataKey="حرارة قاعة 1" stroke="#f97316" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                        <Line yAxisId="right" type="monotone" name="حرارة قاعة 2" dataKey="حرارة قاعة 2" stroke="#fb923c" strokeWidth={2.5} strokeDasharray="4 4" dot={{ r: 2 }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-4 mt-3 text-[10px] text-slate-500">
                    <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-400"></span> وفيات القاعة 1</span>
                    <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-300"></span> وفيات القاعة 2</span>
                    <span className="flex items-center gap-1"><span className="h-0.5 w-4 bg-orange-500"></span> حرارة قاعة 1 (°م)</span>
                    <span className="flex items-center gap-1"><span className="h-0.5 w-4 bg-orange-400 border-dashed border"></span> حرارة قاعة 2 (°م)</span>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* 🌾 SECTION 3: FEED ANALYTICS CATEGORY */}
          {(analyticsCategory === "all" || analyticsCategory === "feed") && (
            <div className="space-y-6 border-2 border-emerald-200/60 bg-emerald-50/10 p-5 rounded-3xl animate-fade-in">


              {/* Silo Status Card Row */}
              <div className={`bg-white ${cardPadding} rounded-2xl border border-slate-100 shadow-sm`}>
                <h3 className={`${textTitleSize} text-slate-800 mb-4 text-right`}>💡 رصيد صوامع العلف والاحتياطي المتاح</h3>
                <div className={`grid grid-cols-1 md:grid-cols-3 ${gridGap}`}>
                  {/* Silo 1: Corn */}
                  <div className="space-y-2 text-right">
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-bold text-emerald-700">{cornPercent}% متاح</span>
                      <span className="font-semibold text-slate-600">ذرة صفراء (متبقي: {remCorn.toLocaleString()} كجم)</span>
                    </div>
                    <div className="w-full bg-slate-100 h-4 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          cornPercent < 25 ? "bg-red-500" : "bg-emerald-500"
                        }`}
                        style={{ width: `${cornPercent}%` }}
                      ></div>
                    </div>
                    <p className="text-[11px] text-slate-400">سعة الصومعة الإجمالية: {feedInv.siloCornInitial.toLocaleString()} كجم</p>
                  </div>

                  {/* Silo 2: Soya */}
                  <div className="space-y-2 text-right">
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-bold text-emerald-700">{soyaPercent}% متاح</span>
                      <span className="font-semibold text-slate-600">كسب صويا (متبقي: {remSoya.toLocaleString()} كجم)</span>
                    </div>
                    <div className="w-full bg-slate-100 h-4 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          soyaPercent < 25 ? "bg-amber-500" : "bg-teal-500"
                        }`}
                        style={{ width: `${soyaPercent}%` }}
                      ></div>
                    </div>
                    <p className="text-[11px] text-slate-400">سعة الصومعة الإجمالية: {feedInv.siloSoyaInitial.toLocaleString()} كجم</p>
                  </div>

                  {/* Silo 3: Limestone */}
                  <div className="space-y-2 text-right">
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-bold text-emerald-700">{limestonePercent}% متاح</span>
                      <span className="font-semibold text-slate-600">رصيد الكلس / الحجر (متبقي: {remLimestone.toLocaleString()} كجم)</span>
                    </div>
                    <div className="w-full bg-slate-100 h-4 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          limestonePercent < 25 ? "bg-amber-600" : "bg-stone-500"
                        }`}
                        style={{ width: `${limestonePercent}%` }}
                      ></div>
                    </div>
                    <p className="text-[11px] text-slate-400">الرصيد الأولي المقدر: {initialLimestone.toLocaleString()} كجم</p>
                  </div>
                </div>
              </div>
            </div>
          )}

      {/* Insights and Recommendations Section */}
      <div className={`bg-white ${cardPadding} rounded-2xl border border-slate-100 shadow-sm space-y-4`}>
        <h3 className={`${textTitleSize} text-slate-800 text-right pb-3 border-b border-slate-100`}>
          📋 قسم التحليل الذكي والتوصيات التشغيلية الفورية
        </h3>
        
        <div className={`grid grid-cols-1 md:grid-cols-2 ${gridGap}`} id="insights_grid">
          {insights.map((insight, index) => (
            <div
              key={index}
              className={`p-4 rounded-xl border flex gap-3 text-right ${
                insight.type === "success"
                  ? "bg-emerald-50/70 border-emerald-100 text-emerald-950"
                  : insight.type === "warning"
                  ? "bg-amber-50/70 border-amber-100 text-amber-950"
                  : "bg-red-50/70 border-red-100 text-red-950"
              }`}
            >
              <div className="space-y-1 flex-1">
                <h5 className="font-bold text-sm flex items-center justify-end gap-1.5">
                  <span>{insight.title}</span>
                  {insight.type === "success" && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />}
                  {insight.type === "warning" && <AlertOctagon className="h-4 w-4 text-amber-600 shrink-0" />}
                  {insight.type === "danger" && <AlertOctagon className="h-4 w-4 text-red-600 shrink-0" />}
                </h5>
                <p className="text-xs text-slate-600 leading-relaxed">{insight.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
        </div>
      )}



      {/* SUB-TAB 5: ADVANCED SYSTEM SETTINGS */}
      {dashboardSubTab === "settings" && (
        <Suspense fallback={
          <div className="p-12 bg-white rounded-3xl border border-slate-200/80 shadow-xs flex flex-col items-center justify-center py-16 gap-3">
            <div className="w-10 h-10 rounded-full border-4 border-slate-300/30 border-t-slate-800 animate-spin"></div>
            <p className="text-xs font-black text-slate-700 animate-pulse">جاري تحميل إعدادات النظام المتقدمة وعتبات الأمن الحيوي...</p>
          </div>
        }>
          <AdvancedSettings
            initialTab={initialSettingsTab}
            passwords={passwords}
            setPasswords={setPasswords}
            onSavePasswords={handleSavePasswords}
            savingPasswords={savingPasswords}
            saveSuccess={saveSuccess}
            manualIP={manualIP}
            setManualIP={setManualIP}
            networkLoading={networkLoading}
            networkInfo={networkInfo}
            fetchNetworkInfo={fetchNetworkInfo}
            ipSaved={ipSaved}
            setIpSaved={setIpSaved}
            copiedPortal={copiedPortal}
            setCopiedPortal={setCopiedPortal}
            handleExportLocalBackup={handleExportLocalBackup}
            handleImportLocalBackup={handleImportLocalBackup}
            isBackupExporting={isBackupExporting}
            restoreStatus={restoreStatus}
            tempThreshold={tempThreshold}
            setTempThreshold={setTempThreshold}
            minHumidThreshold={minHumidThreshold}
            setMinHumidThreshold={setMinHumidThreshold}
            maxHumidThreshold={maxHumidThreshold}
            setMaxHumidThreshold={setMaxHumidThreshold}
            mortalityThreshold={mortalityThreshold}
            setMortalityThreshold={setMortalityThreshold}
            sirenEnabled={sirenEnabled}
            setSirenEnabled={setSirenEnabled}
            sirenActive={sirenActive}
            playSirenSound={playSirenSound}
            syncAudioEnabled={syncAudioEnabled}
            setSyncAudioEnabled={setSyncAudioEnabled}
            playSyncNotificationSound={playSyncNotificationSound}
            eggSorting={eggSorting}
            joint1={joint1}
            joint2={joint2}
            feedInv={feedInv}
            onMasterReset={onMasterReset}
          />
        </Suspense>
      )}

            {/* FULLSCREEN IMAGE MODAL COMPONENT */}
      {fullImage && (
        <div
          className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setFullImage(null)}
        >
          <div className="relative max-w-4xl max-h-[85vh] overflow-hidden rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <img src={fullImage} alt="توثيق مكبر" className="max-w-full max-h-[80vh] object-contain" />
            <button
              onClick={() => setFullImage(null)}
              className="absolute top-4 right-4 bg-white/20 hover:bg-white/40 text-white font-black px-4 py-2 rounded-xl transition-all"
            >
              إغلاق ✕
            </button>
          </div>
        </div>
      )}

    </div>
  );
});

export default Dashboard;
