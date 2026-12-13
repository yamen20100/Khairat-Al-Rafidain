import React, { useState, useEffect } from "react";
import { 
  Folder, 
  Download, 
  FileSpreadsheet, 
  Image as ImageIcon, 
  Database, 
  HardDrive, 
  RefreshCw, 
  FolderOpen, 
  Search, 
  CheckCircle2, 
  FileText, 
  Sparkles,
  ExternalLink,
  Archive,
  Info,
  Bell
} from "lucide-react";

interface KhairatFileInfo {
  name: string;
  folderKey: string;
  folderNameAr: string;
  size: number;
  sizeFormatted: string;
  mtime: number;
  dateFormatted: string;
  downloadUrl: string;
  viewUrl?: string;
}

interface KhairatFilesResponse {
  success: boolean;
  masterPath: string;
  stats: {
    imagesCount: number;
    reportsCount: number;
    backupsCount: number;
    notificationsCount?: number;
    totalFiles: number;
    totalSizeFormatted: string;
  };
  files: {
    images: KhairatFileInfo[];
    reports: KhairatFileInfo[];
    backups: KhairatFileInfo[];
    notifications?: KhairatFileInfo[];
  };
}

export const KhairatFolderHub: React.FC = () => {
  const [data, setData] = useState<KhairatFilesResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"reports" | "images" | "backups" | "notifications">("reports");
  const [searchQuery, setSearchQuery] = useState("");
  const [openStatus, setOpenStatus] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const sessionHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {};
    try {
      const token = localStorage.getItem("kf_session_token");
      if (token) headers["x-session-token"] = token;
    } catch {}
    return headers;
  };

  const downloadAuthenticated = async (url: string, filename: string) => {
    try {
      const response = await fetch(url, { headers: sessionHeaders() });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      console.warn("تعذر تنزيل الملف المحمي:", error);
    }
  };

  const fetchKhairatFiles = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/khairat/files", { headers: sessionHeaders() });
      const json = await res.json();
      if (json.success) {
        setData(json);
      }
    } catch (err) {
      console.warn("Could not fetch Khairat folder stats:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKhairatFiles();
    const interval = setInterval(fetchKhairatFiles, 30000);

    const handleExportRefresh = () => {
      fetchKhairatFiles();
    };

    window.addEventListener("khairat_export_saved", handleExportRefresh);
    window.addEventListener("kf_data_updated", handleExportRefresh);

    return () => {
      clearInterval(interval);
      window.removeEventListener("khairat_export_saved", handleExportRefresh);
      window.removeEventListener("kf_data_updated", handleExportRefresh);
    };
  }, []);

  const handleOpenFolder = async (type: "khairat" | "reports" | "images" | "backups" | "notifications" = "khairat") => {
    setOpenStatus("جاري فتح المجلد...");
    try {
      const res = await fetch("/api/db/open-folder", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...sessionHeaders() },
        body: JSON.stringify({ type })
      });
      const json = await res.json();
      setOpenStatus(json.message || "تم فتح المجلد بنجاح");
      setTimeout(() => setOpenStatus(null), 4000);
    } catch (err) {
      setOpenStatus("تم تجهيز المجلد في مسار التطبيق");
      setTimeout(() => setOpenStatus(null), 4000);
    }
  };

  const currentFiles = data?.files ? data.files[activeTab] || [] : [];
  const filteredFiles = currentFiles.filter(f => 
    f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.dateFormatted.includes(searchQuery)
  );

  return (
    <div className="bg-white rounded-2xl border border-amber-200/80 shadow-md p-4 sm:p-5 text-right space-y-4 overflow-hidden relative" style={{ direction: "rtl" }}>
      {/* Background Subtle Accent */}
      <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/5 rounded-bl-full pointer-events-none -z-0"></div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-amber-100 relative z-10">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-br from-amber-500 to-amber-700 text-white rounded-xl shadow-sm">
            <Folder className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-slate-850">مستودع ملفات النظام (مجلد خيرات الرافدين)</h3>
              <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full border border-amber-200">
                حفظ مباشر
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              يتم حفظ جميع التقارير المصدرة والصور الميدانية وقواعد البيانات تلقائياً داخل مجلد <code className="font-mono text-amber-800 font-bold bg-amber-50 px-1 py-0.5 rounded">خيرات_الرافدين</code> في مجلدات التطبيق.
            </p>
          </div>
        </div>

        {/* Global Actions */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            onClick={() => handleOpenFolder("khairat")}
            className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95 shadow-2xs cursor-pointer"
            title="فتح المجلد على الحاسوب"
          >
            <FolderOpen className="h-4 w-4 text-amber-700" />
            <span>فتح المجلد 📂</span>
          </button>
          
          <button
            onClick={() => downloadAuthenticated("/api/khairat/download-zip?scope=all", "مجلد_خيرات_الرافدين_الكامل.zip")}
            className="px-3 py-2 bg-gradient-to-l from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95 shadow-sm cursor-pointer"
            title="تحميل الأرشيف بالكامل بصيغة مضغوطة"
          >
            <Archive className="h-4 w-4" />
            <span>تحميل الكل (ZIP) 📦</span>
          </button>

          <button
            onClick={fetchKhairatFiles}
            disabled={loading}
            className="p-2 text-slate-400 hover:text-amber-700 hover:bg-amber-50 rounded-xl transition-all border border-slate-100 cursor-pointer"
            title="تحديث البيانات"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin text-amber-600" : ""}`} />
          </button>
        </div>
      </div>

      {openStatus && (
        <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center justify-between animate-fade-in font-medium">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{openStatus}</span>
          </div>
        </div>
      )}

      {/* Live Statistics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 relative z-10">
        {/* Reports Box */}
        <button
          onClick={() => setActiveTab("reports")}
          className={`p-3 rounded-xl border text-right transition-all flex flex-col justify-between cursor-pointer ${
            activeTab === "reports"
              ? "bg-amber-500/10 border-amber-400 shadow-2xs ring-1 ring-amber-400"
              : "bg-slate-50/70 border-slate-200/80 hover:bg-amber-50/50"
          }`}
        >
          <div className="flex items-center justify-between text-amber-800 mb-1">
            <FileSpreadsheet className="h-4 w-4" />
            <span className="text-[11px] font-bold">التقارير المصدرة</span>
          </div>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-lg font-black text-slate-800">
              {data?.stats?.reportsCount || 0}
            </span>
            <span className="text-[10px] text-slate-400">ملف إكسل/PDF</span>
          </div>
        </button>

        {/* Images Box */}
        <button
          onClick={() => setActiveTab("images")}
          className={`p-3 rounded-xl border text-right transition-all flex flex-col justify-between cursor-pointer ${
            activeTab === "images"
              ? "bg-amber-500/10 border-amber-400 shadow-2xs ring-1 ring-amber-400"
              : "bg-slate-50/70 border-slate-200/80 hover:bg-amber-50/50"
          }`}
        >
          <div className="flex items-center justify-between text-amber-800 mb-1">
            <ImageIcon className="h-4 w-4" />
            <span className="text-[11px] font-bold">الصور والتوثيقات</span>
          </div>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-lg font-black text-slate-800">
              {data?.stats?.imagesCount || 0}
            </span>
            <span className="text-[10px] text-slate-400">صورة ميدانية</span>
          </div>
        </button>

        {/* Backups Box */}
        <button
          onClick={() => setActiveTab("backups")}
          className={`p-3 rounded-xl border text-right transition-all flex flex-col justify-between cursor-pointer ${
            activeTab === "backups"
              ? "bg-amber-500/10 border-amber-400 shadow-2xs ring-1 ring-amber-400"
              : "bg-slate-50/70 border-slate-200/80 hover:bg-amber-50/50"
          }`}
        >
          <div className="flex items-center justify-between text-amber-800 mb-1">
            <Database className="h-4 w-4" />
            <span className="text-[11px] font-bold">قواعد البيانات</span>
          </div>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-lg font-black text-slate-800">
              {data?.stats?.backupsCount || 0}
            </span>
            <span className="text-[10px] text-slate-400">نسخة SQLite</span>
          </div>
        </button>

        {/* Total Size */}
        <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/70 text-right flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-600 mb-1">
            <HardDrive className="h-4 w-4 text-slate-500" />
            <span className="text-[11px] font-bold">الحجم الكلي</span>
          </div>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-lg font-black text-amber-800">
              {data?.stats?.totalSizeFormatted || "0 B"}
            </span>
            <span className="text-[10px] text-slate-400">{data?.stats?.totalFiles || 0} ملف</span>
          </div>
        </div>
      </div>

      {/* Tab Selector and Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-2">
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-full sm:w-auto">
          <button
            onClick={() => setActiveTab("reports")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === "reports"
                ? "bg-white text-amber-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-amber-700" />
            <span>التقارير المصدرة ({data?.stats?.reportsCount || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab("images")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === "images"
                ? "bg-white text-amber-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5 text-amber-700" />
            <span>الصور والتوثيقات ({data?.stats?.imagesCount || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab("backups")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === "backups"
                ? "bg-white text-amber-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Database className="h-3.5 w-3.5 text-amber-700" />
            <span>قواعد البيانات ({data?.stats?.backupsCount || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab("notifications")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === "notifications"
                ? "bg-white text-amber-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Bell className="h-3.5 w-3.5 text-amber-700" />
            <span>الإشعارات ({data?.stats?.notificationsCount || 0})</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث في أسماء الملفات أو التاريخ..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
          />
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
        </div>
      </div>

      {/* Files List Table */}
      <div className="border border-slate-100 rounded-xl overflow-hidden">
        {filteredFiles.length === 0 ? (
          <div className="py-8 px-4 text-center text-slate-400 text-xs space-y-2">
            <Info className="h-6 w-6 text-slate-300 mx-auto" />
            <p>لا توجد ملفات في هذا القسم حالياً أو لا تطابق البحث.</p>
            <p className="text-[11px] text-slate-400">
              {activeTab === "reports" && "عند الضغط على أي زر تصدير إكسل سيتم حفظ التقرير هنا تلقائياً."}
              {activeTab === "images" && "عند التقاط أو رفع أي صورة من بوابات العمال أو المعرض ستظهر هنا مباشرة."}
              {activeTab === "backups" && "يتم إنشاء النسخ الاحتياطية اليومية تلقائياً كل 24 ساعة."}
            </p>
          </div>
        ) : (
          <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
            {filteredFiles.map((file, idx) => (
              <div
                key={file.name + idx}
                className="p-2.5 hover:bg-amber-50/40 transition-colors flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="p-2 bg-amber-50 text-amber-700 rounded-lg shrink-0">
                    {activeTab === "reports" && <FileSpreadsheet className="h-4 w-4" />}
                    {activeTab === "images" && <ImageIcon className="h-4 w-4" />}
                    {activeTab === "backups" && <Database className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-800 truncate" title={file.name}>
                      {file.name}
                    </p>
                    <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                      <span>{file.dateFormatted}</span>
                      <span>•</span>
                      <span className="font-mono font-medium text-slate-500">{file.sizeFormatted}</span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {file.viewUrl && (
                    <button
                      onClick={() => setPreviewImage(file.viewUrl || null)}
                      className="px-2 py-1 text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-all font-medium cursor-pointer"
                    >
                      معاينة 👁️
                    </button>
                  )}
                  <button
                    onClick={() => downloadAuthenticated(file.downloadUrl, file.name)}
                    className="px-2.5 py-1 text-[11px] bg-amber-600 hover:bg-amber-700 text-white rounded-lg transition-all font-bold flex items-center gap-1 shadow-2xs cursor-pointer"
                  >
                    <Download className="h-3 w-3" />
                    <span>تحميل</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Image Preview Modal */}
      {previewImage && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setPreviewImage(null)}>
          <div className="max-w-2xl max-h-[85vh] bg-white rounded-2xl p-2 overflow-hidden shadow-2xl relative" onClick={(e) => e.stopPropagation()}>
            <img
              src={previewImage}
              alt="معاينة الصورة"
              className="max-w-full max-h-[75vh] object-contain rounded-xl mx-auto"
            />
            <div className="p-2 text-center">
              <button
                onClick={() => setPreviewImage(null)}
                className="px-4 py-1.5 bg-slate-800 text-white text-xs font-bold rounded-xl hover:bg-slate-700 cursor-pointer"
              >
                إغلاق المعاينة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
