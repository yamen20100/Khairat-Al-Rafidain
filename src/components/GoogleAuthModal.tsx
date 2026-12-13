import React, { useState } from "react";
import { ShieldCheck, CheckCircle2, X, RefreshCw, LogIn, AlertCircle } from "lucide-react";
import { User as FirebaseUser } from "firebase/auth";
import { googleSignIn } from "../lib/googleApi";

interface GoogleAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: FirebaseUser | null, token: string) => void;
  initialError?: string | null;
}

export const GoogleAuthModal: React.FC<GoogleAuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialError,
}) => {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError || null);

  if (!isOpen) return null;

  const handleRealGoogleLogin = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await googleSignIn();
      if (res && res.user && res.accessToken) {
        onSuccess(res.user, res.accessToken);
        onClose();
      }
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request') {
        setErrorMsg("تم إغلاق نافذة تسجيل الدخول من قبل المستخدم. يمكنك الضغط على الزر للمحاولة مرة أخرى.");
      } else if (err?.code === 'auth/popup-blocked') {
        setErrorMsg("تم حظر النافذة المنبثقة بواسطة المتصفح. يرجى السماح بالنوافذ المنبثقة للحسابات.");
      } else {
        console.error("Google login error:", err);
        setErrorMsg(err?.message || "حدث خطأ أثناء الاتصال بحساب Google. يرجى المحاولة مرة أخرى.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-fade-in dir-rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-auth-title"
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden flex flex-col transition-colors">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 p-5 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/20 rounded-2xl border border-emerald-400/30 text-emerald-300">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h3 id="google-auth-title" className="text-base font-black text-white">تسجيل الدخول وربط حساب Google الحقيقي</h3>
              <p className="text-xs text-emerald-200/90 font-medium">
                مشاريع خيرات الرافدين للدواجن - Google OAuth 2.0
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="إغلاق نافذة تسجيل الدخول"
            className="p-1.5 hover:bg-white/10 rounded-full transition-colors cursor-pointer text-slate-300 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 text-right">

          {errorMsg && (
            <div
              role="alert"
              aria-live="assertive"
              className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 p-3.5 rounded-2xl flex items-start gap-3 text-red-800 dark:text-red-300 text-xs font-bold"
            >
              <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>{errorMsg.replace("EXPIRED_OR_INVALID_GOOGLE_TOKEN:", "").trim()}</div>
            </div>
          )}

          <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl space-y-2">
            <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs sm:text-sm">ربط اختياري للمزامنة السحابية ☁️</h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              التطبيق يعمل محلياً بالكامل (Offline-First) بدون حاجة لإنترنت. يمكنك ربط حساب Google اختياريًا لتصدير الجداول التفاعلية مباشرة إلى Google Sheets و Google Drive الخاص بك.
            </p>
          </div>

          <button
            onClick={handleRealGoogleLogin}
            disabled={loading}
            aria-busy={loading ? "true" : "false"}
            aria-label="تسجيل الدخول بحساب Google المعتمد للمزامنة السحابية"
            className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white font-black text-sm rounded-2xl shadow-xl transition-all cursor-pointer flex items-center justify-center gap-2.5 disabled:opacity-50"
          >
            {loading ? (
              <RefreshCw className="h-5 w-5 animate-spin text-white" aria-hidden="true" />
            ) : (
              <LogIn className="h-5 w-5 text-emerald-200" aria-hidden="true" />
            )}
            <span>{loading ? "جاري الاتصال بـ Google..." : "تسجيل الدخول بحساب Google المعتمد 🔑"}</span>
          </button>

        </div>

        {/* Footer */}
        <div className="bg-slate-100 dark:bg-slate-950 p-4 border-t border-slate-200 dark:border-slate-800 shrink-0 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-medium">
          <span>مشروع دواجن خيرات الرافدين</span>
          <button
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="px-4 py-1.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-lg transition-colors cursor-pointer"
          >
            إغلاق
          </button>
        </div>

      </div>
    </div>
  );
};

export default GoogleAuthModal;
