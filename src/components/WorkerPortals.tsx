import React, { useState, useEffect, useCallback } from "react";
import { useResponsive } from "../lib/hooks/useResponsive";
import { EggSortingData, EggFloorData, DailyJointData, FeedInventoryData, FeedTreatmentInventoryItem, TreatmentUsage, formatEggsToCartons } from "../types";
import { normalizeEggSortingData, normalizeDailyJointData, normalizeFeedInventoryData, mergeDailyJointData } from "../lib/defaultData";
import { evaluateThresholdViolations, getProjectThresholds } from "../lib/thresholds";
import { electronBridge } from "../lib/electronBridge";
import { playSyncNotificationSound, playLoudWorkerAlertSound, playSirenSound, startEmergencySirenLoop, stopEmergencySirenLoop } from "../lib/audio";
import { validateFile } from "../lib/fileValidator";
import { FileUploadService } from "../services/FileUploadService";
import { ConcurrencyService } from "../services/ConcurrencyService";
import { OfflineQueueStorage } from "../lib/offlineQueue";
import {
  saveEggSortingToDb,
  saveJointReportToDb,
  saveFeedInventoryToDb,
  getEggSortingFromDb,
  getJointReportFromDb,
  getFeedInventoryFromDb,
  listenToWorkerInstruction,
  saveWorkerInstruction,
  getWorkerInstruction,
  getLocalDateString,
  fetchNetworkDateString,
  triggerSosEmergencyToDb,
  clearSosEmergencyInDb,
  listenToSosEmergencyFromDb,
  sendNotificationToDb,
  saveLocalKv,
  getLocalKv,
  addDaysToLocalDateString,
  formatArabicDateDisplay,
  getAuthHeaders,
} from "../lib/db";
import { getFlockBaseline, saveFlockBaseline, calculateFlockMetricsForDate, createAutoCalculatedJointData, syncFlockBaselineWithBirdsStart, FlockBaseline } from "../lib/flockManagement";
import { auth } from "../lib/firebase";
import {
  saveEggSortingToSupabase,
  saveJointReportToSupabase,
  saveFeedInventoryToSupabase,
  isSupabaseConfigured,
  saveFarmRecordsToSupabase,
} from "../lib/supabase";
import {
  Layers,
  Calendar,
  AlertTriangle,
  User,
  ShieldAlert,
  Save,
  CheckCircle,
  Plus,
  Minus,
  Sparkles,
  TrendingUp,
  Thermometer,
  Droplet,
  FileSpreadsheet,
  PackageCheck,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Camera,
  Image as ImageIcon,
  Trash2,
  BellRing,
  Send,
  CheckCircle2,
  AlertOctagon,
  Users,
  Smartphone,
  LayoutGrid,
  Table,
  Volume2,
  Bell,
  X,
  Siren,
  QrCode,
  Flame,
  ArrowRight,
  ArrowLeft,
  Maximize2,
  Minimize2,
  CircleDot,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { getPortalUrl, getActiveLocalIp } from "../lib/networkUtils";
import { WorkerHistory } from "./WorkerHistory";
import { DailyReports } from "./DailyReports";
import { durationHours, offDurationHours, formatDurationHours } from "../lib/timeCalculations";

interface WorkerPortalsProps {
  currentDate?: string;
  onDateChange?: (newDate: string) => void;
  eggSorting: EggSortingData;
  setEggSorting: React.Dispatch<React.SetStateAction<EggSortingData>>;
  joint1: DailyJointData;
  setJoint1: React.Dispatch<React.SetStateAction<DailyJointData>>;
  joint2: DailyJointData;
  setJoint2: React.Dispatch<React.SetStateAction<DailyJointData>>;
  feedInv: FeedInventoryData;
  setFeedInv: React.Dispatch<React.SetStateAction<FeedInventoryData>>;
  initialRole?: WorkerRole;
  standalone?: boolean;
  layoutDensity?: "cozy" | "compact";
  unreadCounts?: {
    egg: number;
    joint1: number;
    joint2: number;
    feed: number;
    portals: number;
  };
}

type WorkerRole = "none" | "egg_worker" | "poultry_worker" | "feed_worker";

// Reusable custom image attachment component for mobile camera captures
interface ImageUploadFieldProps {
  imageUrl?: string;
  onImageChange: (base64: string) => void;
  onImageRemove: () => void;
  label: string;
  accentClass: "emerald" | "amber" | "sky";
}

export const ImageUploadField: React.FC<ImageUploadFieldProps> = React.memo(({
  imageUrl,
  onImageChange,
  onImageRemove,
  label,
  accentClass,
}) => {
  const [loading, setLoading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateFile(file);
    if (!validation.isValid) {
      alert(validation.errorMessage);
      e.target.value = "";
      return;
    }

    setLoading(true);
    try {
      const compressedBase64 = await FileUploadService.compressImage(file, 1200, 1200, 0.75);
      onImageChange(compressedBase64);
    } catch (err: any) {
      alert(err?.message || "حدث خطأ أثناء معالجة وضغط الصورة. يرجى اختيار صورة أخرى.");
      console.error("Image compression error:", err);
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  };

  const borderColors: Record<string, string> = {
    emerald: "border-emerald-100 hover:border-emerald-300 bg-emerald-50/10 text-emerald-800",
    amber: "border-amber-100 hover:border-amber-300 bg-amber-50/10 text-amber-800",
    sky: "border-sky-100 hover:border-sky-300 bg-sky-50/10 text-sky-800",
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4 text-right">
      <h5 className="font-bold text-slate-800 text-xs border-r-4 border-slate-400 pr-2 flex items-center gap-2">
        <Camera className="h-4 w-4 text-slate-500" />
        <span>{label}</span>
      </h5>

      {imageUrl ? (
        <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50 max-w-sm mx-auto">
          <img src={imageUrl} alt="Uploaded" className="w-full h-48 object-cover" />
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
            <button
              onClick={onImageRemove}
              aria-label="حذف الصورة المرفقة"
              className="bg-red-600 text-white p-2.5 rounded-full hover:bg-red-700 transition-colors focus:outline-none focus:ring-2 focus:ring-white cursor-pointer"
              title="حذف الصورة"
            >
              <Trash2 className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <button
            onClick={onImageRemove}
            aria-label="حذف الصورة المرفقة"
            className="absolute top-2 left-2 bg-red-600 text-white p-1.5 rounded-lg hover:bg-red-700 transition-colors shadow-md md:hidden focus:outline-none focus:ring-2 focus:ring-white cursor-pointer"
            title="حذف الصورة"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="max-w-md mx-auto space-y-3">
          <div className={`border-2 border-dashed rounded-xl p-5 flex flex-col items-center justify-center gap-3 transition-all text-center ${borderColors[accentClass]}`}>
            <Camera className="h-8 w-8 text-slate-400" />
            <div className="space-y-1">
              <span className="text-xs font-bold block">إرفاق صورة توثيقية من الكاميرا أو الاستوديو 📸</span>
              <span className="text-[10px] text-slate-400">اختر إحدى الطريقتين أدناه للتصوير أو الرفع المباشر</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 w-full pt-1">
              {/* Direct Mobile Camera Capture */}
              <label className="flex-1 min-w-[130px] bg-white border border-slate-200 hover:border-slate-300 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer">
                <Camera className="h-4 w-4 text-emerald-600" />
                <span>التقاط كاميرا 📷</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                  disabled={loading}
                />
              </label>

              {/* Gallery / File Explorer */}
              <label className="flex-1 min-w-[130px] bg-white border border-slate-200 hover:border-slate-300 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer">
                <ImageIcon className="h-4 w-4 text-sky-600" />
                <span>اختيار من المعرض 📁</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                  disabled={loading}
                />
              </label>
            </div>
          </div>

          {loading && (
            <div className="text-center text-xs text-slate-500 font-bold animate-pulse flex items-center justify-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-amber-500 animate-spin" />
              <span>جاري ضغط ومعالجة الصورة المرفقة...</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

interface CartonTrayInputProps {
  value: number;
  onChange: (newValue: number) => void;
  colorClass: string;
  textColorClass?: string;
  isTrayOnly?: boolean;
}

const CartonTrayInput: React.FC<CartonTrayInputProps> = ({ value, onChange, colorClass, textColorClass = "text-slate-800", isTrayOnly }) => {
  if (isTrayOnly) {
    const trays = Math.floor(value / 30);
    const loose = value % 30;

    return (
      <div className="flex items-center justify-center gap-0.5 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 rounded-lg p-0.5 focus-within:ring-2 focus-within:ring-emerald-500/50 focus-within:bg-white focus-within:border-emerald-500 transition-all max-w-[130px] mx-auto">
        <div className="flex items-center gap-0.5 min-w-[45px] px-0.5">
          <input
            type="number"
            inputMode="numeric"
            min="0"
            placeholder="0"
            value={trays}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              const t = parseInt(e.target.value) || 0;
              onChange(t * 30 + loose);
            }}
            className={`w-full text-center font-bold bg-transparent focus:outline-none text-[11px] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${textColorClass}`}
          />
          <span className="text-[9px] font-extrabold text-slate-400 select-none">ط</span>
        </div>
        <div className="text-slate-300 font-light select-none">|</div>
        <div className="flex items-center gap-0.5 min-w-[45px] px-0.5">
          <input
            type="number"
            inputMode="numeric"
            min="0"
            max="29"
            placeholder="0"
            value={loose}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              const l = parseInt(e.target.value) || 0;
              onChange(trays * 30 + l);
            }}
            className={`w-full text-center font-bold bg-transparent focus:outline-none text-[11px] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${textColorClass}`}
          />
          <span className="text-[9px] font-extrabold text-slate-400 select-none">ب</span>
        </div>
      </div>
    );
  }

  const cartons = Math.floor(value / 360);
  const remainingEggs = value % 360;
  const trays = Math.floor(remainingEggs / 30);
  const loose = remainingEggs % 30;

  return (
    <div className="flex items-center justify-center gap-0.5 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 rounded-lg p-0.5 focus-within:ring-2 focus-within:ring-emerald-500/50 focus-within:bg-white focus-within:border-emerald-500 transition-all max-w-[130px] mx-auto">
      <div className="flex items-center gap-0.5 min-w-[32px] px-0.5">
        <input
          type="number"
          inputMode="numeric"
          min="0"
          placeholder="0"
          value={cartons}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const c = parseInt(e.target.value) || 0;
            onChange(c * 360 + trays * 30 + loose);
          }}
          className={`w-full text-center font-bold bg-transparent focus:outline-none text-[11px] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${textColorClass}`}
        />
        <span className="text-[9px] font-extrabold text-slate-400 select-none">ك</span>
      </div>
      <div className="text-slate-300 font-light select-none">|</div>
      <div className="flex items-center gap-0.5 min-w-[32px] px-0.5">
        <input
          type="number"
          inputMode="numeric"
          min="0"
          max="11"
          placeholder="0"
          value={trays}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const t = parseInt(e.target.value) || 0;
            onChange(cartons * 360 + t * 30 + loose);
          }}
          className={`w-full text-center font-bold bg-transparent focus:outline-none text-[11px] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${textColorClass}`}
        />
        <span className="text-[9px] font-extrabold text-slate-400 select-none">ط</span>
      </div>
      <div className="text-slate-300 font-light select-none">|</div>
      <div className="flex items-center gap-0.5 min-w-[32px] px-0.5">
        <input
          type="number"
          inputMode="numeric"
          min="0"
          max="29"
          placeholder="0"
          value={loose}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const l = parseInt(e.target.value) || 0;
            onChange(cartons * 360 + trays * 30 + l);
          }}
          className={`w-full text-center font-bold bg-transparent focus:outline-none text-[11px] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${textColorClass}`}
        />
        <span className="text-[9px] font-extrabold text-slate-400 select-none">ب</span>
      </div>
    </div>
  );
};

interface MobileEggCategoryInputProps {
  label: string;
  icon?: React.ReactNode;
  value: number;
  onChange: (val: number) => void;
  colorBorder: string;
  badgeBg: string;
  badgeText: string;
  isTrayOnly?: boolean;
}

