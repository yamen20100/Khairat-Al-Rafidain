import React, { useState, useEffect } from "react";
import { User } from "firebase/auth";
import {
  FileSpreadsheet,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  Info,
  ExternalLink,
  ChevronRight,
  LogIn,
  Layers,
  UploadCloud,
  Copy,
  Key,
  ShieldCheck,
  Download,
  Zap,
} from "lucide-react";
import { EggSortingData, DailyJointData, FeedInventoryData } from "../types";
import { uploadExcelToDrive } from "../lib/googleApi";
import {
  exportEggDailyExcel,
  exportEggMonthlyExcel,
  exportFeedDailyExcel,
  exportFeedMonthlyExcel,
  exportBirdsDailyExcel,
  exportBirdsMonthlyExcel,
} from "../lib/excelExport";

interface SheetsSyncHubProps {
  user: User | null;
  token: string | null;
  onLogin: () => void;
  onBypassLogin?: (customToken?: string, customEmail?: string) => void;
  isSyncing: boolean;
  onSync: (customTitle?: string) => Promise<string | null>;
  sheetUrl: string | null;
  lastSynced: string | null;
  eggSorting: EggSortingData;
  joint1: DailyJointData;
  joint2: DailyJointData;
  feedInv: FeedInventoryData;
  authError?: string | null;
}

const excelReports = [
  { id: "egg_daily", name: "سجل فرز وتصنيف البيض اليومي للقاعتين" },
  { id: "egg_monthly", name: "سجل فرز وتصنيف البيض التراكمي الشهري (30 يوماً بالتفصيل)" },
  { id: "birds_daily", name: "تقرير حركة الطيور والظروف البيئية اليومي للقاعات" },
  { id: "birds_monthly", name: "سجل حركة الطيور والأعلاف التراكمي الشهري للقاعتين" },
  { id: "feed_daily", name: "سجل استهلاك الأعلاف والمواد المضافة اليومي وصوامع المخزون" },
  { id: "feed_monthly", name: "سجل إنتاج ومخزون الأعلاف التراكمي الشهري" },
];

