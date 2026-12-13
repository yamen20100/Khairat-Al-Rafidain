import React, { useState, useEffect } from "react";
import { DailyJointData, formatEggsToCartons } from "../types";
import { Calendar, HelpCircle, Thermometer, Droplet, UserCheck, RefreshCw, AlertTriangle, CheckCircle2, WifiOff } from "lucide-react";
import { evaluateThresholdViolations, getProjectThresholds } from "../lib/thresholds";
import { useResponsive } from "../lib/hooks/useResponsive";
import { useOfflineStore } from "../store/useOfflineStore";
import { OfflineQueueStorage } from "../lib/offlineQueue";
import { ConcurrencyService } from "../services/ConcurrencyService";
import { syncFlockBaselineWithBirdsStart } from "../lib/flockManagement";
import WorkerSubmissionImages from "./WorkerSubmissionImages";
import { durationHours, offDurationHours, formatDurationHours } from "../lib/timeCalculations";

interface CartonTrayLooseInputProps {
  value: number;
  onChange: (newValue: number) => void;
  label: string;
  isTrayOnly?: boolean;
}

const CartonTrayLooseInput: React.FC<CartonTrayLooseInputProps> = React.memo(({ value, onChange, label, isTrayOnly }) => {
  if (isTrayOnly) {
    const trays = Math.floor(value / 30);
    const eggs = value % 30;

    return (
      <div className="bg-white border border-slate-200 hover:border-emerald-200 hover:shadow-sm rounded-xl p-3 transition-all flex flex-col gap-1.5 text-right">
        <div className="flex justify-between items-center px-0.5">
          <span className="text-xs font-bold text-slate-700">{label}</span>
          <span className="text-[10px] text-slate-400 font-mono" dir="ltr">
            {value.toLocaleString()} ب
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1 bg-slate-50 rounded-lg p-1 border border-slate-100">
          {/* Trays */}
          <div className="flex items-center gap-0.5 bg-white border border-slate-200 rounded px-1.5 py-0.5 focus-within:ring-1 focus-within:ring-emerald-500/40">
            <input
              type="number"
              min="0"
              placeholder="0"
              aria-label={`${label} - عدد الأطباق`}
              value={trays}
              readOnly
              tabIndex={-1}
              onFocus={(e) => e.target.select()}
              className="w-full text-center font-bold text-slate-850 text-[11px] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
            <span className="text-[9px] font-bold text-slate-400 select-none" aria-hidden="true">ط</span>
          </div>

          {/* Loose eggs */}
          <div className="flex items-center gap-0.5 bg-white border border-slate-200 rounded px-1.5 py-0.5 focus-within:ring-1 focus-within:ring-emerald-500/40">
            <input
              type="number"
              min="0"
              placeholder="0"
              aria-label={`${label} - عدد البيض المفرد`}
              value={eggs}
              readOnly
              tabIndex={-1}
              onFocus={(e) => e.target.select()}
              className="w-full text-center font-bold text-slate-855 text-[11px] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
            <span className="text-[9px] font-bold text-slate-400 select-none" aria-hidden="true">ب</span>
          </div>
        </div>
      </div>
    );
  }

  const cartons = Math.floor(value / 360);
  const remainingEggs = value % 360;
  const trays = Math.floor(remainingEggs / 30);
  const eggs = remainingEggs % 30;

  return (
    <div className="bg-white border border-slate-200 hover:border-emerald-200 hover:shadow-sm rounded-xl p-3 transition-all flex flex-col gap-1.5 text-right">
      <div className="flex justify-between items-center px-0.5">
        <span className="text-xs font-bold text-slate-700">{label}</span>
        <span className="text-[10px] text-slate-400 font-mono" dir="ltr">
          {value.toLocaleString()} ب
        </span>
      </div>
      <div className="grid grid-cols-3 gap-1 bg-slate-50 rounded-lg p-1 border border-slate-100">
        {/* Cartons */}
        <div className="flex items-center gap-0.5 bg-white border border-slate-200 rounded px-1.5 py-0.5 focus-within:ring-1 focus-within:ring-emerald-500/40">
          <input
            type="number"
            min="0"
            placeholder="0"
            aria-label={`${label} - عدد الكراتين`}
            value={cartons}
            readOnly
            tabIndex={-1}
            onFocus={(e) => e.target.select()}
            className="w-full text-center font-bold text-slate-850 text-[11px] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <span className="text-[9px] font-bold text-slate-400 select-none" aria-hidden="true">ك</span>
        </div>
        
        {/* Trays */}
        <div className="flex items-center gap-0.5 bg-white border border-slate-200 rounded px-1.5 py-0.5 focus-within:ring-1 focus-within:ring-emerald-500/40">
          <input
            type="number"
            min="0"
            placeholder="0"
            aria-label={`${label} - عدد الأطباق`}
            value={trays}
            readOnly
            tabIndex={-1}
            onFocus={(e) => e.target.select()}
            className="w-full text-center font-bold text-slate-850 text-[11px] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <span className="text-[9px] font-bold text-slate-400 select-none" aria-hidden="true">ط</span>
        </div>

        {/* Loose eggs */}
        <div className="flex items-center gap-0.5 bg-white border border-slate-200 rounded px-1.5 py-0.5 focus-within:ring-1 focus-within:ring-emerald-500/40">
          <input
            type="number"
            min="0"
            placeholder="0"
            aria-label={`${label} - عدد البيض المفرد`}
            value={eggs}
            readOnly
            tabIndex={-1}
            onFocus={(e) => e.target.select()}
            className="w-full text-center font-bold text-slate-855 text-[11px] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <span className="text-[9px] font-bold text-slate-400 select-none" aria-hidden="true">ب</span>
        </div>
      </div>
    </div>
  );
});

