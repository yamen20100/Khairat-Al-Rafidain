import React from "react";
import { EggSortingData, EggFloorData, formatEggsToCartons } from "../types";
import { normalizeEggSortingData } from "../lib/defaultData";
import { Layers, HelpCircle, Download, RefreshCw, CheckCircle2 } from "lucide-react";
import { useUIStore } from "../store/useUIStore";
import { playSyncNotificationSound } from "../lib/audio";
import WorkerSubmissionImages from "./WorkerSubmissionImages";
import { durationHours, formatDurationHours } from "../lib/timeCalculations";
import { getAuthHeaders } from "../lib/db";

interface EggSortingFormProps {
  data: EggSortingData;
  onChange: (newData: EggSortingData) => void;
  onReset: () => void;
  onHistoricalReset?: () => void;
  onRefresh?: () => void;
  onSave?: () => void;
  layoutDensity?: "cozy" | "compact";
}

const FLOORS = ["السادس", "الخامس", "الرابع", "الثالث", "الثاني", "الأول"];

interface CartonTrayInputProps {
  value: number;
  onChange: (newValue: number) => void;
  colorClass: string;
  textColorClass?: string;
  isTrayOnly?: boolean;
}

const CartonTrayInput: React.FC<CartonTrayInputProps> = React.memo(({ value, onChange, colorClass, textColorClass = "text-slate-950", isTrayOnly }) => {
  const safeVal = typeof value === "number" && !isNaN(value) ? Math.max(0, Math.floor(value)) : (Math.floor(Number(value)) || 0);

  if (isTrayOnly) {
    const trays = Math.floor(safeVal / 30);
    const loose = safeVal % 30;

    return (
      <div className="flex items-center justify-center gap-1 bg-white hover:bg-slate-50 border border-slate-300/90 rounded-full px-2 py-1 focus-within:ring-2 focus-within:ring-emerald-500/40 focus-within:border-emerald-500 transition-all max-w-[135px] mx-auto shadow-xs">
        <div className="flex items-center gap-0.5 min-w-[42px]">
          <input
            type="number"
            min="0"
            placeholder="0"
            aria-label="عدد الأطباق"
            readOnly
            tabIndex={-1}
            value={trays === 0 ? "0" : trays}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              const t = parseInt(e.target.value) || 0;
              onChange(Math.max(0, t) * 30 + loose);
            }}
            className="w-full text-center font-black bg-transparent text-slate-950 placeholder:text-slate-950 focus:outline-none text-[12px] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <span className="text-[10px] font-bold text-slate-600 select-none" aria-hidden="true">ط</span>
        </div>
        <div className="text-slate-300 font-light text-[10px] select-none" aria-hidden="true">|</div>
        <div className="flex items-center gap-0.5 min-w-[42px]">
          <input
            type="number"
            min="0"
            max="29"
            placeholder="0"
            aria-label="عدد البيض المفرد"
            readOnly
            tabIndex={-1}
            value={loose === 0 ? "0" : loose}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              const l = parseInt(e.target.value) || 0;
              onChange(trays * 30 + Math.max(0, l));
            }}
            className="w-full text-center font-black bg-transparent text-slate-950 placeholder:text-slate-950 focus:outline-none text-[12px] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <span className="text-[10px] font-bold text-slate-600 select-none" aria-hidden="true">ب</span>
        </div>
      </div>
    );
  }

  const cartons = Math.floor(safeVal / 360);
  const remainingEggs = safeVal % 360;
  const trays = Math.floor(remainingEggs / 30);
  const loose = remainingEggs % 30;

  return (
    <div className="flex items-center justify-center gap-0.5 bg-white hover:bg-slate-50 border border-slate-300/90 rounded-full px-2 py-1 focus-within:ring-2 focus-within:ring-emerald-500/40 focus-within:border-emerald-500 transition-all max-w-[145px] mx-auto shadow-xs">
      <div className="flex items-center gap-0.5 min-w-[32px]">
        <input
          type="number"
          min="0"
          placeholder="0"
          aria-label="عدد الكراتين"
          readOnly
          tabIndex={-1}
          value={cartons === 0 ? "0" : cartons}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const c = parseInt(e.target.value) || 0;
            onChange(Math.max(0, c) * 360 + trays * 30 + loose);
          }}
          className="w-full text-center font-black bg-transparent text-slate-950 placeholder:text-slate-950 focus:outline-none text-[12px] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <span className="text-[10px] font-bold text-slate-600 select-none" aria-hidden="true">ك</span>
      </div>
      <div className="text-slate-300 font-light text-[10px] select-none" aria-hidden="true">|</div>
      <div className="flex items-center gap-0.5 min-w-[32px]">
        <input
          type="number"
          min="0"
          max="11"
          placeholder="0"
          aria-label="عدد الأطباق"
          readOnly
          tabIndex={-1}
          value={trays === 0 ? "0" : trays}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const t = parseInt(e.target.value) || 0;
            onChange(cartons * 360 + Math.max(0, t) * 30 + loose);
          }}
          className="w-full text-center font-black bg-transparent text-slate-950 placeholder:text-slate-950 focus:outline-none text-[12px] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <span className="text-[10px] font-bold text-slate-600 select-none" aria-hidden="true">ط</span>
      </div>
      <div className="text-slate-300 font-light text-[10px] select-none" aria-hidden="true">|</div>
      <div className="flex items-center gap-0.5 min-w-[32px]">
        <input
          type="number"
          min="0"
          max="29"
          placeholder="0"
          aria-label="عدد البيض المفرد"
          readOnly
          tabIndex={-1}
          value={loose === 0 ? "0" : loose}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const l = parseInt(e.target.value) || 0;
            onChange(cartons * 360 + trays * 30 + Math.max(0, l));
          }}
          className="w-full text-center font-black bg-transparent text-slate-950 placeholder:text-slate-950 focus:outline-none text-[12px] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <span className="text-[10px] font-bold text-slate-600 select-none" aria-hidden="true">ب</span>
      </div>
    </div>
  );
});

