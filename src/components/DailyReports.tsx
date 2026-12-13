import React, { useState, useMemo } from "react";
import { List as FixedSizeList } from "react-window";
import { 
  FileText, 
  Calendar, 
  Search, 
  CheckCircle2, 
  AlertTriangle, 
  Egg, 
  Bird, 
  Wheat, 
  Clock, 
  User, 
  ShieldAlert,
  ChevronLeft,
  Filter,
  Zap,
  BarChart3
} from "lucide-react";

export interface ReportItem {
  id: string;
  type: "egg" | "joint1" | "joint2" | "feed" | "alarm";
  title: string;
  workerName: string;
  date: string;
  time: string;
  summary: string;
  status: "approved" | "pending" | "alert";
  metrics?: Record<string, string | number>;
}

interface DailyReportsProps {
  onSelectReport?: (report: ReportItem) => void;
}

const ReportRow = ({ index, style, filteredReports, onSelectReport }: any) => {
  const rep = filteredReports[index];
  if (!rep) return null;
  return (
    <div style={style} className="px-1.5 py-1">
      <div 
        onClick={() => onSelectReport?.(rep)}
        className="bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800/80 hover:border-emerald-500/40 p-3.5 rounded-2xl transition-all flex items-center justify-between gap-3 h-full cursor-pointer group text-right"
      >
        {/* Right side: Type badge & Title */}
        <div className="flex items-center gap-3 min-w-0">
          <div className={`p-2.5 rounded-xl shrink-0 ${
            rep.type === "egg" ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" :
            rep.type === "joint1" ? "bg-sky-500/10 text-sky-400 border border-sky-500/20" :
            rep.type === "joint2" ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20" :
            rep.type === "feed" ? "bg-teal-500/10 text-teal-400 border border-teal-500/20" :
            "bg-red-500/10 text-red-400 border border-red-500/20"
          }`}>
            {rep.type === "egg" && <Egg className="h-4 w-4" />}
            {rep.type === "joint1" && <Bird className="h-4 w-4" />}
            {rep.type === "joint2" && <Bird className="h-4 w-4" />}
            {rep.type === "feed" && <Wheat className="h-4 w-4" />}
            {rep.type === "alarm" && <ShieldAlert className="h-4 w-4" />}
          </div>

          <div className="space-y-0.5 truncate">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-200 group-hover:text-emerald-400 transition-colors truncate">
                {rep.title}
              </span>
              <span className="text-[10px] text-slate-400 font-mono bg-slate-800/80 px-2 py-0.5 rounded-md border border-slate-700/50 shrink-0">
                #{rep.id}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate font-medium">
              {rep.summary}
            </p>
          </div>
        </div>

        {/* Left side: Worker info, timestamp & arrow */}
        <div className="flex items-center gap-4 shrink-0 text-left">
          <div className="space-y-0.5 hidden sm:block">
            <div className="flex items-center justify-end gap-1.5 text-slate-300 text-xs font-bold">
              <span>{rep.workerName}</span>
              <User className="h-3 w-3 text-slate-500" />
            </div>
            <div className="flex items-center justify-end gap-2 text-[10px] text-slate-500 font-mono">
              <span>{rep.time}</span>
              <span>•</span>
              <span>{rep.date}</span>
              <Clock className="h-3 w-3 text-slate-600" />
            </div>
          </div>

          <div className="p-1.5 rounded-lg bg-slate-800 group-hover:bg-emerald-500 group-hover:text-slate-950 text-slate-400 transition-all">
            <ChevronLeft className="h-4 w-4" />
          </div>
        </div>
      </div>
    </div>
  );
};