interface DailyReportFormProps {
  joint1: DailyJointData;
  joint2: DailyJointData;
  onChange: (farmId: "1" | "2", newData: DailyJointData) => void;
  onReset: (farmId: "1" | "2") => void;
  onHistoricalReset?: (farmId: "1" | "2") => void;
  onSave?: (farmId: "1" | "2") => void;
  onRefresh?: (date?: string) => void;
  layoutDensity?: "cozy" | "compact";
}

export const DailyReportForm: React.FC<DailyReportFormProps> = React.memo(({
  joint1,
  joint2,
  onChange,
  onReset,
  onHistoricalReset,
  onSave,
  onRefresh,
}) => {
  const { isMobile } = useResponsive();
  const [selectedFarm, setSelectedFarm] = useState<"1" | "2">("1");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const currentData = selectedFarm === "1" ? joint1 : joint2;
  const thresholdEval = evaluateThresholdViolations({
    tempMax: currentData.tempMax,
    humidity: currentData.humidity,
    deaths: currentData.deaths,
    birdsStart: currentData.birdsStart,
  }, selectedFarm);

  const handleFieldChange = (field: keyof DailyJointData, value: any) => {
    const updated = { ...currentData };

    if (field === "ageDays") {
      const days = parseInt(value) || 0;
      updated.ageDays = days;
      updated.ageWeeks = parseFloat((days / 7).toFixed(1));
    } else if (field === "birdsStart" || field === "deaths") {
      const numVal = parseInt(value) || 0;
      (updated as any)[field] = numVal;
      updated.birdsEnd = Math.max(0, updated.birdsStart - updated.deaths);
      if (field === "birdsStart" && numVal > 0) {
        try {
          syncFlockBaselineWithBirdsStart(selectedFarm, updated.date, numVal, updated.ageDays);
        } catch (e) {}
      }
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

    onChange(selectedFarm, updated);

    // Instant local persistence to protect against browser close / reload
    try {
      const d = updated.date || currentData.date;
      if (typeof window !== "undefined") {
        localStorage.setItem(`kf_joint_${selectedFarm}_${d}`, JSON.stringify(updated));
        localStorage.setItem(`kf_joint_${d}_${selectedFarm}`, JSON.stringify(updated));
        localStorage.setItem(`kf_joint_${selectedFarm}`, JSON.stringify(updated));
        localStorage.setItem(`kf_kv_joint_${selectedFarm}_${d}`, JSON.stringify(updated));
        localStorage.setItem(`kf_kv_joint_${d}_${selectedFarm}`, JSON.stringify(updated));
        localStorage.setItem(`kf_kv_joint_${selectedFarm}`, JSON.stringify(updated));
      }
    } catch (e) {}
  };

  const handleDateChange = (dateVal: string) => {
    // Sync date across both joint reports
    onChange("1", { ...joint1, date: dateVal });
    onChange("2", { ...joint2, date: dateVal });
  };

  const handleTriggerRefresh = async () => {
    if (onRefresh) {
      setIsRefreshing(true);
      try {
        await onRefresh(currentData.date);
      } finally {
        setTimeout(() => setIsRefreshing(false), 500);
      }
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 space-y-6 text-right" id="daily_report_form">
      
      {/* Form Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between border-b border-slate-100 pb-4 gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center justify-end gap-2">
            <span>التقرير اليومي المشترك (حركة القاعة والإنتاج)</span>
            <Calendar className="h-5 w-5 text-emerald-600" />
          </h2>
          <p className="text-xs text-slate-400">تدوين سجل الهلاكات اليومية، حركة المياه والأعلاف، الطقس والإنتاج العام لكل قاعة</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Farm Switcher */}
          <div className="flex bg-slate-100 p-1 rounded-xl" role="group" aria-label="اختيار القاعة">
            <button
              onClick={() => setSelectedFarm("2")}
              aria-label="عرض بيانات القاعة الثانية"
              aria-pressed={selectedFarm === "2"}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                selectedFarm === "2" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              القاعة الثانية
            </button>
            <button
              onClick={() => setSelectedFarm("1")}
              aria-label="عرض بيانات القاعة الأولى"
              aria-pressed={selectedFarm === "1"}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                selectedFarm === "1" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              القاعة الأولى
            </button>
          </div>

          <input
            type="date"
            aria-label="تاريخ التقرير اليومي المشترك"
            value={currentData.date}
            disabled
            className="px-3 py-1.5 border border-slate-300 bg-white text-slate-950 font-extrabold rounded-xl text-xs text-center font-mono focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none shadow-sm"
          />

          {onRefresh && (
            <button
              type="button"
              onClick={handleTriggerRefresh}
              aria-label="تحديث واسترجاع البيانات من السحابة"
              disabled={isRefreshing}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 disabled:opacity-50"
              title="تحديث واسترجاع أحدث بيانات حركة الطيور المحفوظة سحابياً"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin text-blue-600" : ""}`} aria-hidden="true" />
              <span className="hidden sm:inline">تحديث</span>
            </button>
          )}

        </div>
      </div>

      <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
        <h3 className="text-xs font-black text-amber-950 mb-3">ساعات الإنارة والإطفاء المحسوبة — القاعة {selectedFarm}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-xl bg-white border border-amber-100 p-2">بدء الإنارة<br /><b className="font-mono">{currentData.lightsOnTime || "غير مسجل"}</b></div>
          <div className="rounded-xl bg-white border border-amber-100 p-2">وقت الإطفاء<br /><b className="font-mono">{currentData.lightsOffTime || "غير مسجل"}</b></div>
          <div className="rounded-xl bg-white border border-amber-100 p-2">ساعات الإنارة<br /><b>{formatDurationHours(durationHours(currentData.lightsOnTime, currentData.lightsOffTime))}</b></div>
          <div className="rounded-xl bg-white border border-amber-100 p-2">ساعات الإطفاء<br /><b>{formatDurationHours(offDurationHours(currentData.lightsOnTime, currentData.lightsOffTime))}</b></div>
        </div>
      </div>

      <div className="rounded-2xl border border-violet-200 bg-violet-50/50 p-4 space-y-3" aria-label="العلاجات البيطرية المصروفة للقاعة">
        <div className="flex items-center justify-between"><h3 className="text-xs font-black">العلاجات البيطرية المصروفة — القاعة {selectedFarm}</h3><button type="button" onClick={() => onChange(selectedFarm, { ...currentData, treatmentUsages: [...(currentData.treatmentUsages || []), { id: `report-treatment-${Date.now()}`, name: "", amount: 0, unit: "مل", details: "" }] })} className="px-3 py-1.5 rounded-lg bg-violet-600 text-white text-[10px] font-black">+ إضافة علاج</button></div>
        {(currentData.treatmentUsages || []).map((usage, index) => <div key={usage.id || index} className="grid grid-cols-12 gap-2 items-end bg-white rounded-xl border border-violet-100 p-2"><label className="col-span-4 text-[10px] font-bold">اسم العلاج<input value={usage.name} onChange={e => onChange(selectedFarm, { ...currentData, treatmentUsages: (currentData.treatmentUsages || []).map((u, i) => i === index ? { ...u, name: e.target.value } : u) })} className="mt-1 w-full rounded-lg border p-2 text-xs" placeholder="فيتامين أو دواء" /></label><label className="col-span-3 text-[10px] font-bold">الكمية المستهلكة<input type="number" min="0" step="0.01" value={usage.amount} onChange={e => onChange(selectedFarm, { ...currentData, treatmentUsages: (currentData.treatmentUsages || []).map((u, i) => i === index ? { ...u, amount: Math.max(0, Number(e.target.value) || 0) } : u) })} className="mt-1 w-full rounded-lg border p-2 text-xs" /></label><label className="col-span-2 text-[10px] font-bold">الوحدة<input value={usage.unit} onChange={e => onChange(selectedFarm, { ...currentData, treatmentUsages: (currentData.treatmentUsages || []).map((u, i) => i === index ? { ...u, unit: e.target.value } : u) })} className="mt-1 w-full rounded-lg border p-2 text-xs" /></label><label className="col-span-2 text-[10px] font-bold">التفاصيل<input value={usage.details || ""} onChange={e => onChange(selectedFarm, { ...currentData, treatmentUsages: (currentData.treatmentUsages || []).map((u, i) => i === index ? { ...u, details: e.target.value } : u) })} className="mt-1 w-full rounded-lg border p-2 text-xs" /></label><button type="button" onClick={() => onChange(selectedFarm, { ...currentData, treatmentUsages: (currentData.treatmentUsages || []).filter((_, i) => i !== index) })} className="col-span-1 p-2 text-rose-600" title="حذف العلاج">×</button></div>)}
        {!(currentData.treatmentUsages || []).length && <p className="text-[10px] text-slate-500">لا يوجد علاج بيطري مسجل لهذا اليوم.</p>}
      </div>

      {/* جدول ترصيد قطيع الدجاج وعمر القاعات الموحد */}
      <div className="bg-emerald-50/40 p-4 rounded-2xl border border-emerald-100/80 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs text-emerald-800/80 font-medium font-mono">تحديث مباشر وتلقائي للمدخلات</span>
          <h3 className="font-bold text-emerald-950 text-xs flex items-center gap-1.5">
            <span>جدول ترصيد حركة الطيور وأعمار القطيع (القاعتين)</span>
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          </h3>
        </div>
        {/* Mobile Cards View */}
        <div className="grid grid-cols-1 gap-3 md:hidden">
          <div className="bg-white p-3.5 rounded-xl border border-emerald-100 shadow-sm space-y-2">
            <div className="flex justify-between items-center border-b border-emerald-50 pb-2">
              <span className="font-bold text-xs text-slate-800">القاعة الأولى (1)</span>
              <span className="font-mono text-xs font-bold text-emerald-800">{joint1.ageDays} يوم ({joint1.ageWeeks} أسبوع)</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-[11px] text-center pt-1">
              <div className="bg-slate-50 p-2 rounded-lg">
                <span className="text-[10px] text-slate-400 block">بداية اليوم</span>
                <span className="font-mono font-bold text-slate-700">{joint1.birdsStart.toLocaleString()}</span>
              </div>
              <div className="bg-rose-50 p-2 rounded-lg">
                <span className="text-[10px] text-rose-500 block">الهلاكات</span>
                <span className="font-mono font-bold text-rose-700">{joint1.deaths.toLocaleString()}</span>
              </div>
              <div className="bg-emerald-50 p-2 rounded-lg">
                <span className="text-[10px] text-emerald-600 block">الرصيد الحالي</span>
                <span className="font-mono font-black text-emerald-900">{(joint1.birdsEnd || 0).toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-emerald-100 shadow-sm space-y-2">
            <div className="flex justify-between items-center border-b border-emerald-50 pb-2">
              <span className="font-bold text-xs text-slate-800">القاعة الثانية (2)</span>
              <span className="font-mono text-xs font-bold text-emerald-800">{joint2.ageDays} يوم ({joint2.ageWeeks} أسبوع)</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-[11px] text-center pt-1">
              <div className="bg-slate-50 p-2 rounded-lg">
                <span className="text-[10px] text-slate-400 block">بداية اليوم</span>
                <span className="font-mono font-bold text-slate-700">{joint2.birdsStart.toLocaleString()}</span>
              </div>
              <div className="bg-rose-50 p-2 rounded-lg">
                <span className="text-[10px] text-rose-500 block">الهلاكات</span>
                <span className="font-mono font-bold text-rose-700">{joint2.deaths.toLocaleString()}</span>
              </div>
              <div className="bg-emerald-50 p-2 rounded-lg">
                <span className="text-[10px] text-emerald-600 block">الرصيد الحالي</span>
                <span className="font-mono font-black text-emerald-900">{(joint2.birdsEnd || 0).toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs text-center border-collapse bg-white rounded-xl overflow-hidden border border-emerald-100 shadow-sm">
            <caption className="sr-only">جدول ترصيد حركة الطيور وأعمار القطيع للقاعتين</caption>
            <thead>
              <tr className="bg-emerald-900/10 text-emerald-950 font-black border-b border-emerald-100">
                <th scope="col" className="p-2.5 border-r border-emerald-100 text-right">القاعة</th>
                <th scope="col" className="p-2.5 border-r border-emerald-100">العمر (يوم)</th>
                <th scope="col" className="p-2.5 border-r border-emerald-100">العمر (أسبوع)</th>
                <th scope="col" className="p-2.5 border-r border-emerald-100 text-slate-500">بداية اليوم (رأس)</th>
                <th scope="col" className="p-2.5 border-r border-emerald-100 text-red-600">الهلاكات اليومية</th>
                <th scope="col" className="p-2.5 border-r border-emerald-100 bg-emerald-900/10 text-emerald-950 font-extrabold text-[12px]">الرصيد الكلي الحالي (رأس)</th>
              </tr>
            </thead>
            <tbody>
              <tr className="hover:bg-slate-50 transition-colors border-b border-emerald-50">
                <th scope="row" className="p-2.5 border-r border-emerald-50 text-right font-bold text-slate-800">القاعة الأولى (1)</th>
                <td className="p-2.5 border-r border-emerald-50 font-mono font-bold text-slate-700">{joint1.ageDays} يوم</td>
                <td className="p-2.5 border-r border-emerald-50 font-mono font-bold text-emerald-800">{joint1.ageWeeks} أسبوع</td>
                <td className="p-2.5 border-r border-emerald-50 font-mono text-slate-600">{joint1.birdsStart.toLocaleString()}</td>
                <td className="p-2.5 border-r border-emerald-50 font-mono text-red-600 font-bold">{joint1.deaths.toLocaleString()}</td>
                <td className="p-2.5 border-r border-emerald-50 bg-emerald-50/40 font-mono font-black text-emerald-900 text-sm">{(joint1.birdsEnd || 0).toLocaleString()}</td>
              </tr>
              <tr className="hover:bg-slate-50 transition-colors">
                <th scope="row" className="p-2.5 border-r border-emerald-50 text-right font-bold text-slate-800">القاعة الثانية (2)</th>
                <td className="p-2.5 border-r border-emerald-50 font-mono font-bold text-slate-700">{joint2.ageDays} يوم</td>
                <td className="p-2.5 border-r border-emerald-50 font-mono font-bold text-emerald-800">{joint2.ageWeeks} أسبوع</td>
                <td className="p-2.5 border-r border-emerald-50 font-mono text-slate-600">{joint2.birdsStart.toLocaleString()}</td>
                <td className="p-2.5 border-r border-emerald-50 font-mono text-red-600 font-bold">{joint2.deaths.toLocaleString()}</td>
                <td className="p-2.5 border-r border-emerald-50 bg-emerald-50/40 font-mono font-black text-emerald-900 text-sm">{(joint2.birdsEnd || 0).toLocaleString()}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {thresholdEval.hasViolation && (
        <div
          role="alert"
          aria-live="assertive"
          className="bg-gradient-to-r from-rose-600 to-amber-600 text-white p-4 rounded-2xl shadow-md border border-rose-400 space-y-1.5 animate-pulse"
        >
          <div className="flex items-center gap-2 font-bold text-sm">
            <AlertTriangle className="h-5 w-5 text-yellow-200 shrink-0" aria-hidden="true" />
            <span>تنبيه بيولوجي: تم اكتشاف قراءات تتجاوز الحدود المسموحة للقاعة {selectedFarm}</span>
          </div>
          <ul className="text-xs space-y-1 pr-7 list-disc font-medium">
            {thresholdEval.violations.map((v, i) => (
              <li key={i}>{v.message}</li>
            ))}
          </ul>
        </div>
      )}

      <WorkerSubmissionImages
        title={`صور العاملين المرفقة بالتقرير اليومي - القاعة ${selectedFarm}`}
        date={currentData.date}
        formType="bird_movement"
        hallId={selectedFarm}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Section 1: Flock Age & Bird Movement */}
        <fieldset className="space-y-4 border border-slate-100 p-4 rounded-2xl">
          <legend className="px-2 text-sm font-bold text-slate-700 flex items-center gap-1.5">
            <UserCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <span>حركة الطيور وعمر القاعة</span>
          </legend>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="flock-age-days" className="text-xs font-bold text-slate-600">العمر بالأيام</label>
              <input
                id="flock-age-days"
                type="number"
                min="0"
                aria-describedby="flock-age-days-help"
                aria-invalid="false"
                value={currentData.ageDays}
                readOnly
                tabIndex={-1}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-center font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span id="flock-age-days-help" className="sr-only">عمر الطيور باليوم</span>
            </div>

            <div className="space-y-1">
              <label htmlFor="flock-age-weeks" className="text-xs font-bold text-slate-500">العمر بالأسابيع (محسوب)</label>
              <input
                id="flock-age-weeks"
                type="number"
                disabled
                aria-describedby="flock-age-weeks-help"
                value={currentData.ageWeeks}
                className="w-full px-3 py-2 border border-slate-100 bg-slate-50 rounded-xl text-center font-bold text-emerald-800"
              />
              <span id="flock-age-weeks-help" className="sr-only">عمر الطيور بالأسابيع تلقائياً</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label htmlFor="birds-start-count" className="text-xs font-bold text-slate-600">العدد بداية اليوم</label>
              <input
                id="birds-start-count"
                type="number"
                min="0"
                aria-describedby="birds-start-help"
                aria-invalid="false"
                value={currentData.birdsStart}
                readOnly
                tabIndex={-1}
                className="w-full px-2 py-2 border border-slate-200 rounded-xl text-center font-bold text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span id="birds-start-help" className="sr-only">عدد الدواجن في بداية اليوم الحالي</span>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label htmlFor="birds-deaths-count" className="text-xs font-bold text-red-600">الهلاكات (النفوق)</label>
                {currentData.deaths > thresholdEval.maxAllowedDeaths && (
                  <span id="deaths-err" className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200 animate-pulse">
                    تجاوز الحد ({thresholdEval.maxAllowedDeaths})
                  </span>
                )}
              </div>
              <input
                id="birds-deaths-count"
                type="number"
                min="0"
                aria-describedby="birds-deaths-help deaths-err"
                aria-invalid={currentData.deaths > thresholdEval.maxAllowedDeaths ? "true" : "false"}
                value={currentData.deaths}
                readOnly
                tabIndex={-1}
                className={`w-full px-2 py-2 border rounded-xl text-center font-bold text-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 ${
                  currentData.deaths > thresholdEval.maxAllowedDeaths
                    ? "border-red-500 bg-red-50/50 ring-2 ring-red-300"
                    : "border-slate-200 focus:border-red-500"
                }`}
              />
              <span id="birds-deaths-help" className="sr-only">عدد طيور النفوق اليومية الملاحظة</span>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-bold text-slate-500 block">العدد نهاية اليوم</span>
              <div className="w-full py-2 bg-slate-100 rounded-xl text-center font-black text-slate-700" aria-label="رصيد عدد الطيور النهائي">
                {currentData.birdsEnd.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Feed & Water */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="feed-consumed-kg" className="text-xs font-bold text-slate-600">العلف المستهلك (كجم)</label>
              <input
                id="feed-consumed-kg"
                type="number"
                min="0"
                aria-describedby="feed-consumed-help"
                aria-invalid="false"
                value={currentData.feedConsumed}
                readOnly
                tabIndex={-1}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-center font-bold text-emerald-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span id="feed-consumed-help" className="sr-only">إجمالي الأعلاف المستهلكة بالقاعة بالكيلوغرام</span>
            </div>

            <div className="space-y-1">
              <label htmlFor="water-consumed-ton" className="text-xs font-bold text-slate-600">الماء المستهلك (طن)</label>
              <input
                id="water-consumed-ton"
                type="number"
                min="0"
                step="0.001"
                aria-describedby="water-consumed-help"
                aria-invalid="false"
                value={currentData.waterConsumed}
                readOnly
                tabIndex={-1}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-center font-bold text-blue-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span id="water-consumed-help" className="sr-only">استهلاك المياه اليومي بالطن</span>
            </div>
          </div>
        </fieldset>

        {/* Section 2: Climate and Environmental Conditions */}
        <fieldset className="space-y-4 border border-slate-100 p-4 rounded-2xl">
          <legend className="px-2 text-sm font-bold text-slate-700 flex items-center gap-1.5">
            <Thermometer className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <span>الظروف البيئية والتهوية</span>
          </legend>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label htmlFor="temp-max-val" className="text-xs font-bold text-slate-600">الحرارة العظمى (°م)</label>
                {currentData.tempMax > thresholdEval.thresholds.tempMax && (
                  <span id="temp-max-err" className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1 py-0.5 rounded border border-rose-200">
                    &gt; {thresholdEval.thresholds.tempMax}°م
                  </span>
                )}
              </div>
              <input
                id="temp-max-val"
                type="number"
                step="0.1"
                aria-describedby="temp-max-help temp-max-err"
                aria-invalid={currentData.tempMax > thresholdEval.thresholds.tempMax ? "true" : "false"}
                value={currentData.tempMax}
                readOnly
                tabIndex={-1}
                className={`w-full px-2 py-2 border rounded-xl text-center font-bold focus:outline-none focus:ring-2 focus:ring-rose-500 ${
                  currentData.tempMax > thresholdEval.thresholds.tempMax
                    ? "border-rose-500 bg-rose-50/50 text-rose-700 ring-2 ring-rose-300 font-mono"
                    : "border-slate-200 text-slate-800 focus:border-emerald-500"
                }`}
              />
              <span id="temp-max-help" className="sr-only">أعلى درجة حرارة مسجلة اليوم</span>
            </div>

            <div className="space-y-1">
              <label htmlFor="temp-min-val" className="text-xs font-bold text-slate-600">الحرارة الصغرى (°م)</label>
              <input
                id="temp-min-val"
                type="number"
                step="0.1"
                aria-describedby="temp-min-help"
                aria-invalid="false"
                value={currentData.tempMin}
                readOnly
                tabIndex={-1}
                className="w-full px-2 py-2 border border-slate-200 rounded-xl text-center font-bold text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span id="temp-min-help" className="sr-only">أدنى درجة حرارة مسجلة بالقاعة</span>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label htmlFor="humidity-val" className="text-xs font-bold text-slate-600">الرطوبة النسبية (%)</label>
                {currentData.humidity > 0 &&
                  (currentData.humidity < thresholdEval.thresholds.minHumid ||
                    currentData.humidity > thresholdEval.thresholds.maxHumid) && (
                    <span id="humidity-err" role="alert" className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1 py-0.5 rounded border border-amber-200">
                      خارج النطاق
                    </span>
                  )}
              </div>
              <input
                id="humidity-val"
                type="number"
                min="0"
                max="100"
                aria-describedby="humidity-help humidity-err"
                aria-invalid={
                  currentData.humidity > 0 &&
                  (currentData.humidity < thresholdEval.thresholds.minHumid || currentData.humidity > thresholdEval.thresholds.maxHumid)
                    ? "true"
                    : "false"
                }
                value={currentData.humidity}
                readOnly
                tabIndex={-1}
                className={`w-full px-2 py-2 border rounded-xl text-center font-bold focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                  currentData.humidity > 0 &&
                  (currentData.humidity < thresholdEval.thresholds.minHumid ||
                    currentData.humidity > thresholdEval.thresholds.maxHumid)
                    ? "border-amber-500 bg-amber-50/50 text-amber-800 ring-2 ring-amber-300"
                    : "border-slate-200 text-slate-800 focus:border-emerald-500"
                }`}
              />
              <span id="humidity-help" className="sr-only">مستوى الرطوبة داخل القاعة</span>
            </div>
          </div>

          {/* Egg Production Details */}
          <div className="bg-slate-50 p-4 rounded-xl space-y-3 border border-slate-100">
            <span className="text-xs font-extrabold text-slate-700 block border-b border-slate-200 pb-1">
              تفاصيل تصنيف وإنتاج البيض اليومي المجمّع
            </span>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {[
                { field: "eggRed" as const, label: "أحمر ممتاز" },
                { field: "eggDirty" as const, label: "متسخ" },
                { field: "eggRough" as const, label: "خشن" },
                { field: "eggPale" as const, label: "شاحب" },
                { field: "eggBroken" as const, label: "كسر جزئي" },
                { field: "eggDamaged" as const, label: "تالف كلي" },
              ].map(({ field, label }) => (
                <CartonTrayLooseInput
                  key={field}
                  label={label}
                  value={currentData[field]}
                  onChange={(val) => handleFieldChange(field, val)}
                  isTrayOnly={["eggRough", "eggBroken", "eggDirty", "eggDamaged"].includes(field)}
                />
              ))}
            </div>

            <div className="flex justify-between items-center bg-emerald-100 text-emerald-950 px-3 py-2.5 rounded-xl text-xs font-bold gap-2">
              <span>إجمالي إنتاج القاعة:</span>
              <div className="text-left">
                <div className="font-black text-sm text-emerald-900">{formatEggsToCartons(currentData.eggTotal)}</div>
                <div className="text-[10px] text-emerald-700 font-normal">({currentData.eggTotal.toLocaleString()} بيضة)</div>
              </div>
            </div>
          </div>
        </fieldset>

      </div>

      {/* Administrative Notes - read-only historical record */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-slate-600 block">الملاحظات الإدارية وتقرير المشرف للقاعة {selectedFarm}</label>
        <textarea
          rows={4}
          value={currentData.notes}
          readOnly
          tabIndex={-1}
          className="w-full p-3 border border-slate-200 rounded-xl text-sm leading-relaxed focus:border-emerald-500 focus:outline-none"
        ></textarea>
      </div>

      {/* Tips & System Status */}
      <div className="bg-slate-50 p-3 rounded-xl text-xs text-slate-500 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="font-mono text-[11px] text-slate-600">نظام حفظ وحماية البيانات المحلي والسحابي أونلاين/أوفلاين نشط</span>
        </div>
        <div className="flex gap-2 items-center">
          <span>يساعد تسجيل حركة القطيع في احتساب معامل النفوق التراكمي وتغذية لوحة التحاليل.</span>
          <HelpCircle className="h-4 w-4 shrink-0 text-slate-300" />
        </div>
      </div>

    </div>
  );
});

export default DailyReportForm;