export const EggSortingForm: React.FC<EggSortingFormProps> = React.memo(({ data, onChange, onReset, onHistoricalReset, onRefresh, onSave }) => {
  // Always normalize data to guarantee valid hall1 and hall2 arrays
  const safeData: EggSortingData = React.useMemo(() => {
    const rawDate = (data && typeof data === "object" && typeof data.date === "string") ? data.date : "";
    return normalizeEggSortingData(data, rawDate);
  }, [data]);
  
  const handleInputChange = (
    hall: "hall1" | "hall2",
    floorName: string,
    field: keyof Omit<EggFloorData, "floor">,
    value: number
  ) => {
    const currentList = Array.isArray(safeData?.[hall]) ? safeData[hall] : [];
    const list = currentList.map(item => ({ ...item }));
    const index = list.findIndex((item) => item?.floor === floorName);
    
    if (index !== -1) {
      list[index] = {
        ...list[index],
        [field]: value >= 0 ? value : 0,
      };
      
      if (typeof onChange === "function") {
        onChange({
          ...safeData,
          [hall]: list,
        });
      }
    }
  };

  const handleDateChange = (dateVal: string) => {
    if (typeof onChange === "function") {
      onChange({
        ...safeData,
        date: dateVal,
      });
    }
  };

  // Sum helpers with safe array checks
  const getHallTotalCol = (hall: "hall1" | "hall2", field: keyof Omit<EggFloorData, "floor">) => {
    const list = hall === "hall1" ? safeData?.hall1 : safeData?.hall2;
    if (!Array.isArray(list)) return 0;
    return list.reduce((sum, item) => sum + (Number(item?.[field]) || 0), 0);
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
    return formatEggsToCartons(Number(totalEggs) || 0, categoryOrTrayOnly);
  };

  const getHallGrandTotal = (hall: "hall1" | "hall2") => {
    const list = hall === "hall1" ? safeData?.hall1 : safeData?.hall2;
    if (!Array.isArray(list)) return 0;
    return list.reduce((sum, item) => sum + getRowTotal(item), 0);
  };

  // Quick export CSV helper
  const exportLocalCSV = async () => {
    let csvContent = "\ufeff"; // BOM for excel arabic support
    csvContent += "نظام فرز وتصنيف البيض اليومي - مشروع خيرات الرافدين\n";
    csvContent += `التاريخ: ${safeData.date}\n\n`;

    // Hall 1
    csvContent += "فرز إنتاج القاعة الأولى حسب الطوابق\n";
    csvContent += "الطابق,احمر,شاحب,خشن,كسر,متسخ,تالف,الكلي\n";
    (safeData.hall1 || []).forEach((row) => {
      csvContent += `${row.floor},${row.red},${row.pale},${row.rough},${row.broken},${row.dirty},${row.damaged},${getRowTotal(row)}\n`;
    });
    csvContent += `المجموع,${getHallTotalCol("hall1", "red")},${getHallTotalCol("hall1", "pale")},${getHallTotalCol("hall1", "rough")},${getHallTotalCol("hall1", "broken")},${getHallTotalCol("hall1", "dirty")},${getHallTotalCol("hall1", "damaged")},${getHallGrandTotal("hall1")}\n\n`;

    // Hall 2
    csvContent += "فرز إنتاج القاعة الثانية حسب الطوابق\n";
    csvContent += "الطابق,احمر,شاحب,خشن,كسر,متسخ,تالف,الكلي\n";
    (safeData.hall2 || []).forEach((row) => {
      csvContent += `${row.floor},${row.red},${row.pale},${row.rough},${row.broken},${row.dirty},${row.damaged},${getRowTotal(row)}\n`;
    });
    csvContent += `المجموع,${getHallTotalCol("hall2", "red")},${getHallTotalCol("hall2", "pale")},${getHallTotalCol("hall2", "rough")},${getHallTotalCol("hall2", "broken")},${getHallTotalCol("hall2", "dirty")},${getHallTotalCol("hall2", "damaged")},${getHallGrandTotal("hall2")}\n`;

    const filename = `تقرير_فرز_البيض_${safeData.date}.csv`;
    let savedToKhairatFolder = false;

    try {
      const res = await fetch("/api/reports/save-export", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          filename,
          content: csvContent,
          folder: "reports",
          type: "csv"
        })
      });
      if (res.ok) {
        const json = await res.json().catch(() => ({}));
        if (json && json.success) savedToKhairatFolder = true;
      }
    } catch (e) {
      console.warn("Could not save CSV to server folder:", e);
    }

    try {
      playSyncNotificationSound();
    } catch (e) {}

    if (savedToKhairatFolder) {
      useUIStore.getState().addNotification(
        "success",
        `✓ تم تصدير التقرير وحفظه مباشرة في مجلد (خيرات الرافدين / التقارير المصدرة): ${filename}`
      );
      try {
        window.dispatchEvent(new CustomEvent("khairat_export_saved", { detail: { filename, folder: "reports" } }));
        window.dispatchEvent(new Event("kf_data_updated"));
      } catch (e) {}
    } else {
      useUIStore.getState().addNotification(
        "success",
        `✓ تم تجهيز التقرير وحفظه في سجلات خيرات الرافدين: ${filename}`
      );
    }
  };

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6 space-y-6 text-right transition-colors" id="egg_sorting_form">
      
      {/* Form Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between border-b border-slate-200 pb-4 gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center justify-end gap-2">
            <span>فرز وتصنيف إنتاج البيض اليومي</span>
            <Layers className="h-5 w-5 text-emerald-600" />
          </h2>
          <p className="text-xs text-slate-500">سجل قراءة فقط لكميات البيض المستخرج والمصنف لكل طابق من طوابق القاعتين 1 و 2</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <input
              type="date"
              id="egg_sorting_report_date"
              aria-label="تاريخ تقرير فرز البيض"
              readOnly
              disabled
              value={safeData?.date || ""}
              className="px-3 py-2 border border-slate-300 bg-slate-100 text-slate-700 font-bold rounded-xl text-sm text-center font-mono opacity-90"
            />
            <label htmlFor="egg_sorting_report_date" className="text-xs font-semibold text-slate-700">تاريخ التقرير:</label>
          </div>

          {onRefresh && (
            <button
              onClick={onRefresh}
              aria-label="تحديث ومزامنة السجل"
              className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
              title="تحديث ومزامنة أحدث بيانات فرز البيض الواردة من العمال"
            >
              <RefreshCw className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              <span className="hidden sm:inline">تحديث السجل</span>
            </button>
          )}
          
        </div>
      </div>

      {/* Submission Status & Attribution Banner */}
      {(safeData?.workerName || safeData?.submittedAt) && (
        <div className="bg-emerald-50/80 border border-emerald-200/90 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs animate-fade-in">
          <div className="flex items-center gap-2 text-emerald-950 font-bold">
            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
            <span>سجل فرز وتصنيف البيض اليومي المعتمد</span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 text-slate-700">
            {safeData?.workerName && (
              <span className="flex items-center gap-1 bg-white px-2.5 py-1 rounded-lg border border-emerald-200 font-semibold text-emerald-900 shadow-2xs">
                <span>القائم بالرفع:</span>
                <strong className="text-slate-900">{safeData.workerName}</strong>
              </span>
            )}
            {safeData?.submittedAt && (
              <span className="text-slate-600 font-mono text-[11px] bg-emerald-100/60 px-2 py-0.5 rounded-md">
                وقت الإرسال: {safeData.submittedAt}
              </span>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {(["hall1", "hall2"] as const).map((hall) => {
          const start = safeData[hall === "hall1" ? "hall1CollectionStart" : "hall2CollectionStart"] || "—";
          const end = safeData[hall === "hall1" ? "hall1CollectionEnd" : "hall2CollectionEnd"] || "—";
          return <div key={hall} className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs">
            <div className="font-black text-emerald-950 mb-2">أوقات سحب القاعة {hall === "hall1" ? "1" : "2"}</div>
            <div className="grid grid-cols-3 gap-2 text-center font-mono">
              <span className="rounded-lg bg-white p-2 border border-emerald-100">بدء<br /><b>{start}</b></span>
              <span className="rounded-lg bg-white p-2 border border-emerald-100">انتهاء<br /><b>{end}</b></span>
              <span className="rounded-lg bg-white p-2 border border-emerald-100">المدة<br /><b>{formatDurationHours(durationHours(start === "—" ? "" : start, end === "—" ? "" : end))}</b></span>
            </div>
          </div>;
        })}
      </div>

      <WorkerSubmissionImages
        title="صور العمال المرفقة بسجل فرز البيض"
        date={safeData?.date}
        formType="eggs"
      />

      {/* Hall 1 Table */}
      <div className="space-y-3">
        <div className="flex justify-between items-center py-2 px-1">
          <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full border border-emerald-200">
            نشط
          </span>
          <div className="border-r-4 border-emerald-600 pr-3">
            <h3 className="text-base font-extrabold text-slate-900">
              فرز إنتاج القاعة الأولى (1) حسب الطوابق
            </h3>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-300 rounded-2xl bg-slate-100/40">
          <table className="w-full min-w-[750px] border-collapse text-xs">
            <thead>
              <tr className="bg-slate-200/80 text-slate-800 font-bold border-b border-slate-300">
                <th className="p-3 text-center w-24 text-slate-700 font-bold">الطابق</th>
                <th className="p-3 text-center text-red-600 font-extrabold">أحمر</th>
                <th className="p-3 text-center text-amber-600 font-extrabold">شاحب</th>
                <th className="p-3 text-center text-emerald-700 font-extrabold">خشن</th>
                <th className="p-3 text-center text-blue-600 font-extrabold">كسر</th>
                <th className="p-3 text-center text-amber-800 font-extrabold">متسخ</th>
                <th className="p-3 text-center text-rose-600 font-extrabold">تالف</th>
                <th className="p-3 text-center w-28 text-slate-800 font-extrabold bg-slate-200">الكلي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-slate-100/30">
              {(safeData.hall1 || []).map((row) => (
                <tr key={row.floor} className="hover:bg-slate-100/80 transition-colors">
                  <td className="p-2 text-center font-bold text-slate-800 bg-slate-200/50">{row.floor}</td>
                  {[
                    { field: "red" as const, color: "focus-within:border-emerald-500 focus-within:ring-emerald-500" },
                    { field: "pale" as const, color: "focus-within:border-teal-500 focus-within:ring-teal-500" },
                    { field: "rough" as const, color: "focus-within:border-blue-500 focus-within:ring-blue-500" },
                    { field: "broken" as const, color: "focus-within:border-red-400 focus-within:ring-red-400" },
                    { field: "dirty" as const, color: "focus-within:border-amber-400 focus-within:ring-amber-400" },
                    { field: "damaged" as const, color: "focus-within:border-rose-500 focus-within:ring-rose-500" },
                  ].map(({ field, color }) => (
                    <td key={field} className="p-1.5">
                      <CartonTrayInput
                        value={row[field]}
                        onChange={(newVal) => handleInputChange("hall1", row.floor, field, newVal)}
                        colorClass={color}
                        isTrayOnly={["rough", "broken", "dirty", "damaged"].includes(field)}
                      />
                    </td>
                  ))}
                  <td className="p-2 text-center font-black text-slate-900 bg-slate-200/40">
                    <div className="font-extrabold text-xs">{formatEggs(getRowTotal(row))}</div>
                    <div className="text-[10px] text-slate-500 font-medium mt-0.5">({getRowTotal(row).toLocaleString()} ب)</div>
                  </td>
                </tr>
              ))}
              
              {/* Row Summary */}
              <tr className="bg-slate-200/90 font-bold border-t-2 border-slate-300">
                <td className="p-3 text-center text-slate-900 font-extrabold">
                  إجمالي القاعة 1
                </td>
                <td className="p-3 text-center text-red-600 font-black text-xs">
                  <div>{formatEggs(getHallTotalCol("hall1", "red"), "red")}</div>
                  <div className="text-[9px] text-red-700/80 font-medium mt-0.5">({getHallTotalCol("hall1", "red").toLocaleString()} ب)</div>
                </td>
                <td className="p-3 text-center text-amber-600 font-black text-xs">
                  <div>{formatEggs(getHallTotalCol("hall1", "pale"), "pale")}</div>
                  <div className="text-[9px] text-amber-700/80 font-medium mt-0.5">({getHallTotalCol("hall1", "pale").toLocaleString()} ب)</div>
                </td>
                <td className="p-3 text-center text-emerald-700 font-black text-xs">
                  <div>{formatEggs(getHallTotalCol("hall1", "rough"), "rough")}</div>
                  <div className="text-[9px] text-emerald-800/80 font-medium mt-0.5">({getHallTotalCol("hall1", "rough").toLocaleString()} ب)</div>
                </td>
                <td className="p-3 text-center text-blue-600 font-black text-xs">
                  <div>{formatEggs(getHallTotalCol("hall1", "broken"), "broken")}</div>
                  <div className="text-[9px] text-blue-700/80 font-medium mt-0.5">({getHallTotalCol("hall1", "broken").toLocaleString()} ب)</div>
                </td>
                <td className="p-3 text-center text-amber-800 font-black text-xs">
                  <div>{formatEggs(getHallTotalCol("hall1", "dirty"), "dirty")}</div>
                  <div className="text-[9px] text-amber-900/80 font-medium mt-0.5">({getHallTotalCol("hall1", "dirty").toLocaleString()} ب)</div>
                </td>
                <td className="p-3 text-center text-rose-600 font-black text-xs">
                  <div>{formatEggs(getHallTotalCol("hall1", "damaged"), "damaged")}</div>
                  <div className="text-[9px] text-rose-700/80 font-medium mt-0.5">({getHallTotalCol("hall1", "damaged").toLocaleString()} ب)</div>
                </td>
                <td className="p-3 text-center text-emerald-950 bg-emerald-200/90 font-black rounded-bl-xl text-xs">
                  <div>{formatEggs(getHallGrandTotal("hall1"))}</div>
                  <div className="text-[9px] text-emerald-900 font-medium mt-0.5">({getHallGrandTotal("hall1").toLocaleString()} ب)</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Hall 2 Table */}
      <div className="space-y-3 pt-4">
        <div className="flex justify-between items-center py-2 px-1">
          <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full border border-emerald-200">
            نشط
          </span>
          <div className="border-r-4 border-emerald-600 pr-3">
            <h3 className="text-base font-extrabold text-slate-900">
              فرز إنتاج القاعة الثانية (2) حسب الطوابق
            </h3>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-300 rounded-2xl bg-slate-100/40">
          <table className="w-full min-w-[750px] border-collapse text-xs">
            <thead>
              <tr className="bg-slate-200/80 text-slate-800 font-bold border-b border-slate-300">
                <th className="p-3 text-center w-24 text-slate-700 font-bold">الطابق</th>
                <th className="p-3 text-center text-red-600 font-extrabold">أحمر</th>
                <th className="p-3 text-center text-amber-600 font-extrabold">شاحب</th>
                <th className="p-3 text-center text-emerald-700 font-extrabold">خشن</th>
                <th className="p-3 text-center text-blue-600 font-extrabold">كسر</th>
                <th className="p-3 text-center text-amber-800 font-extrabold">متسخ</th>
                <th className="p-3 text-center text-rose-600 font-extrabold">تالف</th>
                <th className="p-3 text-center w-28 text-slate-800 font-extrabold bg-slate-200">الكلي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-slate-100/30">
              {(safeData.hall2 || []).map((row) => (
                <tr key={row.floor} className="hover:bg-slate-100/80 transition-colors">
                  <td className="p-2 text-center font-bold text-slate-800 bg-slate-200/50">{row.floor}</td>
                  {[
                    { field: "red" as const, color: "focus-within:border-emerald-500 focus-within:ring-emerald-500" },
                    { field: "pale" as const, color: "focus-within:border-teal-500 focus-within:ring-teal-500" },
                    { field: "rough" as const, color: "focus-within:border-blue-500 focus-within:ring-blue-500" },
                    { field: "broken" as const, color: "focus-within:border-red-400 focus-within:ring-red-400" },
                    { field: "dirty" as const, color: "focus-within:border-amber-400 focus-within:ring-amber-400" },
                    { field: "damaged" as const, color: "focus-within:border-rose-500 focus-within:ring-rose-500" },
                  ].map(({ field, color }) => (
                    <td key={field} className="p-1.5">
                      <CartonTrayInput
                        value={row[field]}
                        onChange={(newVal) => handleInputChange("hall2", row.floor, field, newVal)}
                        colorClass={color}
                        isTrayOnly={["rough", "broken", "dirty", "damaged"].includes(field)}
                      />
                    </td>
                  ))}
                  <td className="p-2 text-center font-black text-slate-900 bg-slate-200/40">
                    <div className="font-extrabold text-xs">{formatEggs(getRowTotal(row))}</div>
                    <div className="text-[10px] text-slate-500 font-medium mt-0.5">({getRowTotal(row).toLocaleString()} ب)</div>
                  </td>
                </tr>
              ))}
              
              {/* Row Summary */}
              <tr className="bg-slate-200/90 font-bold border-t-2 border-slate-300">
                <td className="p-3 text-center text-slate-900 font-extrabold">
                  إجمالي القاعة 2
                </td>
                <td className="p-3 text-center text-red-600 font-black text-xs">
                  <div>{formatEggs(getHallTotalCol("hall2", "red"), "red")}</div>
                  <div className="text-[9px] text-red-700/80 font-medium mt-0.5">({getHallTotalCol("hall2", "red").toLocaleString()} ب)</div>
                </td>
                <td className="p-3 text-center text-amber-600 font-black text-xs">
                  <div>{formatEggs(getHallTotalCol("hall2", "pale"), "pale")}</div>
                  <div className="text-[9px] text-amber-700/80 font-medium mt-0.5">({getHallTotalCol("hall2", "pale").toLocaleString()} ب)</div>
                </td>
                <td className="p-3 text-center text-emerald-700 font-black text-xs">
                  <div>{formatEggs(getHallTotalCol("hall2", "rough"), "rough")}</div>
                  <div className="text-[9px] text-emerald-800/80 font-medium mt-0.5">({getHallTotalCol("hall2", "rough").toLocaleString()} ب)</div>
                </td>
                <td className="p-3 text-center text-blue-600 font-black text-xs">
                  <div>{formatEggs(getHallTotalCol("hall2", "broken"), "broken")}</div>
                  <div className="text-[9px] text-blue-700/80 font-medium mt-0.5">({getHallTotalCol("hall2", "broken").toLocaleString()} ب)</div>
                </td>
                <td className="p-3 text-center text-amber-800 font-black text-xs">
                  <div>{formatEggs(getHallTotalCol("hall2", "dirty"), "dirty")}</div>
                  <div className="text-[9px] text-amber-900/80 font-medium mt-0.5">({getHallTotalCol("hall2", "dirty").toLocaleString()} ب)</div>
                </td>
                <td className="p-3 text-center text-rose-600 font-black text-xs">
                  <div>{formatEggs(getHallTotalCol("hall2", "damaged"), "damaged")}</div>
                  <div className="text-[9px] text-rose-700/80 font-medium mt-0.5">({getHallTotalCol("hall2", "damaged").toLocaleString()} ب)</div>
                </td>
                <td className="p-3 text-center text-emerald-950 bg-emerald-200/90 font-black rounded-bl-xl text-xs">
                  <div>{formatEggs(getHallGrandTotal("hall2"))}</div>
                  <div className="text-[9px] text-emerald-900 font-medium mt-0.5">({getHallGrandTotal("hall2").toLocaleString()} ب)</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Export & Information section */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-200">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <HelpCircle className="h-4 w-4 shrink-0 text-slate-400" />
          <span>يتم فرز الإنتاج مرتين يومياً وتثبيت البيانات لمطابقتها مع السعة التخزينية.</span>
        </div>
        <button
          onClick={exportLocalCSV}
          className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs"
        >
          <Download className="h-4 w-4 text-emerald-400" />
          <span>تصدير كملف CSV</span>
        </button>
      </div>

    </div>
  );
});

export default EggSortingForm;