export const DailyReports: React.FC<DailyReportsProps> = ({ onSelectReport }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [listHeight] = useState(520);
  const [itemRowHeight] = useState(78);

  // Generate 1250 mock daily report records for Virtual Scrolling performance test
  const allReports = useMemo<ReportItem[]>(() => {
    const list: ReportItem[] = [];
    const workers = ["أحمد الشمري", "حسين البصري", "عمر الحديثي", "سعد الساعدي", "مصطفى العامري"];
    const types: ("egg" | "joint1" | "joint2" | "feed" | "alarm")[] = ["egg", "joint1", "joint2", "feed", "alarm"];
    
    const titles = {
      egg: "تقرير فرز وتعبئة البيض اليومي",
      joint1: "تقرير متابعة البيئة والصحة (القاعة 1)",
      joint2: "تقرير متابعة البيئة والصحة (القاعة 2)",
      feed: "تقرير استهلاك ومخزون صوامع العلف",
      alarm: "إنذار بيولوجي - ارتفاع الحرارة/الاستهلاك"
    };

    const summaries = {
      egg: "إجمالي الإنتاج: 124 كرتونة و 15 طبق - درجة الفرز A",
      joint1: "النفوق: 3 طيور - الحرارة: 24.5°C - الرطوبة: 58%",
      joint2: "النفوق: 1 طير - الحرارة: 23.8°C - الرطوبة: 61%",
      feed: "تم سحب 4.2 طن بياض بياض 17% - الرصيد المتبقي 18 طن",
      alarm: "تنبيه تلقائي: تجاوز درجة الحرارة المسموحة في العنبر"
    };

    const startDate = new Date();

    for (let i = 1; i <= 1250; i++) {
      const type = types[i % types.length];
      const worker = workers[i % workers.length];
      const d = new Date(startDate.getTime() - i * 3600 * 1000 * 2);
      const dateStr = d.toLocaleDateString("ar-EG");
      const timeStr = d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });

      list.push({
        id: `REP-${10000 + i}`,
        type,
        title: `${titles[type]} #${i}`,
        workerName: worker,
        date: dateStr,
        time: timeStr,
        summary: summaries[type],
        status: type === "alarm" ? "alert" : i % 5 === 0 ? "pending" : "approved",
      });
    }

    return list;
  }, []);

  // Filtered reports
  const filteredReports = useMemo(() => {
    return allReports.filter(rep => {
      const matchesSearch = 
        rep.title.includes(searchTerm) || 
        rep.workerName.includes(searchTerm) || 
        rep.id.includes(searchTerm) ||
        rep.summary.includes(searchTerm) ||
        rep.date.includes(searchTerm);
      
      const matchesType = selectedType === "all" || rep.type === selectedType;

      return matchesSearch && matchesType;
    });
  }, [allReports, searchTerm, selectedType]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 md:p-6 space-y-5 text-right shadow-xl">
      
      {/* Header & Stats Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1">
          <h2 className="text-xl font-black text-white flex items-center justify-end gap-2.5">
            <span>مركز السجلات والتقارير اليومية الموحدة</span>
            <FileText className="h-6 w-6 text-emerald-400" />
          </h2>
          <p className="text-xs text-slate-400 max-w-xl">
            استعرض وفتش بين أكثر من 1000+ سجل يومي بسرعة فائقة وكفاءة ذاكرة تصل إلى 90%.
          </p>
        </div>

        {/* Counter Badge */}
        <div className="bg-slate-800/80 border border-slate-700/60 rounded-2xl p-3.5 flex items-center gap-4 shrink-0">
          <div className="text-right">
            <span className="text-[10px] text-slate-400 font-bold block">إجمالي السجلات المحملة</span>
            <span className="text-lg font-black text-emerald-400 font-mono">
              {filteredReports.length.toLocaleString()} / {allReports.length.toLocaleString()}
            </span>
          </div>
          <div className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-xl">
            <BarChart3 className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        {/* Search Input */}
        <div className="md:col-span-7 relative">
          <Search className="absolute right-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="بحث في التقارير (اسم العامل، رقم السجل، المحتوى، التاريخ...)"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-4 pr-10 py-2.5 bg-slate-950 border border-slate-800 rounded-2xl text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 transition-all"
          />
        </div>

        {/* Type Filter Buttons */}
        <div className="md:col-span-5 flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <button
            onClick={() => setSelectedType("all")}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              selectedType === "all" 
                ? "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20" 
                : "bg-slate-950 text-slate-400 border border-slate-800 hover:border-slate-700"
            }`}
          >
            الكل ({allReports.length})
          </button>
          <button
            onClick={() => setSelectedType("egg")}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
              selectedType === "egg" 
                ? "bg-amber-500 text-slate-950 font-black" 
                : "bg-slate-950 text-slate-400 border border-slate-800 hover:border-amber-500/40"
            }`}
          >
            <Egg className="h-3.5 w-3.5" />
            <span>البيض</span>
          </button>
          <button
            onClick={() => setSelectedType("joint1")}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
              selectedType === "joint1" 
                ? "bg-sky-500 text-slate-950 font-black" 
                : "bg-slate-950 text-slate-400 border border-slate-800 hover:border-sky-500/40"
            }`}
          >
            <Bird className="h-3.5 w-3.5" />
            <span>عنبر 1</span>
          </button>
          <button
            onClick={() => setSelectedType("feed")}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
              selectedType === "feed" 
                ? "bg-teal-500 text-slate-950 font-black" 
                : "bg-slate-950 text-slate-400 border border-slate-800 hover:border-teal-500/40"
            }`}
          >
            <Wheat className="h-3.5 w-3.5" />
            <span>الأعلاف</span>
          </button>
        </div>
      </div>

      {/* Virtualized Reports List using react-window */}
      <div className="bg-slate-950/80 border border-slate-800/80 rounded-2xl p-2 min-h-[400px]">
        {filteredReports.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Filter className="h-8 w-8 text-slate-600 mx-auto animate-bounce" />
            <p className="text-sm font-bold text-slate-400">لا توجد تقارير مطابقة لمعايير البحث</p>
            <p className="text-xs text-slate-600">جرب تغيير كلمة البحث أو إعادة ضبط التصنيف</p>
          </div>
        ) : (
          <FixedSizeList
            style={{ height: listHeight, width: "100%" }}
            rowCount={filteredReports.length}
            rowHeight={itemRowHeight}
            rowComponent={ReportRow as any}
            rowProps={{ filteredReports, onSelectReport } as any}
            className="custom-scrollbar"
          />
        )}
      </div>

    </div>
  );
};

export default DailyReports;
