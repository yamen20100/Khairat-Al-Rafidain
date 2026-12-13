import React, { useState } from "react";
import { AlertOctagon, RotateCcw, ChevronDown, ChevronUp, ShieldAlert } from "lucide-react";
import { ErrorHandler } from "../lib/errorHandler";

interface ErrorFallbackProps {
  error?: Error | null;
  resetErrorBoundary?: () => void;
}

export const ErrorFallback: React.FC<ErrorFallbackProps> = ({ error, resetErrorBoundary }) => {
  const [showDetails, setShowDetails] = useState(false);
  const displayMessage = error ? ErrorHandler.getDisplayMessage(error) : "تعذر تحميل المكون المطلوب. يرجى المحاولة مرة أخرى أو إشعار الإدارة.";

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="min-h-[340px] flex flex-col items-center justify-center p-6 md:p-8 bg-slate-900 border border-slate-800 rounded-3xl text-center space-y-4 my-6 shadow-2xl relative overflow-hidden"
    >
      <div className="p-4 bg-rose-500/10 text-rose-400 rounded-2xl border border-rose-500/20 shadow-inner">
        <AlertOctagon className="h-10 w-10 animate-bounce" aria-hidden="true" />
      </div>

      <div className="space-y-1.5 max-w-md mx-auto">
        <h3 className="text-lg font-bold text-slate-100">تعذر تحميل هذه اللوحة بشكل صحيح</h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          {displayMessage}
        </p>
      </div>

      {error?.message && (
        <div className="w-full max-w-md">
          <button
            onClick={() => setShowDetails(!showDetails)}
            aria-expanded={showDetails}
            aria-label={showDetails ? "إخفاء التفاصيل الفنية للخطأ" : "عرض التفاصيل الفنية للخطأ"}
            className="text-[11px] font-bold text-slate-400 hover:text-slate-200 flex items-center justify-center gap-1 mx-auto transition-colors cursor-pointer"
          >
            <span>{showDetails ? "إخفاء التفاصيل الفنية" : "عرض التفاصيل الفنية للخطأ"}</span>
            {showDetails ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>

          {showDetails && (
            <div
              id="technical-error-details"
              className="mt-2 p-3 bg-slate-950 rounded-xl border border-slate-800 text-left font-mono text-[10px] text-rose-300 overflow-x-auto dir-ltr"
            >
              {error.message}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          onClick={() => {
            if (resetErrorBoundary) resetErrorBoundary();
            else window.location.reload();
          }}
          aria-label="إعادة المحاولة وتحديث المكون"
          className="flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-all cursor-pointer shadow-lg shadow-amber-500/10 active:scale-95"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>إعادة المحاولة والتحديث 🔄</span>
        </button>

        <button
          onClick={() => window.location.reload()}
          aria-label="إعادة تحميل الصفحة والتطبيق بالكامل"
          className="flex items-center gap-1.5 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition-all cursor-pointer border border-slate-700"
        >
          <span>إعادة تحميل التطبيق بالكامل</span>
        </button>
      </div>

      <div className="text-[10px] text-slate-500 font-medium pt-2 flex items-center justify-center gap-1.5">
        <ShieldAlert className="h-3.5 w-3.5 text-amber-500/80" />
        <span>إذا استمر هذا الخطأ، يمكنك تحديث التاريخ أو التحقق من الاتصال بالشبكة.</span>
      </div>
    </div>
  );
};

export default ErrorFallback;

