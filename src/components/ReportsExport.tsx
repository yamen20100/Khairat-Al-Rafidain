import React, { useState } from "react";
import { User } from "firebase/auth";
import { formatEggsToCartons } from "../types";
import { 
  FileSpreadsheet, 
  Calendar, 
  Egg, 
  Bird, 
  Wheat, 
  Sparkles,
  Download,
  CheckCircle,
  FileText,
  Layers,
  Loader2
} from "lucide-react";
import {
  exportEggDailyExcel,
  exportEggWeeklyExcel,
  exportEggMonthlyExcel,
  exportFeedDailyExcel,
  exportFeedWeeklyExcel,
  exportFeedMonthlyExcel,
  exportBirdsDailyExcel,
  exportBirdsWeeklyExcel,
  exportBirdsMonthlyExcel,
  exportUnifiedDailyExcel,
  exportUnifiedWeeklyExcel,
  exportUnifiedMonthlyExcel,
} from "../lib/excelExport";
import { SheetsSyncHub } from "./SheetsSyncHub";
import { useResponsive } from "../lib/hooks/useResponsive";
import { KhairatFolderHub } from "./KhairatFolderHub";

interface ReportsExportProps {
  eggSorting: any;
  joint1: any;
  joint2: any;
  feedInv: any;
  user: User | null;
  token: string | null;
  onLogin: () => void;
  onBypassLogin?: (customToken?: string, customEmail?: string) => void;
  isSyncing: boolean;
  onSync: (customTitle?: string) => Promise<string | null>;
  sheetUrl: string | null;
  lastSynced: string | null;
  authError?: string | null;
  allReports?: any[];
  currentDate?: string;
}