export const SheetsSyncHub: React.FC<SheetsSyncHubProps> = ({
  user,
  token,
  onLogin,
  onBypassLogin,
  isSyncing,
  onSync,
  sheetUrl,
  lastSynced,
  eggSorting,
  joint1,
  joint2,
  feedInv,
  authError,
}) => {
  const [customTitle, setCustomTitle] = useState(
    `سجل ومؤشرات دواجن خيرات الرافدين - تحديث ${new Date().toLocaleDateString("ar-SA")}`
  );
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // New Google Drive Colored Excel upload states
  const [selectedExcelReport, setSelectedExcelReport] = useState("egg_daily");
  const [isReportDropdownOpen, setIsReportDropdownOpen] = useState(false);
  const [customExcelFilename, setCustomExcelFilename] = useState("");
  const [isUploadingExcel, setIsUploadingExcel] = useState(false);
  const [uploadExcelSuccessMsg, setUploadExcelSuccessMsg] = useState<string | null>(null);
  const [uploadExcelErrorMsg, setUploadExcelErrorMsg] = useState<string | null>(null);
  const [uploadedExcelUrl, setUploadedExcelUrl] = useState<string | null>(null);

  // Manual token & copied domain states
  const [manualTokenInput, setManualTokenInput] = useState("");
  const [copiedDomain, setCopiedDomain] = useState(false);

  const handleCopyDomain = () => {
    try {
      navigator.clipboard.writeText(window.location.hostname);
      setCopiedDomain(true);
      setTimeout(() => setCopiedDomain(false), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    let defaultName = "";
    const date = eggSorting.date || new Date().toISOString().split("T")[0];
    const month = feedInv.monthName || date.substring(0, 7);
    switch (selectedExcelReport) {
      case "egg_daily":
        defaultName = `تقرير_فرز_البيض_اليومي_${date}.xlsx`;
        break;
      case "egg_monthly":
        defaultName = `سجل_فرز_البيض_الشهري_التراكمي_${date.substring(0, 7)}.xlsx`;
        break;
      case "birds_daily":
        defaultName = `تقرير_حركة_الطيور_اليومية_${date}.xlsx`;
        break;
      case "birds_monthly":
        defaultName = `تقرير_حركة_القطيع_الشهري_التراكمي_${date.substring(0, 7)}.xlsx`;
        break;
      case "feed_daily":
        defaultName = `تقرير_استهلاك_العلف_اليومي_${date}.xlsx`;
        break;
      case "feed_monthly":
        defaultName = `سجل_إنتاج_أعلاف_دواجن_خيرات_الرافدين_${month}.xlsx`;
        break;
    }
    setCustomExcelFilename(defaultName);
    setUploadExcelSuccessMsg(null);
    setUploadExcelErrorMsg(null);
    setUploadedExcelUrl(null);
  }, [selectedExcelReport, eggSorting.date, feedInv.monthName]);

  const handleDownloadExcelLocally = async () => {
    const date = eggSorting.date || new Date().toISOString().split("T")[0];
    switch (selectedExcelReport) {
      case "egg_daily":
        exportEggDailyExcel(eggSorting);
        break;
      case "egg_monthly":
        exportEggMonthlyExcel(eggSorting);
        break;
      case "birds_daily":
        exportBirdsDailyExcel(joint1, joint2, date);
        break;
      case "birds_monthly":
        exportBirdsMonthlyExcel(joint1, joint2, date);
        break;
      case "feed_daily":
        exportFeedDailyExcel(feedInv, date);
        break;
      case "feed_monthly":
        exportFeedMonthlyExcel(feedInv);
        break;
    }
  };

  const handleSyncClick = async () => {
    setSyncStatusMsg("جاري الاتصال بخوادم Google وتجهيز ورقة العمل...");
    setErrorMsg(null);
    try {
      const id = await onSync(customTitle);
      if (id) {
        setSyncStatusMsg("تمت المزامنة بنجاح وتنسيق الجداول يمين-إلى-يسار بالكامل!");
      } else {
        setErrorMsg("حدثت مشكلة أثناء محاولة كتابة البيانات إلى الملف.");
        setSyncStatusMsg(null);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "فشل الاتصال بـ Google Sheets. يرجى التحقق من الصلاحيات والشبكة.");
      setSyncStatusMsg(null);
    }
  };

  const handleUploadExcelClick = async () => {
    if (!token) {
      setUploadExcelErrorMsg("يرجى تسجيل الدخول أولاً لربط حساب Google.");
      return;
    }

    setIsUploadingExcel(true);
    setUploadExcelErrorMsg(null);
    setUploadExcelSuccessMsg(null);
    setUploadedExcelUrl(null);

    try {
      const date = eggSorting.date || new Date().toISOString().split("T")[0];
      let excelBuffer: ArrayBuffer | undefined;

      switch (selectedExcelReport) {
        case "egg_daily":
          excelBuffer = await exportEggDailyExcel(eggSorting, true) as ArrayBuffer;
          break;
        case "egg_monthly":
          excelBuffer = await exportEggMonthlyExcel(eggSorting, true) as ArrayBuffer;
          break;
        case "birds_daily":
          excelBuffer = await exportBirdsDailyExcel(joint1, joint2, date, true) as ArrayBuffer;
          break;
        case "birds_monthly":
          excelBuffer = await exportBirdsMonthlyExcel(joint1, joint2, date, true) as ArrayBuffer;
          break;
        case "feed_daily":
          excelBuffer = await exportFeedDailyExcel(feedInv, date, true) as ArrayBuffer;
          break;
        case "feed_monthly":
          excelBuffer = await exportFeedMonthlyExcel(feedInv, true) as ArrayBuffer;
          break;
      }

      if (!excelBuffer) {
        throw new Error("فشل توليد محتويات ملف الـ Excel الملون.");
      }

      const filename = customExcelFilename || `تقرير_دواجن_خيرات_الرافدين_${date}.xlsx`;
      const result = await uploadExcelToDrive(token, filename, excelBuffer);

      setUploadExcelSuccessMsg(`تم رفع ملف Excel الملوّن "${filename}" بنجاح وتخزينه في Google Drive!`);
      setUploadedExcelUrl(result.webViewLink);
    } catch (err: any) {
      console.error(err);
      setUploadExcelErrorMsg(err.message || "حدث خطأ أثناء توليد أو رفع ملف Excel.");
    } finally {
      setIsUploadingExcel(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 text-right space-y-6" id="sheets_sync_hub">
      
      {/* Section Header */}
      <div className="border-b border-slate-100 pb-4">
        <h3 className="text-lg font-bold text-slate-800 flex items-center justify-end gap-2">
          <span>بوابة مزامنة ورفع البيانات إلى Google Workspace</span>
          <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
        </h3>
        <p className="text-xs text-slate-400">
          تتيح لك هذه البوابة السحابية الاتصال المباشر مع حسابك لرفع البيانات كأوراق عمل تفاعلية، أو رفع ملفات Excel الملونة والمنسقة بالكامل مباشرة إلى حساب Google Drive الخاص بك.
        </p>
      </div>

      {!user ? (
        // Not logged in state & resolution hub
        <div className="bg-slate-50 border border-slate-200/80 p-6 sm:p-8 rounded-3xl text-center space-y-6">
          <div className="inline-flex bg-emerald-100 p-3.5 rounded-2xl text-emerald-700 mx-auto shadow-xs">
            <FileSpreadsheet className="h-8 w-8" />
          </div>

          <div className="max-w-xl mx-auto space-y-2">
            <h4 className="font-black text-slate-800 text-lg">تكامل سحابي حقيقي مع Google Workspace</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              قم بربط حساب Google الخاص بك لتمكين التصدير التلقائي المباشر لأوراق العمل التفاعلية وسجلات الـ Excel الملونة إلى Google Drive و Google Sheets.
            </p>
          </div>

          {/* Primary Login Button */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-xl mx-auto pt-2">
            <button
              onClick={onLogin}
              aria-label="تسجيل الدخول وربط الحساب عبر Google OAuth"
              className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-8 py-3.5 rounded-2xl text-xs sm:text-sm transition-all shadow-md hover:shadow-lg inline-flex items-center justify-center gap-2 active:scale-95 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>تسجيل الدخول وربط الحساب عبر Google OAuth</span>
            </button>
          </div>

          {/* Diagnostic info if auth error */}
          {authError && (
            <div className="max-w-2xl mx-auto bg-amber-50/90 border border-amber-200/90 p-4 rounded-2xl text-right space-y-2 shadow-xs" role="alert" aria-live="polite">
              <div className="flex items-start gap-3 text-amber-950 text-xs">
                <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1 leading-relaxed">
                  <h5 className="font-black text-xs text-amber-900">
                    تنبيه تسجيل الدخول عبر غوغل
                  </h5>
                  <p className="text-[11px] text-slate-700">
                    {authError}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Direct Local Excel Reports Download Section */}
          <div className="max-w-2xl mx-auto bg-emerald-50/40 p-5 rounded-2xl border border-emerald-100 text-right space-y-3">
            <h5 className="font-extrabold text-xs text-emerald-900 flex items-center justify-end gap-1.5">
              <span>التحميل المباشر لملفات Excel الملونة فوراً إلى جهازك بدون تسجيل دخول</span>
              <Download className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            </h5>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              تستطيع تحميل وتخزين كافة التقارير الرسمية الملونة مباشرة على هاتفك أو حاسوبك بصيغة XLSX المنسقة بالكامل دون أي حاجة للتسجيل:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              <button
                onClick={() => exportEggDailyExcel(eggSorting)}
                aria-label="تنزيل ملف فرز البيض اليومي صيغة إكسل"
                className="py-2.5 px-3 bg-white hover:bg-emerald-50 border border-emerald-200 rounded-xl font-bold text-xs text-emerald-800 transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <span>فرز البيض اليومي</span>
              </button>
              <button
                onClick={() => exportBirdsDailyExcel(joint1, joint2, eggSorting.date || new Date().toISOString().split("T")[0])}
                aria-label="تنزيل ملف حركة الطيور والقاعات صيغة إكسل"
                className="py-2.5 px-3 bg-white hover:bg-emerald-50 border border-emerald-200 rounded-xl font-bold text-xs text-emerald-800 transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <span>حركة الطيور والقاعات</span>
              </button>
              <button
                onClick={() => exportFeedDailyExcel(feedInv, eggSorting.date || new Date().toISOString().split("T")[0])}
                aria-label="تنزيل ملف معمل ومخزون الأعلاف صيغة إكسل"
                className="py-2.5 px-3 bg-white hover:bg-emerald-50 border border-emerald-200 rounded-xl font-bold text-xs text-emerald-800 transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <span>معمل ومخزون الأعلاف</span>
              </button>
            </div>
          </div>

        </div>
      ) : (
        // Logged in state
        <div className="space-y-8">
          <div className="bg-emerald-50/50 border border-emerald-100/80 p-4 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
            <div className="flex items-center gap-2.5">
              <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
              <div>
                <span className="font-semibold text-slate-800">أنت موصول بحساب Google بنجاح!</span>
                <p className="text-[11px] text-slate-400 mt-0.5">البريد النشط: <strong className="font-mono">{user.email}</strong></p>
              </div>
            </div>
            
            {lastSynced && (
              <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                آخر مزامنة: {lastSynced}
              </span>
            )}
          </div>

          {/* SECTION 1: Google Sheets tabular data synchronizer */}
          <div className="bg-slate-50/40 p-5 rounded-2xl border border-slate-100 space-y-4">
            <h4 className="font-black text-slate-800 text-sm flex items-center justify-end gap-1.5">
              <span>الخيار الأول: مزامنة الجداول النشطة وتحديثها في Google Sheets</span>
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              يقوم هذا الخيار بإنشاء جدول بيانات تفاعلي في Google Sheets يحتوي على 4 علامات تبويب ديناميكية (خلاصة الإحصائيات، فرز وتعبئة البيض، التقرير اليومي، سجل الأعلاف) مع تفعيل تنسيق RTL العربي.
            </p>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">اسم ملف الـ Spreadsheet المقترح</label>
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="مثلاً: سجل ومؤشرات دواجن خيرات الرافدين"
                  className="w-full px-4 py-2.5 border border-slate-200 bg-white rounded-xl font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none text-sm"
                />
              </div>

              <button
                onClick={handleSyncClick}
                disabled={isSyncing}
                className={`w-full py-3.5 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 shadow-lg transition-all ${
                  isSyncing
                    ? "bg-amber-600 cursor-not-allowed animate-pulse"
                    : "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-950/10 active:scale-[0.99]"
                }`}
              >
                <RefreshCw className={`h-4 w-4 ${isSyncing ? "animate-spin" : ""}`} />
                <span>{isSyncing ? "جاري تجهيز وتنسيق ورقة العمل السحابية..." : "تصدير ومزامنة الجداول على Google Sheets فورا"}</span>
              </button>

              {syncStatusMsg && (
                <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-xs text-slate-600 flex items-center gap-2">
                  <RefreshCw className="h-4 w-4 text-emerald-600 animate-spin shrink-0" />
                  <span>{syncStatusMsg}</span>
                </div>
              )}

              {errorMsg && (
                <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl text-xs text-amber-900 space-y-3 text-right shadow-xs">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <span className="font-extrabold text-sm text-amber-950">
                        تنبيه الاتصال بـ Google Sheets:
                      </span>
                      <p className="text-xs leading-relaxed text-amber-900">
                        {errorMsg.replace("EXPIRED_OR_INVALID_GOOGLE_TOKEN:", "").trim()}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-amber-200/60">
                    <button
                      onClick={onLogin}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>تسجيل الدخول وتجديد رمز Google</span>
                    </button>
                    <button
                      onClick={handleDownloadExcelLocally}
                      className="px-4 py-2 bg-white hover:bg-amber-100 text-amber-950 font-bold text-xs rounded-xl border border-amber-300 transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <Download className="h-3.5 w-3.5 text-amber-700" />
                      <span>تحميل ملف Excel مباشرة على جهازك</span>
                    </button>
                  </div>
                </div>
              )}

              {sheetUrl && (
                <div className="bg-emerald-50 border border-emerald-100 p-5 rounded-xl space-y-3 text-emerald-950">
                  <h5 className="font-bold text-sm flex items-center justify-end gap-1.5">
                    <span>تم الرفع والمزامنة بنجاح!</span>
                    <CheckCircle className="h-4 w-4 text-emerald-600" />
                  </h5>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    تم إنشاء ملف Google Sheets منظم ومنسق يضم 4 علامات تبويب: خلاصة التحليل، فرز البيض، التقرير اليومي، وسجل الأعلاف. تم ضبط محاذاة البيانات لتكون يمين-إلى-يسار (RTL) لتجربة قراءة عربية مثالية.
                  </p>
                  <div className="pt-1.5">
                    <a
                      href={sheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow transition-all hover:shadow-md"
                    >
                      <span>فتح ورقة العمل على Google Sheets</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* SECTION 2: Google Drive Colored Excel Uploader */}
          <div className="bg-amber-50/20 p-5 rounded-2xl border border-amber-100/50 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] bg-amber-500/10 text-amber-700 px-2 py-0.5 rounded-full font-bold">ميزة جديدة ممتازة</span>
              <h4 className="font-black text-slate-800 text-sm flex items-center gap-1.5">
                <span>الخيار الثاني: رفع تقارير وملفات Excel ملونة ومنسقة إلى Google Drive</span>
                <UploadCloud className="h-4 w-4 text-amber-600" />
              </h4>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              يقوم هذا الخيار بتوليد ملف Excel (.xlsx) ذو ألوان وتصاميم وهوامش خلابة ومطابقة لمعايير الطباعة والتدقيق وحفظه مباشرة في حساب الـ Google Drive الخاص بك كملف مستقل.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5 relative">
                <label className="text-xs font-semibold text-slate-600 block">اختر نوع التقرير المطلوب</label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsReportDropdownOpen(!isReportDropdownOpen)}
                    className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 focus:outline-none text-xs flex items-center justify-between text-right"
                  >
                    <span>
                      {excelReports.find((r) => r.id === selectedExcelReport)?.name || "اختر نوع التقرير..."}
                    </span>
                    {/* Down/Up Indicator Arrow */}
                    <ChevronRight className={`h-4 w-4 text-slate-400 transition-transform duration-250 shrink-0 mr-2 ${isReportDropdownOpen ? "rotate-90" : "-rotate-90"}`} />
                  </button>

                  {isReportDropdownOpen && (
                    <>
                      {/* Transparent overlay backdrop to close dropdown on outer click */}
                      <div 
                        className="fixed inset-0 z-30" 
                        onClick={() => setIsReportDropdownOpen(false)}
                      />
                      <div className="absolute right-0 left-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-40 max-h-60 overflow-y-auto py-1 text-right divide-y divide-slate-100">
                        {excelReports.map((report) => (
                          <button
                            key={report.id}
                            type="button"
                            onClick={() => {
                              setSelectedExcelReport(report.id);
                              setIsReportDropdownOpen(false);
                            }}
                            className={`w-full text-right px-4 py-2.5 text-xs font-bold transition-colors block ${
                              selectedExcelReport === report.id
                                ? "bg-amber-50 text-amber-700"
                                : "text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            {report.name}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 block">اسم الملف لحفظه على Google Drive</label>
                <input
                  type="text"
                  value={customExcelFilename}
                  onChange={(e) => setCustomExcelFilename(e.target.value)}
                  placeholder="مثلاً: التقرير_الموحد_الشامل_اليومي"
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 focus:border-amber-500 focus:outline-none text-xs"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={handleUploadExcelClick}
                disabled={isUploadingExcel}
                className={`w-full py-3.5 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 shadow-lg transition-all ${
                  isUploadingExcel
                    ? "bg-amber-600 cursor-not-allowed animate-pulse"
                    : "bg-amber-500 hover:bg-amber-600 shadow-amber-950/10 active:scale-[0.99]"
                }`}
              >
                <RefreshCw className={`h-4 w-4 ${isUploadingExcel ? "animate-spin" : ""}`} />
                <span>{isUploadingExcel ? "جاري إنشاء التقرير الملون وتخزينه في Google Drive..." : "رفع التقرير الملون كملف Excel لـ Google Drive الآن"}</span>
              </button>
            </div>

            {uploadExcelSuccessMsg && (
              <div className="bg-emerald-50 border border-emerald-100 p-5 rounded-xl space-y-3 text-emerald-950 text-right">
                <h5 className="font-bold text-sm flex items-center justify-end gap-1.5">
                  <span>تم رفع ملف Excel الملون بنجاح!</span>
                  <CheckCircle className="h-4 w-4 text-emerald-600" />
                </h5>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {uploadExcelSuccessMsg}
                </p>
                {uploadedExcelUrl && (
                  <div className="pt-1.5">
                    <a
                      href={uploadedExcelUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow transition-all hover:shadow-md"
                    >
                      <span>فتح ومعاينة ملف الـ Excel الملون في Google Drive</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
              </div>
            )}

            {uploadExcelErrorMsg && (
              <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl text-xs text-amber-900 space-y-3 text-right shadow-xs">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <span className="font-extrabold text-sm text-amber-950">
                      تنبيه رفع الملف إلى Google Drive:
                    </span>
                    <p className="text-xs leading-relaxed text-amber-900">
                      {uploadExcelErrorMsg.replace("EXPIRED_OR_INVALID_GOOGLE_TOKEN:", "").trim()}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-amber-200/60">
                  <button
                    onClick={onLogin}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>إعادة تسجيل الدخول وتجديد رمز Google</span>
                  </button>
                  <button
                    onClick={handleDownloadExcelLocally}
                    className="px-4 py-2 bg-white hover:bg-amber-100 text-amber-950 font-bold text-xs rounded-xl border border-amber-300 transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Download className="h-3.5 w-3.5 text-amber-700" />
                    <span>تحميل ملف Excel الملون فوراً لجهازك</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="bg-slate-50 p-4 rounded-xl space-y-2 border border-slate-100">
            <h5 className="text-xs font-bold text-slate-700 flex items-center justify-end gap-1">
              <span>مزايا رفع التقارير الملونة (.xlsx)</span>
              <Info className="h-3.5 w-3.5 text-slate-400" />
            </h5>
            <ul className="text-[11px] text-slate-500 space-y-1 pr-3 list-disc text-right">
              <li>تحتفظ بكامل تنسيقات وخلايا الألوان الرسمية التي يراها المدير في لوحة التحكم الإدارية.</li>
              <li>ملائمة للطباعة على أوراق A4 للتدقيق الميداني والتوثيق الورقي للشركة.</li>
              <li>سهلة المشاركة مع الشركاء أو مجلس الإدارة أو العملاء بنقرة زر واحدة عبر Google Drive.</li>
            </ul>
          </div>
        </div>
      )}

    </div>
  );
};

export default SheetsSyncHub;