const MobileEggCategoryInput: React.FC<MobileEggCategoryInputProps> = ({
  label,
  icon,
  value,
  onChange,
  colorBorder,
  badgeBg,
  badgeText,
  isTrayOnly = false,
}) => {
  const cartons = Math.floor(value / 360);
  const remainingEggs = value % 360;
  const trays = isTrayOnly ? Math.floor(value / 30) : Math.floor(remainingEggs / 30);
  const loose = isTrayOnly ? value % 30 : remainingEggs % 30;

  const updateCartons = (newCartons: number) => {
    const safeCartons = Math.max(0, newCartons);
    onChange(safeCartons * 360 + trays * 30 + loose);
  };

  const updateTrays = (newTrays: number) => {
    const safeTrays = Math.max(0, newTrays);
    if (isTrayOnly) {
      onChange(safeTrays * 30 + loose);
    } else {
      onChange(cartons * 360 + safeTrays * 30 + loose);
    }
  };

  const updateLoose = (newLoose: number) => {
    const safeLoose = Math.max(0, newLoose);
    if (isTrayOnly) {
      onChange(trays * 30 + safeLoose);
    } else {
      onChange(cartons * 360 + trays * 30 + safeLoose);
    }
  };

  return (
    <div className={`p-3 sm:p-4 rounded-2xl border transition-all ${badgeBg} ${colorBorder} shadow-sm space-y-2.5`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {icon}
          <span className={`text-xs font-black ${badgeText}`}>{label}</span>
        </div>
        <div className="flex items-center gap-1 text-[11px] font-mono font-black text-slate-800 bg-white/90 px-2.5 py-1 rounded-xl border border-slate-200/80 shadow-xs">
          <span>{formatEggsToCartons(value, isTrayOnly ? true : false)}</span>
          <span className="text-[9px] text-slate-400 font-normal">({value.toLocaleString()} بيضة)</span>
        </div>
      </div>

      <div className={`grid ${isTrayOnly ? "grid-cols-2" : "grid-cols-3"} gap-2`}>
        {!isTrayOnly && (
          <div className="bg-white rounded-xl p-2 border border-slate-200/80 shadow-xs flex flex-col items-center justify-between">
            <span className="text-[10px] font-black text-slate-500 mb-1">📦 كرتونة (360)</span>
            <div className="flex items-center justify-between w-full gap-1">
              <button
                type="button"
                onClick={() => updateCartons(cartons - 1)}
                className="w-8 h-8 flex items-center justify-center bg-slate-100 active:bg-slate-300 hover:bg-slate-200 text-slate-700 font-black rounded-lg text-base transition-all select-none touch-manipulation"
              >
                -
              </button>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                value={cartons}
                onFocus={(e) => e.target.select()}
                onChange={(e) => updateCartons(parseInt(e.target.value) || 0)}
                className="w-full text-center font-black text-slate-900 text-sm bg-transparent outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <button
                type="button"
                onClick={() => updateCartons(cartons + 1)}
                className="w-8 h-8 flex items-center justify-center bg-slate-100 active:bg-slate-300 hover:bg-slate-200 text-slate-700 font-black rounded-lg text-base transition-all select-none touch-manipulation"
              >
                +
              </button>
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl p-2 border border-slate-200/80 shadow-xs flex flex-col items-center justify-between">
          <span className="text-[10px] font-black text-slate-500 mb-1">📋 طبق (30)</span>
          <div className="flex items-center justify-between w-full gap-1">
            <button
              type="button"
              onClick={() => updateTrays(trays - 1)}
              className="w-8 h-8 flex items-center justify-center bg-slate-100 active:bg-slate-300 hover:bg-slate-200 text-slate-700 font-black rounded-lg text-base transition-all select-none touch-manipulation"
            >
              -
            </button>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              value={trays}
              onFocus={(e) => e.target.select()}
              onChange={(e) => updateTrays(parseInt(e.target.value) || 0)}
              className="w-full text-center font-black text-slate-900 text-sm bg-transparent outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
            <button
              type="button"
              onClick={() => updateTrays(trays + 1)}
              className="w-8 h-8 flex items-center justify-center bg-slate-100 active:bg-slate-300 hover:bg-slate-200 text-slate-700 font-black rounded-lg text-base transition-all select-none touch-manipulation"
            >
              +
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl p-2 border border-slate-200/80 shadow-xs flex flex-col items-center justify-between">
          <span className="text-[10px] font-black text-slate-500 mb-1">🥚 بيض فردي</span>
          <div className="flex items-center justify-between w-full gap-1">
            <button
              type="button"
              onClick={() => updateLoose(loose - 1)}
              className="w-8 h-8 flex items-center justify-center bg-slate-100 active:bg-slate-300 hover:bg-slate-200 text-slate-700 font-black rounded-lg text-base transition-all select-none touch-manipulation"
            >
              -
            </button>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              max="29"
              value={loose}
              onFocus={(e) => e.target.select()}
              onChange={(e) => updateLoose(parseInt(e.target.value) || 0)}
              className="w-full text-center font-black text-slate-900 text-sm bg-transparent outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
            <button
              type="button"
              onClick={() => updateLoose(loose + 1)}
              className="w-8 h-8 flex items-center justify-center bg-slate-100 active:bg-slate-300 hover:bg-slate-200 text-slate-700 font-black rounded-lg text-base transition-all select-none touch-manipulation"
            >
              +
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const WorkerPortals: React.FC<WorkerPortalsProps> = React.memo(({
  currentDate,
  onDateChange,
  eggSorting,
  setEggSorting,
  joint1,
  setJoint1,
  joint2,
  setJoint2,
  feedInv,
  setFeedInv,
  initialRole = "none",
  standalone = false,
  layoutDensity = "cozy",
  unreadCounts,
}) => {
  const { isMobile, isLandscape } = useResponsive();
  const [activeRole, setActiveRole] = useState<WorkerRole>(initialRole);
  // التكيف التلقائي مع مقاس شاشة العامل على جميع البوابات:
  // يتعرف النظام تلقائياً على مقاس الهاتف الذكي أو الجهاز اللوحي أو شاشة الحاسوب
  // عند فتح أي بوابة من البوابات دون الحاجة لاختيار يدوي
  const isSmallScreen = isMobile || (typeof window !== "undefined" && window.innerWidth < 1024);
  const portalViewMode: "mobile" | "table" = isSmallScreen ? "mobile" : "table";

  // Always normalize data to prevent any runtime crashes on empty or partially synced objects
  const safeEggSorting = React.useMemo(() => {
    return normalizeEggSortingData(eggSorting, currentDate || eggSorting?.date || "");
  }, [eggSorting, currentDate]);

  const safeJoint1 = React.useMemo(() => {
    const effDate = currentDate || joint1?.date || getLocalDateString();
    const base = normalizeDailyJointData(joint1, effDate, "1");
    const metrics = calculateFlockMetricsForDate(effDate, "1");
    const birdsStart = base.birdsStart > 0 ? base.birdsStart : metrics.birdsStart;
    const ageDays = base.ageDays > 0 ? base.ageDays : metrics.ageDays;
    const ageWeeks = base.ageWeeks > 0 ? base.ageWeeks : metrics.ageWeeks;
    const birdsEnd = Math.max(0, birdsStart - (base.deaths || 0));
    return {
      ...base,
      birdsStart,
      ageDays,
      ageWeeks,
      birdsEnd,
    };
  }, [joint1, currentDate]);

  const safeJoint2 = React.useMemo(() => {
    const effDate = currentDate || joint2?.date || getLocalDateString();
    const base = normalizeDailyJointData(joint2, effDate, "2");
    const metrics = calculateFlockMetricsForDate(effDate, "2");
    const birdsStart = base.birdsStart > 0 ? base.birdsStart : metrics.birdsStart;
    const ageDays = base.ageDays > 0 ? base.ageDays : metrics.ageDays;
    const ageWeeks = base.ageWeeks > 0 ? base.ageWeeks : metrics.ageWeeks;
    const birdsEnd = Math.max(0, birdsStart - (base.deaths || 0));
    return {
      ...base,
      birdsStart,
      ageDays,
      ageWeeks,
      birdsEnd,
    };
  }, [joint2, currentDate]);

  const safeFeedInv = React.useMemo(() => {
    return normalizeFeedInventoryData(feedInv, feedInv?.month || "");
  }, [feedInv]);

  const drainOfflineQueue = useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    const queuedItems = OfflineQueueStorage.getQueue().filter((item) => item.status === "pending" || item.status === "failed");
    for (const item of queuedItems) {
      const queuedSubmission = item.payload?.submission;
      if (!queuedSubmission) {
        OfflineQueueStorage.updateStatus(item.id, "failed", "السجل القديم في الطابور لا يحتوي على بيانات إرسال قابلة للمزامنة.");
        continue;
      }
      OfflineQueueStorage.updateStatus(item.id, "processing");
      try {
        const result = await electronBridge.saveSubmission(queuedSubmission, item.mediaBase64, item.originalName);
        if (!result?.success) throw new Error("لم يؤكد الخادم حفظ التقرير.");
        OfflineQueueStorage.updateStatus(item.id, "synced");
        OfflineQueueStorage.remove(item.id);
      } catch (error: any) {
        OfflineQueueStorage.updateStatus(item.id, "failed", error?.message || "فشلت مزامنة التقرير.");
      }
    }
  }, []);

  useEffect(() => {
    void drainOfflineQueue();
    window.addEventListener("online", drainOfflineQueue);
    const interval = window.setInterval(() => void drainOfflineQueue(), 30000);
    return () => {
      window.removeEventListener("online", drainOfflineQueue);
      window.clearInterval(interval);
    };
  }, [drainOfflineQueue]);

  const [selectedHall, setSelectedHall] = useState<"hall1" | "hall2">("hall1");
  const [selectedEggFloorTab, setSelectedEggFloorTab] = useState<string>("all");
  const [selectedJointHall, setSelectedJointHall] = useState<"1" | "2">(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("hall");
      if (p === "2") return "2";
    }
    return "1";
  });
  const [selectedFeedDay, setSelectedFeedDay] = useState<number>(new Date().getDate());
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);
  const [instruction, setInstruction] = useState<string>("");

  // Dynamic IP state for QR code syncing
  const [currentLocalIp, setCurrentLocalIp] = useState<string>(getActiveLocalIp);

  useEffect(() => {
    const syncIp = async () => {
      try {
        const { detectAndSyncLocalIp } = await import("../lib/networkUtils");
        const net = await detectAndSyncLocalIp();
        if (net && net.primaryIP) {
          setCurrentLocalIp(net.primaryIP);
        }
      } catch (e) {}
    };
    syncIp();

    const handleIpUpdate = () => {
      setCurrentLocalIp(getActiveLocalIp());
    };
    window.addEventListener("storage", handleIpUpdate);
    window.addEventListener("kf_ip_updated", handleIpUpdate as EventListener);
    return () => {
      window.removeEventListener("storage", handleIpUpdate);
      window.removeEventListener("kf_ip_updated", handleIpUpdate as EventListener);
    };
  }, []);

  // States inside WorkerPortals
  const [workerSubTab, setWorkerSubTab] = useState<"portals" | "workers" | "instructions">("portals");

  // اسم العامل المختار في كل بوابة - يسترجع تلقائياً آخر موظف تم اختياره في هذا الجهاز
  const [eggWorkerName, setEggWorkerName] = useState(() => {
    try { return localStorage.getItem("kf_last_worker_egg") || ""; } catch { return ""; }
  });
  const [poultryWorkerName, setPoultryWorkerName] = useState(() => {
    try { return localStorage.getItem("kf_last_worker_poultry") || ""; } catch { return ""; }
  });
  const [feedWorkerName, setFeedWorkerName] = useState(() => {
    try { return localStorage.getItem("kf_last_worker_feed") || ""; } catch { return ""; }
  });

  // حفظ اسم العامل المختار تلقائياً لتسهيل الاستخدام
  useEffect(() => {
    if (eggWorkerName) {
      try { localStorage.setItem("kf_last_worker_egg", eggWorkerName); } catch {}
    }
  }, [eggWorkerName]);

  useEffect(() => {
    if (poultryWorkerName) {
      try { localStorage.setItem("kf_last_worker_poultry", poultryWorkerName); } catch {}
    }
  }, [poultryWorkerName]);

  useEffect(() => {
    if (feedWorkerName) {
      try { localStorage.setItem("kf_last_worker_feed", feedWorkerName); } catch {}
    }
  }, [feedWorkerName]);

  // --- إدارة رصيد القطيع الأساسي (مرة واحدة فقط) ---
  const [showBaselineModal, setShowBaselineModal] = useState(false);
  const [baselineBirdsInput, setBaselineBirdsInput] = useState<number>(25000);
  const [baselineAgeInput, setBaselineAgeInput] = useState<number>(140);
  const [baselineStartDateInput, setBaselineStartDateInput] = useState<string>(getLocalDateString());
  const [baselineSuccessMsg, setBaselineSuccessMsg] = useState<string | null>(null);

  const openBaselineEditor = (farmId: "1" | "2") => {
    const b = getFlockBaseline(farmId);
    setBaselineBirdsInput(b.initialBirds || 25000);
    setBaselineAgeInput(b.initialAgeDays || 140);
    setBaselineStartDateInput(b.startDate || currentDate || getLocalDateString());
    setShowBaselineModal(true);
    setBaselineSuccessMsg(null);
  };

  const handleSaveFlockBaseline = (farmId: "1" | "2") => {
    const newBaseline: FlockBaseline = {
      farmId,
      initialBirds: Math.max(0, Number(baselineBirdsInput) || 0),
      initialAgeDays: Math.max(0, Number(baselineAgeInput) || 0),
      initialAgeWeeks: parseFloat(((Math.max(0, Number(baselineAgeInput) || 0)) / 7).toFixed(1)),
      startDate: baselineStartDateInput || currentDate || getLocalDateString(),
      isConfigured: true,
      updatedAt: Date.now(),
    };
    saveFlockBaseline(newBaseline);

    const metrics = calculateFlockMetricsForDate(currentDate || getLocalDateString(), farmId);
    if (farmId === "1") {
      const updated = {
        ...safeJoint1,
        birdsStart: metrics.birdsStart,
        ageDays: metrics.ageDays,
        ageWeeks: metrics.ageWeeks,
        birdsEnd: Math.max(0, metrics.birdsStart - (safeJoint1.deaths || 0)),
      };
      setJoint1(updated);
      try { localStorage.setItem(`kf_joint_1_${updated.date}`, JSON.stringify(updated)); } catch {}
    } else {
      const updated = {
        ...safeJoint2,
        birdsStart: metrics.birdsStart,
        ageDays: metrics.ageDays,
        ageWeeks: metrics.ageWeeks,
        birdsEnd: Math.max(0, metrics.birdsStart - (safeJoint2.deaths || 0)),
      };
      setJoint2(updated);
      try { localStorage.setItem(`kf_joint_2_${updated.date}`, JSON.stringify(updated)); } catch {}
    }

    setBaselineSuccessMsg("✅ تم تثبيت رصيد القطيع الأساسي بنجاح! سيتم حساب الأعداد والأعمار تلقائياً.");
    setTimeout(() => {
      setShowBaselineModal(false);
      setBaselineSuccessMsg(null);
    }, 1800);
  };

  // قراءة رقم القاعة مباشرة من رابط الدخول (?hall=1 أو ?hall=2)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlHall = params.get("hall");
      if (urlHall === "2" || urlHall === "hall2") {
        setSelectedJointHall("2");
        setSelectedHall("hall2");
      } else if (urlHall === "1" || urlHall === "hall1") {
        setSelectedJointHall("1");
        setSelectedHall("hall1");
      }
    } catch (e) {}
  }, []);

  // حالة تحديث واسترجاع سجلات حركة الطيور في البوابة
  const [isRefreshingJoint, setIsRefreshingJoint] = useState(false);

  const handleRefreshCurrentJointHall = useCallback(async (hallToRefresh?: "1" | "2", dateToRefresh?: string) => {
    const hall = hallToRefresh || selectedJointHall;
    const targetDate = dateToRefresh || currentDate || getLocalDateString();
    setIsRefreshingJoint(true);

    try {
      // 1. Direct localStorage check with all key variations
      const candidateKeys = [
        `kf_joint_${hall}_${targetDate}`,
        `kf_joint_${targetDate}_${hall}`,
        `kf_kv_joint_${hall}_${targetDate}`,
        `kf_kv_joint_${targetDate}_${hall}`,
        `kf_joint_${hall}`,
        `kf_kv_joint_${hall}`
      ];
      let cached: any = null;
      for (const k of candidateKeys) {
        try {
          const raw = localStorage.getItem(k);
          if (raw) {
            const p = JSON.parse(raw);
            if (p && (p.date === targetDate || !p.date || k.includes(targetDate))) {
              cached = p;
              break;
            }
          }
        } catch (e) {}
      }
      if (cached) {
        const safe = normalizeDailyJointData(cached, targetDate, hall);
        if ((safe.birdsStart || 0) === 0) {
          const auto = createAutoCalculatedJointData(targetDate, hall);
          safe.birdsStart = auto.birdsStart;
          safe.birdsEnd = Math.max(0, auto.birdsStart - (safe.deaths || 0));
          if (!safe.ageDays) { safe.ageDays = auto.ageDays; safe.ageWeeks = auto.ageWeeks; }
        }
        if (hall === "1") {
          setJoint1(prev => (prev && prev.date === targetDate ? mergeDailyJointData(prev, safe) : safe));
        } else {
          setJoint2(prev => (prev && prev.date === targetDate ? mergeDailyJointData(prev, safe) : safe));
        }
      }

      // 2. Fetch authoritative from server / SQLite
      const dbReport = await getJointReportFromDb(targetDate, hall);
      if (dbReport) {
        const safe = normalizeDailyJointData(dbReport, targetDate, hall);
        if ((safe.birdsStart || 0) === 0) {
          const auto = createAutoCalculatedJointData(targetDate, hall);
          safe.birdsStart = auto.birdsStart;
          safe.birdsEnd = Math.max(0, auto.birdsStart - (safe.deaths || 0));
          if (!safe.ageDays) { safe.ageDays = auto.ageDays; safe.ageWeeks = auto.ageWeeks; }
        }
        if (hall === "1") {
          setJoint1(prev => {
            const merged = mergeDailyJointData(prev, safe);
            try {
              localStorage.setItem(`kf_joint_1_${targetDate}`, JSON.stringify(merged));
              localStorage.setItem(`kf_joint_${targetDate}_1`, JSON.stringify(merged));
              localStorage.setItem("kf_joint_1", JSON.stringify(merged));
            } catch (e) {}
            return merged;
          });
        } else {
          setJoint2(prev => {
            const merged = mergeDailyJointData(prev, safe);
            try {
              localStorage.setItem(`kf_joint_2_${targetDate}`, JSON.stringify(merged));
              localStorage.setItem(`kf_joint_${targetDate}_2`, JSON.stringify(merged));
              localStorage.setItem("kf_joint_2", JSON.stringify(merged));
            } catch (e) {}
            return merged;
          });
        }
      }

      // 3. If no record exists yet for this date (e.g. tomorrow or brand new day), carry forward automatically
      if (!cached && !dbReport) {
        const auto = createAutoCalculatedJointData(targetDate, hall);
        if (hall === "1") {
          setJoint1(auto);
        } else {
          setJoint2(auto);
        }
      }
    } catch (err) {
      console.warn("Failed refreshing current joint hall:", err);
    } finally {
      setTimeout(() => setIsRefreshingJoint(false), 400);
    }
  }, [selectedJointHall, currentDate, setJoint1, setJoint2]);

  // استرجاع وتحديث بيانات القاعة تلقائياً عند الدخول لبوابة حركة الطير أو تغيير القاعة
  useEffect(() => {
    if (activeRole === "poultry_worker") {
      handleRefreshCurrentJointHall(selectedJointHall, currentDate);
    }
  }, [activeRole, selectedJointHall, currentDate, handleRefreshCurrentJointHall]);

  // Emergency Worker SOS Alarm States
  const [isSosModalOpen, setIsSosModalOpen] = useState(false);
  const [sosSenderName, setSosSenderName] = useState("");
  const [sosReason, setSosReason] = useState("🚨 ارتفاع مفاجئ في حرارة القاعة وتوقف التبريد");
  const [sosNote, setSosNote] = useState("");
  const [sosSuccessMsg, setSosSuccessMsg] = useState<string | null>(null);

  const [activeEmergencySos, setActiveEmergencySos] = useState<{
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

  // Keep siren audio loop in sync with activeEmergencySos state
  useEffect(() => {
    if (activeEmergencySos) {
      startEmergencySirenLoop(1.0);
      if (typeof window !== "undefined" && window.navigator && window.navigator.vibrate) {
        window.navigator.vibrate([400, 100, 400, 100, 500]);
      }
    } else {
      stopEmergencySirenLoop();
    }
  }, [activeEmergencySos]);

  // Sync SOS across all channels: Firestore, Server API, BroadcastChannel, CustomEvents, LocalStorage
  useEffect(() => {
    // 1. Listen to Firestore real-time SOS
    const unsubFirestore = listenToSosEmergencyFromDb((sosData) => {
      if (sosData) {
        setActiveEmergencySos(sosData);
      } else {
        // Only clear if local storage doesn't hold an active one
        if (!localStorage.getItem("kf_active_emergency_sos")) {
          setActiveEmergencySos(null);
        }
      }
    });

    // 2. Listen to BroadcastChannel across browser tabs/windows
    let sosBroadcastChannel: BroadcastChannel | null = null;
    try {
      sosBroadcastChannel = new BroadcastChannel("kf_sos_channel");
      sosBroadcastChannel.onmessage = (event) => {
        if (event.data?.type === "SOS_ALERT" && event.data?.sosData) {
          setActiveEmergencySos(event.data.sosData);
        } else if (event.data?.type === "SOS_CLEAR") {
          setActiveEmergencySos(null);
        }
      };
    } catch (e) {}

    // 3. Listen to window CustomEvents
    const handleWorkerEmergency = (e: any) => {
      const sosData = e?.detail || (localStorage.getItem("kf_active_emergency_sos") ? JSON.parse(localStorage.getItem("kf_active_emergency_sos")!) : null);
      if (sosData) {
        setActiveEmergencySos(sosData);
      }
    };
    window.addEventListener("kf_worker_emergency_alert", handleWorkerEmergency);

    // 4. Listen to storage changes
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "kf_active_emergency_sos") {
        if (e.newValue) {
          try {
            setActiveEmergencySos(JSON.parse(e.newValue));
          } catch (err) {}
        } else {
          setActiveEmergencySos(null);
        }
      }
    };
    window.addEventListener("storage", handleStorageChange);

    // 5. Periodic polling to Server API /api/sos/status for LAN multi-device sync
    const pollServerSos = async () => {
      try {
        const res = await fetch("/api/sos/status", { headers: getAuthHeaders() });
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.active && data.sosData) {
            setActiveEmergencySos(data.sosData);
          } else if (data.success && !data.active) {
            if (!localStorage.getItem("kf_active_emergency_sos")) {
              setActiveEmergencySos(null);
            }
          }
        }
      } catch (err) {}
    };

    pollServerSos();
    const intervalId = setInterval(pollServerSos, 3000);

    return () => {
      unsubFirestore();
      if (sosBroadcastChannel) sosBroadcastChannel.close();
      window.removeEventListener("kf_worker_emergency_alert", handleWorkerEmergency);
      window.removeEventListener("storage", handleStorageChange);
      clearInterval(intervalId);
      stopEmergencySirenLoop();
    };
  }, []);

  useEffect(() => {
    if (activeRole === "egg_worker") {
      setSosReason("🚨 عطل مفاجئ في ماكينة الفرز أو السيور");
    } else if (activeRole === "feed_worker") {
      setSosReason("🚨 نفاذ مفاجئ في مواد الخلط الأساسية");
    } else {
      setSosReason("🚨 ارتفاع مفاجئ في حرارة القاعة وتوقف التبريد");
    }
    const rememberedName = eggWorkerName || poultryWorkerName || feedWorkerName || localStorage.getItem("kf_last_worker_name") || "";
    if (rememberedName && !sosSenderName) {
      setSosSenderName(rememberedName);
    }
  }, [activeRole, eggWorkerName, poultryWorkerName, feedWorkerName]);

  const handleTriggerEmergencySos = async () => {
    // 0. Start loud siren immediately on worker's device
    startEmergencySirenLoop(1.0);

    const roleTitle = activeRole === "egg_worker" ? "معمل الفرز والتصنيف" :
                     activeRole === "feed_worker" ? "معمل الأعلاف والصوامع" :
                     activeRole === "poultry_worker" ? "قاعات التربية والدواجن" : "العامل الميداني";

    const finalSenderName = sosSenderName.trim() || eggWorkerName || poultryWorkerName || feedWorkerName || roleTitle;
    const timestamp = new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }) + " - " + new Date().toLocaleDateString("ar-EG");
    
    const sosData = {
      id: `sos_${Date.now()}`,
      reason: sosReason,
      note: sosNote.trim(),
      senderRole: activeRole !== "none" ? activeRole : "عامل ميداني",
      senderName: finalSenderName,
      timestamp,
    };

    setActiveEmergencySos(sosData);

    // 1. Instant local storage & name memory (< 5ms)
    try {
      localStorage.setItem("kf_active_emergency_sos", JSON.stringify(sosData));
      localStorage.setItem("kf_last_worker_name", finalSenderName);
    } catch (e) {}

    // 2. Instant BroadcastChannel across all open browser tabs/windows
    try {
      const channel = new BroadcastChannel("kf_sos_channel");
      channel.postMessage({ type: "SOS_ALERT", sosData });
      channel.close();
    } catch (e) {}

    // 3. Instant Custom Events & Storage Events
    window.dispatchEvent(new CustomEvent("kf_worker_emergency_alert", { detail: sosData }));
    window.dispatchEvent(new Event("storage"));

    // 4. Instant UI Feedback to worker (< 10ms)
    setSosSuccessMsg("🚨 تم إطلاق إنذار الطوارئ الفوري بنجاح! صفارات الإنذار تدق الآن وتم إشعار كادر الإدارة فوراً 🔊");
    setTimeout(() => {
      setSosSuccessMsg(null);
      setIsSosModalOpen(false);
    }, 2000);

    // 5. Parallel Background persistence and notifications (Server API, SQLite, Firestore, Telegram)
    Promise.allSettled([
      fetch('/api/sos/trigger', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(sosData)
      }),
      saveLocalKv("kf_active_emergency_sos", sosData),
      triggerSosEmergencyToDb(sosData),
      sendNotificationToDb({
        title: `🚨 إنذار طوارئ عاجل (SOS) من ${finalSenderName}`,
        message: `السبب: ${sosReason}${sosNote.trim() ? ` - ملاحظات: ${sosNote.trim()}` : ""}`,
        type: "emergency",
        priority: "urgent",
        timestamp: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
        createdAt: Date.now(),
        read: false,
        role: activeRole !== "none" ? activeRole : "عامل ميداني",
        actionTab: "notifications"
      }),
      fetch('/api/telegram/send-alert', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          message: `🚨 *إنذار طوارئ عاجل (SOS)* 🚨\n\n👤 *القائم بالبلاغ:* ${finalSenderName}\n📍 *القسم/الدور:* ${roleTitle}\n⚠️ *السبب:* ${sosReason}\n📝 *ملاحظات:* ${sosNote.trim() || 'لا توجد'}\n⏰ *التاريخ والوقت:* ${timestamp}`
        })
      })
    ]).catch(console.error);
  };

  const handleClearEmergencySos = async () => {
    stopEmergencySirenLoop();
    setActiveEmergencySos(null);
    try {
      localStorage.removeItem("kf_active_emergency_sos");
    } catch (e) {}

    try {
      const channel = new BroadcastChannel("kf_sos_channel");
      channel.postMessage({ type: "SOS_CLEAR" });
      channel.close();
    } catch (e) {}

    window.dispatchEvent(new CustomEvent("kf_worker_emergency_cleared"));
    window.dispatchEvent(new Event("storage"));

    Promise.allSettled([
      fetch('/api/sos/clear', { method: 'POST', headers: getAuthHeaders() }),
      clearSosEmergencyInDb(),
      saveLocalKv("kf_active_emergency_sos", null)
    ]).catch(console.error);
  };
  const [targetRole, setTargetRole] = useState<"egg_worker" | "poultry_worker" | "feed_worker">("egg_worker");
  const [alertText, setAlertText] = useState<string>("");
  const [instructionLoading, setInstructionLoading] = useState(false);
  const [instructionSuccess, setInstructionSuccess] = useState(false);
  const [fullImage, setFullImage] = useState<string | null>(null);

  // قائمة العاملين (خانة العاملين)
  const [workersList, setWorkersList] = useState<{ id: string; name: string; role: string }[]>(() => {
    const saved = localStorage.getItem("kf_workers_list");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        // fallback
      }
    }
    return [
      { id: "1", name: "علي حسين", role: "فني القاعة الأولى (1)" },
      { id: "2", name: "محمد جعفر", role: "فني القاعة الثانية (2)" },
      { id: "3", name: "أحمد حسن", role: "فني معمل الأعلاف" },
      { id: "4", name: "مصطفى علوان", role: "فني فرز وتعبئة البيض" },
      { id: "5", name: "سجاد كريم", role: "عامل مساعد" },
      { id: "6", name: "عباس هادي", role: "عامل مساعد" }
    ];
  });

  // مزامنة قائمة العاملين مع قاعدة بيانات السيرفر لجميع الأجهزة وهواتف العمال
  useEffect(() => {
    getLocalKv("kf_workers_list").then((data) => {
      if (Array.isArray(data) && data.length > 0) {
        setWorkersList(data);
        try { localStorage.setItem("kf_workers_list", JSON.stringify(data)); } catch (e) {}
      }
    }).catch(() => {});
  }, []);

  // حفظ القائمة تلقائياً عند تغييرها محلياً وسحابياً
  useEffect(() => {
    try {
      localStorage.setItem("kf_workers_list", JSON.stringify(workersList));
    } catch (e) {}
    saveLocalKv("kf_workers_list", workersList).catch(() => {});
  }, [workersList]);

  // نموذج إضافة عامل جديد
  const [newWorkerName, setNewWorkerName] = useState("");
  const [newWorkerRole, setNewWorkerRole] = useState("فني قاعة");

  const getDeviceType = (): string => {
    const ua = navigator.userAgent;
    if (/android/i.test(ua)) {
      const modelMatch = ua.match(/Android[^;]+;\s*([^;)]+)/);
      return `أندرويد (${modelMatch ? modelMatch[1].trim() : "هاتف ذكي"})`;
    }
    if (/iPhone|iPad|iPod/i.test(ua)) {
      return /iPad/i.test(ua) ? "آيباد (iPad)" : "آيفون (iPhone)";
    }
    if (/Windows/i.test(ua)) {
      return "كمبيوتر ويندوز";
    }
    if (/Macintosh/i.test(ua)) {
      return "جهاز ماك (Mac OS)";
    }
    return "هاتف ذكي / متصفح";
  };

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

  // Load current saved instruction when target role changes
  useEffect(() => {
    if (activeRole === "none" && workerSubTab === "instructions") {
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
    }
  }, [targetRole, workerSubTab, activeRole]);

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

  // Listen to daily instructions from manager for active role
  useEffect(() => {
    if (activeRole && activeRole !== "none") {
      const unsub = listenToWorkerInstruction(activeRole, (msg) => {
        setInstruction(msg);
      });
      return () => unsub();
    } else {
      setInstruction("");
    }
  }, [activeRole]);

  // Synchronize initialRole state when changed by parent
  useEffect(() => {
    setActiveRole(initialRole);
  }, [initialRole]);

  // Vibrate and sound alert on new manager directive
  useEffect(() => {
    if (instruction && instruction.trim() !== "") {
      // Trigger Web Vibration
      if (typeof window !== "undefined" && window.navigator && window.navigator.vibrate) {
        window.navigator.vibrate([300, 100, 300]);
      }
      playSyncNotificationSound();
    }
  }, [instruction]);

  const showStatus = (msg: string) => {
    setSaveStatus(msg);
    setTimeout(() => setSaveStatus(null), 5000);
  };

  const showError = (msg: string) => {
    setSaveError(msg);
    setTimeout(() => setSaveError(null), 7000);
  };

  const copyToClipboard = (role: string) => {
    const link = `${window.location.origin}${window.location.pathname}?role=${role}`;
    navigator.clipboard.writeText(link).then(() => {
      setCopiedLink(role);
      setTimeout(() => setCopiedLink(null), 3000);
    });
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  const getWorkerCategory = (role: string): "egg_worker" | "poultry_worker" | "feed_worker" => {
    const r = (role || "").toLowerCase();
    if (r.includes("فرز") || r.includes("بيض")) return "egg_worker";
    if (r.includes("علف") || r.includes("أعلاف") || r.includes("مخزن") || r.includes("صوامع")) return "feed_worker";
    return "poultry_worker";
  };

  const handleEggSubmit = async () => {
    const senderName = eggWorkerName.trim();
    if (!senderName) {
      setSaveError("⚠️ يرجى اختيار اسم العامل المسؤول عن صالة الفرز من قائمة الكادر المعتمد قبل الإرسال. لا يمكن إرسال التقرير بدون تحديد العامل المسؤول.");
      return;
    }
    const isApprovedWorker = workersList.some(w => w.name.trim() === senderName);
    if (!isApprovedWorker) {
      setSaveError(`⚠️ الاسم المحدد (${senderName}) غير مسجل في قائمة الكادر المعتمد! يرجى اختيار اسمك من قائمة العمال الرسمية.`);
      return;
    }

    setIsSubmitting(true);
    setSaveError(null);
    setSaveStatus(null);

    const timestamp = new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) + " - " + new Date().toLocaleDateString("ar-EG");
    const activeDateVal = currentDate || eggSorting?.date || getLocalDateString();

    // Concurrency & Duplicate Check
    const concurrencyCheck = ConcurrencyService.prepareSubmission(
      { ...safeEggSorting },
      { ...safeEggSorting },
      {
        workerName: senderName,
        formType: "egg_sorting",
        flockId: 1,
        date: activeDateVal
      }
    );

    if (!concurrencyCheck.canProceed) {
      setIsSubmitting(false);
      setSaveError(concurrencyCheck.errorMessage || "تعذر إرسال التقرير لتضارب البيانات.");
      return;
    }

    const updatedEggSorting = {
      ...concurrencyCheck.versionedData,
      date: activeDateVal,
      workerId: auth.currentUser?.uid || "worker",
      workerName: senderName,
      deviceInfo: getDeviceType(),
      submittedAt: timestamp,
      version: (safeEggSorting.version || 1) + 1,
      updatedAt: Date.now()
    };

    try {
      // 1. Immediate LocalStorage Backup & local state update
      try {
        localStorage.setItem(`kf_egg_sorting_${updatedEggSorting.date}`, JSON.stringify(updatedEggSorting));
        localStorage.setItem("kf_egg_sorting", JSON.stringify(updatedEggSorting));
        localStorage.setItem(`kf_kv_egg_sorting_${updatedEggSorting.date}`, JSON.stringify(updatedEggSorting));
        localStorage.setItem("kf_kv_egg_sorting", JSON.stringify(updatedEggSorting));
        localStorage.setItem("kf_current_date", updatedEggSorting.date);
        localStorage.setItem("kf_last_worker_egg", senderName);
      } catch (err) {
        console.warn("LocalStorage save notice in handleEggSubmit:", err);
      }
      setEggSorting(updatedEggSorting);

      const mediaUrl = updatedEggSorting.imageUrl || "";

      // Compute rich detailed production statistics for the notification and logs
      const h1Rows = Array.isArray(updatedEggSorting?.hall1) ? updatedEggSorting.hall1 : [];
      const h2Rows = Array.isArray(updatedEggSorting?.hall2) ? updatedEggSorting.hall2 : [];
      const allRows = [...h1Rows, ...h2Rows];
      const totalEggs = allRows.reduce((sum, r) => sum + getRowTotal(r), 0);
      const totalFirstGrade = allRows.reduce((s, r) => s + (Number(r?.red) || 0), 0);
      const totalPale = allRows.reduce((s, r) => s + (Number(r?.pale) || 0), 0);
      const totalRough = allRows.reduce((s, r) => s + (Number(r?.rough) || 0), 0);
      const totalDirty = allRows.reduce((s, r) => s + (Number(r?.dirty) || 0), 0);
      const totalSecondGrade = totalPale + totalRough + totalDirty;
      const totalBroken = allRows.reduce((s, r) => s + (Number(r?.broken) || 0), 0);
      const totalDoubleYolk = allRows.reduce((s, r) => s + (Number((r as any)?.doubleYolk) || 0), 0);
      const totalPlates = Math.floor(totalEggs / 30);
      const totalBoxes = Math.floor(totalPlates / 12);
      const remPlates = totalPlates % 12;

      const richEggMessage = `الإنتاج: ${totalBoxes} كرتون و ${remPlates} طبق (${totalEggs.toLocaleString("ar-EG")} بيضة) • نخب أول: ${totalFirstGrade.toLocaleString("ar-EG")} • نخب ثانٍ: ${totalSecondGrade.toLocaleString("ar-EG")} • كسر وتالف: ${totalBroken} ${totalDoubleYolk > 0 ? `• صفارين: ${totalDoubleYolk}` : ''} ${updatedEggSorting.notes ? `• ملاحظات: ${updatedEggSorting.notes}` : ''}`;

      // Aggregate egg counts for Hall 1 and Hall 2 to permanently update the Daily Joint Report
      const h1Red = h1Rows.reduce((s, r) => s + (Number(r?.red) || 0), 0);
      const h1Pale = h1Rows.reduce((s, r) => s + (Number(r?.pale) || 0), 0);
      const h1Rough = h1Rows.reduce((s, r) => s + (Number(r?.rough) || 0), 0);
      const h1Dirty = h1Rows.reduce((s, r) => s + (Number(r?.dirty) || 0), 0);
      const h1Broken = h1Rows.reduce((s, r) => s + (Number(r?.broken) || 0), 0);
      const h1Damaged = h1Rows.reduce((s, r) => s + (Number(r?.damaged) || 0), 0);
      const h1Total = h1Red + h1Pale + h1Rough + h1Dirty + h1Broken + h1Damaged;

      const h2Red = h2Rows.reduce((s, r) => s + (Number(r?.red) || 0), 0);
      const h2Pale = h2Rows.reduce((s, r) => s + (Number(r?.pale) || 0), 0);
      const h2Rough = h2Rows.reduce((s, r) => s + (Number(r?.rough) || 0), 0);
      const h2Dirty = h2Rows.reduce((s, r) => s + (Number(r?.dirty) || 0), 0);
      const h2Broken = h2Rows.reduce((s, r) => s + (Number(r?.broken) || 0), 0);
      const h2Damaged = h2Rows.reduce((s, r) => s + (Number(r?.damaged) || 0), 0);
      const h2Total = h2Red + h2Pale + h2Rough + h2Dirty + h2Broken + h2Damaged;

      const updatedJ1: DailyJointData = {
        ...safeJoint1,
        date: updatedEggSorting.date,
        farmId: "1",
        eggRed: h1Red,
        eggPale: h1Pale,
        eggRough: h1Rough,
        eggDirty: h1Dirty,
        eggBroken: h1Broken,
        eggDamaged: h1Damaged,
        eggTotal: h1Total,
        version: (safeJoint1.version || 1) + 1,
        updatedAt: Date.now()
      };

      const updatedJ2: DailyJointData = {
        ...safeJoint2,
        date: updatedEggSorting.date,
        farmId: "2",
        eggRed: h2Red,
        eggPale: h2Pale,
        eggRough: h2Rough,
        eggDirty: h2Dirty,
        eggBroken: h2Broken,
        eggDamaged: h2Damaged,
        eggTotal: h2Total,
        version: (safeJoint2.version || 1) + 1,
        updatedAt: Date.now()
      };

      try {
        setJoint1(updatedJ1);
        setJoint2(updatedJ2);
        localStorage.setItem(`kf_joint_1_${updatedEggSorting.date}`, JSON.stringify(updatedJ1));
        localStorage.setItem("kf_joint_1", JSON.stringify(updatedJ1));
        localStorage.setItem(`kf_joint_2_${updatedEggSorting.date}`, JSON.stringify(updatedJ2));
        localStorage.setItem("kf_joint_2", JSON.stringify(updatedJ2));
        saveJointReportToDb(updatedJ1).catch(() => {});
        saveJointReportToDb(updatedJ2).catch(() => {});
      } catch (jErr) {
        console.warn("Joint report update from egg submit notice:", jErr);
      }

      // 1. Explicitly notify server IMMEDIATELY with timeout guard for multi-device sync
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);
        const notifyRes = await fetch("/api/worker/notify-submission", {
          method: "POST",
          headers: getAuthHeaders(),
          signal: controller.signal,
          body: JSON.stringify({
            senderName,
            role: "egg_worker",
            category: "egg",
            title: `تقرير فرز وتصنيف البيض اليومي (${updatedEggSorting.date})`,
            message: richEggMessage,
            mediaUrl,
            timestamp: Date.now(),
            date: updatedEggSorting.date,
            formattedTime: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
            data: updatedEggSorting
          })
        });
        clearTimeout(timeoutId);
        if (!notifyRes.ok) {
          const errData = await notifyRes.json().catch(() => ({}));
          console.warn("Worker notify-submission response notice:", errData);
        }
      } catch (e) {
        console.warn("Worker notify-submission async notice:", e);
      }

      // 2. Save to SQLite and Notification Center (safe non-blocking)
      try {
        await Promise.race([
          saveEggSortingToDb(updatedEggSorting),
          new Promise((_, reject) => setTimeout(() => reject(new Error("Local DB save timeout")), 3000))
        ]);
      } catch (dbErr) {
        console.warn("saveEggSortingToDb async warning:", dbErr);
      }

      sendNotificationToDb({
        title: `🥚 تقرير فرز وتصنيف البيض اليومي (${updatedEggSorting.date})`,
        message: `${richEggMessage} — القائم بالرفع: (${senderName})`,
        type: "worker_entry",
        category: "egg",
        priority: "normal",
        timestamp: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
        createdAt: Date.now(),
        read: false,
        role: "مسؤول فرز وتصنيف البيض",
        actionTab: "egg"
      }).catch((e) => console.warn("Immediate sendNotificationToDb notice:", e));

      // 3. Trigger immediate local window & broadcast events
      try {
        window.dispatchEvent(new Event("kf_data_updated"));
        window.dispatchEvent(new Event("storage"));
        window.dispatchEvent(new Event("egg-data-updated"));
        window.dispatchEvent(new CustomEvent("kf_gallery_reset"));
        window.dispatchEvent(new CustomEvent("kf_worker_alert", {
          detail: { senderName, role: activeRole, type: "report", category: "egg", mediaUrl, data: updatedEggSorting, date: updatedEggSorting.date }
        }));

        const channel = new BroadcastChannel("kf_reports_channel");
        channel.postMessage({
          type: "WORKER_SUBMISSION",
          category: "egg",
          senderName,
          role: activeRole,
          mediaUrl,
          timestamp,
          date: updatedEggSorting.date,
          data: updatedEggSorting
        });
        channel.close();
      } catch (e) {}

      // Show immediate success status to worker!
      showStatus(`✓ تم حفظ وإرسال تقرير فرز البيض اليومي إلى الإدارة بنجاح! القائم بالرفع: (${senderName})`);
      setIsSubmitting(false);

      // 4. Run Cloud Persistence (Firestore & Supabase), SQLite, and photo upload in background
      (async () => {
        let finalMediaUrl = mediaUrl;
        let uploadSuccess = false;

        if (updatedEggSorting.imageUrl && updatedEggSorting.imageUrl.startsWith("data:")) {
          try {
            const uploadRes = await FileUploadService.uploadMediaWithRetry(
              updatedEggSorting.imageUrl,
              `photo_eggs_${updatedEggSorting.date}.jpg`
            );
            if (uploadRes.success && uploadRes.mediaUrl) {
              finalMediaUrl = uploadRes.mediaUrl;
              updatedEggSorting.imageUrl = finalMediaUrl;
              uploadSuccess = true;
            }
          } catch (uploadErr) {
            console.warn("Photo upload warning in background:", uploadErr);
          }
        }

        try {
          await saveEggSortingToDb(updatedEggSorting);
        } catch (e) {}

        try {
          const result = await electronBridge.saveSubmission(
            {
              worker_name: senderName,
              flock_id: 1,
              form_type: "eggs",
              value: JSON.stringify(updatedEggSorting),
            },
            finalMediaUrl,
            `egg_sorting_${updatedEggSorting.date}`
          );

          if (result && result.success) {
            uploadSuccess = true;
          }
        } catch (err) {
          console.warn("Local SQLite egg submission background notice:", err);
        }

        if (!uploadSuccess) {
          OfflineQueueStorage.enqueue(
            "report_submit",
            {
              data: updatedEggSorting,
              submission: { worker_name: senderName, flock_id: 1, form_type: "eggs", value: JSON.stringify(updatedEggSorting) }
            },
            eggSorting.imageUrl?.startsWith("data:") ? eggSorting.imageUrl : undefined,
            "high"
          );
        }

        try {
          const firestorePromise = saveEggSortingToDb(updatedEggSorting);
          const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Firestore timeout")), 5000));
          await Promise.race([firestorePromise, timeoutPromise]);
        } catch (err) {
          console.warn("Background Firebase egg sorting sync notice:", err);
        }

        if (isSupabaseConfigured()) {
          try {
            await saveEggSortingToSupabase(updatedEggSorting);
            const h1 = Array.isArray(updatedEggSorting?.hall1) ? updatedEggSorting.hall1 : [];
            const h2 = Array.isArray(updatedEggSorting?.hall2) ? updatedEggSorting.hall2 : [];
            const totalEggsSorted = h1.reduce((sum, r) => sum + getRowTotal(r), 0) +
                                   h2.reduce((sum, r) => sum + getRowTotal(r), 0);
            const totalFirstGrade = (h1 || []).reduce((s, r) => s + (Number(r?.red) || 0), 0) +
                                   (h2 || []).reduce((s, r) => s + (Number(r?.red) || 0), 0);
                        const totalSecondGrade = (h1 || []).reduce((s, r) => s + ((Number(r?.pale) || 0) + (Number(r?.rough) || 0) + (Number(r?.dirty) || 0)), 0) +
                                     (h2 || []).reduce((s, r) => s + ((Number(r?.pale) || 0) + (Number(r?.rough) || 0) + (Number(r?.dirty) || 0)), 0);

            await saveFarmRecordsToSupabase({
              egg_count: totalEggsSorted,
              first_grade: totalFirstGrade,
              second_grade: totalSecondGrade,
              feed_kg: 0,
              notes: `تقرير فرز البيض اليومي الموحد - المرسل: ${senderName} (${getDeviceType()})`
            }).catch(console.error);
          } catch (err: any) {
            console.warn("Background Supabase egg sorting sync notice:", err);
          }
        }

        try {
          await sendNotificationToDb({
            title: `🥚 إدخال تقرير فرز البيض من ${senderName}`,
            message: `تم اعتماد تقرير فرز البيض اليومي (${updatedEggSorting.date}) بنجاح للمشروع.`,
            type: "worker_entry",
            category: "egg",
            priority: "normal",
            timestamp: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
            createdAt: Date.now(),
            read: false,
            role: "مسؤول فرز البيض",
            actionTab: "egg"
          });
        } catch (e) {}

        try {
          window.dispatchEvent(new CustomEvent("kf_worker_alert", {
            detail: { senderName, role: activeRole, type: "report" }
          }));
        } catch (e) {}
      })();

    } catch (globalErr: any) {
      console.error("Critical error in handleEggSubmit:", globalErr);
      showError(`⚠️ تعذر إرسال التقرير: ${globalErr.message || "خطأ غير متوقع"}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJointSubmit = async () => {
    const senderName = poultryWorkerName.trim();
    if (!senderName) {
      setSaveError(`⚠️ يرجى اختيار اسمك من قائمة الكادر المعتمد للقاعة (${selectedJointHall}) قبل الإرسال. لا يمكن إرسال التقرير بدون تحديد العامل المسؤول.`);
      return;
    }
    const isApprovedWorker = workersList.some(w => w.name.trim() === senderName);
    if (!isApprovedWorker) {
      setSaveError(`⚠️ الاسم المحدد (${senderName}) غير مسجل في قائمة الكادر المعتمد! يرجى اختيار اسمك من قائمة العمال الرسمية.`);
      return;
    }

    setIsSubmitting(true);
    setSaveError(null);
    setSaveStatus(null);

    const activeData = selectedJointHall === "1" ? joint1 : joint2;
    const timestamp = new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) + " - " + new Date().toLocaleDateString("ar-EG");
    const activeDateVal = currentDate || activeData.date || getLocalDateString();
    
    // Concurrency & Duplicate Check
    const concurrencyCheck = ConcurrencyService.prepareSubmission(
      activeData,
      activeData,
      {
        workerName: senderName,
        formType: "bird_movement",
        flockId: selectedJointHall,
        date: activeDateVal
      }
    );

    if (!concurrencyCheck.canProceed) {
      setIsSubmitting(false);
      setSaveError(concurrencyCheck.errorMessage || "تعذر إرسال التقرير لتضارب البيانات.");
      return;
    }

    const rawJoint: DailyJointData = {
      ...concurrencyCheck.versionedData,
      farmId: selectedJointHall,
      date: activeDateVal,
      workerId: auth.currentUser?.uid || "worker",
      workerName: senderName,
      deviceInfo: getDeviceType(),
      submittedAt: timestamp,
      updatedAt: Date.now()
    };
    const updatedJoint = mergeDailyJointData(activeData, rawJoint);

    if ((updatedJoint.birdsStart || 0) > 0) {
      try {
        syncFlockBaselineWithBirdsStart(selectedJointHall, updatedJoint.date, updatedJoint.birdsStart, updatedJoint.ageDays);
      } catch (e) {}
    }

    try {
      // 1. Immediate LocalStorage Backup & React state update
      try {
        localStorage.setItem(`kf_joint_${selectedJointHall}_${updatedJoint.date}`, JSON.stringify(updatedJoint));
        localStorage.setItem(`kf_joint_${selectedJointHall}`, JSON.stringify(updatedJoint));
        localStorage.setItem(`kf_kv_joint_${selectedJointHall}_${updatedJoint.date}`, JSON.stringify(updatedJoint));
        localStorage.setItem(`kf_kv_joint_${selectedJointHall}`, JSON.stringify(updatedJoint));
        localStorage.setItem("kf_current_date", updatedJoint.date);
        localStorage.setItem(`kf_last_worker_joint_${selectedJointHall}`, senderName);
      } catch (err) {
        console.warn("LocalStorage save notice in handleJointSubmit:", err);
      }
      if (selectedJointHall === "1") {
        setJoint1(updatedJoint);
      } else {
        setJoint2(updatedJoint);
      }

      const mediaUrl = updatedJoint.imageUrl || "";

      // Evaluate biosecurity thresholds immediately
      let evalResult = { hasViolation: false, violations: [] as any[] };
      try {
        evalResult = evaluateThresholdViolations({
          tempMax: updatedJoint.tempMax,
          humidity: updatedJoint.humidity,
          deaths: updatedJoint.deaths,
          birdsStart: updatedJoint.birdsStart,
        });
      } catch (e) {}

      // Compute rich detailed production statistics for the notification and logs
      const richJointMessage = `القاعة ${selectedJointHall}: النفوق والهلاكات (${updatedJoint.deaths || 0} طير) • جمع البيض (${updatedJoint.eggTotal || 0} بيضة) • الحرارة (${updatedJoint.tempMax || 0}°C / ${updatedJoint.tempMin || 0}°C) • استهلاك العلف (${updatedJoint.feedConsumed || 0} كغم) • استهلاك الماء (${updatedJoint.waterConsumed || 0} طن)${evalResult.hasViolation ? ` — 🚨 تنبيه أمن حيوي: ${evalResult.violations.map(v => v.message).join(" • ")}` : ""}${updatedJoint.notes ? ` • ملاحظات: ${updatedJoint.notes}` : ""}`;

      // 1. Explicitly notify server IMMEDIATELY with timeout guard for multi-device sync
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);
        const notifyRes = await fetch("/api/worker/notify-submission", {
          method: "POST",
          headers: getAuthHeaders(),
          signal: controller.signal,
          body: JSON.stringify({
            senderName,
            role: activeRole,
            category: selectedJointHall === "1" ? "joint1" : "joint2",
            title: evalResult.hasViolation
              ? `إنذار بيولوجي حرج - القاعة ${selectedJointHall}`
              : `سجل القاعة ${selectedJointHall} الموحد`,
            message: richJointMessage,
            mediaUrl,
            timestamp: Date.now(),
            date: updatedJoint.date,
            farmId: selectedJointHall,
            hasViolation: evalResult.hasViolation,
            priority: evalResult.hasViolation ? "urgent" : "normal",
            violations: evalResult.violations,
            formattedTime: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
            data: updatedJoint
          })
        });
        clearTimeout(timeoutId);
        if (!notifyRes.ok) {
          const errData = await notifyRes.json().catch(() => ({}));
          console.warn("Worker notify-submission response notice:", errData);
        }
      } catch (e) {
        console.warn("Worker notify-submission async notice:", e);
      }

      // 2. Save to SQLite and Notification Center (safe non-blocking)
      try {
        await Promise.race([
          saveJointReportToDb(updatedJoint),
          new Promise((_, reject) => setTimeout(() => reject(new Error("Local DB save timeout")), 3000))
        ]);
      } catch (dbErr) {
        console.warn("saveJointReportToDb async warning:", dbErr);
      }

      sendNotificationToDb({
        title: evalResult.hasViolation
          ? `🚨 إنذار بيولوجي حرج - القاعة ${selectedJointHall} (${updatedJoint.date})`
          : `🐔 تقرير رعاية القاعة ${selectedJointHall} (${updatedJoint.date})`,
        message: `${richJointMessage} — القائم بالرفع: (${senderName})`,
        type: evalResult.hasViolation ? "biosecurity" : "worker_entry",
        category: "joint",
        priority: evalResult.hasViolation ? "urgent" : "normal",
        timestamp: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
        createdAt: Date.now(),
        read: false,
        role: `فني رعاية القاعة ${selectedJointHall}`,
        hall: `قاعة ${selectedJointHall}`,
        actionTab: "joint"
      }).catch((e) => console.warn("Immediate sendNotificationToDb notice:", e));

      // 3. Trigger immediate local window & broadcast events
      try {
        window.dispatchEvent(new Event("kf_data_updated"));
        window.dispatchEvent(new Event("joint-data-updated"));
        window.dispatchEvent(new Event("storage"));
        window.dispatchEvent(new CustomEvent("kf_gallery_reset"));
        window.dispatchEvent(new CustomEvent("kf_worker_alert", {
          detail: { senderName, role: activeRole, type: "report", category: selectedJointHall === "1" ? "joint1" : "joint2", mediaUrl, data: updatedJoint, date: updatedJoint.date }
        }));

        const channel = new BroadcastChannel("kf_reports_channel");
        channel.postMessage({
          type: "WORKER_SUBMISSION",
          category: selectedJointHall === "1" ? "joint1" : "joint2",
          senderName,
          role: activeRole,
          mediaUrl,
          timestamp,
          hasViolation: evalResult.hasViolation,
          date: updatedJoint.date,
          data: updatedJoint
        });
        channel.close();
      } catch (e) {}

      // Notice to worker without playing sirens on worker device
      if (evalResult.hasViolation) {
        showStatus(`⚠️ تم حفظ وإرسال تقرير القاعة ${selectedJointHall} بنجاح وإشعار الإدارة فوراً بحالة الأمن الحيوي (${evalResult.violations.map(v => v.message).join(" • ")}) — القائم بالرفع: (${senderName})`);
      } else {
        showStatus(`✓ تم حفظ وإرسال تقرير رعاية القاعة ${selectedJointHall} إلى الإدارة بنجاح! القائم بالرفع: (${senderName})`);
      }

      setIsSubmitting(false);

      // 4. Background Sync for SQLite, Firestore, Supabase, and Photo Upload
      (async () => {
        let finalMediaUrl = mediaUrl;
        let uploadSuccess = false;

        // Upload photo in background if present
        if (updatedJoint.imageUrl && updatedJoint.imageUrl.startsWith("data:")) {
          try {
            const uploadRes = await FileUploadService.uploadMediaWithRetry(
              updatedJoint.imageUrl,
              `photo_joint_${selectedJointHall}_${updatedJoint.date}.jpg`
            );
            if (uploadRes.success && uploadRes.mediaUrl) {
              finalMediaUrl = uploadRes.mediaUrl;
              updatedJoint.imageUrl = finalMediaUrl;
              uploadSuccess = true;
            }
          } catch (uploadErr) {
            console.warn("Photo upload background notice:", uploadErr);
          }
        }

        try {
          await saveJointReportToDb(updatedJoint);
        } catch (e) {}

        try {
          const result = await electronBridge.saveSubmission(
            {
              worker_name: senderName,
              flock_id: Number(selectedJointHall),
              form_type: "bird_movement",
              value: JSON.stringify(updatedJoint),
            },
            finalMediaUrl,
            `joint_hall_${selectedJointHall}_${updatedJoint.date}`
          );

          if (result && result.success) {
            uploadSuccess = true;
          }
        } catch (err) {
          console.warn("Background SQLite submission notice:", err);
        }

        if (!uploadSuccess) {
          OfflineQueueStorage.enqueue(
            "report_submit",
            {
              data: updatedJoint,
              submission: { worker_name: senderName, flock_id: Number(selectedJointHall), form_type: "bird_movement", value: JSON.stringify(updatedJoint) }
            },
            activeData.imageUrl?.startsWith("data:") ? activeData.imageUrl : undefined,
            "high"
          );
        }

        try {
          const firestorePromise = saveJointReportToDb(updatedJoint);
          const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Firestore timeout")), 5000));
          await Promise.race([firestorePromise, timeoutPromise]);
        } catch (err) {
          console.warn("Background Firebase joint save notice:", err);
        }

        if (isSupabaseConfigured()) {
          try {
            await saveJointReportToSupabase(updatedJoint);
            await saveFarmRecordsToSupabase({
              egg_count: updatedJoint.eggTotal,
              first_grade: updatedJoint.eggRed,
              second_grade: updatedJoint.eggPale + updatedJoint.eggDirty + updatedJoint.eggRough,
              feed_kg: updatedJoint.feedConsumed,
              notes: updatedJoint.notes || `تقرير رعاية القاعة ${selectedJointHall} - المرسل: ${senderName} (${getDeviceType()})`
            }).catch(console.error);
          } catch (err: any) {
            console.warn("Background Supabase joint save notice:", err);
          }
        }

        if (evalResult.hasViolation) {
          try {
            await sendNotificationToDb({
              title: `⚠️ تحذير أمان حرج في القاعة ${selectedJointHall}`,
              message: `تم رصد تجاوز للعتبات بواسطة ${senderName}: ${evalResult.violations.map(v => v.message).join(" • ")}`,
              type: "biosecurity",
              category: "alarm",
              priority: "urgent",
              timestamp: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
              createdAt: Date.now(),
              read: false,
              role: "عامل دواجن",
              hall: `القاعة ${selectedJointHall}`,
              actionTab: "biosecurity_alarms"
            });
          } catch (e) {}
        } else {
          try {
            await sendNotificationToDb({
              title: `🐤 إدخال تقرير رعاية القاعة ${selectedJointHall} من ${senderName}`,
              message: `تم اعتماد تقرير الرعاية اليومي للقاعة ${selectedJointHall} (النفوق: ${updatedJoint.deaths} ، الحرارة: ${updatedJoint.tempMax}°C).`,
              type: "worker_entry",
              category: "joint",
              priority: "normal",
              timestamp: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
              createdAt: Date.now(),
              read: false,
              role: "عامل دواجن",
              hall: `القاعة ${selectedJointHall}`,
              actionTab: "joint"
            });
          } catch (e) {}
        }

        try {
          window.dispatchEvent(new CustomEvent("kf_worker_alert", {
            detail: {
              senderName,
              role: activeRole,
              type: evalResult.hasViolation ? "emergency" : "report",
              category: selectedJointHall === "1" ? "joint1" : "joint2",
              hall: selectedJointHall,
              mediaUrl: finalMediaUrl,
              hasViolation: evalResult.hasViolation
            }
          }));
        } catch (e) {}
      })();

    } catch (globalErr: any) {
      console.error("Critical error in handleJointSubmit:", globalErr);
      showError(`⚠️ تعذر إرسال التقرير: ${globalErr.message || "خطأ غير متوقع"}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFeedSubmit = async () => {
    const senderName = feedWorkerName.trim();
    if (!senderName) {
      setSaveError("⚠️ يرجى اختيار اسم العامل المسؤول عن معمل ومخزن العلف من قائمة الكادر المعتمد قبل الإرسال.");
      return;
    }
    const isApprovedWorker = workersList.some(w => w.name.trim() === senderName);
    if (!isApprovedWorker) {
      setSaveError(`⚠️ الاسم المحدد (${senderName}) غير مسجل في قائمة الكادر المعتمد! يرجى اختيار اسمك من قائمة العمال الرسمية.`);
      return;
    }

    setIsSubmitting(true);
    setSaveError(null);
    setSaveStatus(null);

    const timestamp = new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) + " - " + new Date().toLocaleDateString("ar-EG");
    const activeDateVal = currentDate || getLocalDateString();
    const monthKey = activeDateVal.substring(0, 7);
    
    // Concurrency & Duplicate Check
    const concurrencyCheck = ConcurrencyService.prepareSubmission(
      feedInv,
      feedInv,
      {
        workerName: senderName,
        formType: "feed_inventory",
        flockId: 1,
        date: monthKey
      }
    );

    if (!concurrencyCheck.canProceed) {
      setIsSubmitting(false);
      setSaveError(concurrencyCheck.errorMessage || "تعذر إرسال التقرير لتضارب البيانات.");
      return;
    }

    const updatedFeed = {
      ...concurrencyCheck.versionedData,
      monthKey,
      workerId: auth.currentUser?.uid || "worker",
      workerName: senderName,
      deviceInfo: getDeviceType(),
      submittedAt: timestamp
    };

    try {
      // 1. Immediate LocalStorage Backup & React state update
      try {
        localStorage.setItem(`kf_feed_inv_${monthKey}`, JSON.stringify(updatedFeed));
        localStorage.setItem(`kf_feed_inv_${feedInv.monthName || "current"}`, JSON.stringify(updatedFeed));
        localStorage.setItem("kf_feed_inv_current", JSON.stringify(updatedFeed));
      } catch (err) {
        console.warn("LocalStorage save notice in handleFeedSubmit:", err);
      }
      setFeedInv(updatedFeed);

      const mediaUrl = updatedFeed.imageUrl || "";

      // Compute rich detailed production statistics for the notification and logs
      const totalUsageCorn = (updatedFeed.usages || []).reduce((sum, u) => sum + (Number(u.corn) || 0), 0);
      const totalUsageSoya = (updatedFeed.usages || []).reduce((sum, u) => sum + (Number(u.soya) || 0), 0);
      const totalUsageLimestone = (updatedFeed.usages || []).reduce((sum, u) => sum + (Number(u.limestone) || 0), 0);
      const richFeedMessage = `حركة الأعلاف لشهر ${updatedFeed.monthName || monthKey}: استهلاك الذرة (${totalUsageCorn.toLocaleString("ar-EG")} كغم) • استهلاك الصويا (${totalUsageSoya.toLocaleString("ar-EG")} كغم) • استهلاك الكلس (${totalUsageLimestone.toLocaleString("ar-EG")} كغم)${updatedFeed.notes ? ` • ملاحظات: ${updatedFeed.notes}` : ""}`;

      // Save to SQLite and Notification Center immediately
      saveFeedInventoryToDb(updatedFeed, monthKey).catch((e) => console.warn("Immediate saveFeedInventoryToDb notice:", e));
      sendNotificationToDb({
        title: `🌾 تقرير مخزون واستهلاك معمل الأعلاف (${activeDateVal})`,
        message: `${richFeedMessage} — القائم بالرفع: (${senderName})`,
        type: "worker_entry",
        category: "feed",
        priority: "normal",
        timestamp: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
        createdAt: Date.now(),
        read: false,
        role: "مسؤول معمل الأعلاف",
        actionTab: "feed"
      }).catch((e) => console.warn("Immediate sendNotificationToDb notice:", e));

      // 2. Explicitly notify server IMMEDIATELY with timeout guard for multi-device sync
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);
        await fetch("/api/worker/notify-submission", {
          method: "POST",
          headers: getAuthHeaders(),
          signal: controller.signal,
          body: JSON.stringify({
            senderName,
            role: activeRole,
            category: "feed",
            title: `تقرير مخزون واستهلاك معمل الأعلاف (${activeDateVal})`,
            message: richFeedMessage,
            mediaUrl,
            timestamp: Date.now(),
            date: activeDateVal,
            monthKey,
            formattedTime: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
            data: updatedFeed
          })
        }).then(() => clearTimeout(timeoutId)).catch((e) => {
          clearTimeout(timeoutId);
          console.warn("Worker notify-submission async notice:", e);
        });
      } catch (e) {}

      // 3. Trigger immediate local window & broadcast events
      try {
        window.dispatchEvent(new Event("kf_data_updated"));
        window.dispatchEvent(new Event("storage"));
        window.dispatchEvent(new CustomEvent("kf_gallery_reset"));
        window.dispatchEvent(new CustomEvent("kf_worker_alert", {
          detail: { senderName, role: activeRole, type: "report", category: "feed", mediaUrl }
        }));

        const channel = new BroadcastChannel("kf_reports_channel");
        channel.postMessage({
          type: "WORKER_SUBMISSION",
          category: "feed",
          senderName,
          role: activeRole,
          mediaUrl,
          timestamp,
          data: updatedFeed
        });
        channel.close();
      } catch (e) {}

      showStatus(`✓ تم حفظ وإرسال تقرير معمل ومخزون العلف الموحد للإدارة بنجاح! القائم بالرفع: (${senderName})`);
      setIsSubmitting(false);

      // 4. Background Sync for SQLite, Firestore, Supabase, and Photo Upload
      (async () => {
        let finalMediaUrl = mediaUrl;
        let uploadSuccess = false;

        if (updatedFeed.imageUrl && updatedFeed.imageUrl.startsWith("data:")) {
          try {
            const uploadRes = await FileUploadService.uploadMediaWithRetry(
              updatedFeed.imageUrl,
              `photo_feed_${Date.now()}.jpg`
            );
            if (uploadRes.success && uploadRes.mediaUrl) {
              finalMediaUrl = uploadRes.mediaUrl;
              updatedFeed.imageUrl = finalMediaUrl;
              uploadSuccess = true;
            }
          } catch (uploadErr) {
            console.warn("Photo upload warning in feed submit:", uploadErr);
          }
        }

        try {
          await saveFeedInventoryToDb(updatedFeed, monthKey);
          await saveLocalKv(`feed_inventory_${monthKey}`, updatedFeed);
          await saveLocalKv("feed_inventory", updatedFeed);
        } catch (e) {}

        try {
          const result = await electronBridge.saveSubmission(
            {
              worker_name: senderName,
              flock_id: 1,
              form_type: "feed",
              value: JSON.stringify(updatedFeed),
            },
            finalMediaUrl,
            `feed_inventory`
          );

          if (result && result.success) {
            uploadSuccess = true;
          }
        } catch (err) {
          console.warn("Local SQLite feed submission background notice:", err);
        }

        if (!uploadSuccess) {
          OfflineQueueStorage.enqueue(
            "report_submit",
            {
              data: updatedFeed,
              submission: { worker_name: senderName, flock_id: 1, form_type: "feed", value: JSON.stringify(updatedFeed) }
            },
            feedInv.imageUrl?.startsWith("data:") ? feedInv.imageUrl : undefined,
            "normal"
          );
        }

        try {
          const firestorePromise = saveFeedInventoryToDb(updatedFeed);
          const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Firestore timeout")), 5000));
          await Promise.race([firestorePromise, timeoutPromise]);
        } catch (err) {
          console.warn("Background Firebase feed save notice:", err);
        }

        if (isSupabaseConfigured()) {
          try {
            await saveFeedInventoryToSupabase(updatedFeed);
            const totalFeedKgs = totalCornUsed + totalSoyaUsed;
            await saveFarmRecordsToSupabase({
              egg_count: 0,
              first_grade: 0,
              second_grade: 0,
              feed_kg: totalFeedKgs,
              notes: `سجل استهلاك معمل العلف والذرة/الصويا الموحد لشهر: ${updatedFeed.monthName || "تراكمي"} - المرسل: ${senderName} (${getDeviceType()})`
            }).catch(console.error);
          } catch (err: any) {
            console.warn("Background Supabase feed save notice:", err);
          }
        }

        try {
          await sendNotificationToDb({
            title: `🌾 إدخال تقرير مخزون العلف من ${senderName}`,
            message: `تم تحديث حركة مخزون الأعلاف والذرة والصويا لشهر (${updatedFeed.monthName || "الحالي"}) بنجاح.`,
            type: "worker_entry",
            category: "feed",
            priority: "normal",
            timestamp: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
            createdAt: Date.now(),
            read: false,
            role: "مسؤول مجرش العلف",
            actionTab: "feed"
          });
        } catch (e) {}

        try {
          window.dispatchEvent(new CustomEvent("kf_worker_alert", {
            detail: { senderName, role: activeRole, type: "report" }
          }));
        } catch (e) {}
      })();

    } catch (globalErr: any) {
      console.error("Critical error in handleFeedSubmit:", globalErr);
      showError(`⚠️ تعذر إرسال التقرير: ${globalErr.message || "خطأ غير متوقع"}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- Egg Sorting Worker Helpers ---
  const handleEggCountChange = (
    hall: "hall1" | "hall2",
    floorName: string,
    field: keyof Omit<EggFloorData, "floor">,
    delta: number
  ) => {
    const currentList = Array.isArray(safeEggSorting[hall]) ? safeEggSorting[hall] : [];
    const list = currentList.map((item) => ({ ...item }));
    const index = list.findIndex((item) => item?.floor === floorName);

    if (index !== -1) {
      const currentVal = Number(list[index][field]) || 0;
      const newVal = Math.max(0, currentVal + delta);
      list[index] = {
        ...list[index],
        [field]: newVal,
      };

      const nextEgg = {
        ...safeEggSorting,
        [hall]: list,
      };
      setEggSorting(nextEgg);
      try {
        localStorage.setItem(`kf_egg_sorting_${nextEgg.date}`, JSON.stringify(nextEgg));
        localStorage.setItem("kf_egg_sorting", JSON.stringify(nextEgg));
      } catch (e) {}
    }
  };

  const handleEggInputDirect = (
    hall: "hall1" | "hall2",
    floorName: string,
    field: keyof Omit<EggFloorData, "floor">,
    valStr: string
  ) => {
    const val = parseInt(valStr) || 0;
    const currentList = Array.isArray(safeEggSorting[hall]) ? safeEggSorting[hall] : [];
    const list = currentList.map((item) => ({ ...item }));
    const index = list.findIndex((item) => item?.floor === floorName);

    if (index !== -1) {
      list[index] = {
        ...list[index],
        [field]: val >= 0 ? val : 0,
      };

      const nextEgg = {
        ...safeEggSorting,
        [hall]: list,
      };
      setEggSorting(nextEgg);
      try {
        localStorage.setItem(`kf_egg_sorting_${nextEgg.date}`, JSON.stringify(nextEgg));
        localStorage.setItem("kf_egg_sorting", JSON.stringify(nextEgg));
      } catch (e) {}
    }
  };

  const getRowTotal = (row: EggFloorData) => {
    if (!row) return 0;
    return (
      (Number(row.red) || 0) +
      (Number(row.pale) || 0) +
      (Number(row.rough) || 0) +
      (Number(row.broken) || 0) +
      (Number(row.dirty) || 0) +
      (Number(row.damaged) || 0)
    );
  };

  const formatEggs = (totalEggs: number, categoryOrTrayOnly?: boolean | string) => {
    return formatEggsToCartons(totalEggs, categoryOrTrayOnly);
  };

  // --- Poultry Worker Helpers ---
  const handleJointChange = (farmId: "1" | "2", field: keyof DailyJointData, value: any) => {
    const currentData = farmId === "1" ? safeJoint1 : safeJoint2;
    const updated = { ...currentData };

    if (field === "ageDays") {
      const days = parseInt(value) || 0;
      updated.ageDays = days;
      updated.ageWeeks = parseFloat((days / 7).toFixed(1));
    } else if (field === "birdsStart") {
      const numVal = parseInt(value) || 0;
      updated.birdsStart = numVal;
      updated.birdsEnd = Math.max(0, numVal - (updated.deaths || 0));
      if (numVal > 0) {
        try {
          syncFlockBaselineWithBirdsStart(farmId, updated.date, numVal, updated.ageDays);
        } catch (e) {}
      }
    } else if (field === "deaths") {
      const numVal = Math.max(0, parseInt(value) || 0);
      updated.deaths = numVal;
      const currentStart = updated.birdsStart > 0 ? updated.birdsStart : (currentData.birdsStart || 0);
      updated.birdsStart = currentStart;
      updated.birdsEnd = Math.max(0, currentStart - numVal);
    } else if (
      field === "eggRed" ||
      field === "eggDirty" ||
      field === "eggRough" ||
      field === "eggPale" ||
      field === "eggBroken" ||
      field === "eggDamaged"
    ) {
      const numVal = parseInt(value) || 0;
      (updated as any)[field] = numVal;
      updated.eggTotal =
        updated.eggRed +
        updated.eggDirty +
        updated.eggRough +
        updated.eggPale +
        updated.eggBroken +
        updated.eggDamaged;
    } else if (
      field === "feedConsumed" ||
      field === "waterConsumed" ||
      field === "tempMax" ||
      field === "tempMin" ||
      field === "humidity"
    ) {
      updated[field] = parseFloat(value) || 0;
    } else {
      (updated as any)[field] = value;
    }

    const effDate = updated.date || currentDate || getLocalDateString();
    updated.date = effDate;
    if (farmId === "1") {
      setJoint1(updated);
      try {
        localStorage.setItem(`kf_joint_1_${effDate}`, JSON.stringify(updated));
        localStorage.setItem(`kf_joint_${effDate}_1`, JSON.stringify(updated));
        localStorage.setItem("kf_joint_1", JSON.stringify(updated));
        localStorage.setItem(`kf_kv_joint_1_${effDate}`, JSON.stringify(updated));
        localStorage.setItem(`kf_kv_joint_${effDate}_1`, JSON.stringify(updated));
        localStorage.setItem("kf_kv_joint_1", JSON.stringify(updated));
      } catch (e) {}
    } else {
      setJoint2(updated);
      try {
        localStorage.setItem(`kf_joint_2_${effDate}`, JSON.stringify(updated));
        localStorage.setItem(`kf_joint_${effDate}_2`, JSON.stringify(updated));
        localStorage.setItem("kf_joint_2", JSON.stringify(updated));
        localStorage.setItem(`kf_kv_joint_2_${effDate}`, JSON.stringify(updated));
        localStorage.setItem(`kf_kv_joint_${effDate}_2`, JSON.stringify(updated));
        localStorage.setItem("kf_kv_joint_2", JSON.stringify(updated));
      } catch (e) {}
    }
  };

  // --- Feed Worker Helpers ---
  const handleFeedCellChange = (dayNum: number, field: any, val: number) => {
    const list = [...safeFeedInv.usages];
    const index = list.findIndex((u) => u.day === dayNum);

    if (index !== -1) {
      list[index] = {
        ...list[index],
        [field]: val >= 0 ? val : 0,
      };

      setFeedInv({
        ...safeFeedInv,
        usages: list,
      });
    }
  };

  const handleSiloChange = (field: "siloCornInitial" | "siloSoyaInitial" | "siloLimestoneInitial", valStr: string) => {
    const val = parseFloat(valStr) || 0;
    setFeedInv({
      ...safeFeedInv,
      [field]: val >= 0 ? val : 0,
    });
  };

  // Totals for Feed Mill with safe array fallback
  const feedUsages = Array.isArray(safeFeedInv?.usages) ? safeFeedInv.usages : [];
  const totalCornUsed = feedUsages.reduce((sum, u) => sum + (Number(u?.corn) || 0), 0);
  const totalSoyaUsed = feedUsages.reduce((sum, u) => sum + (Number(u?.soya) || 0), 0);
  const totalLimestoneUsed = feedUsages.reduce((sum, u) => sum + (Number(u?.limestone) || 0), 0);
  const remainingCorn = (Number(safeFeedInv?.siloCornInitial) || 0) - totalCornUsed;
  const remainingSoya = (Number(safeFeedInv?.siloSoyaInitial) || 0) - totalSoyaUsed;
  const initialLimestone = safeFeedInv?.siloLimestoneInitial !== undefined ? Number(safeFeedInv.siloLimestoneInitial) : 15000;
  const remainingLimestone = initialLimestone - totalLimestoneUsed;

  return (
    <div className="space-y-6 text-right" id="worker_portals_container">
      
      {/* Role Selection Dashboard */}
      {activeRole === "none" ? (
        <div className="space-y-6">
          {/* Sub-Navigation Tabs inside WorkerPortals */}
          <div className="flex items-center justify-between border-b border-slate-200 overflow-x-auto gap-2 scrollbar-none pb-1">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setWorkerSubTab("portals")}
                className={`px-5 py-3 text-xs font-black rounded-xl transition-all flex items-center gap-2 shrink-0 border ${
                  workerSubTab === "portals"
                    ? "bg-slate-950 border-slate-950 text-white shadow-md shadow-slate-950/10"
                    : "bg-white hover:bg-slate-50 text-slate-500 border-slate-200/60"
                }`}
              >
                <Layers className="h-4.5 w-4.5 text-emerald-500" />
                <span>بوابات الإدخال والروابط المباشرة</span>
              </button>

              <button
                onClick={() => setWorkerSubTab("workers")}
                className={`px-5 py-3 text-xs font-black rounded-xl transition-all flex items-center gap-2 shrink-0 border relative ${
                  workerSubTab === "workers"
                    ? "bg-slate-950 border-slate-950 text-white shadow-md shadow-slate-950/10"
                    : "bg-white hover:bg-slate-50 text-slate-500 border-slate-200/60"
                }`}
              >
                <Users className="h-4.5 w-4.5 text-indigo-500" />
                <span>خانة إدارة العاملين 👥</span>
              </button>
            </div>

            {!standalone && (
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent("kf_navigate_tab", { detail: "dashboard" }))}
                className="px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all flex items-center gap-1.5 cursor-pointer border border-slate-200/80 shrink-0"
              >
                <span>← العودة للوحة الإدارة</span>
              </button>
            )}
          </div>

          {/* Sub-Tab Content 1: PORTALS */}
          {workerSubTab === "portals" && (
            <div className="bg-slate-950/5 border border-slate-200/80 rounded-2xl p-6 md:p-8 space-y-6 animate-fade-in">
              <div className="text-center max-w-xl mx-auto space-y-2">
                <h3 className="text-xl font-bold text-slate-800">بوابات إدخال العمال المخصصة</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  اختر دورك الوظيفي للوصول إلى لوحة الإدخال المبسطة والمحمية. البيانات التي تقوم بتسجيلها هنا ستتدفق تلقائياً وبشكل فوري إلى النظام الإداري الموحد لإعداد التقارير والتحاليل والمزامنة.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                
                {/* Role 1: Egg sorting */}
                <div className="bg-white border border-slate-200/90 hover:border-emerald-400 p-5 rounded-2xl transition-all shadow-sm hover:shadow-xl hover:shadow-emerald-950/10 relative overflow-hidden flex flex-col justify-between space-y-4 group">
                  <div className="absolute top-0 right-0 left-0 h-1.5 bg-emerald-500" />
                  
                  <div className="flex items-start justify-between gap-3 text-right">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <div className="bg-emerald-50 p-2 rounded-xl text-emerald-600 group-hover:scale-105 transition-transform">
                          <Layers className="h-5 w-5" />
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block mt-1">حظائر الدواجن</span>
                      <h4 className="font-bold text-slate-900 text-base">عامل قاعة فرز البيض</h4>
                      <p className="text-xs text-slate-500 leading-relaxed">تحديث إنتاج الطوابق (1 إلى 6)، وتصنيف البيض الأحمر والشاحب والتالف.</p>
                    </div>

                    {/* Local QR Code Image */}
                    <div className="bg-slate-50 p-2 rounded-xl border-2 border-emerald-200/80 shadow-sm shrink-0 flex flex-col items-center gap-1 group/qr" title="امسح الرمز بكاميرا الجوال لفتح شاشة تسجيل الدخول المحمية للبوابة">
                      <div className="bg-white p-1 rounded-lg border border-slate-200">
                        <QRCodeSVG
                          value={getPortalUrl("egg_worker", currentLocalIp)}
                          size={76}
                          bgColor="#FFFFFF"
                          fgColor="#064E3B"
                          level="M"
                        />
                      </div>
                      <span className="text-[9px] font-black text-emerald-700 flex items-center gap-0.5 bg-emerald-100/70 px-1.5 py-0.5 rounded-md">
                        <QrCode className="h-2.5 w-2.5" />
                        <span>رمز QR محمي 🔒</span>
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setActiveRole("egg_worker");
                      setSelectedHall("hall1");
                    }}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-emerald-950/10 active:scale-95"
                  >
                    <span>الدخول المباشر للبوابة</span>
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </div>

                {/* Role 2: Poultry Worker */}
                <div className="bg-white border border-slate-200/90 hover:border-amber-400 p-5 rounded-2xl transition-all shadow-sm hover:shadow-xl hover:shadow-amber-950/10 relative overflow-hidden flex flex-col justify-between space-y-4 group">
                  <div className="absolute top-0 right-0 left-0 h-1.5 bg-amber-500" />
                  
                  <div className="flex items-start justify-between gap-3 text-right">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <div className="bg-amber-50 p-2 rounded-xl text-amber-600 group-hover:scale-105 transition-transform">
                          <Calendar className="h-5 w-5" />
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider block mt-1">الرعاية والبيئة</span>
                      <h4 className="font-bold text-slate-900 text-base">عامل حركة الدجاج والبيئة</h4>
                      <p className="text-xs text-slate-500 leading-relaxed">تسجيل وفيات القطيع اليومي، الحرارة والرطوبة، واستهلاك العلف والمياه.</p>
                    </div>

                    {/* Local QR Code Image */}
                    <div className="bg-slate-50 p-2 rounded-xl border-2 border-amber-200/80 shadow-sm shrink-0 flex flex-col items-center gap-1 group/qr" title="امسح الرمز بكاميرا الجوال لفتح شاشة تسجيل الدخول المحمية للبوابة">
                      <div className="bg-white p-1 rounded-lg border border-slate-200">
                        <QRCodeSVG
                          value={getPortalUrl("poultry_worker", currentLocalIp)}
                          size={76}
                          bgColor="#FFFFFF"
                          fgColor="#78350F"
                          level="M"
                        />
                      </div>
                      <span className="text-[9px] font-black text-amber-800 flex items-center gap-0.5 bg-amber-100/70 px-1.5 py-0.5 rounded-md">
                        <QrCode className="h-2.5 w-2.5" />
                        <span>رمز QR محمي 🔒</span>
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setActiveRole("poultry_worker");
                      setSelectedJointHall("1");
                    }}
                    className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-amber-950/10 active:scale-95"
                  >
                    <span>الدخول المباشر للبوابة</span>
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </div>

                {/* Role 3: Feed Worker */}
                <div className="bg-white border border-slate-200/90 hover:border-sky-400 p-5 rounded-2xl transition-all shadow-sm hover:shadow-xl hover:shadow-sky-950/10 relative overflow-hidden flex flex-col justify-between space-y-4 group">
                  <div className="absolute top-0 right-0 left-0 h-1.5 bg-sky-500" />
                  
                  <div className="flex items-start justify-between gap-3 text-right">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <div className="bg-sky-50 p-2 rounded-xl text-sky-600 group-hover:scale-105 transition-transform">
                          <PackageCheck className="h-5 w-5" />
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-sky-600 uppercase tracking-wider block mt-1">المخازن والصوامع</span>
                      <h4 className="font-bold text-slate-900 text-base">عامل معمل العلف والذرة/الصويا</h4>
                      <p className="text-xs text-slate-500 leading-relaxed">رصد رصيد المواد الخام ومخزون الصوامع، وحساب الاستهلاك لـ 13 مكوناً.</p>
                    </div>

                    {/* Local QR Code Image */}
                    <div className="bg-slate-50 p-2 rounded-xl border-2 border-sky-200/80 shadow-sm shrink-0 flex flex-col items-center gap-1 group/qr" title="امسح الرمز بكاميرا الجوال لفتح شاشة تسجيل الدخول المحمية للبوابة">
                      <div className="bg-white p-1 rounded-lg border border-slate-200">
                        <QRCodeSVG
                          value={getPortalUrl("feed_worker", currentLocalIp)}
                          size={76}
                          bgColor="#FFFFFF"
                          fgColor="#0C4A6E"
                          level="M"
                        />
                      </div>
                      <span className="text-[9px] font-black text-sky-800 flex items-center gap-0.5 bg-sky-100/70 px-1.5 py-0.5 rounded-md">
                        <QrCode className="h-2.5 w-2.5" />
                        <span>رمز QR محمي 🔒</span>
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setActiveRole("feed_worker");
                      setSelectedFeedDay(new Date().getDate());
                    }}
                    className="w-full bg-sky-600 hover:bg-sky-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-sky-950/10 active:scale-95"
                  >
                    <span>الدخول المباشر للبوابة</span>
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </div>

              </div>

            </div>
          )}



          {/* Sub-Tab Content 4: WORKERS MANAGEMENT */}
          {workerSubTab === "workers" && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-6 animate-fade-in text-right">
              <div className="border-b border-slate-100 pb-4">
                <h3 className="text-lg font-bold text-slate-900 flex items-center justify-end gap-2">
                  <span>إدارة قائمة أسماء العاملين والفنيين</span>
                  <Users className="h-5.5 w-5.5 text-indigo-500" />
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  أضف أو احذف أسماء العمال لتسهيل اختيارهم في بوابات الإدخال ومنع الأخطاء في كتابة الأسماء يدوياً.
                </p>
              </div>

              {/* Add New Worker Form */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60 max-w-xl ml-auto">
                <h4 className="font-bold text-xs text-slate-700 mb-3 flex items-center justify-end gap-1.5">
                  <span>إضافة عامل أو فني جديد</span>
                  <Plus className="h-4 w-4 text-emerald-500" />
                </h4>
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={() => {
                      if (!newWorkerName.trim()) {
                        alert("يرجى كتابة اسم العامل أولاً!");
                        return;
                      }
                      const newId = Date.now().toString();
                      setWorkersList(prev => [...prev, { id: newId, name: newWorkerName.trim(), role: newWorkerRole }]);
                      setNewWorkerName("");
                    }}
                    className="bg-slate-950 text-white font-bold text-xs px-5 py-2.5 rounded-xl hover:bg-slate-800 transition-all flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <span>إضافة العامل</span>
                  </button>
                  <div className="flex-1 space-y-2">
                    <label className="block text-[11px] font-bold text-slate-500">موقع العمل / الدور الوظيفي</label>
                    <select
                      value={newWorkerRole}
                      onChange={(e) => setNewWorkerRole(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                      <option value="فني قاعة تربية وبينات">فني قاعة تربية وبينات</option>
                      <option value="فني فرز وتعبئة بيض">فني فرز وتعبئة بيض</option>
                      <option value="أمين مخزن ومعمل الأعلاف">أمين مخزن ومعمل الأعلاف</option>
                      <option value="عامل مساعد">عامل مساعد</option>
                      <option value="متابع بيئي">متابع بيئي</option>
                    </select>
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="block text-[11px] font-bold text-slate-500">اسم العامل الميداني ثنائي/ثلاثي</label>
                    <input
                      type="text"
                      placeholder="مثال: عباس جاسم"
                      value={newWorkerName}
                      onChange={(e) => setNewWorkerName(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>
              </div>

              {/* Workers Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {workersList.map((worker) => (
                  <div key={worker.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-white shadow-sm hover:border-slate-200 transition-all">
                    <button
                      onClick={() => {
                        if (confirm(`هل أنت متأكد من حذف العامل ${worker.name} من القائمة؟`)) {
                          setWorkersList(prev => prev.filter(w => w.id !== worker.id));
                        }
                      }}
                      className="text-slate-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-slate-50 transition-colors shrink-0"
                      title="حذف العامل"
                    >
                      <Trash2 className="h-4.5 w-4.5" />
                    </button>
                    <div className="flex items-center gap-3 text-right">
                      <div>
                        <h4 className="font-bold text-xs text-slate-800">{worker.name}</h4>
                        <span className="text-[10px] text-slate-400 font-medium block mt-0.5">{worker.role}</span>
                      </div>
                      <div className="h-9 w-9 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0 select-none">
                        {worker.name.split(" ").slice(0, 2).map(n => n[0]).join("")}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Virtualized Worker Submissions History (1,000+ Records with react-window) */}
              <div className="pt-4 border-t border-slate-100">
                <WorkerHistory eggSorting={eggSorting} joint1={joint1} joint2={joint2} feedInv={feedInv} />
              </div>
            </div>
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
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-3.5 sm:p-6 space-y-4 sm:space-y-6">
          
          {/* Active Portal Header */}
          <div className="flex flex-col sm:flex-row items-center justify-between border-b border-slate-100 pb-4 gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              {!standalone && (
                <button
                  onClick={() => setActiveRole("none")}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3 py-1.5 rounded-xl transition-all"
                >
                  ← العودة لقائمة البوابات
                </button>
              )}
              
              <div className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
              
              <span className="text-xs text-slate-400">
                أنت تدخل البيانات كـ:{" "}
                <strong className="text-slate-700">
                  {activeRole === "egg_worker" && "عامل قاعة فرز البيض"}
                  {activeRole === "poultry_worker" && "عامل رعاية القطيع والبيئة"}
                  {activeRole === "feed_worker" && "عامل معمل ومخزن العلف"}
                </strong>
              </span>

            </div>

          </div>



          {activeRole === "egg_worker" && (
            <div className="space-y-6 sm:space-y-8 animate-fade-in text-right">
              <div className="bg-emerald-50/70 p-4 sm:p-5 rounded-2xl border border-emerald-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h4 className="font-black text-emerald-950 text-base">نموذج فني فرز البيض اليومي الموحد</h4>
                  <p className="text-xs text-emerald-700 mt-1 leading-relaxed">
                    يرجى إدخال كميات البيض المصنفة لكل طابق في القاعتين. يتم احتساب المجاميع الإجمالية وتحديث لوحة الإدارة فوراً.
                  </p>
                </div>

              </div>

              {/* اختيار اسم العامل المسؤول - معطل الإدخال اليدوي العشوائي ويشترط الاختيار من القائمة */}
              <div className="bg-gradient-to-r from-emerald-50/40 to-white p-4 sm:p-5 rounded-2xl border-2 border-emerald-300/80 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-right flex-1 w-full">
                  <span className="text-[10px] text-emerald-800 bg-emerald-100 font-black px-2.5 py-1 rounded-full border border-emerald-300">
                    إلزامي من الإدارة: اختيار الاسم من القائمة الرسمية حصراً *
                  </span>
                  <h4 className="font-bold text-slate-800 text-sm mt-1.5 flex items-center gap-1.5 justify-end">
                    <span>اسم العامل / الفني القائم بتسجيل التقرير</span>
                    <span>👤</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    يمنع النظام إرسال التقرير إلا باختيار اسم العامل المعتمد من القائمة (تم إلغاء الكتابة اليدوية لضمان دقة السجلات).
                  </p>
                </div>
                <div className="w-full sm:w-80 min-w-[280px]">
                  <select
                    value={eggWorkerName}
                    onChange={(e) => setEggWorkerName(e.target.value)}
                    className="w-full bg-white border-2 border-emerald-400 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500/30 cursor-pointer shadow-xs"
                  >
                    <option value="">-- اضغط هنا لاختيار اسمك من كادر العمل --</option>
                    {workersList.map(w => (
                      <option key={w.id} value={w.name}>
                        👤 {w.name} — ({w.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 1. MOBILE PHONE SIZED CARDS VIEW (100% Mobile Optimized) */}
              {portalViewMode === "mobile" ? (
                <div className="space-y-5">
                  {/* Hall Switcher Tabs */}
                  <div className="grid grid-cols-2 gap-2 bg-emerald-950/5 p-1.5 rounded-2xl border border-emerald-200/60">
                    <button
                      type="button"
                      onClick={() => setSelectedHall("hall1")}
                      className={`py-3 px-2 rounded-xl text-xs font-black transition-all flex flex-col items-center justify-center gap-1 ${
                        selectedHall === "hall1"
                          ? "bg-emerald-600 text-white shadow-md shadow-emerald-950/20"
                          : "bg-white text-emerald-950 hover:bg-emerald-50 border border-emerald-100"
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-300"></span>
                        <span>القاعة الأولى (1)</span>
                      </div>
                      <span className={`text-[10px] font-mono ${selectedHall === "hall1" ? "text-emerald-100" : "text-emerald-700"}`}>
                        {formatEggs((safeEggSorting.hall1 || []).reduce((s, r) => s + getRowTotal(r), 0))}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedHall("hall2")}
                      className={`py-3 px-2 rounded-xl text-xs font-black transition-all flex flex-col items-center justify-center gap-1 ${
                        selectedHall === "hall2"
                          ? "bg-emerald-600 text-white shadow-md shadow-emerald-950/20"
                          : "bg-white text-emerald-950 hover:bg-emerald-50 border border-emerald-100"
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-300"></span>
                        <span>القاعة الثانية (2)</span>
                      </div>
                      <span className={`text-[10px] font-mono ${selectedHall === "hall2" ? "text-emerald-100" : "text-emerald-700"}`}>
                        {formatEggs((safeEggSorting.hall2 || []).reduce((s, r) => s + getRowTotal(r), 0))}
                      </span>
                    </button>
                  </div>

                  {/* Floor Quick Navigation Bar */}
                  <div className="bg-slate-50 p-2 rounded-2xl border border-slate-200/80 space-y-1.5">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[11px] font-bold text-slate-700">اختر الطابق للتسجيل المباشر:</span>
                      <span className="text-[10px] text-emerald-700 font-bold">
                        {selectedEggFloorTab === "all" ? "معروض: كل الطوابق" : `معروض: ${selectedEggFloorTab}`}
                      </span>
                    </div>
                    <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                      <button
                        type="button"
                        onClick={() => setSelectedEggFloorTab("all")}
                        className={`px-3 py-2 rounded-xl text-xs font-black shrink-0 transition-all ${
                          selectedEggFloorTab === "all"
                            ? "bg-slate-900 text-white shadow-xs"
                            : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                        }`}
                      >
                        عرض كل الطوابق (6)
                      </button>
                      {(selectedHall === "hall1" ? safeEggSorting.hall1 || [] : safeEggSorting.hall2 || []).map((row) => (
                        <button
                          key={row.floor}
                          type="button"
                          onClick={() => setSelectedEggFloorTab(row.floor)}
                          className={`px-3 py-2 rounded-xl text-xs font-black shrink-0 transition-all flex items-center gap-1.5 ${
                            selectedEggFloorTab === row.floor
                              ? "bg-emerald-600 text-white shadow-md shadow-emerald-950/20"
                              : "bg-white text-slate-700 hover:bg-emerald-50 border border-slate-200"
                          }`}
                        >
                          <span>{row.floor}</span>
                          {getRowTotal(row) > 0 && (
                            <span className={`w-2 h-2 rounded-full ${selectedEggFloorTab === row.floor ? "bg-white" : "bg-emerald-500"}`}></span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Floor Cards List */}
                  <div className="space-y-4">
                    {(selectedHall === "hall1" ? safeEggSorting.hall1 || [] : safeEggSorting.hall2 || []).filter((row) => selectedEggFloorTab === "all" || selectedEggFloorTab === row.floor)
                      .map((row) => {
                        const rowTotal = getRowTotal(row);
                        return (
                          <div
                            key={row.floor}
                            className="bg-white rounded-2xl border-2 border-emerald-200/90 shadow-md p-3.5 sm:p-5 space-y-3.5 transition-all hover:border-emerald-400"
                          >
                            {/* Floor Header Bar */}
                            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                              <div className="flex items-center gap-2.5">
                                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white font-black flex items-center justify-center text-sm shadow-xs">
                                  {row.floor.replace(/[^0-9]/g, "") || "🏢"}
                                </div>
                                <div>
                                  <h5 className="font-black text-slate-900 text-sm">{row.floor}</h5>
                                  <span className="text-[10px] text-slate-400">
                                    {selectedHall === "hall1" ? "القاعة الأولى (1)" : "القاعة الثانية (2)"}
                                  </span>
                                </div>
                              </div>
                              <div className="text-left bg-emerald-50 px-3 py-1 rounded-xl border border-emerald-200/80">
                                <span className="text-[9px] text-emerald-800 font-bold block">إجمالي الطابق</span>
                                <strong className="text-xs font-mono font-black text-emerald-950">
                                  {formatEggs(rowTotal)}
                                </strong>
                                <span className="text-[9px] text-emerald-700/80 block">({rowTotal.toLocaleString()} بيضة)</span>
                              </div>
                            </div>

                            {/* 6 Category Mobile Touch Steppers */}
                            <div className="space-y-2.5">
                              <MobileEggCategoryInput
                                label="🔴 بيض أحمر سليم (صالحة للتسويق)"
                                value={row.red}
                                onChange={(val) => handleEggInputDirect(selectedHall, row.floor, "red", String(val))}
                                colorBorder="border-red-200/80 hover:border-red-400"
                                badgeBg="bg-red-50/40"
                                badgeText="text-red-700"
                              />

                              <MobileEggCategoryInput
                                label="🟡 بيض شاحب اللون"
                                value={row.pale}
                                onChange={(val) => handleEggInputDirect(selectedHall, row.floor, "pale", String(val))}
                                colorBorder="border-amber-200/80 hover:border-amber-400"
                                badgeBg="bg-amber-50/40"
                                badgeText="text-amber-700"
                              />

                              <MobileEggCategoryInput
                                label="🟢 بيض خشن القشرة"
                                value={row.rough}
                                onChange={(val) => handleEggInputDirect(selectedHall, row.floor, "rough", String(val))}
                                colorBorder="border-emerald-200/80 hover:border-emerald-400"
                                badgeBg="bg-emerald-50/40"
                                badgeText="text-emerald-700"
                                isTrayOnly={true}
                              />

                              <MobileEggCategoryInput
                                label="🔵 بيض مكسور / شعر"
                                value={row.broken}
                                onChange={(val) => handleEggInputDirect(selectedHall, row.floor, "broken", String(val))}
                                colorBorder="border-indigo-200/80 hover:border-indigo-400"
                                badgeBg="bg-indigo-50/40"
                                badgeText="text-indigo-700"
                                isTrayOnly={true}
                              />

                              <MobileEggCategoryInput
                                label="🟤 بيض متسخ"
                                value={row.dirty}
                                onChange={(val) => handleEggInputDirect(selectedHall, row.floor, "dirty", String(val))}
                                colorBorder="border-stone-200/80 hover:border-stone-400"
                                badgeBg="bg-stone-50/60"
                                badgeText="text-amber-900"
                                isTrayOnly={true}
                              />

                              <MobileEggCategoryInput
                                label="🔴 بيض تالف ومستبعد"
                                value={row.damaged}
                                onChange={(val) => handleEggInputDirect(selectedHall, row.floor, "damaged", String(val))}
                                colorBorder="border-rose-200/80 hover:border-rose-400"
                                badgeBg="bg-rose-50/40"
                                badgeText="text-red-500"
                                isTrayOnly={true}
                              />
                            </div>
                          </div>
                        );
                      })}
                  </div>

                  {/* Summary Totals Card for Current Hall */}
                  <div className="bg-emerald-950 text-white rounded-2xl p-4 sm:p-5 shadow-xl space-y-3">
                    <div className="flex items-center justify-between border-b border-emerald-800/80 pb-2.5">
                      <h5 className="text-xs font-black text-emerald-300">
                        ملخص إنتاج {selectedHall === "hall1" ? "القاعة الأولى (1)" : "القاعة الثانية (2)"}
                      </h5>
                      <span className="text-[10px] bg-emerald-500 text-slate-950 font-black px-2.5 py-0.5 rounded-full">
                        6 طوابق
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-white/10 p-2.5 rounded-xl">
                        <span className="text-[10px] text-emerald-200 block">إجمالي كراتين وأطباق</span>
                        <strong className="text-sm font-mono font-black text-white mt-0.5 block">
                          {formatEggs(((selectedHall === "hall1" ? safeEggSorting.hall1 : safeEggSorting.hall2) || []).reduce((s, r) => s + getRowTotal(r), 0))}
                        </strong>
                      </div>
                      <div className="bg-white/10 p-2.5 rounded-xl">
                        <span className="text-[10px] text-emerald-200 block">العدد الإجمالي بالبيض</span>
                        <strong className="text-sm font-mono font-black text-emerald-300 mt-0.5 block">
                          {(((selectedHall === "hall1" ? safeEggSorting.hall1 : safeEggSorting.hall2) || []).reduce((s, r) => s + getRowTotal(r), 0)).toLocaleString()} بيضة
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* 2. FULL DESKTOP SPREADSHEET VIEW */
                <div className="space-y-6">
                  {/* Egg Table 1 */}
                  <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden space-y-4 p-5">
                    <div className="flex items-center justify-between">
                      <h5 className="font-bold text-emerald-900 text-sm border-r-4 border-emerald-500 pr-3">
                        فرز إنتاج القاعة الأولى (1) حسب الطوابق
                      </h5>
                      <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-3 py-1 rounded-full">نشط</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[750px] border-collapse text-xs text-right">
                        <thead>
                          <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                            <th className="p-3 border border-slate-100">الطابق</th>
                            <th className="p-3 border border-slate-100 text-red-600">أحمر</th>
                            <th className="p-3 border border-slate-100 text-amber-600">شاحب</th>
                            <th className="p-3 border border-slate-100 text-emerald-600">خشن</th>
                            <th className="p-3 border border-slate-100 text-indigo-600">كسر</th>
                            <th className="p-3 border border-slate-100 text-amber-800">متسخ</th>
                            <th className="p-3 border border-slate-100 text-rose-500">تالف</th>
                            <th className="p-3 border border-slate-100 bg-slate-100/70 text-slate-800 font-black text-center">الكلي</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(safeEggSorting.hall1 || []).map((row) => {
                            const rowTotal = getRowTotal(row);
                            return (
                              <tr key={row.floor} className="hover:bg-slate-50/50 transition-colors">
                                <td className="p-3 border border-slate-100 font-bold text-slate-700 bg-slate-50/30 w-24">
                                  {row.floor}
                                </td>
                                <td className="p-1 border border-slate-100">
                                  <CartonTrayInput
                                    value={row.red}
                                    onChange={(val) => handleEggInputDirect("hall1", row.floor, "red", String(val))}
                                    colorClass="focus-within:ring-emerald-500 focus-within:border-emerald-500"
                                    textColorClass="text-red-700"
                                  />
                                </td>
                                <td className="p-1 border border-slate-100">
                                  <CartonTrayInput
                                    value={row.pale}
                                    onChange={(val) => handleEggInputDirect("hall1", row.floor, "pale", String(val))}
                                    colorClass="focus-within:ring-emerald-500 focus-within:border-emerald-500"
                                    textColorClass="text-amber-700"
                                  />
                                </td>
                                <td className="p-1 border border-slate-100">
                                  <CartonTrayInput
                                    value={row.rough}
                                    onChange={(val) => handleEggInputDirect("hall1", row.floor, "rough", String(val))}
                                    colorClass="focus-within:ring-emerald-500 focus-within:border-emerald-500"
                                    textColorClass="text-emerald-700"
                                    isTrayOnly={true}
                                  />
                                </td>
                                <td className="p-1 border border-slate-100">
                                  <CartonTrayInput
                                    value={row.broken}
                                    onChange={(val) => handleEggInputDirect("hall1", row.floor, "broken", String(val))}
                                    colorClass="focus-within:ring-red-400 focus-within:border-red-400"
                                    textColorClass="text-indigo-700"
                                    isTrayOnly={true}
                                  />
                                </td>
                                <td className="p-1 border border-slate-100">
                                  <CartonTrayInput
                                    value={row.dirty}
                                    onChange={(val) => handleEggInputDirect("hall1", row.floor, "dirty", String(val))}
                                    colorClass="focus-within:ring-amber-400 focus-within:border-amber-400"
                                    textColorClass="text-amber-800"
                                    isTrayOnly={true}
                                  />
                                </td>
                                <td className="p-1 border border-slate-100">
                                  <CartonTrayInput
                                    value={row.damaged}
                                    onChange={(val) => handleEggInputDirect("hall1", row.floor, "damaged", String(val))}
                                    colorClass="focus-within:ring-rose-500 focus-within:border-rose-500"
                                    textColorClass="text-red-500"
                                    isTrayOnly={true}
                                  />
                                </td>
                                <td className="p-3 border border-slate-100 bg-slate-50 text-slate-800 font-bold text-center w-24">
                                  <div className="font-bold">{formatEggs(rowTotal)}</div>
                                  <div className="text-[9px] text-slate-400 font-normal mt-0.5">({rowTotal.toLocaleString()} ب)</div>
                                </td>
                              </tr>
                            );
                          })}
                          {/* Total Row Hall 1 */}
                          <tr className="bg-slate-100 font-bold text-slate-800">
                            <td className="p-3 border border-slate-100 text-right font-black">إجمالي القاعة 1</td>
                            <td className="p-3 border border-slate-100 text-center text-red-700 font-black text-[11px]">
                              <div>{formatEggs((safeEggSorting.hall1 || []).reduce((s, r) => s + (Number(r?.red) || 0), 0), "red")}</div>
                              <div className="text-[9px] text-red-700/60 font-normal mt-0.5">({(safeEggSorting.hall1 || []).reduce((s, r) => s + (Number(r?.red) || 0), 0).toLocaleString()} ب)</div>
                            </td>
                            <td className="p-3 border border-slate-100 text-center text-amber-700 font-black text-[11px]">
                              <div>{formatEggs((safeEggSorting.hall1 || []).reduce((s, r) => s + (Number(r?.pale) || 0), 0), "pale")}</div>
                              <div className="text-[9px] text-amber-700/60 font-normal mt-0.5">({(safeEggSorting.hall1 || []).reduce((s, r) => s + (Number(r?.pale) || 0), 0).toLocaleString()} ب)</div>
                            </td>
                            <td className="p-3 border border-slate-100 text-center text-emerald-700 font-black text-[11px]">
                              <div>{formatEggs((safeEggSorting.hall1 || []).reduce((s, r) => s + (Number(r?.rough) || 0), 0), "rough")}</div>
                              <div className="text-[9px] text-emerald-700/60 font-normal mt-0.5">({(safeEggSorting.hall1 || []).reduce((s, r) => s + (Number(r?.rough) || 0), 0).toLocaleString()} ب)</div>
                            </td>
                            <td className="p-3 border border-slate-100 text-center text-indigo-700 font-black text-[11px]">
                              <div>{formatEggs((safeEggSorting.hall1 || []).reduce((s, r) => s + (Number(r?.broken) || 0), 0), "broken")}</div>
                              <div className="text-[9px] text-indigo-700/60 font-normal mt-0.5">({(safeEggSorting.hall1 || []).reduce((s, r) => s + (Number(r?.broken) || 0), 0).toLocaleString()} ب)</div>
                            </td>
                            <td className="p-3 border border-slate-100 text-center text-amber-900 font-black text-[11px]">
                              <div>{formatEggs((safeEggSorting.hall1 || []).reduce((s, r) => s + (Number(r?.dirty) || 0), 0), "dirty")}</div>
                              <div className="text-[9px] text-amber-900/60 font-normal mt-0.5">({(safeEggSorting.hall1 || []).reduce((s, r) => s + (Number(r?.dirty) || 0), 0).toLocaleString()} ب)</div>
                            </td>
                            <td className="p-3 border border-slate-100 text-center text-red-500 font-black text-[11px]">
                              <div>{formatEggs((safeEggSorting.hall1 || []).reduce((s, r) => s + (Number(r?.damaged) || 0), 0), "damaged")}</div>
                              <div className="text-[9px] text-red-500/60 font-normal mt-0.5">({(safeEggSorting.hall1 || []).reduce((s, r) => s + (Number(r?.damaged) || 0), 0).toLocaleString()} ب)</div>
                            </td>
                            <td className="p-3 border border-slate-100 bg-emerald-100 text-emerald-950 font-black text-center text-[11px]">
                              <div>{formatEggs((safeEggSorting.hall1 || []).reduce((s, r) => s + getRowTotal(r), 0))}</div>
                              <div className="text-[9px] text-emerald-950/60 font-normal mt-0.5">({(safeEggSorting.hall1 || []).reduce((s, r) => s + getRowTotal(r), 0).toLocaleString()} ب)</div>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Egg Table 2 */}
                  <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden space-y-4 p-5">
                    <div className="flex items-center justify-between">
                      <h5 className="font-bold text-emerald-900 text-sm border-r-4 border-emerald-500 pr-3">
                        فرز إنتاج القاعة الثانية (2) حسب الطوابق
                      </h5>
                      <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-3 py-1 rounded-full">نشط</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[750px] border-collapse text-xs text-right">
                        <thead>
                          <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                            <th className="p-3 border border-slate-100">الطابق</th>
                            <th className="p-3 border border-slate-100 text-red-600">أحمر</th>
                            <th className="p-3 border border-slate-100 text-amber-600">شاحب</th>
                            <th className="p-3 border border-slate-100 text-emerald-600">خشن</th>
                            <th className="p-3 border border-slate-100 text-indigo-600">كسر</th>
                            <th className="p-3 border border-slate-100 text-amber-800">متسخ</th>
                            <th className="p-3 border border-slate-100 text-rose-500">تالف</th>
                            <th className="p-3 border border-slate-100 bg-slate-100/70 text-slate-800 font-black text-center">الكلي</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(safeEggSorting.hall2 || []).map((row) => {
                            const rowTotal = getRowTotal(row);
                            return (
                              <tr key={row.floor} className="hover:bg-slate-50/50 transition-colors">
                                <td className="p-3 border border-slate-100 font-bold text-slate-700 bg-slate-50/30 w-24">
                                  {row.floor}
                                </td>
                                <td className="p-1 border border-slate-100">
                                  <CartonTrayInput
                                    value={row.red}
                                    onChange={(val) => handleEggInputDirect("hall2", row.floor, "red", String(val))}
                                    colorClass="focus-within:ring-emerald-500 focus-within:border-emerald-500"
                                    textColorClass="text-red-700"
                                  />
                                </td>
                                <td className="p-1 border border-slate-100">
                                  <CartonTrayInput
                                    value={row.pale}
                                    onChange={(val) => handleEggInputDirect("hall2", row.floor, "pale", String(val))}
                                    colorClass="focus-within:ring-emerald-500 focus-within:border-emerald-500"
                                    textColorClass="text-amber-700"
                                  />
                                </td>
                                <td className="p-1 border border-slate-100">
                                  <CartonTrayInput
                                    value={row.rough}
                                    onChange={(val) => handleEggInputDirect("hall2", row.floor, "rough", String(val))}
                                    colorClass="focus-within:ring-emerald-500 focus-within:border-emerald-500"
                                    textColorClass="text-emerald-700"
                                    isTrayOnly={true}
                                  />
                                </td>
                                <td className="p-1 border border-slate-100">
                                  <CartonTrayInput
                                    value={row.broken}
                                    onChange={(val) => handleEggInputDirect("hall2", row.floor, "broken", String(val))}
                                    colorClass="focus-within:ring-red-400 focus-within:border-red-400"
                                    textColorClass="text-indigo-700"
                                    isTrayOnly={true}
                                  />
                                </td>
                                <td className="p-1 border border-slate-100">
                                  <CartonTrayInput
                                    value={row.dirty}
                                    onChange={(val) => handleEggInputDirect("hall2", row.floor, "dirty", String(val))}
                                    colorClass="focus-within:ring-amber-400 focus-within:border-amber-400"
                                    textColorClass="text-amber-800"
                                    isTrayOnly={true}
                                  />
                                </td>
                                <td className="p-1 border border-slate-100">
                                  <CartonTrayInput
                                    value={row.damaged}
                                    onChange={(val) => handleEggInputDirect("hall2", row.floor, "damaged", String(val))}
                                    colorClass="focus-within:ring-rose-500 focus-within:border-rose-500"
                                    textColorClass="text-red-500"
                                    isTrayOnly={true}
                                  />
                                </td>
                                <td className="p-3 border border-slate-100 bg-slate-50 text-slate-800 font-bold text-center w-24">
                                  <div className="font-bold">{formatEggs(rowTotal)}</div>
                                  <div className="text-[9px] text-slate-400 font-normal mt-0.5">({rowTotal.toLocaleString()} ب)</div>
                                </td>
                              </tr>
                            );
                          })}
                          {/* Total Row Hall 2 */}
                          <tr className="bg-slate-100 font-bold text-slate-800">
                            <td className="p-3 border border-slate-100 text-right font-black">إجمالي القاعة 2</td>
                            <td className="p-3 border border-slate-100 text-center text-red-700 font-black text-[11px]">
                              <div>{formatEggs((safeEggSorting.hall2 || []).reduce((s, r) => s + (Number(r?.red) || 0), 0), "red")}</div>
                              <div className="text-[9px] text-red-700/60 font-normal mt-0.5">({(safeEggSorting.hall2 || []).reduce((s, r) => s + (Number(r?.red) || 0), 0).toLocaleString()} ب)</div>
                            </td>
                            <td className="p-3 border border-slate-100 text-center text-amber-700 font-black text-[11px]">
                              <div>{formatEggs((safeEggSorting.hall2 || []).reduce((s, r) => s + (Number(r?.pale) || 0), 0), "pale")}</div>
                              <div className="text-[9px] text-amber-700/60 font-normal mt-0.5">({(safeEggSorting.hall2 || []).reduce((s, r) => s + (Number(r?.pale) || 0), 0).toLocaleString()} ب)</div>
                            </td>
                            <td className="p-3 border border-slate-100 text-center text-emerald-700 font-black text-[11px]">
                              <div>{formatEggs((safeEggSorting.hall2 || []).reduce((s, r) => s + (Number(r?.rough) || 0), 0), "rough")}</div>
                              <div className="text-[9px] text-emerald-700/60 font-normal mt-0.5">({(safeEggSorting.hall2 || []).reduce((s, r) => s + (Number(r?.rough) || 0), 0).toLocaleString()} ب)</div>
                            </td>
                            <td className="p-3 border border-slate-100 text-center text-indigo-700 font-black text-[11px]">
                              <div>{formatEggs((safeEggSorting.hall2 || []).reduce((s, r) => s + (Number(r?.broken) || 0), 0), "broken")}</div>
                              <div className="text-[9px] text-indigo-700/60 font-normal mt-0.5">({(safeEggSorting.hall2 || []).reduce((s, r) => s + (Number(r?.broken) || 0), 0).toLocaleString()} ب)</div>
                            </td>
                            <td className="p-3 border border-slate-100 text-center text-amber-900 font-black text-[11px]">
                              <div>{formatEggs((safeEggSorting.hall2 || []).reduce((s, r) => s + (Number(r?.dirty) || 0), 0), "dirty")}</div>
                              <div className="text-[9px] text-amber-900/60 font-normal mt-0.5">({(safeEggSorting.hall2 || []).reduce((s, r) => s + (Number(r?.dirty) || 0), 0).toLocaleString()} ب)</div>
                            </td>
                            <td className="p-3 border border-slate-100 text-center text-red-500 font-black text-[11px]">
                              <div>{formatEggs((safeEggSorting.hall2 || []).reduce((s, r) => s + (Number(r?.damaged) || 0), 0), "damaged")}</div>
                              <div className="text-[9px] text-red-500/60 font-normal mt-0.5">({(safeEggSorting.hall2 || []).reduce((s, r) => s + (Number(r?.damaged) || 0), 0).toLocaleString()} ب)</div>
                            </td>
                            <td className="p-3 border border-slate-100 bg-emerald-100 text-emerald-950 font-black text-center text-[11px]">
                              <div>{formatEggs((safeEggSorting.hall2 || []).reduce((s, r) => s + getRowTotal(r), 0))}</div>
                              <div className="text-[9px] text-emerald-950/60 font-normal mt-0.5">({(safeEggSorting.hall2 || []).reduce((s, r) => s + getRowTotal(r), 0).toLocaleString()} ب)</div>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* أوقات سحب البيض لكل قاعة */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                {(["hall1", "hall2"] as const).map((hall) => {
                  const startKey = hall === "hall1" ? "hall1CollectionStart" : "hall2CollectionStart";
                  const endKey = hall === "hall1" ? "hall1CollectionEnd" : "hall2CollectionEnd";
                  const start = safeEggSorting[startKey] || "";
                  const end = safeEggSorting[endKey] || "";
                  return (
                    <div key={hall} className="bg-emerald-50/60 rounded-2xl border border-emerald-200 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h5 className="font-black text-emerald-950 text-xs">وقت سحب البيض — {hall === "hall1" ? "القاعة الأولى" : "القاعة الثانية"}</h5>
                        <span className="text-[10px] font-bold text-emerald-700">المدة: {formatDurationHours(durationHours(start, end))}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <label className="text-[10px] font-bold text-slate-600">وقت البدء
                          <input type="time" value={start} onChange={(e) => setEggSorting(prev => ({ ...prev, [startKey]: e.target.value }))} className="mt-1 w-full rounded-xl border border-emerald-200 bg-white p-2 text-center font-mono text-sm" />
                        </label>
                        <label className="text-[10px] font-bold text-slate-600">وقت الانتهاء
                          <input type="time" value={end} onChange={(e) => setEggSorting(prev => ({ ...prev, [endKey]: e.target.value }))} className="mt-1 w-full rounded-xl border border-emerald-200 bg-white p-2 text-center font-mono text-sm" />
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* ملاحظات وتوثيق */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-3">
                  <h5 className="font-bold text-slate-800 text-xs flex items-center gap-2">
                    <span className="w-1.5 h-3 bg-emerald-500 rounded-full"></span>
                    <span>ملاحظات فني فرز وتعبئة البيض اليومية</span>
                  </h5>
                  <textarea
                    rows={4}
                    value={eggSorting?.notes || ""}
                    onChange={(e) => setEggSorting(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="اكتب هنا أي ملاحظات إضافية حول جودة البيض، نسبة الكسر، أو حالة الكرتون وأطباق التعبئة اليوم..."
                    className="w-full bg-slate-50/50 border border-slate-200/80 rounded-xl p-3 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all text-right resize-none placeholder:text-slate-400 font-semibold text-slate-800"
                  />
                </div>
                <ImageUploadField
                  imageUrl={eggSorting?.imageUrl}
                  onImageChange={(base64) => setEggSorting(prev => ({ ...prev, imageUrl: base64 }))}
                  onImageRemove={() => setEggSorting(prev => ({ ...prev, imageUrl: undefined }))}
                  label="إرفاق صورة توضيحية لعينات فرز البيض، الكرتون، أو البيض المكسور والتالف اليوم"
                  accentClass="emerald"
                />
              </div>

              {/* Confirm submit */}
              {saveStatus && (
                <div className="w-full bg-emerald-600 text-white p-4 rounded-xl font-bold text-xs flex items-center justify-between shadow-lg animate-fade-in my-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-white shrink-0" />
                    <span>{saveStatus}</span>
                  </div>
                  <span className="text-[10px] bg-white/20 px-3 py-1 rounded-full font-black">تم الإرسال بنجاح ✓</span>
                </div>
              )}
              {saveError && (
                <div className="w-full bg-slate-900 border border-amber-500/50 text-white p-4 rounded-xl font-bold text-xs flex items-center justify-between shadow-lg animate-fade-in my-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0" />
                    <span>{saveError}</span>
                  </div>
                  <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-400/30 px-3 py-1 rounded-full font-black">تعذر الإرسال ❌</span>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-slate-100 pt-6">
                <div className="text-sm font-semibold text-slate-600">
                  إجمالي إنتاج المشروع الحالي للقاعتين:{" "}
                  <span className="text-xl font-black text-emerald-600">
                    {formatEggs(
                      (safeEggSorting.hall1 || []).reduce((sum, r) => sum + getRowTotal(r), 0) +
                      (safeEggSorting.hall2 || []).reduce((sum, r) => sum + getRowTotal(r), 0)
                    )}
                  </span>{" "}
                  <span className="text-xs text-slate-400">
                    ({(
                      (safeEggSorting.hall1 || []).reduce((sum, r) => sum + getRowTotal(r), 0) +
                      (safeEggSorting.hall2 || []).reduce((sum, r) => sum + getRowTotal(r), 0)
                    ).toLocaleString()} بيضة)
                  </span>{" "}
                  مصنفة ومؤكدة.
                </div>

                <button
                  onClick={handleEggSubmit}
                  disabled={isSubmitting}
                  className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold px-8 py-3.5 rounded-xl flex items-center gap-2.5 transition-all shadow-md active:scale-95 text-xs"
                >
                  <Save className="h-4.5 w-4.5" />
                  <span>{isSubmitting ? "جاري الإرسال للإدارة..." : "تأكيد وإرسال التقرير الإداري اليومي"}</span>
                </button>
              </div>
            </div>
          )}

          {/* 2. POULTRY AND ENVIRONMENT WORKER FORM */}
          {activeRole === "poultry_worker" && (
            <div className="space-y-6 sm:space-y-8 animate-fade-in text-right">
              <div className="bg-amber-50/70 p-4 sm:p-5 rounded-2xl border border-amber-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h4 className="font-black text-amber-950 text-base">بوابة فني حركة الدجاج والبيئة اليومية</h4>
                  <p className="text-xs text-amber-800/80 mt-1 font-medium">
                    تسجيل حركة الطيور، الهلاكات، استهلاك العلف والماء، والظروف البيئية وإنتاج بيض القاعة.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                  {/* Hall Switcher Tab */}
                  <div className="flex bg-amber-900/10 p-1 rounded-xl">
                    <button
                      onClick={() => setSelectedJointHall("1")}
                      className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                        selectedJointHall === "1" ? "bg-amber-600 text-white shadow-sm" : "text-amber-900 hover:bg-amber-950/5"
                      }`}
                    >
                      القاعة الأولى (1)
                    </button>
                    <button
                      onClick={() => setSelectedJointHall("2")}
                      className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                        selectedJointHall === "2" ? "bg-amber-600 text-white shadow-sm" : "text-amber-900 hover:bg-amber-950/5"
                      }`}
                    >
                      القاعة الثانية (2)
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRefreshCurrentJointHall(selectedJointHall, currentDate)}
                    disabled={isRefreshingJoint}
                    className="flex items-center gap-1.5 px-3 py-2 bg-amber-100/90 hover:bg-amber-200 text-amber-900 border border-amber-300 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                    title="تحديث واسترجاع البيانات المحفوظة للقاعة من السيرفر"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isRefreshingJoint ? "animate-spin text-amber-800" : ""}`} />
                    <span>تحديث السجلات</span>
                  </button>

                </div>
              </div>

              {/* اختيار اسم العامل المسؤول - معطل الإدخال اليدوي العشوائي ويشترط الاختيار من القائمة */}
              <div className="bg-gradient-to-r from-amber-50/40 to-white p-4 sm:p-5 rounded-2xl border-2 border-amber-300/80 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-right flex-1 w-full">
                  <span className="text-[10px] text-amber-800 bg-amber-100 font-black px-2.5 py-1 rounded-full border border-amber-300">
                    إلزامي من الإدارة: اختيار الاسم من القائمة الرسمية حصراً *
                  </span>
                  <h4 className="font-bold text-slate-800 text-sm mt-1.5 flex items-center gap-1.5 justify-end">
                    <span>اسم العامل / الفني القائم بتسجيل التقرير</span>
                    <span>👤</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    يمنع النظام إرسال التقرير إلا باختيار اسم العامل المعتمد من القائمة (تم إلغاء الكتابة اليدوية لضمان دقة السجلات).
                  </p>
                </div>
                <div className="w-full sm:w-80 min-w-[280px]">
                  <select
                    value={poultryWorkerName}
                    onChange={(e) => setPoultryWorkerName(e.target.value)}
                    className="w-full bg-white border-2 border-amber-400 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/30 cursor-pointer shadow-xs"
                  >
                    <option value="">-- اضغط هنا لاختيار اسمك من كادر العمل --</option>
                    {workersList.map(w => (
                      <option key={w.id} value={w.name}>
                        👤 {w.name} — ({w.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Read active data */}
              {(() => {
                const activeData = selectedJointHall === "1" ? safeJoint1 : safeJoint2;
                const baseline = getFlockBaseline(selectedJointHall);
                const flockMetrics = calculateFlockMetricsForDate(currentDate || activeData.date || getLocalDateString(), selectedJointHall);
                const cumulativeDeaths = (flockMetrics.cumulativePriorDeaths || 0) + (activeData.deaths || 0);

                return (
                  <div className="space-y-6">
                    {/* بطاقة رصيد القطيع الأساسي (مدخل لمرة واحدة فقط) */}
                    <div className="bg-gradient-to-r from-amber-100/70 via-amber-50 to-white p-4 rounded-2xl border-2 border-amber-300 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-amber-500/20 text-amber-950 flex items-center justify-center text-xl font-black shrink-0 border border-amber-300">
                          🐔
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h5 className="font-black text-amber-950 text-xs sm:text-sm">
                              رصيد القطيع الأساسي — القاعة ({selectedJointHall}):
                            </h5>
                            <span className="text-[10px] bg-amber-200 text-amber-900 font-extrabold px-2 py-0.5 rounded-md border border-amber-300">
                              يدخل لمرة واحدة فقط ✓
                            </span>
                          </div>
                          <p className="text-[11px] text-amber-900 mt-1">
                            العدد الأساسي: <strong className="font-mono text-slate-900">{baseline.initialBirds.toLocaleString()} رأس</strong> • العمر الأساسي: <strong className="font-mono text-slate-900">{baseline.initialAgeDays} يوم ({baseline.initialAgeWeeks} أسبوع)</strong> • تاريخ التأسيس: <span className="font-mono text-slate-700">{baseline.startDate}</span>
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openBaselineEditor(selectedJointHall)}
                        className="bg-amber-600 hover:bg-amber-700 active:scale-95 text-white font-black text-xs px-3.5 py-2 rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap self-end sm:self-center"
                      >
                        <span>⚙️ تعديل / ضبط رصيد القطيع</span>
                      </button>
                    </div>

                    {/* نافذة ضبط رصيد القطيع الأساسي (مرة واحدة فقط) */}
                    {showBaselineModal && (
                      <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border-2 border-amber-400 space-y-4 text-right animate-scale-in">
                          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <span className="text-xs bg-amber-100 text-amber-900 font-bold px-2.5 py-1 rounded-lg">
                              إعداد تأسيسي لمرة واحدة
                            </span>
                            <h4 className="font-black text-slate-900 text-base flex items-center gap-2">
                              <span>تثبيت رصيد القطيع الأساسي للقاعة ({selectedJointHall})</span>
                              <span>🐔</span>
                            </h4>
                          </div>

                          <p className="text-xs text-slate-600 leading-relaxed">
                            أدخل عدد الدجاج وعمر القطيع الأساسي لهذه القاعة لمرة واحدة فقط. يقوم النظام تلقائياً بزيادة العمر يومياً وحساب الأعداد والمتبقي بعد كل نفوق دون الحاجة لإعادة كتابة الرصيد الأساسي كل يوم.
                          </p>

                          <div className="space-y-3">
                            <div>
                              <label className="text-xs font-black text-slate-800 block mb-1">
                                عدد الدجاج الأساسي (رأس) عند بداية الدورة:
                              </label>
                              <input
                                type="number"
                                value={baselineBirdsInput}
                                onChange={(e) => setBaselineBirdsInput(parseInt(e.target.value) || 0)}
                                className="w-full text-center py-2.5 bg-slate-50 border-2 border-amber-300 rounded-xl font-mono font-black text-slate-900 text-base focus:border-amber-600 focus:outline-none"
                                placeholder="مثال: 25000"
                              />
                            </div>

                            <div>
                              <label className="text-xs font-black text-slate-800 block mb-1">
                                عمر القطيع الأساسي (بالأيام):
                              </label>
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  value={baselineAgeInput}
                                  onChange={(e) => setBaselineAgeInput(parseInt(e.target.value) || 0)}
                                  className="w-full text-center py-2.5 bg-slate-50 border-2 border-amber-300 rounded-xl font-mono font-black text-slate-900 text-base focus:border-amber-600 focus:outline-none"
                                  placeholder="مثال: 140"
                                />
                                <span className="text-xs font-bold text-amber-900 whitespace-nowrap bg-amber-50 px-3 py-2.5 rounded-xl border border-amber-200">
                                  {((baselineAgeInput || 0) / 7).toFixed(1)} أسبوع
                                </span>
                              </div>
                            </div>

                            <div>
                              <label className="text-xs font-black text-slate-800 block mb-1">
                                تاريخ بداية تثبيت هذا الرصيد:
                              </label>
                              <input
                                type="date"
                                value={baselineStartDateInput}
                                onChange={(e) => setBaselineStartDateInput(e.target.value)}
                                className="w-full text-center py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-slate-800 text-xs focus:outline-none"
                              />
                            </div>
                          </div>

                          {baselineSuccessMsg && (
                            <div className="bg-emerald-100 text-emerald-900 border border-emerald-300 p-3 rounded-xl text-xs font-black text-center">
                              {baselineSuccessMsg}
                            </div>
                          )}

                          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                            <button
                              type="button"
                              onClick={() => setShowBaselineModal(false)}
                              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
                            >
                              إلغاء
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveFlockBaseline(selectedJointHall)}
                              className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-black text-xs px-5 py-2.5 rounded-xl transition-all shadow-md cursor-pointer flex items-center gap-2"
                            >
                              <CheckCircle className="h-4 w-4" />
                              <span>حفظ وتثبيت الرصيد الأساسي</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Live Hall Key Summary Pill Bar */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                      <div className="bg-amber-500/10 border border-amber-200/80 rounded-xl p-3 text-center">
                        <span className="text-[10px] text-amber-900 font-bold block mb-0.5">القاعة المحددة</span>
                        <strong className="text-sm font-black text-amber-950">القاعة رقم ({selectedJointHall})</strong>
                      </div>
                      <div className="bg-blue-50 border border-blue-200/80 rounded-xl p-3 text-center">
                        <span className="text-[10px] text-blue-900 font-bold block mb-0.5">عمر القطيع (محسوب)</span>
                        <strong className="text-sm font-mono font-black text-blue-950">
                          {activeData.ageDays || 0} يوم ({activeData.ageWeeks || 0} أسبوع)
                        </strong>
                      </div>
                      <div className="bg-emerald-50 border border-emerald-200/80 rounded-xl p-3 text-center">
                        <span className="text-[10px] text-emerald-900 font-bold block mb-0.5">الرصيد المتبقي الفعلي</span>
                        <strong className="text-sm font-mono font-black text-emerald-950">
                          {(activeData.birdsEnd || 0).toLocaleString()} رأس
                        </strong>
                      </div>
                      <div className="bg-purple-50 border border-purple-200/80 rounded-xl p-3 text-center">
                        <span className="text-[10px] text-purple-900 font-bold block mb-0.5">إجمالي إنتاج البيض</span>
                        <strong className="text-sm font-mono font-black text-purple-950">
                          {(activeData.eggTotal || 0).toLocaleString()} بيضة
                        </strong>
                      </div>
                    </div>

                    {/* =========================================================
                        VIEW MODE 1: MOBILE TOUCH-FRIENDLY CARD VIEW (Default)
                       ========================================================= */}
                    {portalViewMode === "mobile" ? (
                      <div className="space-y-6">
                        
                        {/* Mobile Card 1: حركة الطيور وأعمار القطيع */}
                        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-5 space-y-4">
                          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                              <h5 className="font-black text-slate-900 text-sm">1. حركة الطيور وأعمار القطيع</h5>
                            </div>
                            <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200/60">
                              القاعة ({selectedJointHall})
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            {/* عمر القطيع (محسوب تلقائياً) */}
                            <div className="bg-blue-50/70 p-3.5 rounded-xl border border-blue-200 space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-black text-blue-950">عمر القطيع اليوم</span>
                                <span className="text-[10px] font-bold text-blue-800 bg-blue-100 px-2 py-0.5 rounded-md">
                                  🤖 محسوب تلقائياً
                                </span>
                              </div>
                              <div className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-blue-200 shadow-2xs">
                                <span className="text-base font-mono font-black text-blue-950">
                                  {activeData.ageDays || 0} يوم
                                </span>
                                <span className="text-xs font-mono font-black text-blue-800 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                                  ({activeData.ageWeeks || 0} أسبوع)
                                </span>
                              </div>
                              <span className="text-[10px] text-blue-700/90 block text-right">
                                يزداد تلقائياً بمقدار يوم واحد مع كل تاريخ جديد
                              </span>
                            </div>

                            {/* العدد بداية اليوم (مرحل تلقائياً مع إمكانية التعديل والتثبيت المباشر) */}
                            <div className="bg-amber-50/70 p-3.5 rounded-xl border border-amber-200 space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-black text-amber-950">العدد بداية اليوم (القطيع الكلي)</span>
                                <span className="text-[10px] font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded-md">
                                  🔄 مرحل تلقائياً
                                </span>
                              </div>
                              <div className="flex items-center gap-2 bg-white px-2.5 py-1 rounded-xl border-2 border-amber-300 shadow-2xs">
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  value={activeData.birdsStart}
                                  onFocus={(e) => e.target.select()}
                                  onChange={(e) => handleJointChange(selectedJointHall, "birdsStart", e.target.value)}
                                  placeholder="0"
                                  className="w-full text-center py-1 bg-transparent font-mono font-black text-amber-950 text-lg focus:outline-none"
                                />
                                <span className="text-xs font-bold text-amber-800 whitespace-nowrap pl-1">رأس</span>
                              </div>
                              <span className="text-[10px] text-amber-700/90 block text-right">
                                مرحل تلقائياً من رصيد الأمس بعد خصم الهلاكات، أو يمكنك تعديل العدد الكلي مباشرة هنا
                              </span>
                            </div>

                            {/* الهلاكات اليومية (المدخل الوحيد المطلوب من العامل) */}
                            <div className="bg-rose-50/80 p-3.5 rounded-xl border-2 border-rose-300 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-black text-rose-900 flex items-center gap-1.5">
                                  <span>الهلاكات والنفوق اليوم (رأس) *</span>
                                  <span className="text-[10px] bg-rose-200 text-rose-950 font-black px-1.5 py-0.5 rounded">إدخالك اليومي</span>
                                </span>
                                <span className="text-[10px] font-bold text-rose-700">المدخل الوحيد المطلوب</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleJointChange(selectedJointHall, "deaths", Math.max(0, (activeData.deaths || 0) - 1))}
                                  className="w-10 h-10 flex items-center justify-center bg-white border border-rose-300 rounded-xl text-rose-700 font-black text-lg active:bg-rose-100 shadow-xs cursor-pointer"
                                >
                                  -
                                </button>
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  value={activeData.deaths}
                                  onFocus={(e) => e.target.select()}
                                  onChange={(e) => handleJointChange(selectedJointHall, "deaths", e.target.value)}
                                  placeholder="0"
                                  className="w-full text-center py-2 bg-white border-2 border-rose-400 rounded-xl font-mono font-black text-rose-700 text-lg focus:border-rose-600 focus:outline-none shadow-xs"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleJointChange(selectedJointHall, "deaths", (activeData.deaths || 0) + 1)}
                                  className="w-10 h-10 flex items-center justify-center bg-white border border-rose-300 rounded-xl text-rose-700 font-black text-lg active:bg-rose-100 shadow-xs cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                              <div className="flex items-center justify-center gap-1.5 pt-1">
                                {[1, 5, 10, 25].map((inc) => (
                                  <button
                                    key={inc}
                                    type="button"
                                    onClick={() => handleJointChange(selectedJointHall, "deaths", (activeData.deaths || 0) + inc)}
                                    className="text-[11px] font-bold bg-white hover:bg-rose-100 border border-rose-200 text-rose-800 px-2 py-0.5 rounded-lg active:scale-95 transition-all shadow-2xs"
                                  >
                                    +{inc}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* العدد نهاية اليوم (المتبقي من الهلاكات - محسوب تلقائياً) */}
                            <div className="bg-emerald-50 p-3.5 rounded-xl border-2 border-emerald-300 flex flex-col justify-between">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-black text-emerald-950">العدد المتبقي نهاية اليوم</span>
                                <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                                  ✨ محسوب تلقائياً
                                </span>
                              </div>
                              <div className="text-center py-2.5 bg-white rounded-xl border border-emerald-200 my-1 shadow-2xs">
                                <span className="text-2xl font-mono font-black text-emerald-950">
                                  {(activeData.birdsEnd || (activeData.birdsStart - (activeData.deaths || 0))).toLocaleString()}
                                </span>
                                <span className="text-xs font-bold text-emerald-800 mr-1.5">رأس دجاج حي</span>
                              </div>
                              <div className="text-[11px] text-emerald-900 text-center font-medium">
                                رصيد الصباح ({activeData.birdsStart.toLocaleString()}) - هلاكات اليوم ({activeData.deaths || 0}) = <strong className="font-black text-emerald-950">{activeData.birdsEnd.toLocaleString()}</strong>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Mobile Card 2: استهلاك العلف والماء */}
                        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-5 space-y-4">
                          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full bg-sky-500"></span>
                              <h5 className="font-black text-slate-900 text-sm">2. استهلاك العلف والماء اليومي</h5>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            {/* العلف */}
                            <div className="bg-amber-50/50 p-3.5 rounded-xl border border-amber-200/70 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-black text-amber-950">🌾 العلف المستهلك اليوم</span>
                                <span className="text-[10px] font-bold text-amber-800 bg-amber-100/70 px-2 py-0.5 rounded-md">كجم</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleJointChange(selectedJointHall, "feedConsumed", Math.max(0, (parseFloat(activeData.feedConsumed as any) || 0) - 50))}
                                  className="px-2.5 h-10 flex items-center justify-center bg-white border border-amber-200 rounded-xl text-amber-800 font-black text-xs active:bg-amber-100"
                                >
                                  -50
                                </button>
                                <input
                                  type="number"
                                  inputMode="decimal"
                                  step="0.1"
                                  value={activeData.feedConsumed}
                                  onFocus={(e) => e.target.select()}
                                  onChange={(e) => handleJointChange(selectedJointHall, "feedConsumed", e.target.value)}
                                  placeholder="0"
                                  className="w-full text-center py-2 bg-white border border-amber-300 rounded-xl font-mono font-black text-slate-900 text-base focus:border-amber-500 focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleJointChange(selectedJointHall, "feedConsumed", (parseFloat(activeData.feedConsumed as any) || 0) + 50)}
                                  className="px-2.5 h-10 flex items-center justify-center bg-white border border-amber-200 rounded-xl text-amber-800 font-black text-xs active:bg-amber-100"
                                >
                                  +50
                                </button>
                              </div>
                            </div>

                            {/* الماء */}
                            <div className="bg-sky-50/50 p-3.5 rounded-xl border border-sky-200/70 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-black text-sky-950">💧 الماء المستهلك اليوم</span>
                                <span className="text-[10px] font-bold text-sky-800 bg-sky-100/70 px-2 py-0.5 rounded-md">طن (متر مكعب)</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleJointChange(selectedJointHall, "waterConsumed", Math.max(0, parseFloat(((parseFloat(activeData.waterConsumed as any) || 0) - 0.5).toFixed(2))))}
                                  className="px-2.5 h-10 flex items-center justify-center bg-white border border-sky-200 rounded-xl text-sky-800 font-black text-xs active:bg-sky-100"
                                >
                                  -0.5
                                </button>
                                <input
                                  type="number"
                                  inputMode="decimal"
                                  step="0.01"
                                  value={activeData.waterConsumed}
                                  onFocus={(e) => e.target.select()}
                                  onChange={(e) => handleJointChange(selectedJointHall, "waterConsumed", e.target.value)}
                                  placeholder="0"
                                  className="w-full text-center py-2 bg-white border border-sky-300 rounded-xl font-mono font-black text-slate-900 text-base focus:border-sky-500 focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleJointChange(selectedJointHall, "waterConsumed", parseFloat(((parseFloat(activeData.waterConsumed as any) || 0) + 0.5).toFixed(2)))}
                                  className="px-2.5 h-10 flex items-center justify-center bg-white border border-sky-200 rounded-xl text-sky-800 font-black text-xs active:bg-sky-100"
                                >
                                  +0.5
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Mobile Card 3: الظروف البيئية والحرارة */}
                        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-5 space-y-4">
                          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full bg-orange-500"></span>
                              <h5 className="font-black text-slate-900 text-sm">3. الظروف البيئية والحرارة للقاعة</h5>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {/* الحرارة العظمى */}
                            <div className="bg-orange-50/60 p-3 rounded-xl border border-orange-200/70 space-y-1.5">
                              <span className="text-[11px] font-black text-orange-950 block text-center">الحرارة العظمى (°م)</span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleJointChange(selectedJointHall, "tempMax", Math.max(0, (parseFloat(activeData.tempMax as any) || 0) - 0.5))}
                                  className="w-8 h-8 flex items-center justify-center bg-white border border-orange-200 rounded-lg text-orange-800 font-black text-base active:bg-orange-100"
                                >
                                  -
                                </button>
                                <input
                                  type="number"
                                  inputMode="decimal"
                                  step="0.1"
                                  value={activeData.tempMax}
                                  onFocus={(e) => e.target.select()}
                                  onChange={(e) => handleJointChange(selectedJointHall, "tempMax", e.target.value)}
                                  className="w-full text-center py-1.5 bg-white border border-orange-300 rounded-lg font-mono font-black text-orange-900 text-sm focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleJointChange(selectedJointHall, "tempMax", (parseFloat(activeData.tempMax as any) || 0) + 0.5)}
                                  className="w-8 h-8 flex items-center justify-center bg-white border border-orange-200 rounded-lg text-orange-800 font-black text-base active:bg-orange-100"
                                >
                                  +
                                </button>
                              </div>
                            </div>

                            {/* الحرارة الصغرى */}
                            <div className="bg-sky-50/60 p-3 rounded-xl border border-sky-200/70 space-y-1.5">
                              <span className="text-[11px] font-black text-sky-950 block text-center">الحرارة الصغرى (°م)</span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleJointChange(selectedJointHall, "tempMin", Math.max(0, (parseFloat(activeData.tempMin as any) || 0) - 0.5))}
                                  className="w-8 h-8 flex items-center justify-center bg-white border border-sky-200 rounded-lg text-sky-800 font-black text-base active:bg-sky-100"
                                >
                                  -
                                </button>
                                <input
                                  type="number"
                                  inputMode="decimal"
                                  step="0.1"
                                  value={activeData.tempMin}
                                  onFocus={(e) => e.target.select()}
                                  onChange={(e) => handleJointChange(selectedJointHall, "tempMin", e.target.value)}
                                  className="w-full text-center py-1.5 bg-white border border-sky-300 rounded-lg font-mono font-black text-sky-900 text-sm focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleJointChange(selectedJointHall, "tempMin", (parseFloat(activeData.tempMin as any) || 0) + 0.5)}
                                  className="w-8 h-8 flex items-center justify-center bg-white border border-sky-200 rounded-lg text-sky-800 font-black text-base active:bg-sky-100"
                                >
                                  +
                                </button>
                              </div>
                            </div>

                            {/* الرطوبة */}
                            <div className="bg-emerald-50/60 p-3 rounded-xl border border-emerald-200/70 space-y-1.5">
                              <span className="text-[11px] font-black text-emerald-950 block text-center">الرطوبة النسبية (%)</span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleJointChange(selectedJointHall, "humidity", Math.max(0, (parseInt(activeData.humidity as any) || 0) - 1))}
                                  className="w-8 h-8 flex items-center justify-center bg-white border border-emerald-200 rounded-lg text-emerald-800 font-black text-base active:bg-emerald-100"
                                >
                                  -
                                </button>
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  value={activeData.humidity}
                                  onFocus={(e) => e.target.select()}
                                  onChange={(e) => handleJointChange(selectedJointHall, "humidity", e.target.value)}
                                  className="w-full text-center py-1.5 bg-white border border-emerald-300 rounded-lg font-mono font-black text-emerald-900 text-sm focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleJointChange(selectedJointHall, "humidity", (parseInt(activeData.humidity as any) || 0) + 1)}
                                  className="w-8 h-8 flex items-center justify-center bg-white border border-emerald-200 rounded-lg text-emerald-800 font-black text-base active:bg-emerald-100"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Mobile Card 4: تصنيف وإنتاج البيض اليومي للقاعة */}
                        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-5 space-y-4">
                          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                              <h5 className="font-black text-slate-900 text-sm">4. تصنيف وإنتاج البيض اليومي للقاعة ({selectedJointHall})</h5>
                            </div>
                            <span className="text-[11px] font-mono font-black text-amber-950 bg-amber-100 px-3 py-1 rounded-xl">
                              {formatEggs(activeData.eggTotal)} ({activeData.eggTotal.toLocaleString()} بيضة)
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            {/* 1. الأحمر */}
                            <MobileEggCategoryInput
                              label="1. البيض الأحمر (نخب أول ممتاز)"
                              icon={<CircleDot className="h-4 w-4 text-red-600" />}
                              value={activeData.eggRed || 0}
                              onChange={(val) => handleJointChange(selectedJointHall, "eggRed", val)}
                              colorBorder="border-red-200"
                              badgeBg="bg-red-50/50"
                              badgeText="text-red-950"
                            />

                            {/* 2. المتسخ */}
                            <MobileEggCategoryInput
                              label="2. البيض المتسخ"
                              icon={<AlertCircle className="h-4 w-4 text-amber-800" />}
                              value={activeData.eggDirty || 0}
                              onChange={(val) => handleJointChange(selectedJointHall, "eggDirty", val)}
                              colorBorder="border-amber-200"
                              badgeBg="bg-amber-50/50"
                              badgeText="text-amber-950"
                              isTrayOnly={true}
                            />

                            {/* 3. الخشن */}
                            <MobileEggCategoryInput
                              label="3. البيض الخشن"
                              icon={<Layers className="h-4 w-4 text-emerald-700" />}
                              value={activeData.eggRough || 0}
                              onChange={(val) => handleJointChange(selectedJointHall, "eggRough", val)}
                              colorBorder="border-emerald-200"
                              badgeBg="bg-emerald-50/50"
                              badgeText="text-emerald-950"
                              isTrayOnly={true}
                            />

                            {/* 4. الشاحب */}
                            <MobileEggCategoryInput
                              label="4. البيض الشاحب"
                              icon={<CircleDot className="h-4 w-4 text-amber-600" />}
                              value={activeData.eggPale || 0}
                              onChange={(val) => handleJointChange(selectedJointHall, "eggPale", val)}
                              colorBorder="border-amber-300"
                              badgeBg="bg-amber-100/40"
                              badgeText="text-amber-950"
                            />

                            {/* 5. الكسر */}
                            <MobileEggCategoryInput
                              label="5. البيض الكسر"
                              icon={<ShieldAlert className="h-4 w-4 text-indigo-700" />}
                              value={activeData.eggBroken || 0}
                              onChange={(val) => handleJointChange(selectedJointHall, "eggBroken", val)}
                              colorBorder="border-indigo-200"
                              badgeBg="bg-indigo-50/50"
                              badgeText="text-indigo-950"
                              isTrayOnly={true}
                            />

                            {/* 6. التالف */}
                            <MobileEggCategoryInput
                              label="6. البيض التالف والمستبعد"
                              icon={<AlertTriangle className="h-4 w-4 text-rose-600" />}
                              value={activeData.eggDamaged || 0}
                              onChange={(val) => handleJointChange(selectedJointHall, "eggDamaged", val)}
                              colorBorder="border-rose-200"
                              badgeBg="bg-rose-50/50"
                              badgeText="text-rose-950"
                              isTrayOnly={true}
                            />
                          </div>

                          {/* Total Banner */}
                          <div className="bg-amber-100/70 border border-amber-300/80 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-right">
                            <div>
                              <span className="text-xs font-black text-amber-950 block">مجموع إنتاج القاعة رقم ({selectedJointHall}) اليوم:</span>
                              <span className="text-[11px] text-amber-800">مجموع كل الفئات المسجلة أعلاه بالكراتين والأطباق</span>
                            </div>
                            <div className="bg-white px-5 py-2 rounded-xl border border-amber-300 shadow-xs">
                              <span className="text-base font-black text-amber-950 block">{formatEggs(activeData.eggTotal)}</span>
                              <span className="text-xs font-mono font-bold text-slate-500">({activeData.eggTotal.toLocaleString()} بيضة)</span>
                            </div>
                          </div>
                        </div>

                      </div>
                    ) : (
                      /* =========================================================
                          VIEW MODE 2: DESKTOP TABLE VIEW
                         ========================================================= */
                      <div className="space-y-6">
                        
                        {/* جدول ترصيد قطيع الدجاج وعمر القاعات الموحد */}
                        <div className="bg-amber-50/40 p-4 rounded-2xl border border-amber-100/80 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-amber-800/80 font-medium font-mono">تحديث مباشر وتلقائي للمدخلات</span>
                            <h3 className="font-bold text-amber-950 text-xs flex items-center gap-1.5">
                              <span>جدول ترصيد حركة الطيور وأعمار القطيع (القاعتين)</span>
                              <span className="inline-block w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                            </h3>
                          </div>
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs text-center border-collapse bg-white rounded-xl overflow-hidden border border-amber-100 shadow-sm">
                              <thead>
                                <tr className="bg-amber-900/10 text-amber-950 font-black border-b border-amber-100">
                                  <th className="p-2.5 border-r border-amber-100 text-right">القاعة</th>
                                  <th className="p-2.5 border-r border-amber-100">العمر (يوم)</th>
                                  <th className="p-2.5 border-r border-amber-100">العمر (أسبوع)</th>
                                  <th className="p-2.5 border-r border-amber-100 text-slate-500">بداية اليوم (رأس)</th>
                                  <th className="p-2.5 border-r border-amber-100 text-red-600">الهلاكات اليومية</th>
                                  <th className="p-2.5 border-r border-amber-100 bg-amber-900/10 text-amber-950 font-extrabold text-[12px]">الرصيد الكلي الحالي (رأس)</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr className="hover:bg-slate-50 transition-colors border-b border-amber-50">
                                  <td className="p-2.5 border-r border-amber-50 text-right font-bold text-slate-800">القاعة الأولى (1)</td>
                                  <td className="p-2.5 border-r border-amber-50 font-mono font-bold text-slate-700">{joint1.ageDays} يوم</td>
                                  <td className="p-2.5 border-r border-amber-50 font-mono font-bold text-emerald-800">{joint1.ageWeeks} أسبوع</td>
                                  <td className="p-2.5 border-r border-amber-50 font-mono text-slate-600">{joint1.birdsStart.toLocaleString()}</td>
                                  <td className="p-2.5 border-r border-amber-50 font-mono text-red-600 font-bold">{joint1.deaths.toLocaleString()}</td>
                                  <td className="p-2.5 border-r border-amber-50 bg-emerald-50/40 font-mono font-black text-amber-950 text-sm">{(joint1.birdsEnd || 0).toLocaleString()}</td>
                                </tr>
                                <tr className="hover:bg-slate-50 transition-colors">
                                  <td className="p-2.5 border-r border-amber-50 text-right font-bold text-slate-800">القاعة الثانية (2)</td>
                                  <td className="p-2.5 border-r border-amber-50 font-mono font-bold text-slate-700">{joint2.ageDays} يوم</td>
                                  <td className="p-2.5 border-r border-amber-50 font-mono font-bold text-emerald-800">{joint2.ageWeeks} أسبوع</td>
                                  <td className="p-2.5 border-r border-amber-50 font-mono text-slate-600">{joint2.birdsStart.toLocaleString()}</td>
                                  <td className="p-2.5 border-r border-amber-50 font-mono text-red-600 font-bold">{joint2.deaths.toLocaleString()}</td>
                                  <td className="p-2.5 border-r border-amber-50 bg-emerald-50/40 font-mono font-black text-amber-950 text-sm">{(joint2.birdsEnd || 0).toLocaleString()}</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* Table 1: عمر القطيع للقاعة المحددة */}
                        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-3">
                          <h5 className="font-bold text-slate-800 text-xs border-r-4 border-amber-500 pr-2">
                            1. عمر القطيع للقاعة المحددة
                          </h5>
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs text-right border-collapse">
                              <thead>
                                <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                                  <th className="p-3 border border-slate-100">العمر بالأيام</th>
                                  <th className="p-3 border border-slate-100 bg-amber-50/50 text-amber-900">العمر بالأسابيع (محسوب تلقائياً)</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr>
                                  <td className="p-2 border border-slate-100 bg-blue-50/30">
                                    <div className="flex items-center justify-between px-2 py-1">
                                      <span className="font-mono font-black text-blue-950 text-sm">{activeData.ageDays} يوم</span>
                                      <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-1.5 py-0.5 rounded">محسوب تلقائياً</span>
                                    </div>
                                  </td>
                                  <td className="p-2 border border-slate-100 bg-amber-50/20 font-mono font-bold text-amber-800 text-sm">
                                    {activeData.ageWeeks} أسبوع
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* Table 2: حركة القاعة والمدخلات اليومية */}
                        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-3">
                          <h5 className="font-bold text-slate-800 text-xs border-r-4 border-amber-500 pr-2">
                            2. حركة القاعة والمدخلات اليومية
                          </h5>
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs text-right border-collapse min-w-[650px]">
                              <thead>
                                <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                                  <th className="p-3 border border-slate-100">العدد بداية اليوم (رأس - تلقائي)</th>
                                  <th className="p-3 border border-slate-100 text-red-600">الهلاكات اليوم (رأس - إدخالك) *</th>
                                  <th className="p-3 border border-slate-100 bg-emerald-50/50 text-emerald-900">المتبقي نهاية اليوم (تلقائي)</th>
                                  <th className="p-3 border border-slate-100">العلف المستهلك (كجم)</th>
                                  <th className="p-3 border border-slate-100">الماء المستهلك (طن)</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr>
                                  <td className="p-2 border border-slate-100 bg-amber-50/30">
                                    <div className="flex items-center gap-1.5 px-1 py-1">
                                      <input
                                        type="number"
                                        inputMode="numeric"
                                        value={activeData.birdsStart}
                                        onFocus={(e) => e.target.select()}
                                        onChange={(e) => handleJointChange(selectedJointHall, "birdsStart", e.target.value)}
                                        className="w-full px-2 py-1 bg-white border border-amber-300 rounded-lg font-mono font-black text-amber-950 text-center text-sm focus:border-amber-600 focus:outline-none"
                                        title="العدد بداية اليوم (القطيع الكلي)"
                                      />
                                    </div>
                                  </td>
                                  <td className="p-2 border border-slate-100">
                                    <input
                                      type="number"
                                      value={activeData.deaths}
                                      onFocus={(e) => e.target.select()}
                                      onChange={(e) => handleJointChange(selectedJointHall, "deaths", e.target.value)}
                                      className="w-full px-3 py-2 bg-white border-2 border-rose-300 rounded-xl font-mono font-black text-rose-700 text-center focus:border-rose-500 focus:outline-none"
                                    />
                                  </td>
                                  <td className="p-3 border border-slate-100 bg-emerald-50/40 font-mono font-black text-emerald-900 text-sm">
                                    {(activeData.birdsEnd || (activeData.birdsStart - (activeData.deaths || 0))).toLocaleString()} رأس
                                  </td>
                                  <td className="p-2 border border-slate-100">
                                    <input
                                      type="number"
                                      step="0.1"
                                      value={activeData.feedConsumed}
                                      onFocus={(e) => e.target.select()}
                                      onChange={(e) => handleJointChange(selectedJointHall, "feedConsumed", e.target.value)}
                                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 focus:border-amber-500 focus:outline-none"
                                    />
                                  </td>
                                  <td className="p-2 border border-slate-100">
                                    <input
                                      type="number"
                                      step="0.001"
                                      value={activeData.waterConsumed}
                                      onFocus={(e) => e.target.select()}
                                      onChange={(e) => handleJointChange(selectedJointHall, "waterConsumed", e.target.value)}
                                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 focus:border-amber-500 focus:outline-none"
                                    />
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* Table 2.5: العلاجات المصروفة — تحفظ مع التقرير وتظهر للمدير للقراءة */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          {(["treatmentUsages"] as const).map((usageField) => {
                            const isFeedTreatment = false;
                            const usages = (activeData[usageField] || []) as TreatmentUsage[];
                            return <div key={usageField} className={`rounded-2xl border p-4 space-y-3 ${isFeedTreatment ? "border-emerald-200 bg-emerald-50/40" : "border-violet-200 bg-violet-50/40"}`}>
                              <div className="flex items-center justify-between"><h5 className="font-bold text-slate-800 text-xs border-r-4 pr-2">{isFeedTreatment ? "علاجات العلف المصروفة" : "العلاجات البيطرية المصروفة"}</h5><button type="button" onClick={() => handleJointChange(selectedJointHall, usageField, [...usages, { id: `${usageField}-${Date.now()}`, name: "", amount: 0, unit: isFeedTreatment ? "كجم" : "مل", details: "" }])} className="px-2 py-1 rounded-lg bg-white border text-[10px] font-black">+ إضافة مادة</button></div>
                              <p className="text-[10px] text-slate-500">تُحفظ مع التقرير وتظهر في المخزن ولوحة التحليلات.</p>
                              {usages.map((usage, index) => <div key={usage.id || index} className="grid grid-cols-12 gap-2 items-end">
                                <label className="col-span-4 text-[10px] font-bold">المادة<input value={usage.name} onChange={e => handleJointChange(selectedJointHall, usageField, usages.map((u, i) => i === index ? { ...u, name: e.target.value } : u))} className="mt-1 w-full rounded-lg border p-2 text-xs bg-white" placeholder="اسم المادة" /></label>
                                <label className="col-span-3 text-[10px] font-bold">الكمية<input type="number" min="0" step="0.01" value={usage.amount} onChange={e => handleJointChange(selectedJointHall, usageField, usages.map((u, i) => i === index ? { ...u, amount: Math.max(0, Number(e.target.value) || 0) } : u))} className="mt-1 w-full rounded-lg border p-2 text-xs bg-white" /></label>
                                <label className="col-span-2 text-[10px] font-bold">الوحدة<input value={usage.unit} onChange={e => handleJointChange(selectedJointHall, usageField, usages.map((u, i) => i === index ? { ...u, unit: e.target.value } : u))} className="mt-1 w-full rounded-lg border p-2 text-xs bg-white" /></label>
                                <label className="col-span-2 text-[10px] font-bold">التفاصيل<input value={usage.details || ""} onChange={e => handleJointChange(selectedJointHall, usageField, usages.map((u, i) => i === index ? { ...u, details: e.target.value } : u))} className="mt-1 w-full rounded-lg border p-2 text-xs bg-white" /></label>
                                <button type="button" onClick={() => handleJointChange(selectedJointHall, usageField, usages.filter((_, i) => i !== index))} className="col-span-1 p-2 text-rose-600 rounded-lg" title="حذف المادة">×</button>
                              </div>)}
                              {!usages.length && <div className="text-[10px] text-slate-400 text-center py-2">لم تُسجل مواد مصروفة اليوم.</div>}
                            </div>;
                          })}
                        </div>

                        {/* Table 3: الظروف البيئية للقاعة */}
                        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-3">
                          <h5 className="font-bold text-slate-800 text-xs border-r-4 border-amber-500 pr-2">
                            3. الظروف البيئية للقاعة
                          </h5>
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs text-right border-collapse min-w-[450px]">
                              <thead>
                                <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                                  <th className="p-3 border border-slate-100 text-orange-600">الحرارة العظمى (°م)</th>
                                  <th className="p-3 border border-slate-100 text-sky-600">الحرارة الصغرى (°م)</th>
                                  <th className="p-3 border border-slate-100 text-emerald-600">الرطوبة (%)</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr>
                                  <td className="p-2 border border-slate-100">
                                    <input
                                      type="number"
                                      step="0.1"
                                      value={activeData.tempMax}
                                      onFocus={(e) => e.target.select()}
                                      onChange={(e) => handleJointChange(selectedJointHall, "tempMax", e.target.value)}
                                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-orange-600 text-center focus:border-amber-500 focus:outline-none"
                                    />
                                  </td>
                                  <td className="p-2 border border-slate-100">
                                    <input
                                      type="number"
                                      step="0.1"
                                      value={activeData.tempMin}
                                      onFocus={(e) => e.target.select()}
                                      onChange={(e) => handleJointChange(selectedJointHall, "tempMin", e.target.value)}
                                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-sky-600 text-center focus:border-amber-500 focus:outline-none"
                                    />
                                  </td>
                                  <td className="p-2 border border-slate-100">
                                    <input
                                      type="number"
                                      value={activeData.humidity}
                                      onFocus={(e) => e.target.select()}
                                      onChange={(e) => handleJointChange(selectedJointHall, "humidity", e.target.value)}
                                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-emerald-600 text-center focus:border-amber-500 focus:outline-none"
                                    />
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* Table 4: تفاصيل تصنيف وإنتاج البيض اليومي */}
                        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-3">
                          <h5 className="font-bold text-slate-800 text-xs border-r-4 border-amber-500 pr-2">
                            4. تفاصيل تصنيف وإنتاج البيض اليومي للقاعة المحددة
                          </h5>
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs text-right border-collapse min-w-[650px]">
                              <thead>
                                <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                                  <th className="p-3 border border-slate-100 text-red-600">الأحمر</th>
                                  <th className="p-3 border border-slate-100 text-amber-900">المتسخ</th>
                                  <th className="p-3 border border-slate-100 text-emerald-600">الخشن</th>
                                  <th className="p-3 border border-slate-100 text-amber-600">الشاحب</th>
                                  <th className="p-3 border border-slate-100 text-indigo-600">الكسر</th>
                                  <th className="p-3 border border-slate-100 text-red-500">التالف</th>
                                  <th className="p-3 border border-slate-100 bg-amber-100 text-amber-950 font-black text-center">الإنتاج الكلي</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr>
                                  <td className="p-1 border border-slate-100">
                                    <CartonTrayInput
                                      value={activeData.eggRed}
                                      onChange={(val) => handleJointChange(selectedJointHall, "eggRed", val)}
                                      colorClass="focus-within:ring-emerald-500 focus-within:border-emerald-500"
                                      textColorClass="text-red-700"
                                    />
                                  </td>
                                  <td className="p-1 border border-slate-100">
                                    <CartonTrayInput
                                      value={activeData.eggDirty}
                                      onChange={(val) => handleJointChange(selectedJointHall, "eggDirty", val)}
                                      colorClass="focus-within:ring-amber-400 focus-within:border-amber-400"
                                      textColorClass="text-amber-800"
                                      isTrayOnly={true}
                                    />
                                  </td>
                                  <td className="p-1 border border-slate-100">
                                    <CartonTrayInput
                                      value={activeData.eggRough}
                                      onChange={(val) => handleJointChange(selectedJointHall, "eggRough", val)}
                                      colorClass="focus-within:ring-emerald-500 focus-within:border-emerald-500"
                                      textColorClass="text-emerald-700"
                                      isTrayOnly={true}
                                    />
                                  </td>
                                  <td className="p-1 border border-slate-100">
                                    <CartonTrayInput
                                      value={activeData.eggPale}
                                      onChange={(val) => handleJointChange(selectedJointHall, "eggPale", val)}
                                      colorClass="focus-within:ring-emerald-500 focus-within:border-emerald-500"
                                      textColorClass="text-amber-700"
                                    />
                                  </td>
                                  <td className="p-1 border border-slate-100">
                                    <CartonTrayInput
                                      value={activeData.eggBroken}
                                      onChange={(val) => handleJointChange(selectedJointHall, "eggBroken", val)}
                                      colorClass="focus-within:ring-red-400 focus-within:border-red-400"
                                      textColorClass="text-indigo-700"
                                      isTrayOnly={true}
                                    />
                                  </td>
                                  <td className="p-1 border border-slate-100">
                                    <CartonTrayInput
                                      value={activeData.eggDamaged}
                                      onChange={(val) => handleJointChange(selectedJointHall, "eggDamaged", val)}
                                      colorClass="focus-within:ring-rose-500 focus-within:border-rose-500"
                                      textColorClass="text-red-500"
                                      isTrayOnly={true}
                                    />
                                  </td>
                                  <td className="p-3 border border-slate-100 bg-amber-100/50 font-bold text-amber-950 text-center text-[11px] min-w-[140px]">
                                    <div className="font-bold">{formatEggs(activeData.eggTotal)}</div>
                                    <div className="text-[9px] text-slate-500 font-normal mt-0.5">({activeData.eggTotal.toLocaleString()} بيضة)</div>
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>

                      </div>
                    )}

                    {portalViewMode === "mobile" && <div className="rounded-2xl border border-violet-200 bg-violet-50/50 p-4 space-y-3">
                      <div className="flex items-center justify-between"><h5 className="font-black text-violet-950 text-xs">العلاج البيطري المستهلك للقاعة</h5><button type="button" onClick={() => handleJointChange(selectedJointHall, "treatmentUsages", [...(activeData.treatmentUsages || []), { id: `mobile-treatment-${Date.now()}`, name: "", amount: 0, unit: "مل", details: "" }])} className="px-2 py-1 bg-violet-600 text-white rounded-lg text-[10px] font-black">+ إضافة مادة</button></div>
                      {(activeData.treatmentUsages || []).map((usage, index) => <div key={usage.id || index} className="grid grid-cols-2 gap-2 bg-white rounded-xl border border-violet-100 p-2"><label className="text-[10px] font-bold">العلاج<input value={usage.name} onChange={e => handleJointChange(selectedJointHall, "treatmentUsages", (activeData.treatmentUsages || []).map((u, i) => i === index ? { ...u, name: e.target.value } : u))} className="mt-1 w-full rounded-lg border p-2 text-xs" /></label><label className="text-[10px] font-bold">الكمية<input type="number" min="0" step="0.01" value={usage.amount} onChange={e => handleJointChange(selectedJointHall, "treatmentUsages", (activeData.treatmentUsages || []).map((u, i) => i === index ? { ...u, amount: Math.max(0, Number(e.target.value) || 0) } : u))} className="mt-1 w-full rounded-lg border p-2 text-xs" /></label><label className="text-[10px] font-bold">الوحدة<input value={usage.unit} onChange={e => handleJointChange(selectedJointHall, "treatmentUsages", (activeData.treatmentUsages || []).map((u, i) => i === index ? { ...u, unit: e.target.value } : u))} className="mt-1 w-full rounded-lg border p-2 text-xs" /></label><label className="text-[10px] font-bold">التفاصيل<input value={usage.details || ""} onChange={e => handleJointChange(selectedJointHall, "treatmentUsages", (activeData.treatmentUsages || []).map((u, i) => i === index ? { ...u, details: e.target.value } : u))} className="mt-1 w-full rounded-lg border p-2 text-xs" /></label></div>)}
                    </div>}

                    {/* أوقات الإنارة والإطفاء والحساب التلقائي */}
                    <div className="bg-amber-50/70 rounded-2xl border border-amber-200 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h5 className="font-black text-amber-950 text-xs">ساعات الإنارة والإطفاء للقاعة ({selectedJointHall})</h5>
                        <span className="text-[10px] font-bold text-amber-800">إنارة: {formatDurationHours(durationHours(activeData.lightsOnTime, activeData.lightsOffTime))} | إطفاء: {formatDurationHours(offDurationHours(activeData.lightsOnTime, activeData.lightsOffTime))}</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="text-[10px] font-bold text-slate-600">بدء الإنارة
                          <input type="time" value={activeData.lightsOnTime || ""} onChange={(e) => handleJointChange(selectedJointHall, "lightsOnTime", e.target.value)} className="mt-1 w-full rounded-xl border border-amber-200 bg-white p-2 text-center font-mono text-sm" />
                        </label>
                        <label className="text-[10px] font-bold text-slate-600">إطفاء الإنارة
                          <input type="time" value={activeData.lightsOffTime || ""} onChange={(e) => handleJointChange(selectedJointHall, "lightsOffTime", e.target.value)} className="mt-1 w-full rounded-xl border border-amber-200 bg-white p-2 text-center font-mono text-sm" />
                        </label>
                      </div>
                      <p className="text-[10px] text-amber-800">يُحسب الوقت تلقائياً، بما في ذلك الفترات التي تعبر منتصف الليل.</p>
                    </div>

                    {/* Section D: Veterinary and Diagnosis Notes & Media */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-3">
                        <h5 className="font-bold text-slate-800 text-xs border-r-4 border-amber-500 pr-2">
                          ملاحظات الرعاية والتشخيص اليومي للقاعة رقم ({selectedJointHall})
                        </h5>
                        <textarea
                          rows={4}
                          value={activeData.notes || ""}
                          onChange={(e) => handleJointChange(selectedJointHall, "notes", e.target.value)}
                          placeholder="سجل أي ملاحظات خاصة بالتهوية، أو الحالة العامة للدجاج، أو العلاجات البيطرية المعطاة اليوم..."
                          className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl font-semibold text-slate-800 text-xs focus:bg-white focus:border-amber-500 focus:outline-none resize-none h-40"
                        />
                      </div>
                      <ImageUploadField
                        imageUrl={activeData.imageUrl}
                        onImageChange={(base64) => handleJointChange(selectedJointHall, "imageUrl", base64)}
                        onImageRemove={() => handleJointChange(selectedJointHall, "imageUrl", undefined)}
                        label={`إرفاق صورة توضيحية للقاعة رقم (${selectedJointHall}) لتوثيق الهلاكات اليومية أو حالة البيئة والدواجن`}
                        accentClass="amber"
                      />
                    </div>

                  </div>
                );
              })()}

              {/* Actions Footer */}
              {saveStatus && (
                <div className="w-full bg-emerald-600 text-white p-4 rounded-xl font-bold text-xs flex items-center justify-between shadow-lg animate-fade-in my-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-white shrink-0" />
                    <span>{saveStatus}</span>
                  </div>
                  <span className="text-[10px] bg-white/20 px-3 py-1 rounded-full font-black">تم الإرسال بنجاح ✓</span>
                </div>
              )}
              {saveError && (
                <div className="w-full bg-slate-900 border border-amber-500/50 text-white p-4 rounded-xl font-bold text-xs flex items-center justify-between shadow-lg animate-fade-in my-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0" />
                    <span>{saveError}</span>
                  </div>
                  <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-400/30 px-3 py-1 rounded-full font-black">تعذر الإرسال ❌</span>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-slate-100 pt-6">
                <span className="text-xs text-slate-400">
                  تأكد من تعبئة كافة الجداول والمجاميع لضمان دقة مؤشر الكفاءة الإنتاجية الموحد للإدارة.
                </span>

                <button
                  onClick={handleJointSubmit}
                  disabled={isSubmitting}
                  className="bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold px-8 py-3.5 rounded-xl flex items-center gap-2.5 transition-all shadow-md active:scale-95 text-xs"
                >
                  <Save className="h-4.5 w-4.5" />
                  <span>{isSubmitting ? "جاري الحفظ والإرسال..." : "تأكيد وإرسال السجل الإداري"}</span>
                </button>
              </div>
            </div>
          )}

          {/* 3. FEED MILL WORKER FORM */}
          {activeRole === "feed_worker" && (
            <div className="space-y-6 sm:space-y-8 animate-fade-in text-right">
              <div className="bg-sky-50/70 p-4 sm:p-5 rounded-2xl border border-sky-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h4 className="font-black text-sky-950 text-base">نموذج فني معمل ومستودعات العلف الموحد</h4>
                  <p className="text-xs text-sky-800/80 mt-1 font-medium">
                    تسجيل استهلاك العلف اليومي للمواد الـ 13 ومتابعة أرصدة الصوامع والمخزون المتبقي.
                  </p>
                </div>

              </div>

              {/* اختيار اسم العامل المسؤول - معطل الإدخال اليدوي العشوائي ويشترط الاختيار من القائمة */}
              <div className="bg-gradient-to-r from-sky-50/40 to-white p-4 sm:p-5 rounded-2xl border-2 border-sky-300/80 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-right flex-1 w-full">
                  <span className="text-[10px] text-sky-800 bg-sky-100 font-black px-2.5 py-1 rounded-full border border-sky-300">
                    إلزامي من الإدارة: اختيار الاسم من القائمة الرسمية حصراً *
                  </span>
                  <h4 className="font-bold text-slate-800 text-sm mt-1.5 flex items-center gap-1.5 justify-end">
                    <span>اسم العامل / الفني القائم بتسجيل التقرير</span>
                    <span>👤</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    يمنع النظام إرسال التقرير إلا باختيار اسم العامل المعتمد من القائمة (تم إلغاء الكتابة اليدوية لضمان دقة السجلات).
                  </p>
                </div>
                <div className="w-full sm:w-80 min-w-[280px]">
                  <select
                    value={feedWorkerName}
                    onChange={(e) => setFeedWorkerName(e.target.value)}
                    className="w-full bg-white border-2 border-sky-400 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-sky-500/30 cursor-pointer shadow-xs"
                  >
                    <option value="">-- اضغط هنا لاختيار اسمك من كادر العمل --</option>
                    {workersList.map(w => (
                      <option key={w.id} value={w.name}>
                        👤 {w.name} — ({w.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* علاجات العلف: تُسجل من بوابة الذرة والصويا بوحدات كجم أو طن */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between"><div><h5 className="font-black text-emerald-950 text-sm">علاجات العلف والإضافات</h5><p className="text-[10px] text-slate-500 mt-1">تُحفظ داخل مخزن العلف ولا تظهر في التقرير المشترك. استخدم كجم أو طن.</p></div><button type="button" onClick={() => setFeedInv(prev => ({ ...prev, feedTreatmentInventory: [...(prev.feedTreatmentInventory || []), { id: `feed-treatment-worker-${Date.now()}`, name: "", unit: "كجم", initialStock: 0, stock: 0, consumed: 0, details: "" }] }))} className="px-3 py-2 rounded-xl bg-emerald-700 text-white text-xs font-black">+ إضافة علاج علف</button></div>
                <div className="space-y-2">{(safeFeedInv.feedTreatmentInventory || []).map((item) => <div key={item.id} className="grid grid-cols-2 md:grid-cols-7 gap-2 items-end bg-white rounded-xl border border-emerald-100 p-3"><label className="text-[10px] font-bold">اسم المادة<input value={item.name} onChange={e => setFeedInv(prev => ({ ...prev, feedTreatmentInventory: (prev.feedTreatmentInventory || []).map(i => i.id === item.id ? { ...i, name: e.target.value } : i) }))} className="mt-1 w-full rounded-lg border p-2 text-xs" placeholder="مضاد تسمم" /></label><label className="text-[10px] font-bold">الوحدة<select value={item.unit} onChange={e => setFeedInv(prev => ({ ...prev, feedTreatmentInventory: (prev.feedTreatmentInventory || []).map(i => i.id === item.id ? { ...i, unit: e.target.value as FeedTreatmentInventoryItem["unit"] } : i) }))} className="mt-1 w-full rounded-lg border p-2 text-xs"><option value="كجم">كجم</option><option value="طن">طن</option></select></label><label className="text-[10px] font-bold">الرصيد الافتتاحي<input type="number" min="0" step="0.01" value={item.initialStock} onChange={e => setFeedInv(prev => ({ ...prev, feedTreatmentInventory: (prev.feedTreatmentInventory || []).map(i => i.id === item.id ? { ...i, initialStock: Math.max(0, Number(e.target.value) || 0) } : i) }))} className="mt-1 w-full rounded-lg border p-2 text-xs" /></label><label className="text-[10px] font-bold">المستهلك<input type="number" min="0" step="0.01" value={item.consumed} onChange={e => setFeedInv(prev => ({ ...prev, feedTreatmentInventory: (prev.feedTreatmentInventory || []).map(i => i.id === item.id ? { ...i, consumed: Math.max(0, Number(e.target.value) || 0) } : i) }))} className="mt-1 w-full rounded-lg border p-2 text-xs" /></label><div className="text-[10px] font-black text-emerald-800 bg-emerald-50 rounded-lg p-2 text-center">المتبقي<br />{Math.max(0, item.initialStock - item.consumed).toLocaleString()} {item.unit}</div><label className="text-[10px] font-bold">التفاصيل<input value={item.details || ""} onChange={e => setFeedInv(prev => ({ ...prev, feedTreatmentInventory: (prev.feedTreatmentInventory || []).map(i => i.id === item.id ? { ...i, details: e.target.value } : i) }))} className="mt-1 w-full rounded-lg border p-2 text-xs" /></label><button type="button" onClick={() => setFeedInv(prev => ({ ...prev, feedTreatmentInventory: (prev.feedTreatmentInventory || []).filter(i => i.id !== item.id) }))} className="p-2 text-rose-600 text-xs font-bold">حذف</button></div>)}</div>
              </div>

              {/* Silo Inventory balances and remaining */}
              {(() => {
                const fieldsConfig = [
                  { key: "corn" as const, label: "ذرة", color: "text-amber-700", siloField: "siloCornInitial" as const, totalUsed: totalCornUsed, remaining: remainingCorn, colorTheme: "bg-amber-500", limit: feedInv.siloCornInitial },
                  { key: "soya" as const, label: "صويا", color: "text-emerald-700", siloField: "siloSoyaInitial" as const, totalUsed: totalSoyaUsed, remaining: remainingSoya, colorTheme: "bg-emerald-500", limit: feedInv.siloSoyaInitial },
                  { key: "limestone" as const, label: "كلس / حجر جيري", color: "text-stone-700", siloField: "siloLimestoneInitial" as const, totalUsed: totalLimestoneUsed, remaining: remainingLimestone, colorTheme: "bg-stone-500", limit: initialLimestone },
                ];

                const cols = [
                  { key: "corn" as const, label: "ذرة", icon: "🌽", limitCheck: feedInv.siloCornInitial, step: 100 },
                  { key: "soya" as const, label: "صويا", icon: "🌱", limitCheck: feedInv.siloSoyaInitial, step: 50 },
                  { key: "bran" as const, label: "نخالة", icon: "🌾", step: 50 },
                  { key: "oil" as const, label: "زيت", icon: "🛢️", step: 10 },
                  { key: "premix" as const, label: "بريمكس", icon: "🧪", step: 10 },
                  { key: "limestone" as const, label: "كلس", icon: "🪨", step: 50 },
                  { key: "preActive" as const, label: "بري اكتف", icon: "⚡", step: 5 },
                  { key: "preGrowth" as const, label: "بري كروث", icon: "📈", step: 5 },
                  { key: "antiToxin" as const, label: "مضاد تسمم", icon: "🛡️", step: 5 },
                  { key: "antiPlus" as const, label: "مضاد++", icon: "➕", step: 5 },
                  { key: "lysine" as const, label: "لايسين", icon: "🧬", step: 5 },
                  { key: "selCage" as const, label: "سلكاج", icon: "🔒", step: 5 },
                  { key: "mcp" as const, label: "MCP", icon: "🏷️", step: 5 },
                ];

                // Calculate columns sums with safe usages array
                const usagesList = Array.isArray(safeFeedInv?.usages) ? safeFeedInv.usages : [];
                const sums = cols.reduce((acc, c) => {
                  acc[c.key] = usagesList.reduce((s, row) => s + (Number(row?.[c.key]) || 0), 0);
                  return acc;
                }, {} as Record<string, number>);

                const currentDayUsage = usagesList.find(u => u.day === selectedFeedDay) || usagesList[0];
                const dailyTotal = cols.reduce((sum, c) => sum + (currentDayUsage ? (Number(currentDayUsage[c.key]) || 0) : 0), 0);

                return (
                  <div className="space-y-6">
                    {/* Silo Inventory Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {fieldsConfig.map((silo) => (
                        <div key={silo.key} className="bg-white border border-slate-200/80 shadow-xs p-4 sm:p-5 rounded-2xl text-right space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-slate-800">مخزون صومعة {silo.label}</span>
                            <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${silo.remaining < 5000 ? "bg-red-100 text-red-800 animate-pulse" : "bg-emerald-100 text-emerald-800"}`}>
                              {silo.remaining < 5000 ? "رصيد منخفض وحرج!" : "رصيد آمن"}
                            </span>
                          </div>

                          <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden flex">
                            <div
                              className={`h-full transition-all duration-500 ${silo.remaining < 5000 ? "bg-red-500" : silo.colorTheme}`}
                              style={{ width: `${Math.min(100, Math.max(0, (silo.remaining / (silo.limit || 1)) * 100))}%` }}
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-3 text-xs">
                            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                              <span className="text-[10px] text-slate-500 font-bold block mb-1">رصيد أول الشهر</span>
                              <input
                                type="number"
                                inputMode="numeric"
                                value={feedInv[silo.siloField] !== undefined ? feedInv[silo.siloField] : (silo.siloField === "siloLimestoneInitial" ? 15000 : 0)}
                                onFocus={(e) => e.target.select()}
                                onChange={(e) => handleSiloChange(silo.siloField, e.target.value)}
                                placeholder="0"
                                className="font-mono font-black text-slate-900 text-sm bg-white px-2 py-1 rounded-lg border border-slate-200 focus:outline-none focus:border-sky-500 w-full text-center"
                              />
                            </div>
                            <div className="bg-emerald-50/60 p-2.5 rounded-xl border border-emerald-200/60 text-center flex flex-col justify-center">
                              <span className="text-[10px] text-emerald-800 font-bold block mb-0.5">المتبقي الحالي</span>
                              <strong className={`font-mono text-sm sm:text-base font-black ${silo.remaining < 5000 ? "text-red-600" : "text-emerald-700"}`}>
                                {silo.remaining.toLocaleString()} كجم
                              </strong>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* =========================================================
                        VIEW MODE 1: MOBILE TOUCH-FRIENDLY CARD VIEW (Default)
                       ========================================================= */}
                    {portalViewMode === "mobile" ? (
                      <div className="space-y-6">
                        
                        {/* Day Selector Navigation Bar */}
                        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setSelectedFeedDay(prev => Math.max(1, prev - 1))}
                                disabled={selectedFeedDay <= 1}
                                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-30 rounded-xl text-xs font-bold text-slate-700 transition-all active:scale-95 flex items-center gap-1"
                              >
                                <span>▶ اليوم السابق</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedFeedDay(prev => Math.min(31, prev + 1))}
                                disabled={selectedFeedDay >= 31}
                                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-30 rounded-xl text-xs font-bold text-slate-700 transition-all active:scale-95 flex items-center gap-1"
                              >
                                <span>اليوم التالي ◀</span>
                              </button>
                            </div>

                            <div className="bg-sky-50 px-3.5 py-1.5 rounded-xl border border-sky-200 text-center">
                              <span className="text-[11px] font-black text-sky-950">
                                📅 تسجيل يوم ({selectedFeedDay}) من شهر {feedInv.monthName}
                              </span>
                            </div>
                          </div>

                          {/* Quick Day Chips Slider */}
                          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
                            {feedInv.usages.map((u) => {
                              const hasData = cols.some(c => (u[c.key] || 0) > 0);
                              const isSelected = u.day === selectedFeedDay;
                              return (
                                <button
                                  key={u.day}
                                  type="button"
                                  onClick={() => setSelectedFeedDay(u.day)}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all ${
                                    isSelected
                                      ? "bg-sky-600 text-white shadow-xs scale-105"
                                      : hasData
                                      ? "bg-sky-50 text-sky-900 border border-sky-200 hover:bg-sky-100"
                                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                  }`}
                                >
                                  يوم {u.day}
                                  {hasData && !isSelected && <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1"></span>}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Selected Day Ingredients Grid Card */}
                        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-5 space-y-4">
                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full bg-sky-500"></span>
                              <h5 className="font-black text-slate-900 text-sm">
                                كميات خلطة العلف المستهلكة في (يوم {selectedFeedDay})
                              </h5>
                            </div>
                            <div className="bg-sky-100/70 border border-sky-300 px-3.5 py-1 rounded-xl text-sky-950 font-black text-xs">
                              مجموع خلطة اليوم: {dailyTotal.toLocaleString()} كجم
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {cols.map((c) => {
                              const val = currentDayUsage ? (currentDayUsage[c.key] || 0) : 0;
                              return (
                                <div key={c.key} className="bg-slate-50/70 p-3 rounded-xl border border-slate-200/80 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                                      <span>{c.icon}</span>
                                      <span>{c.label}</span>
                                    </span>
                                    <span className="text-[10px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                                      كجم
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleFeedCellChange(selectedFeedDay, c.key, Math.max(0, val - (c.step || 10)))}
                                      className="w-10 h-10 flex items-center justify-center bg-white border border-slate-200 rounded-xl text-slate-700 font-black text-sm active:bg-slate-200"
                                    >
                                      -{c.step || 10}
                                    </button>
                                    <input
                                      type="number"
                                      inputMode="numeric"
                                      value={val || ""}
                                      onFocus={(e) => e.target.select()}
                                      onChange={(e) => handleFeedCellChange(selectedFeedDay, c.key, parseFloat(e.target.value) || 0)}
                                      placeholder="0"
                                      className="w-full text-center py-2 bg-white border border-slate-200 rounded-xl font-mono font-black text-slate-900 text-sm focus:border-sky-500 focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleFeedCellChange(selectedFeedDay, c.key, val + (c.step || 10))}
                                      className="w-10 h-10 flex items-center justify-center bg-white border border-slate-200 rounded-xl text-slate-700 font-black text-sm active:bg-slate-200"
                                    >
                                      +{c.step || 10}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Monthly Rollup Summary Card */}
                        <div className="bg-sky-50/60 rounded-2xl border border-sky-200/80 shadow-xs p-4 sm:p-5 space-y-3">
                          <div className="flex items-center justify-between">
                            <h5 className="font-black text-sky-950 text-xs flex items-center gap-1.5">
                              <span>📊 ملخص إجمالي الاستهلاك الشهري التراكمي (31 يوماً)</span>
                            </h5>
                            <span className="text-[10px] text-sky-800 font-bold">يتم التحديث تلقائياً</span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                            {cols.map((c) => {
                              const total = sums[c.key];
                              const isOverLimit = c.limitCheck !== undefined && total > c.limitCheck;
                              return (
                                <div key={c.key} className={`p-2.5 rounded-xl border text-center ${isOverLimit ? 'bg-rose-100 border-rose-300 text-rose-900' : 'bg-white border-sky-100 text-slate-800'}`}>
                                  <span className="text-[10px] font-bold text-slate-500 block mb-0.5">{c.label}</span>
                                  <strong className="text-xs sm:text-sm font-mono font-black block">{total.toLocaleString()}</strong>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                      </div>
                    ) : (
                      /* =========================================================
                          VIEW MODE 2: DESKTOP TABLE VIEW
                         ========================================================= */
                      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
                        <div className="flex items-center justify-between">
                          <h5 className="font-bold text-sky-950 text-sm border-r-4 border-sky-500 pr-3">
                            جدول الاستهلاك التفصيلي اليومي للمواد الـ 13 لشهر: {feedInv.monthName}
                          </h5>
                          <span className="text-xs text-slate-400">مرر أفقياً لتعديل كافة الحقول</span>
                        </div>

                        <div className="overflow-x-auto border border-slate-100 rounded-xl">
                          <table className="w-full min-w-[1250px] border-collapse text-xs text-center">
                            <thead>
                              <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                                <th className="p-3 border border-slate-100 sticky right-0 bg-slate-50 z-10 w-16">اليوم</th>
                                {cols.map((c) => (
                                  <th key={c.key} className="p-3 border border-slate-100 font-bold text-[11px] text-slate-700">
                                    {c.label}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                              {feedInv.usages.map((row) => (
                                <tr key={row.day} className="hover:bg-slate-50/50 transition-colors">
                                  <td className="p-2 border border-slate-100 sticky right-0 bg-white font-bold text-slate-500 z-10 shadow-sm w-16">
                                    يوم {row.day}
                                  </td>
                                  {cols.map((c) => (
                                    <td key={c.key} className="p-1 border border-slate-100">
                                      <input
                                        type="number"
                                        value={row[c.key]}
                                        onFocus={(e) => e.target.select()}
                                        onChange={(e) => handleFeedCellChange(row.day, c.key, parseFloat(e.target.value) || 0)}
                                        placeholder="0"
                                        className="w-16 text-center font-bold bg-white border border-slate-100 rounded-lg py-1 text-slate-800 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                                      />
                                    </td>
                                  ))}
                                </tr>
                              ))}

                              {/* Sum Row */}
                              <tr className="bg-slate-100 font-bold text-slate-900">
                                <td className="p-3 border border-slate-100 sticky right-0 bg-slate-100 z-10 font-black">الإجمالي</td>
                                {cols.map((c) => {
                                  const total = sums[c.key];
                                  const isOverLimit = c.limitCheck !== undefined && total > c.limitCheck;
                                  return (
                                    <td
                                      key={c.key}
                                      className={`p-3 border border-slate-100 font-black text-center ${
                                        isOverLimit ? "bg-rose-100 text-rose-800 animate-pulse" : "text-sky-950"
                                      }`}
                                    >
                                      {total.toLocaleString()}
                                    </td>
                                  );
                                })}
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* ملاحظات وتوثيق الأعلاف */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-3 text-right">
                  <h5 className="font-bold text-slate-800 text-xs flex items-center gap-2">
                    <span className="w-1.5 h-3 bg-sky-500 rounded-full"></span>
                    <span>ملاحظات فني معمل ومخزن الأعلاف</span>
                  </h5>
                  <textarea
                    rows={4}
                    value={feedInv.notes || ""}
                    onChange={(e) => setFeedInv(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="اكتب هنا أي ملاحظات إضافية حول جودة الذرة والصويا، أو حالة صوامع خلط العلف ومخزون المواد المضافة اليوم..."
                    className="w-full bg-slate-50/50 border border-slate-200/80 rounded-xl p-3 text-xs focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all text-right resize-none placeholder:text-slate-400 font-semibold text-slate-800 h-40"
                  />
                </div>
                <ImageUploadField
                  imageUrl={feedInv.imageUrl}
                  onImageChange={(base64) => setFeedInv(prev => ({ ...prev, imageUrl: base64 }))}
                  onImageRemove={() => setFeedInv(prev => ({ ...prev, imageUrl: undefined }))}
                  label="إرفاق صورة توضيحية لمعمل ومستودع العلف أو حالة الذرة والصويا اليوم"
                  accentClass="sky"
                />
              </div>

              {/* Actions */}
              {saveStatus && (
                <div className="w-full bg-emerald-600 text-white p-4 rounded-xl font-bold text-xs flex items-center justify-between shadow-lg animate-fade-in my-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-white shrink-0" />
                    <span>{saveStatus}</span>
                  </div>
                  <span className="text-[10px] bg-white/20 px-3 py-1 rounded-full font-black">تم الإرسال بنجاح ✓</span>
                </div>
              )}
              {saveError && (
                <div className="w-full bg-slate-900 border border-amber-500/50 text-white p-4 rounded-xl font-bold text-xs flex items-center justify-between shadow-lg animate-fade-in my-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0" />
                    <span>{saveError}</span>
                  </div>
                  <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-400/30 px-3 py-1 rounded-full font-black">تعذر الإرسال ❌</span>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-slate-100 pt-6">
                <span className="text-xs text-slate-400">
                  يرجى تدوين وحفظ التقرير الشهري بشكل مستمر، حيث يحتسب النظام معدلات النفاذ تلقائياً للإدارة الموحدة.
                </span>

                <button
                  onClick={handleFeedSubmit}
                  disabled={isSubmitting}
                  className="bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold px-8 py-3.5 rounded-xl flex items-center gap-2.5 transition-all shadow-md active:scale-95 text-xs"
                >
                  <Save className="h-4.5 w-4.5" />
                  <span>{isSubmitting ? "جاري الإرسال للإدارة..." : "تأكيد وحفظ تقرير الأعلاف الموحد"}</span>
                </button>
              </div>
            </div>
          )}

          {/* Success / Save toast alert */}
          {saveStatus && (
            <div className="fixed top-4 left-4 right-4 md:left-auto md:right-4 md:max-w-md z-50 bg-emerald-50 border border-emerald-200/60 p-4 rounded-xl flex items-center justify-between text-emerald-950 animate-bounce shadow-xl text-right">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
                <span className="text-xs font-black">{saveStatus}</span>
              </div>
              <span className="text-[10px] text-emerald-600 font-bold shrink-0 bg-emerald-100/50 px-2 py-0.5 rounded-full">تحديث فوري نشط</span>
            </div>
          )}

          {/* Failure / Error toast alert */}
          {saveError && (
            <div className="fixed top-4 left-4 right-4 md:left-auto md:right-4 md:max-w-md z-50 bg-slate-900/95 border border-amber-500/60 p-4 rounded-xl flex items-center justify-between text-white shadow-xl text-right">
              <div className="flex items-center gap-2 text-right">
                <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0" />
                <span className="text-xs font-black">{saveError}</span>
              </div>
              <span className="text-[10px] text-amber-300 font-bold shrink-0 bg-amber-500/20 px-2 py-0.5 rounded-full">تنبيه الإرسال</span>
            </div>
          )}

        </div>
      )}




    </div>
  );
});

export default WorkerPortals;
