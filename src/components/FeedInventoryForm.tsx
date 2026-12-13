import React from "react";
import { FeedInventoryData, FeedDayUsage, FeedTreatmentInventoryItem } from "../types";
import { normalizeFeedInventoryData } from "../lib/defaultData";
import { AlertTriangle, TrendingDown, Layers, CheckCircle } from "lucide-react";

interface FeedInventoryFormProps {
  data: FeedInventoryData;
  onChange: (newData: FeedInventoryData) => void;
  onReset: () => void;
  onHistoricalReset?: () => void;
  onSave?: () => void;
  layoutDensity?: "cozy" | "compact";
}

export const FeedInventoryForm: React.FC<FeedInventoryFormProps> = React.memo(({ data, onChange, onReset, onHistoricalReset, onSave }) => {
  const safeData = React.useMemo(() => {
    return normalizeFeedInventoryData(data, data?.month || "");
  }, [data]);
  
  const handleSiloChange = (field: "siloCornInitial" | "siloSoyaInitial" | "siloLimestoneInitial", val: number) => {
    onChange({
      ...safeData,
      [field]: val >= 0 ? val : 0,
    });
  };

  const handleCellChange = (dayNum: number, field: keyof Omit<FeedDayUsage, "day">, val: number) => {
    const list = [...(safeData.usages || [])];
    const index = list.findIndex((u) => u.day === dayNum);
    
    if (index !== -1) {
      list[index] = {
        ...list[index],
        [field]: val >= 0 ? val : 0,
      };
      
      onChange({
        ...safeData,
        usages: list,
      });
    }
  };

  // Sum helpers with safe array fallback
  const usagesList = Array.isArray(safeData?.usages) ? safeData.usages : [];
  const getColTotal = (field: keyof Omit<FeedDayUsage, "day">) => {
    return usagesList.reduce((sum, u) => sum + (Number(u?.[field]) || 0), 0);
  };

  const totalCornUsed = getColTotal("corn");
  const totalSoyaUsed = getColTotal("soya");
  const totalLimestoneUsed = getColTotal("limestone");

  const remCorn = (Number(safeData?.siloCornInitial) || 0) - totalCornUsed;
  const remSoya = (Number(safeData?.siloSoyaInitial) || 0) - totalSoyaUsed;
  const initialLimestone = safeData?.siloLimestoneInitial !== undefined ? Number(safeData.siloLimestoneInitial) : 15000;
  const remLimestone = initialLimestone - totalLimestoneUsed;

  const cornAlert = remCorn < 0;
  const soyaAlert = remSoya < 0;
  const limestoneAlert = remLimestone < 0;
  const feedTreatments = safeData.feedTreatmentInventory || [];
  const updateFeedTreatment = (id: string, field: keyof FeedTreatmentInventoryItem, value: string | number) => {
    const next = feedTreatments.map(item => item.id === id ? { ...item, [field]: field === "name" || field === "unit" || field === "details" ? value : Math.max(0, Number(value) || 0) } as FeedTreatmentInventoryItem : item);
    onChange({ ...safeData, feedTreatmentInventory: next });
  };
  const addFeedTreatment = () => onChange({ ...safeData, feedTreatmentInventory: [...feedTreatments, { id: `feed-treatment-${Date.now()}`, name: "", unit: "كجم", initialStock: 0, stock: 0, consumed: 0, details: "" }] });
  const removeFeedTreatment = (id: string) => onChange({ ...safeData, feedTreatmentInventory: feedTreatments.filter(item => item.id !== id) });

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 space-y-6 text-right" id="feed_inventory_form">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between border-b border-slate-100 pb-4 gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center justify-end gap-2">
            <span>سجل إنتاج ومخزون الأعلاف الشهرية</span>
            <AlertTriangle className="h-5 w-5 text-amber-500" />
          </h2>
          <p className="text-xs text-slate-400">إدارة ومراقبة استهلاك المواد الأولية لإنتاج الأعلاف ومراقبة منسوب الصوامع الفعلي</p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm font-bold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
            الشهر: {data.monthName}
          </span>
        </div>
      </div>

      {/* Silo Inventory status cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="silo_setup_cards">
        
        {/* Silo 1: Corn */}
        <div className={`p-4 rounded-xl border ${cornAlert ? "bg-red-50/50 border-red-200" : "bg-emerald-50/30 border-slate-100"} space-y-3`}>
          <div className="flex justify-between items-center">
            <span className={`text-xs px-2 py-0.5 rounded-md font-bold ${cornAlert ? "bg-red-100 text-red-700 animate-pulse" : "bg-emerald-100 text-emerald-800"}`}>
              {cornAlert ? "مخزن منخفض جداً أو عجز!" : "مستوى مستقر"}
            </span>
            <h4 className="font-bold text-sm text-slate-800">صومعة الذرة الصفراء (Corn Silo)</h4>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="silo_corn_input" className="text-[11px] font-semibold text-slate-500">الرصيد الأولي المقدر (كجم)</label>
              <input
                id="silo_corn_input"
                type="number"
                min="0"
                aria-label="الرصيد الأولي المقدر لصومعة الذرة الصفراء"
                value={safeData.siloCornInitial}
                readOnly
                tabIndex={-1}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-center font-bold text-slate-800 focus:border-emerald-500 focus:outline-none text-sm"
              />
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-500 block">الرصيد المتبقي المتاح (كجم)</span>
              <div className={`w-full py-2 rounded-xl text-center font-black text-sm ${cornAlert ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-800"}`}>
                {remCorn.toLocaleString()} كجم
              </div>
            </div>
          </div>
        </div>

        {/* Silo 2: Soya */}
        <div className={`p-4 rounded-xl border ${soyaAlert ? "bg-red-50/50 border-red-200" : "bg-teal-50/30 border-slate-100"} space-y-3`}>
          <div className="flex justify-between items-center">
            <span className={`text-xs px-2 py-0.5 rounded-md font-bold ${soyaAlert ? "bg-red-100 text-red-700 animate-pulse" : "bg-teal-100 text-teal-800"}`}>
              {soyaAlert ? "مخزن منخفض جداً أو عجز!" : "مستوى مستقر"}
            </span>
            <h4 className="font-bold text-sm text-slate-800">صومعة كسب الصويا (Soya Silo)</h4>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500">الرصيد الأولي المقدر (كجم)</label>
              <input
                type="number"
                min="0"
                value={safeData.siloSoyaInitial}
                readOnly
                tabIndex={-1}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-center font-bold text-slate-800 focus:border-emerald-500 focus:outline-none text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500">الرصيد المتبقي المتاح (كجم)</label>
              <div className={`w-full py-2 rounded-xl text-center font-black text-sm ${soyaAlert ? "bg-red-100 text-red-700" : "bg-teal-100 text-teal-800"}`}>
                {remSoya.toLocaleString()} كجم
              </div>
            </div>
          </div>
        </div>

        {/* Silo 3: Limestone */}
        <div className={`p-4 rounded-xl border ${limestoneAlert ? "bg-red-50/50 border-red-200" : "bg-stone-50/30 border-slate-100"} space-y-3`}>
          <div className="flex justify-between items-center">
            <span className={`text-xs px-2 py-0.5 rounded-md font-bold ${limestoneAlert ? "bg-red-100 text-red-700 animate-pulse" : "bg-stone-100 text-stone-800"}`}>
              {limestoneAlert ? "مخزن منخفض جداً أو عجز!" : "مستوى مستقر"}
            </span>
            <h4 className="font-bold text-sm text-slate-800">رصيد الكلس / الحجر (Limestone)</h4>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500">الرصيد الأولي المقدر (كجم)</label>
              <input
                type="number"
                min="0"
                value={initialLimestone}
                readOnly
                tabIndex={-1}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-center font-bold text-slate-800 focus:border-emerald-500 focus:outline-none text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500">الرصيد المتبقي المتاح (كجم)</label>
              <div className={`w-full py-2 rounded-xl text-center font-black text-sm ${limestoneAlert ? "bg-red-100 text-red-700" : "bg-stone-100 text-stone-800"}`}>
                {remLimestone.toLocaleString()} كجم
              </div>
            </div>
          </div>
        </div>

      </div>

      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 space-y-4" id="feed_treatments_inventory">
        <div className="flex items-center justify-between"><div><h3 className="text-sm font-black text-emerald-950">مخزن علاجات العلف</h3><p className="text-[10px] text-slate-500 mt-1">أدخل المواد المصروفة من مخزن العلف فقط. الوحدة كجم أو طن، ولا تُعرض في التقرير المشترك.</p></div><button type="button" onClick={addFeedTreatment} className="px-3 py-2 rounded-xl bg-emerald-700 text-white text-xs font-black">+ إضافة علاج علف</button></div>
        {feedTreatments.length ? <div className="space-y-2">{feedTreatments.map(item => <div key={item.id} className="grid grid-cols-2 md:grid-cols-7 gap-2 items-end bg-white rounded-xl border border-emerald-100 p-3"><label className="text-[10px] font-bold">اسم المادة<input value={item.name} onChange={e => updateFeedTreatment(item.id, "name", e.target.value)} className="mt-1 w-full rounded-lg border p-2 text-xs" placeholder="مضاد سموم" /></label><label className="text-[10px] font-bold">الوحدة<select value={item.unit} onChange={e => updateFeedTreatment(item.id, "unit", e.target.value)} className="mt-1 w-full rounded-lg border p-2 text-xs"><option value="كجم">كجم</option><option value="طن">طن</option></select></label><label className="text-[10px] font-bold">الرصيد الافتتاحي<input type="number" min="0" step="0.01" value={item.initialStock} onChange={e => updateFeedTreatment(item.id, "initialStock", e.target.value)} className="mt-1 w-full rounded-lg border p-2 text-xs" /></label><label className="text-[10px] font-bold">المصروف<input type="number" min="0" step="0.01" value={item.consumed} onChange={e => updateFeedTreatment(item.id, "consumed", e.target.value)} className="mt-1 w-full rounded-lg border p-2 text-xs" /></label><div className="text-[10px] font-black text-emerald-800 bg-emerald-50 rounded-lg p-2 text-center">المتبقي<br />{Math.max(0, item.initialStock - item.consumed).toLocaleString()} {item.unit}</div><label className="text-[10px] font-bold">التفاصيل<input value={item.details || ""} onChange={e => updateFeedTreatment(item.id, "details", e.target.value)} className="mt-1 w-full rounded-lg border p-2 text-xs" /></label><button type="button" onClick={() => removeFeedTreatment(item.id)} className="p-2 text-rose-600 rounded-lg" title="حذف المادة">حذف</button></div>)}</div> : <div className="text-xs text-slate-500 text-center py-3">لا توجد علاجات علف مضافة.</div>}
      </div>

      {/* Main 31-day data grid with custom scrollbar */}
      <div className="space-y-3">
        <span className="text-xs font-bold text-slate-500 block">جدول الاستهلاك اليومي التفصيلي للمكونات (31 يوماً بالتفصيل)</span>
        
        <div className="overflow-x-auto border border-slate-100 rounded-xl shadow-inner max-h-[500px]">
          <table className="w-full min-w-[1200px] border-collapse text-xs">
            <thead className="bg-slate-800 text-white font-bold sticky top-0 z-10 shadow-sm">
              <tr>
                <th className="p-3 text-center sticky right-0 bg-slate-800 z-20 w-16 shadow-sm border-l border-slate-700">اليوم</th>
                <th className="p-3 text-center">ذرة صفراء</th>
                <th className="p-3 text-center">كسب صويا</th>
                <th className="p-3 text-center">نخالة</th>
                <th className="p-3 text-center">زيت نباتي</th>
                <th className="p-3 text-center">بريمكس</th>
                <th className="p-3 text-center">كلس (حجر)</th>
                <th className="p-3 text-center">بري اكتف</th>
                <th className="p-3 text-center">بري كروث</th>
                <th className="p-3 text-center">مضاد تسمم</th>
                <th className="p-3 text-center">مضاد++</th>
                <th className="p-3 text-center">لايسين</th>
                <th className="p-3 text-center">سلكاج</th>
                <th className="p-3 text-center">MCP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(safeData.usages || []).map((row) => (
                <tr key={row.day} className="hover:bg-slate-50 transition-colors">
                  <td className="p-2 text-center font-bold text-slate-800 bg-slate-100 sticky right-0 z-10 border-l border-slate-200">
                    {row.day}
                  </td>
                  {[
                    { field: "corn" as const, color: "focus-within:border-amber-400 bg-amber-50/10" },
                    { field: "soya" as const, color: "focus-within:border-blue-400 bg-blue-50/10" },
                    { field: "bran" as const, color: "focus-within:border-slate-400" },
                    { field: "oil" as const, color: "focus-within:border-teal-400" },
                    { field: "premix" as const, color: "focus-within:border-emerald-400" },
                    { field: "limestone" as const, color: "focus-within:border-stone-400" },
                    { field: "preActive" as const, color: "focus-within:border-indigo-400" },
                    { field: "preGrowth" as const, color: "focus-within:border-pink-400" },
                    { field: "antiToxin" as const, color: "focus-within:border-rose-400" },
                    { field: "antiPlus" as const, color: "focus-within:border-red-400" },
                    { field: "lysine" as const, color: "focus-within:border-violet-400" },
                    { field: "selCage" as const, color: "focus-within:border-purple-400" },
                    { field: "mcp" as const, color: "focus-within:border-amber-600" },
                  ].map(({ field, color }) => (
                    <td key={field} className={`p-0.5 ${color.includes("bg-") ? color.split(" ")[1] : ""}`}>
                      <input
                        type="number"
                        min="0"
                        value={row[field]}
                        readOnly
                        tabIndex={-1}
                        className={`w-full p-1 border border-transparent hover:border-slate-200 rounded text-center font-semibold text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-slate-200 ${color}`}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            
            {/* Table Footer with Summary */}
            <tfoot className="bg-slate-100 font-bold sticky bottom-0 z-10 shadow-md">
              <tr className="border-t border-slate-300 text-slate-900">
                <td className="p-3 text-center sticky right-0 bg-slate-100 z-20 border-l border-slate-200 text-sm">المجموع</td>
                <td className="p-3 text-center text-amber-700 text-sm">{getColTotal("corn").toLocaleString()}</td>
                <td className="p-3 text-center text-blue-700 text-sm">{getColTotal("soya").toLocaleString()}</td>
                <td className="p-3 text-center text-slate-700">{getColTotal("bran").toLocaleString()}</td>
                <td className="p-3 text-center text-teal-700">{getColTotal("oil").toLocaleString()}</td>
                <td className="p-3 text-center text-emerald-700">{getColTotal("premix").toLocaleString()}</td>
                <td className="p-3 text-center text-stone-700">{getColTotal("limestone").toLocaleString()}</td>
                <td className="p-3 text-center text-indigo-700">{getColTotal("preActive").toLocaleString()}</td>
                <td className="p-3 text-center text-pink-700">{getColTotal("preGrowth").toLocaleString()}</td>
                <td className="p-3 text-center text-rose-700">{getColTotal("antiToxin").toLocaleString()}</td>
                <td className="p-3 text-center text-red-700">{getColTotal("antiPlus").toLocaleString()}</td>
                <td className="p-3 text-center text-violet-700">{getColTotal("lysine").toLocaleString()}</td>
                <td className="p-3 text-center text-purple-700">{getColTotal("selCage").toLocaleString()}</td>
                <td className="p-3 text-center text-amber-900">{getColTotal("mcp").toLocaleString()}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

    </div>
  );
});

export default FeedInventoryForm;