export const ReportsExport: React.FC<ReportsExportProps> = ({
  eggSorting,
  joint1,
  joint2,
  feedInv,
  user,
  token,
  onLogin,
  onBypassLogin,
  isSyncing,
  onSync,
  sheetUrl,
  lastSynced,
  authError,
  allReports,
  currentDate,
}) => {
  const { isMobile, isLandscape } = useResponsive();
  const [activeExportKey, setActiveExportKey] = useState<string | null>(null);

  const runExportWithFeedback = async (key: string, fn: () => Promise<any>) => {
    try {
      setActiveExportKey(key);
      await fn();
    } catch (err) {
      console.error("Export error:", err);
    } finally {
      setActiveExportKey(null);
    }
  };
  // Compute total egg production dynamically across grade totals, floor sorting rows, and joint reports
  const getEggTotal = () => {
    if (!eggSorting && !joint1 && !joint2) return 0;
    
    const gradeSum =
      (eggSorting?.hall1_grades?.jumbo || 0) +
      (eggSorting?.hall1_grades?.large || 0) +
      (eggSorting?.hall1_grades?.medium || 0) +
      (eggSorting?.hall1_grades?.small || 0) +
      (eggSorting?.hall2_grades?.jumbo || 0) +
      (eggSorting?.hall2_grades?.large || 0) +
      (eggSorting?.hall2_grades?.medium || 0) +
      (eggSorting?.hall2_grades?.small || 0);

    const floorSum1 = (eggSorting?.hall1 || []).reduce(
      (sum: number, row: any) =>
        sum + (row.red || 0) + (row.pale || 0) + (row.rough || 0) + (row.broken || 0) + (row.dirty || 0) + (row.damaged || 0),
      0
    );
    const floorSum2 = (eggSorting?.hall2 || []).reduce(
      (sum: number, row: any) =>
        sum + (row.red || 0) + (row.pale || 0) + (row.rough || 0) + (row.broken || 0) + (row.dirty || 0) + (row.damaged || 0),
      0
    );

    const jointSum1 =
      joint1?.eggTotal ||
      (joint1?.eggRed || 0) +
        (joint1?.eggDirty || 0) +
        (joint1?.eggRough || 0) +
        (joint1?.eggPale || 0) +
        (joint1?.eggBroken || 0) +
        (joint1?.eggDamaged || 0);

    const jointSum2 =
      joint2?.eggTotal ||
      (joint2?.eggRed || 0) +
        (joint2?.eggDirty || 0) +
        (joint2?.eggRough || 0) +
        (joint2?.eggPale || 0) +
        (joint2?.eggBroken || 0) +
        (joint2?.eggDamaged || 0);

    return Math.max(gradeSum, floorSum1 + floorSum2, jointSum1 + jointSum2);
  };

  const totalEggCount = getEggTotal();
  const activeDateStr = eggSorting?.date || joint1?.date || joint2?.date || "اليوم";
  const totalDeaths = (joint1?.deaths || 0) + (joint2?.deaths || 0);
  const siloCount = Object.keys(feedInv?.silos || {}).length || 13;

  return (
    <div className="space-y-3.5 animate-fade-in text-right" style={{ direction: "rtl" }}>
      
      {/* Top Professional Header for Reports */}
      <div className="bg-gradient-to-l from-amber-700 via-amber-800 to-orange-950 rounded-2xl p-4 text-white shadow-lg border border-amber-600/30 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl -translate-x-12 -translate-y-12"></div>
        <div className="absolute bottom-0 right-0 w-80 h-80 bg-orange-500/10 rounded-full blur-3xl translate-x-16 translate-y-16"></div>
        
        <div className="relative z-10 space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-200 bg-amber-900/60 px-3 py-1 rounded-full border border-amber-700/40">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span>نظام التقارير الإدارية الملونة والموثقة</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black tracking-tight">بوابة تصدير وتخريج التقارير التفصيلية الملونة</h2>
        </div>
      </div>

      {/* Master Khairat Al-Rafidain Files & Reports Hub */}
      <KhairatFolderHub />

      {/* Grid of the 3 main departments */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        
        {/* Department 1: Egg Sorting */}
        <div className="bg-white rounded-2xl border border-amber-100 shadow-xs hover:shadow-sm transition-all p-3.5 sm:p-4 flex flex-col justify-between space-y-3.5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-50/50 rounded-bl-full -z-0"></div>
          <div className="space-y-4 relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-[10px] bg-amber-50 text-amber-800 px-3 py-1 rounded-full font-bold border border-amber-150">
                القسم الأول (الإنتاج)
              </span>
              <div className="p-3 bg-amber-500/10 text-amber-600 rounded-2xl">
                <Egg className="h-6 w-6" />
              </div>
            </div>
            
            <div className="space-y-1">
              <h3 className="text-base font-black text-slate-800">معمل فرز وتعبئة البيض</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                تقارير إنتاجية الطوابق للقاعتين الأولى والثانية ببيانات تفصيلية للدرجات الممتازة والشاحبة والكسر والتالف والمتسخ ومطابقتها الفورية مع المخزون والكراتين.
              </p>
            </div>

            <div className="bg-amber-50/40 rounded-2xl p-4 border border-amber-100/60 space-y-2 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span className="font-mono text-slate-700 font-bold">{activeDateStr}</span>
                <span>تاريخ التقرير النشط:</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-amber-800 text-left">
                  {formatEggsToCartons(totalEggCount)}
                  <span className="block text-[10px] text-slate-400 font-normal mt-0.5">
                    ({totalEggCount.toLocaleString()} بيضة)
                  </span>
                </span>
                <span>الإنتاج الإجمالي:</span>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-4 border-t border-slate-50 relative z-10">
            <button
              onClick={() => runExportWithFeedback("egg_daily", () => exportEggDailyExcel(eggSorting))}
              disabled={!!activeExportKey}
              aria-label="تصدير التقرير اليومي الملون لمعمل فرز وتعبئة البيض بتنسيق إكسل"
              className="w-full py-3 min-h-[44px] touch-manipulation bg-gradient-to-l from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 disabled:opacity-60 text-white font-bold rounded-2xl text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-sm shadow-amber-600/10 active:scale-[0.98] cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {activeExportKey === "egg_daily" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />}
              <span>تصدير التقرير اليومي الملون 📊</span>
            </button>
            <button
              onClick={() => runExportWithFeedback("egg_weekly", () => exportEggWeeklyExcel(eggSorting))}
              disabled={!!activeExportKey}
              aria-label="تصدير التقرير الأسبوعي لمعمل فرز وتعبئة البيض بتنسيق إكسل"
              className="w-full py-3 min-h-[44px] touch-manipulation bg-amber-50 hover:bg-amber-100 disabled:opacity-60 text-amber-900 border border-amber-300 font-bold rounded-2xl text-xs sm:text-sm transition-all flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-xs"
            >
              {activeExportKey === "egg_weekly" ? <Loader2 className="h-4 w-4 animate-spin text-amber-700" /> : <FileText className="h-4 w-4 text-amber-700" aria-hidden="true" />}
              <span>{activeExportKey === "egg_weekly" ? "جاري مزامنة 7 أيام..." : "تصدير التقرير الأسبوعي (7 أيام مزامنة) 📈"}</span>
            </button>
            <button
              onClick={() => runExportWithFeedback("egg_monthly", () => exportEggMonthlyExcel(eggSorting))}
              disabled={!!activeExportKey}
              aria-label="تصدير السجل الشهري التراكمي لمعمل فرز البيض بتنسيق إكسل"
              className="w-full py-3 min-h-[44px] touch-manipulation bg-white hover:bg-amber-50/50 disabled:opacity-60 text-amber-700 border border-amber-200 hover:border-amber-300 font-bold rounded-2xl text-xs sm:text-sm transition-all flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {activeExportKey === "egg_monthly" ? <Loader2 className="h-4 w-4 animate-spin text-amber-700" /> : <Calendar className="h-4 w-4" aria-hidden="true" />}
              <span>{activeExportKey === "egg_monthly" ? "جاري مزامنة الشهر..." : "تصدير السجل الشهري التراكمي 📅"}</span>
            </button>
          </div>
        </div>

        {/* Department 2: Poultry Joint Report */}
        <div className="bg-white rounded-3xl border border-amber-100 shadow-sm hover:shadow-md transition-all p-5 sm:p-6 flex flex-col justify-between space-y-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-orange-50/50 rounded-bl-full -z-0"></div>
          <div className="space-y-4 relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-[10px] bg-orange-50 text-orange-800 px-3 py-1 rounded-full font-bold border border-orange-150">
                القسم الثاني (الرعاية والصحة)
              </span>
              <div className="p-3 bg-orange-500/10 text-orange-600 rounded-2xl">
                <Bird className="h-6 w-6" aria-hidden="true" />
              </div>
            </div>
            
            <div className="space-y-1">
              <h3 className="text-base font-black text-slate-800">حركة الطيور وصحة القطيع</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                تقارير الرعاية الكاملة التي ترصد مستويات النفوق والهلاكات، ومعدلات استهلاك الطيور للأعلاف والمياه وقياسات درجات الحرارة والرطوبة والتهوية بالقاعات.
              </p>
            </div>

            <div className="bg-orange-50/40 rounded-2xl p-4 border border-orange-100/60 space-y-2 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span className="font-mono text-slate-700 font-bold">{activeDateStr}</span>
                <span>تاريخ المتابعة:</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-orange-700">{totalDeaths.toLocaleString()} طير</span>
                <span>إجمالي الهلاكات اليوم:</span>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-4 border-t border-slate-50 relative z-10">
            <button
              onClick={() => runExportWithFeedback("birds_daily", () => exportBirdsDailyExcel(joint1, joint2, activeDateStr))}
              disabled={!!activeExportKey}
              aria-label="تصدير التقرير اليومي الملون لحركة الطيور وصحة القطيع بتنسيق إكسل"
              className="w-full py-3 min-h-[44px] touch-manipulation bg-gradient-to-l from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 disabled:opacity-60 text-white font-bold rounded-2xl text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-sm shadow-orange-600/10 active:scale-[0.98] cursor-pointer focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              {activeExportKey === "birds_daily" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />}
              <span>تصدير التقرير اليومي الملون 📊</span>
            </button>
            <button
              onClick={() => runExportWithFeedback("birds_weekly", () => exportBirdsWeeklyExcel(joint1, joint2, activeDateStr))}
              disabled={!!activeExportKey}
              aria-label="تصدير التقرير الأسبوعي الشامل لحركة الطيور وصحة القطيع بتنسيق إكسل"
              className="w-full py-3 min-h-[44px] touch-manipulation bg-orange-50 hover:bg-orange-100 disabled:opacity-60 text-orange-900 border border-orange-300 font-bold rounded-2xl text-xs sm:text-sm transition-all flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer focus:outline-none focus:ring-2 focus:ring-orange-500 shadow-xs"
            >
              {activeExportKey === "birds_weekly" ? <Loader2 className="h-4 w-4 animate-spin text-orange-700" /> : <FileText className="h-4 w-4 text-orange-700" aria-hidden="true" />}
              <span>{activeExportKey === "birds_weekly" ? "جاري مزامنة 7 أيام..." : "تصدير التقرير الأسبوعي (7 أيام مزامنة) 📈"}</span>
            </button>
            <button
              onClick={() => runExportWithFeedback("birds_monthly", () => exportBirdsMonthlyExcel(joint1, joint2, activeDateStr))}
              disabled={!!activeExportKey}
              aria-label="تصدير السجل الشهري التراكمي لحركة الطيور بتنسيق إكسل"
              className="w-full py-3 min-h-[44px] touch-manipulation bg-white hover:bg-orange-50/50 disabled:opacity-60 text-orange-700 border border-orange-200 hover:border-orange-300 font-bold rounded-2xl text-xs sm:text-sm transition-all flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              {activeExportKey === "birds_monthly" ? <Loader2 className="h-4 w-4 animate-spin text-orange-700" /> : <Calendar className="h-4 w-4" aria-hidden="true" />}
              <span>{activeExportKey === "birds_monthly" ? "جاري مزامنة الشهر..." : "تصدير السجل الشهري التراكمي 📅"}</span>
            </button>
          </div>
        </div>

        {/* Department 3: Feed Inventory */}
        <div className="bg-white rounded-3xl border border-amber-100 shadow-sm hover:shadow-md transition-all p-5 sm:p-6 flex flex-col justify-between space-y-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-yellow-50/50 rounded-bl-full -z-0"></div>
          <div className="space-y-4 relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-[10px] bg-yellow-50 text-yellow-800 px-3 py-1 rounded-full font-bold border border-yellow-150">
                القسم الثالث (المخزون والتموين)
              </span>
              <div className="p-3 bg-yellow-500/10 text-yellow-600 rounded-2xl">
                <Wheat className="h-6 w-6" aria-hidden="true" />
              </div>
            </div>
            
            <div className="space-y-1">
              <h3 className="text-base font-black text-slate-800">معمل الأعلاف والصوامع</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                تقارير صوامع ومستودعات المكونات الـ 13 مادة مضافة والذرة والصويا مع الرصيد الأولي، الصادر اليومي، وحساب المتبقي الفعلي لضمان استقرار سلاسل التوريد.
              </p>
            </div>

            <div className="bg-yellow-50/40 rounded-2xl p-4 border border-yellow-100/60 space-y-2 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span className="font-mono text-slate-700 font-bold">{feedInv?.monthName || "الشهر الحالي"}</span>
                <span>دورة التموين الحالية:</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-yellow-700">{siloCount} صوامع رئيسية</span>
                <span>المتابعة والمخازن:</span>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-4 border-t border-slate-50 relative z-10">
            <button
              onClick={() => runExportWithFeedback("feed_daily", () => exportFeedDailyExcel(feedInv, activeDateStr))}
              disabled={!!activeExportKey}
              aria-label="تصدير التقرير اليومي الملون لمعمل الأعلاف والصوامع بتنسيق إكسل"
              className="w-full py-3 min-h-[44px] touch-manipulation bg-gradient-to-l from-yellow-600 to-yellow-700 hover:from-yellow-700 hover:to-yellow-800 disabled:opacity-60 text-white font-bold rounded-2xl text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-sm shadow-yellow-600/10 active:scale-[0.98] cursor-pointer focus:outline-none focus:ring-2 focus:ring-yellow-500"
            >
              {activeExportKey === "feed_daily" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />}
              <span>تصدير التقرير اليومي الملون 📊</span>
            </button>
            <button
              onClick={() => runExportWithFeedback("feed_weekly", () => exportFeedWeeklyExcel(feedInv, activeDateStr))}
              disabled={!!activeExportKey}
              aria-label="تصدير التقرير الأسبوعي لمعمل الأعلاف والصوامع بتنسيق إكسل"
              className="w-full py-3 min-h-[44px] touch-manipulation bg-yellow-50 hover:bg-yellow-100 disabled:opacity-60 text-yellow-900 border border-yellow-300 font-bold rounded-2xl text-xs sm:text-sm transition-all flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer focus:outline-none focus:ring-2 focus:ring-yellow-500 shadow-xs"
            >
              {activeExportKey === "feed_weekly" ? <Loader2 className="h-4 w-4 animate-spin text-yellow-700" /> : <FileText className="h-4 w-4 text-yellow-700" aria-hidden="true" />}
              <span>{activeExportKey === "feed_weekly" ? "جاري مزامنة 7 أيام..." : "تصدير التقرير الأسبوعي (7 أيام) 📈"}</span>
            </button>
            <button
              onClick={() => runExportWithFeedback("feed_monthly", () => exportFeedMonthlyExcel(feedInv))}
              disabled={!!activeExportKey}
              aria-label="تصدير السجل الشهري التراكمي لمعمل الأعلاف بتنسيق إكسل"
              className="w-full py-3 min-h-[44px] touch-manipulation bg-white hover:bg-yellow-50/50 disabled:opacity-60 text-yellow-700 border border-yellow-200 hover:border-yellow-300 font-bold rounded-2xl text-xs sm:text-sm transition-all flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer focus:outline-none focus:ring-2 focus:ring-yellow-500"
            >
              {activeExportKey === "feed_monthly" ? <Loader2 className="h-4 w-4 animate-spin text-yellow-700" /> : <Calendar className="h-4 w-4" aria-hidden="true" />}
              <span>{activeExportKey === "feed_monthly" ? "جاري مزامنة الشهر..." : "تصدير السجل الشهري التراكمي 📅"}</span>
            </button>
          </div>
        </div>

        {/* Master Department 4: Unified Overall Farm Reports */}
        <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white rounded-3xl border border-indigo-500/20 shadow-md hover:shadow-lg transition-all p-5 sm:p-6 flex flex-col justify-between space-y-6 relative overflow-hidden md:col-span-2 lg:col-span-3">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-bl-full -z-0"></div>
          <div className="space-y-4 relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-[11px] bg-indigo-500/20 text-indigo-200 px-3 py-1 rounded-full font-bold border border-indigo-400/30">
                التقرير التنفيذي الموحد (البيض + الطيور + الأعلاف)
              </span>
              <div className="p-3 bg-indigo-500/20 text-indigo-300 rounded-2xl">
                <Layers className="h-6 w-6" aria-hidden="true" />
              </div>
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-black text-white">التقرير الموحد الشامل لكافة قطاعات المزرعة</h3>
              <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
                سحب وتجميع موحد فوري وشامل لجميع سجلات الإنتاج اليومية، حركة وهلاكات القاعتين، استهلاك الأعلاف والمياه، مع حسابات مؤشرات الكفاءة التراكمية في ملف Excel واحد متناسق.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-center">
                <span className="block text-[11px] text-slate-400">إنتاج البيض</span>
                <span className="text-sm font-bold text-amber-300">{formatEggsToCartons(totalEggCount)}</span>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-center">
                <span className="block text-[11px] text-slate-400">هلاكات القاعتين</span>
                <span className="text-sm font-bold text-rose-300">{totalDeaths} طير</span>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-center">
                <span className="block text-[11px] text-slate-400">تاريخ المزامنة</span>
                <span className="text-sm font-bold text-indigo-300">{activeDateStr}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-white/10 relative z-10">
            <button
              onClick={() => runExportWithFeedback("unified_daily", () => exportUnifiedDailyExcel(joint1, joint2, eggSorting, activeDateStr))}
              disabled={!!activeExportKey}
              aria-label="تصدير التقرير الموحد اليومي"
              className="py-3 px-4 min-h-[44px] touch-manipulation bg-gradient-to-l from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 disabled:opacity-60 text-white font-bold rounded-2xl text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              {activeExportKey === "unified_daily" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />}
              <span>تصدير الموحد اليومي 📊</span>
            </button>
            <button
              onClick={() => runExportWithFeedback("unified_weekly", () => exportUnifiedWeeklyExcel(joint1, joint2, eggSorting, activeDateStr))}
              disabled={!!activeExportKey}
              aria-label="تصدير التقرير الموحد الأسبوعي (7 أيام)"
              className="py-3 px-4 min-h-[44px] touch-manipulation bg-gradient-to-l from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 disabled:opacity-60 text-white font-bold rounded-2xl text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              {activeExportKey === "unified_weekly" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
              <span>{activeExportKey === "unified_weekly" ? "جاري مزامنة 7 أيام..." : "الموحد الأسبوعي (7 أيام مزامنة) 📈"}</span>
            </button>
            <button
              onClick={() => runExportWithFeedback("unified_monthly", () => exportUnifiedMonthlyExcel(joint1, joint2, eggSorting, activeDateStr))}
              disabled={!!activeExportKey}
              aria-label="تصدير التقرير الموحد الشهري (30 يوماً)"
              className="py-3 px-4 min-h-[44px] touch-manipulation bg-gradient-to-l from-amber-600 to-orange-700 hover:from-amber-500 hover:to-orange-600 disabled:opacity-60 text-white font-bold rounded-2xl text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              {activeExportKey === "unified_monthly" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calendar className="h-4 w-4" />}
              <span>{activeExportKey === "unified_monthly" ? "جاري مزامنة 30 يوماً..." : "الموحد الشهري التراكمي (30 يوماً) 📅"}</span>
            </button>
          </div>
        </div>

      </div>

      {/* Google Workspace Integration */}
      {/* 
      <SheetsSyncHub
        user={user}
        token={token}
        onLogin={onLogin}
        onBypassLogin={onBypassLogin}
        isSyncing={isSyncing}
        onSync={onSync}
        sheetUrl={sheetUrl}
        lastSynced={lastSynced}
        eggSorting={eggSorting}
        joint1={joint1}
        joint2={joint2}
        feedInv={feedInv}
        authError={authError}
      />
      */}

      {/* Interactive visual helper box */}
      <div className="bg-slate-50 border border-slate-200 p-6 rounded-3xl flex flex-col md:flex-row items-center gap-5">
        <div className="p-3 bg-amber-500 text-white rounded-2xl shadow-md shrink-0">
          <Download className="h-6 w-6" />
        </div>
        <div className="space-y-1.5 text-right flex-grow">
          <h4 className="font-black text-sm text-slate-800 flex items-center justify-end gap-1.5">
            <span>💡 نصائح حول التقارير المصدرة والطباعة الملونة</span>
          </h4>
          <p className="text-xs text-slate-500 leading-relaxed">
            تمت برمجة ملفات Excel المنتجة لتكون <strong>ملونة ومتناغمة بصرياً بنظام ألوان متكامل</strong>. تحتوي هذه الملفات على ترويسة وهوامش معدة مسبقاً للطباعة المباشرة على أوراق قياس A4 دون الحاجة لإعادة التنسيق. يمكنك فتحها باستخدام Microsoft Excel أو Google Sheets أو WPS Office.
          </p>
        </div>
      </div>
      
    </div>
  );
};

export default ReportsExport;
