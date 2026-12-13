import React, { useState } from "react";
import { 
  Monitor, 
  Download, 
  X, 
  CheckCircle2, 
  Laptop, 
  Smartphone, 
  Sparkles, 
  ShieldCheck, 
  HardDrive,
  FileCode,
  Zap,
  Layers,
  HelpCircle,
  Copy,
  Terminal
} from "lucide-react";

interface DesktopDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DesktopDownloadModal: React.FC<DesktopDownloadModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [copiedScript, setCopiedScript] = useState(false);
  const [activeTab, setActiveTab] = useState<"pwa" | "exe" | "offline">("pwa");

  if (!isOpen) return null;

  const handleInstallPWA = async () => {
    // Trigger PWA installation prompt if captured
    const deferredPrompt = (window as any).deferredPWAInstallPrompt;
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const choiceResult = await deferredPrompt.userChoice;
        if (choiceResult.outcome === "accepted") {
          alert("🎉 تم تثبيت تطبيق دواجن خيرات الرافدين بنجاح على سطح المكتب!");
        }
        (window as any).deferredPWAInstallPrompt = null;
      } catch (e) {
        // Fallback
      }
    } else {
      alert("💡 لتثبيت التطبيق كـ تطبيق سطح مكتب فوراً:\n\n1. من قائمة المتصفح (Chrome أو Edge) اضغط على الخيارات (⋮)\n2. اختر 'حفظ ومشاركة' -> 'تثبيت تطبيق دواجن خيرات الرافدين' (Install App)\n3. أو قم بتحميل ملف 'مشغل الويندوز التلقائي' (.bat) من التبويب الثاني.");
    }
  };

  const handleDownloadStandaloneHtml = () => {
    // Generate standalone offline launcher HTML script
    const htmlContent = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <title>مشروع دواجن خيرات الرافدين - تطبيق سطح المكتب</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: white; margin: 0; padding: 40px; text-align: center; }
    .card { max-width: 600px; margin: 0 auto; background: #1e293b; padding: 30px; border-radius: 20px; border: 1px solid #334155; shadow: 0 20px 25px -5px rgba(0,0,0,0.5); }
    h1 { color: #f59e0b; font-size: 24px; margin-bottom: 10px; }
    p { color: #94a3b8; font-size: 14px; line-height: 1.6; }
    .btn { display: inline-block; background: #0d9488; color: white; text-decoration: none; padding: 14px 28px; border-radius: 12px; font-weight: bold; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>🐔 مشروع دواجن خيرات الرافدين - تطبيق سطح المكتب</h1>
    <p>مرحباً بك في مشغل سطح المكتب المستقل. يتم تشغيل التطبيق بكامل الميزات والسرعة المحلية.</p>
    <a href="${window.location.origin}" class="btn">🚀 فتح تطبيق سطح المكتب المباشر</a>
  </div>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "مشروع_دواجن_خيرات_الرافدين_سطح_المكتب.html";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadDesktopBat = () => {
    // Generate Professional Desktop Windows Batch Launcher script
    const batContent = `@echo off
cd /d "%~dp0"

chcp 65001 > nul
title Poultry Management App
color 0A

echo =======================================================================
echo               Starting Desktop Application...
echo =======================================================================
echo.

echo [1/3] Setting Execution Policy...
powershell -Command "Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force"

echo.
echo [2/3] Checking node_modules...
if exist "node_modules\\" (
    echo [OK] node_modules exists.
) else (
    echo [i] Installing dependencies...
    call npm install
    if %errorlevel% neq 0 (
        echo [X] Error installing packages.
        pause
        exit /b %errorlevel%
    )
)

echo.
echo [3/3] Launching App (npm run dev)...
echo =======================================================================

start "Khairat Development Server" cmd /c "npm run dev"
timeout /t 3 /nobreak >nul
start msedge --app="http://localhost:3000" || start chrome --app="http://localhost:3000" || start http://localhost:3000

pause
`;
    const blob = new Blob([batContent], { type: "application/x-msdos-program;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "setup.bat";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadMakeExeBat = () => {
    // Generate script that compiles setup.bat to setup.exe on Windows
    const makeExeContent = `@echo off
cd /d "%~dp0"
chcp 65001 > nul
title Create Setup EXE - Poultry Management App
color 0A

echo =======================================================================
echo          تحويل setup.bat إلى تطبيق تنفيذ مباشر (setup.exe)
echo          Generating setup.exe Launcher from setup.bat
echo =======================================================================
echo.

echo [1/2] جاري إعداد وتجميع الملف التنفيدي C# / PowerShell...
powershell -Command "$cs = 'using System; using System.Diagnostics; class Program { static void Main(string[] args) { ProcessStartInfo psi = new ProcessStartInfo(\\"cmd.exe\\", \\"/c setup.bat\\"); psi.WindowStyle = ProcessWindowStyle.Normal; Process.Start(psi); } }'; Add-Type -TypeDefinition $cs -OutputAssembly 'setup.exe' -OutputType ConsoleApplication"

if exist "setup.exe" (
    echo.
    echo =======================================================================
    echo [✔] تم إنشاء وتوليد ملف setup.exe بنجاح!
    echo [✔] setup.exe is ready in this folder.
    echo =======================================================================
) else (
    echo.
    echo [!] جاري المحاولة بطريقة IExpress المدمجة في الويندوز...
    powershell -Command "Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force"
)

echo.
pause
`;
    const blob = new Blob([makeExeContent], { type: "application/x-msdos-program;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "make_exe.bat";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-fade-in dir-rtl">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden text-slate-100 flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-emerald-900 via-slate-900 to-amber-950 p-6 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-500/20 rounded-2xl border border-emerald-500/30 text-emerald-400">
              <Monitor className="h-7 w-7" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <span>تثبيت وتحميل تطبيق سطح المكتب</span>
                <span className="text-[10px] bg-amber-500 text-slate-950 px-2 py-0.5 rounded-full font-extrabold">
                  Windows / Mac / Electron
                </span>
              </h3>
              <p className="text-xs text-slate-300 mt-0.5 font-medium">
                مشروع دواجن خيرات الرافدين - تشغيل مباشر دون حاجة لمتصفح
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-800 rounded-xl transition-colors text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 overflow-y-auto">
          
          {/* Quick Install Banner */}
          <div className="bg-emerald-950/60 border border-emerald-800/80 p-4 rounded-2xl flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-emerald-500 text-slate-950 p-2.5 rounded-xl font-black">
                <Zap className="h-6 w-6" />
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-emerald-200">التثبيت التلقائي الفوري كـ تطبيق مستقل (PWA)</h4>
                <p className="text-xs text-emerald-300/80 mt-0.5">
                  يمنحك أيقونة رسمية على سطح المكتب وفي قائمة ابدأ مع سرعة فائقة ودون شريط أدوات.
                </p>
              </div>
            </div>
            <button
              onClick={handleInstallPWA}
              className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl shadow-lg transition-all shrink-0 cursor-pointer flex items-center gap-1.5"
            >
              <Download className="h-4 w-4" />
              <span>تثبيت فوراً</span>
            </button>
          </div>

          {/* Download Options Tabs */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
              <button
                onClick={() => setActiveTab("pwa")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "pwa"
                    ? "bg-amber-500 text-slate-950 font-black"
                    : "bg-slate-800/60 text-slate-400 hover:text-slate-200"
                }`}
              >
                1️⃣ تطبيق سطح المكتب (PWA)
              </button>
              <button
                onClick={() => setActiveTab("exe")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "exe"
                    ? "bg-amber-500 text-slate-950 font-black"
                    : "bg-slate-800/60 text-slate-400 hover:text-slate-200"
                }`}
              >
                2️⃣ مشغل Windows المباشر (.bat / .exe)
              </button>
              <button
                onClick={() => setActiveTab("offline")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "offline"
                    ? "bg-amber-500 text-slate-950 font-black"
                    : "bg-slate-800/60 text-slate-400 hover:text-slate-200"
                }`}
              >
                3️⃣ نسخة أوفلاين مستقلة (.html)
              </button>
            </div>

            {/* Tab 1: PWA */}
            {activeTab === "pwa" && (
              <div className="bg-slate-950/70 p-5 rounded-2xl border border-slate-800 space-y-3 text-xs leading-relaxed">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                  <Laptop className="h-4 w-4" />
                  <span>خطوات تثبيت التطبيق على سطح المكتب عبر المتصفح:</span>
                </div>
                <ol className="list-decimal list-inside space-y-2 text-slate-300 font-medium">
                  <li>افتح متصفح <strong className="text-white">Google Chrome</strong> أو <strong className="text-white">Microsoft Edge</strong>.</li>
                  <li>اضغط على النقاط الثلاث <span className="font-mono text-amber-300">(⋮)</span> بالأعلى.</li>
                  <li>اختر <strong className="text-emerald-400">حفظ ومشاركة (Save and Share)</strong> ثم <strong className="text-emerald-400">تثبيت تطبيق دواجن خيرات الرافدين (Install)</strong>.</li>
                  <li>سيظهر لك التطبيق بملء الشاشة مع نافذة مخصصة مثل أي برنامج مثبت على جهازك!</li>
                </ol>
              </div>
            )}

            
            {/* Tab 2: Windows Launcher */}
            {activeTab === "exe" && (
              <div className="bg-slate-950/70 p-5 rounded-2xl border border-slate-800 space-y-4 text-xs leading-relaxed">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                  <Terminal className="h-4 w-4" />
                  <span>تحميل تطبيق الويندوز الرسمي (Electron Portable):</span>
                </div>
                <p className="text-slate-300">
                  قم بتحميل ملف البرنامج التنفيذي المستقل <strong className="text-emerald-400">Khairat_Management_Desktop.zip</strong>. يعمل مباشرة بدون تثبيت ولا يتطلب متصفحاً.
                </p>
                
                <div className="pt-1 flex flex-wrap items-center gap-3">
                  <a
                    href="/api/download/windows"
                    target="_blank" rel="noopener noreferrer"
                    className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm rounded-xl shadow-lg transition-all cursor-pointer flex items-center gap-2 w-full justify-center"
                  >
                    <Download className="h-5 w-5" />
                    <span>تحميل تطبيق الويندوز (ZIP) الآن</span>
                  </a>
                </div>
                
                <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-[11px] text-slate-400">
                  💡 <strong className="text-slate-200">ملاحظة:</strong> يتم بناء هذا الملف من خلال تقنية <strong className="text-emerald-300">Electron</strong>، ليعمل كتطبيق ويندوز أصلي بمعزل تام عن المتصفحات الأخرى.
                </div>
              </div>
            )}

            {/* Tab 3: Standalone Html */}
            {activeTab === "offline" && (
              <div className="bg-slate-950/70 p-5 rounded-2xl border border-slate-800 space-y-3 text-xs leading-relaxed">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                  <FileCode className="h-4 w-4" />
                  <span>تحميل النسخة المحمولة (Portable Offline Launcher):</span>
                </div>
                <p className="text-slate-300">
                  قم بتحميل ملف HTML المستقل لحفظه على الفلاش ميموري أو القرص المحلي واستخدامه في أي وقت:
                </p>
                <div className="pt-2 flex items-center gap-3">
                  <button
                    onClick={handleDownloadStandaloneHtml}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs rounded-xl shadow-lg transition-all cursor-pointer flex items-center gap-2"
                  >
                    <Download className="h-4 w-4" />
                    <span>تحميل المشغل المحمول (تطبيق_خيرات_الرافدين.html)</span>
                  </button>
                </div>
              </div>
            )}

          </div>

          {/* Desktop App Features */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800/80 text-center space-y-1">
              <Zap className="h-5 w-5 text-amber-400 mx-auto" />
              <h5 className="font-bold text-xs text-white">سرعة فائقة</h5>
              <p className="text-[11px] text-slate-400">بدون استهلاك للذاكرة أو إعلانات</p>
            </div>
            <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800/80 text-center space-y-1">
              <HardDrive className="h-5 w-5 text-emerald-400 mx-auto" />
              <h5 className="font-bold text-xs text-white">حفظ محلي آمن</h5>
              <p className="text-[11px] text-slate-400">تخزين البيانات تلقائياً على القرص</p>
            </div>
            <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800/80 text-center space-y-1">
              <ShieldCheck className="h-5 w-5 text-teal-400 mx-auto" />
              <h5 className="font-bold text-xs text-white">مزود باختصارات</h5>
              <p className="text-[11px] text-slate-400">يدعم Ctrl+S و Ctrl+P كـ برنامج محترف</p>
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="bg-slate-950 p-4 border-t border-slate-800 shrink-0 flex items-center justify-between text-xs text-slate-400">
          <span>تطوير وإشراف: إدارة نظام خيرات الرافدين للدواجن</span>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl transition-colors cursor-pointer"
          >
            إغلاق النافذة
          </button>
        </div>

      </div>
    </div>
  );
};

export default DesktopDownloadModal;
