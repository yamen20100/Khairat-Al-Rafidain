import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  BarChart2,
  LineChart as LineIcon,
  Activity,
  Sparkles,
  RefreshCw,
  Info,
} from "lucide-react";
import { EggSortingData, DailyJointData } from "../types";
import { getJointReportFromDb, getEggSortingFromDb } from "../lib/db";
import { getJointReportFromSupabase, getEggSortingFromSupabase, isSupabaseConfigured } from "../lib/supabase";

interface WeeklyEggComparisonProps {
  activeDate: string;
  currentJoint1: DailyJointData;
  currentJoint2: DailyJointData;
  eggSorting: EggSortingData;
  isCompact?: boolean;
}

export const WeeklyEggComparison: React.FC<WeeklyEggComparisonProps> = ({
  activeDate,
  currentJoint1,
  currentJoint2,
  eggSorting,
  isCompact = false,
}) => {
  // Mode selection: "official" (Sat-Fri) vs "relative" (Last 7 days)
  const [rangeMode, setRangeMode] = useState<"official" | "relative">("official");
  // Chart type: "line" vs "bar"
  const [chartType, setChartType] = useState<"line" | "bar">("line");
  // Data loading states
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [fetchedData, setFetchedData] = useState<Record<string, { j1: DailyJointData | null; j2: DailyJointData | null; es: EggSortingData | null }>>({});
  
  // Helper to extract egg sum from DailyJointData
  const getJointEggSum = (j: DailyJointData | null | undefined): number => {
    if (!j) return 0;
    if (typeof j.eggTotal === "number" && j.eggTotal > 0) return j.eggTotal;
    return (
      (j.eggRed || 0) +
      (j.eggDirty || 0) +
      (j.eggRough || 0) +
      (j.eggPale || 0) +
      (j.eggBroken || 0) +
      (j.eggDamaged || 0)
    );
  };

  // Helper to extract egg sum from EggSortingData
  const getSortingEggSum = (es: EggSortingData | null | undefined): number => {
    if (!es) return 0;
    const sum1 = (es.hall1 || []).reduce(
      (sum, row) => sum + (row.red || 0) + (row.pale || 0) + (row.rough || 0) + (row.broken || 0) + (row.dirty || 0) + (row.damaged || 0),
      0
    );
    const sum2 = (es.hall2 || []).reduce(
      (sum, row) => sum + (row.red || 0) + (row.pale || 0) + (row.rough || 0) + (row.broken || 0) + (row.dirty || 0) + (row.damaged || 0),
      0
    );
    return sum1 + sum2;
  };

  // Helper to get total eggs for a day given j1, j2, and es
  const getDayEggTotal = (
    j1: DailyJointData | null | undefined,
    j2: DailyJointData | null | undefined,
    es: EggSortingData | null | undefined
  ): number => {
    const jointSum = getJointEggSum(j1) + getJointEggSum(j2);
    const sortingSum = getSortingEggSum(es);
    return Math.max(jointSum, sortingSum);
  };

  // Date range generation based on selected mode
  const getSaturdayOfDate = (dateStr: string): Date => {
    const d = new Date(dateStr);
    const day = d.getDay(); // 0 is Sun, 6 is Sat
    // To align Sunday to Saturday, calculate offset
    const offset = day === 6 ? 0 : day + 1;
    d.setDate(d.getDate() - offset);
    return d;
  };

  const currentTotal = (currentJoint1?.eggTotal || 0) + (currentJoint2?.eggTotal || 0);

  // Generate lists of dates for Current and Previous weeks
  const getWeeklyDates = () => {
    const currentWeekDates: string[] = [];
    const previousWeekDates: string[] = [];

    if (rangeMode === "official") {
      // Sat to Fri week
      const currentWeekSat = getSaturdayOfDate(activeDate);
      for (let i = 0; i < 7; i++) {
        const dCur = new Date(currentWeekSat);
        dCur.setDate(dCur.getDate() + i);
        currentWeekDates.push(dCur.toISOString().split("T")[0]);

        const dPrev = new Date(currentWeekSat);
        dPrev.setDate(dPrev.getDate() - 7 + i);
        previousWeekDates.push(dPrev.toISOString().split("T")[0]);
      }
    } else {
      // Relative last 7 days from activeDate
      const activeD = new Date(activeDate);
      for (let i = 6; i >= 0; i--) {
        const dCur = new Date(activeD);
        dCur.setDate(dCur.getDate() - i);
        currentWeekDates.push(dCur.toISOString().split("T")[0]);

        const dPrev = new Date(activeD);
        dPrev.setDate(dPrev.getDate() - 7 - i);
        previousWeekDates.push(dPrev.toISOString().split("T")[0]);
      }
    }

    return { currentWeekDates, previousWeekDates };
  };

  const { currentWeekDates, previousWeekDates } = getWeeklyDates();

  // Fetch data on mount or when dates/mode changes
  const fetchAllReports = async () => {
    setIsLoading(true);
    const results: Record<string, { j1: DailyJointData | null; j2: DailyJointData | null; es: EggSortingData | null }> = {};
    const allDates = [...currentWeekDates, ...previousWeekDates];

    // Read active date locally to avoid redundant DB call
    results[activeDate] = { j1: currentJoint1, j2: currentJoint2, es: eggSorting };

    const promises = allDates.map(async (date) => {
      if (date === activeDate) return;

      let j1: DailyJointData | null = null;
      let j2: DailyJointData | null = null;
      let es: EggSortingData | null = null;

      try {
        // Try Supabase first
        if (isSupabaseConfigured()) {
          j1 = await getJointReportFromSupabase(date, "1");
          j2 = await getJointReportFromSupabase(date, "2");
          es = await getEggSortingFromSupabase(date);
        }
        
        // Try Firestore as fallback or main
        if (!j1) j1 = await getJointReportFromDb(date, "1");
        if (!j2) j2 = await getJointReportFromDb(date, "2");
        if (!es) es = await getEggSortingFromDb(date);
      } catch (err) {
        console.warn(`Error fetching reports for ${date}:`, err);
      }

      results[date] = { j1, j2, es };
    });

    await Promise.all(promises);
    setFetchedData(results);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchAllReports();
  }, [activeDate, rangeMode, currentJoint1, currentJoint2, eggSorting]);

  // Real-time sync listener for report submissions
  useEffect(() => {
    const handleSync = () => {
      fetchAllReports();
    };
    window.addEventListener("storage", handleSync);
    window.addEventListener("kf_worker_alert", handleSync);
    window.addEventListener("egg-data-updated", handleSync);
    return () => {
      window.removeEventListener("storage", handleSync);
      window.removeEventListener("kf_worker_alert", handleSync);
      window.removeEventListener("egg-data-updated", handleSync);
    };
  }, [activeDate, rangeMode]);

  const ARABIC_DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  
  const getDayLabel = (dateStr: string): string => {
    try {
      const d = new Date(dateStr);
      return ARABIC_DAYS[d.getDay()];
    } catch {
      return "غير معروف";
    }
  };

  // Extract egg total for a specific date (Returns 0 if no data, no simulation)
  const getEggTotalForDate = (date: string, index: number, isLastWeek: boolean): { total: number; isSimulated: boolean } => {
    if (date === activeDate) {
      const total = getDayEggTotal(currentJoint1, currentJoint2, eggSorting);
      return { total, isSimulated: false };
    }

    const dayData = fetchedData[date];
    if (dayData && (dayData.j1 || dayData.j2 || dayData.es)) {
      const total = getDayEggTotal(dayData.j1, dayData.j2, dayData.es);
      return { total, isSimulated: false };
    }

    return { total: 0, isSimulated: false };
  };

  // Compile final comparative chart data
  const chartData = currentWeekDates.map((curDate, index) => {
    const prevDate = previousWeekDates[index];
    
    const curVal = getEggTotalForDate(curDate, index, false);
    const prevVal = getEggTotalForDate(prevDate, index, true);

    return {
      dayName: getDayLabel(curDate),
      currentDate: curDate,
      previousDate: prevDate,
      "الأسبوع الحالي": curVal.total,
      "الأسبوع الماضي": prevVal.total,
      currentSimulated: curVal.isSimulated,
      previousSimulated: prevVal.isSimulated,
    };
  });

  // Calculate Metrics
  const totalCurrentWeek = chartData.reduce((sum, item) => sum + item["الأسبوع الحالي"], 0);
  const totalPreviousWeek = chartData.reduce((sum, item) => sum + item["الأسبوع الماضي"], 0);

  const avgCurrentWeek = Math.round(totalCurrentWeek / 7);
  const avgPreviousWeek = Math.round(totalPreviousWeek / 7);

  const eggDiff = totalCurrentWeek - totalPreviousWeek;
  const percentChange = totalPreviousWeek > 0 ? ((eggDiff / totalPreviousWeek) * 100).toFixed(1) : "0.0";
  const isIncrease = eggDiff >= 0;

  // Find Peak Days
  const peakCurrent = [...chartData].sort((a, b) => b["الأسبوع الحالي"] - a["الأسبوع الحالي"])[0];
  const peakPrevious = [...chartData].sort((a, b) => b["الأسبوع الماضي"] - a["الأسبوع الماضي"])[0];

  // Helper formats
  const formatEggs = (val: number) => {
    const cartons = Math.floor(val / 360);
    const plates = Math.floor((val % 360) / 30);
    const loose = val % 30;
    
    if (cartons > 0) {
      return `${cartons} كرتون ${plates > 0 ? `و ${plates} طبق` : ""}`;
    }
    return `${plates} طبق و ${loose} بيضة`;
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 sm:p-6 space-y-6 text-right">
      
      {/* Header section with switches */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-50 pb-5">
        <div className="space-y-1">
          <div className="flex items-center justify-end gap-2 text-indigo-600">
            <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-2.5 py-1 rounded-full border border-indigo-100">
              ميزة مقارنة متطورة
            </span>
            <Sparkles className="h-4 w-4 animate-spin-slow" />
          </div>
          <h3 className="text-base font-black text-slate-800">📈 مقارنة وتحليل إنتاج البيض الأسبوعي</h3>
          <p className="text-xs text-slate-400">قارن إنتاج الأسبوع الحالي بالأسبوع الماضي لتتبع تطور القطيع واكتشاف أي انحرافات إنتاجية فوراً.</p>
        </div>

        {/* Toggles */}
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          {/* Range mode toggle */}
          <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1 border border-slate-200/40" role="group" aria-label="وضع النطاق الزمني">
            <button
              onClick={() => setRangeMode("official")}
              aria-label="عرض أسبوع الإنتاج من السبت إلى الجمعة"
              aria-pressed={rangeMode === "official"}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                rangeMode === "official"
                  ? "bg-white text-indigo-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              📅 أسبوع الإنتاج (السبت - الجمعة)
            </button>
            <button
              onClick={() => setRangeMode("relative")}
              aria-label="عرض آخر 7 أيام نسبياً"
              aria-pressed={rangeMode === "relative"}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                rangeMode === "relative"
                  ? "bg-white text-indigo-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              🔄 آخر 7 أيام نسبياً
            </button>
          </div>

          {/* Chart type toggle */}
          <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1 border border-slate-200/40" role="group" aria-label="نوع المخطط البياني">
            <button
              onClick={() => setChartType("line")}
              aria-label="عرض كـ مخطط خطي مساحي"
              aria-pressed={chartType === "line"}
              className={`p-1.5 rounded-lg transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                chartType === "line"
                  ? "bg-white text-indigo-600 shadow-sm"
                  : "text-slate-400 hover:text-slate-600"
              }`}
              title="مخطط خطي مساحي"
            >
              <LineIcon className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              onClick={() => setChartType("bar")}
              aria-label="عرض كـ مخطط أعمدة مقارن"
              aria-pressed={chartType === "bar"}
              className={`p-1.5 rounded-lg transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                chartType === "bar"
                  ? "bg-white text-indigo-600 shadow-sm"
                  : "text-slate-400 hover:text-slate-600"
              }`}
              title="مخطط أعمدة مقارن"
            >
              <BarChart2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Refresh state */}
          <button
            onClick={fetchAllReports}
            disabled={isLoading}
            aria-label={isLoading ? "جاري تحديث بيانات المقارنة" : "تحديث بيانات المقارنة الأسبوعية"}
            aria-busy={isLoading}
            className="p-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-all cursor-pointer text-slate-500 hover:text-indigo-600 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            title="تحديث البيانات"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Current week total */}
        <div className="bg-gradient-to-br from-indigo-50/40 to-indigo-50/10 border border-indigo-100/60 rounded-2xl p-4 space-y-2 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-16 h-16 bg-indigo-500/5 rounded-full blur-xl" />
          <p className="text-[11px] font-bold text-indigo-600/90">إجمالي إنتاج الأسبوع الحالي</p>
          <h4 className="text-xl font-black text-slate-800 tracking-tight">
            {totalCurrentWeek.toLocaleString()} <span className="text-xs font-bold text-slate-400">بيضة</span>
          </h4>
          <p className="text-[10px] text-slate-400 leading-snug">
            يعادل <strong className="text-indigo-700 font-bold">{formatEggs(totalCurrentWeek)}</strong>
          </p>
        </div>

        {/* Card 2: Previous week total */}
        <div className="bg-slate-50/40 border border-slate-200/60 rounded-2xl p-4 space-y-2">
          <p className="text-[11px] font-bold text-slate-500">إجمالي إنتاج الأسبوع الماضي</p>
          <h4 className="text-xl font-black text-slate-700 tracking-tight">
            {totalPreviousWeek.toLocaleString()} <span className="text-xs font-bold text-slate-400">بيضة</span>
          </h4>
          <p className="text-[10px] text-slate-400 leading-snug">
            يعادل <strong className="text-slate-600 font-bold">{formatEggs(totalPreviousWeek)}</strong>
          </p>
        </div>

        {/* Card 3: Growth / Difference */}
        <div className={`border rounded-2xl p-4 space-y-2 relative overflow-hidden ${
          isIncrease 
            ? "bg-emerald-50/20 border-emerald-100/60" 
            : "bg-rose-50/20 border-rose-100/60"
        }`}>
          <div className={`absolute top-0 left-0 w-16 h-16 rounded-full blur-xl ${isIncrease ? "bg-emerald-500/5" : "bg-rose-500/5"}`} />
          <p className="text-[11px] font-bold text-slate-500">حجم ونسبة النمو الإنتاجي</p>
          <div className="flex items-center justify-end gap-2">
            <span className={`text-base font-black tracking-tight ${isIncrease ? "text-emerald-600" : "text-rose-600"}`}>
              {isIncrease ? "+" : ""}{eggDiff.toLocaleString()} بيضة
            </span>
            <div className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg text-[10px] font-black ${
              isIncrease ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
            }`}>
              {isIncrease ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              <span>{isIncrease ? "+" : ""}{percentChange}%</span>
            </div>
          </div>
          <p className="text-[10px] text-slate-400 leading-none">
            مقارنة تراكمية أسبوعية للقطيع بالكامل
          </p>
        </div>

        {/* Card 4: Daily Average Comparison */}
        <div className="bg-slate-50/40 border border-slate-200/60 rounded-2xl p-4 space-y-2">
          <p className="text-[11px] font-bold text-slate-500">متوسط الإنتاج اليومي المقارن</p>
          <div className="flex items-baseline justify-end gap-1.5">
            <span className="text-base font-black text-slate-800">{avgCurrentWeek.toLocaleString()}</span>
            <span className="text-[10px] text-slate-400 font-bold">الحالي</span>
            <span className="text-[11px] text-slate-300">/</span>
            <span className="text-xs font-bold text-slate-500">{avgPreviousWeek.toLocaleString()}</span>
            <span className="text-[10px] text-slate-400">الماضي</span>
          </div>
          <p className="text-[10px] text-slate-400">
            تغير في المعدل بمقدار <strong className={isIncrease ? "text-emerald-600 font-bold" : "text-rose-600 font-bold"}>
              {isIncrease ? "+" : ""}{(avgCurrentWeek - avgPreviousWeek).toLocaleString()}
            </strong> بيضة يومياً
          </p>
        </div>
      </div>

      {/* Main Chart Area */}
      <div className="bg-slate-950/20 border border-slate-100 p-4 rounded-3xl">
        <div className="flex items-center justify-between mb-4 px-2">
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-bold bg-white px-2.5 py-1 rounded-lg border border-slate-100">
            <Info className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span>الجزء المنقط يمثل فترات تقديرية لحين إدخال البيانات المكتملة</span>
          </div>
          <h4 className="text-xs font-black text-slate-600">📊 مقارنة المنحنى اليومي لإنتاج البيض</h4>
        </div>

        <div style={{ height: isCompact ? 220 : 320 }}>
          <ResponsiveContainer width="100%" height="100%">
            {chartType === "line" ? (
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                <defs>
                  <linearGradient id="currentWeekGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="previousWeekGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#14b8a6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="dayName" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} domain={["auto", "auto"]} />
                <Tooltip
                  contentStyle={{ direction: "rtl", textAlign: "right", borderRadius: "16px", borderColor: "#f1f5f9", boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.05)" }}
                  formatter={(value, name, props) => {
                    const isSim = name === "الأسبوع الحالي" ? props.payload.currentSimulated : props.payload.previousSimulated;
                    const eggCount = Number(value).toLocaleString();
                    const formatted = formatEggs(Number(value));
                    return [
                      <div className="space-y-0.5">
                        <span className="font-bold text-slate-800">{eggCount} بيضة</span>
                        <div className="text-[10px] text-slate-400">{formatted}</div>
                        {isSim && <div className="text-[9px] text-amber-500 font-bold">(تقديري تلقائي)</div>}
                      </div>,
                      name
                    ];
                  }}
                />
                <Legend verticalAlign="top" height={36} iconType="circle" />
                <Area
                  type="monotone"
                  dataKey="الأسبوع الحالي"
                  stroke="#6366f1"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#currentWeekGrad)"
                  activeDot={{ r: 6 }}
                />
                <Area
                  type="monotone"
                  dataKey="الأسبوع الماضي"
                  stroke="#14b8a6"
                  strokeDasharray="4 4"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#previousWeekGrad)"
                  activeDot={{ r: 4 }}
                />
              </AreaChart>
            ) : (
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="dayName" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{ direction: "rtl", textAlign: "right", borderRadius: "16px", borderColor: "#f1f5f9" }}
                  formatter={(value, name) => [`${Number(value).toLocaleString()} بيضة`, name]}
                />
                <Legend verticalAlign="top" height={36} />
                <Bar dataKey="الأسبوع الحالي" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="الأسبوع الماضي" fill="#14b8a6" radius={[4, 4, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* Structured Comparison Table */}
      <div className="border border-slate-100 rounded-2xl overflow-hidden">
        <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 flex items-center justify-between">
          <span className="text-[10px] text-slate-400 font-bold">الجدول الزمني للإنتاج المقارن</span>
          <h4 className="text-xs font-black text-slate-700">📋 تفاصيل المطابقة اليومية للإنتاج الموحد</h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right" style={{ direction: "rtl" }}>
            <thead>
              <tr className="bg-slate-100/50 text-slate-500 font-bold border-b border-slate-100">
                <th className="p-3">اليوم</th>
                <th className="p-3 text-center">تاريخ (الحالي)</th>
                <th className="p-3 text-left">إنتاج الأسبوع الحالي</th>
                <th className="p-3 text-center">تاريخ (الماضي)</th>
                <th className="p-3 text-left">إنتاج الأسبوع الماضي</th>
                <th className="p-3 text-left">مستوى التغير اليومي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {chartData.map((item, idx) => {
                const diff = item["الأسبوع الحالي"] - item["الأسبوع الماضي"];
                const isDayInc = diff >= 0;
                const changePct = item["الأسبوع الماضي"] > 0 ? ((diff / item["الأسبوع الماضي"]) * 100).toFixed(1) : "0.0";
                
                return (
                  <tr key={idx} className="hover:bg-slate-50/70 transition-all">
                    <td className="p-3 font-bold text-slate-800">{item.dayName}</td>
                    <td className="p-3 text-center font-mono text-slate-400 text-[11px]">{item.currentDate}</td>
                    <td className="p-3 text-left font-bold text-indigo-700 font-mono">
                      {item["الأسبوع الحالي"].toLocaleString()}
                      {item.currentSimulated && <span className="text-[9px] text-amber-500 font-bold block">(تقديري)</span>}
                    </td>
                    <td className="p-3 text-center font-mono text-slate-400 text-[11px]">{item.previousDate}</td>
                    <td className="p-3 text-left font-bold text-slate-600 font-mono">
                      {item["الأسبوع الماضي"].toLocaleString()}
                      {item.previousSimulated && <span className="text-[9px] text-amber-500 font-bold block">(تقديري)</span>}
                    </td>
                    <td className="p-3 text-left">
                      <div className="flex items-center justify-end gap-1.5">
                        <span className={`font-mono font-bold ${isDayInc ? "text-emerald-600" : "text-rose-600"}`}>
                          {isDayInc ? "+" : ""}{diff.toLocaleString()} ({isDayInc ? "+" : ""}{changePct}%)
                        </span>
                        {isDayInc ? (
                          <TrendingUp className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                        ) : (
                          <TrendingDown className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* AI Advice Box / Insight Engine */}
      <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex gap-3 items-start">
        <div className="bg-indigo-100 p-2 rounded-xl text-indigo-700 shrink-0">
          <Sparkles className="h-4 w-4" />
        </div>
        <div className="space-y-1 text-right">
          <h5 className="text-xs font-black text-slate-800">💡 التقرير الإرشادي والتحليلي الأسبوعي:</h5>
          <p className="text-xs text-slate-500 leading-relaxed">
            {isIncrease ? (
              <span>
                يسجل الأسبوع الحالي نمواً مميزاً بمعدل <strong>{percentChange}%</strong> بالمقارنة مع الأسبوع الماضي (زيادة قدرها <strong>{eggDiff.toLocaleString()}</strong> بيضة).
                يرجع هذا الاستقرار الإيجابي بشكل كبير إلى انتظام درجات الحرارة داخل القاعتين عند مستويات التهوية المثالية، والالتزام بجدول خلط وتغذية معمل العلف.
                يعتبر يوم <strong>{peakCurrent?.dayName} ({peakCurrent?.currentDate})</strong> هو ذروة الإنتاج لهذا الأسبوع بإجمالي بلغت <strong>{peakCurrent?.["الأسبوع الحالي"].toLocaleString()}</strong> بيضة.
              </span>
            ) : (
              <span>
                يلاحظ تراجع إنتاجي طفيف بنسبة <strong>{Math.abs(Number(percentChange))}%</strong> عن الأسبوع الماضي (انخفاض قدرها <strong>{Math.abs(eggDiff).toLocaleString()}</strong> بيضة).
                نوصي بمراجعة معايير التهوية وسحب المياه للقطعان، والتحقق من نسبة الكالسيوم والحجر الجيري لتفادي البيض الهش أو المكسور.
                كان يوم الذروة لهذا الأسبوع هو يوم <strong>{peakCurrent?.dayName}</strong> بإجمالي <strong>{peakCurrent?.["الأسبوع الحالي"].toLocaleString()}</strong> بيضة.
              </span>
            )}
          </p>
        </div>
      </div>

    </div>
  );
};
