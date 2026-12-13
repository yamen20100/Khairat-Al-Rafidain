import React, { useState, useMemo } from "react";
import { History, Calendar, CheckCircle2, Search } from "lucide-react";
import { EggSortingData, FeedInventoryData } from "../types";

interface WorkerHistoryProps {
  eggSorting?: EggSortingData;
  joint1?: any;
  joint2?: any;
  feedInv?: FeedInventoryData;
}

interface HistoryItem {
  id: string;
  type: string;
  title: string;
  details: string;
  time: string;
  status: "completed" | "pending";
}

export const WorkerHistory: React.FC<WorkerHistoryProps> = ({
  eggSorting,
  joint1,
  joint2,
  feedInv,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const historyItems: HistoryItem[] = useMemo(() => {
    const items: HistoryItem[] = [];

    if (eggSorting) {
      const sumFloor = (f: any) =>
        f ? (Number(f.red) || 0) + (Number(f.pale) || 0) + (Number(f.rough) || 0) + (Number(f.broken) || 0) + (Number(f.dirty) || 0) + (Number(f.damaged) || 0) : 0;
      const h1Count = Array.isArray(eggSorting.hall1) ? eggSorting.hall1.reduce((acc, f) => acc + sumFloor(f), 0) : 0;
      const h2Count = Array.isArray(eggSorting.hall2) ? eggSorting.hall2.reduce((acc, f) => acc + sumFloor(f), 0) : 0;
      if (h1Count > 0 || h2Count > 0) {
        items.push({
          id: `egg-${eggSorting.date}`,
          type: "egg",
          title: "فرز وتصنيف البيض اليومي",
          details: `عنبر 1: ${h1Count.toLocaleString("ar-IQ")} بيضة | عنبر 2: ${h2Count.toLocaleString("ar-IQ")} بيضة | العامل: ${eggSorting.workerName || "غير محدد"}`,
          time: eggSorting.date || "اليوم",
          status: "completed",
        });
      }
    }

    if (joint1 && (joint1.eggTotal > 0 || joint1.birdsStart > 0 || joint1.feedConsumed > 0)) {
      items.push({
        id: `joint-1-${joint1.date}`,
        type: "poultry",
        title: "التقرير اليومي المشترك - قاعة 1",
        details: `إنتاج البيض: ${joint1.eggTotal || 0} | الهلاكات: ${joint1.deaths || 0} | العلف: ${joint1.feedConsumed || 0} كغم`,
        time: joint1.date || "اليوم",
        status: "completed",
      });
    }

    if (joint2 && (joint2.eggTotal > 0 || joint2.birdsStart > 0 || joint2.feedConsumed > 0)) {
      items.push({
        id: `joint-2-${joint2.date}`,
        type: "poultry",
        title: "التقرير اليومي المشترك - قاعة 2",
        details: `إنتاج البيض: ${joint2.eggTotal || 0} | الهلاكات: ${joint2.deaths || 0} | العلف: ${joint2.feedConsumed || 0} كغم`,
        time: joint2.date || "اليوم",
        status: "completed",
      });
    }

    if (feedInv && feedInv.usages && feedInv.usages.length > 0) {
      const activeUsages = feedInv.usages.filter((u) => u.corn > 0 || u.soya > 0 || u.premix > 0);
      if (activeUsages.length > 0) {
        items.push({
          id: `feed-${feedInv.monthName}`,
          type: "feed",
          title: `سجل استهلاك العلف اليومي - ${feedInv.monthName || "الشهر الحالي"}`,
          details: `أيام الاستهلاك المسجلة: ${activeUsages.length} يوم | العامل: ${feedInv.workerName || "غير محدد"}`,
          time: feedInv.monthName || "الشهر الحالي",
          status: "completed",
        });
      }
    }

    return items;
  }, [eggSorting, joint1, joint2, feedInv]);

  const filteredItems = useMemo(() => {
    return historyItems.filter((item) => {
      const matchSearch =
        item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.details.toLowerCase().includes(searchTerm.toLowerCase());
      const matchType = typeFilter === "all" || item.type === typeFilter;
      return matchSearch && matchType;
    });
  }, [historyItems, searchTerm, typeFilter]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm">سجل إرساليات واستمارات العمال</h3>
            <p className="text-xs text-slate-500">متابعة الإدخالات والمستندات المسجلة</p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-48">
            <Search className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="بحث في السجلات..."
              className="w-full text-xs pr-8 pl-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50/50 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl text-xs">
            <button
              onClick={() => setTypeFilter("all")}
              className={`px-2 py-1 rounded-lg transition-all ${
                typeFilter === "all" ? "bg-white font-bold text-slate-800 shadow-xs" : "text-slate-500"
              }`}
            >
              الكل
            </button>
            <button
              onClick={() => setTypeFilter("egg")}
              className={`px-2 py-1 rounded-lg transition-all ${
                typeFilter === "egg" ? "bg-white font-bold text-amber-700 shadow-xs" : "text-slate-500"
              }`}
            >
              البيض
            </button>
            <button
              onClick={() => setTypeFilter("poultry")}
              className={`px-2 py-1 rounded-lg transition-all ${
                typeFilter === "poultry" ? "bg-white font-bold text-emerald-700 shadow-xs" : "text-slate-500"
              }`}
            >
              القاعات
            </button>
            <button
              onClick={() => setTypeFilter("feed")}
              className={`px-2 py-1 rounded-lg transition-all ${
                typeFilter === "feed" ? "bg-white font-bold text-indigo-700 shadow-xs" : "text-slate-500"
              }`}
            >
              العلف
            </button>
          </div>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="text-center py-8 text-slate-400">
          <Calendar className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-xs">لا توجد إرساليات مسجلة تطابق البحث حالياً.</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="p-3 bg-slate-50/70 hover:bg-slate-100/70 transition-all rounded-xl border border-slate-100 flex items-center justify-between gap-3 text-right"
            >
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  مسجل
                </span>
                <span className="text-[10px] text-slate-400">{item.time}</span>
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-xs text-slate-800">{item.title}</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">{item.details}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default WorkerHistory;
